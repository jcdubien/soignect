import { estSpecialisteMedical } from "@/lib/professions";
import { NextRequest, NextResponse } from "next/server";
import { contratSalarie, natureDuContrat, modelesDuMatch } from "@/lib/contrats/registre";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPremiumAccess, isContractProfileEnforced } from "@/lib/platform";
import { missingContractLabels, missingContractFields, contractFieldLabel, CONTRACT_IDENTITY_SELECT } from "@/lib/contractProfile";
import { periodeParDefaut } from "@/lib/contrats/periode";
import { cotesDuMatch, typeDeMissionDuContrat, roleDansLeMatch } from "@/lib/contrats/cotes";
import { contratEtabliParLEmployeur } from "@/lib/contrats/gabaritsSalarie";
import {
  lieuTravailParDefaut, HEURES_HEBDOMADAIRES_DEFAUT, HEURES_COMPLEMENTAIRES_DEFAUT,
  REVERSEMENT_PCT_DEFAUT, REVERSEMENT_DELAI_MOIS_DEFAUT, REDEVANCE_CABINET_PCT_DEFAUT,
  REDEVANCE_CABINET_SEUIL_ALERTE, JOUR_VERSEMENT_REDEVANCE_DEFAUT,
  FORFAIT_DELAI_REVERSEMENT_JOURS_DEFAUT,
  PREAVIS_JOURS_DEFAUT, PREAVIS_COMMUN_ACCORD_JOURS_DEFAUT, PREAVIS_UNILATERAL_JOURS_DEFAUT,
  PREAVIS_ESSAI_JOURS_DEFAUT, PERIODE_ESSAI_MOIS_INFIRMIER_DEFAUT, PERIODE_ESSAI_MOIS_CDI_DEFAUT,
  RENOUVELLEMENTS_MAX_DEFAUT, DUREE_MAX_MOIS_DEFAUT, dureeMoisParDefaut,
  NON_CONCURRENCE_DUREE_MOIS_DEFAUT, NON_CONCURRENCE_INDEMNITE_PCT_DEFAUT,
} from "@/lib/contrats/defauts";

// `type` en plus des champs d'identité : il sert au choix du gabarit, pas à la vérification.
// Le reste vient de la source unique (section 236) — c'est la copie manuscrite de cette liste,
// dans la route de signature, qui avait perdu `name`.
const IDENTITY_SELECT = { type: true, ...CONTRACT_IDENTITY_SELECT } as const;

export const dynamic = "force-dynamic";

interface Params { params: Promise<{ matchId: string }> }

