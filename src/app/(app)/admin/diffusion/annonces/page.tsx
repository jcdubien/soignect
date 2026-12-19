import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { exigerAdmin } from "@/lib/exigerAdmin";
import { offreOuverteLe } from "@/lib/feedFilters";
import { cheminPartageAnnonce } from "@/lib/partageAnnonce";
import { libelleTypePoste, libelleAuteur } from "@/lib/libellesPoste";
import { PROFESSION_LABELS } from "@/lib/professions";
import { LIBELLE_TERRITOIRE, TERRITOIRES } from "@/lib/communes";
import { appBaseUrl } from "@/lib/appUrl";
import AnnoncesDuMoisClient, { type Groupe } from "./AnnoncesDuMoisClient";

export const dynamic = "force-dynamic";

// Annonces du mois (18/12) — les liens publics de toutes les annonces publiées dans le mois,
// rangés par profession puis par département, prêts à copier dans un groupe Facebook, une
// liste WhatsApp, un courriel de CPTS.
//
// PUBLIÉE = créée dans le mois (heure des Antilles, UTC−4 sans heure d'été), ET ENCORE EN LIGNE :
// même prédicat que la page publique /annonce/[id] et le sitemap (offreOuverteLe). Une annonce
// pourvue, échue ou retirée depuis rend une 404 : la lister ferait diffuser des liens morts. Leur
// nombre est donné à part, pour que le total du mois reste lisible.

const DECALAGE_ANTILLES_H = 4;

function bornesDuMois(mois: string): { debut: Date; fin: Date; an: number; m: number } {
  const ok = /^(\d{4})-(\d{2})$/.exec(mois);
  const maintenant = new Date(Date.now() - DECALAGE_ANTILLES_H * 3600_000);
  const an = ok ? Number(ok[1]) : maintenant.getUTCFullYear();
  const m = ok ? Math.min(Math.max(Number(ok[2]), 1), 12) : maintenant.getUTCMonth() + 1;
  return {
    an, m,
    debut: new Date(Date.UTC(an, m - 1, 1, DECALAGE_ANTILLES_H)),
    fin: new Date(Date.UTC(an, m, 1, DECALAGE_ANTILLES_H)),
  };
}

const cleMois = (an: number, m: number) => `${an}-${String(m).padStart(2, "0")}`;
const nomMois = (an: number, m: number) =>
  new Date(Date.UTC(an, m - 1, 15)).toLocaleDateString("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });

export default async function AdminAnnoncesDuMoisPage({ searchParams }: { searchParams: Promise<{ mois?: string }> }) {
  await exigerAdmin();
  const { mois } = await searchParams;
  const { debut, fin, an, m } = bornesDuMois(mois ?? "");
  const dansLeMois = { createdAt: { gte: debut, lt: fin } };

  const [annonces, creeesDansLeMois] = await Promise.all([
    prisma.mission.findMany({
      where: { AND: [offreOuverteLe(new Date()), dansLeMois] },
      orderBy: { createdAt: "desc" },
      select: {
        id: true, title: true, location: true, territoire: true, missionType: true, natureSalariat: true,
        createdAt: true, updatedAt: true,
        profile: { select: { name: true, profession: true, type: true, titulaireKind: true } },
      },
    }),
    prisma.mission.count({ where: { ...dansLeMois, isSelfPresence: false } }),
  ]);

  const base = appBaseUrl();
  const groupes: Groupe[] = [];
  const professions = Array.from(new Set(annonces.map((a) => a.profile.profession)))
    .sort((a, b) => PROFESSION_LABELS[a].localeCompare(PROFESSION_LABELS[b], "fr"));
  for (const p of professions) {
    for (const t of TERRITOIRES) {
      const lignes = annonces.filter((a) => a.profile.profession === p && a.territoire === t);
      if (lignes.length === 0) continue;
      groupes.push({
        profession: PROFESSION_LABELS[p],
        departement: LIBELLE_TERRITOIRE[t],
        annonces: lignes.map((a) => ({
          id: a.id,
          titre: a.title,
          commune: a.location,
          type: libelleTypePoste(a.missionType, a.profile, a.natureSalariat),
          auteur: libelleAuteur(a.profile),
          publieeLe: a.createdAt.toISOString(),
          url: `${base}${cheminPartageAnnonce(a)}`,
        })),
      });
    }
  }

  const prec = m === 1 ? cleMois(an - 1, 12) : cleMois(an, m - 1);
  const suiv = m === 12 ? cleMois(an + 1, 1) : cleMois(an, m + 1);
  const moisCourant = bornesDuMois("");
  const estMoisCourant = an === moisCourant.an && m === moisCourant.m;

  return (
    <div className="max-w-4xl">
      <div className="flex flex-wrap items-center gap-2">
        <Link href="/admin/diffusion" className="text-xs text-gray-400 hover:text-gray-600">← Diffusion</Link>
      </div>
      <h1 className="mt-1 text-xl font-bold text-gray-900">Annonces du mois — {nomMois(an, m)}</h1>
      <p className="mt-1 text-sm text-gray-500">
        Liens publics des annonces publiées ce mois-ci et toujours en ligne, par profession puis par département.
        Chaque lien ouvre l&apos;annonce sans connexion, avec sa vignette de partage.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <Link href={`/admin/diffusion/annonces?mois=${prec}`} className="rounded-lg border border-gray-200 bg-white px-3 py-1 text-xs font-semibold text-gray-600 hover:bg-gray-50">← Mois précédent</Link>
        {!estMoisCourant && (
          <Link href={`/admin/diffusion/annonces?mois=${suiv}`} className="rounded-lg border border-gray-200 bg-white px-3 py-1 text-xs font-semibold text-gray-600 hover:bg-gray-50">Mois suivant →</Link>
        )}
        <span className="ml-2 text-gray-700 font-semibold">{annonces.length} annonce{annonces.length > 1 ? "s" : ""} en ligne</span>
        {creeesDansLeMois > annonces.length && (
          <span className="text-gray-400">· {creeesDansLeMois - annonces.length} autre{creeesDansLeMois - annonces.length > 1 ? "s" : ""} publiée{creeesDansLeMois - annonces.length > 1 ? "s" : ""} ce mois, déjà pourvue{creeesDansLeMois - annonces.length > 1 ? "s" : ""}, échue{creeesDansLeMois - annonces.length > 1 ? "s" : ""} ou retirée{creeesDansLeMois - annonces.length > 1 ? "s" : ""} (non listée{creeesDansLeMois - annonces.length > 1 ? "s" : ""})</span>
        )}
      </div>
      <AnnoncesDuMoisClient groupes={groupes} />
    </div>
  );
}
