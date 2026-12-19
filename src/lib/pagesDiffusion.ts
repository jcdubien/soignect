// Textes des pages d'entrée publiques, exprimés comme {profession × territoire} (section 199).
//
// Les trois pages portaient chacune leur texte en dur, avec une seule variable apparente — le
// territoire — alors qu'il y en a deux. La profession y était figée sur « kinésithérapeute »
// dans une quinzaine d'endroits, ce que la cartographie du 12/08 avait classé ADAPTABLE :
// du texte, pas de la logique.
//
// CE MODULE NE PRÉPARE AUCUNE OUVERTURE. Une seule profession est déclarée, aucune autre ne
// s'active. Il rend simplement explicite ce qui était dupliqué — même intention que
// FENETRE_TENSION_GUADELOUPE : nommer, sans construire d'infrastructure pour un cas absent.
// Pas de table en base : rien ne consomme ces textes hors du rendu, et personne ne les édite.
//
// AJOUTER UNE PROFESSION OU UN TERRITOIRE = ajouter une entrée ici. Les trois pages n'ont pas
// à être touchées : elles lisent leur configuration par leur clé.

import { MissionType, Profession as ProfessionDb, type ZoneGeographique } from "@prisma/client";
import type { Camp } from "@/lib/annoncesTerritoire";
import { missionTypesPour } from "@/lib/contrats/gabarits";
import { CONTRAT_RESTE_LE_VOTRE } from "@/lib/contrats/gabaritsSalarie";
import {
  COMMUNES_PAR_TERRITOIRE, ZONES_MARTINIQUE, ZONES_GUYANE, zoneOfCommune, type ZoneGeo, type Territoire as Ile,
} from "@/lib/communes";

export interface Profession {
  /** « kinésithérapeute » — employé dans le titre personnifié. */
  singulier: string;
  /** « kinésithérapeutes » — employé dans l'accroche et les métadonnées. */
  pluriel: string;
  /** « kiné » — forme courte des titres de référencement, où la place manque. */
  court: string;
  /** « kinésithérapie » — nom de la discipline, pour « un remplacement en … ». */
  discipline: string;
  /** « kine » — forme SANS ACCENT ni espace, pour les URL. Déclarée plutôt que dérivée de
   *  `court` : une translittération automatique produirait « kine » ici mais échouerait sur
   *  d'autres professions, et surtout elle serait invisible. Le chemin d'une page est une
   *  adresse publique — il se lit, il ne se devine pas.
   *  Le défaut trouvé le 14/08 venait de là : `court` (« kiné ») servait à construire l'URL,
   *  qui pointait donc vers /emploi-kiné-guadeloupe quand la route est /emploi-kine-guadeloupe.
   *  Les pages répondaient, mais le lien de /admin/diffusion et les canoniques étaient faux. */
  slug: string;
  /** La valeur de l'enum `Profession` de Prisma que ce vocabulaire désigne — le lien entre les
   *  MOTS d'une page et les PROFILS qu'elle doit montrer. Déclaré pour la même raison que
   *  `slug` : le nom d'affichage (« kinésithérapeute ») et la valeur en base
   *  (`KINESITHERAPEUTE`) coïncident ici par hasard, pas par règle — les dériver l'un de
   *  l'autre marcherait aujourd'hui et casserait en silence à la première profession dont les
   *  deux formes divergent. */
  enumBase: ProfessionDb;
  /** « un kinésithérapeute » — l'article ne se compose pas : « un » ici, « une » ailleurs. */
  unSingulier: string;
  /** « de kinésithérapeute », mais « d'infirmier » : l'élision ne se compose pas non plus. */
  deSingulier: string;
  /** « de kiné », mais « d'infirmier ». */
  deCourt: string;
  /** Le modèle de contrat que la plateforme pré-remplit, nommé comme le connaît la profession. */
  contratPreRempli: string;
  /** « le modèle CNOMK » — même modèle, en complément d'objet : « Le contrat suit … ». */
  modeleContrat: string;
  /** « kinés », « infirmiers », « aides-soignants » — en-tête de colonne. Ne se compose pas :
   *  « aide-soignant » + « s » donnerait « aide-soignants ». */
  courtPluriel: string;
  /** Qui emploie cette profession en salariat, au pluriel — « EHPAD, SSIAD, cliniques… ». Propre
   *  au métier : un SSIAD emploie des aides-soignants et des infirmiers, pas des kinés. */
  employeurs: string;
}

export const KINESITHERAPEUTE: Profession = {
  singulier: "kinésithérapeute",
  pluriel: "kinésithérapeutes",
  court: "kiné",
  discipline: "kinésithérapie",
  slug: "kine",
  enumBase: ProfessionDb.KINESITHERAPEUTE,
  unSingulier: "un kinésithérapeute",
  deSingulier: "de kinésithérapeute",
  deCourt: "de kiné",
  contratPreRempli: "contrat CNOMK pré-rempli",
  modeleContrat: "le modèle CNOMK",
  courtPluriel: "kinés",
  employeurs: "hôpitaux, cliniques, EHPAD, SSR, CAMSP",
};

export const INFIRMIER: Profession = {
  singulier: "infirmier",
  pluriel: "infirmiers",
  court: "infirmier",
  discipline: "soins infirmiers",
  slug: "infirmier",
  enumBase: ProfessionDb.INFIRMIER,
  unSingulier: "un infirmier",
  deSingulier: "d'infirmier",
  deCourt: "d'infirmier",
  contratPreRempli: "contrat de l'Ordre des infirmiers pré-rempli",
  modeleContrat: "le modèle du Conseil national de l'Ordre des infirmiers",
  courtPluriel: "infirmiers",
  employeurs: "hôpitaux, cliniques, EHPAD, SSR, SSIAD, HAD",
};

// Aides-soignants (section 304) : SALARIÉS SEULEMENT. Deux portes publiées — CANDIDAT_SALARIE
// (section 305) et ÉTABLISSEMENT. Les portes chercheur, cabinet et MSP parlent remplacement et
// collaboration libérale, qui n'existent pas pour ce métier ; `contratPreRempli` n'y est donc jamais lu, et il dit la vérité
// au cas où il le serait.
export const AIDE_SOIGNANT: Profession = {
  singulier: "aide-soignant",
  pluriel: "aides-soignants",
  court: "aide-soignant",
  discipline: "soins aides-soignants",
  slug: "aide-soignant",
  enumBase: ProfessionDb.AIDE_SOIGNANT,
  unSingulier: "un aide-soignant",
  deSingulier: "d'aide-soignant",
  deCourt: "d'aide-soignant",
  contratPreRempli: "contrat de travail établi par l'employeur",
  modeleContrat: "le contrat de travail de l'employeur",
  courtPluriel: "aides-soignants",
  // Les SSIAD d'abord : les aides-soignants en sont le personnel soignant principal.
  employeurs: "EHPAD, SSIAD, cliniques, hôpitaux, SSR",
};

