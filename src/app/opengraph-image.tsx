// Repli du produit ENTIER : toute route sans image propre herite de celle-ci — accueil, connexion, inscription, pages legales. Elles n'en avaient aucune.
//
import { ogPage, OG_SIZE } from "@/lib/ogPage";

// Runtime par défaut, PAS edge (23/10) : une route edge n'est jamais fabriquée au build, elle se
// recalculait à chaque appel (~1 s de CPU, relevé Vercel). Sans paramètre ni accès base, l'image
// est désormais produite une fois au build et servie comme un fichier statique.
export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Soignect — la mise en relation des professionnels de santé";

export default function Image() {
  return ogPage({
    // NEUTRE depuis l'ouverture aux autres professions (section 294). C'est l'image de repli
    // du produit ENTIER — accueil, connexion, inscription, pages légales : un infirmier qui
    // reçoit un lien Soignect y lisait « le job board des kinés ». Les pages de diffusion
    // kiné, elles, gardent leur propre image et leur propre mot : elles s'adressent aux kinés
    // par construction, jusque dans leur URL.
    // Sans territoire (15/12) : Soignect couvre la Guadeloupe ET la Martinique, et cette image
    // sert de repli à toute page sans image propre. Une page liée à un compte nomme le sien
    // (ex. /activer/[token] : le département du titulaire).
    titre: "Le job board des professionnels de santé",
    sousTitre: "Remplacement, assistanat, collaboration, salariat. Cabinets et candidats se trouvent en quelques swipes.",
  });
}
