import type { Metadata } from "next";
import Link from "next/link";
import { activationEnAttente } from "@/lib/confrereHorsSoignect";
import { LIBELLE_TERRITOIRE } from "@/lib/communes";
import ActiverClient from "./ActiverClient";

export const dynamic = "force-dynamic";
// Lien porteur d'un secret : jamais indexé, jamais transmis en référent.
// L'aperçu du lien (WhatsApp, SMS, email) nomme le département du TITULAIRE : le texte de repli
// du site ne cite plus de territoire (15/12), et un confrère de Martinique lisait « en Guadeloupe ».
export async function generateMetadata({ params }: { params: Promise<{ token: string }> }): Promise<Metadata> {
  const { token } = await params;
  const a = await activationEnAttente(token);
  // og:url = l'adresse de CETTE page. Héritée du layout, elle valait « / » : Facebook et
  // Messenger reconstruisent l'aperçu depuis og:url et montraient celui de l'accueil (16/12).
  // L'objet openGraph d'une page REMPLACE celui du layout : type et siteName sont donc redits.
  const og = { type: "website" as const, siteName: "Soignect", url: `/activer/${token}`, title: "Activer votre compte Soignect" };
  const base: Metadata = { title: "Activer votre compte | Soignect", robots: { index: false, follow: false }, referrer: "no-referrer", openGraph: og };
  if (!a) return base;
  const description = `Soignect, le job board des professionnels de santé en ${LIBELLE_TERRITOIRE[a.territoire]}. ${a.titulaire} vous y a ajouté·e pour préparer votre contrat.`;
  return { ...base, description, openGraph: { ...og, description } };
}

const LIBELLE: Record<string, string> = { REMPLACEMENT: "votre remplacement", ASSISTANAT: "votre assistanat", COLLABORATION: "votre collaboration" };

export default async function ActiverPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const a = await activationEnAttente(token);
  if (!a) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-gray-900">Lien invalide ou déjà utilisé</h1>
        <p className="text-sm text-gray-500 mt-2">Si vous avez déjà activé votre compte, connectez-vous. Sinon, demandez un nouveau lien au confrère qui vous l&apos;a envoyé.</p>
        <Link href="/login" className="inline-block mt-6 rounded-xl bg-kine-600 px-5 py-3 text-sm font-bold text-white">Se connecter</Link>
      </div>
    );
  }
  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <h1 className="text-xl font-bold text-gray-900">Bonjour {a.nom.split(" ")[0]}</h1>
      <p className="text-sm text-gray-600 mt-2">
        {a.titulaire} vous a ajouté·e sur Soignect pour {a.missionType ? LIBELLE[a.missionType] : "votre contrat"}.
        Choisissez votre mot de passe pour activer votre compte et retrouver le contrat.
      </p>
      <ActiverClient token={token} email={a.email} identite={a.identite} />
      <p className="mt-6 text-xs text-gray-500">
        Avec votre compte Soignect, vos prochains contrats se préparent de la même façon : pré-remplis
        à partir de vos informations et signés en ligne par les deux parties.
      </p>
    </div>
  );
}