// Orthophonistes (ouverture du 21/11) : libéraux à 84 %. Pas d'ordre — le contrat suit le
// contrat-type de la FNO. Remplacement seul tant que les modèles FNO de collaboration et
// d'assistanat ne sont pas transcrits : les textes le suivent d'eux-mêmes (`formesOuvertes`).
// Pas de page « emploi » : aucun modèle de contrat de travail, donc aucun poste salarié publiable.
export const ORTHOPHONISTE: Profession = {
  singulier: "orthophoniste",
  pluriel: "orthophonistes",
  court: "orthophoniste",
  discipline: "orthophonie",
  slug: "orthophoniste",
  enumBase: ProfessionDb.ORTHOPHONISTE,
  unSingulier: "un orthophoniste",
  deSingulier: "d'orthophoniste",
  deCourt: "d'orthophoniste",
  contratPreRempli: "contrat-type FNO pré-rempli",
  modeleContrat: "le contrat-type de la Fédération nationale des orthophonistes",
  courtPluriel: "orthophonistes",
  employeurs: "hôpitaux, SSR, CAMSP, CMPP, IME",
};

// Médecins généralistes (ouverture du 19/12) : la pénurie la plus forte des trois départements.
// Le contrat suit les modèles de remplacement du CNOM (docteur ou étudiant licencié). Remplacement
// seul tant que le modèle CNOM de collaboration libérale n'est pas transcrit — les textes suivent
// (`formesOuvertes`). Les neuf spécialités publient aussi, sans page dédiée. `court` est
// « généraliste » : les textes en composent le pluriel par « s », ce que « médecin généraliste »
// ne supporte pas.
export const MEDECIN_GENERALISTE: Profession = {
  singulier: "médecin généraliste",
  pluriel: "médecins généralistes",
  court: "généraliste",
  discipline: "médecine générale",
  slug: "medecin-generaliste",
  enumBase: ProfessionDb.MEDECIN_GENERALISTE,
  unSingulier: "un médecin généraliste",
  deSingulier: "de médecin généraliste",
  deCourt: "de généraliste",
  contratPreRempli: "modèle de contrat de remplacement du CNOM pré-rempli",
  modeleContrat: "le modèle de contrat de remplacement du Conseil national de l'Ordre des médecins",
  courtPluriel: "généralistes",
  employeurs: "centres de santé, hôpitaux, cliniques",
};

// Spécialités en pénurie (19/12) : chacune sa page, ses mots et ses pratiques (lib/pratiquesMedicales).
// Mêmes modèles CNOM que la médecine générale. Deux portes : chercheur de poste et cabinet — une
// MSP recrute rarement un spécialiste, la page n'aurait rien à promettre.
export const OPHTALMOLOGUE: Profession = {
  singulier: "ophtalmologue",
  pluriel: "ophtalmologues",
  court: "ophtalmologue",
  discipline: "ophtalmologie",
  slug: "ophtalmologue",
  enumBase: ProfessionDb.MEDECIN_OPHTALMOLOGIE,
  unSingulier: "un ophtalmologue",
  deSingulier: "d'ophtalmologue",
  deCourt: "d'ophtalmologue",
  contratPreRempli: "modèle de contrat de remplacement du CNOM pré-rempli",
  modeleContrat: "le modèle de contrat de remplacement du Conseil national de l'Ordre des médecins",
  courtPluriel: "ophtalmologues",
  employeurs: "cliniques, hôpitaux, centres de santé",
};
export const PSYCHIATRE: Profession = {
  singulier: "psychiatre",
  pluriel: "psychiatres",
  court: "psychiatre",
  discipline: "psychiatrie",
  slug: "psychiatre",
  enumBase: ProfessionDb.MEDECIN_PSYCHIATRIE,
  unSingulier: "un psychiatre",
  deSingulier: "de psychiatre",
  deCourt: "de psychiatre",
  contratPreRempli: "modèle de contrat de remplacement du CNOM pré-rempli",
  modeleContrat: "le modèle de contrat de remplacement du Conseil national de l'Ordre des médecins",
  courtPluriel: "psychiatres",
  employeurs: "hôpitaux, CMP, cliniques",
};
export const PEDIATRE: Profession = {
  singulier: "pédiatre",
  pluriel: "pédiatres",
  court: "pédiatre",
  discipline: "pédiatrie",
  slug: "pediatre",
  enumBase: ProfessionDb.MEDECIN_PEDIATRIE,
  unSingulier: "un pédiatre",
  deSingulier: "de pédiatre",
  deCourt: "de pédiatre",
  contratPreRempli: "modèle de contrat de remplacement du CNOM pré-rempli",
  modeleContrat: "le modèle de contrat de remplacement du Conseil national de l'Ordre des médecins",
  courtPluriel: "pédiatres",
  employeurs: "hôpitaux, cliniques, PMI, CAMSP",
};
export const GYNECOLOGUE: Profession = {
  singulier: "gynécologue",
  pluriel: "gynécologues",
  court: "gynécologue",
  discipline: "gynécologie",
  slug: "gynecologue",
  enumBase: ProfessionDb.MEDECIN_GYNECOLOGIE,
  unSingulier: "un gynécologue",
  deSingulier: "de gynécologue",
  deCourt: "de gynécologue",
  contratPreRempli: "modèle de contrat de remplacement du CNOM pré-rempli",
  modeleContrat: "le modèle de contrat de remplacement du Conseil national de l'Ordre des médecins",
  courtPluriel: "gynécologues",
  employeurs: "cliniques, hôpitaux, centres de santé",
};

// ── LES TYPES DE POSTE SE DÉRIVENT DES CONTRATS, ILS NE S'ÉCRIVENT PAS (section 299) ────────
//
// Les textes nommaient « assistanat » en dur. L'assistanat n'existe pas chez les infirmiers
// (gabarits infirmier du 27/08 : aucun modèle de l'Ordre), et la page aurait promis un poste qu'aucun formulaire
// ne permet de publier. La source est le registre des gabarits — la même que le formulaire de
// création d'annonce : une page ne peut pas annoncer un type que l'écran de publication refuse.
function proposeAssistanat(p: Profession): boolean {
  return missionTypesPour(p.enumBase).includes(MissionType.ASSISTANAT);
}
// Même règle pour la COLLABORATION (21/11). Ces textes la supposaient toujours offerte : vrai
// des kinés et des infirmiers, faux des orthophonistes, ouverts au remplacement seul tant que
// le modèle FNO de collaboration n'est pas transcrit. La page aurait promis un contrat
// introuvable au formulaire.
function proposeCollaboration(p: Profession): boolean {
  return missionTypesPour(p.enumBase).includes(MissionType.COLLABORATION);
}

/** Les formes de poste ouvertes, dans l'ordre d'affichage, chacune sous ses cinq tournures.
 *  Une seule déclaration : les six phrases ci-dessous se composent depuis elle, au lieu d'être
 *  écrites par combinaison (deux types optionnels = quatre variantes de chaque phrase). */
