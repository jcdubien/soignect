"use client";

// ── AIDE DU PLANNING (18/12) ──────────────────────────────────────────────────────────────────
//
// Le guide de démarrage ne s'adresse qu'au Planning vierge, et « Passer » l'efface pour de bon.
// Restait le titulaire qui a commencé puis s'est perdu : rien ne disait à l'écran ce qu'on peut
// faire en cliquant où. Ce panneau, ouvert par le bouton « Aide » de l'en-tête, décrit les
// gestes tels que la frise les porte réellement (PlanningBoard / frise.tsx), et relance le guide
// pour ajouter des personnes.

export function AidePlanning({ isEmployeur, onRelancerGuide, onFermer }: {
  isEmployeur: boolean;
  onRelancerGuide: () => void;
  onFermer: () => void;
}) {
  const gestes: { titre: string; texte: string }[] = [
    {
      titre: "Une ligne par personne",
      texte: isEmployeur
        ? "Chaque salarié ou poste a sa ligne. La couleur dit qui est là, qui est remplacé, et ce qui reste à couvrir (légende en bas)."
        : "Votre ligne en haut, puis une ligne par assistant, collaborateur ou associé. La couleur dit qui est là, qui est remplacé, et ce qui reste à couvrir (légende en bas).",
    },
    {
      titre: "Cliquez sur une zone orange",
      texte: "C'est une période sans personne. Vous pouvez y poser une annonce (Soignect la prépare, vous la relisez) ou la marquer fermée.",
    },
    {
      titre: "Cliquez sur un nom, à gauche",
      texte: "Le menu du poste : renommer, indiquer qui l'occupe et depuis quand, poser une annonce, retirer le poste.",
    },
    {
      titre: "Cliquez sur une période colorée",
      texte: "Son détail : candidats, échanges, contrat. Vous pouvez aussi en modifier les dates.",
    },
    {
      titre: isEmployeur ? "« Déclarer une absence »" : "« Déclarer une absence » pour vos congés",
      texte: isEmployeur
        ? "Indiquez qui sera absent et quand : la période apparaît sur sa ligne, et vous pouvez chercher un remplaçant."
        : "Indiquez vos dates : elles apparaissent sur votre ligne, et vous pouvez chercher un remplaçant en un clic.",
    },
  ];

  return (
    <div className="flex-shrink-0 border-b border-sky-200 bg-sky-50/70 px-3 sm:px-4 py-4">
      <div className="max-w-2xl">
        <div className="flex items-start gap-3">
          <p className="flex-1 text-sm font-bold text-gray-900">Comment utiliser votre Planning</p>
          <button type="button" onClick={onFermer} aria-label="Fermer l'aide"
            className="shrink-0 text-gray-400 hover:text-gray-600 text-lg leading-none px-1">✕</button>
        </div>
        <ol className="mt-3 space-y-2">
          {gestes.map((g, i) => (
            <li key={g.titre} className="flex gap-2.5 text-xs">
              <span className="shrink-0 w-5 h-5 rounded-full bg-white border border-sky-300 text-sky-800 font-bold flex items-center justify-center text-[11px]">{i + 1}</span>
              <span className="text-gray-600"><strong className="text-gray-800">{g.titre}.</strong> {g.texte}</span>
            </li>
          ))}
        </ol>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" onClick={onRelancerGuide}
            className="md3-ripple px-4 py-2 bg-kine-600 text-white rounded-xl text-xs font-bold">
            Ajouter mon équipe pas à pas
          </button>
          <span className="text-[11px] text-gray-500">Le guide de démarrage, pour créer plusieurs postes d&apos;un coup.</span>
        </div>
      </div>
    </div>
  );
}
