"use client";

import { useState } from "react";

type Ligne = {
  userId: string;
  nom: string | null;
  email: string;
  etablissement: boolean;
  territoire: string;
  inscritLe: string;
  derniereVisite: string | null;
  joignableWhatsapp: boolean;
  contacteLe: string | null;
};

function fmt(d: string) {
  return new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
}

const SUJET = "Votre Planning Soignect";
const CORPS =
  "Bonjour,\n\nC'est l'équipe Soignect. Si vous le souhaitez, je peux vous aider à mettre en place votre Planning " +
  "en quelques minutes, par téléphone ou en visio : dites-moi quand vous êtes disponible.\n\nBien à vous,";

export default function PlanningsVidesClient({ lignes }: { lignes: Ligne[] }) {
  const [contactes, setContactes] = useState<Record<string, string>>({});
  const [erreur, setErreur] = useState<string | null>(null);
  const [filtre, setFiltre] = useState<"tous" | "jamais" | "ouvert">("tous");

  const visibles = lignes.filter((l) =>
    filtre === "tous" ? true : filtre === "jamais" ? !l.derniereVisite : !!l.derniereVisite);
  const jamais = lignes.filter((l) => !l.derniereVisite).length;

  async function whatsapp(l: Ligne) {
    setErreur(null);
    // Fenêtre ouverte avant l'appel : bloquée sinon, hors du geste de l'utilisateur.
    const fenetre = window.open("", "_blank");
    const r = await fetch("/api/admin/whatsapp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: l.userId, motif: "planning" }),
    });
    const d = await r.json().catch(() => null);
    if (!r.ok || !d?.lien) { fenetre?.close(); setErreur(d?.error ?? "Ouverture impossible."); return; }
    if (fenetre) { fenetre.opener = null; fenetre.location.href = d.lien; }
    setContactes((c) => ({ ...c, [l.userId]: new Date().toISOString() }));
  }

  return (
    <div className="max-w-4xl">
      <h1 className="text-xl font-bold text-gray-900">Plannings vides</h1>
      <p className="mt-1 text-sm text-gray-500">
        Titulaires dont le Planning n&apos;a encore rien : aucun poste en dehors de leur propre ligne, aucune période,
        aucune annonce. Le courriel s&apos;ouvre dans votre messagerie, WhatsApp dans WhatsApp, avec un message
        pré-rempli et modifiable. C&apos;est vous qui envoyez, rien ne part seul.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <span className="font-semibold text-gray-700">{lignes.length} titulaire{lignes.length > 1 ? "s" : ""}</span>
        <span className="text-gray-400">·</span>
        <span className="text-gray-500">{jamais} n&apos;{jamais > 1 ? "ont" : "a"} jamais ouvert le Planning</span>
        <div className="ml-auto flex gap-1 rounded-xl bg-gray-100 p-1">
          {([["tous", "Tous"], ["jamais", "Jamais ouvert"], ["ouvert", "Ouvert, resté vide"]] as const).map(([v, l]) => (
            <button key={v} type="button" onClick={() => setFiltre(v)}
              className={`rounded-lg px-3 py-1 text-xs font-semibold ${filtre === v ? "bg-white text-kine-700 shadow-sm" : "text-gray-500"}`}>
              {l}
            </button>
          ))}
        </div>
      </div>
      {erreur && <p role="alert" className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">{erreur}</p>}
      {visibles.length === 0 ? (
        <p className="mt-6 text-sm text-gray-400">Personne dans cette liste.</p>
      ) : (
        <ul className="mt-4 divide-y divide-gray-100 rounded-2xl border border-gray-200 bg-white">
          {visibles.map((l) => {
            const contacteLe = contactes[l.userId] ?? l.contacteLe;
            return (
              <li key={l.userId} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-gray-900">
                    {l.nom ?? "Sans nom"}
                    <span className="ml-2 text-xs font-normal text-gray-400">{l.etablissement ? "Établissement" : "Cabinet libéral"} · {l.territoire}</span>
                  </p>
                  <p className="text-xs text-gray-500">
                    Inscrit le {fmt(l.inscritLe)} · {l.derniereVisite ? `Planning ouvert le ${fmt(l.derniereVisite)}` : "Planning jamais ouvert"}
                    {contacteLe && <span className="text-emerald-700"> · WhatsApp ouvert le {fmt(contacteLe)}</span>}
                  </p>
                  <p className="text-xs text-gray-400 truncate">{l.email}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <a href={`mailto:${l.email}?subject=${encodeURIComponent(SUJET)}&body=${encodeURIComponent(CORPS)}`}
                    className="rounded-xl border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50">
                    Courriel
                  </a>
                  {l.joignableWhatsapp && (
                    <button type="button" onClick={() => whatsapp(l)}
                      className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700">
                      WhatsApp
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