interface Forme { long: string; titre: string; court: string; pluriel: string; personne: string; uneForme: string }
function formesOuvertes(p: Profession): Forme[] {
  return [
    { long: "remplacement de quelques semaines", titre: "remplacement", court: "remplacement", pluriel: "remplacements ponctuels", personne: "remplaçant", uneForme: "une mission de quelques semaines" },
    ...(proposeAssistanat(p) ? [{ long: "assistanat sur la durée", titre: "assistanat", court: "assistanat", pluriel: "assistanats", personne: "assistant", uneForme: "un assistanat sur la durée" }] : []),
    ...(proposeCollaboration(p) ? [{ long: "collaboration libérale", titre: "collaboration libérale", court: "collaboration", pluriel: "collaborations libérales", personne: "collaborateur", uneForme: "une collaboration libérale" }] : []),
  ];
}
/** « a, b ou c » / « a et b » / « a » */
function enumerer(x: string[], dernier: "ou" | "et"): string {
  return x.length <= 1 ? (x[0] ?? "") : `${x.slice(0, -1).join(", ")} ${dernier} ${x[x.length - 1]}`;
}
/** « Remplacement de quelques semaines, assistanat sur la durée ou collaboration libérale ». */
function formesDuPoste(p: Profession): string {
  return majuscule(enumerer(formesOuvertes(p).map((f) => f.long), "ou"));
}
/** « les infirmiers ouverts au salariat », mais « les aides-soignants » : pour une profession
 *  salariée seulement (section 304), la précision serait un pléonasme qui laisse croire à un
 *  sous-ensemble. */
function candidatsSalaries(p: Profession): string {
  return salarieSeulement(p) ? `les ${p.pluriel}` : `les ${p.pluriel} ouverts au salariat`;
}
/** « Remplacement, assistanat, collaboration libérale ». */
function listeTypes(p: Profession): string {
  return majuscule(formesOuvertes(p).map((f) => f.titre).join(", "));
}
/** « Remplacement, assistanat, collaboration » — forme courte des titres. */
function typesCourts(p: Profession): string {
  return majuscule(formesOuvertes(p).map((f) => f.court).join(", "));
}
/** « remplacements ponctuels, assistanats et collaborations libérales ». */
function typesPluriels(p: Profession): string {
  return enumerer(formesOuvertes(p).map((f) => f.pluriel), "et");
}
/** « remplacement, assistanat ou collaboration libérale ». */
function typesOu(p: Profession): string {
  return enumerer(formesOuvertes(p).map((f) => f.titre), "ou");
}
/** « Remplacements, assistanats et collaborations » — sous-titre de l'image de partage. */
function typesPlurielsCourts(p: Profession): string {
  return majuscule(enumerer(formesOuvertes(p).map((f) => `${f.court}s`), "et"));
}
/** « Une mission de quelques semaines, un assistanat sur la durée ou une collaboration libérale ». */
function unePosteOu(p: Profession): string {
  return majuscule(enumerer(formesOuvertes(p).map((f) => f.uneForme), "ou"));
}
/** Profession salariée seulement (section 304) : aucun type de poste libéral. */
function salarieSeulement(p: Profession): boolean {
  return missionTypesPour(p.enumBase).length === 0;
}
/** « de kinésithérapie », « de soins infirmiers », mais « d'orthophonie » (21/11) : l'élision
 *  devant voyelle, apparue avec la première discipline qui commence par une voyelle. */
function deDiscipline(p: Profession): string {
  return /^[aeiouyéèêàâîïôûh]/i.test(p.discipline) ? `d'${p.discipline}` : `de ${p.discipline}`;
}
function majuscule(x: string): string { return x.charAt(0).toUpperCase() + x.slice(1); }
/** « EHPAD, SSIAD, cliniques, hôpitaux et SSR » — la dernière virgule devient « et ». */
const etListe = (x: string) => x.replace(/, ([^,]+)$/, " et $1");
/** « remplaçant, assistant, collaborateur ». */
function listePersonnes(p: Profession): string {
  return formesOuvertes(p).map((f) => f.personne).join(", ");
}

/** Vocabulaire DÉCLARÉ, indexé par valeur d'enum. Partiel à dessein : une profession absente
 *  d'ici n'a pas de vocabulaire, et rien ne doit lui en inventer un.
 *
 *  Sert à afficher un libellé lisible là où le produit manipule l'enum brute (écrans admin).
 *  `libelleProfession` rend la valeur d'enum telle quelle quand rien n'est déclaré — délibéré :
 *  voir « SAGE_FEMME » dans une liste déroulante SIGNALE que sa déclaration manque, là où un
 *  « Sage-femme » fabriqué par translittération l'aurait masqué. Même raisonnement que le slug
 *  d'URL déclaré plutôt que dérivé (14/08) : ce qui n'a pas été décidé doit se voir. */
export const VOCABULAIRE_PROFESSION: Partial<Record<ProfessionDb, Profession>> = {
  [ProfessionDb.KINESITHERAPEUTE]: KINESITHERAPEUTE,
  [ProfessionDb.INFIRMIER]: INFIRMIER,
  [ProfessionDb.AIDE_SOIGNANT]: AIDE_SOIGNANT,
  [ProfessionDb.ORTHOPHONISTE]: ORTHOPHONISTE,
  [ProfessionDb.MEDECIN_GENERALISTE]: MEDECIN_GENERALISTE,
  [ProfessionDb.MEDECIN_OPHTALMOLOGIE]: OPHTALMOLOGUE,
  [ProfessionDb.MEDECIN_PSYCHIATRIE]: PSYCHIATRE,
  [ProfessionDb.MEDECIN_PEDIATRIE]: PEDIATRE,
  [ProfessionDb.MEDECIN_GYNECOLOGIE]: GYNECOLOGUE,
};

export function libelleProfession(valeur: ProfessionDb): string {
  const declare = VOCABULAIRE_PROFESSION[valeur];
  if (!declare) return valeur;
  return declare.singulier.charAt(0).toUpperCase() + declare.singulier.slice(1);
}

export interface Territoire {
  nom: string;
  /** Préposition PROPRE au territoire : « en Guadeloupe » mais « à Saint-Martin ». Ce n'est pas
   *  une constante unique — la grammaire varie, et un « à/en » figé produirait une faute sur
   *  l'un des deux. Elle voyage donc avec le territoire, pas avec le gabarit. */
  preposition: string;
  /** Forme courte pour les titres de référencement (« Saint-Barth » plutôt que le nom complet). */
  court: string;
  /** Segment d'URL, fin du motif {porte}-{profession}-{territoire} : « guadeloupe ». Déclaré, pas
   *  dérivé du nom — même règle que le slug d'une profession (14/08). */
  slug: string;
  /** L'île du produit (lib/communes) dont relèvent les comptes et les annonces de cette page —
   *  Saint-Martin et Saint-Barthélemy relèvent de la Guadeloupe. Une inscription ouverte depuis
   *  une page de Martinique arrive avec l'île cochée (section 376). */
  ile: Ile;
  /** « de Guadeloupe », « de Saint-Martin » — l'article ne se compose pas (« de La Réunion »). */
  de: string;
  /** Ce que la page couvre : macro-zones ET communes, les annonces antérieures aux zones ne
   *  portant que leur commune (lib/annoncesTerritoire). Dérivé du découpage de lib/communes. */
  perimetre: { zones: ZoneGeographique[]; communes: string[] };
  /** « l'ensemble du territoire guadeloupéen » — bas de page de la porte chercheur. */
  ensemble: string;
  /** « toute la Guadeloupe » — un département ; une collectivité d'une seule commune n'en a pas. */
  toute?: string;
  /** « sur Grande-Terre, Basse-Terre… » — les parties du territoire, quand il en a. */
  surParties?: string;
  /** Statut administratif, en tête du bas de page (collectivités de Saint-Martin, Saint-Barth). */
  statut?: string;
  /** Accroche sous le titre. Elle DIFFÈRE réellement d'un territoire à l'autre (la page
   *  guadeloupéenne annonce les trois types de poste, les deux autres situent la collectivité) :
   *  ce n'est pas un gabarit à variables, c'est un texte propre à chacune.
   *
   *  MÊME RÈGLE QUE LES BAS DE PAGE (10/08) : n'y écrire que ce qui est vrai par construction —
   *  le statut administratif du territoire, les types de poste, ce que fait Soignect. Pas de
   *  caractérisation de marché (« son propre marché », « conditions avantageuses », « patientèle
   *  internationale ») : personne ici ne peut la sourcer, et sur une page qui s'adresse à des
   *  professionnels décidant d'un contrat, l'invérifiable coûte plus en crédibilité qu'il ne
   *  rapporte en référencement. Le nettoyage du 10/08 n'avait porté que sur les bas de page ;
   *  les accroches y ont échappé jusqu'au 12/08. */
  accroche: (p: Profession) => string;
  metaTitre: (p: Profession) => string;
  metaDescription: (p: Profession) => string;
  ogTitre: (p: Profession) => string;
  ogDescription: (p: Profession) => string;
}

