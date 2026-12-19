"use client";

import { useState } from "react";
import { PROFESSION_LABELS, libelleNumeroOrdre, aUnNumeroOrdre } from "@/lib/professions";
import { signOut, useSession } from "next-auth/react";
import { TERRITOIRES, LIBELLE_TERRITOIRE, type Territoire } from "@/lib/communes";
import Link from "next/link";
import { Profession, Region, SubscriptionPlan, ProfileType, TitulaireKind } from "@prisma/client";
import CompteTimeline from "./CompteTimeline";
import ChangementCamp from "@/components/compte/ChangementCamp";
import PhotoUpload from "@/components/ui/PhotoUpload";
import { PHONE_COUNTRIES, toE164, splitE164 } from "@/lib/phone";
import { bioLimitFor } from "@/lib/bio";
import { missingContractLabels } from "@/lib/contractProfile";
import { contratFourniParEmployeur } from "@/lib/contrats/gabaritsSalarie";
import { libelleRoleSalariat } from "@/lib/libellesPoste";
import { accrocheProfilExemple, pourIle } from "@/lib/exemplesPublication";
import { CONSENTEMENT_WHATSAPP } from "@/lib/whatsapp";
import { TARIF_STRUCTURE } from "@/lib/tarifsPartenaire";
import { PRATICIENS_GRATUITS } from "@/lib/gratuite";

const REGION_LABELS: Record<Region, string> = {
  GUADELOUPE: "Guadeloupe", SAINT_MARTIN: "Saint-Martin", SAINT_BARTH: "Saint-Barth",
  MARTINIQUE: "Martinique", GUYANE: "Guyane", REUNION: "La Réunion",
  MAYOTTE: "Mayotte", METROPOLE: "Métropole",
};

// Prix lus à la source unique (lib/tarifsPartenaire) ; Premium et Boost ne se vendent plus
// (praticiens gratuits, 27/10) — leurs libellés restent pour un compte qui les porterait.
const PLAN_LABELS: Record<SubscriptionPlan, string> = {
  FREE: "Gratuit", PREMIUM: "Premium", BOOST: "Boost",
  STRUCTURE: `Structure — ${TARIF_STRUCTURE.mensuelEuros}€/mois + ${TARIF_STRUCTURE.parContratEuros}€/contrat`,
};

interface ProfileData {
  id: string;
  name: string | null;
  bio: string | null;
  bioTinder: string | null;
  region: Region;
  territoire: Territoire;
  voirAutreTerritoire: boolean;
  profession: Profession;
  isVerified: boolean;
  subscriptionPlan: SubscriptionPlan;
  isFounding: boolean;
  type: ProfileType;
  photoUrl: string | null;
  secondaryPhotoUrl1: string | null;
  secondaryPhotoUrl2: string | null;
  isEmployeur: boolean;
  titulaireKind: TitulaireKind;
  // Ouverture au salariat (section 154) — porte le gating du feed dans les DEUX sens.
  ouvertSalariat: boolean;
  // Identité contractuelle (section 150) — injectée dans le PDF de contrat
  rpps: string | null;
  numeroOrdre: string | null;
  adresse: string | null;
  siret: string | null;
  user?: { phone: string | null; phoneCountry: string | null; emailOptIn: boolean; notifyConsultation?: boolean; whatsappOptIn?: boolean } | null;
}

interface MatchedMission {
  matchId: string;
  missionTitle: string;
  cabinetName: string | null;
  startDate: Date | string | null;
  endDate: Date | string | null;
  location: string | null;
  confirme: boolean;
}

