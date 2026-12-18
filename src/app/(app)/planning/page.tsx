import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import PlanningBoard from "./PlanningBoard";
import { logTraceEvent } from "@/lib/trace";
import { avecDatesDuContrat } from "@/lib/contrats/datesSignees";
import { assurerSiegeTitulaire } from "@/lib/siegeTitulaire";

export const dynamic = "force-dynamic";

export default async function PlanningPage({ searchParams }: { searchParams: Promise<{ guide?: string }> }) {
  const { guide } = await searchParams;
  const session = await auth();
  if (!session?.user?.profileId) redirect("/login");

  const profileType = (session.user as { profileType?: string }).profileType;
  if (profileType !== "TITULAIRE") redirect("/annonces");

  const profileId = session.user.profileId as string;

  // Usage soutenu du Planning Board (section 100 critère 2) — trace fire-and-forget,
  // servira à compter les semaines d'activité distinctes.
  logTraceEvent({ eventType: "PLANNING_ACTIVE", profileId });

  const profile = await prisma.profile.findUnique({
    where: { id: profileId },
    select: { name: true, isEmployeur: true, titulaireKind: true },
  });
  const isEmployeur = (profile?.isEmployeur ?? false) || profile?.titulaireKind === "STRUCTURE";

  // Sa propre ligne, dès l'ouverture (16/12) : elle n'apparaissait qu'à la première absence.
  // Cabinet libéral seulement — un établissement n'occupe pas de poste dans son planning.
  if (!isEmployeur) await assurerSiegeTitulaire(profileId);

  // Charger tous les postes + leurs missions actives + matchs associés
  const postsBruts = await prisma.cabinetPost.findMany({
    where: { cabinetId: profileId },
    include: {
      // Compte assistant rattaché (section 153) — pour afficher le lien + le bouton détacher.
      linkedUser: { select: { id: true, email: true, profile: { select: { name: true } } } },
      missions: {
        include: {
          matchesA: {
            include: {
              profileB: { select: { id: true, name: true, type: true } },
              missionB: { select: { title: true, startDate: true, endDate: true } },
            },
          },
          matchesB: {
            include: {
              profileA: { select: { id: true, name: true, type: true } },
              missionA: { select: { title: true, startDate: true, endDate: true } },
            },
          },
        },
      },
    },
    // Le siège du détenteur en tête : c'est SA ligne, elle reste en haut du planning.
    orderBy: [{ isOwnerSeat: "desc" }, { createdAt: "asc" }],
  });
  // Les dates du CONTRAT SIGNÉ priment sur celles de l'annonce (17/11, lib/contrats/datesSignees).
  // Appliqué ici, à l'entrée du Planning, et non dans la brique : zones non couvertes, alertes et
  // chevauchements se calculent tous sur ces mêmes dates. `include` charge déjà les termes figés
  // et les deux signatures (champs scalaires de Match).
  const posts = postsBruts.map((post) => ({
    ...post,
    missions: post.missions.map((m) => avecDatesDuContrat(m, [...m.matchesA, ...m.matchesB])),
  }));

  // Récupérer les missions du cabinet non encore liées à un poste (hors absences)
  const unlinkedMissions = await prisma.mission.findMany({
    where: { profileId, cabinetPostId: null, isActive: true, isSelfPresence: false },
    // briqueStatus : sert à repérer les annonces EN RECHERCHE qui couvrent une absence du
    // titulaire, pour l'afficher sur sa ligne (elles n'ont pas de cabinetPostId à quoi se lier).
    select: {
      id: true, title: true, startDate: true, endDate: true, missionType: true, natureSalariat: true, briqueStatus: true, isActive: true, updatedAt: true,
      // Dates du contrat signé (17/11) — même règle que sur les lignes des postes.
      matchesA: { select: { termesContrat: true, signatureTitulaireAt: true, signatureRemplacantAt: true, finAnticipeeAt: true } },
      matchesB: { select: { termesContrat: true, signatureTitulaireAt: true, signatureRemplacantAt: true, finAnticipeeAt: true } },
    },
  }).then((ms) => ms.map(({ matchesA, matchesB, ...m }) => avecDatesDuContrat(m, [...matchesA, ...matchesB])));


  return (
    <PlanningBoard
      posts={posts}
      profileId={profileId}
      cabinetName={profile?.name ?? "Mon cabinet"}
      // ── DÉRIVÉ, PAS LU BRUT (section 262 bis) ─────────────────────────────────────────
      // Cet écran lisait la colonne `isEmployeur` telle quelle, alors que partout ailleurs —
      // session (lib/auth), formulaire de publication, mise à jour de profil — elle est dérivée
      // de `titulaireKind`. Un établissement dont la colonne héritée était restée à false lisait
      // donc un Planning au vocabulaire libéral (« créer une annonce », poste par défaut
      // TITULAIRE) tout en générant des contrats de travail. Constaté sur l'Hôpital Beauperthuy.
      //
      // `PlanningBoard` affirmait déjà l'équivalence en commentaire — « isEmployeur ⇔
      // titulaireKind === STRUCTURE » — sans que rien ne la garantisse ici.
      isEmployeur={isEmployeur}
      unlinkedMissions={unlinkedMissions}
      // Guide de démarrage (16/12) : un Planning encore vierge — aucun poste en dehors de sa
      // propre ligne, aucune période posée, aucune annonce. `?guide=absence` le rouvre sur sa
      // dernière étape juste après la création des postes, qui rend le Planning non vierge.
      guide={guide === "absence" ? "absence" : (
        posts.every((p) => p.isOwnerSeat && p.missions.length === 0) && unlinkedMissions.length === 0 ? "equipe" : null
      )}
    />
  );
}
