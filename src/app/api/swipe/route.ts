import { NextRequest, NextResponse } from "next/server";
import { unActeur } from "@/lib/libellesPoste";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { offreOuverteLe } from "@/lib/feedFilters";
import { z } from "zod";
import { Prisma, ProfileType, SwipeDirection } from "@prisma/client";
import { disponibiliteSurPeriode, finDePhrase, phraseConflit, type Disponibilite } from "@/lib/disponibiliteSurPeriode";
import { computeAffinityScore } from "@/lib/deepseek";
import { checkDeepSeekBudget, recordDeepSeekCall } from "@/lib/deepseekBudget";
import { sendNewRelationEmail } from "@/lib/email";
import { createNotification } from "@/lib/notifications";
import { signalerInteret } from "@/lib/interetSignale";
import { zonePrioritaireDe } from "@/lib/territoire";
import { logTraceEvent } from "@/lib/trace";
import { bonusSaisonnier } from "@/lib/desirability";
import { pickBestPeriode } from "@/lib/periodes";

export const dynamic = "force-dynamic";

const swipeSchema = z.object({
  swipedMissionId: z.string(),
  direction:       z.nativeEnum(SwipeDirection),
  targetMissionId: z.string().optional(), // TITULAIRE's active chip mission
});

// DELETE /api/swipe?missionId=… — annule un swipe (section 98) : la mission
// redevient visible dans le feed (le feed exclut les missions déjà swipées).
export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.profileId) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const missionId = searchParams.get("missionId");
  if (!missionId) {
    return NextResponse.json({ error: "missionId requis" }, { status: 400 });
  }
  const swiperId = session.user.profileId as string;
  await prisma.swipe.deleteMany({ where: { swiperId, swipedMissionId: missionId } });
  return NextResponse.json({ ok: true });
}