export default function CompteForm({ profile, matchedMissions = [], souscriptionOuverte = false, territoires = TERRITOIRES.filter((t) => t !== "GUYANE") }: { profile: ProfileData; matchedMissions?: MatchedMission[]; souscriptionOuverte?: boolean; territoires?: Territoire[] }) {
  // « île » tant qu'il n'y a que les Antilles ; « territoire » dès que la Guyane est proposée (18/12).
  const motTerritoire = territoires.includes("GUYANE") ? "territoire" : "île";

  const [name, setName]           = useState(profile.name ?? "");
  const [bioTinder, setBioTinder] = useState(profile.bioTinder ?? "");
  const [region, setRegion]       = useState<Region>(profile.region);
  // Île du compte (section 376) : le tableau d'annonces que l'on voit et où l'on publie.
  const [territoire, setTerritoire] = useState<Territoire>(profile.territoire);
  const [voirAutreTerritoire, setVoirAutreTerritoire] = useState(profile.voirAutreTerritoire);
  const { update: majSession } = useSession();
  const [profession, setProfession] = useState<Profession>(profile.profession);
  const [rpps, setRpps]           = useState(profile.rpps ?? "");
  const [numeroOrdre, setNumeroOrdre] = useState(profile.numeroOrdre ?? "");
  const [adresse, setAdresse]     = useState(profile.adresse ?? "");
  const [siret, setSiret]         = useState(profile.siret ?? "");
  const [kind, setKind] = useState<TitulaireKind>(profile.titulaireKind);
  const isStructure = profile.type === "TITULAIRE" && kind === "STRUCTURE";
  // Profession dont le contrat est celui de l'employeur (section 304) : Soignect n'en génère
  // aucun, et un aide-soignant n'a ni RPPS ni ordre. Le serveur n'exige plus rien
  // (requiredContractFields) ; l'écran ne doit plus rien marquer d'obligatoire.
  const salarieSeul = contratFourniParEmployeur(profession);
  // Réglage candidat : ouverture aux postes salariés. Il n'était modifiable qu'à la création
  // d'une NOUVELLE disponibilité — un candidat déjà inscrit ne pouvait donc plus l'activer
  // sans tout republier. Résultat mesuré : 0 candidat opté sur 8, et le feed salarié aveugle
  // dans les deux sens (api/feed) — l'établissement ne voyait personne, personne ne le voyait.
  const isCandidat = profile.type === "REMPLACANT" || profile.type === "ASSISTANT";
  const [ouvertSalariat, setOuvertSalariat] = useState(profile.ouvertSalariat ?? false);

  // Notifications (section 50-51)
  const initPhone = splitE164(profile.user?.phone, profile.user?.phoneCountry);
  const [phoneCountry, setPhoneCountry] = useState(initPhone.country);
  const [phone, setPhone]               = useState(initPhone.local);
  const [emailOptIn, setEmailOptIn]     = useState(profile.user?.emailOptIn ?? true);
  const [notifyConsultation, setNotifyConsultation] = useState(profile.user?.notifyConsultation ?? true);
  // ── CONSENTEMENT WHATSAPP (section 292) ────────────────────────────────────────────────────
  //
  // La colonne `whatsappOptIn` existe depuis la section 50-51 et n'était LUE NI ÉCRITE nulle
  // part : 0 compte à `true` sur 88, parce qu'aucun écran ne permettait de la cocher. Le
  // consentement n'était pas à inventer, il était à brancher.
  //
  // `false` par défaut, et la valeur du schéma l'est déjà. Un canal plus intrusif que l'email
  // ne s'ouvre pas par omission.
  //
  // ICI ET PAS À L'INSCRIPTION. Un consentement arraché avant de savoir à quoi sert le produit
  // ne vaut rien, et l'inscription a déjà payé une question de trop (section 283).
  const [whatsappOptIn, setWhatsappOptIn] = useState(profile.user?.whatsappOptIn ?? false);

  // Identité contractuelle (section 150) — même source de vérité que le garde serveur
  // (contrat/route.ts, signature/route.ts). Calculée sur l'état COURANT du formulaire, pour
  // que l'invitation disparaisse à mesure que l'utilisateur complète, sans attendre la
  // sauvegarde. Le mur du contrat ne doit pas être la première fois qu'on entend parler
  // de ces champs.
  // `profession` transmise (section 287) : c'est elle qui fait écrire « N° ordinal » à un
  // infirmier plutôt que la formule générique. On passe l'ÉTAT du formulaire et non la valeur
  // enregistrée, pour la même raison que les autres champs ci-dessus : quelqu'un qui change de
  // profession ici doit voir le libellé suivre, sans attendre la sauvegarde.
  //
  // Cet objet est construit à la main — il ne passe pas par `CONTRACT_IDENTITY_SELECT`, donc
  // l'oubli d'un champ y serait silencieux.
  const identiteManquante = missingContractLabels({
    name, adresse, rpps, numeroOrdre, siret, titulaireKind: kind, profession,
  });

  const [saving, setSaving]         = useState(false);
  const [saved, setSaved]           = useState(false);
  const [saveError, setSaveError]   = useState("");

  const [verifying, setVerifying]   = useState(false);
  const [verified, setVerified]     = useState(profile.isVerified);
  const [verifyResult, setVerifyResult] = useState<string | null>(null);

  const [deleting, setDeleting]     = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function handleSave() {
    setSaving(true);
    setSaved(false);
    setSaveError("");
    const res = await fetch(`/api/profiles/${profile.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: name.trim() || undefined,
        bioTinder: bioTinder.trim() || undefined,
        region, profession, titulaireKind: kind,
        territoire, voirAutreTerritoire,
        // Identité contractuelle (section 150) — persistée pour injection PDF
        rpps: rpps.trim() || null,
        numeroOrdre: numeroOrdre.trim() || null,
        adresse: adresse.trim() || null,
        siret: siret.trim() || null,
        phone: toE164(phoneCountry, phone) || null,
        phoneCountry,
        emailOptIn,
        notifyConsultation,
        whatsappOptIn,
        ...(isCandidat ? { ouvertSalariat } : {}),
      }),
    });
    if (res.ok) {
      setSaved(true); setTimeout(() => setSaved(false), 2500);
      // L'île voyage dans la session (formulaires) : on la fait relire tout de suite. Avec un
      // argument : sans lui, update() n'est qu'une lecture, et le jeton garde l'ancienne île
      // jusqu'à la revalidation suivante (même geste que ChangementCamp).
      if (territoire !== profile.territoire) await majSession({});
    }
    else { setSaveError("Erreur lors de la sauvegarde"); }
    setSaving(false);
  }

  async function handleVerifyRpps() {
    if (!rpps.trim()) return;
    setVerifying(true);
    setVerifyResult(null);
    const res = await fetch(`/api/rpps/verify?rpps=${rpps.trim()}`);
    const data = await res.json();
    if (data.verified) {
      setVerified(true);
      setVerifyResult(`✓ Vérifié — ${data.nom ?? ""} ${data.profession ? `(${data.profession})` : ""}`.trim());
    } else {
      // Pas de faux badge de confiance (section 185) : tout échec retire le badge, pour ne
      // jamais afficher « VÉRIFIÉ » alors que la vérification réelle n'a pas abouti.
      setVerified(false);
      if (res.status === 400) {
        // Erreur de saisie (format RPPS invalide)
        setVerifyResult(`✗ ${data.error ?? "Numéro RPPS invalide"}`);
      } else if (res.ok) {
        // Réponse ANS définitive : praticien introuvable / inactif
        setVerifyResult(`✗ ${data.error ?? "RPPS introuvable dans l'annuaire ANS"}`);
      } else {
        // Échec d'infrastructure (clé absente / API ANS indisponible) — on n'expose pas le
        // détail interne à l'utilisateur.
        setVerifyResult("✗ Vérification ANS indisponible pour le moment — réessayez plus tard.");
      }
    }
    setVerifying(false);
  }

  async function handleDeleteAccount() {
    setDeleting(true);
    const res = await fetch(`/api/profiles/${profile.id}`, { method: "DELETE" });
    if (res.ok) {
      await signOut({ redirect: false });
      // RECHARGEMENT COMPLET, PAS `router.push` (20/08) — quatrième et DERNIER point d'entrée du
      // motif. Une navigation côté client ne re-rend pas le layout : le segment `page` est
      // refetché, le segment `layout` vient du cache du routeur.
      //
      // C'est ici que le défaut serait le plus visible de tous : le compte vient d'être SUPPRIMÉ,
      // et la barre de tête afficherait encore son nom — un écran qui nomme un compte qui
      // n'existe plus. Les trois autres points d'entrée montraient une identité périmée ; celui-ci
      // montrerait une identité effacée.
      window.location.assign("/register");
    } else {
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      {/* ── Ma photo ── */}
      <section className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
        <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wide mb-4">Ma photo</h2>
        <PhotoUpload
          profileId={profile.id}
          initialPhotoUrl={profile.photoUrl}
          name={profile.name}
          profileType={profile.type}
          structure={kind === "STRUCTURE"}
        />

        {/* Photos secondaires optionnelles (section 3) — jusqu'à 2 */}
        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mt-6 mb-3">
          Photos secondaires <span className="text-gray-400 font-normal normal-case">(optionnelles)</span>
        </p>
        <div className="grid grid-cols-2 gap-4">
          <PhotoUpload
            profileId={profile.id}
            initialPhotoUrl={profile.secondaryPhotoUrl1}
            name={profile.name}
            profileType={profile.type}
            structure={kind === "STRUCTURE"}
            slot="secondary1"
          />
          <PhotoUpload
            profileId={profile.id}
            initialPhotoUrl={profile.secondaryPhotoUrl2}
            name={profile.name}
            profileType={profile.type}
            structure={kind === "STRUCTURE"}
            slot="secondary2"
          />
        </div>
      </section>

      {identiteManquante.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3">
          <p className="text-sm text-amber-900">
            📄 <strong>Pensez à compléter votre profil</strong> pour pouvoir générer des contrats.
          </p>
          <p className="text-xs text-amber-700 mt-1">
            Il manque : {identiteManquante.join(", ")}. Ces informations figurent sur le contrat
            et vous seront demandées avant de le générer ou de le signer.
          </p>
        </div>
      )}

      <div>
        <h1 className="text-2xl font-bold text-gray-900">Mon compte</h1>
        <p className="text-gray-400 text-sm mt-0.5">
          {libelleRoleSalariat({ type: profile.type, titulaireKind: kind, profession })
            ?? (profile.type === "TITULAIRE" ? "Cabinet / Titulaire" : profile.type === "ASSISTANT" ? "Assistant·e" : "Remplaçant·e")}
          {verified && (
            <span className="ml-2 inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-full text-xs font-semibold">
              ✓ Vérifié RPPS
            </span>
          )}
        </p>
      </div>

      {/* ── Type de profil (section 222) ── Placé avant les informations personnelles : il
             détermine ce que les champs suivants VEULENT DIRE (« Nom du cabinet » vs « Votre
             nom »), donc il se lit d'abord. ── */}
      <ChangementCamp
        profileId={profile.id}
        campActuel={profile.type === "TITULAIRE" ? "TITULAIRE" : "CHERCHEUR"}
        etaitAssistant={profile.type === "ASSISTANT"}
        salarieSeul={salarieSeul}
      />

      {/* ── Informations personnelles ── */}
      <section className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm space-y-4">
        <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wide">Informations personnelles</h2>

        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">
            {profile.type === "TITULAIRE" ? (isStructure ? "Nom de l'établissement" : "Nom du cabinet") : "Votre nom"}
          </label>
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            maxLength={100}
            className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-kine-400"
            placeholder={profile.type === "TITULAIRE" ? "Cabinet Dupont" : "Marie Dupont"}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Zone géographique</label>
            <select
              value={region}
              onChange={e => setRegion(e.target.value as Region)}
              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-kine-400"
            >
              {(Object.keys(REGION_LABELS) as Region[]).map(r => (
                <option key={r} value={r}>{REGION_LABELS[r]}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Profession</label>
            <select
              value={profession}
              onChange={e => setProfession(e.target.value as Profession)}
              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-kine-400"
            >
              {(Object.keys(PROFESSION_LABELS) as Profession[]).map(p => (
                <option key={p} value={p}>{PROFESSION_LABELS[p]}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Île du compte (section 376) — distincte de la zone géographique ci-dessus, qui dit
            d'où l'on vient : ici, le tableau d'annonces que l'on voit et où l'on publie. */}
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Votre {motTerritoire} (annonces que vous voyez et publiez)</label>
          <select
            value={territoire}
            onChange={e => setTerritoire(e.target.value as Territoire)}
            className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-kine-400"
          >
            {territoires.map(t => <option key={t} value={t}>{LIBELLE_TERRITOIRE[t]}</option>)}
          </select>
          <label className="mt-2 flex items-center gap-2 text-sm text-gray-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={voirAutreTerritoire}
              onChange={e => setVoirAutreTerritoire(e.target.checked)}
              className="w-4 h-4 rounded accent-kine-600"
            />
            {/* Trois territoires (décision JC 18/12) : « les autres », Antilles et Guyane ensemble. */}
            {territoires.length > 2
              ? "Voir aussi les annonces des autres territoires"
              : `Voir aussi les annonces de la ${LIBELLE_TERRITOIRE[territoires.find(t => t !== territoire) ?? "GUADELOUPE"]}`}
          </label>
          {territoire !== profile.territoire && (
            <p className="text-xs text-gray-400 mt-1">Vos annonces déjà publiées restent en {LIBELLE_TERRITOIRE[profile.territoire]} ; les suivantes seront publiées en {LIBELLE_TERRITOIRE[territoire]}.</p>
          )}
        </div>

        {/* ── Identité contractuelle (section 150) — figure dans le PDF de contrat ── */}
        {salarieSeul ? (
          <p className="text-[11px] text-gray-600 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
            Le contrat de travail est établi par l&apos;employeur, selon sa convention collective :
            Soignect ne le génère pas. Ces informations sont facultatives.
          </p>
        ) : (
          <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            Champs <strong>obligatoires pour générer un contrat</strong> (ils y figurent). Complétez-les dès maintenant.
          </p>
        )}

        {/* Aide-soignant : pas de RPPS ni d'ordre — seul le diplôme (DEAS) atteste la qualification. */}
        {!isStructure && salarieSeul && (
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">{libelleNumeroOrdre(profession)}</label>
            <input
              type="text"
              value={numeroOrdre}
              onChange={e => setNumeroOrdre(e.target.value)}
              maxLength={30}
              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-kine-400"
            />
          </div>
        )}

        {!isStructure && !salarieSeul && (
          <>
            {/* RPPS */}
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">
                N° RPPS <span className="text-red-500">*</span>
                {verified && (
                  <span className="ml-2 px-1.5 py-0.5 bg-emerald-100 text-emerald-600 rounded text-[10px] font-bold">VÉRIFIÉ</span>
                )}
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={rpps}
                  onChange={e => setRpps(e.target.value.replace(/\D/g, ""))}
                  maxLength={11}
                  className="flex-1 px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-kine-400"
                  placeholder="10 chiffres"
                />
                <button
                  onClick={handleVerifyRpps}
                  disabled={verifying || !rpps.trim()}
                  className="px-4 py-2.5 bg-kine-600 text-white rounded-xl text-sm font-semibold hover:bg-kine-700 transition disabled:opacity-40"
                >
                  {verifying ? "…" : "Vérifier"}
                </button>
              </div>
              {verifyResult && (
                <p className={`text-xs mt-1.5 font-medium ${verifyResult.startsWith("✓") ? "text-emerald-600" : "text-red-500"}`}>
                  {verifyResult}
                </p>
              )}
              <p className="text-[10px] text-gray-400 mt-1">
                Vérifiable via l&apos;annuaire ANS ; conservé pour figurer sur vos contrats.
              </p>
            </div>

            {/* N° Ordre — absent pour une profession sans ordre (orthophonistes, 21/11). */}
            {aUnNumeroOrdre(profession) && (
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">
                N° d&apos;inscription à l&apos;Ordre <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={numeroOrdre}
                onChange={e => setNumeroOrdre(e.target.value)}
                maxLength={30}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-kine-400"
                placeholder="Ex : 971 0000 0000"
              />
            </div>
            )}
          </>
        )}

        {/* SIRET (structure employeuse) */}
        {isStructure && (
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">
              N° SIRET {!salarieSeul && <span className="text-red-500">*</span>}
            </label>
            <input
              type="text"
              value={siret}
              onChange={e => setSiret(e.target.value.replace(/\D/g, ""))}
              maxLength={14}
              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-kine-400"
              placeholder="14 chiffres"
            />
          </div>
        )}

        {/* Adresse professionnelle (tous) */}
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">
            Adresse professionnelle {!salarieSeul && <span className="text-red-500">*</span>}
          </label>
          <input
            type="text"
            value={adresse}
            onChange={e => setAdresse(e.target.value)}
            maxLength={200}
            className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-kine-400"
            placeholder="N°, rue, code postal, commune"
          />
        </div>
      </section>

      {/* ── Nature du titulaire (TITULAIRE uniquement) — Cabinet vs Structure ── */}
      {/* Un établissement d'aides-soignants n'a pas de « cabinet libéral » à choisir. Le choix
          reste offert à un compte resté en CABINET, pour qu'il puisse en sortir. */}
      {profile.type === "TITULAIRE" && !(salarieSeul && kind === "STRUCTURE") && (
        <section className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wide mb-3">Type de compte</h2>
          <div className="grid grid-cols-2 gap-3">
            {([
              { value: "CABINET" as TitulaireKind, title: "Cabinet libéral", sub: "Remplacement / Assistanat / Collaboration" },
              { value: "STRUCTURE" as TitulaireKind, title: "Structure privée", sub: "EHPAD, clinique, SSR · Vacation / CDD / CDI" },
            ]).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setKind(opt.value)}
                className={`text-left px-3.5 py-3 rounded-xl border-2 transition ${
                  kind === opt.value
                    ? "border-[#1B3A5C] bg-[#1B3A5C]/5"
                    : "border-gray-200 hover:border-gray-300"
                }`}
              >
                <p className="text-sm font-bold text-gray-800">{opt.title}</p>
                <p className="text-[11px] text-gray-400 mt-0.5 leading-snug">{opt.sub}</p>
              </button>
            ))}
          </div>
          {kind === "STRUCTURE" && souscriptionOuverte && (
            <p className="text-[11px] text-gray-400 mt-2">
              Les structures privées relèvent d&apos;une offre dédiée ({TARIF_STRUCTURE.mensuelEuros}€/mois + {TARIF_STRUCTURE.parContratEuros}€/contrat) — voir la page Offre.
            </p>
          )}
        </section>
      )}

      {/* ── Votre accroche (BioTinder en interne) ── */}
      <section className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm space-y-3">
        <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wide">Votre accroche</h2>
        <p className="text-xs text-gray-400">Votre phrase visible sur les cartes ({bioLimitFor(profile.type)} caractères max)</p>
        <div className="relative">
          <textarea
            value={bioTinder}
            onChange={e => { if (e.target.value.length <= bioLimitFor(profile.type)) setBioTinder(e.target.value); }}
            rows={4}
            className="w-full px-3 py-2.5 border border-kine-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-kine-400 resize-none break-words whitespace-pre-wrap"
            placeholder={
              profile.type === "TITULAIRE"
                ? isStructure
                  ? "Établissement à Pointe-à-Pitre, équipe stable, plannings connus à l'avance, intégration accompagnée…"
                  : "Cabinet dynamique, patientèle sport et gériatrique, plateau technique complet…"
                // Écrit en dur jusqu'au 09/10 : un infirmier lisait « Kiné passionné… » dans
                // l'exemple de SA propre accroche, sur l'écran où il se décrit. Le module des
                // exemples (section 278) tenait déjà la phrase infirmière — elle n'était
                // branchée qu'à l'inscription, pas ici (section 294).
                : pourIle(accrocheProfilExemple(profession as Profession), territoire)
            }
          />
        </div>
        <p className="text-right text-xs text-gray-300">{bioTinder.length}/{bioLimitFor(profile.type)}</p>
      </section>

      {/* ── Timeline remplaçant ── */}
      {(profile.type === "REMPLACANT" || profile.type === "ASSISTANT") && (
        <CompteTimeline matches={matchedMissions} />
      )}

      {/* ── Mes notifications (section 50-51) ── */}
      <section className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm space-y-4">
        <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wide">Mes notifications</h2>

        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Téléphone</label>
          <div className="flex gap-2">
            <select
              value={phoneCountry}
              onChange={e => setPhoneCountry(e.target.value)}
              className="px-2 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-kine-400 shrink-0"
              aria-label="Indicatif pays"
            >
              {PHONE_COUNTRIES.map(c => (
                <option key={c.code} value={c.code}>{c.dial} {c.code}</option>
              ))}
            </select>
            <input
              type="tel"
              inputMode="numeric"
              value={phone}
              onChange={e => setPhone(e.target.value.replace(/[^\d\s]/g, ""))}
              className="flex-1 px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-kine-400"
              placeholder="690 12 34 56"
            />
          </div>
        </div>

        <label className="flex items-start justify-between cursor-pointer gap-3">
          <span className="text-sm text-gray-700">
            {CONSENTEMENT_WHATSAPP.libelle}
            {/* DIRE QUI VERRA LE NUMÉRO, ET NE PAS MENTIR. Un lien `wa.me` ouvre la
                conversation CHEZ L'EXPÉDITEUR, numéro en clair : promettre que le numéro reste
                caché serait faux dès qu'un cabinet aurait le bouton. Aujourd'hui il est réservé
                à l'administration — la phrase dit exactement ça, et devra changer le jour où
                cette décision changera. */}
            <span className="block text-[11px] leading-snug text-gray-400 mt-0.5">
              {CONSENTEMENT_WHATSAPP.detail}
            </span>
          </span>
          <input type="checkbox" className="sr-only" checked={whatsappOptIn} onChange={() => setWhatsappOptIn(v => !v)} />
          <span
            role="switch"
            aria-checked={whatsappOptIn}
            onClick={() => setWhatsappOptIn(v => !v)}
            className={`relative w-11 h-6 rounded-full transition-colors duration-200 shrink-0 mt-0.5 ${whatsappOptIn ? "bg-[#1B3A5C]" : "bg-[#E0E0E0]"}`}
          >
            <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${whatsappOptIn ? "translate-x-6" : "translate-x-1"}`} />
          </span>
        </label>

        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-sm text-gray-700">Notifications par email</span>
          <button
            type="button"
            role="switch"
            aria-checked={emailOptIn}
            onClick={() => setEmailOptIn(v => !v)}
            className={`relative w-11 h-6 rounded-full transition-colors duration-200 shrink-0 ${emailOptIn ? "bg-[#1B3A5C]" : "bg-[#E0E0E0]"}`}
          >
            <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${emailOptIn ? "translate-x-6" : "translate-x-1"}`} />
          </button>
        </label>

        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-sm text-gray-700">
            {/* Le réglage garde son nom en base (`notifyConsultation`), mais ce qu'il gouverne a
                changé le 02/09 (section 223) : le signal ne part plus sur une vue, il part sur un
                « Intéressé ». Le libellé promettait donc plus d'emails qu'il n'en arrive, et
                surtout il en annonçait d'une autre nature. */}
            M&apos;avertir quand quelqu&apos;un s&apos;intéresse à ma publication
            <span className="block text-xs text-gray-400">Uniquement sur un geste d&apos;intérêt, pas sur une simple vue</span>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={notifyConsultation}
            onClick={() => setNotifyConsultation(v => !v)}
            className={`relative w-11 h-6 rounded-full transition-colors duration-200 shrink-0 ${notifyConsultation ? "bg-[#1B3A5C]" : "bg-[#E0E0E0]"}`}
          >
            <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${notifyConsultation ? "translate-x-6" : "translate-x-1"}`} />
          </button>
        </label>
      </section>

      {/* ── Ouverture au salariat (candidat) ──
           Réglage de RECHERCHE, pas de notification : il décide de ce que le candidat voit et
           de qui le voit. Modifiable ici à tout moment, sans republier de disponibilité. */}
      {/* Un aide-soignant est salarié PAR NATURE (section 304) : le fil ignore ce réglage pour lui,
          et « sans cette option, vous ne voyez que les cabinets libéraux » serait faux. */}
      {isCandidat && !salarieSeul && (
        <section className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wide mb-3">Type de postes recherchés</h2>
          <label className="flex items-center justify-between cursor-pointer gap-3">
            <span className="text-sm text-gray-700">
              💼 Je suis aussi ouvert·e aux postes salariés
              <span className="block text-xs text-gray-400">
                CDD, CDI, stage, vacation. Vous voyez déjà toutes les offres, établissements
                compris ; cette mention dit aux établissements (EHPAD, clinique, SSR…) qu&apos;un
                poste salarié vous intéresse.
              </span>
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={ouvertSalariat}
              onClick={() => setOuvertSalariat(v => !v)}
              className={`relative w-11 h-6 rounded-full transition-colors duration-200 shrink-0 ${ouvertSalariat ? "bg-[#1B3A5C]" : "bg-[#E0E0E0]"}`}
            >
              <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${ouvertSalariat ? "translate-x-6" : "translate-x-1"}`} />
            </button>
          </label>
        </section>
      )}

      {/* ── Abonnement ── */}
      <section className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
        <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wide mb-3">Abonnement</h2>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-gray-800">{PLAN_LABELS[profile.subscriptionPlan]}</p>
            {profile.isFounding && (
              <p className="text-xs text-yellow-600 font-medium">⭐ Cabinet fondateur</p>
            )}
            {profile.type === "REMPLACANT" && salarieSeul ? (
              <p className="text-xs text-emerald-600 font-medium">Accès gratuit à vie pour les candidat·es</p>
            ) : PRATICIENS_GRATUITS && profile.titulaireKind !== "STRUCTURE" && (
              <p className="text-xs text-emerald-600 font-medium">Soignect est gratuit pour les praticiens</p>
            )}
          </div>
          {/* Souscription fermée (vente fermée ou mode gratuit, 23/10) : pas de « Passer Premium ». */}
          {/* Établissements seulement : un praticien n'a rien à souscrire (27/10, lib/gratuite). */}
          {profile.type === "TITULAIRE" && profile.titulaireKind === "STRUCTURE" && profile.subscriptionPlan === "FREE" && souscriptionOuverte && (
            <Link
              href="/premium"
              className="px-4 py-2 bg-kine-600 text-white text-xs font-bold rounded-xl hover:bg-kine-700 transition"
            >
              Passer Premium →
            </Link>
          )}
        </div>
      </section>

      {/* ── Bouton sauvegarder ── */}
      {saveError && (
        <p className="text-red-500 text-sm bg-red-50 px-4 py-2.5 rounded-xl border border-red-100">{saveError}</p>
      )}
      <button
        onClick={handleSave}
        disabled={saving}
        className="w-full py-3.5 bg-kine-600 text-white rounded-2xl font-bold hover:bg-kine-700 active:scale-[0.98] transition disabled:opacity-40"
      >
        {saving ? "Sauvegarde…" : saved ? "✓ Sauvegardé !" : "Sauvegarder"}
      </button>

      {/* ── Signaler un problème (Sprint 0.3) — simple mailto, aucune donnée perso dans l'URL ── */}
      <section className="border border-gray-100 rounded-2xl p-5 bg-white">
        <h2 className="text-sm font-bold text-gray-700 mb-1">Un souci sur l&apos;application ?</h2>
        <p className="text-xs text-gray-400 mb-3">
          Décrivez ce qui ne fonctionne pas — cela nous aide à corriger vite pendant la bêta.
        </p>
        <a
          href={`mailto:${process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "jcdubien@gmail.com"}?subject=${encodeURIComponent(
            "Soignect — Signalement d'un problème",
          )}&body=${encodeURIComponent(
            "Décrivez le problème (quelle page, quelle action, ce qui s'est passé) :\n\n\n",
          )}`}
          className="inline-flex items-center gap-2 px-4 py-2.5 border border-gray-200 text-gray-700 rounded-xl text-sm font-semibold hover:bg-gray-50 transition"
        >
          🐛 Signaler un problème
        </a>
      </section>

      {/* ── Supprimer le compte ── */}
      <section className="border border-red-100 rounded-2xl p-5 bg-red-50/50">
        <h2 className="text-sm font-bold text-red-700 mb-2">Zone de danger</h2>
        {!confirmDelete ? (
          <button
            onClick={() => setConfirmDelete(true)}
            className="px-4 py-2.5 border border-red-300 text-red-600 rounded-xl text-sm font-semibold hover:bg-red-100 transition"
          >
            Supprimer mon compte
          </button>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-red-700 font-medium">Cette action est irréversible. Toutes vos données seront supprimées.</p>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmDelete(false)}
                className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-500 hover:bg-gray-50 transition"
              >
                Annuler
              </button>
              <button
                onClick={handleDeleteAccount}
                disabled={deleting}
                className="flex-1 py-2.5 bg-red-600 text-white rounded-xl text-sm font-bold hover:bg-red-700 transition disabled:opacity-40"
              >
                {deleting ? "Suppression…" : "Confirmer la suppression"}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
