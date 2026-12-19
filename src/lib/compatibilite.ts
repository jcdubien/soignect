// Barèmes de compatibilité et LECTURE QUALITATIVE partagée serveur/client.
//
// Le détail chiffré (« Dates 28/35 ») n'est pas montré aux utilisateurs : un barème exposé
// invite à l'arbitrage et à la contestation, sans les aider à décider. Une phrase — « Dates
// compatibles », « Secteur voisin » — porte la même information utile. Les nombres restent
// disponibles pour l'administration, où ils servent vraiment.

// ── Socle : les trois composantes toujours évaluées, en PROPORTIONS sommant 100 ─────────────
//
// Elles ne valent 100 points que si aucun bonus n'est en jeu. Sinon elles sont ramenées au
// prorata de ce qui reste (voir renormalisation plus bas). Exprimer des proportions plutôt que
// des points absolus est ce qui rend la renormalisation possible sans double barème.
export type SocleProfile = { dates: number; geo: number; bio: number };

export const SOCLE_REMPLACEMENT: SocleProfile = { dates: 40, geo: 30, bio: 30 };

// UN SEUL PROFIL POUR LES DEUX POSTES LONG TERME — assistanat et collaboration (06/08).
//
// Ils avaient des barèmes distincts, et celui de la collaboration était du mauvais côté :
// 35/30/35, la copie de celui du remplacement, alors qu'une collaboration est un poste long
// terme. Défaut concret, pas théorique — comme un assistanat, elle se publie SANS dates, et
// scoreDates rend 17/35 en neutre dans ce cas : avec les dates pesées à 35 ce neutre injectait
// ~17 points de bruit, contre ~10 à 20. La première collaboration publiée aurait été moins bien
// notée qu'un assistanat identique, pour une raison étrangère à la compatibilité.
//
// Rien ne justifiait la séparation : le reste du produit les traite déjà comme un seul cas (le
// formulaire de disponibilité branche sur `postKind !== "REMPLACEMENT"`, dates masquées et durée
// minimale exigée pour les deux). La patientèle propre, seule vraie différence, change ce qu'on
// SIGNE — pas ce qui rend deux personnes compatibles.
//
// Aucun score existant n'est affecté : ce barème n'avait jamais été appliqué une seule fois
// (0 mission COLLABORATION créée, 0 swipe noté).
//
// À resséparer si le terrain le demande — hypothèse plausible : un collaborateur qui se
// constitue sa patientèle a peut-être un besoin géographique plus fort. Avec zéro collaboration
// en base, la séparer aujourd'hui reviendrait à encoder une supposition.
export const SOCLE_LONG_TERME: SocleProfile = { dates: 20, geo: 25, bio: 55 };

// ── POUR UN POSTE OUVERT, LA QUESTION DE DATE EST « QUAND POUVEZ-VOUS COMMENCER ? » (section 271)
//
// Mesuré le 30/09 : sur les 13 annonces long terme vivantes, **les 13** sont sans date de fin, et
// **6** n'ont pas non plus de durée minimale. Pour celles-là, aucune branche de `scoreDates` ne
// s'appliquait et la composante retombait sur le NEUTRE 17/35 — la même valeur pour tout le monde,
// quel que soit le candidat. Le barème ne disait donc rien sur près de la moitié des postes longs.
//
// Les deux camps ont pourtant des formes symétriques et exploitables : 27 disponibilités de
// remplacement portent un début ET une fin (fenêtre médiane 116 jours), 6 disponibilités longues
// portent un début ET une durée minimale. Le SEUL fait que les deux côtés énoncent toujours, c'est
// la DATE DE DÉBUT. C'est donc sur elle que se juge un poste sans terme : le retard au démarrage.
//
// Être disponible AVANT ne coûte rien — on ne mesure que `max(0, début candidat − début poste)`.
//
// L'HORIZON EST UN CHOIX, PAS UNE DÉCOUVERTE. Six mois est le point où « je serai libre un jour »
// cesse de répondre à « quand pouvez-vous commencer ». Les annonces longues en base s'étalent sur
// huit mois de dates de début ; un horizon plus court les écraserait toutes à zéro, un plus long
// ne distinguerait plus rien. À revoir si la distribution des dates de début change.
export const HORIZON_DEMARRAGE_JOURS = 180;

