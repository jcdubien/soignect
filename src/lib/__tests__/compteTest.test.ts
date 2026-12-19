import { test } from "node:test";
import assert from "node:assert/strict";
import { estCompteTest } from "../compteTest";

const base = new Set(["marie@exemple.fr", "test@gmail.com"]);

test("compte d'essai : partie locale test/essai, nom « de test », sous-adresse d'un compte existant", () => {
  assert.equal(estCompteTest({ email: "test@gmail.com", nom: "Cabinet de test" }, base), true);
  assert.equal(estCompteTest({ email: "test2@gmail.com" }, base), true);
  assert.equal(estCompteTest({ email: "essai@exemple.fr" }, base), true);
  assert.equal(estCompteTest({ email: "x@exemple.fr", nom: "Cabinet de test" }, base), true);
  assert.equal(estCompteTest({ email: "marie+essai@exemple.fr" }, base), true);
});

test("vrais comptes gardés : mot « test » inclus dans un autre, alias sans compte de base", () => {
  assert.equal(estCompteTest({ email: "testard.kine@gmail.com", nom: "Cabinet Testard" }, base), false);
  assert.equal(estCompteTest({ email: "paul+kine@exemple.fr", nom: "Kine viva" }, base), false);
  assert.equal(estCompteTest({ email: "physiomouv971@gmail.com", nom: "Physiomouv 971" }, base), false);
});
