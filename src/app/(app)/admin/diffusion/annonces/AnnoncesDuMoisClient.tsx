"use client";

import { useState } from "react";

export type Groupe = {
  profession: string;
  departement: string;
  annonces: { id: string; titre: string; commune: string; type: string; auteur: string; publieeLe: string; url: string }[];
};

const fmt = (d: string) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });

// Texte collé tel quel dans un groupe Facebook ou WhatsApp : une annonce par ligne, le lien en
// fin de ligne (Facebook et WhatsApp en tirent l'aperçu du premier).
const ligneTexte = (a: Groupe["annonces"][number]) => `• ${a.titre} — ${a.commune} (${a.type}) : ${a.url}`;

export default function AnnoncesDuMoisClient({ groupes }: { groupes: Groupe[] }) {
  const [copie, setCopie] = useState<string | null>(null);

  async function copier(cle: string, texte: string) {
    try {
      await navigator.clipboard.writeText(texte);
      setCopie(cle);
      setTimeout(() => setCopie((c) => (c === cle ? null : c)), 2000);
    } catch {
      setCopie(null);
    }
  }

  if (groupes.length === 0) {
    return <p className="mt-6 text-sm text-gray-400">Aucune annonce publiée ce mois-ci n&apos;est encore en ligne.</p>;
  }

  const professions = Array.from(new Set(groupes.map((g) => g.profession)));
  return (
    <div className="mt-5 space-y-6">
      {professions.map((p) => (
        <section key={p}>
          <h2 className="text-base font-bold text-gray-900">{p}</h2>
          <div className="mt-2 space-y-3">
            {groupes.filter((g) => g.profession === p).map((g) => {
              const cleGroupe = `${g.profession}|${g.departement}`;
              const bloc = `${g.profession} — ${g.departement}\n${g.annonces.map(ligneTexte).join("\n")}`;
              return (
                <div key={cleGroupe} className="rounded-2xl border border-gray-200 bg-white">
                  <div className="flex items-center gap-3 border-b border-gray-100 px-4 py-2.5">
                    <p className="flex-1 text-sm font-semibold text-gray-800">
                      {g.departement} <span className="font-normal text-gray-400">· {g.annonces.length} annonce{g.annonces.length > 1 ? "s" : ""}</span>
                    </p>
                    <button type="button" onClick={() => copier(cleGroupe, bloc)}
                      className="rounded-lg border border-gray-200 px-3 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50">
                      {copie === cleGroupe ? "Copié ✓" : "Copier la liste"}
                    </button>
                  </div>
                  <ul className="divide-y divide-gray-50">
                    {g.annonces.map((a) => (
                      <li key={a.id} className="flex items-center gap-3 px-4 py-2.5">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm text-gray-900">{a.titre}</p>
                          <p className="text-xs text-gray-500">{a.commune} · {a.type} · {a.auteur} · publiée le {fmt(a.publieeLe)}</p>
                          <a href={a.url} target="_blank" rel="noopener noreferrer" className="block truncate text-xs text-kine-700 hover:underline">{a.url}</a>
                        </div>
                        <button type="button" onClick={() => copier(a.id, a.url)}
                          className="shrink-0 rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-semibold text-gray-600 hover:bg-gray-50">
                          {copie === a.id ? "Copié ✓" : "Copier"}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