export async function GET(_req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user?.profileId) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
  const profileId = session.user.profileId as string;
  const { matchId } = await params;

  const match = await prisma.match.findUnique({
    where: { id: matchId },
    include: {
      // `profession` était listée ici à la main ; elle est entrée dans `CONTRACT_IDENTITY_SELECT`
      // avec la section 287, et la garder en double la faisait écraser par le spread. Une liste
      // de champs recopiée est une liste qui divergera — c'est le motif même de cette constante.
      profileA: { select: { id: true, subscriptionPlan: true, billingTriggeredAt: true, institutionalPartner: true, isFounding: true, ...IDENTITY_SELECT } },
      profileB: { select: { id: true, subscriptionPlan: true, billingTriggeredAt: true, institutionalPartner: true, isFounding: true, ...IDENTITY_SELECT } },
      remplace: { select: { id: true, subscriptionPlan: true, billingTriggeredAt: true, institutionalPartner: true, isFounding: true, ...IDENTITY_SELECT } },
      // `startDate`/`endDate` : l'écran doit pré-remplir la période ET pouvoir dire d'où elle
      // vient quand les deux annonces divergent (section 237).
      missionA: { select: { missionType: true, retrocessionRate: true, retrocessionMode: true, retrocessionFixeEuros: true, retrocessionPlafondEuros: true, startDate: true, endDate: true, location: true, minMonths: true, estSalariat: true, natureSalariat: true, createdAt: true, remunerationBrute: true } },
      missionB: { select: { missionType: true, retrocessionRate: true, retrocessionMode: true, retrocessionFixeEuros: true, retrocessionPlafondEuros: true, startDate: true, endDate: true, location: true, minMonths: true, estSalariat: true, natureSalariat: true, createdAt: true, remunerationBrute: true } },
    },
  });

  if (!match) return NextResponse.json({ error: "Match introuvable" }, { status: 404 });
  const role = roleDansLeMatch(match, profileId);
  if (!role) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  // Côtés du match — MÊME fonction que la route de génération (section 238). Ce fichier les
  // déduisait auparavant par ses propres moyens, et n'en tirait pas les mêmes conclusions.
  const { profilTitulaire, profilCandidat, missionTitulaire, missionCandidat } = cotesDuMatch(match);

  // Assistant désigné comme remplacé (27/10) : il signe à la place du titulaire du compte.
  // « L'autre partie » est alors, pour lui, le remplaçant ; pour le remplaçant, c'est lui ; et le
  // titulaire du compte, qui suit le contrat sans le signer, voit le remplaçant en face.
  const signataireTitulaire = match.remplace ?? profilTitulaire;
  const myProfile = role === "REMPLACE" && match.remplace ? match.remplace : role === "A" ? match.profileA : match.profileB;
  const theirProfile = myProfile.id === profilCandidat.id ? signataireTitulaire : profilCandidat;

  // Même logique que la route de génération PDF (fce5be5) : partenaire institutionnel OU
  // accès premium effectif (hasPremiumAccess prend en compte freeAccessMode, fondateur,
  // abonnement payant et grâce de bascule individuelle). Le check brut plan===PREMIUM/BOOST
  // ignorait tout ça → verrou « Premium » à tort pendant le mode lancement gratuit.
  const hasPremium =
    myProfile.institutionalPartner ||
    (await hasPremiumAccess({
      subscriptionPlan: myProfile.subscriptionPlan,
      billingTriggeredAt: myProfile.billingTriggeredAt,
      isFounding: myProfile.isFounding,
      estStructure: myProfile.titulaireKind === "STRUCTURE",
    }));

  // Type de contrat : l'annonce du TITULAIRE d'abord, comme la génération (section 238). Ce
  // calcul partait de `missionA`, dont l'ordre A/B ne dit rien du rôle : sur `cmsvtatr` l'écran
  // annonçait « Assistanat libéral » et « aucun modèle », quand la route produisait un CDI.
  const missionType = typeDeMissionDuContrat(missionTitulaire, missionCandidat);
  // Spécialiste médical (19/12) : aucun taux par défaut — null, l'écran le fait saisir.
  const retrocessionPct =
    missionTitulaire?.retrocessionRate ?? missionCandidat?.retrocessionRate
    ?? (estSpecialisteMedical(profilTitulaire.profession) ? null : 70);

  // Complétude de l'identité contractuelle (section 150) des deux parties.
  const missingSelf  = missingContractLabels(myProfile);
  const missingOther = missingContractLabels(theirProfile);
  const enforce = await isContractProfileEnforced();

  // Registre et nature du contrat : règle unique (section 294), partagée avec la génération du
  // PDF et la fiche de mise en relation — voir lib/contrats/registre.
  const isSalariat = contratSalarie(missionTitulaire, profilTitulaire);
  const natureContrat = natureDuContrat(missionTitulaire, missionType);

  // Période par défaut du contrat (section 237) — MÊME fonction que la route de génération, pour
  // que l'écran ne puisse pas annoncer une date que le PDF ne reprendrait pas. Le repli
  // « annonce du titulaire d'abord » est identifié des deux côtés au même endroit.
  const periode = periodeParDefaut(missionTitulaire, missionCandidat);

  // Valeurs par défaut du contrat de travail (section 237, lot 2). Renvoyées pour que l'écran les
  // AFFICHE avant génération : aucune valeur ne doit atteindre le PDF sans avoir été montrée.
  // Même fonction que la route de génération — l'écran ne peut donc pas annoncer autre chose.
  const defautsSalarie = {
    lieuTravail: lieuTravailParDefaut(missionTitulaire, profilTitulaire),
    heuresHebdomadaires: HEURES_HEBDOMADAIRES_DEFAUT,
    heuresComplementairesMax: HEURES_COMPLEMENTAIRES_DEFAUT,
    // ── LE SALAIRE VIENT DE L'ANNONCE (section 294) ───────────────────────────────────────
    //
    // Il n'était pas pré-rempli : le cabinet le saisissait à la publication, puis le
    // retapait sur l'écran de contrat. Deux saisies du même chiffre, donc deux chiffres
    // possibles — et c'est le second qui est imprimé et signé, sans que rien ne signale
    // l'écart avec ce qui a été publié.
    //
    // `null` quand l'annonce n'en porte pas : la génération refuse alors explicitement, ce
    // qui reste le bon comportement — un salaire ne se devine pas.
    remunerationBrutMensuelle: missionTitulaire?.remunerationBrute ?? null,
  };

  // Honoraires et reversements des modèles INFIRMIER (section 237, lot 3). Mêmes constantes que
  // la route de génération : l'écran ne peut donc pas annoncer un taux que le PDF ne reprendrait
  // pas. `redevanceCabinetPct` porte un nom DISTINCT de `redevancePct` parce que les deux
  // décrivent des flux de sens opposés — voir le commentaire de `defauts.ts`.
  const defautsInfirmier = {
    reversementPct: REVERSEMENT_PCT_DEFAUT,
    reversementDelaiMois: REVERSEMENT_DELAI_MOIS_DEFAUT,
    redevanceCabinetPct: REDEVANCE_CABINET_PCT_DEFAUT,
    redevanceCabinetSeuilAlerte: REDEVANCE_CABINET_SEUIL_ALERTE,
    jourVersementRedevance: JOUR_VERSEMENT_REDEVANCE_DEFAUT,
    forfaitDelaiReversementJours: FORFAIT_DELAI_REVERSEMENT_JOURS_DEFAUT,
  };

  // Modèles de contrat applicables (section 216). Le formulaire en a besoin AVANT de générer :
  // quand la paire (profession, type de mission) en compte plusieurs, c'est aux parties de
  // choisir. Une liste vide dit qu'aucun modèle n'existe pour ce cas ; l'écran doit le dire
  // plutôt que de laisser cliquer sur un bouton qui échouera.
  const gabarits = modelesDuMatch({
    professionTitulaire: profilTitulaire.profession,
    professionCandidat: profilCandidat.profession,
    missionType,
    salarie: isSalariat,
    nature: natureContrat,
    employeurEtablissement: profilTitulaire.titulaireKind === "STRUCTURE",
  });

  // Durée, préavis et non-concurrence (section 237, lot 4). Mêmes constantes que la génération.
  // `dureeMois` est la seule qui dépende des annonces : la durée déclarée y prime sur le défaut.
  const defautsDuree = {
    preavisJours: PREAVIS_JOURS_DEFAUT,
    preavisCommunAccordJours: PREAVIS_COMMUN_ACCORD_JOURS_DEFAUT,
    preavisUnilateralJours: PREAVIS_UNILATERAL_JOURS_DEFAUT,
    preavisEssaiJours: PREAVIS_ESSAI_JOURS_DEFAUT,
    periodeEssaiMoisInfirmier: PERIODE_ESSAI_MOIS_INFIRMIER_DEFAUT,
    periodeEssaiMoisCdi: PERIODE_ESSAI_MOIS_CDI_DEFAUT,
    dureeMois: dureeMoisParDefaut(missionTitulaire, missionCandidat),
    renouvellementsMax: RENOUVELLEMENTS_MAX_DEFAUT,
    dureeMaxMois: DUREE_MAX_MOIS_DEFAUT,
    nonConcurrenceDureeMois: NON_CONCURRENCE_DUREE_MOIS_DEFAUT,
    nonConcurrenceIndemnitePct: NON_CONCURRENCE_INDEMNITE_PCT_DEFAUT,
  };

  return NextResponse.json({
    gabarits,
    // L'écran le dit au lieu de chercher un modèle manquant (22/10).
    contratEtabliParLEmployeur: contratEtabliParLEmployeur(profilTitulaire),
    defautsDuree,     // durée, préavis, non-concurrence — lot 4
    missionType,
    theirName:       theirProfile.name,
    hasPremium,
    retrocessionPct,
    // Redevance publiée par le cabinet (section 296) : pré-remplit le curseur au lieu du 40 %
    // figé. `null` → l'écran garde son défaut.
    redevancePct: missionTitulaire?.retrocessionRate ?? null,
    // Le MODE vient de l'annonce du cabinet (section 293) : l'écran de génération doit montrer
    // un forfait là où l'annonce en propose un, et non un curseur de pourcentage sans objet.
    retrocession: {
      mode: missionTitulaire?.retrocessionMode ?? "POURCENTAGE",
      fixeEuros: missionTitulaire?.retrocessionFixeEuros ?? null,
      plafondEuros: missionTitulaire?.retrocessionPlafondEuros ?? null,
    },
    missingSelf,      // champs manquants du profil courant → lien /compte
    // Les mêmes, avec leur clé : l'écran les demande au moment de signer, sans renvoyer vers
    // /compte (27/10). Enregistrés par PATCH /api/profiles/{monProfileId}.
    identiteAFournir: missingContractFields(myProfile).map((cle) => ({ cle, label: contractFieldLabel(cle, myProfile) })),
    monProfileId: myProfile.id,
    // Termes figés à la première signature (lib/contrats/termes) — l'écran les montre au lieu du
    // formulaire. null = encore modifiables.
    termes: match.termesContrat ?? null,
    missingOther,     // champs manquants de l'autre partie → message informatif
    enforce,          // true = blocage dur ; false = avertissement non bloquant
    isSalariat,       // recruteur = structure employeuse → pas de PDF libéral (section 161)
    periode,          // dates par défaut + provenance, pour pré-remplir et signaler la divergence
    jeSuisTitulaire: profilTitulaire.id === profileId || role === "REMPLACE",
    defautsSalarie,   // valeurs pré-remplies du contrat de travail (aucune n'atteint le PDF sans être vue)
    defautsInfirmier, // idem pour les honoraires et reversements des modèles CNOI
    // Profession du contrat — celle du TITULAIRE, comme le gabarit (section 240). L'écran en a
    // besoin pour nommer le bon ordre professionnel et le bon article de code : il les codait
    // en dur pour les kinés, et les affichait donc faux à un infirmier.
    profession: profilTitulaire.profession,
  });
}
