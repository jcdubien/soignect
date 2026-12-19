import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hash } from "bcryptjs";
import { z } from "zod";
import { ProfileType, TitulaireKind, Profession, Territoire } from "@prisma/client";
import { sendWelcomeEmail } from "@/lib/email";
import { publicationPour, cibleVisibilitePour } from "@/lib/camp";
import { logTraceEvent } from "@/lib/trace";
import { isGuyaneOuverte } from "@/lib/platform";

export const dynamic = "force-dynamic";

const createProfileSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  type: z.nativeEnum(ProfileType),
  // ── PROFESSION OBLIGATOIRE (section 283) ─────────────────────────────────────────────────
  //
  // Elle était optionnelle, et le défaut de colonne (`KINESITHERAPEUTE`) faisait le reste. Ça se
  // tenait quand 100 % des inscrits étaient kinés ; à l'ouverture, c'est un piège : un infirmier
  // qui ne touche pas à la liste devient kiné EN SILENCE, et le cloisonnement ne lui montre
  // plus que des annonces de kinés — sans qu'aucun écran ne lui dise pourquoi.
  //
  // C'est exactement le défaut que la 278 corrigeait (une colonne qu'aucun écran ne demandait),
  // en plus petit : une valeur qui tombe au lieu d'être déclarée. `z.nativeEnum` refuse aussi
  // bien l'absence qu'une valeur inconnue — le défaut de colonne n'est plus atteignable par
  // cette route.
  //
  // LES 85 PROFILS EXISTANTS NE SONT PAS TOUCHÉS : la contrainte porte sur la CRÉATION, pas sur
  // la colonne. Leur `KINESITHERAPEUTE` reste, et il est vrai.
  profession: z.nativeEnum(Profession),
  // Nature du titulaire (Cabinet libéral vs Structure privée) posée dès l'inscription
  // pour l'entrée « Établissement ». Ignoré pour les remplaçants (défaut CABINET).
  titulaireKind: z.nativeEnum(TitulaireKind).optional(),
  // Île du compte (section 376) : celle de son tableau d'annonces. Absente = Guadeloupe.
  territoire: z.nativeEnum(Territoire).optional(),
  name: z.string().max(100).optional(),
  bio: z.string().max(300).optional(),
  bioTinder: z.string().max(700).optional(),
  photoUrl: z.string().url().optional(),
  phone: z.string().max(20).optional(),
  phoneCountry: z.string().max(4).optional(),
  emailOptIn: z.boolean().optional(),
  whatsappOptIn: z.boolean().optional(),
  acceptedTerms: z.boolean().optional(),
  // Invitation à rejoindre un poste (section 187) : rattachement automatique à l'inscription.
  inviteToken: z.string().max(200).optional(), // consentement légal (section 150)
  src: z.string().max(40).optional(), // provenance (page d'entrée, campagne) — section 86
});