// Titre PERSONNIFIÉ, à la première personne (décision du 12/08) : il dit ce que le visiteur
// vient chercher plutôt que d'étiqueter la page. La profession y reste explicite, pour la
// reconnaissance immédiate.
export function titrePage(p: Profession, t: Territoire): string {
  return `Je souhaite organiser mon temps d'activité ${p.deSingulier} ${t.preposition} ${t.nom}`;
}

// ── Troisième axe : la PORTE, c'est-à-dire À QUI la page s'adresse (section 212) ────────
//
// POURQUOI ÇA N'EXPLOSE PAS EN MATRICE. Trois axes pourraient laisser craindre 3 professions
// × N territoires × 4 portes de textes à écrire. Ce n'est pas le cas, parce que chaque axe ne
// déclare QUE ce qui varie avec lui :
//   • Profession → le vocabulaire (4 formes du même mot) ;
//   • Territoire → le nom, la préposition, la forme courte — des données, pas des phrases ;
//   • Porte      → les phrases, écrites COMME FONCTIONS de (profession, territoire).
// La porte compose, les deux autres sont ses ingrédients. Ajouter une porte = une entrée ;
// ajouter un territoire = une entrée. Jamais un produit cartésien à maintenir.
//
// La porte CHERCHEUR délègue aux champs déjà portés par Territoire : ces textes SONT les
// siens depuis l'origine, ils y vivaient sans être nommés. On les nomme sans les réécrire —
// les trois pages géographiques, vérifiées à l'écran, ne changent pas d'un caractère.
/** Compte présélectionné par un lien d'inscription — « CABINET » pour le membre d'une MSP. */
export type TypeCompte = "REMPLACANT" | "CABINET" | "ETABLISSEMENT";

export interface Porte {
  /** Segment d'URL, préfixe du motif {porte}-{profession}-{territoire}. */
  slug: string;
  /** Nom de la porte pour l'administration — pas affiché au public. */
  libelle: string;
  /** Sous-titre dans /admin/diffusion : à qui cette porte parle. */
  cible: string;
  titre: (p: Profession, t: Territoire) => string;
  accroche: (p: Profession, t: Territoire) => string;
  metaTitre: (p: Profession, t: Territoire) => string;
  metaDescription: (p: Profession, t: Territoire) => string;
  /** Libellé du bouton d'inscription — l'intention diffère radicalement d'une porte à l'autre. */
  cta: string;
  /** Afficher ce qui est gratuit (lib/gratuite) sous l'appel — porte « emploi » (22/10). */
  mentionGratuite?: boolean;
  /** Ce que le visiteur vient chercher, sous le CTA. */
  ctaSous: (p: Profession, t: Territoire) => string;
  /** Appel répété sous la liste, avec sa phrase d'introduction — sinon le CTA lui-même. */
  ctaBas?: { intro: string; libelle: string };
  /** Compte présélectionné à l'inscription : « REMPLACANT » saute le choix du profil (section
   *  305) ; « ETABLISSEMENT » ouvre le compte établissement (22/10). */
  typeCompte?: TypeCompte;
  /** Bas de page — ce qui est vrai par construction (règle du 10/08), écrit une fois pour toutes
   *  les professions et tous les territoires. */
  basDePage: (p: Profession, t: Territoire) => { titre: string; paragraphes: string[] };
  /** Titre et description du partage, quand ils diffèrent des métadonnées (porte chercheur). */
  ogMetaTitre?: (p: Profession, t: Territoire) => string;
  ogMetaDescription?: (p: Profession, t: Territoire) => string;
  /** L'appel ouvre la demande de partenariat de ce type au lieu de l'inscription (MSP, 24/10 :
   *  une MSP n'a pas de compte recruteur, son coordinateur déclare un besoin). */
  ctaPartenariat?: "MSP";
  /** Titre de l'encart d'appel ; « Rejoignez Soignect » par défaut. */
  titreAppel?: string;
  /** Image de partage (section 300) : titre COURT — l'image en a 600 px utiles, recadrée au carré
   *  par certaines destinations — et une phrase. */
  ogTitre: (p: Profession, t: Territoire) => string;
  ogSousTitre: (p: Profession, t: Territoire) => string;
  /** Vrai pour les structures qui pilotent un territoire ou des besoins durables — CPTS, MSP,
   *  établissements : la page leur présente l'offre partenaire (section 301). Un cabinet libéral
   *  ou un candidat n'y est pas concerné. */
  offrePartenaire: boolean;
  /** Le camp des annonces que cette porte AFFICHE — l'inverse de son visiteur, jamais le sien.
   *  Déclaré par porte plutôt que dérivé : ajouter une porte oblige à trancher à qui elle parle,
   *  au lieu de laisser un défaut décider en silence. */
  montre: Camp;
}

