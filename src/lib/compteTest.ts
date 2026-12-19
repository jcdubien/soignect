// Comptes d'essai — à écarter des listes de suivi et de contact (18/12).
//
// RÈGLES, PAS D'ADRESSES EN DUR (même parti que lib/interetEnSouffrance) : une liste d'emails
// figerait le dépôt sur les essais d'aujourd'hui ; les règles décrivent ce qu'EST un compte
// d'essai et vaudront pour les suivants.
//
//   1. Sous-adresse d'un autre compte de la base (`x+test@…` quand `x@…` existe).
//   2. Adresse dont la partie locale est « test », « test2 », « essai »… (`test@gmail.com`).
//   3. Nom contenant le mot « test » ou « essai » (« Cabinet de test »).
//
// Un compte ADMIN n'est pas un compte d'essai, mais il n'a rien à faire non plus dans une liste
// de personnes à contacter : c'est à l'appelant de l'écarter s'il le faut.

/** `x+tag@domaine` dont la base `x@domaine` a son propre compte. */
export function estSousAdresseDUnAutreCompte(email: string, toutesLesAdresses: Set<string>): boolean {
  const m = email.toLowerCase().match(/^([^+@]+)\+[^@]*@(.+)$/);
  return m ? toutesLesAdresses.has(`${m[1]}@${m[2]}`) : false;
}

const LOCAL_ESSAI = /^(test|essai|demo)[\d._-]*$/i;
const NOM_ESSAI = /\b(test|essai)\b/i;

export function estCompteTest(
  c: { email: string; nom?: string | null },
  toutesLesAdresses: Set<string>,
): boolean {
  const local = c.email.toLowerCase().split("@")[0] ?? "";
  return (
    estSousAdresseDUnAutreCompte(c.email, toutesLesAdresses) ||
    LOCAL_ESSAI.test(local) ||
    (!!c.nom && NOM_ESSAI.test(c.nom))
  );
}