// La géographie pèse PLUS sur un remplacement court que sur un poste long : on ne déménage pas
// pour trois semaines, on déménage pour un assistanat. Un candidat à 40 km est disqualifiant
// dans un cas, secondaire dans l'autre.
//
// L'affinité de profils (« bio ») est plafonnée à 55 même là où elle est la plus pertinente :
// c'est la seule composante qui dépend d'un appel modèle, et la seule qui puisse retomber au
// neutre silencieusement (rate-limit DeepSeek, section 165). On ne lui confie pas la majorité
// absolue du score.

// ── TOLÉRANCE DE DATES (section 256) ─────────────────────────────────────────────────────────
//
// `dateFlexibility` est un indice 0-4 déclaré de part et d'autre ; l'échelle ci-dessous le
// convertit en jours. `scoreDates` retient la PLUS GRANDE des deux souplesses : si le cabinet
// accepte de décaler de deux semaines, peu importe que le candidat soit rigide.
//
// ELLE VIT ICI, ET PLUS DANS `deepseek.ts`, parce qu'un second lecteur en a besoin : le filtre du
// fil. Tant que la barre était écrite à un seul endroit, le fil a filtré plus sévèrement que le
// score ne notait — il écartait des candidats que le barème aurait classés. Deux règles de dates
// dans un produit qui met en relation sur des dates, c'est la divergence qui se paie le plus cher.
export const FLEX_JOURS = [0, 3, 7, 14, 30] as const;

/** Jours de tolérance correspondant à un indice `dateFlexibility` (borné à l'échelle). */
export function joursDeSouplesse(indice: number | null | undefined): number {
  return FLEX_JOURS[Math.min(Math.max(indice ?? 0, 0), FLEX_JOURS.length - 1)];
}

/**
 * Tolérance MAXIMALE que deux parties peuvent déclarer.
 *
 * C'est la borne qu'utilise le filtre du fil. Il ne peut pas connaître la souplesse de chaque
 * candidat dans une requête SQL, il prend donc la plus généreuse : au-delà, `scoreDates` rend 0
 * quelle que soit la déclaration des intéressés. Le filtre ne retire ainsi personne que le
 * barème aurait noté — c'est exactement l'invariant qu'on veut, et il se vérifie.
 */
export const TOLERANCE_DATES_MAX_JOURS = FLEX_JOURS[FLEX_JOURS.length - 1];

// ── Bonus : critères CONDITIONNELS, qui n'entrent au barème que si le chercheur les demande ──
export type BonusKey = "logement" | "vehicule" | "secretariat" | "coordination";

// Budget total des bonus : 20 points, inchangé par rapport au barème précédent (logement 10 +
// véhicule 10). Les deux nouveaux critères se partagent ce budget, ils ne l'augmentent pas —
// le socle garde donc le même poids relatif qu'avant.
//
// RÉPARTITION VALIDÉE par Jean-Charles le 06/08, en même temps que l'inversion géographique
// du socle. Ces chiffres ne sont plus provisoires : les changer est une décision produit, pas
// un ajustement. Un seul endroit à modifier.
export const BONUS: Record<BonusKey, number> = {
  coordination: 7, // exercice coordonné (MSP / CDS / ESP)
  logement:     5,
  vehicule:     4,
  secretariat:  4,
};

// Pourquoi la coordination devant les trois autres : logement, véhicule et secrétariat sont des
// conditions matérielles, valables le temps de la mission. L'exercice coordonné change ce que le
// kiné a le DROIT de faire — accès direct sans prescription, jusqu'à 8 séances (Avenant 7) — et
// reste un acquis de pratique après la mission. Ce n'est pas du même ordre qu'un confort.
//
// Logement devant véhicule et secrétariat : en Guadeloupe c'est le premier blocage concret pour
// un remplaçant venu de l'extérieur. Véhicule et secrétariat à égalité, l'un levant une
// contrainte de déplacement, l'autre une charge administrative.

export const BONUS_BUDGET = Object.values(BONUS).reduce((a, b) => a + b, 0);

export type WeightProfile = SocleProfile & Record<BonusKey, number>;

// MissionType garde ses trois valeurs — contrats et libellés en ont besoin. Seul le barème n'en
// distingue plus que deux. Le label reste celui du type réel : la lecture qualitative et
// l'affichage admin doivent continuer de dire « Collaboration » quand c'en est une.
export function socleFor(missionType?: string | null): { socle: SocleProfile; label: string } {
  if (missionType === "ASSISTANAT")    return { socle: SOCLE_LONG_TERME, label: "ASSISTANAT" };
  if (missionType === "COLLABORATION") return { socle: SOCLE_LONG_TERME, label: "COLLABORATION" };
  return { socle: SOCLE_REMPLACEMENT, label: "REMPLACEMENT" };
}