export const PORTES: Record<string, Porte> = {
  CHERCHEUR: {
    slug: "remplacement",
    libelle: "Chercheur de poste",
    cible: "Remplaçants et assistants — page principale de campagne",
    titre: titrePage,
    accroche: (p, t) => t.accroche(p),
    metaTitre: (p, t) => t.metaTitre(p),
    metaDescription: (p, t) => t.metaDescription(p),
    ogMetaTitre: (p, t) => t.ogTitre(p),
    ogMetaDescription: (p, t) => t.ogDescription(p),
    cta: "S'inscrire →",
    // Promesse volontairement NON CHIFFRÉE (10/08) : un chercheur de poste n'est jamais facturé
    // (triggerBillingIfNeeded ne s'applique qu'aux TITULAIRE) ; rien n'est affirmé des cabinets.
    titreAppel: "Rejoignez Soignect gratuitement",
    ctaSous: (p) => `${typesCourts(p)} : la recherche de poste est gratuite, sans frais ni engagement.`,
    ctaBas: { intro: "Voir toutes les annonces disponibles", libelle: "Créer mon compte gratuitement →" },
    typeCompte: "REMPLACANT",
    basDePage: (p, t) => ({
      titre: `${majuscule(p.discipline)} ${t.preposition} ${t.nom} — ce que couvre Soignect`,
      paragraphes: [
        ...(t.statut ? [t.statut] : []),
        t.surParties
          ? `Soignect référence les postes ${deDiscipline(p)} sur ${t.ensemble} — ${typesPluriels(p)} — ${t.surParties}.`
          : `Soignect référence les postes ${deDiscipline(p)} sur ${t.ensemble} : ${typesPluriels(p)}.`,
        `Les postes affichés ci-dessus sont publiés par les cabinets et les ${p.pluriel} eux-mêmes. La liste est celle du moment : les périodes déjà terminées n'y figurent pas. L'inscription est gratuite pour qui cherche un poste.`,
      ],
    }),
    ogTitre: (p, t) => `Postes ${p.deCourt} ${t.preposition} ${t.nom}`,
    ogSousTitre: (p, t) =>
      `${typesPlurielsCourts(p)} ${t.toute ? `sur ${t.toute}` : `${t.preposition} ${t.nom}`}. Gratuit pour qui cherche un poste.`,
    /** un chercheur de poste vient voir des POSTES, pas d'autres candidats. */
    montre: "EMPLOYEUR",
    offrePartenaire: false,
  },
  CABINET: {
    slug: "recrutement",
    libelle: "Cabinet",
    cible: "Cabinets libéraux qui recrutent",
    titre: (p, t) => `Je recherche ${p.unSingulier} pour renforcer mon cabinet ${t.preposition} ${t.nom}`,
    accroche: (p, t) =>
      `Publiez votre poste et voyez qui s'y intéresse. ${formesDuPoste(p)} : vous décidez du cadre, les ${p.pluriel} disponibles ${t.preposition} ${t.nom} vous répondent sans intermédiaire.`,
    metaTitre: (p, t) => `Recruter un ${p.court} ${t.preposition} ${t.nom} — ${listePersonnes(p)} | Soignect`,
    metaDescription: (p, t) =>
      `Cabinets de ${t.nom} : publiez votre recherche ${p.deSingulier} et recevez des candidatures. ${listeTypes(p)} — ${p.contratPreRempli}, sans commission sur les honoraires.`,
    cta: "Publier mon poste →",
    ctaSous: () => "Publication gratuite pendant la bêta.",
    basDePage: (p, t) => ({
      titre: `Recruter ${p.unSingulier} ${t.preposition} ${t.nom}`,
      paragraphes: [
        `Soignect met en relation les cabinets ${t.de} et les ${p.pluriel} en recherche de poste. Vous publiez ce que vous proposez — ${typesOu(p)} — et vous voyez qui s'y intéresse. Le contrat suit ${p.modeleContrat}, pré-rempli depuis votre annonce.`,
        "Aucune commission n'est prélevée sur les honoraires ni sur la rétrocession.",
      ],
    }),
    ogTitre: (p, t) => `Recruter ${p.unSingulier} ${t.preposition} ${t.nom}`,
    ogSousTitre: (p) => `${formesDuPoste(p)} : publiez votre poste, les ${p.pluriel} disponibles vous répondent.`,
    /** un cabinet qui recrute vient voir des CANDIDATS, pas les annonces d'autres cabinets. */
    montre: "CANDIDAT",
    offrePartenaire: false,
  },
  // Chercheur de poste SALARIÉ (section 305). La porte CHERCHEUR parle remplacement libéral et
  // organisation de son activité — vrai pour un kiné, faux pour un aide-soignant, qui ne
  // remplace pas : il cherche un CDI, un CDD ou des vacations. Même camp montré que CHERCHEUR
  // (les offres des employeurs), autres phrases.
  CANDIDAT_SALARIE: {
    slug: "poste",
    libelle: "Chercheur de poste salarié",
    cible: "Soignants salariés — CDI, CDD, vacations en établissement ou à domicile",
    titre: (p, t) => `Je cherche un poste ${p.deSingulier} ${t.preposition} ${t.nom}`,
    accroche: (p, t) =>
      `CDI, CDD ou vacations — ${p.employeurs} : consultez les offres ${t.preposition} ${t.nom} et publiez votre disponibilité pour que les employeurs viennent à vous.`,
    metaTitre: (p, t) => `Emploi ${p.court} ${t.preposition} ${t.nom} — CDI, CDD, vacations | Soignect`,
    metaDescription: (p, t) =>
      `${p.pluriel.charAt(0).toUpperCase()}${p.pluriel.slice(1)} ${t.preposition} ${t.nom} : offres en CDI, CDD et vacations (${p.employeurs}). Inscription gratuite.`,
    cta: "Publier ma disponibilité →",
    ctaSous: () => "Inscription gratuite. Les employeurs voient votre disponibilité et vous contactent.",
    typeCompte: "REMPLACANT",
    basDePage: (p, t) => ({
      titre: `Trouver un poste ${p.deSingulier} ${t.preposition} ${t.nom}`,
      paragraphes: [
        `Soignect réunit les offres ${p.deSingulier} publiées par les ${etListe(p.employeurs)} ${t.de}. Vous publiez votre disponibilité — CDI, CDD ou vacations, vos zones, vos dates — et les employeurs vous contactent. Le contrat de travail est celui de l'employeur. L'inscription est gratuite.`,
      ],
    }),
    ogTitre: (p) => `Emploi ${p.court}`,
    ogSousTitre: (p) => `CDI, CDD, vacations : ${p.employeurs}. Inscription gratuite.`,
    /** un candidat vient voir les OFFRES des employeurs. */
    montre: "EMPLOYEUR",
    offrePartenaire: false,
  },
  ETABLISSEMENT: {
    slug: "emploi",
    libelle: "Établissement",
    cible: "Hôpitaux, cliniques, EHPAD, SSR, SSIAD, CAMSP — recrutement salarié",
    titre: (p, t) => `Nous recrutons ${p.unSingulier} pour notre établissement ${t.preposition} ${t.nom}`,
    accroche: (p, t) =>
      `CDI, CDD, vacation : publiez votre offre et touchez ${candidatsSalaries(p)} ${t.preposition} ${t.nom}. Vous décrivez le poste et la rémunération.`,
    metaTitre: (p, t) => `Recrutement ${p.court} salarié ${t.preposition} ${t.nom} — CDI, CDD, vacation | Soignect`,
    metaDescription: (p, t) =>
      `Établissements de ${t.nom} — ${p.employeurs} : publiez vos postes ${p.deSingulier} salarié et touchez ${candidatsSalaries(p)}.`,
    cta: "Publier une offre →",
    ctaSous: () => CONTRAT_RESTE_LE_VOTRE,
    mentionGratuite: true,
    typeCompte: "ETABLISSEMENT",
    basDePage: (p, t) => ({
      titre: `Recruter ${p.unSingulier}${salarieSeulement(p) ? "" : " salarié"} ${t.preposition} ${t.nom}`,
      paragraphes: [
        `${majuscule(p.employeurs)} : Soignect référence vos offres de poste ${salarieSeulement(p) ? p.deSingulier : `salarié en ${p.discipline}`} et les présente ${salarieSeulement(p) ? `aux ${p.pluriel} inscrits` : "aux professionnels ayant déclaré être ouverts au salariat"}. ${CONTRAT_RESTE_LE_VOTRE}`,
      ],
    }),
    ogTitre: (p) => `Recrutement ${p.court} salarié`,
    ogSousTitre: (p) => `${p.employeurs.charAt(0).toUpperCase()}${p.employeurs.slice(1)} : vos offres en CDI, CDD ou vacation, présentées ${candidatsSalaries(p).replace(/^les /, "aux ")}.`,
    /** meme raison que la porte CABINET : un employeur vient voir qui est disponible. */
    montre: "CANDIDAT",
    offrePartenaire: true,
  },
  // UNE MSP N'EMBAUCHE PERSONNE (24/10, JC) : elle recouvre une SISA de membres autonomes. Son
  // coordinateur exprime un besoin et met en relation ; chaque membre publie ses postes depuis son
  // propre compte cabinet. La section 299 la faisait « recruter comme un cabinet » (« publiez le
  // poste de votre MSP », contrat pré-rempli) : c'était faux. L'appel principal ouvre donc la
  // demande de partenariat (besoins du territoire, lib/partenariat), pas une inscription.
  MAISON_DE_SANTE: {
    slug: "maison-de-sante",
    libelle: "Maison de santé (MSP)",
    cible: "Coordinateurs de maisons de santé pluriprofessionnelles — besoin et mise en relation",
    titre: (p, t) => `Votre maison de santé a besoin d'${p.unSingulier} ${t.preposition} ${t.nom} ?`,
    accroche: () =>
      "Le coordinateur de la MSP déclare le besoin, les professionnels disponibles manifestent leur intérêt, et la mise en relation se fait avec les membres. Chaque membre publie ses postes depuis son propre compte.",
    metaTitre: (p, t) => `Maison de santé ${t.preposition} ${t.nom} : besoin ${p.deCourt} — déclarer et mettre en relation | Soignect`,
    metaDescription: (p, t) =>
      `MSP de ${t.nom} : déclarez le besoin de votre maison de santé en ${p.discipline}. Les ${p.pluriel} disponibles manifestent leur intérêt ; les membres publient leurs postes depuis leur compte.`,
    cta: "Déclarer le besoin de la MSP →",
    ctaPartenariat: "MSP",
    titreAppel: "Déclarer le besoin de votre MSP",
    ctaSous: () => "Le coordinateur exprime le besoin ; la mise en relation se fait avec les membres.",
    basDePage: (p, t) => { const b = basDePageMsp(p, t); return { titre: b.titre, paragraphes: [b.texte] }; },
    ogTitre: (p) => `Votre maison de santé a besoin d'${p.unSingulier} ?`,
    ogSousTitre: () => "Le coordinateur déclare le besoin, les professionnels disponibles se manifestent.",
    /** même camp que la porte CABINET : la page montre qui est disponible. */
    montre: "CANDIDAT",
    offrePartenaire: true,
  },
  // La porte TERRITOIRE ne suit PAS le gabarit des trois autres — voir la page dédiée.
  // Elle est déclarée ici pour le slug, la trace et /admin/diffusion ; son contenu est un
  // argumentaire, pas un couple titre + accroche.
  TERRITOIRE: {
    slug: "territoire",
    // Les MSP ont leur propre porte depuis la section 299 : celle-ci parle aux CPTS et aux
    // collectivités, qui pilotent une offre de soins sans recruter elles-mêmes.
    libelle: "CPTS / territoire",
    cible: "CPTS et collectivités — pitch institutionnel, pas une page d'acquisition",
    // Une CPTS pilote TOUTES les professions de son territoire : ces textes ne nomment pas la
    // discipline du slug. L'URL garde « kine » parce qu'elle est indexée et partagée.
    titre: () => `Structurer l'offre de soins sur mon territoire`,
    accroche: (_p, t) =>
      `Soignect donne à une CPTS ou à une collectivité une vue sur les postes ouverts, profession par profession, ${t.preposition} ${t.nom} — et un module à intégrer sur son propre site.`,
    metaTitre: (_p, t) => `Structurer l'offre de soins ${t.preposition} ${t.nom} — CPTS, collectivités | Soignect`,
    metaDescription: (_p, t) =>
      `CPTS et collectivités de ${t.nom} : suivez les postes ouverts sur votre territoire, kinés, infirmiers et aides-soignants, et intégrez-les à votre site.`,
    cta: "Échanger sur un partenariat →",
    // La consultation reste gratuite ; la mise en avant des zones est l'offre partenaire, payante
    // (section 301). L'ancienne phrase — « gratuit pendant la bêta » — couvrait les deux.
    ctaSous: () => "Consultation gratuite pendant la bêta. Mise en avant de vos zones : offre partenaire.",
    // Rien ici qui ne soit vrai par construction (règle du 10/08) : le compteur de postes de la
    // page est la seule donnée avancée, et elle est calculée en direct.
    basDePage: (_p, t) => ({
      titre: "Soignect pour les CPTS et les collectivités",
      paragraphes: [
        `Soignect référence les postes de kinés, d'infirmiers et d'aides-soignants publiés par les cabinets, les structures et les professionnels eux-mêmes ${t.preposition} ${t.nom}. Les structures territoriales y accèdent pour suivre l'offre sur leur périmètre et l'afficher sur leur propre site. L'inscription est gratuite pour qui cherche un poste.`,
      ],
    }),
    ogTitre: () => `Structurer l'offre de soins`,
    ogSousTitre: () => "CPTS et collectivités : vos zones en tension mises en avant, les postes ouverts, un module pour votre site.",
    /** la page compte les POSTES OUVERTS du territoire, ce qu'elle dit d'ailleurs en toutes lettres. */
    montre: "EMPLOYEUR",
    offrePartenaire: true,
  },
};

