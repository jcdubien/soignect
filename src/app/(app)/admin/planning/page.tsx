import { prisma } from "@/lib/prisma";
import { exigerAdmin } from "@/lib/exigerAdmin";
import { LIBELLE_TERRITOIRE, territoireDe } from "@/lib/communes";
import { estCompteTest } from "@/lib/compteTest";
import PlanningsVidesClient from "./PlanningsVidesClient";

export const dynamic = "force-dynamic";

// Plannings vides (18/12) — titulaires dont le Planning n'a encore rien : aucun poste hors leur
// propre ligne, aucune période, aucune annonce. Même critère que le guide de démarrage
// (planning/page.tsx). Pour les appeler ou leur écrire soi-même : à ce stade, un contact humain
// vaut mieux qu'un rappel automatique. Le numéro ne descend pas ici (voir /api/admin/whatsapp).
export default async function AdminPlanningsVidesPage() {
  await exigerAdmin();
  // Comptes d'essai et administrateurs écartés (18/12) : personne à contacter là-dedans.
  const toutesLesAdresses = new Set((await prisma.user.findMany({ select: { email: true } })).map((u) => u.email.toLowerCase()));
  const candidats = await prisma.profile.findMany({
    where: {
      type: "TITULAIRE",
      isActive: true,
      user: { role: { not: "ADMIN" } },
      cabinetPosts: { none: { OR: [{ isOwnerSeat: false }, { missions: { some: {} } }] } },
      missions: { none: {} },
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true, name: true, territoire: true, createdAt: true, isEmployeur: true, titulaireKind: true,
      user: { select: { id: true, email: true, whatsappOptIn: true, phone: true } },
    },
  });
  const titulaires = candidats.filter((t) => !estCompteTest({ email: t.user.email, nom: t.name }, toutesLesAdresses));
  const ids = titulaires.map((t) => t.id);
  const [ouvertures, contacts] = await Promise.all([
    prisma.traceEvent.groupBy({
      by: ["profileId"], where: { eventType: "PLANNING_ACTIVE", profileId: { in: ids } },
      _max: { occurredAt: true },
    }),
    prisma.traceEvent.findMany({
      where: { eventType: "WHATSAPP_OUVERT", profileId: { in: ids } },
      select: { profileId: true, occurredAt: true, metadata: true },
      orderBy: { occurredAt: "desc" },
    }),
  ]);
  return (
    <PlanningsVidesClient
      lignes={titulaires.map((t) => ({
        userId: t.user.id,
        nom: t.name,
        email: t.user.email,
        etablissement: t.isEmployeur || t.titulaireKind === "STRUCTURE",
        territoire: LIBELLE_TERRITOIRE[territoireDe(t.territoire)],
        inscritLe: t.createdAt.toISOString(),
        derniereVisite: ouvertures.find((o) => o.profileId === t.id)?._max.occurredAt?.toISOString() ?? null,
        // Seulement le drapeau : le numéro sort au clic, pour une personne (/api/admin/whatsapp).
        joignableWhatsapp: t.user.whatsappOptIn && !!t.user.phone,
        contacteLe: contacts.find((c) => c.profileId === t.id && (c.metadata as { motif?: string } | null)?.motif === "planning")?.occurredAt.toISOString() ?? null,
      }))}
    />
  );
}
