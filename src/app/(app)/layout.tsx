import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { EN_TETE_CHEMIN } from "@/middleware";

// Où envoyer quelqu'un qui n'est pas connecté : vers la connexion, EN CONSERVANT ce qu'il
// demandait (section 290). Le middleware pose le chemin dans un en-tête ; sans lui — en test
// unitaire, ou si le `matcher` venait à ne plus couvrir une route — on retombe sur `/login` nu,
// c'est-à-dire sur le comportement d'avant, jamais sur une redirection fabriquée.
async function cibleConnexion(): Promise<string> {
  const chemin = (await headers()).get(EN_TETE_CHEMIN);
  if (!chemin || !chemin.startsWith("/") || chemin.startsWith("//")) return "/login";
  return `/login?return_to=${encodeURIComponent(chemin)}`;
}
import Link from "next/link";
import LienParcourir from "@/components/nav/LienParcourir";
import { CONTRAT_DIRECT, contratDirectOuvert } from "@/lib/contratDirect";
import Image from "next/image";
import { SignOutButton } from "@/components/ui/SignOutButton";
import { prisma } from "@/lib/prisma";
import { BILLING_GRACE_DAYS } from "@/lib/billing";
import { isFreeAccessMode } from "@/lib/platform";
import { fmtDay } from "@/lib/dates";
import ActiveAnnoncesMenu from "./ActiveAnnoncesMenu";
import ActiveAnnoncesMobile from "./ActiveAnnoncesMobile";
import NotificationBell from "@/components/ui/NotificationBell";
import ConseilDuJour from "@/components/ui/ConseilDuJour";
import ContratsASigner from "@/components/ui/ContratsASigner";
import { mesContrats } from "@/lib/mesContrats";
import { EST_UNE_OFFRE } from "@/lib/feedFilters";
import { libelleRoleSalariat, libelleTypePoste } from "@/lib/libellesPoste";
import { souscriptionEnLigneOuverte } from "@/lib/tarifsPartenaire";
import { LIBELLE_TERRITOIRE, territoireDe } from "@/lib/communes";
import { compteDeLEspaceStructure } from "@/lib/espaceStructure";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect(await cibleConnexion());
  // Un compte sans profil soignant n'est pas forcément un inscrit inachevé : une CPTS, une MSP
  // ou une collectivité n'en a pas (section 379). Elle va à son espace structure.
  if (!session.user.profileId) {
    redirect(await compteDeLEspaceStructure(session.user.id, session.user.email) ? "/structure" : "/register");
  }

  const isAdmin = (session.user as { role: string }).role === "ADMIN";
  // Un partenaire territorial n'est PAS un admin : il n'a ni le bouton Admin, ni ses écrans.
  // Il lui faut néanmoins une entrée vers le sien, sinon la fonctionnalité n'existe que pour
  // qui connaît l'URL (section 232).
  const estPartenaire = (session.user as { role: string }).role === "PARTENAIRE_TERRITORIAL";
  const profileType = (session.user as { profileType?: string }).profileType;
  const profileId = session.user.profileId as string;

  // Fetch contextual info for header (section 21)
  const [profile, editeurDe] = await Promise.all([prisma.profile.findUnique({
    where: { id: profileId },
    select: {
      name: true,
      region: true,
      territoire: true,
      // Pour le badge de rôle : un EHPAD n'est pas « Titulaire », un aide-soignant pas « Remplaçant ».
      titulaireKind: true,
      profession: true,
      subscriptionPlan: true,
      billingTriggeredAt: true,
      // « Annonces actives » comptait `isActive` SEUL (section 267) — troisième surface à
      // retenir sa propre définition de « publié », après le feed et les pages de territoire
      // (section 265). Une mission dont le contrat est signé reste `isActive` : elle était donc
      // comptée et listée comme une annonce en recherche. Constaté sur le compte de JC —
      // en-tête « 6 annonces actives » pour 5 annonces réelles, la sixième étant un
      // remplacement CONFIRMÉ du 05/10 au 13/11.
      _count: { select: { missions: { where: EST_UNE_OFFRE } } },
      missions: {
        where: EST_UNE_OFFRE,
        orderBy: { startDate: "asc" },
        select: {
          id: true, title: true, startDate: true, endDate: true, location: true, missionType: true,
          natureSalariat: true,
          updatedAt: true, // version du lien de partage (section 249)
          // Compteur de candidatures/mises en relation par annonce (section 157).
          _count: { select: { matchesA: true, matchesB: true } },
        },
      },
    },
  }), prisma.editeurClient.count({ where: { userId: session.user.id, retireLe: null } })]);
  const versEspaceStructure = profile?.titulaireKind === "STRUCTURE" || editeurDe > 0;

  // Bandeau bascule payant (section 100) — cabinet déclenché, sans plan payant
  const isPaid = profile?.subscriptionPlan === "PREMIUM" || profile?.subscriptionPlan === "BOOST";
  const billingBanner = (() => {
    if (profileType !== "TITULAIRE" || !profile?.billingTriggeredAt || isPaid) return null;
    const graceEnd = new Date(profile.billingTriggeredAt);
    graceEnd.setDate(graceEnd.getDate() + BILLING_GRACE_DAYS);
    const daysLeft = Math.ceil((graceEnd.getTime() - Date.now()) / 86400000);
    return { daysLeft };
  })();

  // Mode lancement gratuit : on ne montre AUCUNE communication laissant entendre que
  // le gratuit mènera au payant (bandeau de grâce inclus) tant que ce mode est actif.
  const freeAccess = await isFreeAccessMode();

  // Contrats signés par l'autre partie et pas encore par moi (09/11) — bandeau sous l'en-tête
  // (masqué sur la page du contrat par le composant). Un échec de lecture n'empêche jamais la
  // page de s'afficher.
  const contratsASigner = await mesContrats(profileId)
    .then((l) => l.filter((c) => c.etat === "A_SIGNER")).catch(() => []);

  // Bouton « + Annonce » rétabli en PERMANENCE (section 149) — filet de sécurité tant que le
  // clic sur la timeline n'est pas fiable à 100 %. Ouvre le flux de création quel que soit
  // l'état de la timeline (annule la suppression conditionnelle de la section 148).
  const createHref = profileType === "TITULAIRE" ? "/missions/create" : "/disponibilites/create";
  // Lien du logo adapté au profil (item 6) — accueil = booking
  const homeHref = profileType === "TITULAIRE" ? "/planning" : "/disponibilites";

  // Le bouton de CONSULTATION ne se distinguait de celui de CRÉATION que par un « s » :
  // « + Disponibilité » contre « Disponibilités ». Le titulaire, lui, a deux mots distincts —
  // « + Annonce » et « Planning ». On donne donc au candidat un mot à lui aussi.
  //
  // Et il en faut DEUX, pas un : la page cible porte déjà deux titres selon le profil —
  // « Mes disponibilités » pour un remplaçant, « Ma recherche de poste » pour un assistant.
  // Un libellé unique aurait été faux pour l'un des deux. Le bouton nomme sa destination.
  const listeLabel =
    profileType === "TITULAIRE" ? "Planning"
    : profileType === "ASSISTANT" ? "Ma recherche"
    : "Mon calendrier";
  const listeLabelCourt =
    profileType === "TITULAIRE" ? "Planning"
    : profileType === "ASSISTANT" ? "Recherche"
    : "Calendrier";

  // Build contextual summary for header
  const emailPrefix = (session.user.email ?? "").split("@")[0];
  const displayName = profile?.name ?? emailPrefix;
  const firstMission = profile?.missions[0];

  // Annonces actives du cabinet (compteur cliquable, section 21/102) — pour le TITULAIRE.
  // Le compteur reste _count.missions (inchangé) ; on liste ici les mêmes missions actives
  // pour ouvrir directement leur édition (flux « Modifier l'annonce » existant).
  // Sans annonce : l'île du compte (section 376). La région donnait la valeur brute de l'enum
  // (« GUADELOUPE » en capitales dans l'en-tête).
  const ile = LIBELLE_TERRITOIRE[territoireDe(profile?.territoire)];
  const titulaireLoc = firstMission?.location ?? ile;

  // Candidatures « en attente » (section 157) = swipes RIGHT reçus sur l'annonce mais pas
  // encore réciproques (pending = likes reçus − mises en relation confirmées). Un seul groupBy.
  const activeMissionIds = (profile?.missions ?? []).map((m) => m.id);
  const rightSwipeGroups =
    profileType === "TITULAIRE" && activeMissionIds.length > 0
      ? await prisma.swipe.groupBy({
          by: ["swipedMissionId"],
          where: { swipedMissionId: { in: activeMissionIds }, direction: "RIGHT" },
          _count: { _all: true },
        })
      : [];
  const rightSwipeByMission = new Map<string, number>();
  for (const g of rightSwipeGroups) rightSwipeByMission.set(g.swipedMissionId, g._count._all);

  const activeMissions =
    profileType === "TITULAIRE"
      ? (profile?.missions ?? []).map((m) => {
          const confirmed = m._count.matchesA + m._count.matchesB;
          const likes = rightSwipeByMission.get(m.id) ?? 0;
          return {
            id: m.id,
            title: m.title,
            location: m.location,
            missionType: m.missionType as string,
            // Libellé résolu ici, où l'on connaît le titulaire : un établissement lit « CDI »,
            // pas « Collaboration », un aide-soignant « Cherche un poste durable » (section 304). Un
            // cabinet garde ses libellés d'avant.
            libelleType:
              m.natureSalariat || libelleRoleSalariat({ type: profileType, titulaireKind: profile?.titulaireKind, profession: profile?.profession })
                ? libelleTypePoste(m.missionType, { type: profileType, titulaireKind: profile?.titulaireKind, profession: profile?.profession }, m.natureSalariat)
                : undefined,
            updatedAt: m.updatedAt,
            confirmedCount: confirmed,
            pendingCount: Math.max(0, likes - confirmed), // likes reçus non encore matchés
          };
        })
      : [];

  // contextLine ne sert plus que pour les profils NON-titulaires (le titulaire a un menu client).
  let contextLine: string | null = null;
  if (profileType !== "TITULAIRE") {
    if (firstMission?.startDate && firstMission?.endDate) {
      const fmt = (d: Date) => fmtDay(d) ?? "";
      contextLine = `Disponible ${fmt(firstMission.startDate)} – ${fmt(firstMission.endDate)}`;
    } else {
      const regionLabel: Record<string, string> = {
        GUADELOUPE: "Guadeloupe", SAINT_MARTIN: "Saint-Martin", SAINT_BARTH: "Saint-Barth",
        MARTINIQUE: "Martinique", GUYANE: "Guyane", REUNION: "La Réunion",
        MAYOTTE: "Mayotte", METROPOLE: "Métropole",
      };
      // Compte de Martinique (section 376) : son île — la région, laissée au défaut, aurait dit
      // « Guadeloupe ». Comptes de Guadeloupe : la région, comme avant.
      contextLine = territoireDe(profile?.territoire) !== "GUADELOUPE"
        ? ile
        : regionLabel[profile?.region ?? "GUADELOUPE"] ?? "Guadeloupe";
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 overflow-x-clip">
      {/* ── Header top ── */}
      <header className="bg-white border-b border-gray-100 px-3 sm:px-4 py-3 flex items-center justify-between gap-2 sm:gap-3 sticky top-0 z-40 shadow-sm">
        <Link href={homeHref} className="flex items-center gap-1.5 flex-shrink-0">
          <Image src="/GeminiLogo.png" alt="" width={26} height={26} className="shrink-0" priority />
          <span className="text-xl font-black text-gray-800 tracking-tight">Soignect</span>
        </Link>

        {/* Badge de statut (section 62) — rôle libéral, teinte bleu marine. Masqué sur mobile
            (< sm) : le header y déborde et `overflow-x-clip` rognait les items de droite
            (déconnexion). Le rôle reste visible sur la page Compte. */}
        <span className="hidden sm:inline-block shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide bg-[var(--bleu-marine)]/10 text-[var(--bleu-marine)] border border-[var(--bleu-marine)]/25">
          {libelleRoleSalariat({ type: profileType, titulaireKind: profile?.titulaireKind, profession: profile?.profession })
            ?? ({ TITULAIRE: "Titulaire", REMPLACANT: "Remplaçant", ASSISTANT: "Assistant" } as Record<string, string>)[profileType ?? ""] ?? "Profil"}
        </span>

        {/* Résumé contextuel — section 21 */}
        <div className="flex-1 min-w-0 hidden sm:flex items-center gap-2 text-xs text-gray-500 overflow-hidden">
          <span
            className="font-semibold text-gray-700 truncate shrink-0 max-w-[180px]"
            title={displayName}
          >
            {displayName}
          </span>
          {profileType === "TITULAIRE" ? (
            <>
              <span className="text-gray-300 shrink-0">·</span>
              <ActiveAnnoncesMenu location={titulaireLoc} missions={activeMissions} />
            </>
          ) : contextLine ? (
            <>
              <span className="text-gray-300 shrink-0">·</span>
              <span className="truncate text-gray-400">{contextLine}</span>
            </>
          ) : null}
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          {/* Point d'entrée mobile vers les annonces actives (section 141) — sm:hidden,
              équivalent du compteur cliquable desktop masqué sur mobile. */}
          {profileType === "TITULAIRE" && <ActiveAnnoncesMobile missions={activeMissions} />}
          {isAdmin && (
            <Link
              href="/admin"
              className="hidden sm:inline-flex items-center gap-1 text-xs px-3 py-1.5 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition shadow-sm"
            >
              Admin
            </Link>
          )}
          {/* Espace structure (section 379) : un établissement y trouve les outils de sa structure
              partenaire, un éditeur de structure les siens — en plus de son fil. */}
          {versEspaceStructure && (
            <Link
              href="/structure"
              className="hidden sm:inline-flex items-center gap-1 text-xs px-3 py-1.5 bg-[#0B3D5C] text-white rounded-lg font-semibold hover:opacity-90 transition shadow-sm"
            >
              Espace structure
            </Link>
          )}
          {estPartenaire && (
            <Link
              href="/territoire"
              className="hidden sm:inline-flex items-center gap-1 text-xs px-3 py-1.5 bg-amber-600 text-white rounded-lg font-semibold hover:bg-amber-700 transition shadow-sm"
            >
              Espace territoire
            </Link>
          )}
          {/* + Annonce / + Disponibilité : masqué sur mobile (< sm) — redondant avec le gros
              bouton central de la bottom-nav, et sa largeur faisait déborder le header (rognage
              de la déconnexion). Conservé sur desktop. */}
          <Link
            href={createHref}
            className="hidden sm:inline-flex items-center text-xs px-3 py-1.5 bg-kine-600 text-white rounded-lg font-semibold hover:bg-kine-700 transition"
          >
            {/* Terminologie par type (section 195) : le cabinet publie une « annonce », le
                candidat déclare une « disponibilité ». */}
            {profileType === "TITULAIRE" ? "+ Annonce" : "+ Disponibilité"}
          </Link>
          {/* « Faire un contrat » (section 372) : le contrat avec un confrère déjà trouvé était
              un lien au fond du Planning. Dès `md` seulement : à `sm` l'en-tête déborde déjà ;
              sur mobile, l'entrée est en tête de la publication d'annonce (bouton « + »). */}
          {contratDirectOuvert({ type: profileType, titulaireKind: profile?.titulaireKind }) && (
            <Link
              href={CONTRAT_DIRECT.href}
              className="hidden md:inline-flex items-center gap-1 text-xs px-3 py-1.5 border border-kine-600 text-kine-700 rounded-lg font-semibold hover:bg-kine-50 transition"
            >
              📝 {CONTRAT_DIRECT.libelle}
            </Link>
          )}
          {/* Parcourir le fil (section 263) — `/annonces` n'existait QUE dans la barre du bas
              mobile. Sur desktop, depuis l'écran d'édition d'une annonce, il fallait passer par
              le logo (qui mène au Planning) ou taper l'URL. Placé avant la liste personnelle :
              on parcourt le camp d'en face, puis on revient chez soi. */}
          <LienParcourir className="text-xs px-3 py-1.5 border border-gray-200 text-gray-600 rounded-lg font-semibold hover:bg-gray-50 transition hidden sm:inline-flex items-center gap-1" />
          <Link
            href={homeHref}
            className="text-xs px-3 py-1.5 border border-kine-200 text-kine-700 rounded-lg font-semibold hover:bg-kine-50 transition hidden sm:inline-flex items-center gap-1"
          >
            {profileType === "TITULAIRE" ? "📋" : "📅"} {listeLabel}
          </Link>
          {/* Pastille d'état de plan (F1) — dit clairement le plan courant et invite à
              Premium. Gratuit = ambre (incite) ; payé = vert (rassure). ✨/Gratuit compact
              sur mobile, libellé complet sur desktop.
              Pendant le mode lancement gratuit (freeAccess) : masquée ENTIÈREMENT (section
              132) — afficher « Premium » (ou « Gratuit ») laisserait croire à un statut payant
              actif alors que tout est débloqué pour tous. Réapparaît dès freeAccessMode=false. */}
          {/* …et masquée pour un établissement tant que son abonnement est fermé (22/10) : elle
              l'invitait à « passer Premium » vers une offre qu'il ne peut pas souscrire. */}
          {/* Établissements seulement : un praticien n'a rien à souscrire (27/10, lib/gratuite). */}
          {profileType === "TITULAIRE" && profile?.titulaireKind === "STRUCTURE" && souscriptionEnLigneOuverte(freeAccess) && (
            <Link
              href="/premium"
              title={isPaid ? "Votre abonnement" : "Vous êtes en plan Gratuit — découvrir Premium"}
              className={`text-xs px-2.5 sm:px-3 py-1.5 rounded-lg font-semibold transition inline-flex items-center gap-1 ${
                isPaid
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                  : "bg-amber-500 text-white hover:bg-amber-600"
              }`}
            >
              {isPaid ? (
                <>
                  <span>✓</span>
                  <span className="hidden sm:inline">
                    {profile?.subscriptionPlan === "BOOST" ? "Boost" : profile?.subscriptionPlan === "STRUCTURE" ? "Établissement" : "Premium"}
                  </span>
                </>
              ) : (
                <>
                  <span className="font-bold">Gratuit</span>
                  <span className="hidden sm:inline font-normal opacity-90">· Premium</span>
                  <span>✨</span>
                </>
              )}
            </Link>
          )}
          <NotificationBell />
          <Link
            href="/compte"
            className="text-xs px-3 py-1.5 border border-gray-200 text-gray-600 rounded-lg font-semibold hover:bg-gray-50 transition hidden sm:inline-flex items-center"
          >
            Mon compte
          </Link>
          <SignOutButton />
        </div>
      </header>

      {/* ── Bandeau bascule payant (section 100) — masqué en mode lancement gratuit ── */}
      {billingBanner && !freeAccess && (
        <div className="flex-shrink-0 bg-amber-50 border-b border-amber-200 px-4 py-2.5 flex items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-amber-800 min-w-0">
            {billingBanner.daysLeft > 0 ? (
              <>Vous profitez pleinement de Soignect 🎉 — souscrivez un plan sous <strong>{billingBanner.daysLeft} jour{billingBanner.daysLeft > 1 ? "s" : ""}</strong> pour garder l&apos;accès Premium.</>
            ) : (
              <>Votre accès Premium est suspendu. Souscrivez un plan pour le réactiver.</>
            )}
          </p>
          <Link href="/premium" className="shrink-0 px-3 py-1.5 bg-amber-600 text-white rounded-lg text-xs font-bold hover:bg-amber-700 transition">
            Choisir un plan
          </Link>
        </div>
      )}

      <ContratsASigner contrats={contratsASigner} />

      {/* ── Contenu ── */}
      <main className="flex-1 flex flex-col pb-16 sm:pb-0">{children}</main>
      {/* Conseil du jour (04/11) — une fois par jour, sur l'écran principal seulement. */}
      <ConseilDuJour profileId={profileId} type={profileType} titulaireKind={profile?.titulaireKind} />

      {/* ── Bottom nav mobile ── (section 149 : items en flex-1 pour tenir dans le viewport
          quel que soit leur nombre — 5 ou 6 avec Admin. `justify-around` + padding fixe
          débordait sur mobile étroit → rognage à gauche + scroll horizontal du document.) */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 flex items-center px-1 py-1.5 z-40 sm:hidden shadow-[0_-1px_6px_rgba(0,0,0,0.06)]">
        <Link href="/annonces" className="flex-1 min-w-0 flex flex-col items-center gap-0.5 py-1.5 text-gray-500 hover:text-kine-600 transition">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>
          </svg>
          <span className="text-[10px] font-medium truncate max-w-full">Annonces</span>
        </Link>

        <Link href={createHref} className="shrink-0 flex flex-col items-center gap-0.5 -mt-4 mx-1 px-4 py-2.5 bg-kine-600 text-white rounded-2xl shadow-lg hover:bg-kine-700 transition">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          {/* « Dispo » était une troncature, là où le titulaire a « Annonce » en toutes lettres —
              « Disponibilité » ne tient pas dans la barre du bas. Un VERBE dit mieux l'action que
              le nom tronqué de l'objet, et se distingue nettement de « Calendrier » juste à côté. */}
          <span className="text-[10px] font-semibold">{profileType === "TITULAIRE" ? "Annonce" : "Publier"}</span>
        </Link>

        <Link href="/compte" className="flex-1 min-w-0 flex flex-col items-center gap-0.5 py-1.5 text-gray-500 hover:text-kine-600 transition">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
          </svg>
          <span className="text-[10px] font-medium truncate max-w-full">Compte</span>
        </Link>

        {/* Planning (titulaire) / Disponibilités (remplaçant) — section 91 :
            accès direct depuis la bottom nav, entre Compte et Relations. */}
        <Link
          href={profileType === "TITULAIRE" ? "/planning" : "/disponibilites"}
          className="flex-1 min-w-0 flex flex-col items-center gap-0.5 py-1.5 text-gray-500 hover:text-kine-600 transition"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
          </svg>
          <span className="text-[10px] font-medium truncate max-w-full">{listeLabelCourt}</span>
        </Link>

        <Link href="/matches" className="flex-1 min-w-0 flex flex-col items-center gap-0.5 py-1.5 text-gray-500 hover:text-kine-600 transition">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
          </svg>
          <span className="text-[10px] font-medium truncate max-w-full">Relations</span>
        </Link>

        {estPartenaire && (
          <Link href="/territoire" className="flex-1 min-w-0 flex flex-col items-center gap-0.5 py-1.5 text-amber-600 hover:text-amber-700 transition">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
            </svg>
            <span className="text-[10px] font-semibold truncate max-w-full">Territoire</span>
          </Link>
        )}

        {isAdmin && (
          <Link href="/admin" className="flex-1 min-w-0 flex flex-col items-center gap-0.5 py-1.5 text-amber-600 hover:text-amber-700 transition">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
            </svg>
            <span className="text-[10px] font-semibold truncate max-w-full">Admin</span>
          </Link>
        )}
      </nav>
    </div>
  );
}
