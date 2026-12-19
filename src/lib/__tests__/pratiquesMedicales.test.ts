// Pratiques par spécialité médicale (19/12). Lancer : npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { pratiquesPour, filtrerPratiques, couverturePratiques } from "../pratiquesMedicales";
import { lectureQualitative } from "../compatibilite";

test("chaque spécialité a sa liste, l'ophtalmo n'est pas le généraliste", () => {
  assert.ok(pratiquesPour("MEDECIN_OPHTALMOLOGIE").includes("OCT"));
  assert.ok(!pratiquesPour("MEDECIN_GENERALISTE").includes("OCT"));
  assert.ok(pratiquesPour("MEDECIN_GENERALISTE").includes("Visites à domicile"));
  assert.deepEqual(pratiquesPour("KINESITHERAPEUTE"), []);
});

test("le serveur ne garde que les libellés de la spécialité, dans l'ordre de la liste", () => {
  assert.deepEqual(filtrerPratiques("MEDECIN_OPHTALMOLOGIE", ["Visites à domicile", "OCT", "Consultation / réfraction", "OCT"]),
    ["Consultation / réfraction", "OCT"]);
  // Sans liste : rien n'est effacé en silence.
  assert.deepEqual(filtrerPratiques("KINESITHERAPEUTE", ["Sportif"]), ["Sportif"]);
});

test("couverture : part des pratiques du poste que le candidat couvre", () => {
  assert.equal(couverturePratiques(["OCT", "Laser (YAG, argon)"], ["OCT", "Laser (YAG, argon)", "Champ visuel"]), 1);
  assert.equal(couverturePratiques(["OCT", "Laser (YAG, argon)"], ["OCT"]), 0.5);
  // Rien coché d'un côté : la question ne se pose pas.
  assert.equal(couverturePratiques([], ["OCT"]), null);
  assert.equal(couverturePratiques(["OCT"], []), null);
  // Rôles inconnus : recouvrement sur l'union.
  assert.equal(couverturePratiques(["OCT", "Champ visuel"], ["OCT", "Laser (YAG, argon)"], false), 1 / 3);
});

test("lecture qualitative : les pratiques ne sont dites que si elles ont été comparées", () => {
  const base = { dates: 30, geo: 25, bio: 20, socleMax: 100, profile: "REMPLACEMENT" };
  assert.ok(!lectureQualitative(base).some((m) => m.cle === "pratiques"));
  assert.equal(lectureQualitative({ ...base, pratiques: 100 }).find((m) => m.cle === "pratiques")?.texte, "Pratiques du poste couvertes");
  assert.equal(lectureQualitative({ ...base, pratiques: 20 }).find((m) => m.cle === "pratiques")?.ton, "faible");
});
