import { ogPage, OG_SIZE } from "@/lib/ogPage";
import { activationEnAttente } from "@/lib/confrereHorsSoignect";
import { LIBELLE_TERRITOIRE } from "@/lib/communes";

// Image d'aperçu du lien d'activation (15/12) : elle nomme le département du TITULAIRE, que le
// confrère invité retrouve sur le contrat. Dynamique par nature (une lecture en base par aperçu),
// mais ces liens sont rares et ne sont prévisualisés qu'à l'envoi : coût négligeable.
// Lien invalide ou déjà utilisé : image neutre, sans territoire.
export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Activer votre compte Soignect";

export default async function Image({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const a = await activationEnAttente(token);
  const lieu = a ? ` en ${LIBELLE_TERRITOIRE[a.territoire]}` : "";
  return ogPage({
    titre: `Le job board des professionnels de santé${lieu}`,
    sousTitre: "Activez votre compte pour retrouver votre contrat, pré-rempli et signé en ligne.",
    pied: `La mise en relation des professionnels de santé${lieu}`,
  });
}