// POST /api/swipe — swipe avec calcul affinityScore (0-100) stocké sur la ligne Swipe
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.profileId) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = swipeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { swipedMissionId, direction, targetMissionId } = parsed.data;
  const swiperId = session.user.profileId as string;

  const swipedMission = await prisma.mission.findUnique({
    where: { id: swipedMissionId },
    include: { profile: true },
  });
  if (!swipedMission) {
    return NextResponse.json({ error: "Mission introuvable" }, { status: 404 });
  }
  if (swipedMission.profileId === swiperId) {
    return NextResponse.json({ error: "Impossible de swiper sa propre mission" }, { status: 400 });
  }

  // ── UNE CARTE RESTÉE À L'ÉCRAN APRÈS LA FIN DE SA PÉRIODE (section 298) ─────────────────────
  //
  // Le fil n'en sert plus, mais une carte déjà chargée côté client peut survivre à minuit, ou à
  // une dépublication. Un « intéressé » dessus posait un swipe, envoyait au cabinet « quelqu'un
  // s'intéresse à votre annonce » (3 emails mesurés le 13/10 pour des périodes passées) et pouvait
  // nouer une relation. On refuse AVANT toute écriture : aucune trace d'intérêt n'est posée.
  // Un « pas intéressé » reste accepté — il ne fait qu'écarter la carte, sans effet pour l'autre.
  const maintenant = new Date();
  if (direction === SwipeDirection.RIGHT) {
    // Une relation en cours ne ferme pas l'annonce : seule la signature le fait (feedFilters).
    const ouverte = await prisma.mission.findFirst({
      where: { id: swipedMissionId, ...offreOuverteLe(maintenant) },
      select: { id: true },
    });
    if (!ouverte) {
      return NextResponse.json(
        { error: "Cette annonce n'est plus proposée : sa période est terminée, ou elle a été retirée entre-temps.", plusProposee: true },
        { status: 409 },
      );
    }
  }

  // ── LE CANDIDAT EST-IL LIBRE SUR CES DATES ? (15/10) ────────────────────────────────────
  //
  // Un candidat qui retient une offre datée la retient pour ses jours à lui. Déjà pris sur TOUTE
  // la période (remplacement signé, dates bloquées), son intérêt est refusé AVANT toute
  // écriture, en disant pourquoi : le cabinet ne doit pas recevoir un intérêt qui ne peut pas
  // aboutir. Libre en partie ou sans disponibilité publiée sur ces dates, le geste passe, et
  // l'état revient au client, qui propose de publier les jours libres (lib/disponibiliteSurPeriode).
  let disponibilite: Disponibilite | null = null;
  if (direction === SwipeDirection.RIGHT && swipedMission.profile.type === ProfileType.TITULAIRE) {
    disponibilite = await disponibiliteSurPeriode(swiperId, swipedMission, maintenant);
    if (disponibilite?.etat === "PRIS") {
      return NextResponse.json(
        {
          error: finDePhrase(`Vous n'êtes pas libre sur ces dates : ${disponibilite.conflits.map(phraseConflit).join(", ")}`),
          pasLibre: true,
        },
        { status: 409 },
      );
    }
  }

  let affinityScore: number | undefined;
  // Période visée par le swipeur, conservée hors du bloc de scoring : la trace saisonnière en a
  // besoin plus bas, et la recalculer ferait un second appel à la base pour rien.
  let periodeSwipeur: { startDate: Date | null; endDate: Date | null } | null = null;
  let scoreDetails: object | undefined;
  // Résolu AVANT le scoring (section 270) et consommé plus bas par la création du match : seul
  // l'identifiant de l'annonce appariée est utilisé, le reste du swipe réciproque ne sert pas.
  let reciprocalSwipe: { swipedMissionId: string } | null = null;

  if (direction === SwipeDirection.RIGHT) {
    // ── LA RÉCIPROCITÉ SE RÉSOUT AVANT LE SCORING (section 270) ────────────────────────────
    //
    // Elle vivait APRÈS, et le score se calculait donc contre la puce sélectionnée pendant que
    // la mise en relation s'attachait, depuis la section 269, à l'annonce réellement retenue par
    // le candidat. `Swipe.affinityScore` — et `Match.aiScore`, qui en est l'instantané —
    // décrivaient alors un couple qui n'était pas celui du match. C'est exactement le défaut que
    // le commentaire du bloc de scoring décrivait déjà pour un autre repli : « le score notait
    // parfois un couple qui n'existait pas ».
    //
    // L'ORDRE DES EFFETS NE CHANGE PAS. La réciprocité n'est que de la LECTURE — elle interroge
    // les swipes de l'autre partie, jamais le mien, qui n'est pas encore écrit à ce stade. Le
    // budget DeepSeek, l'appel au modèle et l'upsert du swipe restent chacun exécutés une fois,
    // dans cet ordre, après elle.
    // La garde vaut DES DEUX CÔTÉS. Elle porte ci-dessous sur mes annonces ; elle doit aussi
    // porter sur celle que je viens de retenir, sinon un client resté ouvert sur une carte
    // périmée pourrait encore nouer une relation sur une mission qui n'est plus proposée.
    // Repéré en rejouant le correctif sur la base : une paire y apparaissait via un swipe
    // historique posé sur une annonce désormais inactive.
    // La garde sur l'annonce retenue est désormais le refus ci-dessus (section 298). Côté
    // swipeur, on écarte aussi ses annonces ÉCHUES : sans quoi la relation pouvait s'attacher
    // à un poste terminé.
    const mesOffres = await prisma.mission.findMany({
      where: { profileId: swiperId, ...offreOuverteLe(maintenant) },
      select: { id: true },
    });
    const reciprocalMissionFilter = { swipedMissionId: { in: mesOffres.map((m) => m.id) } };

    // Une même personne peut avoir retenu PLUSIEURS de mes annonces. Prendre la première
    // venue (findFirst, sans tri) liait la mise en relation à une annonce dont la période
    // n'avait parfois rien à voir avec celle du candidat — constaté en prod : une dispo
    // 7 sept → 7 oct appariée à une annonce 14 déc → 17 janv, deux périodes disjointes.
    // Le match partait donc sur un malentendu de dates. On retient l'annonce qui recouvre
    // le mieux la période visée ; à défaut d'information de dates, la plus récente.
    const reciprocalSwipes = await prisma.swipe.findMany({
      where: {
        swiperId: swipedMission.profileId,
        ...reciprocalMissionFilter,
        direction: SwipeDirection.RIGHT,
      },
      include: { swipedMission: { select: { startDate: true, endDate: true } } },
      orderBy: { createdAt: "desc" },
    });
    // La puce, désormais simple préférence : si le candidat a justement retenu l'annonce
    // sélectionnée, on rattache celle-là ; sinon on laisse `pickBestPeriode` choisir parmi
    // celles qu'il a vraiment retenues.
    const surLaPuce = targetMissionId
      ? reciprocalSwipes.filter((s) => s.swipedMissionId === targetMissionId)
      : [];
    const candidatesReciproques = surLaPuce.length > 0 ? surLaPuce : reciprocalSwipes;
    reciprocalSwipe = pickBestPeriode(candidatesReciproques, (s) => s.swipedMission, swipedMission);


    // ── Scoring, contre la mission qui sera RÉELLEMENT appariée ────────────────────────────
    // Le score compare l'annonce swipée à UNE de mes missions — encore faut-il que ce soit la
    // bonne. Le repli historique prenait findFirst({ isActive: true }), c'est-à-dire une mission
    // ARBITRAIRE (ordre d'insertion), pas celle qui sera appariée par le match quelques lignes
    // plus bas. Le score notait donc parfois un couple qui n'existait pas : constaté en prod,
    // deux lectures de la même paire à 25/25 et 6/25 en géographie selon le sens du swipe.
    // On applique ici le classement qui sert déjà à l'appariement — même règle, même résultat.
    //
    // LA DIVERGENCE QUE LA 269 AVAIT LAISSÉE EST FERMÉE (section 270). Elle disait : quand une puce
    // est sélectionnée, le score se calcule contre CETTE annonce alors que la mise en relation
    // s'attache à celle que le candidat a réellement retenue. Le bloc ci-dessus résout désormais la
    // réciprocité AVANT d'arriver ici, et `swiperMission` prend l'annonce appariée : `Swipe.
    // affinityScore` et `Match.aiScore`, qui en est l'instantané, décrivent le même couple.
    // Ce commentaire a survécu six jours à sa correction en annonçant un défaut réparé — motif
    // suffisant pour le réécrire plutôt que le supprimer.
    const [swiperProfile, swiperMission] = await Promise.all([
      prisma.profile.findUnique({ where: { id: swiperId } }),
      // L'annonce APPARIÉE d'abord : c'est elle que le match portera, donc elle que le score
      // doit décrire. À défaut d'appariement — aucun oui réciproque — on retombe sur la puce,
      // puis sur le meilleur recouvrement : dans ce cas aucun couple n'existe encore, et le
      // score ne peut que décrire l'hypothèse la plus plausible.
      reciprocalSwipe
        ? prisma.mission.findUnique({ where: { id: reciprocalSwipe.swipedMissionId } })
        : targetMissionId
          ? prisma.mission.findUnique({ where: { id: targetMissionId } })
          : prisma.mission
              .findMany({ where: { profileId: swiperId, isActive: true }, orderBy: { createdAt: "desc" } })
              .then((mes) => pickBestPeriode(mes, (m) => m, swipedMission)),
    ]);

    if (swiperMission) periodeSwipeur = { startDate: swiperMission.startDate, endDate: swiperMission.endDate };

    if (swiperProfile) {
      const missionProfile = swipedMission.profile;
      const swiperInput = {
        bioTinder: swiperProfile.bioTinder,
        bio: swiperProfile.bio,
        specialties: swiperMission?.specialties ?? [],
        estPoste: swiperProfile.type === "TITULAIRE",
        startDate: swiperMission?.startDate,
        endDate: swiperMission?.endDate,
        minMonths: swiperMission?.minMonths,
        location: swiperMission?.location ?? swipedMission.location,
        zones: swiperMission?.zones ?? [], // macro-zones souhaitées (section 138)
        dateFlexibility: swiperProfile.dateFlexibility,
        // Demandes du swipeur (Profile) ET offres de sa propre annonce (Mission) : le scoreur lit
        // désormais chaque critère des deux côtés, pour que la paire ait UN score quel que soit
        // le sens du swipe (section 190). Un cabinet qui swipe une disponibilité apporte ici son
        // logement et son secrétariat, qu'il ne transmettait pas auparavant.
        rechercheLogement: swiperProfile.rechercheLogement,
        rechercheVehicule: swiperProfile.rechercheVehicule,
        rechercheSecretariat: swiperProfile.rechercheSecretariat,
        rechercheExerciceCoordonne: swiperProfile.rechercheExerciceCoordonne,
        missionType: swiperMission?.missionType,
        logementPropose: swiperMission?.logementPropose,
        vehiculePropose: swiperMission?.vehiculePropose,
        secretairePresente: swiperMission?.secretairePresente,
        exerciceCoordonne: swiperMission?.exerciceCoordonne,
      };
      const missionInput = {
        bioTinder: swipedMission.bioTinder,
        bio: missionProfile.bio,
        specialties: swipedMission.specialties,
        estPoste: missionProfile.type === "TITULAIRE",
        startDate: swipedMission.startDate,
        endDate: swipedMission.endDate,
        minMonths: swipedMission.minMonths,
        location: swipedMission.location,
        zones: swipedMission.zones, // macro-zones couvertes (section 138)
        dateFlexibility: swipedMission.dateFlexibility,
        missionType: swipedMission.missionType,     // section 120 — profil de pondération
        // Offres de l'annonce swipée ET demandes du profil qui la porte — symétrique du bloc
        // ci-dessus. Une disponibilité de candidat n'a rien à « proposer », mais son profil
        // exprime les attentes qui décident quels bonus entrent au barème (section 190).
        logementPropose: swipedMission.logementPropose,
        vehiculePropose: swipedMission.vehiculePropose,
        secretairePresente: swipedMission.secretairePresente,
        exerciceCoordonne: swipedMission.exerciceCoordonne,
        rechercheLogement: missionProfile.rechercheLogement,
        rechercheVehicule: missionProfile.rechercheVehicule,
        rechercheSecretariat: missionProfile.rechercheSecretariat,
        rechercheExerciceCoordonne: missionProfile.rechercheExerciceCoordonne,
      };
      try {
        // Rate-limit DeepSeek (section 165) : au-delà du plafond, on saute l'appel API et le
        // score bio retombe sur le neutre — le swipe s'enregistre quand même.
        const budgetOk = await checkDeepSeekBudget(swiperId);
        const result = await computeAffinityScore(swiperInput, missionInput, { skipDeepSeek: !budgetOk });
        affinityScore = result.total;
        // scoreDetails inclut désormais le détail logement + le profil de pondération utilisé (section 120)
        scoreDetails  = { ...result.details, profile: result.weightProfile };
        if (budgetOk) void recordDeepSeekCall(swiperId, swipedMission.missionType);
      } catch (err) {
        console.error("[AffinityScore] Erreur:", err);
      }
    }
  }

  const scoreJson = scoreDetails !== undefined
    ? (scoreDetails as Prisma.InputJsonValue)
    : undefined;

  const swipe = await prisma.swipe.upsert({
    where: { swiperId_swipedMissionId: { swiperId, swipedMissionId } },
    create: { swiperId, swipedMissionId, direction, affinityScore, scoreDetails: scoreJson },
    update: { direction, affinityScore, scoreDetails: scoreJson },
  });

  let match = null;

  // Mesure territoriale (point 10) : le poste concerné est-il en zone prioritaire, et pour quel
  // client ? Calculé une fois, sans bloquer la réponse — une erreur rend simplement « null ».
  // Le poste est l'annonce du CABINET : celle qu'on swipe si c'est un candidat qui swipe.
  const zoneDuPoste = (lieu: string | null | undefined) =>
    zonePrioritaireDe(lieu, swipedMission.profile.profession).catch(() => null);
  const zoneSwipe = direction === SwipeDirection.RIGHT && swipedMission.profile.type === ProfileType.TITULAIRE
    ? zoneDuPoste(swipedMission.location)
    : Promise.resolve(null);

  if (direction === SwipeDirection.RIGHT) {
    // Traçabilité (section 86) — fire-and-forget
    void zoneSwipe.then((zone) => logTraceEvent({
      eventType: "SWIPE_RIGHT",
      missionId: swipedMissionId,
      // L'acteur : sans lui, /api/admin/ouverture ne peut pas rattacher le swipe à la
      // profession de celui qui swipe, et comptait 0 swipe pour toutes les professions.
      profileId: swiperId,
      commune: swipedMission.location,
      missionType: swipedMission.missionType,
      // `saisonnier` : la carte retenue beneficiait-elle du bonus mai-octobre (section 197) ?
      // Compter les declenchements ne suffit pas — c'est la CONVERSION qui dira si remonter ces
      // profils produit des mises en relation, ou seulement du mouvement dans l'ordre.
      metadata: {
        ...(affinityScore !== undefined ? { affinityScore } : {}),
        saisonnier:
          bonusSaisonnier(
            { startDate: swipedMission.startDate, endDate: swipedMission.endDate },
            periodeSwipeur,
          ) > 0,
        // Point 10 : intérêt porté à un poste de zone prioritaire — client et niveau.
        ...(zone ? { zone } : {}),
      },
    }));

    // ── LA RÉCIPROCITÉ SE CHERCHE SUR TOUTES MES OFFRES (section 269) ───────────────────────
    //
    // Avant, une puce d'annonce sélectionnée en haut du fil restreignait le contrôle à CETTE
    // SEULE annonce : « le candidat a-t-il swipé exactement la mission sélectionnée ? ». Un oui
    // réciproque posé sur une AUTRE de mes annonces était donc invisible, et jeté sans trace.
    //
    // Mesuré le 26/09 sur toute la base : **2 paires réciproques sur 14 n'avaient produit aucune
    // mise en relation** — 14 %. Mélisande ZOUAG avait retenu une annonce à 22:10, Jean-Charles
    // avait retenu sa disponibilité à 22:42 ; trente-deux minutes, deux oui, et rien.
    //
    // LA PUCE NE DISPARAÎT PAS, ELLE CHANGE DE RÔLE : elle ne filtre plus, elle PRÉFÈRE. Si le
    // candidat a justement retenu l'annonce sélectionnée, c'est elle qu'on rattache ; sinon
    // `pickBestPeriode` tranche entre celles qu'il a réellement retenues.
    //
    // ── POURQUOI `EST_UNE_OFFRE` ET PLUS SEULEMENT `isActive` ──────────────────────────────
    //
    // Élargir la recherche fait entrer d'un coup tous les swipes posés sur mes missions actives.
    // Or 10 d'entre eux portent sur des briques d'OCCUPATION — l'enregistrement de qui tient un
    // poste — qui fuyaient dans le feed avant la section 265. Avec le seul `isActive`, ce
    // correctif aurait créé des mises en relation sur « Christelle » et « Assistant 1 », c'est-à-
    // dire sur des personnes déjà en poste. Le resserrage n'est donc pas un ajout : il est ce qui
    // rend l'élargissement sûr.
    if (reciprocalSwipe) {
      const profileAId = swiperId < swipedMission.profileId ? swiperId : swipedMission.profileId;
      const profileBId = swiperId < swipedMission.profileId ? swipedMission.profileId : swiperId;

      // missionA = côté A du couple ordonné, missionB = côté B — mêmes conventions que la
      // création ci-dessous, calculées ici pour servir aussi au garde d'unicité.
      // L'annonce rattachée est celle que le candidat a RÉELLEMENT retenue. Prendre
      // `targetMissionId` d'office aurait attaché la relation à une annonce qu'il n'a jamais
      // vue — c'était sans conséquence tant que le filtre garantissait que les deux coïncidaient,
      // ça ne l'est plus maintenant que la recherche est large.
      const mySideMissionId = reciprocalSwipe.swipedMissionId;
      const missionAId = profileAId === swiperId ? mySideMissionId : swipedMissionId;
      const missionBId = profileAId === swiperId ? swipedMissionId : mySideMissionId;

      // Le garde portait sur la PAIRE DE PERSONNES : deux profils ne pouvaient avoir qu'une
      // seule relation, tous types confondus (section 209). Il porte désormais sur la PAIRE DE
      // MISSIONS, comme l'index en base — un cabinet et un candidat ouverts à la fois au
      // remplacement et à l'assistanat peuvent mener les deux.
      // findFirst et non findUnique : la contrainte est un index d'expression, Prisma ne génère
      // pas de clé composée pour elle.
      const existing = await prisma.match.findFirst({ where: { missionAId, missionBId } });

      if (!existing) {
        // Score du match = INSTANTANÉ du score de compatibilité au moment de la mise en
        // relation. Il n'existe plus de second calcul : le scoring dédié aux matchs était un
        // doublon LLM sans pondération, que l'interface contournait déjà et qui a rendu zéro
        // sur tout pendant des semaines sans que rien ne le signale. Une seule formule, celle
        // qui s'affiche partout — et qui vient d'être calculée quelques lignes plus haut pour
        // ce swipe même : on l'enregistre telle quelle, sans rappeler le modèle.
        const aiScore   = affinityScore;
        const aiFactors = scoreJson;

        match = await prisma.match.create({
          data: {
            profileAId,
            profileBId,
            missionAId,
            missionBId,
            aiScore,
            aiFactors,
          },
          include: { profileA: true, profileB: true, missionA: true, missionB: true },
        });

        // Traçabilité (section 86) — match créé, fire-and-forget
        // Point 10 : la zone se lit sur l'annonce du cabinet — celle swipée par un candidat, ou
        // l'annonce du swipeur quand c'est le cabinet qui conclut.
        const posteId = swipedMission.profile.type === ProfileType.TITULAIRE ? swipedMissionId : mySideMissionId;
        void (posteId === swipedMissionId
          ? zoneDuPoste(swipedMission.location)
          : prisma.mission.findUnique({ where: { id: posteId }, select: { location: true } }).then((p) => zoneDuPoste(p?.location)).catch(() => null)
        ).then((zone) => logTraceEvent({
          eventType: "MATCH_CREATED",
          matchId: match!.id,
          missionId: swipedMissionId,
          commune: swipedMission.location,
          missionType: swipedMission.missionType,
          profession: swipedMission.profile.profession,
          ...(zone ? { metadata: { zone, posteId } } : {}),
        }));

        // Email "nouvelle mise en relation" à l'autre partie (fire-and-forget)
        const recipient = await prisma.profile.findUnique({
          where: { id: swipedMission.profileId },
          select: { user: { select: { id: true, email: true, emailOptIn: true } } },
        });
        if (recipient?.user) {
          // Le rôle de celui qui retient, avec sa nature et sa profession (lib/libellesPoste) :
          // « Un cabinet » pour un EHPAD, « Un remplaçant » pour un aide-soignant (22/10).
          const acteur = await prisma.profile.findUnique({
            where: { id: swiperId }, select: { type: true, titulaireKind: true, profession: true },
          });
          const actorLabel = unActeur(acteur, swipedMission.profile);
          // Notification in-app (section 155) — en parallèle de l'email.
          createNotification({
            userId: recipient.user.id,
            type: "match",
            message: `${actorLabel} a retenu votre profil — nouvelle mise en relation !`,
            linkUrl: `/match/${match.id}`,
          });
          await sendNewRelationEmail(recipient.user.email, {
            actorLabel,
            optIn: recipient.user.emailOptIn,
          });
        }
      } else {
        match = existing;
      }
    }

    // ── Intérêt signalé au propriétaire (sections 223-224, différé le 15/09) ────────────────
    //
    // SEULEMENT S'IL N'Y A PAS DE MISE EN RELATION. Quand le swipe est réciproque, le
    // propriétaire reçoit déjà « nouvelle mise en relation » ci-dessus — qui dit strictement
    // plus. Envoyer les deux ferait deux emails pour un seul geste.
    //
    // La règle elle-même vit dans `lib/interetSignale.ts`, parce qu'elle sert aussi au
    // rattrapage lors d'une publication. Un swipeur qui n'a encore rien publié ne déclenche
    // plus rien ici : son signal attend le jour où il publie — voir le fichier pour la mesure
    // qui a décidé ce report.
    if (!match) {
      void signalerInteret({
        swiperId,
        swiperType: (session.user as { profileType?: string }).profileType,
        mission: {
          id: swipedMission.id,
          title: swipedMission.title,
          profileId: swipedMission.profileId,
        },
      });
    }
  }

  return NextResponse.json({ swipe, match, affinityScore: affinityScore ?? null, disponibilite });
}
