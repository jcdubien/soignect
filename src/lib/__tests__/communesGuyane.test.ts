// Guyane (18/12) : référentiel, territoire, pages fermées tant que l'interrupteur est éteint.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  COMMUNES_GUYANE, ZONES_GUYANE, COMMUNE_INSEE, zoneOfCommune, inseeOfCommune, territoireDe,
  territoireDeCommune, territoireDeZone, territoiresOuverts, territoiresVus, libelleZones, TERRITOIRES,
} from "../communes";
import { PAGES_PUBLIEES, PAGES_GUYANE, pagePublieeDuSlug, pagesPubliees, lienInscription, TERRITOIRES as T_PAGES } from "../pagesDiffusion";
import { pourIle } from "../exemplesPublication";

test("22 communes, 4 zones (6 + 4 + 8 + 4), codes 973 uniques", () => {
  assert.equal(COMMUNES_GUYANE.length, 22);
  const parZone = ZONES_GUYANE.map((z) => COMMUNES_GUYANE.filter((c) => zoneOfCommune(c) === z).length);
  assert.deepEqual(parZone, [6, 4, 8, 4]);
  const codes = COMMUNES_GUYANE.map(inseeOfCommune);
  assert.ok(codes.every((c) => c && /^973\d\d$/.test(c)));
  assert.equal(new Set(codes).size, 22);
  // Aucun libellé guyanais n'écrase une commune des Antilles.
  assert.equal(Object.keys(COMMUNE_INSEE).filter((c) => COMMUNES_GUYANE.includes(c)).length, 22);
  assert.equal(inseeOfCommune("Cayenne"), "97302");
  assert.equal(inseeOfCommune("Saint-Laurent-du-Maroni"), "97311");
});

test("territoire : la Guyane n'est plus rangée en Guadeloupe", () => {
  assert.equal(territoireDe("GUYANE"), "GUYANE");
  assert.equal(territoireDe("MARTINIQUE"), "MARTINIQUE");
  assert.equal(territoireDe("REUNION"), "GUADELOUPE");
  assert.equal(territoireDe(null), "GUADELOUPE");
  assert.equal(territoireDeCommune("Kourou"), "GUYANE");
  assert.equal(territoireDeZone("GUYANE_OUEST"), "GUYANE");
  assert.equal(libelleZones(ZONES_GUYANE, "GUYANE"), "Toute la Guyane");
});

test("fermée par défaut : ni sélecteurs ni pages publiques", () => {
  assert.deepEqual(territoiresOuverts(false), ["GUADELOUPE", "MARTINIQUE"]);
  assert.deepEqual(territoiresOuverts(true), TERRITOIRES);
  assert.ok(!PAGES_PUBLIEES.some((p) => p.territoire.ile === "GUYANE"));
  assert.ok(PAGES_GUYANE.length > 0 && PAGES_GUYANE.every((p) => p.territoire === T_PAGES.GUYANE));
  assert.equal(pagePublieeDuSlug("remplacement-kine-guyane"), null);
  assert.equal(pagePublieeDuSlug("remplacement-kine-guyane", true)?.territoire, T_PAGES.GUYANE);
  assert.equal(pagesPubliees(true).length, PAGES_PUBLIEES.length + PAGES_GUYANE.length);
  // Les autres territoires d'un compte de Guyane qui coche « voir aussi » : Antilles comprises.
  assert.deepEqual(territoiresVus({ territoire: "GUYANE", voirAutreTerritoire: true }), ["GUYANE", "GUADELOUPE", "MARTINIQUE"]);
});

test("inscription depuis une page de Guyane : territoire porté, exemples transposés", () => {
  const p = PAGES_GUYANE[0];
  assert.match(lienInscription(p.porte, p.profession, p.territoire), /territoire=GUYANE/);
  assert.equal(pourIle("Cabinet à Pointe-à-Pitre, en Guadeloupe", "GUYANE"), "Cabinet à Cayenne, en Guyane");
});
