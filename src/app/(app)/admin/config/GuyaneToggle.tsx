"use client";

import { useState } from "react";

// Ouverture de la Guyane (18/12). Un geste public — inscription, pages de diffusion, sitemap —
// donc en deux temps : le premier clic demande, le second ouvre. La fermeture, elle, est directe.
export default function GuyaneToggle({ initial }: { initial: boolean }) {
  const [active, setActive] = useState(initial);
  const [aConfirmer, setAConfirmer] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function enregistrer(next: boolean) {
    if (saving) return;
    setSaving(true);
    setError("");
    const res = await fetch("/api/admin/config", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ guyaneOuverte: next }),
    });
    if (res.ok) {
      const data = await res.json();
      setActive(data.guyaneOuverte);
    } else {
      setError("Échec de la mise à jour.");
    }
    setAConfirmer(false);
    setSaving(false);
  }

  return (
    <div className="mt-4">
      <div className="flex items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white p-4">
        <div>
          <p className="font-semibold text-gray-900 text-sm">Guyane ouverte au public</p>
          <p className="text-xs text-gray-500 mt-0.5 max-w-md">
            Active : la Guyane est proposée à l&apos;inscription, dans la page Compte et le formulaire
            partenaire ; ses pages de diffusion sont en ligne et dans le sitemap. Inactive : rien de
            tout cela, les annonces de Guyane ne partent jamais sur Facebook dans les deux cas.
          </p>
        </div>
        <button
          type="button"
          onClick={() => (active ? enregistrer(false) : setAConfirmer(true))}
          disabled={saving}
          role="switch"
          aria-checked={active}
          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition disabled:opacity-50 ${
            active ? "bg-emerald-500" : "bg-gray-300"
          }`}
        >
          <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${active ? "translate-x-6" : "translate-x-1"}`} />
        </button>
      </div>
      {aConfirmer && (
        <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          <span className="flex-1">Ouvrir la Guyane maintenant ? Elle devient visible de tous.</span>
          <button type="button" onClick={() => enregistrer(true)} disabled={saving}
            className="rounded-lg bg-emerald-600 px-3 py-1 font-bold text-white disabled:opacity-50">Ouvrir la Guyane</button>
          <button type="button" onClick={() => setAConfirmer(false)} className="rounded-lg border border-amber-300 bg-white px-3 py-1 font-semibold">Annuler</button>
        </div>
      )}
      <p className="mt-2 text-xs font-medium">
        État actuel :{" "}
        <span className={active ? "text-emerald-700" : "text-gray-600"}>{active ? "Ouverte" : "Fermée (préparée en coulisse)"}</span>
      </p>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