/** URL d'une page de diffusion — motif unique {porte}-{profession}-{territoire}. Les chemins
 *  historiques (/remplacement-kine-guadeloupe, -saint-martin, -saint-barth) le suivaient déjà :
 *  ils sont indexés et partagés, et restent identiques. */
export function cheminPage(porte: Porte, p: Profession, t: Territoire): string {
  return `/${porte.slug}-${p.slug}-${t.slug}`;
}

/** Clé de trace — identique au chemin sans la barre initiale (convention de traceLanding). */
export function cleTracePage(porte: Porte, p: Profession, t: Territoire): string {
  return cheminPage(porte, p, t).slice(1);
}

/** Périmètre d'un territoire : ses macro-zones et les communes qui en relèvent (lib/communes,
 *  source unique du découpage). */
function perimetreDesZones(zones: ZoneGeo[]): Territoire["perimetre"] {
  const toutes = [...COMMUNES_PAR_TERRITOIRE.GUADELOUPE, ...COMMUNES_PAR_TERRITOIRE.MARTINIQUE];
  return {
    zones: zones as ZoneGeographique[],
    communes: toutes.filter((c) => { const z = zoneOfCommune(c); return z !== null && zones.includes(z); }),
  };
}

// ── UN DÉPARTEMENT = UNE ENTRÉE (section 377) ──────────────────────────────────────────────
//
// Les textes de la Guadeloupe étaient écrits pour elle seule ; la Martinique les reprend mot pour
// mot, île changée. Ils sont donc écrits UNE fois, comme fonctions de ce qui varie réellement d'un
// département à l'autre : son nom, sa préposition, « de Guadeloupe » / « de La Réunion », ce que
// couvre « toute la … », et ses parties. Ouvrir un autre département (Guyane, La Réunion,
// Mayotte…) = déclarer ses communes et ses zones dans lib/communes, puis une entrée ici. Les
// pages, le plan du site et /admin/diffusion suivent sans autre modification.
//
// MÊME RÈGLE QUE LES BAS DE PAGE (10/08) : rien que du vrai par construction — le nom des lieux,
// les types de poste, ce que fait Soignect. Aucune caractérisation de marché.
function departement(o: {
  nom: string; slug: string; ile: Ile; preposition?: string;
  de: string; toute: string; parties: string; surParties: string; ensemble: string; zones: ZoneGeo[];
}): Territoire {
  const prep = o.preposition ?? "en";
  return {
    nom: o.nom, preposition: prep, court: o.nom, slug: o.slug, ile: o.ile, de: o.de,
    perimetre: perimetreDesZones(o.zones), ensemble: o.ensemble, surParties: o.surParties, toute: o.toute,
    accroche: (p) =>
      `Soignect est le job board des ${p.pluriel} ${o.de}. ${unePosteOu(p)} : cabinets et candidats se trouvent en quelques swipes, sans intermédiaire. Gratuit pour qui cherche un poste.`,
    metaTitre: (p) => `${typesCourts(p)} ${p.court} ${prep} ${o.nom} | Soignect`,
    metaDescription: (p) =>
      `Postes ${deDiscipline(p)} ${prep} ${o.nom} : ${typesPluriels(p)}. Annonces de cabinets et ${p.pluriel} disponibles sur ${o.toute} (${o.parties}).`,
    ogTitre: (p) => `Postes ${p.deCourt} ${prep} ${o.nom} | Soignect`,
    ogDescription: (p) =>
      `Le job board des ${p.pluriel} ${o.de} : ${typesCourts(p).toLowerCase()}. Trouvez un cabinet ou un candidat en quelques swipes.`,
  };
}

