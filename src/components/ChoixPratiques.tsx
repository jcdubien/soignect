"use client";

import { pratiquesPour } from "@/lib/pratiquesMedicales";

/** Pastilles à cocher des pratiques d'une spécialité médicale (19/12). Ne rend rien pour une
 *  profession sans liste. `cote` choisit la question posée : ce que le poste comporte, ou ce que
 *  le candidat pratique. */
export function ChoixPratiques({ profession, valeurs, onChange, cote }: {
  profession: string;
  valeurs: string[];
  onChange: (v: string[]) => void;
  cote: "poste" | "candidat";
}) {
  const liste = pratiquesPour(profession);
  if (liste.length === 0) return null;
  const bascule = (l: string) =>
    onChange(valeurs.includes(l) ? valeurs.filter((v) => v !== l) : liste.filter((x) => x === l || valeurs.includes(x)));
  return (
    <div className="rounded-xl border border-gray-200 px-4 py-3">
      <p className="text-sm font-semibold text-gray-800">
        {cote === "poste" ? "Ce que le poste comporte" : "Ce que je pratique"}
      </p>
      <p className="text-xs text-gray-500 mt-0.5 mb-2">
        {cote === "poste"
          ? "Les candidats qui pratiquent ces actes remontent en tête. Ne cochez que ce qui fait vraiment partie du poste."
          : "Les postes qui demandent ces pratiques remontent en tête. Rien de coché : ce critère n'est pas pris en compte."}
      </p>
      <div className="flex flex-wrap gap-2">
        {liste.map((l) => {
          const actif = valeurs.includes(l);
          return (
            <button key={l} type="button" onClick={() => bascule(l)} aria-pressed={actif}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                actif ? "bg-kine-600 text-white border-kine-600" : "bg-white text-gray-700 border-gray-200 hover:border-kine-300"
              }`}>
              {l}
            </button>
          );
        })}
      </div>
    </div>
  );
}
