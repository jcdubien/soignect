import type { Profession } from "@prisma/client";

// ── PRATIQUES PAR SPÉCIALITÉ MÉDICALE (19/12) ───────────────────────────────────────────────
//
// Les dix marchés médicaux sont des professions distinctes depuis l'origine : un ophtalmologue ne
// voit que des annonces d'ophtalmologie. Mais l'annonce elle-même ne disait rien de ce que le
// poste COMPORTE, et c'est là que les besoins divergent : un généraliste veut savoir s'il y a des
// visites et des gardes, un ophtalmologue s'il y a un OCT, un laser, un orthoptiste, du bloc.
//
// Une liste FERMÉE par spécialité, cochée des deux côtés :
//   • le cabinet coche ce que le poste comporte ;
//   • le candidat coche ce qu'il pratique.
// Les libellés sont stockés tels quels dans `Mission.specialties` (colonne existante, déjà
// affichée en pastilles sur les cartes), donc sans migration. Ce sont des descriptions de
// pratique, jamais des règles : aucune n'affirme un droit ou une obligation.
//
// Le score (lib/deepseek) en tire la part des pratiques du poste que le candidat couvre — voir
// `couverturePratiques`.

const SECTEUR = "Secteur 2 / OPTAM";

export const PRATIQUES: Partial<Record<Profession, readonly string[]>> = {
  MEDECIN_GENERALISTE: [
    "Visites à domicile", "Gardes / permanence des soins", "Consultations sans rendez-vous",
    "Téléconsultation", "Suivi des enfants", "Suivi gynécologique / grossesse",
    "Gestes techniques (sutures, infiltrations)", "Échographie", "EHPAD / soins palliatifs",
    "Médecine du sport",
  ],
  MEDECIN_OPHTALMOLOGIE: [
    "Consultation / réfraction", "Orthoptiste au cabinet", "OCT", "Champ visuel",
    "Laser (YAG, argon)", "Injections intravitréennes", "Chirurgie de la cataracte",
    "Chirurgie réfractive", "Strabologie / ophtalmo pédiatrique", SECTEUR,
  ],
  MEDECIN_CARDIOLOGIE: [
    "Échocardiographie", "Épreuve d'effort", "Holter ECG / MAPA", "Échographie vasculaire",
    "Suivi de stimulateurs / défibrillateurs", "Cardiologie interventionnelle",
    "Réadaptation cardiaque", SECTEUR,
  ],
  MEDECIN_DERMATOLOGIE: [
    "Dermatoscopie", "Chirurgie dermatologique", "Lasers", "Dermatologie esthétique",
    "Dermatologie pédiatrique", "Vénérologie", "Photothérapie", SECTEUR,
  ],
  MEDECIN_ENDOCRINOLOGIE: [
    "Diabétologie", "Pompes à insuline / capteurs", "Échographie thyroïdienne",
    "Cytoponction thyroïdienne", "Obésité / nutrition", "Endocrinologie pédiatrique", SECTEUR,
  ],
  MEDECIN_GYNECOLOGIE: [
    "Suivi de grossesse", "Échographie obstétricale", "Échographie gynécologique", "Colposcopie",
    "Contraception (DIU, implant)", "Chirurgie / bloc", "Accouchements", "Infertilité / AMP",
    "Ménopause", SECTEUR,
  ],
  MEDECIN_ORL: [
    "Audiométrie", "Nasofibroscopie", "Vertiges / vestibulométrie", "Chirurgie / bloc",
    "ORL pédiatrique", "Explorations du sommeil", SECTEUR,
  ],
  MEDECIN_PEDIATRIE: [
    "Suivi du développement / vaccinations", "Néonatologie", "Urgences / gardes pédiatriques",
    "Allergologie pédiatrique", "Asthme / pneumo-pédiatrie", "Troubles du neurodéveloppement",
    SECTEUR,
  ],
  MEDECIN_PSYCHIATRIE: [
    "Adultes", "Enfants et adolescents", "Sujet âgé", "Psychothérapie", "Addictologie",
    "Expertises", "Téléconsultation", SECTEUR,
  ],
  MEDECIN_RHUMATOLOGIE: [
    "Échographie ostéo-articulaire", "Infiltrations écho-guidées", "Densitométrie osseuse",
    "Biothérapies / rhumatismes inflammatoires", "Médecine du sport", "Capillaroscopie", SECTEUR,
  ],
};

/** La liste de la profession, ou une liste vide (aucun choix proposé). */
export function pratiquesPour(profession?: string | null): readonly string[] {
  return PRATIQUES[(profession ?? "") as Profession] ?? [];
}

/** Ne garde que les libellés de la liste de la profession, sans doublon, dans l'ordre de la
 *  liste. Une profession sans liste garde ce qu'elle a (données d'avant, aucun écran ne les
 *  produit plus) — on ne les efface pas en silence. */
export function filtrerPratiques(profession: string | null | undefined, valeurs: readonly string[]): string[] {
  const liste = pratiquesPour(profession);
  if (liste.length === 0) return [...valeurs];
  const choisies = new Set(valeurs);
  return liste.filter((l) => choisies.has(l));
}

/**
 * Part (0 à 1) des pratiques du POSTE que le candidat couvre, ou null si la question ne se pose
 * pas : le poste n'en déclare aucune, ou le candidat n'en a coché aucune (ne rien cocher n'est
 * pas « ne rien savoir faire », c'est ne pas avoir répondu).
 *
 * Asymétrique exprès : un candidat qui pratique davantage que ce que le poste demande n'est pas
 * moins compatible. Si l'on ignore quel côté est le poste, on prend le recouvrement sur l'union.
 */
export function couverturePratiques(
  poste: readonly string[] | null | undefined,
  candidat: readonly string[] | null | undefined,
  posteConnu = true,
): number | null {
  const p = new Set(poste ?? []);
  const c = new Set(candidat ?? []);
  if (p.size === 0 || c.size === 0) return null;
  const communes = Array.from(p).filter((x) => c.has(x)).length;
  if (posteConnu) return communes / p.size;
  return communes / new Set(Array.from(p).concat(Array.from(c))).size;
}