// POST /api/profiles — inscription (profil simple, sans mission)
export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = createProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { email: rawEmail, password, type, profession, titulaireKind, territoire, name, bio, bioTinder, photoUrl, phone, phoneCountry, emailOptIn, whatsappOptIn, acceptedTerms, inviteToken, src } = parsed.data;
  // Email normalisé à la source : la connexion, check-email et forgot-password comparent tous
  // en minuscules. Enregistrer une saisie capitalisée créait un compte que son propriétaire ne
  // pouvait plus retrouver — et un doublon possible face à un compte déjà existant.
  const email = rawEmail.toLowerCase().trim();
  // Guyane fermée (18/12) : l'écran ne la propose pas, le serveur la refuse quand même.
  if (territoire === "GUYANE" && !(await isGuyaneOuverte())) {
    return NextResponse.json({ error: "La Guyane n'est pas encore ouverte sur Soignect." }, { status: 400 });
  }
  // Ne persiste la nature que pour un titulaire ; sinon on laisse le défaut (CABINET).
  const kind = type === "TITULAIRE" ? titulaireKind : undefined;

  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) {
    return NextResponse.json({ error: "Email déjà utilisé" }, { status: 409 });
  }

  const passwordHash = await hash(password, 12);
  const optIn = emailOptIn ?? true;

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      phone: phone ?? null,
      phoneCountry: phoneCountry ?? "GP",
      emailOptIn: optIn,
      // Consentement WhatsApp (23/10) : ne vaut qu'avec un numéro — sinon il n'autorise rien.
      whatsappOptIn: !!whatsappOptIn && !!phone?.trim(),
      acceptedTermsAt: acceptedTerms ? new Date() : null,
      profile: {
        // `profession` est désormais garantie par le schéma : plus de repli conditionnel, qui
        // n'aurait fait que masquer un jour une validation devenue inopérante.
        create: { type, name, bio, bioTinder, photoUrl, profession, ...(territoire ? { territoire } : {}), ...(kind ? { titulaireKind: kind } : {}) },
      },
    },
    include: { profile: true },
  });

  // Rattachement au poste invité (section 187). Aucune restriction de type : un co-titulaire
  // est traité comme un assistant — même compte déporté, même invitation, mêmes droits sur son
  // poste. La séparation de leurs spécificités viendra plus tard.
  // Silencieux en cas d'échec : un token périmé ou un poste déjà pris ne doit pas faire échouer
  // une inscription par ailleurs valide.
  if (inviteToken) {
    try {
      const inv = await prisma.posteInvitation.findUnique({ where: { token: inviteToken } });
      if (
        inv && inv.status === "PENDING" && inv.expiresAt > new Date() &&
        inv.invitedEmail.toLowerCase() === email
      ) {
        const post = await prisma.cabinetPost.findUnique({
          where: { id: inv.cabinetPostId },
          select: { id: true, linkedUserId: true, isOwnerSeat: true },
        });
        // Jamais le siège du détenteur : c'est SA ligne, elle ne se délègue pas.
        if (post && !post.linkedUserId && !post.isOwnerSeat) {
          await prisma.$transaction([
            prisma.cabinetPost.update({ where: { id: post.id }, data: { linkedUserId: user.id } }),
            prisma.posteInvitation.update({ where: { id: inv.id }, data: { status: "USED" } }),
          ]);
        }
      }
    } catch (e) {
      console.error("[register] rattachement invitation impossible:", e);
    }
  }

  // Email de bienvenue (fire-and-forget, respecte emailOptIn)
  const firstName = (name ?? "").trim().split(" ")[0] || "à vous";
  // « visible par les remplaçants » disait faux a un etablissement, qui recrute des salaries ;
  // et « visible par les cabinets » disait a un candidat qu'il ne s'expose qu'aux liberaux,
  // alors que les etablissements recrutent aussi. C'est le tout premier message recu.
  // La profession part avec le camp (section 278) : un cabinet dentaire ne doit pas lire
  // qu'il sera vu par des kinésithérapeutes. On relit celle RÉELLEMENT enregistrée plutôt que
  // la valeur reçue — elle peut être absente, et la colonne a son propre défaut.
  const cibleLabel = cibleVisibilitePour(type, user.profile?.profession);
  // Création de compte tracée (section 86) — aucun événement ne la capturait, si bien qu'on ne
  // pouvait pas relier une inscription à la page qui l'avait amenée. `src` vient d'un paramètre
  // d'URL : il documente une provenance, il n'accorde aucun droit.
  logTraceEvent({
    eventType: "SIGNUP",
    profileId: user.profile?.id ?? null,
    profession: user.profile?.profession ?? null,
    // `etablissement` (22/10) : le type seul ne distinguait pas un établissement d'un cabinet.
    metadata: { type, etablissement: kind === "STRUCTURE", src: src ?? "direct", parInvitation: !!inviteToken },
  });

  // Ce qui rend RÉELLEMENT visible, par camp (section 225) — source unique dans lib/camp,
  // partagée avec la relance (section 229).
  const publication = publicationPour(type);

  await sendWelcomeEmail(email, { firstName, cibleLabel, optIn, publication });

  return NextResponse.json(
    { id: user.id, email: user.email, profile: user.profile },
    { status: 201 }
  );
}