export const TERRITOIRES: Record<string, Territoire> = {
  GUADELOUPE: departement({
    nom: "Guadeloupe", slug: "guadeloupe", ile: "GUADELOUPE", de: "de Guadeloupe", toute: "toute la Guadeloupe",
    parties: "Grande-Terre, Basse-Terre, Marie-Galante, Les Saintes, La Désirade",
    surParties: "sur Grande-Terre, Basse-Terre, Marie-Galante, les Saintes et la Désirade",
    ensemble: "l'ensemble du territoire guadeloupéen",
    // Saint-Martin et Saint-Barthélemy en sont volontairement absentes : elles ont leurs propres pages.
    zones: ["CENTRE_CAP_EXCELLENCE", "SUD_GRANDE_TERRE", "NORD_GRANDE_TERRE", "SUD_BASSE_TERRE",
            "NORD_BASSE_TERRE", "MARIE_GALANTE", "LES_SAINTES", "LA_DESIRADE"],
  }),
  // Martinique (section 377) : ses trois intercommunalités, nommées par leur partie de l'île.
  MARTINIQUE: departement({
    nom: "Martinique", slug: "martinique", ile: "MARTINIQUE", de: "de Martinique", toute: "toute la Martinique",
    parties: "Centre, Nord, Sud",
    surParties: "dans le Centre, le Nord et le Sud de l'île",
    ensemble: "l'ensemble du territoire martiniquais",
    zones: ZONES_MARTINIQUE,
  }),
  // Guyane (18/12) : ses quatre intercommunalités. Pages servies seulement une fois
  // PlatformConfig.guyaneOuverte allumé (voir pagesPubliees).
  GUYANE: departement({
    nom: "Guyane", slug: "guyane", ile: "GUYANE", de: "de Guyane", toute: "toute la Guyane",
    parties: "Centre littoral, Savanes, Ouest, Est",
    surParties: "de Cayenne à Saint-Laurent-du-Maroni, sur le littoral comme dans les communes de l'intérieur",
    ensemble: "l'ensemble du territoire guyanais",
    zones: ZONES_GUYANE,
  }),
  SAINT_MARTIN: {
    nom: "Saint-Martin",
    preposition: "à",
    court: "Saint-Martin",
    slug: "saint-martin",
    ile: "GUADELOUPE",
    de: "de Saint-Martin",
    perimetre: perimetreDesZones(["SAINT_MARTIN"]),
    ensemble: "toute la collectivité de Saint-Martin",
    statut: "Saint-Martin est une collectivité d'outre-mer française, distincte de la Guadeloupe.",
    accroche: (p) =>
      `Soignect connecte les ${p.pluriel} de Saint-Martin — collectivité d'outre-mer française, distincte de la Guadeloupe. Cabinets et remplaçants s'y trouvent sans intermédiaire. Gratuit pour qui cherche un poste.`,
    metaTitre: (p) => `Remplacement ${p.court} Saint-Martin — Annonces & disponibilités | Soignect`,
    metaDescription: (p) =>
      `Trouvez un remplacement en ${p.discipline} à Saint-Martin. Annonces de cabinets et remplaçants ${p.court}s disponibles à Marigot, Grand Case et sur toute la collectivité de Saint-Martin.`,
    ogTitre: (p) => `Remplacement ${p.court} Saint-Martin | Soignect`,
    ogDescription: (p) => `Le job board des ${p.pluriel} de Saint-Martin.`,
  },
  SAINT_BARTH: {
    nom: "Saint-Barthélemy",
    preposition: "à",
    court: "Saint-Barth",
    slug: "saint-barth",
    ile: "GUADELOUPE",
    de: "de Saint-Barthélemy",
    perimetre: perimetreDesZones(["SAINT_BARTHELEMY"]),
    ensemble: "toute l'île de Saint-Barthélemy",
    statut: "Saint-Barthélemy est une collectivité d'outre-mer française, distincte de la Guadeloupe et de Saint-Martin.",
    accroche: (p) =>
      `Soignect connecte les ${p.pluriel} de Saint-Barthélemy — collectivité d'outre-mer française, distincte de la Guadeloupe et de Saint-Martin. Cabinets et remplaçants s'y trouvent sans intermédiaire. Gratuit pour qui cherche un poste.`,
    metaTitre: (p) => `Remplacement ${p.court} Saint-Barthélemy — Annonces & disponibilités | Soignect`,
    metaDescription: (p) =>
      `Trouvez un remplacement en ${p.discipline} à Saint-Barthélemy. Annonces de cabinets et remplaçants ${p.court}s disponibles à Gustavia et sur toute l'île de Saint-Barth.`,
    ogTitre: (p) => `Remplacement ${p.court} Saint-Barthélemy | Soignect`,
    ogDescription: (p) => `Le job board des ${p.pluriel} de Saint-Barthélemy.`,
  },
};

