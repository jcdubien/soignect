import { prisma } from "@/lib/prisma";

// La ligne du titulaire dans son Planning (son « siège », section 188).
//
// Elle n'était créée qu'à la première absence déclarée (/api/absences) : un nouveau titulaire
// arrivait sur un Planning où il n'apparaissait pas lui-même (16/12). Le Planning d'un cabinet
// libéral la pose désormais dès l'ouverture ; /api/absences garde le même appel pour les
// comptes qui n'y sont pas encore passés. Idempotent : rien n'est créé si elle existe.
export async function assurerSiegeTitulaire(profileId: string): Promise<{ id: string; cree: boolean }> {
  const seat = await prisma.cabinetPost.findFirst({
    where: { cabinetId: profileId, isOwnerSeat: true },
    select: { id: true },
  });
  if (seat) return { id: seat.id, cree: false };
  const profile = await prisma.profile.findUnique({ where: { id: profileId }, select: { name: true } });
  const cree = await prisma.cabinetPost.create({
    data: {
      cabinetId: profileId, label: profile?.name ?? "Titulaire",
      postType: "TITULAIRE", isOwnerSeat: true, noticeMonths: 0,
    },
    select: { id: true },
  });
  return { id: cree.id, cree: true };
}
