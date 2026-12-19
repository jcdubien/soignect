import { NextRequest, NextResponse } from "next/server";
import { professionLabel, estSpecialisteMedical } from "@/lib/professions";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { renderToBuffer } from "@react-pdf/renderer";
import { SubscriptionPlan, MissionType } from "@prisma/client";
import { buildRemplacementPdf } from "@/lib/contrats/template-remplacement";
import { buildAssisanatPdf } from "@/lib/contrats/template-assistanat";
import { buildCollaborationPdf } from "@/lib/contrats/template-collaboration";
import { buildRemplacementInfirmierAutorisePdf } from "@/lib/contrats/template-infirmier-remplacement-autorisation";
import { buildRemplacementInfirmierConfrerePdf } from "@/lib/contrats/template-infirmier-remplacement-confrere";
import { buildCollaborationInfirmierPdf } from "@/lib/contrats/template-infirmier-collaboration";
import { buildRemplacementOrthophonistePdf } from "@/lib/contrats/template-orthophoniste-remplacement";
import { buildRemplacementMedecinPdf } from "@/lib/contrats/template-medecin-remplacement";
import { gabaritsPour } from "@/lib/contrats/gabarits";
import { contratSalarie, natureDuContrat } from "@/lib/contrats/registre";
import { buildInfirmierSalariatCddPdf } from "@/lib/contrats/template-infirmier-salariat-cdd";
import { buildInfirmierSalariatCdiPdf } from "@/lib/contrats/template-infirmier-salariat-cdi";
import { buildKineSalariatCddPdf } from "@/lib/contrats/template-kine-salariat-cdd";
import { buildKineSalariatCdiPdf } from "@/lib/contrats/template-kine-salariat-cdi";
import { gabaritsSalariePour, contratFourniParEmployeur, type NatureContratTravail } from "@/lib/contrats/gabaritsSalarie";
import type { ContractParty } from "@/lib/contrats/types";
import { sendContratEmail } from "@/lib/email";
import { hasPremiumAccess, isContractProfileEnforced } from "@/lib/platform";
import { missingContractFields } from "@/lib/contractProfile";
import { periodeParDefaut, periodeDemandee } from "@/lib/contrats/periode";
import { cotesDuMatch, typeDeMissionDuContrat, roleDansLeMatch } from "@/lib/contrats/cotes";
import { parametresDuContrat } from "@/lib/contrats/termes";
import { lireOption, OPTIONS_BALNEO, OPTIONS_TELETRANSMISSION, OPTIONS_ASSIETTE } from "@/lib/contrats/clausesHonoraires";
import {
  lieuTravailParDefaut,
  HEURES_HEBDOMADAIRES_DEFAUT,
  HEURES_COMPLEMENTAIRES_DEFAUT,
  REVERSEMENT_PCT_DEFAUT,
  REVERSEMENT_DELAI_MOIS_DEFAUT,
  delaiPaiementJoursParDefaut,
  REDEVANCE_CABINET_PCT_DEFAUT,
  JOUR_VERSEMENT_REDEVANCE_DEFAUT,
  FORFAIT_DELAI_REVERSEMENT_JOURS_DEFAUT,
  PREAVIS_JOURS_DEFAUT,
  PREAVIS_COMMUN_ACCORD_JOURS_DEFAUT,
  PREAVIS_UNILATERAL_JOURS_DEFAUT,
  PREAVIS_ESSAI_JOURS_DEFAUT,
  PERIODE_ESSAI_MOIS_INFIRMIER_DEFAUT,
  PERIODE_ESSAI_MOIS_CDI_DEFAUT,
  RENOUVELLEMENTS_MAX_DEFAUT,
  DUREE_MAX_MOIS_DEFAUT,
  dureeMoisParDefaut,
  NON_CONCURRENCE_DUREE_MOIS_DEFAUT,
  NON_CONCURRENCE_INDEMNITE_PCT_DEFAUT,
  INDEMNITE_PRECARITE_PCT_DEFAUT,
  PREAVIS_MOIS_CDD_DEFAUT,
  NON_CONCURRENCE_MOIS_REFERENCE_DEFAUT,
  NON_CONCURRENCE_DOMMAGES_EUROS_DEFAUT,
  NON_CONCURRENCE_RENONCIATION_JOURS_DEFAUT,
  NON_CONCURRENCE_VIOLATION_MOIS_DEFAUT,
} from "@/lib/contrats/defauts";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { clauseRedevance } from "@/lib/retrocession";

export const dynamic = "force-dynamic";
// Force Node.js runtime — @react-pdf/renderer uses Node APIs
export const runtime = "nodejs";

function partyFromProfile(
  profile: {
    name: string | null; profession: string; location?: string | null;
    rpps?: string | null; numeroOrdre?: string | null; adresse?: string | null;
    siret?: string | null; titulaireKind?: string | null;
  },
  location: string
): ContractParty {
  return {
    name:        profile.name ?? "",
    // Dénomination légale, pas l'usage courant : un contrat désigne un
    // « masseur-kinésithérapeute ». Source unique et typée dans lib/professions.
    profession:  professionLabel(profile.profession, "contrat"),
    location,
    rpps:        profile.rpps ?? null,
    numeroOrdre: profile.numeroOrdre ?? null,
    adresse:     profile.adresse ?? null,
    siret:       profile.siret ?? null,
    isStructure: profile.titulaireKind === "STRUCTURE",
    // Valeur d'enum, en plus du libellé : elle choisit le VOCABULAIRE de l'ordre concerné
    // (« N° Ordre » chez le CNOMK, « n° ordinal » chez le CNOI). Voir party-identity.tsx.
    professionEnum: profile.profession,
  };
}

interface Params { params: Promise<{ matchId: string }> }

