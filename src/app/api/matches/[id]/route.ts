import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { computeAffinityScore } from "@/lib/deepseek";
import { checkDeepSeekBudget, recordDeepSeekCall } from "@/lib/deepseekBudget";
import { logMatchCancelled, logTraceEvent } from "@/lib/trace";
import { conclureRelation, estRecruteur } from "@/lib/relationConclue";
import { createNotification } from "@/lib/notifications";
import { libererPropositionClose } from "@/lib/propositionDirecte";
import { MatchStatus, Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

// PATCH /api/matches/[id] — met à jour le statut (item 12) OU recalcule le score IA
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user?.profileId) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const match = await prisma.match.findUnique({
    where: { id },
    include: { missionA: { include: { profile: true } }, missionB: { include: { profile: true } } },
  });

  if (!match) return NextResponse.json({ error: "Match introuvable" }, { status: 404 });

  const { profileAId, profileBId } = match;
  if (session.user.profileId !== profileAId && session.user.profileId !== profileBId) {
    return NextResponse.json({ error: "Interdit" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));

  // ── MISE À JOUR DU STATUT — DEUX VALEURS, PAS CINQ (item 12, resserré section 280) ─────────
  //
  // Cette route acceptait TOUTE valeur de l'enum, `EXPIRE` comprise, de la part de l'une ou
  // l'autre partie du match. Aucun écran n'y menait — `MatchStatusActions` n'envoie que
  // `CONFIRME` ou `DECLINE` — mais la porte était ouverte, et rien ne la surveillait.
  //
  // CE QU'ELLE AURAIT RENDU FAUX. L'initiateur se déduisait du STATUT et non de qui agit :
  // `EXPIRE` ⇒ `SYSTEME`. Vrai tant que l'automate de dormance (section 279) est le seul chemin
  // vers cette valeur ; faux à la seconde où un humain la poste. Un abandon humain se serait
  // compté comme une péremption système — c'est-à-dire exactement l'inverse de ce que la trace
  // sert à mesurer, et la même famille de contradiction que la 279 venait de fermer deux lignes
  // plus haut (une origine `DECLINE` posée pour un `EXPIRE`).
  //
  // `EXPIRE` n'est donc plus atteignable par une requête : il appartient à `lib/matchsDormants`,
  // qui écrit en base directement et constate que personne n'a agi — un constat que l'intéressé
  // ne peut pas poser sur lui-même sans se contredire. Le geste humain d'abandon existe déjà et
  // s'appelle `DECLINE`.
  //
  // `EN_ATTENTE` et `DISCUSSION` sortent au passage : le premier est l'état initial, le second
  // n'est posé par AUCUN code du dépôt (vérifié). Les accepter laissait écrire des états que le
  // produit ne produit pas.
  const GESTES_HUMAINS: string[] = [MatchStatus.CONFIRME, MatchStatus.DECLINE];
  const status = (body as { status?: string }).status;
  if (status !== undefined) {
    if (!GESTES_HUMAINS.includes(status)) {
      return NextResponse.json(
        { error: "Statut non modifiable depuis cette action : seuls « confirmer » et « décliner » sont des gestes humains." },
        { status: 400 },
      );
    }
    // Une relation déclinée s'arrête là : c'est une annulation, même sans suppression. Tracée au
    // même titre, pour que la fiabilité du marché se mesure sur tous les abandons et pas
    // seulement sur ceux qui effacent leurs traces.
    if (status === MatchStatus.DECLINE) {
      const viewerId = session.user.profileId as string;
      const acteur = viewerId === profileAId ? match.missionA?.profile : match.missionB?.profile;
      logMatchCancelled(match, {
        origine: "DECLINE",
        initiateur: acteur?.type === "TITULAIRE" ? "CABINET" : "CANDIDAT",
      });
    }
    // « Contrat signé hors Soignect » (16/10) : CONFIRME n'est plus un simple statut. Le bouton
    // « Confirmer » le posait de l'une ou l'autre partie, sans rien fermer — ni l'annonce, ni les
    // dates du candidat. Il devient la signature déclarée : réservée au RECRUTEUR (c'est son
    // annonce qui se ferme), et elle fait exactement ce que fait la double signature dans
    // Soignect (lib/relationConclue), facturation exceptée (décision du 16/10).
    if (status === MatchStatus.CONFIRME) {
      const viewerId = session.user.profileId as string;
      const moi = await prisma.profile.findUnique({ where: { id: viewerId }, select: { type: true } });
      if (!estRecruteur(moi?.type)) {
        return NextResponse.json(
          { error: "Seul le recruteur déclare le contrat signé : c'est son annonce qui se ferme." },
          { status: 403 },
        );
      }
      if (match.status !== MatchStatus.EN_ATTENTE && match.status !== MatchStatus.DISCUSSION) {
        return NextResponse.json({ error: "Cette mise en relation n'est plus en cours." }, { status: 409 });
      }
      await conclureRelation(id);
      const cote = match.missionA?.profileId === viewerId ? match.missionA : match.missionB ?? match.missionA;
      logTraceEvent({
        eventType: "CONTRACT_SIGNED_HORS_SOIGNECT",
        matchId: id,
        missionId: cote?.id ?? null,
        commune: cote?.location ?? null,
        missionType: cote?.missionType ?? null,
      });
      const autreId = viewerId === profileAId ? profileBId : profileAId;
      const autre = await prisma.profile.findUnique({ where: { id: autreId }, select: { user: { select: { id: true } } } });
      await createNotification({
        userId: autre?.user?.id,
        type: "signature",
        message: "Le recruteur a indiqué que le contrat est signé — vos dates sont réservées.",
        linkUrl: `/match/${id}`,
      });
      return NextResponse.json({ status: MatchStatus.CONFIRME });
    }
    const updated = await prisma.match.update({ where: { id }, data: { status: status as MatchStatus } });
    // Proposition directe déclinée : la brique « En attente » du titulaire ne reste pas à son nom.
    if (status === MatchStatus.DECLINE) await libererPropositionClose([match.missionAId, match.missionBId]);
    return NextResponse.json({ status: updated.status });
  }

  // Réaffectation de la mission cible côté utilisateur (item 10)
  const targetMissionId = (body as { targetMissionId?: string }).targetMissionId;
  if (targetMissionId) {
    const viewerId = session.user.profileId as string;
    // La nouvelle mission doit appartenir à l'utilisateur
    const mission = await prisma.mission.findUnique({
      where: { id: targetMissionId },
      select: { profileId: true },
    });
    if (!mission || mission.profileId !== viewerId) {
      return NextResponse.json({ error: "Mission invalide" }, { status: 400 });
    }
    // On met à jour le côté du match correspondant à l'utilisateur. Le score portait sur
    // l'ANCIEN couple d'annonces : le conserver le ferait passer pour l'évaluation du
    // nouveau. On le remet à « non calculé », charge à l'utilisateur de le relancer.
    const data = viewerId === profileAId ? { missionAId: targetMissionId } : { missionBId: targetMissionId };
    // Prisma.DbNull : mettre la colonne Json à NULL en base (null tout court y est refusé —
    // il désignerait la valeur JSON `null`, qui passerait pour un score enregistré).
    await prisma.match.update({ where: { id }, data: { ...data, aiScore: null, aiFactors: Prisma.DbNull } });
    return NextResponse.json({ ok: true, targetMissionId, rescoreNeeded: true });
  }

  // Calcul de la compatibilité du couple d'annonces. Déclencheur EXPLICITE : la branche
  // n'était atteignable qu'avec un corps de requête vide, que personne n'envoyait — les deux
  // appelants côté client postent toujours un status ou un targetMissionId. Le scoring était
  // donc du code mort, et un Match.aiScore à null le restait indéfiniment. Le corps vide reste
  // accepté pour ne rien casser.
  if (!match.missionA || !match.missionB) {
    return NextResponse.json({ error: "Missions manquantes pour le scoring" }, { status: 422 });
  }

  // Une seule formule dans toute l'application : celle du feed et des swipes. Le candidat est
  // le « swiper », l'annonce du cabinet la « mission » — c'est elle qui porte le type de poste,
  // donc le profil de pondération, et les bonus logement/véhicule.
  const [cabinetMission, candidatMission] =
    match.missionA.profile.type === "TITULAIRE"
      ? [match.missionA, match.missionB]
      : [match.missionB, match.missionA];

  const candidat = {
    bioTinder: candidatMission.bioTinder ?? candidatMission.profile.bioTinder,
    bio: candidatMission.profile.bio,
    specialties: candidatMission.specialties,
    startDate: candidatMission.startDate,
    endDate: candidatMission.endDate,
    minMonths: candidatMission.minMonths,
    location: candidatMission.location,
    zones: candidatMission.zones,
    dateFlexibility: candidatMission.profile.dateFlexibility,
    rechercheLogement: candidatMission.profile.rechercheLogement,
    rechercheVehicule: candidatMission.profile.rechercheVehicule,
    rechercheSecretariat: candidatMission.profile.rechercheSecretariat,
    rechercheExerciceCoordonne: candidatMission.profile.rechercheExerciceCoordonne,
  };
  const annonce = {
    bioTinder: cabinetMission.bioTinder ?? cabinetMission.profile.bioTinder,
    bio: cabinetMission.profile.bio,
    specialties: cabinetMission.specialties,
    estPoste: true,
    startDate: cabinetMission.startDate,
    endDate: cabinetMission.endDate,
    minMonths: cabinetMission.minMonths,
    location: cabinetMission.location,
    zones: cabinetMission.zones,
    dateFlexibility: cabinetMission.dateFlexibility,
    missionType: cabinetMission.missionType,
    logementPropose: cabinetMission.logementPropose,
    vehiculePropose: cabinetMission.vehiculePropose,
    secretairePresente: cabinetMission.secretairePresente,
    exerciceCoordonne: cabinetMission.exerciceCoordonne,
  };

  // Rate-limit DeepSeek (section 165) — au-delà du plafond, seule la composante « profils »
  // retombe sur le neutre ; les dates et la géographie restent calculées.
  const budgetOk = await checkDeepSeekBudget(session.user.profileId as string);
  const result = await computeAffinityScore(candidat, annonce, { skipDeepSeek: !budgetOk });
  if (budgetOk) void recordDeepSeekCall(session.user.profileId as string);

  const updated = await prisma.match.update({
    where: { id },
    data: {
      aiScore: result.total,
      aiFactors: { ...result.details, profile: result.weightProfile } as Prisma.InputJsonValue,
    },
  });

  return NextResponse.json({ aiScore: updated.aiScore, aiFactors: updated.aiFactors, scored: true });
}
