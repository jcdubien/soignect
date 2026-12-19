/* eslint-disable react/no-unescaped-entities */
import React from "react";
import { Document, Page, Text, View, Image, StyleSheet } from "@react-pdf/renderer";
import { blanc } from "./blanc";
import { type ContractDataRemplacementMedecin } from "./types";
import { MentionSignature } from "./signature-mention";
import { DraftBanner, DraftWatermark } from "./watermark";
import { PartyIdentityRows } from "./party-identity";
import { fmtDateUTC } from "@/lib/contrats/date";

// ── REMPLACEMENT EN EXERCICE LIBÉRAL ENTRE MÉDECINS — MODÈLES DU CNOM (MAJ 10/09/2020) ─────────
//
// Ouverture des médecins (19/12). Le Conseil national de l'Ordre publie DEUX modèles, adoptés le
// 9 février 1996 et mis à jour le 2 octobre 2008 puis le 10 septembre 2020 :
//   • remplacement par un(e) docteur(e) en médecine inscrit(e) au Tableau ;
//   • remplacement par un(e) étudiant(e) en médecine titulaire d'une licence de remplacement.
// Ils sont transcrits ici article par article, dans leur ordre ; seuls les blancs sont remplis et
// les options choisies. Les deux textes ne diffèrent que par l'identité du remplaçant, la carte
// (CPS / CPF), le renouvellement (art. L.4131-2 pour l'étudiant), la clause facultative d'autre
// activité (docteur seulement) et la communication au conseil départemental (art. 12).
//
// Ce que la plateforme REMPLIT : les parties (RPPS, n° d'inscription au Tableau, adresse), la
// qualité du remplacé, la période, les jours d'un remplacement régulier, le taux, l'option de
// l'art. 8 et sa zone (en rayon), l'arbitrage, le n° URSSAF du remplaçant, la licence.
//
// Ce qui N'EST PAS repris : la clause facultative d'« autre activité médicale » du remplaçant
// docteur (art. 1er, note 3 du modèle : « elle devra faire l'objet d'une annexe ») — une annexe
// négociée ne se génère pas. Sa phrase n'est pas imprimée ; l'annexe reste possible à la main.

const S = StyleSheet.create({
  page: { fontFamily: "Helvetica", fontSize: 10, paddingTop: 50, paddingBottom: 60, paddingHorizontal: 55, lineHeight: 1.5, color: "#1a1a1a" },
  header: { textAlign: "center", marginBottom: 18 },
  title: { fontSize: 14, fontFamily: "Helvetica-Bold", textTransform: "uppercase", letterSpacing: 1.2, marginBottom: 4 },
  subtitle: { fontSize: 9, color: "#555", marginBottom: 2 },
  version: { fontSize: 8, color: "#888" },
  sectionTitle: { fontFamily: "Helvetica-Bold", fontSize: 10, textTransform: "uppercase", marginTop: 14, marginBottom: 3, borderBottomWidth: 0.5, borderBottomColor: "#333", paddingBottom: 2 },
  article: { marginBottom: 8 },
  articleTitle: { fontFamily: "Helvetica-Bold", fontSize: 10, marginBottom: 3 },
  body: { fontSize: 9.5, lineHeight: 1.6 },
  para: { fontSize: 9.5, lineHeight: 1.6, marginTop: 3 },
  citation: { fontSize: 9.5, lineHeight: 1.6, marginTop: 3, fontFamily: "Helvetica-Oblique" },
  infoBox: { backgroundColor: "#f5f5f5", borderWidth: 0.5, borderColor: "#ccc", borderRadius: 3, padding: 8, marginBottom: 8, fontSize: 9 },
  infoRow: { flexDirection: "row", marginBottom: 2 },
  infoLabel: { fontFamily: "Helvetica-Bold", width: 140 },
  infoVal: { flex: 1 },
  sigBlock: { flexDirection: "row", justifyContent: "space-between", marginTop: 30 },
  sigCol: { width: "45%", borderTopWidth: 0.5, borderTopColor: "#555", paddingTop: 6 },
  sigLabel: { fontSize: 8.5, color: "#555" },
  sigImg: { height: 45, marginTop: 4, objectFit: "contain" },
  eidas: { marginTop: 18, fontSize: 7.5, color: "#777", fontFamily: "Helvetica-Oblique", lineHeight: 1.4 },
  notes: { marginTop: 16, fontSize: 8, color: "#444", lineHeight: 1.5 },
  footer: { position: "absolute", bottom: 25, left: 55, right: 55, textAlign: "center", fontSize: 7.5, color: "#888", borderTopWidth: 0.5, borderTopColor: "#ccc", paddingTop: 5 },
  pageNum: { position: "absolute", bottom: 12, right: 55, fontSize: 7.5, color: "#aaa" },
});

