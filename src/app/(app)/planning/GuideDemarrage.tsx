"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PostData, buildCreateHref } from "./modele";
import { envoyer, JSON_HEADERS } from "./envoi";

// ── GUIDE DE DÉMARRAGE DU PLANNING (16/12) ───────────────────────────────────────────────────
//
// Un nouveau titulaire arrivait sur « Aucun poste configuré » et un bouton, sans savoir ce
// qu'est un poste ni par quoi commencer. Le guide pose les deux questions dans l'ordre où elles
// se posent au cabinet : qui travaille avec vous, puis qui sera absent et quand.
//
//   ① Sa propre ligne — posée d'office par la page (lib/siegeTitulaire), le guide la montre.
//   ② « Qui travaille avec vous ? » — une ou plusieurs personnes d'un coup, chacune un poste.
//      « En poste » pose son occupation à partir d'aujourd'hui (sinon la ligne se peindrait
//      entière en « non couvert ») ; « À pourvoir » la laisse vacante, prête pour une annonce —
//      teinte calme et bandeau d'information, pas d'alerte rouge (modele.posteAPourvoir).
//   ③ « Une absence à couvrir ? » — mène au formulaire d'annonce pré-rempli (même chemin que
//      « Poser une annonce » dans le menu d'un poste).
//
// Chaque étape se passe. « Passer » se retient dans le navigateur (simple confort : au pire le
// guide réapparaît sur un Planning encore vierge, ce qui reste juste).

const CLE_PASSE = "soignect.planning.guidePasse";

type Ligne = { nom: string; type: string; enPoste: boolean };

const TYPES_LIBERAL = [
  { value: "ASSISTANT", label: "Assistant" },
  { value: "COLLABORATION", label: "Collaborateur" },
  { value: "ASSOCIE", label: "Associé" },
];
// Mêmes correspondances que le formulaire d'ajout de poste (section 154).
const TYPES_STRUCTURE = [
  { value: "ASSISTANT", label: "CDD" },
  { value: "COLLABORATION", label: "CDI" },
  { value: "ASSOCIE", label: "Stage" },
  { value: "REMPLACEMENT_REGULIER", label: "Vacation / Intérim" },
];

