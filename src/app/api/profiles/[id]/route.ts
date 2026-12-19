import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { supprimerCompte } from "@/lib/suppressionCompte";
import { z } from "zod";
import { Profession, Region, TitulaireKind, Territoire } from "@prisma/client";
import { stripSensitiveProfile } from "@/lib/publicProfile";
import { isGuyaneOuverte } from "@/lib/platform";

export const dynamic = "force-dynamic";

const updateSchema = z.object({
  name: z.string().max(100).optional(),
  bio: z.string().max(300).optional(),
  bioTinder: z.string().max(700).optional(),
  photoUrl: z.string().url().optional(),
  isActive: z.boolean().optional(),
  region: z.nativeEnum(Region).optional(),
  // Île du compte et « voir aussi l'autre île » (section 376). Les annonces déjà publiées gardent
  // l'île où elles l'ont été ; les suivantes prennent la nouvelle.
  territoire: z.nativeEnum(Territoire).optional(),
  voirAutreTerritoire: z.boolean().optional(),
  profession: z.nativeEnum(Profession).optional(),
  // isVerified retiré du schéma user-facing (audit #5) : le badge « vérifié » ne doit PAS être
  // auto-attribuable. Il est posé uniquement par la vérification RPPS serveur (/api/rpps/verify)
  // ou par un admin (/api/admin/profiles/[id]).
  isEmployeur: z.boolean().optional(),
  titulaireKind: z.nativeEnum(TitulaireKind).optional(),
  // Ouverture au salariat (section 154) : réglable depuis « Mon compte », plus seulement à la
  // création d'une disponibilité. Le feed la lit sur le Profile à chaque requête — l'effet est
  // donc immédiat, sans republication.
  ouvertSalariat: z.boolean().optional(),
  // Identité contractuelle (section 150) — portée par le Profile, injectée dans le PDF
  rpps: z.string().max(20).nullable().optional(),
  numeroOrdre: z.string().max(30).nullable().optional(),
  adresse: z.string().max(200).nullable().optional(),
  siret: z.string().max(20).nullable().optional(),
  // Champs notifications (portés par User, section 50-51)
  phone: z.string().max(20).nullable().optional(),
  phoneCountry: z.string().max(4).optional(),
  whatsappOptIn: z.boolean().optional(),
  emailOptIn: z.boolean().optional(),
  notifyConsultation: z.boolean().optional(),
});

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  // Auth requise (audit permissions, section 165) : avant, cette route était ouverte et
  // renvoyait le Profile BRUT (RPPS/Ordre/adresse/SIRET + facturation + internes de classement)
  // à quiconque connaissait un ID (exposé dans le feed et les URLs /annonce/[id]).
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const profile = await prisma.profile.findUnique({
    where: { id },
    include: { missions: { where: { isActive: true } } },
  });
  if (!profile) {
    return NextResponse.json({ error: "Introuvable" }, { status: 404 });
  }

  // Le propriétaire (et l'admin) voient l'intégralité de leur profil ; un tiers reçoit une
  // version expurgée des champs sensibles (identité contractuelle, facturation, classement).
  const isOwner =
    profile.userId === session.user.id || (session.user as { role?: string }).role === "ADMIN";
  return NextResponse.json(isOwner ? profile : stripSensitiveProfile(profile));
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const profile = await prisma.profile.findUnique({ where: { id } });
  if (!profile) return NextResponse.json({ error: "Introuvable" }, { status: 404 });

  if (profile.userId !== session.user.id && (session.user as { role?: string }).role !== "ADMIN") {
    return NextResponse.json({ error: "Interdit" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { phone, phoneCountry, emailOptIn, notifyConsultation, whatsappOptIn, titulaireKind, ...profileData } = parsed.data;
  // Guyane fermée (18/12) : refusée sauf à l'administrateur (comptes d'essai) et au compte qui y est déjà.
  if (profileData.territoire === "GUYANE" && profile.territoire !== "GUYANE"
      && (session.user as { role?: string }).role !== "ADMIN" && !(await isGuyaneOuverte())) {
    return NextResponse.json({ error: "La Guyane n'est pas encore ouverte sur Soignect." }, { status: 400 });
  }

  const updated = await prisma.profile.update({
    where: { id },
    data: {
      ...profileData,
      // titulaireKind est la source de vérité ; isEmployeur (libellés) en est dérivé
      ...(titulaireKind !== undefined
        ? { titulaireKind, isEmployeur: titulaireKind === "STRUCTURE" }
        : {}),
    },
  });

  // Champs notifications → portés par le User lié
  if (phone !== undefined || phoneCountry !== undefined || emailOptIn !== undefined || notifyConsultation !== undefined || whatsappOptIn !== undefined) {
    await prisma.user.update({
      where: { id: profile.userId },
      data: {
        ...(phone !== undefined ? { phone } : {}),
        ...(phoneCountry !== undefined ? { phoneCountry } : {}),
        ...(whatsappOptIn !== undefined ? { whatsappOptIn } : {}),
        ...(emailOptIn !== undefined ? { emailOptIn } : {}),
        ...(notifyConsultation !== undefined ? { notifyConsultation } : {}),
      },
    });
  }

  return NextResponse.json(updated);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const profile = await prisma.profile.findUnique({ where: { id }, select: { userId: true } });
  if (!profile) return NextResponse.json({ error: "Introuvable" }, { status: 404 });

  if (profile.userId !== session.user.id && (session.user as { role?: string }).role !== "ADMIN") {
    return NextResponse.json({ error: "Interdit" }, { status: 403 });
  }

  // Suppression ORDONNÉE (section 230). Le `prisma.user.delete()` nu qui vivait ici échouait en
  // P2003 dès que le compte avait le moindre swipe, match, message, note ou poste de planning —
  // c'est-à-dire pour 28 comptes sur 32 au 04/09. Le détail de l'ordre et des deux relations à
  // détacher plutôt qu'à suivre vit dans lib/suppressionCompte, partagé avec la route admin.
  const r = await supprimerCompte(profile.userId);
  if (!r.supprime) {
    // 409 et non 500 : ce n'est pas une panne, c'est une condition nommée que l'utilisateur
    // peut lever. Le message dit quoi transférer.
    return NextResponse.json({ error: r.blocage?.motif, details: r.blocage?.details }, { status: 409 });
  }

  return NextResponse.json({ deleted: true, supprime: r.compte });
}