// Barèmes d'AVANT la renormalisation (section 120). Conservés pour une seule raison : relire les
// scoreDetails déjà en base, qui ne portent pas de socleMax. Ne pas s'en servir pour calculer.
const LEGACY_WEIGHTS: Record<string, SocleProfile> = {
  REMPLACEMENT:  { dates: 35, geo: 25, bio: 20 },
  COLLABORATION: { dates: 40, geo: 30, bio: 30 },
  ASSISTANAT:    { dates: 20, geo: 25, bio: 55 },
};

export const PROFILE_LABEL: Record<string, string> = {
  REMPLACEMENT: "Remplacement",
  COLLABORATION: "Collaboration",
  ASSISTANAT: "Assistanat",
};

export type Ton = "fort" | "moyen" | "faible";
export interface Mention { cle: string; texte: string; ton: Ton }

// Formulations par composante, du plus favorable au moins favorable.
const MENTIONS: Record<"dates" | "geo" | "bio", [string, string, string]> = {
  dates: ["Dates compatibles", "Dates partiellement compatibles", "Dates éloignées"],
  geo:   ["Même secteur",      "Secteur voisin",                  "Secteurs éloignés"],
  bio:   ["Profils proches",   "Profils compatibles",             "Profils différents"],
};

// Libellés des bonus acquis. Celui de la coordination NOMME L'AVANTAGE au lieu du dispositif :
// « MSP » ne dit rien à qui n'y a jamais exercé, « accès direct » dit exactement ce qu'on y gagne.
const MENTIONS_BONUS: Record<BonusKey, string> = {
  logement:     "Logement proposé",
  vehicule:     "Véhicule proposé",
  secretariat:  "Secrétariat sur place",
  coordination: "Exercice coordonné — accès direct sans prescription",
};

function ton(val: number, max: number): Ton {
  if (max <= 0) return "moyen";
  const r = val / max;
  return r >= 0.75 ? "fort" : r >= 0.4 ? "moyen" : "faible";
}

// Traduit un scoreDetails stocké en mentions lisibles. Tolère les anciennes lignes : clés
// manquantes, ancienne composante « desirability » ignorée, et surtout absence de socleMax —
// auquel cas on retombe sur les barèmes d'avant la renormalisation, sans quoi les scores déjà
// enregistrés paraîtraient plus faibles qu'ils ne l'étaient.
export function lectureQualitative(details: Record<string, number | string> | null | undefined): Mention[] {
  if (!details) return [];
  const profKey = typeof details.profile === "string" ? details.profile : "REMPLACEMENT";
  const { socle } = socleFor(profKey);
  const mentions: Mention[] = [];

  const socleMax = Number(details.socleMax);
  const legacy = !Number.isFinite(socleMax);
  const bareme = legacy ? (LEGACY_WEIGHTS[profKey] ?? LEGACY_WEIGHTS.REMPLACEMENT) : socle;
  const echelle = legacy ? 1 : socleMax / 100;

  for (const cle of ["dates", "geo", "bio"] as const) {
    const val = Number(details[cle] ?? NaN);
    if (!Number.isFinite(val)) continue;
    const t = ton(val, bareme[cle] * echelle);
    mentions.push({ cle, texte: MENTIONS[cle][t === "fort" ? 0 : t === "moyen" ? 1 : 2], ton: t });
  }

  // Avantages : mentionnés seulement quand ils sont ACQUIS — une absence de logement n'est pas
  // un défaut de compatibilité, c'est simplement l'ordinaire. Un critère non demandé par le
  // candidat vaut 0 ici comme un critère demandé mais non proposé : dans les deux cas, rien à dire.
  // Pratiques (médecins, 19/12) : dites seulement quand les deux côtés en ont coché.
  const pratiques = Number(details.pratiques ?? NaN);
  if (Number.isFinite(pratiques)) {
    const t: Ton = pratiques >= 75 ? "fort" : pratiques >= 40 ? "moyen" : "faible";
    mentions.push({ cle: "pratiques", ton: t,
      texte: t === "fort" ? "Pratiques du poste couvertes" : t === "moyen" ? "Pratiques en partie couvertes" : "Pratiques peu couvertes" });
  }

  for (const cle of ["coordination", "logement", "vehicule", "secretariat"] as const) {
    if (Number(details[cle] ?? 0) > 0) mentions.push({ cle, texte: MENTIONS_BONUS[cle], ton: "fort" });
  }

  return mentions;
}