// ── LES PAGES RÉELLEMENT SERVIES (section 299) ─────────────────────────────────────────────
//
// Chaque entrée correspond à une route sous src/app. Le sitemap et /admin/diffusion la lisent :
// une page ajoutée ici est indexée et suivie sans qu'on ait à s'en souvenir ailleurs. L'oubli
// inverse — une route sans entrée — reste possible, mais il se voit : la page n'apparaît pas
// dans l'administration.
export interface PagePubliee {
  porte: Porte;
  profession: Profession;
  territoire: Territoire;
}

/** Le jeu de pages d'un DÉPARTEMENT ouvert (section 377) — le même partout : la Martinique reçoit
 *  exactement ce que la Guadeloupe avait. */
function pagesDuDepartement(territoire: Territoire): PagePubliee[] {
  return [
    // Kinés : les cinq portes.
    ...[PORTES.CHERCHEUR, PORTES.CABINET, PORTES.ETABLISSEMENT, PORTES.MAISON_DE_SANTE, PORTES.TERRITOIRE].map((porte) => ({
      porte, profession: KINESITHERAPEUTE, territoire,
    })),
    // Infirmiers : pas de porte TERRITOIRE — sa page compte les postes ouverts par zone, et une
    // CPTS se voit proposer la page commune, pas une page par métier.
    ...[PORTES.CHERCHEUR, PORTES.CABINET, PORTES.ETABLISSEMENT, PORTES.MAISON_DE_SANTE].map((porte) => ({
      porte, profession: INFIRMIER, territoire,
    })),
    // Aides-soignants : chercheur de poste salarié et établissement (sections 304, 305).
    ...[PORTES.CANDIDAT_SALARIE, PORTES.ETABLISSEMENT].map((porte) => ({
      porte, profession: AIDE_SOIGNANT, territoire,
    })),
    // Orthophonistes (21/11) : chercheur de poste, cabinet, MSP — les portes du libéral. Ni
    // ÉTABLISSEMENT (aucun poste salarié publiable sans modèle de contrat de travail) ni
    // TERRITOIRE (même raison que les infirmiers).
    ...[PORTES.CHERCHEUR, PORTES.CABINET, PORTES.MAISON_DE_SANTE].map((porte) => ({
      porte, profession: ORTHOPHONISTE, territoire,
    })),
    // Médecins généralistes (19/12) : les mêmes portes du libéral que les orthophonistes.
    ...[PORTES.CHERCHEUR, PORTES.CABINET, PORTES.MAISON_DE_SANTE].map((porte) => ({
      porte, profession: MEDECIN_GENERALISTE, territoire,
    })),
    // Spécialités en pénurie (19/12) : chercheur de poste et cabinet.
    ...[OPHTALMOLOGUE, PSYCHIATRE, PEDIATRE, GYNECOLOGUE].flatMap((profession) =>
      [PORTES.CHERCHEUR, PORTES.CABINET].map((porte) => ({ porte, profession, territoire }))),
  ];
}

export const PAGES_PUBLIEES: PagePubliee[] = [
  ...pagesDuDepartement(TERRITOIRES.GUADELOUPE),
  ...pagesDuDepartement(TERRITOIRES.MARTINIQUE),
  // Les collectivités de Saint-Martin et Saint-Barthélemy : la page historique des kinés seule.
  { porte: PORTES.CHERCHEUR, profession: KINESITHERAPEUTE, territoire: TERRITOIRES.SAINT_MARTIN },
  { porte: PORTES.CHERCHEUR, profession: KINESITHERAPEUTE, territoire: TERRITOIRES.SAINT_BARTH },
];

/** Pages de la Guyane (18/12) — le même jeu qu'un département ouvert, tenu À PART de
 *  PAGES_PUBLIEES tant que la Guyane n'est pas ouverte : la route, le sitemap et /admin/diffusion
 *  ne les voient que par pagesPubliees(true). */
export const PAGES_GUYANE: PagePubliee[] = pagesDuDepartement(TERRITOIRES.GUYANE);

/** Les pages servies, selon l'interrupteur PlatformConfig.guyaneOuverte (lib/platform). */
export function pagesPubliees(guyaneOuverte: boolean): PagePubliee[] {
  return guyaneOuverte ? [...PAGES_PUBLIEES, ...PAGES_GUYANE] : PAGES_PUBLIEES;
}

/** La page publiée à ce chemin (« emploi-kine-martinique »), ou null — la route unique des pages
 *  de diffusion ne sert QUE ce que le registre déclare. Guyane : seulement une fois ouverte. */
export function pagePublieeDuSlug(slug: string, guyaneOuverte = false): PagePubliee | null {
  return pagesPubliees(guyaneOuverte).find((x) => cleTracePage(x.porte, x.profession, x.territoire) === slug) ?? null;
}

/** Lien d'inscription d'une page : profession, compte présélectionné, île (si ce n'est pas la
 *  Guadeloupe, île par défaut) et provenance (section 86). */
export function lienInscription(
  porte: Porte, p: Profession, t: Territoire,
  o: { src?: string; typeCompte?: TypeCompte | null } = {},
): string {
  const src = o.src ?? cleTracePage(porte, p, t);
  const compte = o.typeCompte === undefined ? porte.typeCompte : o.typeCompte;
  const type = compte === "REMPLACANT" ? "&profileType=REMPLACANT"
    : compte === "CABINET" ? "&profileType=TITULAIRE"
    : compte === "ETABLISSEMENT" ? "&profileType=TITULAIRE&structure=1" : "";
  return `/register?profession=${p.enumBase}${type}${t.ile !== "GUADELOUPE" ? `&territoire=${t.ile}` : ""}&src=${src}`;
}

/** Métadonnées d'une page composée par PagePorte — titre, description, canonique, Open Graph. */
export function metadonneesPage(porte: Porte, p: Profession, t: Territoire) {
  const chemin = cheminPage(porte, p, t);
  return {
    alternates: { canonical: chemin },
    title: porte.metaTitre(p, t),
    description: porte.metaDescription(p, t),
    openGraph: {
      url: chemin,
      title: (porte.ogMetaTitre ?? porte.metaTitre)(p, t),
      description: (porte.ogMetaDescription ?? porte.metaDescription)(p, t),
      type: "website" as const,
    },
  };
}

/** Bas de page des pages « maison de santé » (24/10) — une seule écriture pour toutes les
 *  professions. Une MSP n'embauche pas : son coordinateur déclare le besoin, les membres publient. */
export function basDePageMsp(p: Profession, t: Territoire): { titre: string; texte: string } {
  return {
    titre: `Besoin d'${p.unSingulier} en maison de santé ${t.preposition} ${t.nom}`,
    texte: `Une maison de santé pluriprofessionnelle n'embauche pas : ses membres exercent de façon autonome. Le coordinateur déclare le besoin de la MSP ; les ${p.pluriel} disponibles manifestent leur intérêt, et la mise en relation se fait avec les membres. Un membre qui cherche un confrère publie son poste depuis son compte cabinet et peut cocher « exercice coordonné » : un candidat qui recherche ce mode d'exercice le retrouve dans son score de compatibilité.`,
  };
}