// Télécharge une signature du bucket privé "signatures" et la renvoie en data URL base64
async function fetchSignatureDataUrl(path: string | null): Promise<string | null> {
  if (!path) return null;
  try {
    const { data, error } = await getSupabaseAdmin().storage.from("signatures").download(path);
    if (error || !data) return null;
    const buf = Buffer.from(await data.arrayBuffer());
    const ext = path.split(".").pop();
    const mime = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
    return `data:${mime};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user?.profileId) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
  const profileId = session.user.profileId as string;
  const { matchId } = await params;

  // Récupération du match avec tous les profils et missions
  const match = await prisma.match.findUnique({
    where: { id: matchId },
    include: {
      profileA: true,
      profileB: true,
      missionA: true,
      missionB: true,
      remplace: true,
    },
  });

  if (!match) return NextResponse.json({ error: "Match introuvable" }, { status: 404 });

  // Vérifier l'appartenance — les deux parties, ou l'assistant désigné comme remplacé (27/10).
  const role = roleDansLeMatch(match, profileId);
  if (!role) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  // NOTE (31/08) — un refus inconditionnel du salariat se trouvait ICI, hérité de la section 161
  // (« le contrat de travail est établi par l'établissement, hors plateforme »). Il a été retiré,
  // pas déplacé : la section 217 sait désormais produire un contrat de travail. Tant qu'il
  // subsistait, il interceptait toute STRUCTURE une centaine de lignes AVANT la bifurcation
  // salariée, qui n'était donc jamais atteinte — vérifié à l'exécution le 31/08, la route
  // répondait 422 sur un cas CDI kiné parfaitement valide.
  //
  // Le refus n'a pas disparu pour autant : les trois gabarits salariés non écrits sont refusés
  // par la bifurcation elle-même, avec le motif exact (profession + nature CDI/CDD) au lieu d'un
  // message générique qui affirmait à tort que la plateforme ne saurait jamais le faire.

  // Accès Premium — via le helper unifié (mode gratuit global + grâce billing, section 100),
  // ou partenaire CPTS (Premium gratuit, item 25). Cohérent avec /annonces et /match/[id].
  const myProfile = role === "REMPLACE" && match.remplace ? match.remplace : role === "A" ? match.profileA : match.profileB;
  const mp = myProfile as typeof myProfile & { subscriptionPlan: SubscriptionPlan; billingTriggeredAt?: Date | null; institutionalPartner?: boolean; isFounding?: boolean };
  const allowed = mp.institutionalPartner || await hasPremiumAccess({ subscriptionPlan: mp.subscriptionPlan, billingTriggeredAt: mp.billingTriggeredAt, isFounding: mp.isFounding, estStructure: myProfile.titulaireKind === "STRUCTURE" });
  if (!allowed) {
    return NextResponse.json({ error: "Fonctionnalité réservée aux abonnés Premium" }, { status: 403 });
  }

  // Verrou d'état (indépendant de l'abonnement, section signature/137) : le PDF OFFICIEL
  // (signatures apposées, sans filigrane) n'est téléchargeable qu'une fois les DEUX
  // signatures présentes — verrou inchangé (commit 8561438). Avant cela, seul un
  // BROUILLON filigrané « DOCUMENT NON OFFICIEL » est téléchargeable (draft=true),
  // pour que les parties relisent le contenu avant de signer à la main.
  const bothSigned = !!match.signatureTitulaireUrl && !!match.signatureRemplacantUrl;
  const isDraft = new URL(req.url).searchParams.get("draft") === "true";
  if (!isDraft && !bothSigned) {
    return NextResponse.json(
      { error: "Le contrat doit être signé par les deux parties avant de télécharger le PDF officiel." },
      { status: 409 }
    );
  }

  // Identifier TITULAIRE et l'autre partie — source unique (section 238), partagée avec
  // `contrat-info`. Les deux routes refaisaient ce partage chacune de leur côté, et n'en tiraient
  // pas le même type de contrat.
  const { profilTitulaire: profileTitulaire, profilCandidat: profileAutre,
          missionTitulaire, missionCandidat: missionAutre } = cotesDuMatch(match);
  // Côté remplacé du CONTRAT : l'assistant désigné s'il y en a un (27/10), sinon le titulaire.
  // `profileTitulaire` garde le choix du gabarit (profession, cabinet, salariat) ; seule
  // l'identité de la partie qui signe change.
  const signataireTitulaire = match.remplace ?? profileTitulaire;

  // Identité contractuelle (section 150) — blocage dur si activé et une des 2 parties
  // incomplète (RPPS/N° Ordre/adresse praticiens, SIRET/adresse structures). En phase
  // d'avertissement (flag off), on laisse générer avec des placeholders « à compléter ».
  if (await isContractProfileEnforced()) {
    // Les deux SIGNATAIRES — le lecteur en fait partie, sauf le titulaire du compte qui suit le
    // contrat d'un assistant remplacé.
    const missSelf  = missingContractFields(signataireTitulaire);
    const missOther = missingContractFields(profileAutre);
    if (missSelf.length > 0 || missOther.length > 0) {
      return NextResponse.json(
        { error: "Identité contractuelle incomplète — complétez votre profil (et l'autre partie le sien) avant de générer le contrat." },
        { status: 422 }
      );
    }
  }
  // Type de contrat : mission du titulaire, sinon mission de l'autre partie.
  //
  // AUCUN REPLI (section 210). Ce calcul retombait sur REMPLACEMENT quand aucune des deux
  // missions n'existait — un gabarit choisi par défaut, sans le moindre signal à l'écran ni
  // dans le PDF. Inoffensif tant qu'un match porte toujours au moins une mission, mais c'est
  // désormais possible : l'unicité repose sur la paire de missions (section 209) et missionBId
  // est nullable. Le jour où une mise en relation naîtra sans mission des deux côtés, deviner
  // produirait un contrat de REMPLACEMENT pour un assistanat — un document juridique faux,
  // signé, sans que rien ne l'ait dit.
  //
  // On refuse. Un contrat absent se remarque et se corrige ; un contrat faux se découvre trop
  // tard. C'est la règle d'écriture opposable appliquée au document lui-même.
  const missionType = typeDeMissionDuContrat(missionTitulaire, missionAutre) as MissionType | null;
  if (!missionType) {
    return NextResponse.json(
      {
        error:
          "Impossible de générer le contrat : aucune annonce n'est rattachée à cette mise en " +
          "relation, le type de contrat ne peut donc pas être déterminé. Rattachez l'annonce " +
          "concernée avant de poursuivre.",
      },
      { status: 422 },
    );
  }

  const locationTitulaire = lieuTravailParDefaut(missionTitulaire, profileTitulaire);
  const locationAutre     = missionAutre?.location ?? profileAutre.name ?? "domicile";

  const titulaireParty = partyFromProfile(signataireTitulaire, locationTitulaire);
  const autreParty     = partyFromProfile(profileAutre, locationAutre);

  // Paramètres : les termes FIGÉS à la première signature s'il y en a (27/10, lib/contrats/termes)
  // — les deux parties signent et téléchargent alors le même contrat — sinon ceux de l'écran.
  const sp = parametresDuContrat(match.termesContrat, new URL(req.url).searchParams);
  const rayonKm      = Math.max(1, parseInt(sp.get("rayonKm")      ?? "20", 10));
  const dureeAns     = Math.max(1, parseInt(sp.get("dureeAns")     ?? "2",  10));
  const periodeEssai = sp.get("periodeEssai") === "true";
  const retrocessionPct = parseInt(sp.get("retrocessionPct") ?? String(missionTitulaire?.retrocessionRate ?? 70), 10);
  // Repli sur la redevance de l'ANNONCE (section 296), comme la rétrocession ci-dessus : le
  // défaut figé de 40 % ignorait un « 25 % » publié par le cabinet.
  const redevancePct    = parseInt(sp.get("redevancePct")    ?? String(missionTitulaire?.retrocessionRate ?? 40), 10);
  // Article « Redevance » rédigé selon le mode de l'annonce du cabinet — c'est lui qui propose
  // les conditions. Le taux, lui, reste réglable à la génération.
  const redevanceAnnonce = missionTitulaire
    ? {
        mode: missionTitulaire.retrocessionMode,
        rate: redevancePct,
        fixeEuros: missionTitulaire.retrocessionFixeEuros,
        plafondEuros: missionTitulaire.retrocessionPlafondEuros,
      }
    : null;

  // Clauses négociables in-app (section 164) — remplacent les placeholders figés des templates.
  const ALLOWED_MODES = ["Virement bancaire", "Chèque", "Espèces", "Autre"];
  const rawMode = sp.get("modePaiement") ?? "";
  const modePaiement = ALLOWED_MODES.includes(rawMode) ? rawMode : "Virement bancaire";
  const delaiDefaut = delaiPaiementJoursParDefaut(missionType);
  const delaiParsed = parseInt(sp.get("delaiPaiementJours") ?? String(delaiDefaut), 10);
  const delaiPaiementJours = Number.isFinite(delaiParsed) ? Math.min(60, Math.max(1, delaiParsed)) : delaiDefaut;
  const modalitesLocaux = (sp.get("modalitesLocaux") ?? "").slice(0, 600); // borne anti-débordement PDF
  // Clauses optionnelles des modèles kiné (24/10) — absentes ou inconnues = aucune phrase.
  const balneo = lireOption(sp.get("balneo"), OPTIONS_BALNEO);
  const aideTeletransmission = lireOption(sp.get("aideTeletransmission"), OPTIONS_TELETRANSMISSION);
  const assiette = lireOption(sp.get("assiette"), OPTIONS_ASSIETTE);

  // ── Période du contrat (section 237) ──────────────────────────────────────────────────────
  //
  // Résolue UNE FOIS ici, pour les sept gabarits. Chacun la dérivait auparavant pour son propre
  // compte, en recopiant la même expression : sept copies qu'aucun compilateur n'aurait pu garder
  // d'accord entre elles. Les dates saisies à l'écran priment ; à défaut, le repli d'annonce
  // d'origine s'applique, inchangé.
  //
  // Les missions ne sont pas modifiées. Une annonce dit ce que son auteur cherche, un contrat ce
  // qui a été convenu : écrire l'un dans l'autre changerait le feed d'un tiers depuis ici.
  const periodeDefaut = periodeParDefaut(missionTitulaire, missionAutre);
  const periode = periodeDemandee(sp, periodeDefaut);

  // Un contrat qui finit avant de commencer est un document faux. On refuse, plutôt que d'inverser
  // les bornes en silence : l'utilisateur saurait alors qu'il s'est trompé, pas le lecteur du PDF.
  if (periode.debut && periode.fin && periode.fin < periode.debut) {
    return NextResponse.json(
      { error: "La date de fin du contrat précède sa date de début." },
      { status: 422 },
    );
  }

  const generatedAt = new Date().toISOString();

  // Signatures photo (section 61) — apposées dans le PDF si présentes
  const signatureTitulaireImg  = await fetchSignatureDataUrl(match.signatureTitulaireUrl);
  const signatureRemplacantImg = await fetchSignatureDataUrl(match.signatureRemplacantUrl);

  // ── Choix du gabarit (section 216) ────────────────────────────────────────────────────────
  //
  // La sélection se faisait sur `missionType` SEUL, ce qui supposait un gabarit unique par type.
  // Faux depuis les modèles infirmier : le remplacement en compte deux selon que le remplaçant
  // soit installé ou simplement autorisé, et l'assistanat n'existe pas dans cette profession.
  //
  // LES DEUX PARTIES DOIVENT EXERCER LA MÊME PROFESSION. Le feed le garantit — il borne chaque
  // lecteur à la sienne depuis le 17/08 — mais `Profile.profession` reste modifiable dans
  // /compte APRÈS la mise en relation. On refuse plutôt que de choisir l'une des deux : générer
  // un contrat de kiné entre un kiné et un infirmier serait un document faux et signé.
  if (profileTitulaire.profession !== profileAutre.profession) {
    return NextResponse.json(
      {
        error:
          "Impossible de générer le contrat : les deux parties ne déclarent pas la même " +
          "profession. Le modèle applicable dépend de l'ordre professionnel concerné.",
      },
      { status: 422 },
    );
  }

  // ── UN ÉTABLISSEMENT ÉTABLIT SON CONTRAT (22/10, arbitrage de JC) ──────────────────────────
  // Critère : le TYPE D'EMPLOYEUR, pas la profession (lib/contrats/gabaritsSalarie,
  // contratEtabliParLEmployeur). Refus AVANT toute bifurcation : ni modèle salarié (le CDD CNOMK
  // est écrit pour un kiné libéral remplacé), ni modèle libéral. Les cabinets ne changent pas.
  if (profileTitulaire.titulaireKind === "STRUCTURE") {
    return NextResponse.json(
      { error: "Le contrat de travail est établi par l'établissement : Soignect ne le génère pas." },
      { status: 422 },
    );
  }

  let element: ReturnType<typeof buildRemplacementPdf>;
  let filename: string;

  // ── SALARIAT : bifurcation AVANT la résolution libérale (section 217) ─────────────────────
  //
  // Le recruteur est une STRUCTURE → c'est un contrat de travail, pas un engagement libéral.
  // Cette bifurcation ne passe PAS par `MissionType` : ajouter `SALARIE` à l'enum aurait compilé
  // en silence dans 43 fichiers dont aucun ne l'énumère exhaustivement, et un salariat serait
  // sorti en contrat de collaboration libérale via le `else` final ci-dessous. Le champ qui
  // distingue les deux mondes existe déjà et pilote déjà le vocabulaire des formulaires.
  //
  // `missionType` reste la source de la nature CDI/CDD, via une table déclarée — voir
  // NATURE_PAR_MISSION et le commentaire qui l'accompagne : la même valeur d'enum désigne une
  // collaboration libérale chez un cabinet et un CDI chez une structure.
  // ── CE QUI DÉCIDE DU SALARIAT (section 262) ───────────────────────────────────────────────
  //
  // C'est désormais L'ANNONCE, plus le profil. Un cabinet libéral peut employer — le modèle CNOMK
  // du CDD est écrit mot pour mot pour « le masseur-kinésithérapeute LIBÉRAL » qui embauche son
  // remplaçant — et réserver le salariat aux structures rendait ce gabarit inatteignable par ceux
  // à qui il s'adresse.
  //
  // `titulaireKind === STRUCTURE` EST CONSERVÉ EN REPLI, et ce n'est pas de la prudence pour la
  // forme : les deux établissements en base ont publié AVANT cette section, donc avec
  // `estSalariat = false`. Retirer l'ancienne porte aurait basculé leurs contrats en libéral,
  // sans erreur et sans que rien ne le signale.
  //
  // Règle commune avec l'écran de contrat et la fiche de mise en relation (16/10,
  // lib/contrats/registre) : le repli sur la structure ne vaut que pour une annonce d'avant le
  // 22/09. Mesuré le 09/10 : les 4 annonces de structure sont toutes antérieures — aucun contrat
  // ne change de registre.
  const estSalariat = contratSalarie(missionTitulaire, profileTitulaire);

  if (estSalariat) {
    // La nature déclarée À LA PUBLICATION prime sur la dérivation par type de poste. Cette
    // dérivation (NATURE_PAR_MISSION) reste le repli des annonces d'avant, qui n'en portent pas.
    const natureAnnoncee = missionTitulaire?.natureSalariat;
    const nature: NatureContratTravail = natureDuContrat(missionTitulaire, missionType);
    const candidatsSalarie = gabaritsSalariePour(profileTitulaire.profession, nature);

    // Trois des quatre gabarits salariés ne sont pas écrits. Refus explicite, jamais un repli
    // sur un gabarit voisin : un contrat de travail rendu avec un modèle libéral serait un
    // document faux et signé.
    if (candidatsSalarie.length === 0 && contratFourniParEmployeur(profileTitulaire.profession)) {
      return NextResponse.json(
        { error: "Le contrat de travail de cette profession est établi par l'employeur : Soignect ne le génère pas." },
        { status: 422 },
      );
    }
    if (candidatsSalarie.length === 0) {
      return NextResponse.json(
        {
          error:
            `Impossible de générer le contrat : aucun modèle de contrat de travail (${nature}) ` +
            "n'est encore disponible pour cette profession.",
        },
        { status: 422 },
      );
    }

    const demandeSalarie = sp.get("gabaritId");
    const gabaritSalarie = candidatsSalarie.length === 1
      ? candidatsSalarie[0]
      : candidatsSalarie.find((g) => g.id === demandeSalarie);

    if (!gabaritSalarie) {
      return NextResponse.json(
        {
          error: "Plusieurs modèles de contrat de travail existent : précisez lequel s'applique.",
          choix: candidatsSalarie.map((g) => ({ id: g.id, libelle: g.libelle, source: g.source })),
        },
        { status: 422 },
      );
    }

    // Paramètres du contrat de travail, saisis à la génération comme pour les variantes
    // libérales. `temps` est une union discriminée : un temps partiel ne peut pas être construit
    // sans sa répartition horaire, que le Code du travail exige.
    const entierS = (cle: string, defaut: number, min: number, max: number) => {
      const v = parseInt(sp.get(cle) ?? String(defaut), 10);
      return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : defaut;
    };
    const texteS = (cle: string, max = 200) => (sp.get(cle) ?? "").slice(0, max);
    const heures = entierS("heuresHebdomadaires", HEURES_HEBDOMADAIRES_DEFAUT, 1, 48);
    const estPartiel = sp.get("tempsPartiel") === "true";
    const repartition = texteS("repartitionHoraire", 600)
      .split(";")
      .map((seg) => seg.split("|"))
      .filter((x) => x.length === 3 && x[0].trim())
      .map(([jour, debut, fin]) => ({ jour: jour.trim(), debut: debut.trim(), fin: fin.trim() }));

    // ── Rémunération : AUCUNE VALEUR PAR DÉFAUT (section 237, lot 2) ──────────────────────
    //
    // Le défaut valait `0`, et `0` n'est pas une valeur plausible : c'est l'absence de valeur.
    // Le gabarit ne le traitait pas comme un vide — il imprimait « une rémunération mensuelle
    // brute de 0 euros », phrase grammaticalement correcte et juridiquement fausse, sur un
    // document destiné à la signature. Vérifié au PDF avant correction.
    //
    // On refuse la génération plutôt que d'imprimer un repère. Y compris le BROUILLON : son objet
    // est la relecture avant signature, et laisser relire un salaire inventé serait pire que ne
    // rien produire. Un contrat absent se remarque, un contrat faux se découvre trop tard.
    const remBrut = sp.get("remunerationBrutMensuelle");
    const remuneration = remBrut === null || remBrut.trim() === ""
      ? null
      : entierS("remunerationBrutMensuelle", 0, 0, 1000000);
    if (remuneration === null || remuneration <= 0) {
      return NextResponse.json(
        {
          error:
            "Impossible de générer le contrat de travail : la rémunération mensuelle brute n'est " +
            "pas renseignée. Elle ne peut pas être devinée et constitue une mention obligatoire.",
        },
        { status: 422 },
      );
    }

    // Un temps partiel SANS répartition horaire est refusé : l'article L.3123-6 en fait une
    // mention obligatoire, et le gabarit imprimait « réparties comme suit : » suivi de rien.
    if (estPartiel && repartition.length === 0) {
      return NextResponse.json(
        {
          error:
            "Impossible de générer le contrat à temps partiel : la répartition des horaires entre " +
            "les jours de la semaine est une mention obligatoire (art. L.3123-6 du code du travail).",
        },
        { status: 422 },
      );
    }

    const essaiBrut = sp.get("periodeEssaiMois");

    if (gabaritSalarie.id === "KINE_SALARIAT_CDI") {
      element = buildKineSalariatCdiPdf({
        employeur: titulaireParty,
        salarie: autreParty,
        nature: { type: "CDI", debut: periode.debut },
        temps: estPartiel
          ? {
              type: "PARTIEL",
              heuresHebdomadaires: heures,
              repartition,
              heuresComplementairesMax: entierS("heuresComplementairesMax", HEURES_COMPLEMENTAIRES_DEFAUT, 0, 20),
            }
          : { type: "COMPLET", heuresHebdomadaires: heures },
        urssafVille: texteS("urssafVille", 80),
        numeroSecuriteSociale: texteS("numeroSecuriteSociale", 25),
        lieuTravail: texteS("lieuTravail") || locationTitulaire,
        periodeEssaiMois: essaiBrut === null || essaiBrut === "" ? null : entierS("periodeEssaiMois", PERIODE_ESSAI_MOIS_CDI_DEFAUT, 0, 8),
        remunerationBrutMensuelle: remuneration,
        caisseRetraite:   texteS("caisseRetraite", 120),
        regimeFraisSante: texteS("regimeFraisSante", 120),
        regimePrevoyance: texteS("regimePrevoyance", 120),
        nonConcurrence: {
          dureeMois:    entierS("nonConcurrenceDureeMois", NON_CONCURRENCE_DUREE_MOIS_DEFAUT, 0, 60),
          rayonKm,
          indemnitePct: entierS("nonConcurrenceIndemnitePct", NON_CONCURRENCE_INDEMNITE_PCT_DEFAUT, 0, 100),
          periodicite: sp.get("nonConcurrencePeriodicite") === "TRIMESTRIELLE" ? "TRIMESTRIELLE" : "MENSUELLE",
        },
        indemnitePrecaritePct: null, // sans objet en CDI
        preavisJours: entierS("preavisJours", PREAVIS_JOURS_DEFAUT, 0, 180),
        generatedAt, signatureTitulaireImg, signatureRemplacantImg, draft: isDraft,
      });
      filename = "contrat-travail-cdi.pdf";
    } else if (gabaritSalarie.id === "INFIRMIER_SALARIAT_CDD") {
      // ── CDD salarié infirmier (section 259) ────────────────────────────────────────────────
      //
      // Transcription d'un modèle-type CNOI, contrairement au CDI kiné qui est composé. Deux
      // écarts de données avec la branche ci-dessus, tous deux imposés par le modèle :
      //   · le préavis se compte en MOIS, pas en jours — on ne convertit pas l'unité d'un
      //     modèle officiel, ce serait déjà le réécrire ;
      //   · l'article 9 porte une clause véhicule, absente du modèle kiné, en deux branches.
      const vehiculeEmployeur = sp.get("vehicule") === "EMPLOYEUR";
      element = buildInfirmierSalariatCddPdf({
        employeur: titulaireParty,
        salarie: autreParty,
        // Le CDD n'a pas de forme CDI : sans date de fin, c'est un CDD SANS TERME PRÉCIS, qui
        // porte alors une durée minimale et un motif. Le repli n'invente pas de date.
        // La forme du CDD vient de l'ANNONCE quand elle est déclarée ; sinon on retombe sur la
        // présence d'une date de fin, qui était la seule information disponible avant la 262.
        nature: (natureAnnoncee === "CDD_TERME" || (natureAnnoncee !== "CDD_SANS_TERME" && periode.fin))
          ? { type: "CDD_TERME", debut: periode.debut, fin: periode.fin, renouvellementsMax: 2 }
          : {
              type: "CDD_SANS_TERME",
              debut: periode.debut,
              dureeMinimaleMois: entierS("dureeMinimaleMois", 1, 1, 18),
              motif: texteS("motifCdd", 200),
            },
        temps: estPartiel
          ? {
              type: "PARTIEL",
              heuresHebdomadaires: heures,
              repartition,
              heuresComplementairesMax: entierS("heuresComplementairesMax", HEURES_COMPLEMENTAIRES_DEFAUT, 0, 20),
            }
          : { type: "COMPLET", heuresHebdomadaires: heures },
        urssafVille: texteS("urssafVille", 80),
        numeroSecuriteSociale: texteS("numeroSecuriteSociale", 25),
        lieuTravail: texteS("lieuTravail") || locationTitulaire,
        periodeEssaiMois: essaiBrut === null || essaiBrut === "" ? null : entierS("periodeEssaiMois", PERIODE_ESSAI_MOIS_CDI_DEFAUT, 0, 8),
        remunerationBrutMensuelle: remuneration,
        caisseRetraite:   texteS("caisseRetraite", 120),
        regimeFraisSante: texteS("regimeFraisSante", 120),
        regimePrevoyance: texteS("regimePrevoyance", 120),
        // `dureeMois` à 0 = clause écartée. L'article 11 est marqué « facultative » par l'Ordre ;
        // le gabarit énonce alors son absence au lieu de se taire.
        nonConcurrence: {
          dureeMois:    entierS("nonConcurrenceDureeMois", NON_CONCURRENCE_DUREE_MOIS_DEFAUT, 0, 60),
          rayonKm,
          indemnitePct: entierS("nonConcurrenceIndemnitePct", NON_CONCURRENCE_INDEMNITE_PCT_DEFAUT, 0, 100),
          periodicite: sp.get("nonConcurrencePeriodicite") === "TRIMESTRIELLE" ? "TRIMESTRIELLE" : "MENSUELLE",
        },
        nonConcurrenceDetail: {
          moisDeReference:       entierS("nonConcurrenceMoisReference", NON_CONCURRENCE_MOIS_REFERENCE_DEFAUT, 1, 36),
          dommagesInteretsEuros: entierS("nonConcurrenceDommagesEuros", NON_CONCURRENCE_DOMMAGES_EUROS_DEFAUT, 0, 100000),
          renonciationJours:     entierS("nonConcurrenceRenonciationJours", NON_CONCURRENCE_RENONCIATION_JOURS_DEFAUT, 0, 90),
        },
        vehicule: vehiculeEmployeur
          ? {
              type: "EMPLOYEUR",
              designation: texteS("vehiculeDesignation", 120),
              usage: sp.get("vehiculeUsage") === "AUSSI_HORS_HORAIRES" ? "AUSSI_HORS_HORAIRES" : "PROFESSIONNEL",
            }
          : { type: "PERSONNEL" },
        indemnitePrecaritePct: entierS("indemnitePrecaritePct", INDEMNITE_PRECARITE_PCT_DEFAUT, 0, 100),
        preavisJours: entierS("preavisJours", PREAVIS_JOURS_DEFAUT, 0, 180), // hérité du socle, non imprimé ici
        preavisMois:  entierS("preavisMois", PREAVIS_MOIS_CDD_DEFAUT, 0, 12),
        lieuSignature: texteS("lieuSignature", 80) || locationTitulaire, // non imprimé par le CDD
        generatedAt, signatureTitulaireImg, signatureRemplacantImg, draft: isDraft,
      });
      filename = "contrat-travail-cdd-infirmier.pdf";
    } else if (gabaritSalarie.id === "INFIRMIER_SALARIAT_CDI") {
      // ── CDI salarié infirmier (section 260) ────────────────────────────────────────────────
      //
      // Même famille que le CDD ci-dessus, et mêmes données : `nature` est la seule bascule,
      // et l'indemnité de précarité n'existe pas — l'article correspondant n'est pas rendu.
      const vehiculeEmployeurCdi = sp.get("vehicule") === "EMPLOYEUR";
      element = buildInfirmierSalariatCdiPdf({
        employeur: titulaireParty,
        salarie: autreParty,
        nature: { type: "CDI", debut: periode.debut },
        temps: estPartiel
          ? {
              type: "PARTIEL",
              heuresHebdomadaires: heures,
              repartition,
              heuresComplementairesMax: entierS("heuresComplementairesMax", HEURES_COMPLEMENTAIRES_DEFAUT, 0, 20),
            }
          : { type: "COMPLET", heuresHebdomadaires: heures },
        urssafVille: texteS("urssafVille", 80),
        numeroSecuriteSociale: texteS("numeroSecuriteSociale", 25),
        lieuTravail: texteS("lieuTravail") || locationTitulaire,
        periodeEssaiMois: essaiBrut === null || essaiBrut === "" ? null : entierS("periodeEssaiMois", PERIODE_ESSAI_MOIS_CDI_DEFAUT, 0, 8),
        remunerationBrutMensuelle: remuneration,
        caisseRetraite:   texteS("caisseRetraite", 120),
        regimeFraisSante: texteS("regimeFraisSante", 120),
        regimePrevoyance: texteS("regimePrevoyance", 120),
        nonConcurrence: {
          dureeMois:    entierS("nonConcurrenceDureeMois", NON_CONCURRENCE_DUREE_MOIS_DEFAUT, 0, 60),
          rayonKm,
          indemnitePct: entierS("nonConcurrenceIndemnitePct", NON_CONCURRENCE_INDEMNITE_PCT_DEFAUT, 0, 100),
          periodicite: sp.get("nonConcurrencePeriodicite") === "TRIMESTRIELLE" ? "TRIMESTRIELLE" : "MENSUELLE",
        },
        nonConcurrenceDetail: {
          moisDeReference:       entierS("nonConcurrenceMoisReference", NON_CONCURRENCE_MOIS_REFERENCE_DEFAUT, 1, 36),
          dommagesInteretsEuros: entierS("nonConcurrenceDommagesEuros", NON_CONCURRENCE_DOMMAGES_EUROS_DEFAUT, 0, 100000),
          renonciationJours:     entierS("nonConcurrenceRenonciationJours", NON_CONCURRENCE_RENONCIATION_JOURS_DEFAUT, 0, 90),
        },
        vehicule: vehiculeEmployeurCdi
          ? {
              type: "EMPLOYEUR",
              designation: texteS("vehiculeDesignation", 120),
              usage: sp.get("vehiculeUsage") === "AUSSI_HORS_HORAIRES" ? "AUSSI_HORS_HORAIRES" : "PROFESSIONNEL",
            }
          : { type: "PERSONNEL" },
        indemnitePrecaritePct: null, // sans objet en CDI
        preavisJours: entierS("preavisJours", PREAVIS_JOURS_DEFAUT, 0, 180),
        preavisMois:  entierS("preavisMois", PREAVIS_MOIS_CDD_DEFAUT, 0, 12),
        lieuSignature: texteS("lieuSignature", 80) || locationTitulaire,
        generatedAt, signatureTitulaireImg, signatureRemplacantImg, draft: isDraft,
      });
      filename = "contrat-travail-cdi-infirmier.pdf";
    } else if (gabaritSalarie.id === "KINE_SALARIAT_CDD") {
      // ── CDD salarié kiné, remplacement (section 261) ───────────────────────────────────────
      //
      // La non-concurrence n'expose PAS sa durée : R.4321-130 la fixe à deux ans. Seuls le rayon
      // et la contrepartie se saisissent — voir l'en-tête du gabarit.
      element = buildKineSalariatCddPdf({
        employeur: titulaireParty,
        salarie: autreParty,
        // La forme du CDD vient de l'ANNONCE quand elle est déclarée ; sinon on retombe sur la
        // présence d'une date de fin, qui était la seule information disponible avant la 262.
        nature: (natureAnnoncee === "CDD_TERME" || (natureAnnoncee !== "CDD_SANS_TERME" && periode.fin))
          ? { type: "CDD_TERME", debut: periode.debut, fin: periode.fin, renouvellementsMax: 2 }
          : {
              type: "CDD_SANS_TERME",
              debut: periode.debut,
              dureeMinimaleMois: entierS("dureeMinimaleMois", 1, 1, 18),
              motif: texteS("motifAbsence", 200),
            },
        temps: estPartiel
          ? {
              type: "PARTIEL",
              heuresHebdomadaires: heures,
              repartition,
              heuresComplementairesMax: entierS("heuresComplementairesMax", HEURES_COMPLEMENTAIRES_DEFAUT, 0, 20),
            }
          : { type: "COMPLET", heuresHebdomadaires: heures },
        urssafVille: texteS("urssafVille", 80),
        numeroSecuriteSociale: texteS("numeroSecuriteSociale", 25),
        lieuTravail: texteS("lieuTravail") || locationTitulaire,
        motifAbsence: texteS("motifAbsence", 200),
        dateDeclarationPrealable: sp.get("dateDeclarationPrealable"),
        conseilDepartemental: texteS("conseilDepartemental", 80) || locationTitulaire,
        dureeMinimaleMois: entierS("dureeMinimaleMois", 1, 1, 18),
        periodeEssaiMois: essaiBrut === null || essaiBrut === "" ? null : entierS("periodeEssaiMois", PERIODE_ESSAI_MOIS_CDI_DEFAUT, 0, 8),
        remunerationBrutMensuelle: remuneration,
        caisseRetraite:   texteS("caisseRetraite", 120),
        regimeFraisSante: texteS("regimeFraisSante", 120),
        regimePrevoyance: texteS("regimePrevoyance", 120),
        nonConcurrence: {
          // Durée non exposée : fixée à deux ans par R.4321-130, le gabarit l'imprime en clair.
          dureeMois: 24,
          rayonKm,
          indemnitePct: entierS("nonConcurrenceIndemnitePct", NON_CONCURRENCE_INDEMNITE_PCT_DEFAUT, 0, 100),
          periodicite: sp.get("nonConcurrencePeriodicite") === "TRIMESTRIELLE" ? "TRIMESTRIELLE" : "MENSUELLE",
        },
        nonConcurrenceKine: {
          moisDeReference:        entierS("nonConcurrenceMoisReference", NON_CONCURRENCE_MOIS_REFERENCE_DEFAUT, 1, 36),
          renonciationJours:      entierS("nonConcurrenceRenonciationJours", NON_CONCURRENCE_RENONCIATION_JOURS_DEFAUT, 0, 90),
          indemniteViolationMois: entierS("nonConcurrenceViolationMois", NON_CONCURRENCE_VIOLATION_MOIS_DEFAUT, 1, 24),
        },
        indemnitePrecaritePct: entierS("indemnitePrecaritePct", INDEMNITE_PRECARITE_PCT_DEFAUT, 0, 100),
        preavisJours: entierS("preavisJours", PREAVIS_JOURS_DEFAUT, 0, 180), // hérité, non imprimé
        generatedAt, signatureTitulaireImg, signatureRemplacantImg, draft: isDraft,
      });
      filename = "contrat-travail-cdd-kine.pdf";
    } else {
      // Inatteignable aujourd'hui — un seul gabarit salarié est enregistré. Refus explicite
      // plutôt qu'un repli, pour que l'ajout du prochain gabarit sans branchement se voie.
      return NextResponse.json(
        { error: "Modèle de contrat de travail reconnu mais non encore branché à la génération." },
        { status: 500 },
      );
    }

  } else {
    // ── Résolution LIBÉRALE, inchangée depuis le 28/08 ───────────────────────────────────────
  const candidats = gabaritsPour(profileTitulaire.profession, missionType);

  // AUCUN GABARIT — même refus explicite que pour un `missionType` indéterminable. C'est le cas
  // d'un assistanat entre infirmiers, ou de toute profession dont les modèles ne sont pas encore
  // transcrits. Le formulaire de publication empêche déjà d'en arriver là ; cette garde couvre
  // les annonces publiées AVANT lui, et un changement de profession après coup.
  if (candidats.length === 0) {
    return NextResponse.json(
      {
        error:
          "Impossible de générer le contrat : aucun modèle n'existe pour ce type de mission dans " +
          "votre profession. Ce statut n'a pas nécessairement d'équivalent d'un ordre à l'autre.",
      },
      { status: 422 },
    );
  }

  // PLUSIEURS VARIANTES — le choix appartient aux parties, pas au produit. On ne prend pas la
  // première : les deux régimes de facturation du remplacement infirmier sont économiquement
  // opposés, et en choisir un par défaut inverserait le sens de l'argent sur un document signé.
  const gabaritDemande = sp.get("gabaritId");
  const gabarit = candidats.length === 1
    ? candidats[0]
    : candidats.find((g) => g.id === gabaritDemande);

  if (!gabarit) {
    return NextResponse.json(
      {
        error:
          "Plusieurs modèles de contrat existent pour ce type de mission : précisez lequel " +
          "s'applique avant de générer le document.",
        choix: candidats.map((g) => ({ id: g.id, libelle: g.libelle, quandLUtiliser: g.quandLUtiliser })),
      },
      { status: 422 },
    );
  }

  // Paramètres propres aux gabarits infirmier — saisis à la génération (décision du 27/08),
  // faute d'exister sur `Profile`. Bornés comme les autres, pour la même raison.
  const entier = (cle: string, defaut: number, min: number, max: number) => {
    const v = parseInt(sp.get(cle) ?? String(defaut), 10);
    return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : defaut;
  };
  const texte = (cle: string, max = 600) => (sp.get(cle) ?? "").slice(0, max);

  if (gabarit.id === "INFIRMIER_REMPLACEMENT_AUTORISATION") {
    element = buildRemplacementInfirmierAutorisePdf({
      remplace: titulaireParty,
      remplacant: {
        ...autreParty,
        autorisationNumero: texte("autorisationNumero", 60) || null,
        autorisationDate:   texte("autorisationDate", 40) || null,
        cpamRattachement:   texte("cpamRattachement", 120) || null,
      },
      startDate: periode.debut,
      endDate:   periode.fin,
      reversementDirectPct:          entier("reversementDirectPct", REVERSEMENT_PCT_DEFAUT, 0, 100),
      reversementDirectDelaiMois:    entier("reversementDirectDelaiMois", REVERSEMENT_DELAI_MOIS_DEFAUT, 0, 12),
      reversementTiersPayantPct:     entier("reversementTiersPayantPct", REVERSEMENT_PCT_DEFAUT, 0, 100),
      reversementTiersPayantDelaiMois: entier("reversementTiersPayantDelaiMois", REVERSEMENT_DELAI_MOIS_DEFAUT, 0, 12),
      rayonKm,
      preavisCommunAccordJours: entier("preavisCommunAccordJours", PREAVIS_COMMUN_ACCORD_JOURS_DEFAUT, 0, 180),
      preavisUnilateralJours:   entier("preavisUnilateralJours", PREAVIS_UNILATERAL_JOURS_DEFAUT, 0, 180),
      moyensMisADisposition: texte("moyensMisADisposition"),
      generatedAt, signatureTitulaireImg, signatureRemplacantImg, draft: isDraft,
    });
    filename = "contrat-remplacement-infirmier.pdf";
  } else if (gabarit.id === "INFIRMIER_REMPLACEMENT_CONFRERE") {
    element = buildRemplacementInfirmierConfrerePdf({
      remplace: titulaireParty, remplacant: autreParty,
      startDate: periode.debut,
      endDate:   periode.fin,
      // PARAMÈTRE PROPRE, ET NON LE `redevancePct` GÉNÉRIQUE (section 237, lot 3).
      //
      // Ce gabarit lisait `redevancePct`, le même nom que le curseur de redevance des contrats
      // kiné. Or ce curseur est MASQUÉ sur un remplacement — l'écran affiche celui de rétrocession
      // — mais sa valeur partait quand même : 40 %, jamais vue, jamais choisie. Le document
      // imprimait « Une redevance de 40 % » là où l'Ordre en constate 5 à 10, et où un taux élevé
      // s'apparenterait à un partage d'honoraires interdit (R.4312-30).
      //
      // Ici la redevance est versée PAR le remplaçant installé AU remplacé, à l'inverse du modèle
      // avec autorisation. Deux sens opposés ne peuvent pas partager un nom de paramètre : le
      // repli sur cette valeur par défaut est le comportement sûr quand rien n'est transmis.
      redevancePct: entier("redevanceCabinetPct", REDEVANCE_CABINET_PCT_DEFAUT, 0, 100),
      moyensMisADisposition: texte("moyensMisADisposition"),
      cabinetRemplacant:     texte("cabinetRemplacant", 200),
      preavisCommunAccordJours: entier("preavisCommunAccordJours", PREAVIS_COMMUN_ACCORD_JOURS_DEFAUT, 0, 180),
      preavisUnilateralJours:   entier("preavisUnilateralJours", PREAVIS_UNILATERAL_JOURS_DEFAUT, 0, 180),
      dureeInformationSollicitation: texte("dureeInformationSollicitation", 60),
      generatedAt, signatureTitulaireImg, signatureRemplacantImg, draft: isDraft,
    });
    filename = "contrat-remplacement-infirmier.pdf";
  } else if (gabarit.id === "INFIRMIER_COLLABORATION") {
    const partageBrut = sp.get("forfaitPartage");
    const forfaitPartage =
      partageBrut === "PARTS_EGALES" || partageBrut === "CHARGE_TRAVAIL" ? partageBrut : "TOUR_DE_ROLE";
    element = buildCollaborationInfirmierPdf({
      titulaire: titulaireParty, collaborateur: autreParty,
      startDate: periode.debut,
      dureeMois:          entier("dureeMois", dureeMoisParDefaut(missionTitulaire, missionAutre), 1, 240),
      renouvellementsMax: entier("renouvellementsMax", RENOUVELLEMENTS_MAX_DEFAUT, 0, 20),
      dureeMaxMois:       entier("dureeMaxMois", DUREE_MAX_MOIS_DEFAUT, 1, 480),
      redevancePct,
      jourVersementRedevance: entier("jourVersementRedevance", JOUR_VERSEMENT_REDEVANCE_DEFAUT, 1, 31),
      moyensMisADisposition:   texte("moyensMisADisposition"),
      recensementDispositions: texte("recensementDispositions"),
      forfaitPartage,
      forfaitRepartition:           texte("forfaitRepartition", 300),
      forfaitDelaiReversementJours: entier("forfaitDelaiReversementJours", FORFAIT_DELAI_REVERSEMENT_JOURS_DEFAUT, 0, 365),
      periodeEssaiMois:  entier("periodeEssaiMois", PERIODE_ESSAI_MOIS_INFIRMIER_DEFAUT, 0, 24),
      preavisEssaiJours: entier("preavisEssaiJours", PREAVIS_ESSAI_JOURS_DEFAUT, 0, 180),
      dureeInformationSollicitation: texte("dureeInformationSollicitation", 60),
      generatedAt, signatureTitulaireImg, signatureRemplacantImg, draft: isDraft,
    });
    filename = "contrat-collaboration-infirmier.pdf";
  } else if (gabarit.id === "ORTHOPHONISTE_REMPLACEMENT") {
    element = buildRemplacementOrthophonistePdf({
      remplace: titulaireParty, remplacant: autreParty,
      startDate: periode.debut,
      endDate:   periode.fin,
      motifAbsence:    texte("motifAbsence", 200),
      modeFacturation: sp.get("modeFacturation") === "FEUILLES_REMPLACE" ? "FEUILLES_REMPLACE" : "CPS_REMPLACANT",
      retrocessionPct: Math.min(100, Math.max(0, Number.isFinite(retrocessionPct) ? retrocessionPct : 80)),
      // 4 mois : préconisation FNO (notice, art. 6). 5 réunions au plus : art. 29 de la convention.
      fohMoisMin:  entier("fohMoisMin", 4, 0, 24),
      reunionsMax: entier("reunionsMax", 0, 0, 5),
      rayonKm,
      generatedAt, signatureTitulaireImg, signatureRemplacantImg, draft: isDraft,
    });
    filename = "contrat-remplacement-orthophoniste.pdf";
  } else if (gabarit.id === "MEDECIN_REMPLACEMENT_DOCTEUR" || gabarit.id === "MEDECIN_REMPLACEMENT_ETUDIANT") {
    // Modèles CNOM (19/12). Le taux est la part qui revient au remplaçant, comme ailleurs (repli :
    // celui de l'annonce, puis 70 %) ; le modèle n'en fixe aucun.
    const choix = <T extends string>(cle: string, permis: readonly T[], defaut: T): T => {
      const v = sp.get(cle) as T | null;
      return v && permis.includes(v) ? v : defaut;
    };
    element = buildRemplacementMedecinPdf({
      remplace: titulaireParty, remplacant: autreParty,
      variante: gabarit.id === "MEDECIN_REMPLACEMENT_ETUDIANT" ? "ETUDIANT" : "DOCTEUR",
      qualite: professionLabel(profileTitulaire.profession, "contrat"),
      startDate: periode.debut,
      endDate:   periode.fin,
      joursReguliers: texte("joursReguliers", 200),
      // Spécialiste sans taux transmis ni taux d'annonce : blanc à compléter, pas 70 % (19/12).
      retrocessionPct: (() => {
        const brut = sp.get("retrocessionPct") ?? missionTitulaire?.retrocessionRate
          ?? (estSpecialisteMedical(profileTitulaire.profession) ? null : 70);
        const n = brut === null ? NaN : parseInt(String(brut), 10);
        return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : null;
      })(),
      nonInstallation: choix("nonInstallation", ["RAYON", "RENONCIATION"] as const, "RAYON"),
      rayonKm,
      arbitrage: choix("arbitrage", ["AUCUN", "UNIQUE", "TROIS"] as const, "AUCUN"),
      urssafRemplacant:   texte("urssafRemplacant", 40),
      licenceNumero:      texte("licenceNumero", 60),
      licenceDelivreePar: texte("licenceDelivreePar", 120),
      licenceValidite:    texte("licenceValidite", 40),
      generatedAt, signatureTitulaireImg, signatureRemplacantImg, draft: isDraft,
    });
    filename = "contrat-remplacement-medecin.pdf";
  } else if (missionType === MissionType.REMPLACEMENT) {
    element = buildRemplacementPdf({
      remplace: titulaireParty, remplacant: autreParty,
      startDate:  periode.debut,
      endDate:    periode.fin,
      retrocessionPct,
      rayonKm, periodeEssai, generatedAt,
      modePaiement, delaiPaiementJours, modalitesLocaux, balneo, aideTeletransmission, assiette,
      signatureTitulaireImg, signatureRemplacantImg, draft: isDraft,
    });
    filename = "contrat-remplacement.pdf";
  } else if (missionType === MissionType.ASSISTANAT) {
    element = buildAssisanatPdf({
      titulaire: titulaireParty, assistant: autreParty,
      startDate: periode.debut,
      minMonths: missionTitulaire?.minMonths ?? missionAutre?.minMonths ?? null,
      redevancePct, rayonKm, dureeAns, periodeEssai, generatedAt,
      clauseRedevance: redevanceAnnonce
        ? clauseRedevance(redevanceAnnonce, redevancePct, "l'assistant", "la mise à disposition du cabinet et des équipements")
        : undefined,
      modePaiement, delaiPaiementJours, modalitesLocaux, balneo, aideTeletransmission,
      signatureTitulaireImg, signatureRemplacantImg, draft: isDraft,
    });
    filename = "contrat-assistanat.pdf";
  } else {
    element = buildCollaborationPdf({
      titulaire: titulaireParty, collaborateur: autreParty,
      startDate: periode.debut,
      minMonths: missionTitulaire?.minMonths ?? missionAutre?.minMonths ?? null,
      redevancePct, rayonKm, dureeAns, periodeEssai, generatedAt,
      clauseRedevance: redevanceAnnonce
        ? clauseRedevance(redevanceAnnonce, redevancePct, "le collaborateur", "la mise à disposition des locaux, du matériel et des équipements")
        : undefined,
      modePaiement, delaiPaiementJours, modalitesLocaux, balneo, aideTeletransmission,
      signatureTitulaireImg, signatureRemplacantImg, draft: isDraft,
    });
    filename = "contrat-collaboration.pdf";
  }

  }

  // ── Queue COMMUNE aux deux mondes : brouillon, rendu, notification, réponse ────────────────
  // Partagée volontairement. La première version de la branche salariée renvoyait son propre PDF,
  // et divergeait sur trois points sans que rien ne le signale : `inline` au lieu d'`attachment`,
  // pas de `Cache-Control: no-store` sur un document contractuel, et surtout AUCUN email
  // « contrat disponible » à l'autre partie. Dupliquer une fin de fonction, c'est accepter que
  // les deux copies divergent — ici elles l'avaient déjà fait avant le premier commit.
  // ── LE NOM DU FICHIER PORTE LA PÉRIODE (section 246) ─────────────────────────────────────
  //
  // Il était identique à chaque génération : `contrat-remplacement-brouillon.pdf`. Deux brouillons
  // de la MÊME mise en relation avec des dates différentes arrivaient donc dans le dossier de
  // téléchargement sous le même nom, le second suffixé « (1) » par le navigateur — et rien, ni
  // dans le nom ni dans le document, ne disait lequel portait quelle période. Le PDF n'affiche
  // qu'une date de génération, sans heure : deux brouillons du même jour sont identiques à l'œil.
  //
  // Signalé le 09/09 comme « les dates corrigées n'apparaissent pas dans le PDF ». Ni l'écran ni
  // la route n'étaient en cause — reproduits tous les deux, en local et en production, ils
  // transmettent et honorent la date saisie. Ce qui manquait, c'était de pouvoir distinguer deux
  // documents. Rouvrir le précédent donne exactement le symptôme décrit.
  const periodeNom = [periode.debut, periode.fin]
    .filter(Boolean)
    .map((d) => (d as string).slice(0, 10))
    .join("_");
  if (periodeNom) filename = filename.replace(/\.pdf$/, `-${periodeNom}.pdf`);
  if (isDraft) filename = filename.replace(/\.pdf$/, "-brouillon.pdf");

  const buffer = await renderToBuffer(element);

  // Email "contrat disponible" au remplaçant, quand c'est le titulaire qui le prépare.
  // Uniquement pour le PDF officiel — un aperçu brouillon ne déclenche aucune notification.
  if (!isDraft && profileId === profileTitulaire.id && profileAutre.id !== profileTitulaire.id) {
    const autreUser = await prisma.user.findFirst({
      where: { profile: { id: profileAutre.id } },
      select: { email: true, emailOptIn: true },
    });
    if (autreUser) {
      await sendContratEmail(autreUser.email, { matchId, optIn: autreUser.emailOptIn });
    }
  }

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type":        "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control":       "no-store",
    },
  });
}