function fmtDate(iso: string | null): string {
  if (!iso) return blanc("[date à compléter]");
  return new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}

/** Durée de l'art. 2 : « une période de … mois (ou jours) ». En jours sous deux mois, en mois
 *  au-delà (arrondi au mois inférieur, le détail étant donné par les dates qui suivent). */
export function dureeRemplacement(debut: string | null, fin: string | null): string | null {
  if (!debut || !fin) return null;
  const jours = Math.round((new Date(fin).getTime() - new Date(debut).getTime()) / 86400000) + 1;
  if (!Number.isFinite(jours) || jours <= 0) return null;
  if (jours < 60) return `${jours} jour${jours > 1 ? "s" : ""}`;
  return `${Math.floor(jours / 30)} mois`;
}

const LEGAL_MENTION =
  "Document pré-rempli d'après le modèle de contrat de remplacement du CNOM — à communiquer au conseil départemental de l'Ordre avant le début du remplacement.";

export function buildRemplacementMedecinPdf(data: ContractDataRemplacementMedecin) {
  const { remplace, remplacant, variante, qualite, startDate, endDate, joursReguliers, retrocessionPct,
    nonInstallation, rayonKm, arbitrage, urssafRemplacant, licenceNumero, licenceDelivreePar, licenceValidite,
    generatedAt, signatureTitulaireImg, signatureRemplacantImg, draft } = data;

  const etudiant = variante === "ETUDIANT";
  const pct = retrocessionPct === null ? blanc("[…]") : Math.min(100, Math.max(0, retrocessionPct));
  const lieuCabinet = remplace.adresse?.trim() || remplace.location || blanc("[adresse du cabinet]");
  const duree = dureeRemplacement(startDate, endDate) ?? blanc("[durée]");
  const nomX = remplace.name || blanc("[Nom du médecin remplacé]");
  const nomY = remplacant.name || blanc(etudiant ? "[Nom de l'étudiant(e) remplaçant(e)]" : "[Nom du médecin remplaçant]");
  // Numérotation : l'arbitrage (art. 10) est facultatif ; sans lui, les articles suivants remontent.
  const n11 = arbitrage === "AUCUN" ? 10 : 11;
  const n12 = n11 + 1;

  return (
    <Document title="Contrat de remplacement — médecins" author="Soignect">
      <Page size="A4" style={S.page}>

        <View style={S.header}>
          <Text style={S.title}>Contrat de remplacement en exercice libéral</Text>
          <Text style={S.subtitle}>Articles R.4127-65 et R.4127-91 du code de la santé publique (code de déontologie médicale)</Text>
          <Text style={S.subtitle}>
            {etudiant
              ? "Remplacement par un(e) étudiant(e) en médecine titulaire d'une licence de remplacement"
              : "Remplacement par un(e) docteur(e) en médecine inscrit(e) au Tableau"}
          </Text>
          <Text style={S.version}>Modèle du CNOM adopté le 9 février 1996, mis à jour le 2 octobre 2008 et le 10 septembre 2020 · Généré le {fmtDate(generatedAt)}</Text>
          <DraftBanner draft={draft} />
        </View>

        <View style={S.sectionTitle}><Text>Entre</Text></View>

        <View style={S.infoBox}>
          <View style={S.infoRow}><Text style={S.infoLabel}>Docteur(e) :</Text><Text style={S.infoVal}>{nomX}</Text></View>
          <View style={S.infoRow}><Text style={S.infoLabel}>Qualité :</Text><Text style={S.infoVal}>{qualite}</Text></View>
          <PartyIdentityRows party={remplace} />
          <View style={S.infoRow}><Text style={S.infoLabel}>Exerçant à :</Text><Text style={S.infoVal}>{remplace.location || blanc("[commune]")}</Text></View>
          <Text style={[S.body, { marginTop: 3 }]}>ci-après « le médecin remplacé », d'une part,</Text>
        </View>

        <Text style={S.body}>Et</Text>

        <View style={[S.infoBox, { marginTop: 6 }]}>
          <View style={S.infoRow}><Text style={S.infoLabel}>{etudiant ? "Madame / Monsieur :" : "Docteur(e) :"}</Text><Text style={S.infoVal}>{nomY}</Text></View>
          {etudiant ? (
            <>
              <View style={S.infoRow}><Text style={S.infoLabel}>N° RPPS :</Text><Text style={S.infoVal}>{remplacant.rpps || blanc("[N° RPPS à compléter]")}</Text></View>
              <View style={S.infoRow}><Text style={S.infoLabel}>Adresse :</Text><Text style={S.infoVal}>{remplacant.adresse || blanc("[adresse à compléter]")}</Text></View>
              <View style={S.infoRow}><Text style={S.infoLabel}>Licence de remplacement :</Text><Text style={S.infoVal}>n° {licenceNumero.trim() || blanc("[numéro]")}</Text></View>
              <View style={S.infoRow}><Text style={S.infoLabel}>Délivrée par :</Text><Text style={S.infoVal}>{licenceDelivreePar.trim() || blanc("[conseil départemental de l'Ordre]")}</Text></View>
              <View style={S.infoRow}><Text style={S.infoLabel}>Valable jusqu'au :</Text><Text style={S.infoVal}>{licenceValidite.trim() || blanc("[date de fin de validité]")}</Text></View>
            </>
          ) : (
            <>
              <View style={S.infoRow}><Text style={S.infoLabel}>Qualité :</Text><Text style={S.infoVal}>{remplacant.profession || blanc("[qualité]")}</Text></View>
              <PartyIdentityRows party={remplacant} />
            </>
          )}
          <View style={S.infoRow}><Text style={S.infoLabel}>Immatriculé(e) à l'URSSAF :</Text><Text style={S.infoVal}>sous le n° {urssafRemplacant.trim() || blanc("[n° URSSAF]")}</Text></View>
          <Text style={[S.body, { marginTop: 3 }]}>ci-après « {etudiant ? "la/le remplaçant(e)" : "le médecin remplaçant"} », d'autre part.</Text>
        </View>

        <View style={S.sectionTitle}><Text>Préambule</Text></View>
        <Text style={S.body}>
          Dans le souci de respecter l'obligation déontologique qui est la sienne d'assurer la permanence des soins et conformément aux dispositions de l'article R.4127-65 du code de la santé publique (code de déontologie médicale), {nomX} a contacté {nomY}, {etudiant ? "régulièrement autorisé(e), en vertu de l'article L.4131-2 du code de la santé publique," : "médecin remplaçant(e),"} pour prendre en charge, lors de la cessation temporaire de son activité professionnelle habituelle, les patients qui feraient appel à elle/lui.
        </Text>
        <Text style={S.para}>
          Pour permettre le bon déroulement de ce remplacement, {nomX} met à la disposition de {nomY} son cabinet de consultation, sis {lieuCabinet}, et son secrétariat.
        </Text>
        <Text style={S.para}>
          {nomY} assume de ce fait toutes les obligations inscrites dans le code de déontologie. Elle/Il ne peut aliéner son indépendance professionnelle sous quelque forme que ce soit.
        </Text>

        <Text style={[S.body, { marginTop: 8, fontFamily: "Helvetica-Bold" }]}>Il a été convenu ce qui suit :</Text>

        <View style={[S.article, { marginTop: 6 }]}>
          <Text style={S.articleTitle}>Article 1er</Text>
          <Text style={S.body}>
            Dans le souci de la permanence des soins, {nomX} charge {nomY}, qui accepte, de la/le remplacer temporairement auprès des patients qui feraient appel à elle/lui.
          </Text>
          <Text style={S.para}>
            Les patients doivent être avertis, dès que possible, de la présence d'un(e) remplaçant(e), notamment lors de toute demande de visite à domicile ou de rendez-vous au cabinet médical.
          </Text>
          <Text style={S.para}>
            {nomY} doit consacrer à cette activité tout le temps nécessaire selon des modalités qu'elle/il fixe librement (1).
          </Text>
          <Text style={S.para}>
            Elle/Il s'engage à donner, à tout malade faisant appel à elle/lui, des soins consciencieux et attentifs dans le respect des dispositions du code de déontologie.
          </Text>
          <Text style={S.para}>
            Hors le cas d'urgence, {etudiant ? "elle/il" : "la/le remplaçant(e)"} peut, dans les conditions de l'article R.4127-47 du code de la santé publique (code de déontologie médicale), refuser ses soins pour des raisons professionnelles ou personnelles.
          </Text>
        </View>

        <View style={S.article}>
          <Text style={S.articleTitle}>Article 2</Text>
          <Text style={S.body}>
            Le présent contrat de remplacement est prévu pour une période de {duree} s'étendant du {fmtDateUTC(startDate)} au {fmtDateUTC(endDate)} compris.
          </Text>
          {joursReguliers.trim() !== "" && (
            <Text style={S.para}>Remplacement régulier de courte durée : {joursReguliers.trim()}.</Text>
          )}
          {etudiant && (
            <Text style={S.para}>
              Son éventuel renouvellement est subordonné au respect des dispositions de l'article L.4131-2 du code de la santé publique.
            </Text>
          )}
        </View>

        <View style={S.article}>
          <Text style={S.articleTitle}>Article 3</Text>
          <Text style={S.body}>
            Pendant la durée du présent contrat de remplacement et pour les besoins de son exécution, {nomY} a l'usage des locaux professionnels, installations et appareils que {nomX} met à sa disposition. Elle/Il en fait un usage raisonnable.
          </Text>
          <Text style={S.para}>
            Compte tenu du caractère par nature provisoire de l'activité de la remplaçante/du remplaçant, celle-ci/celui-ci s'interdit toute modification des lieux ou de leur destination.
          </Text>
        </View>

        <View style={S.article}>
          <Text style={S.articleTitle}>Article 4</Text>
          <Text style={S.body}>
            {nomY} exerce son art en toute indépendance. Elle/Il est seul(e) responsable vis-à-vis des patients et des tiers des conséquences de son exercice professionnel et conserve seul(e) la responsabilité de son activité professionnelle pour laquelle elle/il s'assure personnellement à ses frais à une compagnie notoirement solvable. Elle/Il doit apporter la preuve de cette assurance avant le début de son activité (2).
          </Text>
        </View>

        <View style={S.article}>
          <Text style={S.articleTitle}>Article 5</Text>
          <Text style={S.body}>
            {nomY} utilise conformément à la convention nationale les ordonnances ainsi que les feuilles de soins et imprimés pré-identifiés au nom de {nomX} et/ou sa {etudiant ? "CPF (carte de professionnel en formation)" : "propre CPS (carte de professionnel de santé)"} dans son activité relative aux seuls patients de {nomX}.
          </Text>
          <Text style={S.para}>
            En outre, elle/il doit faire mention de son identification personnelle sur les ordonnances, feuilles de soins et imprimés réglementaires qu'elle/il sera amené(e) à remplir.
          </Text>
        </View>

        <View style={S.article}>
          <Text style={S.articleTitle}>Article 6</Text>
          <Text style={S.body}>
            Les deux co-contractant(e)s procèdent à des déclarations fiscales et sociales indépendantes et supportent personnellement, chacun(e) en ce qui les concerne, la totalité de leurs charges fiscales et sociales afférentes audit remplacement.
          </Text>
        </View>

        <View style={S.article}>
          <Text style={S.articleTitle}>Article 7</Text>
          <Text style={S.body}>
            {nomY} perçoit l'ensemble des honoraires correspondant aux actes effectués sur les patients à qui elle/il a donné ses soins.
          </Text>
          <Text style={S.para}>
            Elle/Il doit remplir les obligations comptables normales et habituelles qui lui sont imposées réglementairement.
          </Text>
          <Text style={S.para}>
            En fin de remplacement, {nomX} reverse à {nomY} {pct} % du total des honoraires perçus et à percevoir correspondant au remplacement (3).
          </Text>
          <Text style={S.para}>
            En cas de participation, au cours du remplacement, à la permanence des soins ambulatoire, le montant de la rémunération d'astreinte est dû à {nomY} qui a exécuté la/les garde(s).
          </Text>
          <Text style={S.para}>
            Conformément aux dispositions de l'article R.4127-66 du code de la santé publique (code de déontologie médicale), le remplacement terminé, {nomY} doit cesser toute activité s'y rapportant et transmettre les informations nécessaires à la continuité des soins.
          </Text>
        </View>

        <View style={S.article}>
          <Text style={S.articleTitle}>Article 8</Text>
          <Text style={S.body}>Aux termes de l'article R.4127-86 du code de la santé publique (code de déontologie médicale) :</Text>
          <Text style={S.citation}>
            « Un médecin ou un étudiant qui a remplacé un de ses confrères pendant trois mois, consécutifs ou non, ne doit pas, pendant une période de deux ans, s'installer dans un cabinet où il puisse entrer en concurrence directe avec le médecin remplacé et avec les médecins qui, le cas échéant, exercent en association avec ce dernier, à moins qu'il n'y ait entre les intéressés un accord qui doit être notifié au conseil départemental. A défaut d'accord entre tous les intéressés, l'installation est soumise à l'autorisation du conseil départemental de l'Ordre. »
          </Text>
          {nonInstallation === "RAYON" ? (
            <Text style={S.para}>
              En application des dispositions ci-dessus si, au terme du remplacement prévu au présent contrat, la/le remplaçant(e) a remplacé {nomX} pendant une période de trois mois consécutifs ou non, elle/il ne pourra, pendant une durée de deux ans, s'installer dans un poste où elle/il puisse entrer en concurrence directe avec le médecin remplacé ou éventuellement ses associé(e)s, c'est-à-dire dans un rayon de {rayonKm} km autour du cabinet sis {lieuCabinet}.
            </Text>
          ) : (
            <Text style={S.para}>
              Conformément à la possibilité offerte par les dispositions ci-dessus, {nomX} renonce dès à présent à se prévaloir de l'interdiction d'installation prévue à l'article R.4127-86 du code de la santé publique (code de déontologie médicale) et s'engage à donner à {nomY} l'accord éventuellement nécessaire de sa part à son installation et à notifier cet accord au conseil départemental.
            </Text>
          )}
        </View>

        <View style={S.article}>
          <Text style={S.articleTitle}>Article 9 — Conciliation</Text>
          <Text style={S.body}>
            Tous les litiges ou différends relatifs notamment à la validité, l'interprétation, l'exécution ou la résolution du présent contrat, sont soumis avant tout recours à une conciliation confiée au conseil départemental de l'Ordre des médecins, en application de l'article R.4127-56 du code de la santé publique (code de déontologie médicale).
          </Text>
        </View>

        {arbitrage !== "AUCUN" && (
          <View style={S.article}>
            <Text style={S.articleTitle}>Article 10 — Arbitrage</Text>
            <Text style={S.body}>
              En cas d'échec de la conciliation, les litiges ou différends relatifs à la validité, l'interprétation, l'exécution ou la résolution du présent contrat, seront soumis à l'arbitrage conformément au règlement d'arbitrage de la Chambre nationale d'arbitrage des médecins.
            </Text>
            {arbitrage === "UNIQUE" ? (
              <Text style={S.para}>
                Dès à présent, les parties conviennent de soumettre leur litige à un arbitre unique. Le tribunal arbitral statuera avec les pouvoirs d'amiable compositeur. Les parties peuvent faire appel de la sentence arbitrale.
              </Text>
            ) : (
              <Text style={S.para}>
                Dès à présent, les parties conviennent de soumettre leur litige à trois arbitres désignés selon les modalités définies à l'article 4 du règlement d'arbitrage de la Chambre nationale d'arbitrage des médecins. Le tribunal arbitral statuera avec les pouvoirs d'amiable compositeur. Les parties renoncent à la possibilité de faire appel.
              </Text>
            )}
            <Text style={S.para}>Le siège de la Chambre nationale d'arbitrage des médecins est fixé à Paris 17e, 4 rue Léon Jost.</Text>
          </View>
        )}

        <View style={S.article}>
          <Text style={S.articleTitle}>Article {n11}</Text>
          <Text style={S.body}>
            Les parties affirment sur l'honneur n'avoir passé aucune contre-lettre ou avenant relatif au présent contrat qui ne soit soumis au conseil départemental.
          </Text>
        </View>

        <View style={S.article}>
          <Text style={S.articleTitle}>Article {n12}</Text>
          <Text style={S.body}>
            {etudiant
              ? `Conformément aux dispositions de l'article R.4127-65 du code de la santé publique (code de déontologie médicale), ce contrat sera communiqué, avant le début du remplacement, par ${remplace.name || "le médecin remplacé"} au conseil départemental au tableau duquel elle/il est inscrit(e) et par ${remplacant.name || "la/le remplaçant(e)"} au conseil départemental auprès duquel elle/il est enregistré(e).`
              : "Conformément aux dispositions des articles R.4127-65 et R.4127-91 du code de la santé publique (code de déontologie médicale), ce contrat sera communiqué au conseil départemental de l'Ordre avant le début du remplacement."}
          </Text>
          <Text style={S.para}>Son renouvellement sera soumis à ces mêmes dispositions.</Text>
        </View>

        <Text style={[S.body, { marginTop: 8 }]}>
          Fait à {remplace.location || blanc("[lieu]")}, en trois exemplaires (dont un pour le conseil départemental).
        </Text>

        <View style={S.sigBlock}>
          <View style={S.sigCol}>
            <Text style={S.sigLabel}>Le médecin remplacé</Text>
            <Text style={[S.sigLabel, { marginTop: 2 }]}>{nomX}</Text>
            <Text style={[S.sigLabel, { marginTop: 2 }]}>Date et signature :</Text>
            {signatureTitulaireImg ? (
              // eslint-disable-next-line jsx-a11y/alt-text -- <Image> @react-pdf (PDF), pas une balise HTML img
              <Image style={S.sigImg} src={signatureTitulaireImg} />
            ) : (
              <Text style={[S.sigLabel, { marginTop: 20 }]}> </Text>
            )}
          </View>
          <View style={S.sigCol}>
            <Text style={S.sigLabel}>{etudiant ? "La/le remplaçant(e)" : "Le médecin remplaçant"}</Text>
            <Text style={[S.sigLabel, { marginTop: 2 }]}>{nomY}</Text>
            <Text style={[S.sigLabel, { marginTop: 2 }]}>Date et signature :</Text>
            {signatureRemplacantImg ? (
              // eslint-disable-next-line jsx-a11y/alt-text -- <Image> @react-pdf (PDF), pas une balise HTML img
              <Image style={S.sigImg} src={signatureRemplacantImg} />
            ) : (
              <Text style={[S.sigLabel, { marginTop: 20 }]}> </Text>
            )}
          </View>
        </View>

        <MentionSignature
          signatureTitulaireImg={signatureTitulaireImg}
          signatureRemplacantImg={signatureRemplacantImg}
          style={S.eidas}
        />

        <View style={S.notes}>
          <Text>(1) Il est recommandé que les modalités habituelles de fonctionnement du cabinet soient précisées à la/au remplaçant(e), dans le souci de la permanence des soins.</Text>
          <Text>(2) Il serait souhaitable que la copie de cette assurance soit jointe au présent contrat.</Text>
          <Text>(3) Le taux de rétrocession d'honoraires doit être en rapport avec les charges du cabinet.</Text>
        </View>

        <Text style={S.footer}>{LEGAL_MENTION}</Text>
        <Text style={S.pageNum} render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} fixed />
        <DraftWatermark draft={draft} />
      </Page>
    </Document>
  );
}
