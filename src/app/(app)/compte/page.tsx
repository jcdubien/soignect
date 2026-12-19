import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ACTIVE_MATCH_STATUSES } from "@/lib/feedFilters";
import { redirect } from "next/navigation";
import Link from "next/link";
import CompteForm from "./CompteForm";
import { isFreeAccessMode, isGuyaneOuverte } from "@/lib/platform";
import { souscriptionEnLigneOuverte } from "@/lib/tarifsPartenaire";
import { TERRITOIRES, territoiresOuverts } from "@/lib/communes";

export const dynamic = "force-dynamic";

// Sécurité : n'autoriser que des chemins internes relatifs comme cible de retour.
function safeReturnTo(v?: string): string | null {
  if (!v) return null;
  return v.startsWith("/") && !v.startsWith("//") ? v : null;
}

export default async function ComptePage({ searchParams }: { searchParams: Promise<{ photoError?: string; returnTo?: string }> }) {
  const { photoError, returnTo: rawReturnTo } = await searchParams;
  const returnTo = safeReturnTo(rawReturnTo);
  const session = await auth();
  if (!session?.user?.profileId) redirect("/login");

  const profileId = session.user.profileId as string;

  const profile = await prisma.profile.findUnique({
    where: { id: profileId },
    select: {
      id: true,
      name: true,
      bio: true,
      bioTinder: true,
      region: true,
      territoire: true,
      voirAutreTerritoire: true,
      profession: true,
      isVerified: true,
      subscriptionPlan: true,
      isFounding: true,
      type: true,
      photoUrl: true,
      secondaryPhotoUrl1: true,
      secondaryPhotoUrl2: true,
      isEmployeur: true,
      titulaireKind: true,
      ouvertSalariat: true,
      rpps: true,
      numeroOrdre: true,
      adresse: true,
      siret: true,
      user: { select: { phone: true, phoneCountry: true, emailOptIn: true, notifyConsultation: true, whatsappOptIn: true } },
    },
  });

  if (!profile) redirect("/login");
  const guyaneOuverte = await isGuyaneOuverte();

  // Pour REMPLACANT : charger les missions matchées pour la timeline
  let matchedMissions: {
    matchId: string;
    missionTitle: string;
    cabinetName: string | null;
    startDate: Date | null;
    endDate: Date | null;
    location: string | null;
    confirme: boolean;
  }[] = [];

  if (profile.type === "REMPLACANT" || profile.type === "ASSISTANT") {
    const matchesA = await prisma.match.findMany({
      // Relations vivantes seulement : une relation déclinée ou expirée n'a rien à faire sur
      // une frise de missions.
      where: { profileAId: profileId, status: { in: ACTIVE_MATCH_STATUSES } },
      select: {
        id: true,
        status: true,
        missionA: { select: { title: true, startDate: true, endDate: true, location: true } },
        profileB: { select: { name: true } },
      },
    });
    const matchesB = await prisma.match.findMany({
      // Relations vivantes seulement : une relation déclinée ou expirée n'a rien à faire sur
      // une frise de missions.
      where: { profileBId: profileId, status: { in: ACTIVE_MATCH_STATUSES } },
      select: {
        id: true,
        status: true,
        missionB: { select: { title: true, startDate: true, endDate: true, location: true } },
        profileA: { select: { name: true } },
      },
    });

    matchedMissions = [
      ...matchesA
        .filter(m => m.missionA)
        .map(m => ({
          matchId: m.id,
          missionTitle: m.missionA!.title,
          cabinetName: m.profileB?.name ?? null,
          startDate: m.missionA!.startDate,
          endDate: m.missionA!.endDate,
          location: m.missionA!.location,
          confirme: m.status === "CONFIRME",
        })),
      ...matchesB
        .filter(m => m.missionB)
        .map(m => ({
          matchId: m.id,
          missionTitle: m.missionB!.title,
          cabinetName: m.profileA?.name ?? null,
          startDate: m.missionB!.startDate,
          endDate: m.missionB!.endDate,
          location: m.missionB!.location,
          confirme: m.status === "CONFIRME",
        })),
    ];
  }

  // La suggestion « poste long terme » a QUITTÉ cet écran (section 272) : elle vit désormais
  // dans le fil, là où se fait le geste qui la déclenche. Mesuré ici : 9 remplaçants concernés,
  // 0 écartement, 0 publication — la page compte s'ouvre trop rarement pour la porter.

  return (
    <>
      {photoError && (
        <div className="mx-auto max-w-2xl px-4 pt-4">
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-800">
            ✅ Votre compte a bien été créé. En revanche l&apos;envoi de votre photo a échoué —
            vous pouvez l&apos;ajouter dès maintenant ci-dessous.
          </div>
        </div>
      )}
      {/* Bandeau de retour vers l'annonce en cours (item 15) */}
      {returnTo && (
        <div className="mx-auto max-w-2xl px-4 pt-4">
          <div className="bg-kine-50 border border-kine-200 rounded-xl px-4 py-3 text-sm text-kine-800 flex items-center justify-between gap-3">
            <span>
              {profile.photoUrl
                ? "✓ Photo ajoutée — vous pouvez reprendre votre annonce."
                : "Ajoutez votre photo ci-dessous, puis reprenez votre annonce."}
            </span>
            <Link href={returnTo} className="shrink-0 font-semibold text-kine-700 underline hover:text-kine-900">
              Reprendre mon annonce →
            </Link>
          </div>
        </div>
      )}
      {/* « Mes contrats » (04/11) : signés ou en cours, avec le PDF officiel. */}
      <div className="mx-auto w-full max-w-2xl px-4 pt-4">
        <Link
          href="/contrats"
          className="flex items-center justify-between gap-3 bg-white border border-gray-100 rounded-xl px-4 py-3 text-sm hover:border-kine-200 transition"
        >
          <span>
            <span className="font-semibold text-gray-800">Mes contrats</span>
            <span className="text-gray-500"> — signés ou en cours, PDF officiel</span>
          </span>
          <span className="text-kine-700 font-medium shrink-0">Ouvrir →</span>
        </Link>
      </div>
      <CompteForm
        profile={profile}
        matchedMissions={matchedMissions}
        souscriptionOuverte={souscriptionEnLigneOuverte(await isFreeAccessMode())}
        // Guyane proposée une fois ouverte, ou au compte qui y est déjà (18/12).
        territoires={TERRITOIRES.filter((t) => territoiresOuverts(guyaneOuverte).includes(t) || t === profile.territoire)}
      />
    </>
  );
}