export function GuideDemarrage({ etape, posts, isEmployeur, force = false, onFerme }: {
  etape: "equipe" | "absence";
  posts: PostData[];
  isEmployeur: boolean;
  // Relancé depuis l'aide (18/12) : s'affiche même si « Passer » a été retenu.
  force?: boolean;
  onFerme?: () => void;
}) {
  const router = useRouter();
  const types = isEmployeur ? TYPES_STRUCTURE : TYPES_LIBERAL;
  const [passe, setPasse] = useState(true); // masqué jusqu'à la lecture du navigateur (pas de saut à l'hydratation)
  const [step, setStep] = useState(etape);
  const [lignes, setLignes] = useState<Ligne[]>([{ nom: "", type: types[0].value, enPoste: true }]);
  const [busy, setBusy] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  const siege = posts.find((p) => p.isOwnerSeat);
  const cibles = posts.filter((p) => p.isActive);
  const [cibleId, setCibleId] = useState(siege?.id ?? cibles[0]?.id ?? "");
  const [du, setDu] = useState("");
  const [au, setAu] = useState("");

  useEffect(() => {
    try { setPasse(localStorage.getItem(CLE_PASSE) === "1"); } catch { setPasse(false); }
  }, []);
  useEffect(() => { setStep(etape); }, [etape, force]);

  function fermer() {
    try { localStorage.setItem(CLE_PASSE, "1"); } catch { /* navigation privée : sans effet */ }
    setPasse(true);
    onFerme?.();
    if (etape === "absence") router.replace("/planning");
  }

  // L'étape « absence » demandée par l'URL s'affiche toujours : elle suit immédiatement la
  // création des postes. Le parent démonte le guide quand la page ne le demande plus.
  if (etape !== "absence" && passe && !force) return null;

  const lignesValides = lignes.filter((l) => l.nom.trim());

  async function creerPostes() {
    if (busy || lignesValides.length === 0) return;
    setBusy(true);
    setErreur(null);
    const aujourdhui = new Date().toISOString().slice(0, 10);
    // Une à une, dans l'ordre saisi : le Planning les range par date de création.
    for (const l of lignesValides) {
      const e = await envoyer("/api/cabinet-posts", {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify({
          label: l.nom.trim().slice(0, 60),
          postType: l.type,
          ...(l.enPoste ? { startDate: new Date(aujourdhui).toISOString(), endDate: null } : {}),
        }),
      }, `Le poste « ${l.nom.trim()} » n'a pas pu être créé.`);
      if (e) {
        // Les postes déjà créés restent : on rafraîchit pour les montrer, et on le dit.
        setErreur(e);
        setBusy(false);
        router.refresh();
        return;
      }
    }
    setBusy(false);
    router.replace("/planning?guide=absence");
    router.refresh();
  }

  function chercher() {
    const p = cibles.find((x) => x.id === cibleId);
    if (!p || !du) return;
    try { localStorage.setItem(CLE_PASSE, "1"); } catch { /* sans effet */ }
    router.push(buildCreateHref({ postType: p.postType, postId: p.id, postLabel: p.label, start: du, end: au, isOwnerSeat: p.isOwnerSeat }));
  }

  const cible = cibles.find((x) => x.id === cibleId);
  const dureeLongue = !!cible && !cible.isOwnerSeat && ["ASSISTANT", "COLLABORATION"].includes(cible.postType);

  return (
    <div className="flex-shrink-0 border-b border-kine-100 bg-kine-50/60 px-3 sm:px-4 py-4">
      <div className="max-w-2xl">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-gray-900">
              {step === "equipe" ? "Bienvenue — mettons en place votre planning" : "Une absence à couvrir ?"}
            </p>
            <p className="text-xs text-gray-500 mt-0.5">
              {step === "equipe"
                ? "Chaque personne du cabinet a sa ligne. Vous voyez d'un coup d'œil qui est là, qui est absent, et ce qui reste à couvrir."
                : "Indiquez qui sera absent et quand : Soignect prépare l'annonce, vous la relisez avant de la publier."}
            </p>
          </div>
          <button type="button" onClick={fermer} className="shrink-0 text-xs text-gray-400 hover:text-gray-600 px-1">
            {step === "equipe" ? "Passer" : "Plus tard"}
          </button>
        </div>

        {/* Repère des étapes */}
        <ol className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-semibold">
          {!isEmployeur && <li className="text-kine-700">① Votre ligne ✓</li>}
          <li className={step === "equipe" ? "text-kine-700" : "text-gray-400"}>{isEmployeur ? "①" : "②"} Votre équipe{step === "absence" ? " ✓" : ""}</li>
          <li className={step === "absence" ? "text-kine-700" : "text-gray-400"}>{isEmployeur ? "②" : "③"} Une absence à couvrir</li>
        </ol>

        {step === "equipe" && (
          <div className="mt-3 space-y-2">
            <p className="text-xs font-semibold text-gray-700">Qui travaille avec vous ?</p>
            {lignes.map((l, i) => (
              <div key={i} className="flex flex-wrap items-center gap-2">
                <input
                  type="text" value={l.nom} maxLength={60} placeholder={i === 0 ? "Ex : Marie Laurent" : "Nom"}
                  onChange={(e) => setLignes(lignes.map((x, j) => (j === i ? { ...x, nom: e.target.value } : x)))}
                  className="flex-1 min-w-[140px] px-3 py-2 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-kine-400"
                />
                <select
                  value={l.type}
                  onChange={(e) => setLignes(lignes.map((x, j) => (j === i ? { ...x, type: e.target.value } : x)))}
                  className="px-2 py-2 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-kine-400"
                >
                  {types.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
                <select
                  value={l.enPoste ? "1" : "0"}
                  onChange={(e) => setLignes(lignes.map((x, j) => (j === i ? { ...x, enPoste: e.target.value === "1" } : x)))}
                  className="px-2 py-2 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-kine-400"
                  aria-label="Situation du poste"
                >
                  <option value="1">En poste</option>
                  <option value="0">À pourvoir</option>
                </select>
                {lignes.length > 1 && (
                  <button type="button" aria-label="Retirer cette ligne"
                    onClick={() => setLignes(lignes.filter((_, j) => j !== i))}
                    className="text-gray-400 hover:text-red-600 px-1 text-sm">✕</button>
                )}
              </div>
            ))}
            <button type="button"
              onClick={() => setLignes([...lignes, { nom: "", type: types[0].value, enPoste: true }])}
              className="text-xs font-semibold text-kine-700 hover:underline">
              + une autre personne
            </button>
            <p className="text-[11px] text-gray-400">
              « À pourvoir » : le poste est vacant, vous pourrez y publier une annonce.{!isEmployeur && " Vous travaillez seul ? Passez directement à l'étape suivante."}
            </p>
            {erreur && (
              <p role="alert" className="text-[12px] leading-snug text-red-700 bg-red-50 border border-red-200 rounded-lg px-2.5 py-2">{erreur}</p>
            )}
            <div className="flex flex-wrap gap-2 pt-1">
              <button type="button" onClick={creerPostes} disabled={busy || lignesValides.length === 0}
                className="md3-ripple px-4 py-2 bg-kine-600 text-white rounded-xl text-xs font-bold disabled:opacity-40">
                {busy ? "Création…" : lignesValides.length > 1 ? `Créer ces ${lignesValides.length} postes` : "Créer ce poste"}
              </button>
              <button type="button" onClick={() => setStep("absence")}
                className="px-4 py-2 border border-gray-200 bg-white rounded-xl text-xs font-semibold text-gray-600">
                {isEmployeur ? "Passer cette étape" : "Je travaille seul"}
              </button>
            </div>
          </div>
        )}

        {step === "absence" && (
          <div className="mt-3 space-y-2">
            {cibles.length === 0 ? (
              <p className="text-xs text-gray-500">Ajoutez d&apos;abord un poste avec « + Ajouter un poste ».</p>
            ) : (
              <>
                <div className="flex flex-wrap items-end gap-2">
                  <label className="flex flex-col text-[11px] text-gray-500">
                    Qui ?
                    <select value={cibleId} onChange={(e) => setCibleId(e.target.value)}
                      className="mt-0.5 px-2 py-2 border border-gray-200 rounded-xl text-sm bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-kine-400">
                      {cibles.map((p) => <option key={p.id} value={p.id}>{p.isOwnerSeat ? `Moi (${p.label})` : p.label}</option>)}
                    </select>
                  </label>
                  <label className="flex flex-col text-[11px] text-gray-500">
                    {dureeLongue ? "À partir du" : "Du"}
                    <input type="date" value={du} onChange={(e) => setDu(e.target.value)}
                      className="mt-0.5 px-2 py-2 border border-gray-200 rounded-xl text-sm bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-kine-400" />
                  </label>
                  {!dureeLongue && (
                    <label className="flex flex-col text-[11px] text-gray-500">
                      Au
                      <input type="date" value={au} min={du || undefined} onChange={(e) => setAu(e.target.value)}
                        className="mt-0.5 px-2 py-2 border border-gray-200 rounded-xl text-sm bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-kine-400" />
                    </label>
                  )}
                </div>
                {du && au && au < du && (
                  <p className="text-[12px] text-red-700">La date de fin est avant la date de début.</p>
                )}
                <div className="flex flex-wrap gap-2 pt-1">
                  <button type="button" onClick={chercher} disabled={!du || (!!au && au < du)}
                    className="md3-ripple px-4 py-2 bg-kine-600 text-white rounded-xl text-xs font-bold disabled:opacity-40">
                    {dureeLongue ? "Chercher quelqu'un →" : "Chercher un remplaçant →"}
                  </button>
                  <button type="button" onClick={fermer}
                    className="px-4 py-2 border border-gray-200 bg-white rounded-xl text-xs font-semibold text-gray-600">
                    Pas pour l&apos;instant
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
