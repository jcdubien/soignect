# SOIGNECT — SPÉCIFICATION PRODUIT

> **Ce document décrit le comportement du produit, pas l'histoire de sa construction.**
> L'historique des décisions (pourquoi telle règle, quelles hypothèses testées et rejetées)
> vit dans `ROADMAP.md`. Réorganisé le 12/08/2026 : le document avait grossi session par
> session et était devenu un journal chronologique de 4 209 lignes.
>
> **Convention de portée** (adoptée après le malentendu du 23/07, voir Partie VI) : tout ✅
> doit dire CE QU'IL COUVRE. « Vérifié de bout en bout » et « vérifié sur cette étape, le
> reste de la chaîne non testé » ne sont pas la même affirmation. Ne jamais laisser un ✅ nu
> sur un parcours à plusieurs étapes.
>
> **Pour qui met à jour ce fichier** : `git pull`, PUIS fusionner ses ajouts dans la version
> du dépôt. Jamais un remplacement complet depuis une copie locale — ça s'est produit deux
> fois et a effacé des corrections (voir Partie VI).

---

## PARTIE I — ÉTAT VÉRIFIÉ DU PRODUIT (12/08/2026)

> Cette partie a été établie par vérification directe contre le code et la base de production
> le 12/08, pas reprise de mémoire. Chaque ligne dit d'où vient sa preuve. Le reste du
> document documente les mécanismes en détail ; cette partie dit ce qui est vrai aujourd'hui.

### Volumes réels en base (12/08, requête directe)

```
11 profils · 22 annonces · 15 swipes · 0 mise en relation · 0 notation
Annonces par type : 11 ASSISTANAT · 9 REMPLACEMENT · 2 COLLABORATION
```

Deux chiffres comptent pour la lecture du reste du document :

- **0 mise en relation.** Les sections antérieures parlent du « match JC↔Julien » comme
  d'un objet vivant, support de plusieurs vérifications. Il n'existe plus. Toute section qui
  s'appuie sur lui décrit un état passé.
- **0 notation.** L'arbitrage déontologique sur la notation entre confrères peut donc encore
  se décider AVANT tout usage réel, et non se corriger après coup. C'était déjà vrai le
  03/08 et ça l'est toujours.

### Réglages de plateforme (PlatformConfig, lu en base le 12/08)

| Réglage | Valeur | Effet |
|---|---|---|
| `enforceContractProfile` | **true** | identité contractuelle exigée avant PDF **et** avant signature |
| `freeAccessMode` | **true** | aucune facturation réelle en cours |

### Corrections apportées le 12/08 — trois affirmations contredites par le code

Chacune était écrite ici comme un fait présent. La vérification les a contredites ; elles
sont corrigées à leur place dans le document, et listées ici parce qu'elles ont pu être
citées ailleurs.

**1. Le flux d'invitation par email EXISTE.** Une section du 26/07 concluait « CONFIRMÉ :
AUCUN mécanisme d'invitation par email n'existe pour un non-inscrit » et laissait le
chantier en attente. Le modèle `PosteInvitation` (prisma/schema.prisma:620) et la route
`POST /api/cabinet-posts/[id]/invite` sont en place ; l'inscription accepte
`?inviteToken=`. Le manque a été comblé — le suivi ne l'a jamais enregistré.

**2. Le Share Dialog Facebook n'est pas « codé derrière un flag ».** L'en-tête annonçait un
drapeau `NEXT_PUBLIC_FACEBOOK_SHARE_ENABLED` et le listait comme action en attente côté
Jean-Charles. **Ce drapeau n'existe nulle part dans le code**, et aucun code de Share Dialog
n'y est présent. `ShareActions` propose « Copier le lien » et `navigator.share()`, rien
d'autre. Le bouton Facebook a été retiré le 03/08 — ce que ce même document notait plus bas,
sans jamais corriger l'en-tête. Une action en attente réclamait donc une configuration Meta
pour une fonctionnalité absente.

**3. `Swipe.affinityScore` : les deux moitiés de la phrase étaient fausses.** Le document
affirmait qu'ils « ne sont plus affichés nulle part mais restent lus par le tri du feed ».
Vérifié : ils sont **encore affichés** sur `/matches` (matches/page.tsx:167 et 253), et le
feed ne les lit **pas** — il trie sur la désirabilité (feed/route.ts:116-123). C'est
`/api/tray` qui trie sur `affinityScore` (tray/route.ts:26). Le retrait du 03/08 portait sur
la fiche de mise en relation, pas sur la liste.

### Un défaut connu, toujours non corrigé (vérifié le 12/08)

**Le rattachement automatique à la signature ne se déclenche pas pour un profil REMPLACANT.**
Le garde de `src/lib/assistantPost.ts` est inchangé aux lignes 39 et 97 :
`assistant.type !== ProfileType.ASSISTANT` → sortie silencieuse. Or le feed autorise
REMPLACANT **et** ASSISTANT à matcher un assistanat. Un remplaçant qui signe un contrat
d'assistanat n'est donc jamais rattaché à son poste, sans erreur ni trace.

L'interprétation a été tranchée le 03/08 (élargir le garde au type de **mission**, pas au
type de candidat) et n'a jamais été implémentée. C'est le plus ancien défaut ouvert du
document, et il est circonscrit : une condition à deux endroits.

### Barèmes du score en production (lib/compatibilite.ts, vérifié le 12/08)

```
SOCLE — proportions ramenées au prorata des bonus effectivement en jeu
                                    dates  geo  bio
  REMPLACEMENT                        40    30   30
  LONG TERME (assistanat + collab.)   20    25   55

BONUS — budget 20, conditionnels (n'entrent que si le chercheur les demande)
  coordination (MSP/CDS/ESP) 7 · logement 5 · véhicule 4 · secrétariat 4
```

Validés par Jean-Charles le 06/08. Les changer est une décision produit, pas un ajustement.

**Une donnée a changé depuis la décision de fusionner les barèmes** : elle s'appuyait sur
« 0 mission COLLABORATION créée ». Il y en a **2** aujourd'hui. La décision reste valable
(elle portait sur le fait qu'une collaboration est un poste long terme, pas sur le volume),
mais la justification par le vide n'est plus disponible pour la défendre.

### Ordre du feed (lib/desirability.ts, vérifié le 12/08)

Désirabilité et boost saisonnier vivent dans l'**ordre du feed**, jamais dans le score de
compatibilité — séparation posée le 03/08 et tenue depuis.

```
BONUS_SAISONNIER = 30  (sous le futur palier Premium à 50)
FENETRE_TENSION_GUADELOUPE = mai → octobre
```

Le boost est **conditionnel** : un candidat disponible sur la fenêtre n'est remonté que si le
besoin du cabinet qui regarde recoupe aussi cette fenêtre. Un boost absolu aurait déclassé
les cabinets recrutant hors saison.

La fenêtre est nommée par **territoire**, pas par profession : la tension de mai à octobre
tient à l'insularité et à la saison, pas au métier de kinésithérapeute.

### Pages publiques de diffusion (vérifié à l'écran le 12/08)

Trois pages, factorisées par {profession × territoire} dans `lib/pagesDiffusion.ts` :

| Page | Titre |
|---|---|
| `/remplacement-kine-guadeloupe` | …de kinésithérapeute **en** Guadeloupe |
| `/remplacement-kine-saint-martin` | …de kinésithérapeute **à** Saint-Martin |
| `/remplacement-kine-saint-barth` | …de kinésithérapeute **à** Saint-Barthélemy |

La préposition voyage avec le territoire, pas avec le gabarit. Les trois sont tracées
(`LANDING_VIEW`, humains et robots distingués) et rassemblées dans `/admin/diffusion`.

**Annonces du mois** (18/12, `/admin/diffusion/annonces?mois=AAAA-MM`) : liens publics absolus
(`cheminPartageAnnonce`, avec version pour la vignette) des annonces créées dans le mois (heure des
Antilles) et **encore en ligne** (`offreOuverteLe`, même prédicat que `/annonce/[id]` et le
sitemap : une annonce pourvue, échue ou retirée rendrait une 404). Rangées par profession de
l'auteur, puis par département (Guadeloupe, Martinique) ; copie d'un lien ou d'un bloc
« profession — département » prêt à coller (une ligne par annonce, lien en fin de ligne). Le
nombre d'annonces du mois qui ne sont plus en ligne est donné à part. Navigation mois par mois.

**`/venir-en-guadeloupe` n'a jamais existé.** Seul le prompt avait été rédigé ; un ✅ de suivi
a laissé croire pendant des jours qu'une page était en ligne. La décision du 03/08 est de ne
pas la construire.

**Règle d'écriture de ces pages** : n'y affirmer que ce qui est vrai par construction — statut
administratif du territoire, types de poste, ce que fait Soignect, gratuité pour qui cherche
un poste. Aucune caractérisation de marché (« son propre marché », « conditions avantageuses »,
« patientèle internationale ») : invérifiable, et sur une page qui s'adresse à des
professionnels décidant d'un contrat, ça coûte plus en crédibilité que ça ne rapporte en
référencement. Le nettoyage a dû être fait deux fois — bas de page le 10/08, accroches le
12/08 — parce que la première passe avait visé un ENDROIT, pas une catégorie de texte.

### Notifications — chaque type mène à une action (passe complète du 12/08)

Passe demandée le 03/08 après le bug B12 (« une notification qui alerte sans donner prise »).
Les quatre types existants, avec leur destination réelle :

| Type | Destination | Action possible au bout |
|---|---|---|
| `consultation` | `/annonces?card=<id>` | fiche décisionnelle du visiteur, Passer / Intéressé |
| `match` | `/matches?matchId=<id>` | ouvre la mise en relation |
| `message` | `/match/<id>?chat=1` | ouvre la conversation |
| `signature` | `/match/<id>/contrat` | signer à son tour |

**Aucune impasse.** Le seul repli — visiteur sans annonce publiée — renvoie vers l'espace du
destinataire (`/planning` ou `/disponibilites`) et non vers un flux générique. L'email de
consultation garde délibérément le lien PUBLIC, son lecteur pouvant être déconnecté ; c'est la
notification in-app, elle, qui pointe la fiche décisionnelle.

### Robustesse du match automatique — une fenêtre de course existe (lecture seule, 12/08)

Question posée le 29/07, jamais instruite. Réponse vérifiée dans `api/swipe/route.ts` :

Un swipe RIGHT est d'abord **écrit** (`upsert`), puis le code **cherche** un swipe réciproque
en face. Si les deux parties swipent quasi simultanément, chaque requête peut lire avant que
l'écriture de l'autre ne soit visible : **aucune des deux ne détecte l'autre, et aucun match
n'est créé** alors que les deux personnes étaient d'accord. Silencieux — ni erreur, ni trace.

Ce qui protège déjà : `@@unique([profileAId, profileBId])` sur `Match` + un `findUnique` avant
création. Le risque n'est donc PAS le doublon — c'est le **match manquant**. Symétriquement, si
les deux se détectent, la seconde création viole la contrainte et lève un P2002 non intercepté.

**Portée réelle** : la fenêtre dure quelques millisecondes et demande deux swipes croisés
dedans. 74 `SWIPE_RIGHT` depuis l'origine du produit — ce n'est pas arrivé et n'arrivera pas à
ce volume. Noté comme dette, pas comme urgence.

**Correctif minimal proposé, NON implémenté** (la consigne d'origine demandait de proposer
avant de coder) : intercepter P2002 à la création et le traiter comme un succès (idempotence),
puis relire la réciprocité une fois le swipe commité. Moins coûteux qu'une transaction
`Serializable` autour de l'ensemble, et ça couvre les deux moitiés du problème.

### Taux de rétrocession inversé — aucun contrat concerné retrouvable (12/08)

Point marqué 🔴 critique le 03/08 : un bug affichait le taux à l'envers de sa valeur au
contrat, d'où la question « des contrats signés pendant la fenêtre sont-ils concernés ? ».

Fenêtre fermée par le commit `13202d6`, le **30/07 à 23h54**. Le défaut vivait dans le
placeholder du formulaire de création, qui invitait à corriger un taux pourtant correctement
extrait (« 75/25 » extrait à 75, le placeholder suggérait 25).

Mesuré en base le 12/08 : **zéro annonce créée avant le correctif ne porte de taux de
rétrocession** (les 5 annonces qui en portent un sont toutes postérieures). Les deux seules
signatures jamais enregistrées — `CONTRACT_SIGNED` du 18/07 (remplacement) et du 23/07
(assistanat) — ne peuvent donc pas véhiculer un taux inversé issu de ce champ.

⚠️ **Portée de cette réponse** : les deux `Match` correspondants ont depuis été supprimés
(0 mise en relation en base), le contenu exact des PDF signés n'est donc plus inspectable. La
conclusion est « aucun contrat concerné retrouvable dans les données actuelles », pas « aucun
contrat n'a été affecté ». On ne peut pas aller plus loin sans les archives.


### Planning — démarrage et fiabilité (16/12)

- **Ligne du titulaire posée d'office** (`lib/siegeTitulaire`) : à l'ouverture du Planning d'un
  cabinet libéral, et toujours à la première absence déclarée. Elle n'existait avant qu'après une
  absence, et le nouveau titulaire ne se voyait pas dans son propre Planning. Les établissements
  n'en ont pas.
- **Guide de démarrage** (`planning/GuideDemarrage`) sur un Planning vierge (aucun poste hors sa
  ligne, aucune période, aucune annonce) : ① sa ligne ✓ ; ② « Qui travaille avec vous ? »,
  plusieurs personnes d'un coup (nom, type — assistant, collaborateur, associé ; CDD, CDI, stage,
  vacation pour un établissement —, « En poste » qui pose l'occupation dès aujourd'hui ou « À
  pourvoir ») ; ③ « Une absence à couvrir ? » (qui, du, au) qui ouvre le formulaire d'annonce
  pré-rempli. `?guide=absence` enchaîne ③ après ②. « Passer » est retenu par le navigateur.
  Essai `essai_guide` (schéma supprimé) : deux postes créés, annonce de remplacement pré-remplie
  du 11 au 24/01/2027.
- **Refus du serveur affichés** (`planning/envoi`) : douze gestes du Planning rafraîchissaient
  sans lire la réponse, et un refus (409 période engagée, 409 ligne du titulaire, 422 fin avant
  début) donnait un « clic qui ne fait rien ». « Retirer ce poste » n'est plus offert sur la ligne
  du titulaire, ni « Fermer temporairement » sur une annonce qui a des candidats en cours.
- **En-tête de la frise aligné** : il défilait de la largeur de la colonne de libellés (140 px)
  de moins que les lignes ; mois et repère « auj. » étaient décalés d'autant vers la droite.
- Annonce posée depuis la ligne du titulaire : plus de titre « Succession poste … ».
- **Poste à pourvoir sans alerte** (18/12, `modele.posteAPourvoir`) : un poste jamais occupé ni
  annoncé (aucune période en base, hors ligne du titulaire) n'entre plus dans le bandeau rouge
  « non couvert dès aujourd'hui » ; sa ligne prend la teinte calme, sans pulsation, et un bandeau
  bleu d'information (« poste à pourvoir — posez une annonce quand vous êtes prêt ») s'affiche
  quand aucune alerte ne s'impose. Dès la première période posée, la graduation normale reprend.
- **Bouton « ? Aide »** (18/12, `planning/AidePlanning`) dans l'en-tête : les gestes de la frise
  (une ligne par personne ; zone orange → annonce ou fermeture ; nom → menu du poste ; période →
  détail ; « Déclarer une absence »), et « Ajouter mon équipe pas à pas » qui relance le guide même
  après « Passer ».
- **/admin/planning — Plannings vides** (18/12) : titulaires actifs sans poste hors leur ligne, sans
  période ni annonce (même critère que le guide), avec inscription, dernière ouverture du Planning
  (trace PLANNING_ACTIVE) et filtre « jamais ouvert / ouvert, resté vide ». Contact à la main :
  courriel pré-rempli (mailto) et, si la personne l'a autorisé, WhatsApp (motif `planning`, numéro
  servi au clic par /api/admin/whatsapp, ouverture tracée et affichée). Comptes d'essai et
  administrateurs écartés (`lib/compteTest` : sous-adresse d'un compte existant, adresse
  `test@`/`essai@`…, nom contenant « test » ou « essai »).

---

### Guyane — préparée, fermée (18/12)

Troisième territoire, sur le modèle de la Martinique, **préparé en coulisse** (décision JC 18/12) :
l'interrupteur `PlatformConfig.guyaneOuverte` (`/admin/config`, ouverture en deux clics) le rend
public d'un coup ; éteint, rien n'en paraît.

- **Référentiel** (`lib/communes`) : 22 communes (COG INSEE 2026, libellés INSEE tels quels :
  « Remire-Montjoly », « Papaichton »), 4 zones = intercommunalités — Centre littoral (CACL, 6),
  Savanes (CCDS, 4), Ouest (CCOG, 8), Est (CCEG, 4). Enums `Territoire.GUYANE` et
  `ZoneGeographique.GUYANE_*` (migration `20261218120000_territoire_guyane`, additive).
- **`territoireDe`** : une valeur inconnue reste la Guadeloupe, mais GUYANE est lue comme telle —
  l'ancienne règle « tout ce qui n'est pas MARTINIQUE » l'aurait rangée en Guadeloupe sans un bruit
  (session `auth.ts` comprise).
- **Fermée** : `territoiresOuverts(false)` = Antilles seules pour l'inscription, la page Compte et le
  formulaire partenaire ; les API (`/api/profiles`, `/api/partenariat`) refusent GUYANE (sauf compte
  déjà en Guyane, ou administrateur). Pages de diffusion de Guyane (`PAGES_GUYANE`, même jeu qu'un
  département) servies et dans le sitemap seulement une fois ouverte ; `/admin/diffusion` les liste
  d'avance, marquées « fermée ».
- **Ouverte** : le mot « île » devient « territoire » dans les sélecteurs ; « Voir aussi les annonces
  des autres territoires » (Antilles et Guyane ensemble, décision JC 18/12).
- **Facebook** : jamais pour la Guyane (décision JC 18/12 : une autre page, à venir) — l'API ne
  publie pas, la case « Diffuser aussi sur Facebook » est masquée aux comptes de Guyane.
- **Non traité** : zonage APL et priorités de Guyane (données à importer) ; heure locale — le jour
  du produit reste celui de la Guadeloupe (UTC−4), une annonce de Guyane (UTC−3) expire une heure
  plus tard ; liens croisés des pages des Antilles vers celles de Guyane après ouverture.

### Professions ouvertes (21/11, médecins 19/12)

| Profession | Contrats générés | Pages de diffusion (Guadeloupe, Martinique) |
|---|---|---|
| Kinés | remplacement, assistanat, collaboration (CNOMK) ; CDD et CDI salariés | remplacement, recrutement, emploi, maison-de-santé, territoire |
| Infirmiers | remplacement (2 variantes), collaboration (CNOI) ; CDD et CDI salariés | remplacement, recrutement, emploi, maison-de-santé |
| Aides-soignants | aucun : contrat de l'employeur | candidat salarié, emploi |
| **Orthophonistes** | **remplacement seul**, contrat-type FNO (avril 2026) | remplacement, recrutement, maison-de-santé |
| **Médecins** (10 professions distinctes : généraliste + 9 spécialités) | **remplacement seul**, modèles CNOM (MAJ 10/09/2020) : remplaçant docteur ou étudiant licencié | généraliste : remplacement, recrutement, maison-de-santé ; ophtalmologue, psychiatre, pédiatre, gynécologue : remplacement, recrutement |

Orthophonistes : pas d'ordre — aucun numéro ordinal demandé ni imprimé (`aUnNumeroOrdre`), le RPPS
reste exigé. Collaboration et assistanat s'ouvriront avec les modèles FNO correspondants
(réservés aux adhérents) ; ajouter le gabarit suffit, publication et pages suivent
(`missionTypesPour`, `formesOuvertes`). Pas de salariat (aucun modèle de contrat de travail),
pas d'APL DREES, donc pas de priorité territoriale.

Médecins (19/12) : les deux modèles de remplacement du CNOM transcrits article par article
(`template-medecin-remplacement`), un même texte pour les dix marchés — la spécialité n'est que
la « qualité » des parties. Choix à l'écran : option 1 (rayon, 2 ans si 3 mois de remplacement,
R.4127-86) ou option 2 (le remplacé renonce) de l'art. 8 ; arbitrage facultatif (aucun, arbitre
unique, trois arbitres) ; jours d'un remplacement régulier ; n° URSSAF du remplaçant ; licence
(variante étudiant). Le taux est la part reversée au remplaçant en fin de remplacement. Non
repris : la clause d'« autre activité » du remplaçant docteur (annexe négociée). Contrat à
communiquer au conseil départemental avant le début (mention en pied de page). Le numéro
ordinal s'imprime « N° d'inscription au Tableau ». Collaboration libérale (modèle CNOM publié)
non transcrite : pas publiable. Pas d'APL médecins importée, donc pas de priorité territoriale.

Chaque spécialité médicale est une profession à part entière : fil, mise en relation et pages
sont cloisonnés (un ophtalmologue ne voit que l'ophtalmologie). Ce qui distingue en plus les
besoins (19/12) :
- **Pratiques** (`lib/pratiquesMedicales`) : une liste fermée par spécialité (généraliste :
  visites, gardes, sans rendez-vous… ; ophtalmo : OCT, laser, IVT, cataracte, orthoptiste… ;
  spécialistes : « Secteur 2 / OPTAM »). Le cabinet coche ce que le poste comporte, le candidat
  ce qu'il pratique ; stockées dans `Mission.specialties` (pas de migration), filtrées par le
  serveur. Au score : quand les deux côtés ont coché, la part des pratiques du poste couvertes
  par le candidat compte pour moitié dans la composante « bio » (budget des bonus inchangé) ;
  mention « Pratiques du poste couvertes / en partie / peu couvertes ».
- **Taux** : aucun taux de rétrocession proposé par défaut à un spécialiste — celui de
  l'annonce, sinon à choisir au curseur (20 à 90 %), sinon blanc dans le contrat. Le généraliste
  garde 70 % par défaut.

## PARTIE II — PARCOURS UTILISATEUR

### Candidat — inscription, publication, suggestions

#### REFONTE INSCRIPTION — Investigation complète + validation (03/08)

##### État actuel trouvé

```
6 obligations sur 3 écrans : email, mot de passe, nom, photo, CGU, + 
choix de profil implicite.

🔴 DEUX CHAMPS FANTÔMES TROUVÉS : Commune et RPPS saisis, affichés, 
JAMAIS transmis à /api/profiles, aucune colonne en base (Profile n'a 
même pas de colonne "commune"). Le RPPS jeté ici est EXACTEMENT le 
champ qu'enforceContractProfile (armé aujourd'hui même) exige avant 
contrat - blocage incompréhensible plus tard pour une donnée déjà 
fournie une fois.

LA PHOTO EST LE VRAI VERROU, SANS UTILITÉ À CE STADE : bloque le 
passage à l'écran 3, mais le feed interroge les MISSIONS, jamais les 
PROFILS - un compte sans annonce est invisible de toute façon. La 
photo ne devient utile qu'à la première publication, pas à 
l'inscription. C'est pourtant la demande la plus lourde du parcours 
(galerie/selfie avant d'avoir rien vu du produit).
```

##### Confirmé — le type de profil reste demandé en amont

```
Colonne vertébrale du modèle (limite accroche, amorces, direction 
feed via oppositeTypes, écran de publication, libellés, modèles de 
contrat) - cohérent avec la décision déjà prise le 03/08 de différer 
la refonte chercheur/pourvoyeur après évaluation du rayon d'impact.

⚠️ RÉSERVE SIGNALÉE (4e occurrence de la même tension architecturale, 
pas traitée) : REMPLACANT vs ASSISTANT peut être une distinction 
prématurée pour un nouvel arrivant - un métropolitain ne sait pas 
toujours s'il veut du ponctuel ou du long terme, c'est souvent ce 
qu'il vient découvrir. Le libellé actuel aide déjà, reste un point 
de perte potentielle.
```

##### ✅ Proposition validée par Jean-Charles

```
UN SEUL écran après le choix du profil, QUATRE champs : Nom · Email · 
Mot de passe · CGU → compte créé, connecté.

Champs déférés :
| Champ | Nouveau moment | Pourquoi |
|---|---|---|
| Photo | 1re publication disponibilité | c'est là qu'une carte existe et sera vue |
| Accroche | idem | déjà optionnelle |
| Téléphone | "Mon compte", optionnel | inutile avant une mise en relation |
| Commune | supprimée du parcours | géographie appartient à la disponibilité (macro-zones) |
| RPPS/Ordre/adresse | 1re tentative de contrat | garde déjà existant + bannière proactive déjà construite |

POINT DE VIGILANCE CRITIQUE : déplacer la photo exige de poser le 
garde À LA PUBLICATION (sinon cartes sans visuel qui passent - le 
problème serait déplacé, pas résolu). Audit de tout ce qui suppose 
photoUrl non nul ailleurs dans le code : PAS ENCORE FAIT, à faire 
avant de coder.
```

##### Statut

```
✅ Nettoyage des champs fantômes + refonte complète VALIDÉS par 
Jean-Charles. Prompt rédigé en 2 parties (nettoyage immédiat + 
refonte), avec l'audit photoUrl explicitement demandé en préalable. 
En attente d'envoi.
```

---

#### SUGGESTION ASSISTANAT — Investigation renverse la prémisse de départ (03/08)

##### 🔴 LA PRÉMISSE ÉTAIT FAUSSE

```
Feed n'a AUCUN filtre par type de mission - un remplacant voit deja 
tous les postes d'assistanat, melanges aux remplacements. Pas de 
"feed filtre ASSISTANAT" existant vers lequel pointer.

DONNEES REELLES : Julien MORISOT (30j, 6 swipes) a dit OUI a 3 postes 
long terme sur 6 - la MOITIE de son activite. John Doe (0j, 6 swipes) 
1 seul oui sur long terme.

Le signal initialement propose ("anciennete sans jamais avoir 
consulte d'annonce d'assistanat") se serait declenche pour ZERO des 
2 remplacants reels.

REFORMULATION : ce n'est PAS un probleme de decouverte (l'appetence 
existe deja et s'exprime deja par le swipe) - c'est un probleme de 
TRANSFORMATION (rien ne recupere cet interet exprime pour en faire 
quelque chose).
```

##### Trois signaux évalués, décision prise

```
1. ✅ RETENU - swipe droite sur du long terme (≥2 swipes RIGHT sur 
   ASSISTANAT/COLLABORATION). Seul signal directement observé, 
   requête simple sans calcul fragile.
2. Remplacement long/reconduit - incalculable aujourd'hui (1 seul 
   match confirmé en base), à ajouter plus tard quand le volume le 
   permettra.
3. ❌ ÉCARTÉ - ancienneté seule. Ne mesure aucune intention, 
   sollicitation générique qui apprend à ignorer les bandeaux.
```

##### ✅ Désaccord de formulation tranché en faveur d'Opus

```
REJETÉ : "Vous cherchez peut-être à vous poser ?" - présuppose et 
infantilise quelqu'un qui a déjà répondu 3 fois.

RETENU : "Vous avez marqué de l'intérêt pour trois postes 
d'assistanat. Ces postes se cherchent différemment d'un remplacement 
— voir comment." - reflète le fait plutôt que de deviner l'intention. 
Cohérent avec la règle d'écriture opposable (n°7) déjà adoptée cette 
session.
```

##### ✅ Décisions d'implémentation

```
- Persistance de la fermeture : colonne suggestionAssistanatVueAt sur 
  Profile (pas localStorage, ne suit pas d'un appareil à l'autre) - 
  une migration de plus, cohérent avec les autres migrations du jour.
- Emplacement : bandeau discret en tête de "Mon compte", fermable.
- 🎯 DESTINATION DU LIEN, décision clé : OPTION 3 retenue - ne mène 
  PAS à une liste filtrée, mais à l'écran expliquant ce qu'implique 
  une recherche d'assistanat + publication d'une recherche long 
  terme. Raison : le vrai déséquilibre n'est pas que les remplaçants 
  ignorent l'assistanat, c'est qu'AUCUN ne se DÉCLARE candidat à 
  l'assistanat - donc aucun cabinet ne les voit comme tels. Un lien 
  vers une liste ne change pas ça ; un lien vers "publie ta 
  recherche" s'attaque au vrai manque.
```

##### Statut

```
✅ Toutes les décisions tranchées. Prompt à rédiger et envoyer.
```

---

#### SUGGESTION ASSISTANAT — le bandeau nomme aussi le salariat (15/10)

Le bandeau (désormais dans le fil, section 272) disait « postes d'assistanat ou de
collaboration » à un kiné qui avait retenu des CDI d'établissement. `lib/suggestionAssistanat`
distingue maintenant trois genres : assistanat et collaboration **libéraux**, et poste
**salarié** (`estSalariat`, ou publié par un établissement — `titulaireKind STRUCTURE`).
Le texte ne nomme que les genres retenus : « postes d'assistanat ou salariés », ou
« postes durables » si tous sont salariés. Le seuil (≥ 2 intérêts) ne change pas.
Mesuré en base le 15/10 : 9 kinés franchissent le seuil, dont 3 avec au moins un poste salarié.
Quand **tous** les postes retenus par un kiné sont salariés, le lien ajoute `&salariat=1` :
le formulaire de recherche s'ouvre avec « ouvert au salariat » coché d'office. Ce paramètre
l'emporte sur la préférence du profil et sur un brouillon repris, comme les dates passées en URL.

#### SUGGESTION ASSISTANAT — Livrée, vérification visuelle en attente (03/08, commit a70e454)

##### Ce qui est livré

```
SIGNAL : ≥2 swipes RIGHT sur ASSISTANAT/COLLABORATION. Testé sur les 
9 profils réels - le bandeau ne s'affiche QUE pour Julien (3 
intérêts). John Doe (1 seul) ne le voit pas. Aucun titulaire, aucun 
assistant.

BANDEAU : tête de "Mon compte", fermable, jamais une modale. 
Fermeture mémorisée sur Profile.suggestionAssistanatVueAt - tient 
d'un appareil à l'autre, date exploitable pour mesurer le test.

DESTINATION CRÉÉE (elle n'existait pas) : un remplaçant ne pouvait 
PAS publier de recherche long terme - missionType figé à 
REMPLACEMENT, sélecteur réservé aux profils ASSISTANT. Seul recours 
avant : qu'un admin change son type de compte. Le choix du type de 
recherche est désormais ouvert à tous les candidats, avec 
"Remplacement" ajouté aux options.
```

##### Portée du changement — signalée par Opus, validée par Sonnet

```
Le drapeau isAssistant ne signifie plus "je suis assistant" mais "la 
recherche porte sur un poste long terme" - c'était déjà son sens 
réel dans ~20 lectures existantes (dates masquées, durée minimale, 
libellés). L'IDENTITÉ (ProfileType) ne bouge pas, seule la RECHERCHE 
devient un choix indépendant.

✅ VALIDÉ PAR SONNET : c'est une version étroite et pragmatique de la 
vision chercheur/pourvoyeur (Phase 3), livrée organiquement en 
résolvant le problème de destination - exactement le "test à moindre 
coût avant refonte complète" suggéré plus tôt dans la session. Ne 
touche pas la colonne vertébrale (ProfileType), juste ce formulaire. 
Gardé tel quel, pas à annuler.
```

##### Vérification visuelle demandée, en attente

```
Opus refuse de considérer le sélecteur vérifié sans l'avoir vu à 
l'écran - callback explicite à l'incident du matin même (titre en 
double sur le formulaire de couverture, trouvé seulement 
visuellement). Demande reconnexion :
- Julien (remplaçant) : bandeau + formulaire
- Paul (assistant) : au moins le formulaire, "la partie risquée"
```

##### 🔴 Correction de suivi trouvée et corrigée (03/08)

```
"Mes recherches de remplacement" n'a jamais existé dans le code - 
une formulation ambiguë de Sonnet ("le correctif pragmatique déjà 
posé") a été lue à tort comme "déjà construit". Corrigé dans les 
sections concernées. Ce qui existe réellement : la carte "Couverture 
de mon absence", plus simple, livrée sous un nom différent. Même 
famille que le "malentendu du 23/07", cette fois causée par Sonnet.
```

##### Statut

```
✅ Livré et poussé. 🟡 Vérification visuelle en attente de 
reconnexion (Julien puis Paul).
```

##### SUGGESTION ASSISTANAT — Finalisation (03/08)

###### Erreur de manipulation identifiée

```
Un prompt périmé (rédigé avant l'investigation d'Opus qui a reformulé 
toute la feature) a été renvoyé par erreur - la feature était déjà 
livrée et vérifiée à l'écran sur Julien au moment de l'envoi. Aucune 
action requise, juste ignorer ce prompt.
```

###### Correctif de texte livré au passage (bf254cc)

```
Le bandeau annonçait "postes d'assistanat OU DE COLLABORATION" dans 
tous les cas, alors que Julien n'a swipé que des assistanats - la 
mention de collaboration n'apparaît plus que si elle est réellement 
en jeu. Cohérent avec la règle d'écriture opposable (n°7) : un 
bandeau qui reflète un fait ne peut pas décrire une action non faite.
```

###### ✅ Décision sur l'étage explicatif manquant

```
Lien vérifié à l'écran : mène bien à /disponibilites/create?type=
ASSISTANAT, le vrai formulaire en mode long terme (pas de liste 
filtrée) - confirmé "Visible par les cabinets proposant des postes 
longue durée", durée minimale exigée, exemple 12 mois.

MANQUE : rien n'explique à Julien ce qu'implique un assistanat 
(patientèle du cabinet, engagement plusieurs mois, rétrocession 
versée plutôt que conservée, différence avec la collaboration).

✅ RETENU : un encart DÉPLIABLE en tête du formulaire (pas une page 
séparée), visible quand le type long terme est choisi - trois lignes 
sur ce qui change. Raison : une page dédiée coûte un écran de plus 
entre intention et action, mauvais sens pour mesurer la conversion.

Cohérence de libellé : garder "Publier une recherche de poste" pour 
le lien (décrit ce qui va se passer), PAS "voir comment" (suppose 
une page explicative séparée qu'on ne construit pas).
```

###### Statut

```
✅ Feature entièrement livrée et vérifiée sur Julien. 🟡 Encart 
explicatif décidé, prompt à rédiger. Vérification sur Paul (assistant) 
toujours en attente de reconnexion.
```

---

#### VÉRIFICATION LIVE COMPLÈTE — Parcours candidat, bannière + partage (03/08)

##### Résultat : tout vérifié en prod, à l'œil, en conditions réelles

```
| Élément | Statut |
|---|---|
| Bannière de confirmation côté candidat | ✅ "Votre recherche... visible par les cabinets" |
| Partage à chaud depuis la bannière | ✅ Copier le lien + Partager... |
| Copie réelle dans le presse-papier | ✅ confirmée par le collage de Jean-Charles |
| Lien partagé valide | ✅ page publique servie, puis 404 après suppression |
| Bouton Facebook retiré | ✅ bannière, page publique, fiche disponibilité |
| CTA "Voir la recherche et se positionner" | ✅ |
| Transparence sur l'ordre d'affichage | ✅ affichée sous les filtres |
| Capture d'annulation | ✅ silencieuse a juste titre (0 mise en relation sur la mission test) |

Test mené avec un vrai compte (Julien MORISOT), recherche de test 
publiee (Marie-Galante, nov 2027) puis proprement supprimee - base 
propre apres test, aucune mission "TEST technique" residuelle.
```

##### Méthode notable — deux réserves honnêtes, résolues proprement

```
1. Copie presse-papier non prouvable par script (permission 
   navigateur) - resolue par le collage manuel de Jean-Charles 
   (⌘V), preuve humaine acceptee la ou l'automatisation ne pouvait 
   pas confirmer sans risquer une fausse confirmation.
2. Layout ShareActions imparfait (boutons empiles, vide a droite sur 
   grand ecran) - signale comme point ouvert plutot que corrige sans 
   permission, car la consigne "ne pas toucher ShareActions" avait 
   ete posee dans un contexte anterieur different.
```

##### Décision — autorisation donnée

```
✅ Jean-Charles lève la restriction sur ShareActions pour ce fix 
précis (boutons côte à côte sur desktop). Prompt rédigé, en attente 
d'envoi.
```

##### ✅ LIVRÉ ET VÉRIFIÉ (03/08, commit 3540e5e)

```
Vérifié à l'œil aux deux vraies tailles sur serveur local (pas 
seulement compilation) :
- 1564px : "Copier le lien" et "Partager..." côte à côte, largeurs 
  égales, aucun retour à la ligne
- 414px : empilés pleine largeur, cibles confortables au pouce
Bascule au point d'arrêt sm (640px) : flex-col sm:flex-row, 
sm:flex-1, whitespace-nowrap.

CATCH SUPPLÉMENTAIRE TROUVÉ EN VÉRIFIANT : la bannière de 
confirmation de publication enveloppait ShareActions dans un 
conteneur sm:min-w-[260px], dimensionné pour l'ancien empilement - à 
260px, deux boutons côte à côte auraient fait ~125px chacun, trop 
serré. Élargi à 380px. Seul appelant contraignant la largeur ; les 5 
autres (page publique, planning, disponibilités, fiche de mise en 
relation) laissent le composant s'étendre naturellement - non 
revérifiés un par un (nécessitent session/état particulier), mais 
conteneurs plus larges que 380px partout, donc rendu attendu au 
moins aussi confortable. Pas d'action requise, à observer 
occasionnellement au fil de l'usage normal.
```

---

### Assistant rattaché — couverture de sa propre absence

#### AUDIT CHAÎNE TITULAIRE→ASSISTANT→REMPLAÇANT — Résultat complet (03/08)

##### Étape 1 — Rattachement manuel : FONCTIONNE

```
Reconstitué par le vrai parcours produit (pas d'écriture DB directe) :
Compte Paul (assistant, paulgide@gmail.com) rattaché au poste 
"Mathéo" de Jean-Charles via le rattachement manuel (Planning -> 
periode -> Voir le detail -> + Rattacher un compte assistant). 
Banniere violette s'affiche correctement chez Paul : "Vous etes 
actuellement assistant·e chez Jean-Charles DUBIEN (poste Mathéo)" + 
bouton "Faire remplacer mon absence".

⚠️ POINT NON RÉSOLU, À CLARIFIER SÉPARÉMENT : le rattachement 
AUTOMATIQUE a la signature n'a pas ete rejoue (necessite un contrat 
complet 2 signatures). Selon un etablissement fait "ce matin" (hors 
contexte direct de cette session), le garde 
assistant.type !== ProfileType.ASSISTANT n'aurait JAMAIS laisse 
passer personne en production. Si confirme, c'est un probleme 
DISTINCT et potentiellement plus grave que celui ci-dessous, car 
c'est cense etre le chemin NORMAL (pas une solution de secours 
manuelle).
```

##### Étape 2 — "Faire remplacer mon absence" : CASSÉ, cul-de-sac total

```
Le formulaire atteint (/missions/create?cabinetPostId=...&needType=remplacement) 
NE PEUT PAS ETRE SOUMIS. Pas un probleme d'affichage : les champs 
exiges par sa propre validation ne sont pas rendus dans le DOM 
(0 textarea description, 0 input date debut, 0 input date fin). 
Bouton "Publier le poste" desactive sans aucun moyen de le debloquer.

CAUSE PRÉCISE : coverMode (rawProfileType === "ASSISTANT" && 
cabinetPostId present) est bien detecte, mais UNIQUEMENT applique au 
VOCABULAIRE (titres/libelles), PAS aux drapeaux de visibilite des 
champs (showStartDate, showEndDate, showMinMonths, bloc texte libre) 
qui continuent de lire le TYPE BRUT du profil. Pour un ASSISTANT, 
aucune des conditions (qui verifient REMPLACANT ou TITULAIRE) n'est 
vraie -> rien ne s'affiche. Pendant ce temps showMinMonths est VRAI 
pour ASSISTANT -> affiche a tort "Duree minimale souhaitee" (champ 
de poste long terme) dans un parcours de remplacement ponctuel.

Formule retenue : "Le mode couverture a ete cable sur les mots, pas 
sur les champs."

CONSÉQUENCE : la question centrale de l'audit (double visibilite 
timeline) reste NON OBSERVEE - aucune mission ne peut naitre de ce 
parcours actuellement. Mais le code GARANTIT (missions/route.ts:207) 
que si une mission existait, profileId=<cabinet> et 
cabinetPostId=<poste> -> elle apparaitrait sur le planning du 
titulaire mais PAS chez l'assistant (dont /disponibilites filtre sur 
profileId). Le second defaut (double visibilite) existe donc bien, 
simplement MASQUÉ par le premier (formulaire casse).

DÉCOUVERTE ARCHITECTURALE SUPPLÉMENTAIRE : la vue personnelle d'un 
ASSISTANT n'est PAS une timeline - c'est "Ma recherche de poste", 
une liste d'annonces de recherche d'EMPLOI. Aucune surface, chez 
lui, ne peut accueillir une periode de remplacement - meme en 
corrigeant uniquement la requete de visibilite.
```

##### Étape 3 — Cohérence de la chaîne

```
✅ Le titulaire voit bien tout - conception juste sur ce point. 
Verifie incidemment : l'annonce d'aout de Jean-Charles est bien 
repassee en ambre "Recrutement" depuis le correctif du matin meme 
(confirmation croisee d'un fix precedent).

🔴 RISQUE DE DOUBLE EMPLOI CONFIRMÉ AVEC DE VRAIES DONNÉES : aucune 
contrainte d'unicite, aucun controle de chevauchement en base. Le 
poste "Assistant 1" porte deja 3 missions, "Mathéo" en porte 2. Une 
fois l'assistant capable de publier, titulaire ET assistant pourront 
recruter deux remplacants pour la meme absence sans se croiser - 
d'autant plus facilement que l'assistant ne voit meme pas ce qu'il a 
lui-meme cree (etape 2).
```

##### Décision — répartition des 3 correctifs proposés

```
✅ FIX 1 (débloquer le formulaire, driver par coverMode partout, pas 
   par le type brut) — AUTORISÉ IMMÉDIATEMENT. Certain, reproductible, 
   rend la fonctionnalité totalement inutilisable aujourd'hui.

🟡 FIX 2 (rendre la mission visible chez l'assistant) — DÉCISION 
   PRODUIT PRISE (03/08) : l'assistant est À LA FOIS chercheur de 
   poste (candidat classique, déjà couvert par "Ma recherche de 
   poste") ET pourvoyeur de poste pour sa propre couverture (rôle 
   mini-employeur). Ces deux intentions ne doivent pas être 
   confondues dans un seul écran. Proposition à valider : un nouvel 
   espace distinct "Mes recherches de remplacement", façon liste 
   "Annonces actives" (déjà existant côté titulaire) plutôt qu'une 
   timeline complète type Planning — trop lourd pour un usage 
   occasionnel. Prompt à rédiger et valider avant envoi.

🟡 FIX 3 (garde anti-doublon, publication sur poste déjà couvert aux 
   mêmes dates) — accepté sur le principe, à faire APRÈS le fix 1, 
   pas urgent au vu du volume actuel mais risque réel et documenté.

État laissé en base : Paul reste rattaché au poste Mathéo (utile 
pour la suite des tests, pas détaché).
```

---

#### RÉSOLUTION DÉFINITIVE — Formulaire assistant débloqué, question centrale tranchée, découverte plus grave (03/08)

##### Fix 1 livré avec 2 régressions rattrapées par vérification à l'écran

```
Déblocage initial (7b634ec) : mesure DOM confirmée, 0->2 champs date, 
0->1 description sur la même URL en session Paul.

2 RÉGRESSIONS trouvées SEULEMENT par vérification visuelle (la 
compilation passait dans les deux cas) :
- Champ "Intitulé du poste" affiché EN DOUBLE
- Bloc de dates encore intitulé "Mes dates de disponibilité" 
  (vocabulaire candidat) au lieu d'un libellé approprié au mode 
  couverture

CAUSE : un commentaire de code ("pas de colonne gauche, donc le 
titre n'a pas été rendu au-dessus") décrivait une prémisse devenue 
FAUSSE dès que le premier correctif a changé le contexte (la colonne 
gauche existe maintenant en mode couverture), sans que la condition 
qui en dépendait soit mise à jour en même temps. Dette silencieuse 
classique.

Corrigé et repoussé (d8036a6) : 1 seul titre, 2 dates, 1 description, 
libellé "Période de remplacement" correct.

Anecdote sans consequence : clic accidentel sur "Déconnexion" (premier 
bouton submit de la page dans l'ordre du DOM) au lieu de "Publier" - 
aucun degat, juste une reconnexion necessaire. Note legere : si un 
humain valide au clavier (Entree), meme risque existe potentiellement.
```

##### 🔴 QUESTION CENTRALE DE L'AUDIT TRANCHÉE : NON, pas visible sur les deux vues

```
Publication réelle réussie depuis le compte de Paul (bouton "Faire 
remplacer mon absence"). Mission créée :
profileId = LE CABINET (jcdubien) - PAS Paul
cabinetPostId = poste Mathéo
REMPLACEMENT/RECHERCHE, 01/12->20/12/2026

| Vue | Résultat |
|---|---|
| /planning de jcdubien, ligne Mathéo | ✅ l'annonce y est |
| /disponibilites de Paul | ❌ "Aucune recherche publiée" alors qu'il vient de publier |
```

##### 🔴🔴 DÉCOUVERTE PLUS GRAVE QUE PRÉVU — l'assistant est verrouillé hors de sa propre création

```
En nettoyant après le test, Paul a reçu 403 INTERDIT en tentant 
d'agir sur SA PROPRE mission (qu'il venait de créer). La route exige 
mission.profileId === session.profileId - or la mission appartient 
au CABINET (par construction du flux), pas à Paul.

CITATION EXACTE, à retenir : "L'assistant peut publier. Il ne peut 
ni voir, ni suivre, ni annuler. C'est plus sévère que ce que 
l'analyse statique laissait prévoir."

Nettoyage a dû être fait par accès direct base (Opus), Paul ne 
pouvant PAS le faire lui-même depuis le produit - confirme la 
gravité du blocage.
```

##### Décision — réordonnancement des 3 pistes restantes

```
✅ AUTORISÉ ET PRIORISÉ EN PREMIER (changement d'ordre par rapport à 
   la proposition d'Opus) : permettre à l'assistant de RETIRER sa 
   propre demande (élargir le garde DELETE/gestion à cabinetPostId, 
   pas seulement profileId). Raison de la priorité : être verrouillé 
   hors de sa propre création est un blocage fonctionnel dur, plus 
   grave qu'un simple manque de confort visuel. Prompt rédigé, en 
   attente d'envoi.

✅ Visibilité complète — RÉSOLU différemment de ce qui était envisagé 
   ici : pas un espace séparé "Mes recherches de remplacement" (jamais 
   construit sous ce nom), mais une carte "Couverture de mon absence" 
   directement sous la bannière violette, livrée plus tard le même 
   jour (voir section "CLÔTURE COMPLÈTE"). Plus simple que prévu.

🟡 Garde anti-doublon — toujours pertinent, encore plus nécessaire 
   maintenant que ni titulaire ni assistant ne voient facilement ce 
   que l'autre a fait.

4 commits en production aujourd'hui sur ce fil : 7b634ec, d8036a6 
(assistant), d1e0f8b, 42bbb6b (salarié).
```

---

#### 🎉 CLÔTURE COMPLÈTE — Le fil "rattachement assistant" de toute la session, résolu de bout en bout (03/08)

##### Les trois correctifs finaux, livrés ensemble (commit a1c2e66)

```
1. VISIBILITÉ — La couverture appartient au cabinet, donc 
   "mes disponibilités" (filtre profileId) ne la voyait pas. Chargée 
   désormais par le rattachement (cabinetPostId), comme le Planning 
   du titulaire. SOLUTION RETENUE, plus simple que prévu : une carte 
   "Couverture de mon absence" directement sous la bannière violette 
   (intitulé, dates, nombre de mises en relation) - PAS une nouvelle 
   section séparée comme envisagé initialement ("Mes recherches de 
   remplacement"). Plus élégant, trouvable exactement là où 
   l'utilisateur regarde après son action.

2. RETRAIT — DELETE /api/missions/[id] autorise désormais l'assistant 
   rattaché à retirer un remplacement posé sur son poste - symétrique 
   exact du droit de publier. VOLONTAIREMENT LIMITÉ AU TYPE 
   REMPLACEMENT : ne touche pas aux postes long terme du cabinet.

3. ANTI-DOUBLON — POST /api/missions refuse en 409 un remplacement 
   dont la période CHEVAUCHE (intersection, pas égalité) une annonce 
   déjà active sur le même poste, en nommant celle qui existe. 
   VOLONTAIREMENT LIMITÉ AU REMPLACEMENT : un assistanat long terme 
   et un remplacement ponctuel se chevauchent LÉGITIMEMENT - c'est le 
   cas nominal (on couvre l'absence de l'occupant du poste). Bloquer 
   ça aurait cassé le parcours qu'on venait de réparer.
```

##### Vérification complète en conditions réelles, depuis le compte de Paul

```
| Correctif | Vérification |
|---|---|
| Visibilité | Bloc "Couverture de mon absence" affiché, avec dates et "Publiée sur le poste Mathéo. Visible par les remplaçants et sur le planning du cabinet." |
| Anti-doublon | 2e annonce sur 10-30 déc (chevauchement PARTIEL, pas identique à 1-20 déc) refusée avec message nommant l'annonce existante - vérifie la vraie logique d'intersection, pas un cas trivial d'égalité |
| Retrait | Clic "Retirer" depuis le compte de Paul → succès, là où la même action renvoyait 403 hier |

Nettoyage confirmé : aucune mission de test, poste détaché, cabinet à 
ses 9 missions d'origine, 1 seul match (celui d'origine).
```

##### La boucle complète, résumée

```
"Il publie, il voit ce qu'il a publié, il suit les mises en relation 
reçues, il peut retirer sa demande — et ni lui ni le titulaire ne 
peuvent créer un doublon pour la même absence."

7 commits en production aujourd'hui sur cette seule chaîne (du 
déblocage du formulaire jusqu'au retrait).
```

##### Ce qui reste ouvert — inchangé, toujours Phase 3, aucun urgent

```
1. Champs économiques établissement (CA/Redevance absurdes pour un 
   salarié, rémunération absente)
2. MissionType : "trois types libéraux portent aujourd'hui six 
   réalités" - Vacation/CDD/CDI ne survivent pas au formulaire (feed 
   et planning réaffichent "Remplacement"). Nécessite une migration, 
   donc une décision à part - pas urgent.
```

---

### Titulaire — planning, visibilité, facturation

#### VUE LISTE, alternative au carrousel (13/08) — livré

##### Périmètre

**Desktop (`lg`, ≥ 1024 px) ET titulaire uniquement.** Sous ce seuil la bascule n'est pas
rendue — la comparaison côte à côte n'y a pas la place ; côté candidat elle n'existe pas du
tout, le geste rapide mobile-first reste son seul mode. **Les cartes restent la vue par
défaut** : la liste est un complément de comparaison, jamais un remplacement.

La bascule est placée **au bout de la barre de filtres**, alignée à droite : c'est la zone des
contrôles « comment je parcours », directement au-dessus de ce qu'elle change.

##### Un seul chemin d'enregistrement, pas deux

L'enregistrement du choix a été **extrait** de `doSwipe` dans `enregistrerChoix(mission,
direction)` — appel `POST /api/swipe` et modale de match. Le carrousel l'appelle après son
animation, la liste l'appelle directement.

Ce n'est pas de la cosmétique : dupliquer l'appel aurait fait diverger deux présentations d'un
même choix. Le score et l'appariement se calculent **côté serveur**, et aucune vue ne peut les
influencer.

##### Ce que porte chaque ligne

Auteur (badge de type + nom), intitulé, commune, dates ou durée minimale, extrait d'accroche,
et l'étiquette de compatibilité. **Les deux actions sont sur la ligne** — « Intéressé » et
« Passer » : sans elles, la liste ne serait qu'un inventaire à consulter, et il faudrait rouvrir
une fiche pour décider, ce qui la rendrait plus lente que le carrousel. Un clic sur le corps de
la ligne ouvre la fiche détaillée et enregistre la consultation, comme un tap sur une carte.

##### Le classement, et sa limite honnête

La liste classe par **compatibilité de DATES** avec l'annonce sélectionnée, décroissante.

C'est le seul signal de compatibilité disponible côté client : `/api/feed` **ne renvoie aucun
score par mission**, et le score d'affinité complet n'est calculé qu'au moment du swipe, côté
serveur. Le classement s'appuie donc sur ce que la carte affiche déjà (`computeCompatibility`),
pas sur une valeur inventée pour l'occasion.

Conséquence à connaître : **quand l'annonce sélectionnée n'a pas de date de fin** — cas d'un
assistanat — la compatibilité vaut « Dates non renseignées » pour tout le monde et le tri est
sans effet. La liste retombe alors sur l'ordre du feed.

##### La mention de transparence suit la vue

L'ordre n'est PAS le même dans les deux vues : les cartes suivent la désirabilité (abonnés,
partenaires, boost saisonnier), la liste suit la compatibilité. La ligne de transparence a donc
été dédoublée — en vue Liste elle annonce le classement par compatibilité et précise
qu'**aucun abonnement n'y entre**, contrairement aux cartes.

Garder le texte d'origine aurait affiché un ordre qui n'est plus celui présenté : la règle
d'écriture opposable (n°7) vaut aussi pour les mentions de transparence.

##### Ce qui n'a pas changé

Le score **ORDONNE**, il ne décide jamais. Aucun appariement automatique fondé sur le
classement : la liste est une autre présentation du même choix humain.

⚠️ **Portée de la vérification** : rendu, bascule, classement, repli sous 1024 px et texte de
transparence vérifiés à l'écran en production. Les deux boutons **n'ont pas été déclenchés** —
« Intéressé » engagerait une relation avec un candidat réel, « Passer » l'écarterait
définitivement du feed. Ils appellent la fonction déjà en service pour le carrousel.

---


#### BLOC-NOTE DE SUIVI SUR LA TIMELINE (12/08) — livré

##### Ce qui existait déjà, et n'était pas su

Le panneau au clic prévu par la spec du 10/07 **est construit depuis longtemps** : un
`BottomSheet` multi-étapes s'ouvre sur une brique ou une zone vide (Poser une annonce,
Modifier, Préavis, Fermer, Renommer, Voir les relations, Retirer). Ce n'est pas un survol —
et c'est le bon choix : un survol sur une timeline dense se déclencherait sans arrêt.

**`Mission.statusNote` existait, plombé de bout en bout sauf le robinet** : colonne en base,
validée en Zod par le PATCH, et déjà AFFICHÉE dans le panneau « couvert ». Aucune interface ne
l'écrivait, jamais.

La cause était mécanique, côté serveur : `statusNote` était imbriquée dans le bloc
`briqueStatus !== undefined`. **Écrire la note exigeait de changer aussi le statut du créneau.**
Le champ a donc attendu des mois un formulaire qui ne pouvait pas exister. Découplé le 12/08 —
la note se met à jour seule désormais.

Deux colonnes mortes trouvées au passage : `CabinetPost.maxSlots` mis à part, `maxCandidates`
(défaut 10) et `singleSlot` ne sont lus **nulle part** dans `src/`. La « limite de 3 matchs
actifs » de la spec du 10/07 n'existe pas et n'a jamais existé.

##### Le troisième axe de statut

Le produit portait déjà deux statuts qu'il ne fallait pas dupliquer :

| | Ce qu'il décrit |
|---|---|
| `BriqueStatus` | l'état du CRÉNEAU — et c'est lui qui donne sa couleur à la brique |
| `MatchStatus` | l'état TECHNIQUE de la mise en relation |
| **`SuiviStatut`** *(nouveau)* | **ce que l'humain a fait ou attend, hors plateforme** |

Cinq valeurs, plus l'absence de valeur par défaut : `A_RELANCER`, `APPEL_FAIT`,
`REPONSE_ATTENDUE`, `ECHANGE_HORS_PLATEFORME`, `SANS_SUITE`.

**« Contrat édité » a été écarté**, alors qu'il figurait dans la demande. Le produit connaît
déjà l'état réel d'un contrat (`MatchStatus`, routes de signature) : un drapeau manuel en
parallèle finirait par le contredire dès que quelqu'un oublie de le remettre à jour. C'est la
famille de défaut la plus coûteuse de ce produit — « l'écran affirme ce qu'il n'a pas
vérifié ». Un cran de ce genre doit être DÉRIVÉ de l'état réel, jamais saisi.

**Règle de composition qui en découle** : n'entre dans cet enum que ce que la plateforme ne
peut pas observer seule.

##### Où vit la note — et pourquoi la zone non couverte a fallu traiter à part

Une brique est une `Mission`. **Une zone non couverte n'est aucun objet en base** : c'est un
intervalle calculé entre deux briques. Rien à quoi accrocher une note.

L'accrocher à un triplet (poste + début + fin) l'aurait rendue orpheline au premier décalage
de dates — ce qui arrive réellement (bug B9, dates d'absence modifiées). Le suivi des trous est
donc porté par le **poste**, seul support stable :

```
Mission     .suiviStatut    (SuiviStatut?)   ← la brique
            .suiviUpdatedAt                     date PROPRE : savoir quand on a appelé n'a
            .statusNote      (200 car.)          rien à voir avec le dernier changement de créneau
CabinetPost .suiviNote       (500 car.)       ← le poste, donc les trous
            .suiviUpdatedAt
```

Pas de niveau `Match` séparé : 0 mise en relation en base et une mission couverte n'en affiche
qu'une. Un troisième niveau maintenant reviendrait à construire pour un cas absent.

##### Restitution sur la timeline

Une **pastille de 6 px superposée en coin**, en position absolue, jamais dans le flux — et
**aucun changement de couleur** : la couleur appartient à `briqueStatus`, un second code
chromatique rendrait les deux illisibles. Seul `A_RELANCER` reçoit un accent distinct, c'est le
seul état qui appelle une action.

La pastille **n'agrandit pas la brique**, contrainte explicite : une brique de 47 px a déjà
disparu sous une autre faute de place (défaut 3 du 03/08 — un recrutement actif invisible en
production). Appliqué desktop et mobile.

Migration additive appliquée à la main via `prisma db execute --url $DIRECT_URL` : Vercel ne
joue pas `migrate deploy`.

---

#### LISTE NOMINATIVE DES INTÉRÊTS REÇUS (13/08) — livré

##### Ce que le compteur savait, et ce qu'il taisait

Le badge ⏳ d'une annonce affichait « N candidatures en attente » — un `groupBy` sur les swipes
RIGHT reçus (`layout.tsx:93-100`), moins les relations confirmées. Il savait dire **3**, jamais
**qui**. Et il menait au fil, filtré sur l'annonce.

##### Le badge ouvre désormais la liste

Même motif de repli inline que le partage, déjà en place dans `ActiveAnnoncesList` : pas de
nouvel écran, la liste s'ouvre dans la ligne de l'annonce concernée. Chaque entrée porte **le
nom, le type, l'ancienneté du geste et l'accroche** quand elle existe.

Source : `GET /api/missions/[id]/interesses`, **réservée au propriétaire de l'annonce**
(403 sinon), déjà créée pour la bande « personnes signalées ». Elle exclut les personnes déjà
en relation — atteignables par les écrans habituels.

##### La distinction que le compteur écrasait

| Situation | Ce que la ligne propose |
|---|---|
| Recherche publiée | « Se prononcer dans le fil → » — la personne y figure, on peut décider |
| Aucune recherche publiée | « Pas encore de recherche publiée — vous ne pouvez pas encore vous prononcer » |

Le badge renvoyait auparavant tout le monde vers le fil, **qui liste des ANNONCES** : une
personne sans publication n'y apparaît jamais. Le compteur promettait donc une action
impossible pour une partie de ce qu'il comptait — mesuré, 2 des 8 swipes RIGHT.

##### Vérifié à l'écran, en production

Annonce « Kiné à Pointe-Noire : 3 postes », badge ⏳ 2 → deux lignes, une de chaque nature :
**John Doe** (il y a 6 jours, sans recherche publiée) et **Julien MORISOT** (il y a 9 jours,
« Se prononcer dans le fil → »).

##### Ce qui n'est PAS construit

**Répondre depuis cette liste.** La tâche s'arrête à la visibilité : créer une mise en relation
sans annonce en face bute sur `Match.missionBId` et sur `@@unique([profileAId, profileBId])`
— une seule relation par paire de personnes, tous types confondus. Contrainte de schéma à
trancher avant, chantier séparé.

Ni profil navigable, ni exposition permanente : ces lignes n'existent que pour le propriétaire
de l'annonce, et seulement parce que ces personnes ont swipé **cette annonce précise**.

---

#### SIGNALER MON INTÉRÊT — rendre lisible un geste qui existait déjà (13/08) — livré

##### Le geste n'a pas été créé, il a été nommé

Un visiteur sans recherche publiée **pouvait déjà** manifester son intérêt : la fiche porte
Passer / Intéressé, le swipe RIGHT est enregistré même sans mission de son côté, et le cabinet
le compte — `layout.tsx:93-100` agrège les swipes RIGHT par annonce en « N candidatures en
attente ».

Construire un second signal aurait fait doublon avec le premier, en plus faible. Ce qui
manquait était la **lisibilité, des deux côtés**.

##### Côté visiteur — le même geste, deux portées

Le drapeau `relation.aPublieUneRecherche` (route card, `count` indexé borné à 1) distingue les
deux situations. Sans recherche publiée, « Intéressé » devient **« Signaler mon intérêt »**,
suivi de la portée réelle : le cabinet verra son nom pour **cette annonce et aucune autre**,
son profil n'est publié nulle part, et une mise en relation suppose une recherche publiée.

Taire cette différence laissait croire à une réciprocité impossible — le cabinet n'a rien à
swiper en face (règle de méthode n°7).

##### Côté cabinet — l'angle mort mesuré

Le badge ⏳ mène au feed, **qui liste des ANNONCES**. Un candidat sans publication n'y figure
jamais : le compteur annonçait des intérêts inatteignables. **Mesuré le 13/08 : 2 des 8 swipes
RIGHT** venaient de personnes sans recherche active.

`GET /api/missions/[id]/interesses` — réservée au **propriétaire de l'annonce** (403 sinon) —
liste les swipes RIGHT reçus, en excluant les personnes déjà en relation (atteignables par les
écrans habituels). Une bande repliée, au-dessus du carrousel de l'annonce sélectionnée, ne
montre **que celles sans recherche publiée**, avec ce qui est possible ou non.

##### Ce que ce n'est pas

**Ni profil navigable, ni feed de profils sans annonce** — décision de positionnement du 13/08
respectée. Chaque ligne résulte d'un **geste explicite sur cette annonce précise** et n'existe
que là. Aucune visibilité permanente, aucune disponibilité implicite exposée.

Aucune table ajoutée : le signal reste le `Swipe` existant.

##### Vérifié à l'écran, sur un cas réel de production

Annonce « Kiné à Pointe-Noire : 3 postes » — la bande affiche « 1 personne s'est signalée sur
cette annonce · sans recherche publiée — invisible dans le fil », dépliée sur John Doe et son
accroche.

⚠️ **Portée** : le rendu et le classement sont vérifiés ; le bouton visiteur n'a pas été
déclenché — il écrirait un swipe au nom d'un compte tiers.

##### Reste ambigu, non traité

Le libellé « candidatures en attente » compte **ensemble** les personnes atteignables et celles
qui ne le sont pas. La bande corrige l'effet, pas la cause : distinguer les deux dans le badge
serait un choix d'affichage à trancher.

---

#### EMAIL DE CONSULTATION — ce que le lien peut et ne peut pas faire (13/08)

##### Le constat, et ce qu'il n'était pas

Signalé sur capture : l'email « Un remplaçant vient de consulter votre annonce » proposait
« Voir mes annonces », qui ramène le cabinet à son propre espace — pas au visiteur.

Vérifié dans `api/missions/[id]/card/route.ts` : **le visiteur est TOUJOURS identifié.**
L'email part d'une session authentifiée, `swiperId` est connu. Le lien direct existe déjà et
fonctionne — `/annonce/<id>` avec le libellé « Voir sa recherche → » — **à une condition** :
que le visiteur ait une annonce active.

##### Le vrai obstacle : identifié ne veut pas dire atteignable

Un visiteur qui n'a rien publié est **hors d'atteinte**, et pas par oubli d'un lien :

- **Aucune page de profil n'existe** dans le produit. La seule page publique d'une personne est
  `/annonce/[id]` — une ANNONCE, pas un profil.
- **Le feed interroge les missions, jamais les profils** (`api/feed`, `include: { profile }` sur
  une requête de missions). Sans publication, la personne n'apparaît nulle part, ne peut être
  ni swipée ni appariée.

Il n'y a donc littéralement rien vers quoi pointer. **Le lien de repli était le seul honnête.**

**Mesuré en base le 13/08 : 9 visiteurs distincts ont déclenché cet email, 5 n'ont aucune
annonce active.** Le repli n'est pas un cas marginal, c'est la majorité.

##### Ce qui a changé — le texte, pas le lien

Le défaut n'était pas la destination mais la **promesse**. L'email nommait un événement précis
et offrait un bouton qui laissait croire à une action possible ; le lecteur cliquait et
atterrissait chez lui, sans savoir pourquoi.

- Quand le visiteur n'a rien publié, l'email le dit : « Cette personne n'a pas encore publié de
  recherche : il n'est donc pas possible de la contacter ni de se positionner pour l'instant.
  Elle apparaîtra parmi les profils à consulter dès qu'elle en publiera une. »
- Le libellé de repli annonçait **« Voir mes annonces » alors que le lien mène au Planning**,
  qui n'est pas une liste d'annonces. Il nomme désormais sa destination réelle — « Voir mon
  planning » côté cabinet, « Voir mes disponibilités » côté candidat.

Le cas nominal est inchangé : visiteur ayant publié → lien direct vers sa recherche.

##### Piste non prise

Rendre ces visiteurs atteignables demanderait soit une **page de profil**, soit l'entrée des
profils sans annonce dans le feed. Les deux touchent au principe « le feed présente des
annonces, pas des personnes » et dépassent un correctif d'email.

---

#### INVITER QUELQU'UN SANS COMPTE À REPRENDRE UN POSTE (13/08) — livré

##### Le cul-de-sac

Depuis le Planning, « + Rattacher un compte assistant » appelle `/api/cabinet-posts/[id]/link`,
qui exige un compte **déjà existant** de type ASSISTANT. Sans compte, la réponse était
« Aucun compte trouvé pour cet email » — et le parcours s'arrêtait là. Aucun chemin ne partait
de cette erreur.

##### Ce qui existait sans interface

La route `POST /api/cabinet-posts/[id]/invite` était **complète depuis longtemps** : création
d'une `PosteInvitation` (token + expiration à 7 jours), email nommant le cabinet et le poste,
et rattachement automatique à la finalisation de l'inscription via `?inviteToken=`
(`profiles/route.ts:75`). **Aucun fichier `.tsx` ne l'appelait.**

Les deux routes étaient même conçues comme complémentaires : `/invite` refuse en 409 un email
déjà inscrit en renvoyant vers « Rattacher un compte assistant ». Chacune pointait vers
l'autre ; l'interface n'en connaissait qu'une.

Même motif que `statusNote` (section 200) : moitié serveur livrée, moitié interface jamais.

##### Ce qui a changé

Les deux chemins s'enchaînent dans `PostAssistantLink` :

- **404 sur `/link`** (aucun compte) → ce n'est plus une erreur mais une proposition :
  « Aucun compte Soignect pour cet email. Vous pouvez l'inviter à en créer un et à reprendre la
  gestion de « *nom du poste* ». » avec **Corriger l'email** / **Inviter par email**. L'email
  déjà saisi est réutilisé — rien à retaper.
- **409 sur `/invite`** (un compte existe finalement) → retour au rattachement.

##### L'écran d'après ne ment pas

Après envoi : « **Invitation envoyée** — *email* va recevoir un lien pour créer son compte. Le
rattachement à « *poste* » se fera automatiquement quand elle ou il aura terminé son
inscription — rien à refaire de votre côté. »

Le rattachement **n'est pas encore fait** à cet instant, et l'écran le dit. Annoncer un poste
rattaché aurait été exactement le défaut que la règle 7 vise.

##### Vérification

Chaîne complète jouée en production sur le poste « Mathéo », avec une adresse en `.invalid`
(TLD réservé, non routable — aucune personne réelle destinataire) : 404 → proposition nommant
le poste → envoi → `PosteInvitation` créée en base (PENDING, expiration à 7 jours) → écran de
confirmation. Ligne d'essai supprimée, 0 invitation restante.

---

#### RELANCES EN ATTENTE — vue agrégée tous postes (13/08) — livré

##### Le manque

Le bloc-note de suivi (section 200) n'exposait ses statuts que par une **pastille de 6 px** en
coin de brique. Repérer « qu'est-ce qui attend une action de ma part » imposait de parcourir la
timeline visuellement, poste par poste — la donnée existait, l'interface ne la rassemblait pas.

##### Emplacement

Une bande **sous le bandeau d'alerte du Planning**, dans la même zone « ce qui appelle une
action » : l'alerte dit ce que le CALENDRIER réclame (postes non couverts), cette bande ce que
le SUIVI réclame.

**Repliée par défaut** — elle informe sans repousser la timeline, qui reste l'objet de l'écran.
Le titre replié porte déjà l'essentiel : un compteur « N à recontacter » en corail, et le total
suivi tous postes confondus. **Elle ne s'affiche pas du tout s'il n'y a rien à montrer** : un
bandeau permanent à zéro apprend à être ignoré.

##### Aucune requête ajoutée

`planning/page.tsx` charge déjà tous les postes du cabinet avec leurs missions
(`include`, pas `select`) : `suiviStatut`, `statusNote` et `suiviNote` arrivent avec. La vue
n'est qu'une **lecture transverse de ce qui est déjà en mémoire** — dérivation client, zéro
appel réseau, aucune logique de feed ou de tray dupliquée.

##### Trois groupes, une seule hiérarchie d'action

| Groupe | Contenu | Traitement |
|---|---|---|
| **À recontacter** | `A_RELANCER` (clé inchangée) | en tête, bordure et fond corail — même accent que la pastille sur la timeline |
| **Autres suivis** | les 4 autres statuts | second, neutre |
| **Notes de poste** | `CabinetPost.suiviNote` | troisième — ces notes n'ont pas de statut, elles couvrent les zones non couvertes |

##### Retour à la brique

Un clic sur une ligne **rouvre exactement le panneau du clic sur la timeline**
(`setPanel({ type: "covered", mission, post })`), plutôt que de faire défiler jusqu'à elle.
Plus direct, et surtout : aucune duplication, c'est le même `Panel`. Une note de poste ouvre le
panneau du poste.

Vérifié à l'écran en production : bande repliée puis dépliée, groupes dans l'ordre, pastilles
de la timeline concordant avec le contenu de la bande.

---

#### AUDIT CHAÎNE — Complément : 3e défaut découvert, plus grave que les deux autres (03/08)

##### Réponse définitive à la question centrale : NON, sur les deux vues

```
Confirmé par mesure DOM comparative sur la MEME URL, deux sessions 
reelles (Paul/ASSISTANT vs jcdubien/TITULAIRE) :
| | Paul (ASSISTANT) | jcdubien (TITULAIRE) |
|---|---|---|
| champs date | 0 | 2 |
| description | 0 | 1 |
Preuve la plus propre possible du bug formulaire (fix 1, deja 
autorise, confirmation maintenue).
```

##### 🔴 DÉFAUT 3 — NOUVEAU, découvert en creusant, plus grave que prévu

```
La brique de decembre EST bien creee et bien rattachee cote titulaire 
(donnees justes, requete juste) - mais elle est TOTALEMENT INVISIBLE 
VISUELLEMENT quand une autre carte occupe la meme ligne/periode.

Mesure precise : brique "TEST audit" (dec.) x=697 largeur=47px, carte 
"3 postes" (ouverte) x=470 largeur=1280px - MEME ligne, MEME hauteur, 
plages imbriquees, AUCUN z-index sur aucune des deux. La plus large, 
peinte en second, recouvre integralement la plus etroite. Seul 
l'arbre d'accessibilite prouvait l'existence de la brique cachee - 
visuellement, rien ne la trahissait (juste un aplat ambre uniforme).

GRAVITÉ RECLASSÉE : ce n'est PAS un defaut specifique au parcours 
assistant - c'est un defaut de rendu GENERAL du Planning, qui peut 
cacher silencieusement n'importe quelle donnee a n'importe quel 
titulaire des que deux elements se chevauchent sur une meme ligne de 
poste. Plus grave que les defauts 1 et 2 combines, car il touche 
potentiellement TOUS les titulaires actuels, pas seulement le 
scenario assistant en cours d'audit.
```

##### Mise à jour de l'ordre de priorité

```
1. 🔴 Fix z-index/chevauchement Planning (NOUVEAU, priorite la plus 
   haute - touche tous les titulaires silencieusement)
2. Fix 1 initial (débloquer formulaire couverture assistant) - 
   confirmé, autorisé, prompt prêt
3. Clarification rattachement automatique (garde jamais franchi en 
   prod) - Paul existant rend ce test maintenant possible
4. Fix "Mes recherches de remplacement" côté assistant - proposition 
   à valider par Jean-Charles avant envoi
5. Garde anti-doublon (poste "Mathéo" est passé de 2 à 3 missions 
   PENDANT le test lui-même - accumulation confirmée en direct)
```

##### ✅ LIVRÉ ET VÉRIFIÉ (03/08, commit f492ccd)

```
Preuve avant/après exacte sur le cas mesuré :
| | avant | après |
|---|---|---|
| "3 postes" (ouverte, 1280px) | y=292 h=35 | y=298 h=20 |
| "TEST" (décembre, 47px) | y=292 h=35 -> invisible | y=320 h=20 -> visible |

🔴 IMPACT PRODUCTION RÉEL CONFIRMÉ (pas théorique) : Cabinet des 
ravines, poste "Assistant 1" - une occupation ouverte SANS DATE DE 
FIN (01/01/2026) recouvrait "Rempla septembre Pointe à Pitre" 
(07/09->25/09/2026) - UN RECRUTEMENT ACTIF, invisible pour ce 
cabinet jusqu'à ce correctif. Confirme que la reclassification en 
priorité maximale était justifiée - ce n'était pas un risque futur, 
c'était déjà en train de se produire.

Second cas trouvé (siège titulaire JC, deux annonces 2025 qui se 
chevauchent) - sans consequence, dates passées.

MÉCANISME AGGRAVANT IDENTIFIÉ (à retenir comme point de vigilance 
général) : une période SANS DATE DE FIN s'étale jusqu'au bord droit 
et recouvre tout ce qui vient après elle sur la même ligne. Toute 
future feature affichant des plages temporelles sur une ligne 
partagée doit anticiper le chevauchement dès la conception.

FIX : placement glouton en sous-lignes (assignLanes) - chaque brique 
prend la première sous-ligne libre à sa date de début, la hauteur de 
la ligne du poste grandit d'autant. Appliqué à desktop 
(TimelineRow/MissionBrick) ET mobile (MobilePostCard) - bug 
identique trouvé indépendamment côté mobile (positionnement en 
pourcentages), corrigé sans qu'on ait eu à le redemander séparément.

Non-régression vérifiée : sans chevauchement, une seule sous-ligne, 
hauteur inchangée - testé sur 5 scénarios dont 2 tirés de vraies 
données de production. Les fonds ("Présence", zones "non couvert") 
ne concurrencent aucune brique, ils la portent.

⚠️ RÉSERVE EN COURS : rendu mobile vérifié à la compilation 
uniquement, pas encore à l'écran - demande faite de le vérifier 
visuellement (fenêtre étroite + cas de chevauchement recréé), 
compte-rendu attendu.
```

##### Statut

```
✅ LIVRÉ ET VÉRIFIÉ (desktop). 🟡 Vérification visuelle mobile en 
cours. 🟡 Fix 1 (formulaire) confirmé, prompt déjà rédigé 
précédemment. 🟡 Clarification rattachement auto toujours en 
attente. 🟡 Fix "Mes recherches de remplacement" en attente de 
validation JC.
```

---

#### 🔴 PAYWALL RÉAPPARU — Root cause trouvée et corrigée (03/08, en continu)

##### Le bug réel

```
isFounding existait déjà (100% désirabilité) mais hasPremiumAccess 
ne le consultait JAMAIS. Résultat : le compte fondateur de 
Jean-Charles a basculé SILENCIEUSEMENT en mode facturation le 1er 
août - quatorze jours après la signature d'un contrat le 18/07 
(billingTriggeredAt), sans que isFounding n'intervienne pour 
l'exempter.

FIX (commit 966389e) :
if (!(await isFreeAccessMode())) return false;   // le mode global reste souverain
if (input?.isFounding) return true;              // exemption de la bascule individuelle SEULEMENT

L'exemption ne porte QUE sur la bascule individuelle (grâce/
facturation par compte) - PAS sur le mode global freeAccessMode. Si 
freeAccessMode passe à false un jour, le compte fondateur redevient 
soumis aux mêmes règles que les autres, SAUF décision contraire 
explicite (voir ci-dessous).
```

##### Vérification avant push — 6 scénarios, 1 seul change

```
| Cas | Avant | Après |
|---|---|---|
| Fondateur, contrat signé 18/07 | 🚧 mur | ✅ accès |
| Cabinet lambda, aucun contrat | ✅ | ✅ |
| Cabinet lambda, grâce écoulée | 🚧 | 🚧 |
| Cabinet lambda, grâce en cours | ✅ | ✅ |
| Fondateur, après fin du mode gratuit | 🚧 | 🚧 |
| Abonné payant | ✅ | ✅ |

Un seul cas change - exactement celui de Jean-Charles. Les 4 murs 
concernés confirmés exhaustivement : fiche de mise en relation, feed 
/annonces (bouton "Envoyer un contrat"), contrat-info, génération PDF.
```

##### ✅ Deux disciplines saluées

```
1. PAS d'exemption perpétuelle décidée seul - "ouvrir un Premium 
   perpétuel aux fondateurs aurait été une décision commerciale 
   déguisée en correctif". Signalé comme "une ligne à déplacer" si 
   Jean-Charles veut l'inverse - pas décidé à sa place.
2. billingTriggeredAt NON effacé - "la facturation a été 
   réellement déclenchée, c'est un fait comptable, et l'effacer 
   aurait réécrit l'histoire pour masquer un symptôme. L'exemption 
   suffit." Intégrité des données historiques préservée.
```

##### 🆕 DÉCOUVERTE IMPORTANTE — la bascule en facturation est silencieuse pour TOUT futur cabinet

```
"Le mécanisme a fonctionné comme prévu, mais [...] Ton compte a 
basculé le 1er août en silence. Quand la bêta grandira, chaque 
cabinet qui signera son premier contrat vivra la même surprise 
quatorze jours plus tard. Un email à la bascule, ou au moins à 
l'entrée dans la grâce, éviterait que le premier signal soit un mur."

CE N'EST PAS SPÉCIFIQUE AU CAS FONDATEUR - c'est un vrai gap produit 
qui touchera CHAQUE futur cabinet payant. À traiter avant que la 
bêta ne grandisse réellement.
```

##### ✅ DÉCISION COMMERCIALE PRISE (03/08) : le fondateur reste gratuit, inconditionnellement

```
Jean-Charles : "fondateur devra rester gratuit" - décision claire, 
l'exemption doit devenir INCONDITIONNELLE (pas seulement pendant 
freeAccessMode). 

Opus vérifie AVANT d'implémenter qui porte ce drapeau et qui peut 
l'accorder ("ça devient un engagement commercial") - bonne 
prudence maintenue même face à une décision claire, pas d'exécution 
aveugle d'une directive business sans en comprendre le mécanisme 
technique sous-jacent d'abord.
```

##### Non vérifié à l'écran

```
Navigateur resté sur session Hopital beauperthuy. Reconnexion en 
jcdubien nécessaire pour confirmer visuellement la disparition des 
murs sur la fiche du match avec Julien et sur le tray.
```

##### Statut

```
🟡 Fix du bug racine livré et vérifié par requête. Décision 
d'exemption inconditionnelle en cours d'implémentation (investigation 
prudente en cours). 

🟢 NOUVEAU CHANTIER IDENTIFIÉ, VOLONTAIREMENT REPORTÉ (03/08) : email/
notification à l'entrée en période de grâce pour tout futur cabinet - 
pas de prompt rédigé, GARDÉ POUR LA PROCHAINE SESSION. Pas urgent 
tant que la bêta reste petite (peu de cabinets qui signent leur 
premier contrat en ce moment).
```

---

#### AUDIT PRODUCTION — 27/07 (réalisé en session live, données vérifiées)

##### Méthode

```
Audit mené directement dans la session Jean-Charles sur 
soignect.vercel.app (prod), pages /missions/create, /annonces, 
/planning, /matches, /compte. Mesures DOM réelles, pas 
d'appréciation de mémoire.

NON AUDITÉ : parcours candidat en conditions réelles (nécessiterait 
une session candidat ouverte par JC — Claude ne saisit jamais 
d'identifiants) ; rendu mobile réel (l'outil ne redimensionne pas 
fidèlement le viewport).
```

##### Ce qui tient debout

```
Tous les parcours en place et fonctionnels. La refonte texte libre 
+ assistance IA est DÉJÀ EN PRODUCTION et bien exécutée :
- Placeholder pédagogique reprenant exactement les champs extraits 
  des vraies annonces Facebook (rétro, CA, logement, voiture, 
  demi-journées)
- 3 boutons présents : Analyser le texte / Aide à la rédaction / 
  Optimiser mon annonce
- Repli manuel conservé ("Vérifier / compléter les champs à la main")
- Préfixe "Je propose…" corrigé côté cabinet
Le /missions/create qui redirigeait vers /login était une course de 
session au chargement, pas un bug — non reproduit.
```

##### Findings

```
1. 🔴 INCOHÉRENCE /annonces — "Aucun candidat à afficher pour 
   l'instant" affiché ALORS QUE la section "DERNIÈRES ANNONCES 
   CONSULTÉES" juste au-dessus liste 2 candidats réels ("Je cherche 
   un poste d assistant", "ASSISTANT RECHERCHE UN POSTE", toute la 
   Guadeloupe). Probablement correct logiquement (déjà swipés donc 
   exclus du feed) mais se lit comme un bug — et c'est l'écran où 
   JC vient vérifier si sa campagne a produit quelque chose.

2. 🔴 DESKTOP EN COULOIR — mesure DOM : viewport 1280px, colonne de 
   contenu 430px sur /missions/create. Pattern général de l'app 
   (seul le Planning y échappe, tabulaire par nature). Contredit le 
   principe desktop-first titulaire (côté payant). La proposition 
   deux colonnes de JC n'est pas un confort mais le correctif d'un 
   problème systémique.

3. 🟠 "Dates bloquées" (mission INDISPONIBLE) apparaît dans 
   "Dernières annonces consultées" — erreur de catégorie, une 
   indisponibilité n'est pas une annonce consultable.

4. 🟠 VOCABULAIRE À TROIS TÊTES pour une seule notion : navigation 
   "Relations" / titre de page "Mes mises en relation" / tray "VOS 
   MISES EN RELATION" + "VOS CHOIX" / route /matches. Charge mentale 
   gratuite pour un produit dont la promesse est la simplicité.

5. 🟡 Typographie : "en toute liberté— dates" (espace manquante 
   avant le tiret cadratin) sur /missions/create.

NON-FINDING (vérifié, pas un bug) : la nav "Relations" pointe bien 
vers /matches. Le 404 sur /relations venait d'une URL devinée par 
Claude, pas d'un lien cassé de l'app.

CORRECTION JC (27/07) : CA et rétrocession NON obligatoires — 
conseillés seulement. Cohérent avec le terrain (1 annonce sur 5 
publie son CA). Les rendre bloquants ferait fuir des titulaires. 
À encourager via le bouton "Optimiser mon annonce" plutôt qu'à 
imposer.
```

##### Observation notable

```
2 candidats assistants sont maintenant présents en base, alors que 
le 24/07 Claude Code n'en trouvait AUCUN d'actif. Quelque chose a 
bougé — à vérifier si ce sont de vrais utilisateurs (effet de la 
communication de JC) ou des comptes de test.
```

---

### Salarié et établissement recruteur

#### AUDIT 4 PARCOURS — Résultat pour le salarié/recruteur (03/08)

##### Méthode

```
Refus de créer des comptes de test (limite tenue par Opus) - 
recherche des comptes reels existants a la place. Les 4 parcours ont 
deja un compte reel en base :
- Remplacant : Julien MORISOT (2 disponibilites)
- Assistant : Paul (0 mission)
- Titulaire : Jean-Charles DUBIEN (9 missions, 5 postes)
- Salarie/recruteur : Hopital beauperthuy (0 mission, JAMAIS UTILISE)
```

##### 🔴 DÉCOUVERTE CRITIQUE — Le parcours salarié est fonctionnellement mort, pas juste peu testé

```
Le feed est aveugle DANS LES DEUX SENS :
- api/feed/route.ts:70 exige ouvertSalariat=true chez le candidat 
  pour qu'un etablissement le voie -> 0 profil sur 8 candidats a 
  coche cette option
- Symetriquement, un candidat non-opte ne voit jamais les annonces 
  d'un etablissement

CAUSE RACINE : ouvertSalariat n'est ecrit QUE depuis le formulaire de 
CREATION d'une disponibilite (missions/route.ts:256). Ni la page 
Compte, ni l'edition d'une recherche existante ne l'exposent. Les 2 
candidats deja inscrits ne peuvent PAS l'activer sans tout republier 
depuis zero.

Résultat : l'établissement ne voit personne, personne ne le voit. 
Mur invisible, pas un manque d'usage.
```

##### Redondances trouvées (exactement ce que demandait l'audit de simplification)

```
1. DEUX SOURCES DE VÉRITÉ POUR "EMPLOYEUR" : Profile.isEmployeur 
   vaut false sur le seul compte STRUCTURE, pendant que lib/auth.ts 
   recalcule isEmployeur = isEmployeur || titulaireKind === 
   "STRUCTURE". Le flag legacy survit sans jamais etre ecrit - deux 
   notions pour un seul concept.

2. VACATION/CDD/CDI NE SONT QUE DES ÉTIQUETTES : missions/create:104 
   renomme l'affichage mais la base ne connait que REMPLACEMENT | 
   ASSISTANAT | COLLABORATION. Un CDI est stocke comme "collaboration 
   liberale" - et TOUT ce qui lit missionType en aval (ponderation du 
   score, modele de contrat, planning) applique une logique liberale 
   a un poste salarie. Pas cosmetique - potentiellement faux a chaque 
   calcul downstream.
```

##### Ce qui fonctionne bien — confirmation

```
✅ Le chemin contrat salarié est propre : match/[id]/contrat/page.tsx:155 
intercepte isSalariat AVANT le mur Premium, explique clairement que 
le contrat releve de l'etablissement, offre 2 sorties propres (ouvrir 
la conversation, ou revenir). Confirme que la decision "Cas A" 
(section historique) etait bien implementee.

⚠️ Point mineur trouvé, pas codé sans accord : sur /match/[id], un 
établissement non-Premium voit un CTA "réservé aux abonnés Premium" 
pour le PDF de contrat — alors qu'en isSalariat=true, ce PDF n'a 
JAMAIS de sens (contrat hors plateforme). Vend un accès Premium à un 
document qui ne sera jamais livré.
```

##### Décisions prises (03/08)

```
1. ✅ Fix formulaire assistant — deja autorise precedemment, rien de 
   nouveau
2. ✅ AUTORISÉ — rendre ouvertSalariat modifiable depuis le Compte 
   (débloque tout le parcours salarié d'un coup, priorité haute)
3. ⚪ NON TRANCHÉ — vrai MissionType dédié au salariat plutôt que des 
   étiquettes. Même famille de question que la vision chercheur/
   pourvoyeur (Phase 3+) : touche le modèle de données au-delà du 
   cosmétique. PAS une décision à prendre à la légère - à documenter 
   pour une vraie session dédiée, pas un prompt rapide.
4. ✅ AUTORISÉ — retirer le CTA Premium/PDF quand isSalariat=true, 
   correction simple et sans ambiguïté (le PDF n'a jamais de sens 
   dans ce cas)
```

##### ✅ LIVRÉ ET VÉRIFIÉ EN CONDITIONS RÉELLES (03/08, commit d1e0f8b)

```
Réglage ouvertSalariat placé dans sa propre section de "Mon compte" 
(pas parmi les notifications - c'est une préférence de recherche, 
décide ce qu'on voit ET qui nous voit) :

"TYPE DE POSTES RECHERCHÉS - 💼 Je suis aussi ouvert·e aux postes 
salariés. CDD, CDI, stage, vacation. Vous verrez alors les offres 
des établissements (EHPAD, clinique, SSR…) et ils vous verront. Sans 
cette option, vous ne voyez que les cabinets libéraux."

Libellé bidirectionnel délibéré - répond exactement à l'angle mort 
identifié (personne ne pouvait deviner l'invisibilité réciproque).

VÉRIFICATION : requête EXACTE du feed rejouée contre la base réelle, 
en basculant uniquement le réglage, sans republier :
| | Feed établissement | Julien voit les établissements |
|---|---|---|
| Avant | 0 candidat | non |
| Après bascule seule | 2 candidats (dispos de Julien) | oui |
| Restauré | 0 candidat | non |

Déblocage confirmé immédiat et symétrique, sans republication 
nécessaire. Julien remis à false après test (activation réelle = 
décision d'usage, pas effet de bord d'audit).
```

##### Question ouverte — comment inciter à activer le réglage (pas encore résolue)

```
Le réglage est accessible mais rien n'incite à le trouver. Les 2 
candidats existants restent à false - le parcours salarié reste vide 
tant qu'ils ne cochent pas eux-mêmes.

DEUX OPTIONS ENVISAGÉES :
(a) Invitation explicite (ex: à l'inscription, ou quand le feed se 
    vide)
(b) Inverser la valeur par défaut (true par défaut)

DÉCISION (03/08) : (a), PAS (b). Inverser le défaut risquerait de 
proposer du CDI/CDD à quelqu'un venu spécifiquement pour du 
remplacement libéral - contredit un principe de fond du projet 
(ne jamais pousser silencieusement les gens vers autre chose que ce 
qu'ils sont venus chercher). Meilleur moment identifié pour 
l'invitation : à L'INSCRIPTION elle-même (question simple posée 
explicitement), plutôt qu'un nudge après coup quand le feed se vide 
- plus honnête, évite l'impression de vouloir faire changer d'avis 
quelqu'un qui a déjà choisi.

Pas encore transformé en prompt - à faire quand le parcours 
d'inscription sera retouché, pas une urgence isolée.
```

##### Reste ouvert de cet audit

```
- Formulaire de couverture assistant (bloquant, certain, déjà 
  autorisé, prompt prêt)
- MissionType dédié au salariat vs étiquettes sur types libéraux 
  (non tranché, nécessite une vraie session dédiée)
```

---

#### AUDIT FORMULAIRE SALARIÉ — Le vocabulaire libéral traverse tout (03/08)

##### Constat, sur le vrai formulaire, sans rien publier

```
Ce qui FONCTIONNE : habillage employeur réel et soigné - "Ouvrir un 
poste", types Vacation/CDD/CDI avec sous-titres, "Commune de 
l'établissement", placeholder d'intitulé adapté. Champs de dates 
apparaissent correctement au choix de Vacation.

Ce qui CASSE - le vocabulaire libéral traverse le formulaire :
| Champ affiché à l'établissement | Problème |
|---|---|
| "CA mensuel estimé €" | Un salarié n'a pas de chiffre d'affaires |
| "Redevance versée au cabinet %" | Libellé adapté mais DE TRAVERS - un établissement verse un salaire, pas une redevance à un cabinet |
| Placeholder du texte libre | Exemple montré = celui d'un cabinet libéral ("Rétro 25%, CA ~8000€/mois") - non-sens pour un hôpital |
| Rémunération | ABSENTE - l'info la plus importante d'une offre salariée (brut mensuel, grille, échelon) n'est demandée NULLE PART |

Bloc de dates intitulé "Période de remplacement" pour une Vacation - 
terminologie incorrecte aussi.
```

##### Élévation de priorité

```
Ce constat transforme une preoccupation architecturale abstraite 
(score/contrat/planning appliquent une logique liberale a du 
salariat, deja documentee) en un probleme d'EXPERIENCE UTILISATEUR 
PUBLIQUEMENT INCOHERENT pour toute une categorie de recruteurs. Un 
vrai etablissement qui tenterait de publier aujourd'hui verrait un 
formulaire qui semble casse, pas juste imparfait.

Reste en Phase 3 (vrai chantier, pas un correctif de 5 minutes - 
touche le modele de donnees MissionType), mais son urgence relative 
vient de monter suite a cette demonstration concrete.
```

##### Décision sur la vérification finale (feed/matching en conditions réelles)

```
Compte Hopital beauperthuy porte une adresse email de VRAIE CPTS, 
pas un compte de test au nom de Jean-Charles. Opus a refusé de 
publier une offre (même temporaire, même étiquetée TEST) sans accord 
explicite - bonne discipline, le risque réputationnel réel dépasse 
le cadre d'un audit.

DÉCISION (03/08) : option 3 retenue — ON S'ARRÊTE LÀ pour ce compte. 
Le mécanisme de déblocage (ouvertSalariat) a déjà été vérifié 
rigoureusement avec de vraies données (rapport précédent, requête 
feed rejouée avant/après/restauré sur le compte de Julien) — pas 
besoin de répéter la démonstration sur un compte réel d'institution 
pour la consolider davantage.
```

##### Statut

```
✅ Audit du parcours 4 (salarié/recruteur) considéré SUFFISANT pour 
conclure : inscription ✅, formulaire audité en détail (fonctionne 
partiellement, vocabulaire à corriger), contrat ✅ (déjà vérifié 
propre), feed/matching mécaniquement prouvé débloqué (via Julien). 
Aucune action supplémentaire requise sur ce compte.
```

##### ⏸️ SESSION INTERROMPUE (03/08) — interruption technique, pas un échec

```
Onglet Chrome fermé + limite d'usage 5h atteinte sur les outils 
passant par un modèle. AUCUNE PUBLICATION N'A EU LIEU - le clic de 
publication n'est jamais parti (bouton disparu de la page au moment 
de la recherche). Vérifié en base : aucune mission Hopital 
beauperthuy, aucune mission TEST, aucun poste rattaché, 0 
ouvertSalariat actif - base intacte, le compte de la vraie CPTS n'a 
strictement rien reçu.

✅ CONFIRMATION : le retrait du CTA Premium/PDF trompeur (isSalariat) 
A BIEN ÉTÉ LIVRÉ (commit 42bbb6b) - passe de "autorisé" à "fait".

RÉCAPITULATIF FINAL DU PARCOURS 4 :
- Inscription ✅
- Formulaire ⚠️ audité en détail, vocabulaire libéral confirmé partout
- Feed 🔴 verrou confirmé ET mécanisme de déblocage PROUVÉ (0→2 
  candidats juste par bascule du réglage, sans republication)
- Contrat ✅ propre, CTA trompeur retiré
- Matching et notifications : NON OBSERVÉS (nécessitent une 
  publication réelle + un candidat opté qui swipe - session 
  interrompue avant ce point)

POUR REPRENDRE : rouvrir un onglet Chrome, reconnecter d'abord 
l'établissement, puis Julien avec ouvertSalariat activé depuis son 
compte. Publication de test (~1 min), puis feed/match/contrat/
notifications en une passe.
```

##### ✅ SESSION REPRISE ET PARCOURS 4 CONCLU (03/08)

```
Reprise sans encombre - la panne initiale était juste des champs de 
formulaire repliés cachant le bouton, pas un vrai bug.

PUBLICATION FAITE, PREUVE DÉFINITIVE OBTENUE : une "Vacation" 
publiée par l'établissement est stockée en base comme REMPLACEMENT. 
Fuite confirmée jusqu'à l'affichage : le chip du feed montre 
"Remplacement · 1 déc. → 20 déc." et les filtres proposent 
"Remplacement/Assistanat/Collaboration" - le renommage employeur ne 
vit QUE dans le formulaire de création, rien en aval ne le sait.

TROIS VERROUS IDENTIFIÉS EN SÉRIE (méthodiquement, pas par tâtonnement) :
| Verrou | Effet | Verdict |
|---|---|---|
| ouvertSalariat du candidat | exclut tous les candidats | LE vrai blocage, déjà corrigé (d1e0f8b) |
| Chevauchement des dates avec le chip | excluait une dispo de Julien | comportement LÉGITIME |
| NO_ACTIVE_MATCH_FILTER | excluait une dispo déjà engagée | comportement LÉGITIME |

Une fois alignés : PARCOURS CONFIRMÉ FONCTIONNEL. Julien apparaît 
dans le feed de l'établissement, marqué "Compatible", boutons de 
décision présents. Confirme que d1e0f8b est bien ce qui rend ce 
parcours atteignable.

🆕 NOUVELLE TROUVAILLE : l'état vide du feed établissement AFFIRME 
LE FAUX - "Votre annonce est bien en ligne et visible. Dès qu'un 
candidat correspond, il apparaît ici" alors qu'aucun candidat ne 
PEUT apparaître tant que ouvertSalariat=0 partout, indépendamment de 
toute correspondance. Même famille que le fix du matin sur le feed 
candidat. Prompt rédigé, ciblé et sans risque - distinct des 2 autres 
chantiers qui restent en Phase 3.

PAS DE SWIPE FAIT (bonne discipline) - aurait créé un vrai choix en 
attente au nom de la CPTS, action sortante au nom d'un tiers, hors 
cadre d'un audit.

Nettoyage confirmé : aucune mission sur le compte CPTS, ouvertSalariat 
de Julien remis à false, seul le match d'origine subsiste en base.

BILAN FINAL DU PARCOURS 4 : inscription ✅, formulaire ⚠️ (vocabulaire 
à corriger, Phase 3), feed ✅ fonctionnel une fois débloqué (+ 1 fix 
ciblé état vide en attente), contrat ✅ propre, matching/notifications 
non observés par choix éthique (pas un manque de preuve du mécanisme, 
déjà démontré par le feed).

TROIS CHANTIERS RESTANTS, INCHANGÉS PAR ORDRE D'IMPACT :
1. Formulaire assistant bloqué (le plus grave - fonctionnalité 
   inexistante) - déjà autorisé, prompt prêt
2. Champs économiques salariés (CA/Redevance absurdes, rémunération 
   absente) - Phase 3
3. MissionType : "trois types libéraux qui portent aujourd'hui six 
   réalités" (formule d'Opus) - Phase 3, nécessite une vraie session 
   dédiée
```

---

## PARTIE III — BRIQUES TRANSVERSES

### Score de compatibilité

#### REFONTE DU SCORING — 03/08 (5 commits, deux vagues)

##### Vague 1 — commit 979ccd8, trois chantiers de fond

```
1. DÉSIRABILITÉ RETIRÉE DU SCORE (pesait 10-15/100), déplacée dans 
   L'ORDRE DU FEED, avec disclosure explicite en langage clair : "les 
   comptes abonnés et partenaires apparaissent en premier. Le score de 
   compatibilité, lui, ne dépend d'aucun abonnement." Bug corrigé au 
   passage : le tri SQL ne lisait que la colonne brute 
   desirabilityScore, ignorant le plan d'abonnement, le statut 
   fondateur (isFounding) et les arbitrages admin.
   
   CORRECTION 17/08 : la disclosure disait aussi "et zones 
   prioritaires". Elle l'a affirmé à l'écran depuis 979ccd8 sans que 
   ce soit vrai une seule fois — getDesirabilityPercent() ne contient 
   aucun terme géographique. Les mots sont retirés du composant ET de 
   cette ligne. Trouvé en scopant le PoC CPTS, pas par un incident : 
   une disclosure fausse ne remonte par aucun canal, personne ne 
   signale un ordre d'affichage qu'il ne peut pas vérifier.
   
   COHÉRENT avec l'intention d'origine retrouvée (section fondations, 
   "positionnement discret du cabinet de Jean-Charles" prévu dès la 
   genèse) - separer proprement la desirabilité du score de matching 
   la rend plus honnete sans la supprimer.

2. AFFICHAGE QUALITATIF au lieu de chiffré côté utilisateur - "Dates 
   compatibles", "Secteur voisin", "Profils proches", colorés selon 
   niveau. Le barème chiffré RESTE affiché aux ADMINS uniquement - 
   c'est ce qui a permis de diagnostiquer le bug du score a zero le 
   jour meme.

3. SCOREUR UNIQUE - computeMatchScore et la route /api/ai/score 
   supprimés (consolidation). Match.aiScore = instantané du score de 
   compatibilité au moment de la mise en relation. Le recalcul 
   emprunte la MEME formule que le feed et les swipes. Barèmes 
   centralisés dans lib/compatibilite, partagés calcul/affichage - 
   élimine le risque de duplication serveur/interface.
```

##### ⚠️ DÉCISION EN SUSPENS — répartition des points libérés par la désirabilité

```
Opus a tranché SEUL (signalé comme tel, à valider) : les 10-15 
points libérés sont allés aux DATES et à la GÉOGRAPHIE, pas aux 
PROFILS. Raison invoquée : la composante Profils dépend du modèle 
IA, qui vient de démontrer qu'il peut s'effondrer silencieusement à 
zéro (voir vague 2 ci-dessous) - renforcer son poids amplifierait ce 
risque.

⚠️ TENSION AVEC LE PRINCIPE PRODUIT CONFIRMÉ LE 29/07 (section 
"modèle de matching, option B") : le modèle du produit repose sur 
l'intérêt porté à un PROFIL COMPLET (pas un accord logistique pur) - 
dans cette philosophie, Profils est censé être LE différenciateur. 
Diminuer relativement son poids va à contre-courant de ce principe.

ARBITRAGE NON TRANCHÉ, les deux arguments sont valables :
- POUR renforcer Profils : cohérence avec la philosophie produit 
  (option B, confirmée)
- CONTRE renforcer Profils : fragilité démontrée du scoreur IA (peut 
  retourner 0 silencieusement)

Note : en Assistanat, Profils pèse encore 55/100 (repartition 
différente selon le type de mission, à confirmer si volontaire).

À TRANCHER PAR JEAN-CHARLES.

##### Extension de la vision — fluidité du statut DANS LE TEMPS (03/08, ajout de fin de session)

```
Précision apportée par Jean-Charles, distincte de la dualité 
chercheur/pourvoyeur ci-dessus mais de la même famille de question : 
le statut ne devrait pas seulement pouvoir être DOUBLE (chercheur ET 
pourvoyeur en même temps), il devrait pouvoir ÉVOLUER DANS LE TEMPS.

Scénarios réels cités :
- Un remplaçant qui cherche des missions ponctuelles depuis un 
  moment, et qui veut à un moment donné "se poser" (devenir assistant 
  ou titulaire quelque part) - progression de carrière naturelle
- Un titulaire qui veut TEMPORAIREMENT faire des remplacements 
  ailleurs (changement de rythme, envie de mobilité) AVANT DE REVENIR 
  à son propre cabinet - pas un changement définitif, un aller-retour

NUANCE SUPPLÉMENTAIRE posée par la formulation "au sein d'un même 
cabinet ou pas" : un titulaire qui explore temporairement le 
remplacement ailleurs garde-t-il son cabinet "en toile de fond" 
pendant cette parenthèse, ou est-ce un vrai changement de statut 
complet le temps de l'exploration ? Question non tranchée, à 
approfondir en même temps que la vision chercheur/pourvoyeur - même 
chantier, pas deux chantiers séparés.
```

```

##### Vague 2 — commit 3c3018e, deux signalements corrigés

```
1. CARTE DE PARTAGE RECADRÉE — l'image 1200×630 alignait son contenu 
   à gauche sur toute la largeur, alors que les messageries/
   navigator.share recadrent en carré centré (les 630px du milieu) - 
   marque/badge/début du titre tombaient hors cadre. Corrigé : 
   contenu dans une zone de sécurité centrée de 600px. Vérifié en 
   générant l'image réelle de l'annonce d'août puis en la découpant 
   en carré (pas supposé).

2. FAUX STATUT "COUVERT" (vert) sur une annonce ayant une mise en 
   relation EN_ATTENTE (pas confirmée) — 
   PlanningBoard.tsx:345 traitait N'IMPORTE QUEL match (quel que soit 
   son statut) comme couvrant le poste. Une simple conversation en 
   cours peignait le planning en vert, affirmant une couverture sur 
   la foi d'un échange, pas d'un accord. Corrigé : seule une mise en 
   relation CONFIRME couvre le poste desormais.

MÊME FAMILLE que le reste de la session (rapport 28/07-03/08) : "un 
affichage qui affirme plus que ce qu'il sait."
```

##### Statut

```
5 commits en prod (979ccd8 + 3c3018e). Point en suspens : arbitrage 
de repartition des points (dates/geo vs profils) a trancher par 
Jean-Charles. Test de controle DeepSeek (couple bien-note) en cours, 
resultat attendu.
```

---

#### SCORING — Asymétrie chercheur/pourvoyeur corrigée + deux critères de bonus (06/08, commits beb13ae + 48033be)

⚠️ CETTE SECTION DÉCRIT LE CODE DÉPLOYÉ. Une version antérieure la donnait comme « en attente
de décision » alors que la renormalisation et les deux nouveaux critères étaient EN PRODUCTION
depuis le 06/08. Elle affichait aussi l'ancien barème comme « actuel ».

##### Le défaut — un score par SENS de swipe, pas par paire

```
Les champs du score sont ORIENTES : "propose" n'existe que sur une
annonce de cabinet, "recherche" que sur un profil de candidat.
computeAffinityScore ne lisait l'OFFRE que du cote `mission` et la
DEMANDE que du cote `swiper`. Quand le CABINET swipait la
disponibilite d'un candidat, les deux etaient vides : les bonus
tombaient a zero et le cabinet ne pouvait PAS DEPASSER 80/100.
Plafond structurel, jamais affiche.

Aggravant : le detail affichait "logement: 0", qui se lit "pas de
logement propose" alors que la bonne lecture etait "sans objet dans
ce sens".
```

##### ⚠️ CORRECTION D'ATTRIBUTION — la preuve n'est pas celle qu'on a cru

```
Le couple "Julien 78 / Jean-Charles 23" a d'abord ete presente comme
la demonstration mesuree de ce plafond, ici meme et dans le message
de commit. IL NE LA DEMONTRE PAS, et cette correction a deja ete
poussee une fois (48033be) avant d'etre effacee par une reecriture
de ce fichier. Elle est retablie ici.

Sur cette paire, AUCUN des deux camps n'avait coche de critere :
logement 0 et vehicule 0 des DEUX cotes. L'ecart venait d'ailleurs :

  - dates 30 vs 0 : l'annonce a ete MODIFIEE le 04/08, apres le
    swipe de Julien du 01/08 (dates passees a 2025, annee revolue).
    Le 78 note un etat qui n'existait plus.
  - geo 25 vs 6 : les deux calculs n'utilisaient pas la meme mission
    cote swipeur (defaut findFirst, corrige depuis - voir section
    "Deux defauts supplementaires").

LE PLAFOND A 80 EST REEL — il se lit dans le code et se verifie par
test : memes deux profils, 100 max d'un cote contre 80 de l'autre
avant correctif, 83 des deux cotes apres. Mais il se demontre par
LECTURE DU CODE, pas par ces chiffres-la.

Lecon retenue : un chiffre de production n'est une preuve que si
l'on a verifie que rien d'autre ne l'explique.
```

##### Le correctif livré

```
1. UN SCORE PAR PAIRE. Chaque critere est lu DES DEUX COTES
   (offre = mission.x || swiper.x ; demande = swiper.y || mission.y).
   Les points d'appel transmettent les deux faces.

2. SOCLE EN PROPORTIONS. Un critere n'entre au bareme QUE SI le
   chercheur l'exprime ; non demande, son poids RETOURNE AU SOCLE au
   lieu de laisser un trou. Demande mais non offert, il reste au
   bareme et vaut 0 : la, l'ecart est reel.

3. socleMax (100 - bonus en jeu) stocke dans scoreDetails. Sans lui,
   la lecture qualitative ne sait pas sur quelle echelle juger
   "dates: 27". Les lignes anterieures n'en ont pas : on retombe
   alors sur LEGACY_WEIGHTS, sinon les anciens scores paraitraient
   plus faibles qu'ils ne l'etaient.

Invariant verifie sur les 16 combinaisons de demandes x 3 profils :
socle + bonus en jeu = 100 partout.
```

##### Barèmes EN PRODUCTION (lib/compatibilite.ts)

```
SOCLE — proportions sommant 100, ramenees au prorata de ce qui reste
                              dates  geo  bio
  REMPLACEMENT                  40    30   30
  LONG TERME (assistanat +
             collaboration)     20    25   55

La GEOGRAPHIE pese plus sur un remplacement court que sur un poste
long : on ne demenage pas pour trois semaines. Inversion par rapport
a l'ancien bareme, ou elle valait 25 dans les deux cas.

L'affinite de profils est plafonnee a 55 meme la ou elle est la plus
pertinente : seule composante dependant d'un appel modele, et seule
a pouvoir retomber au neutre silencieusement (rate-limit, section
165). On ne lui confie pas la majorite absolue.

BONUS — budget 20, INCHANGE vs logement 10 + vehicule 10. Les deux
nouveaux criteres se partagent l'existant, ils ne l'augmentent pas.
  coordination (MSP / CDS / ESP)   7
  logement                         5
  vehicule                         4
  secretariat                      4

ANCIEN BAREME, pour memoire (ne plus citer comme actuel) :
  Remplacement 35/25/20 + 10/10 · Collaboration 40/30/30 ·
  Assistanat 20/25/55
```

##### ✅ Statut de validation — tranché

```
VALIDE PAR JEAN-CHARLES LE 06/08 : la repartition des bonus
(coordination 7 / logement 5 / vehicule 4 / secretariat 4) ET
l'inversion geographique du socle (la geo pese 30 en remplacement
court contre 25 en assistanat — on ne demenage pas pour trois
semaines).

Ces chiffres etaient deployes depuis beb13ae sans validation, avec la
mention "en attente" dans le code et le commit. L'ecart est ferme :
code et decision disent desormais la meme chose.

Ils ne sont plus provisoires. Les changer est une decision produit,
pas un ajustement — un seul endroit, la constante BONUS et les
SOCLE_* dans lib/compatibilite.ts.
```

##### Assistanat et collaboration fusionnes en un seul bareme (06/08)

```
QUESTION DE JEAN-CHARLES : « assistant et collaborateur sont des
statuts quasi identiques (seule difference : se faire sa propre
patientele), et dans les faits quasi que des assistants. Pourquoi
faire un scoring different ? »

CONSTAT (au 06/08 — ⚠️ le 12/08 il y a 2 missions COLLABORATION en base ;
la décision reste valable, elle portait sur le fait qu'une collaboration
est un poste LONG TERME, mais l'argument du volume nul n'est plus
disponible) : le bareme collaboration n'avait JAMAIS servi — 0 mission
COLLABORATION creee, 0 swipe note. Les seuls profils de ponderation
appliques en base sont ASSISTANAT et REMPLACEMENT.

ET IL ETAIT DU MAUVAIS COTE : 35/30/35, la copie de celui du
remplacement (40/30/30 a l'origine), alors qu'une collaboration est
un poste LONG TERME. Ca ressemble a un profil cree en dupliquant
celui d'a cote, pas a une decision.

DEFAUT CONCRET, pas theorique : comme un assistanat, une
collaboration se publie SANS dates (duree minimale seule).
scoreDates rend 17/35 en neutre dans ce cas. Avec les dates pesees
a 35, ce neutre injectait 17 points de bruit ; a 20, il n'en injecte
que 10. La premiere collaboration publiee aurait ete moins bien
notee qu'un assistanat identique, pour une raison etrangere a la
compatibilite.

LE RESTE DU PRODUIT LES TRAITE DEJA COMME UN SEUL CAS : le
formulaire de disponibilite branche sur `postKind !== "REMPLACEMENT"`
— dates masquees et duree minimale exigee pour les deux. La
patientele propre, seule vraie difference, change ce qu'on SIGNE,
pas ce qui rend deux personnes compatibles.

DECISION (validee) : un seul SOCLE_LONG_TERME (20/25/55) pour les
deux. MissionType garde ses TROIS valeurs — contrats et libelles en
ont besoin — et le label affiche reste « Collaboration » quand c'en
est une. Seul le bareme n'en distingue plus que deux.

Aucun score existant affecte : ce bareme n'avait jamais ete applique.

A RESSEPARER si le terrain le demande. Hypothese plausible : un
collaborateur qui se constitue sa patientele a peut-etre un besoin
geographique plus fort (il lui faut un secteur ou capter des
patients). Avec zero collaboration en base, la separer aujourd'hui
reviendrait a encoder une supposition.
```

##### Pourquoi la coordination devant les trois autres

```
Logement, vehicule et secretariat sont des conditions MATERIELLES,
valables le temps de la mission. L'exercice coordonne change ce que
le kine a le DROIT de faire — acces direct sans prescription
medicale prealable, jusqu'a 8 seances (Avenant 7) — et reste un
acquis de pratique apres la mission. Pas du meme ordre qu'un confort.

Logement devant vehicule et secretariat : en Guadeloupe c'est le
premier blocage concret pour un remplacant venu de l'exterieur.

LIBELLE : "Exercice coordonne — acces direct sans prescription". On
nomme l'AVANTAGE avant le dispositif : "MSP" ne dit rien a qui n'y a
jamais exerce.
```

##### Les deux criteres sont CONDITIONNELS — et ce n'est pas un detail

```
Ils exigent une demande du chercheur (rechercheSecretariat,
rechercheExerciceCoordonne, champs ajoutes cote candidat). Un critere
qui rapporterait des points a TOUS les candidats indistinctement ne
mesurerait pas la compatibilite mais l'ATTRACTIVITE — exactement ce
qui a ete sorti du score le 03/08 avec la desirabilite.

Un cabinet en MSP merite d'etre mis en avant : cela releve de
l'ORDRE DU FEED et du badge de carte, pas du score de compatibilite.
```

##### Méthode d'ajustement évidence-based — notée, pas engagée

```
Correler scores eleves et mises en relation reellement abouties pour
calibrer les poids sur des resultats plutot qu'a l'aveugle. Volume
juge encore trop faible - a reconsiderer quand il aura grossi.
```

##### Reste ouvert

```
Les Match.aiScore et Swipe.affinityScore deja en base sont des
instantanes calcules a l'ancienne formule. Le bouton "Recalculer"
applique la nouvelle. A decider : rescoring de masse, ou attente de
la recalculation naturelle. ⚠️ CORRIGÉ LE 12/08 : la phrase disait « ne sont plus affichés nulle
part mais restent lus par le tri du feed ». LES DEUX MOITIÉS ÉTAIENT
FAUSSES. Ils sont ENCORE AFFICHÉS sur /matches (matches/page.tsx:167 et
253), et le feed ne les lit PAS (il trie sur la désirabilité,
feed/route.ts:116-123). C'est /api/tray qui trie dessus (tray/route.ts:26).
Le retrait du 03/08 portait sur la fiche de mise en relation, pas la liste.
```

---

#### SCORING — Deux défauts supplémentaires trouvés et corrigés (03/08, commit 43408a4)

##### Défaut 1 — la mission du swipeur comparée était tirée au hasard

```
Le score comparait l'annonce swipee a findFirst({isActive: true}) - 
une mission prise dans l'ordre d'INSERTION, pas celle que le match 
allait reellement apparier. Il notait donc un couple qui n'existait 
pas.

FIX : suit maintenant le MEME classement deja utilise pour 
l'appariement reel (recouvrement reel > periode non datee > ecart le 
plus faible > annonces revolues en dernier). Meme regle des deux 
cotes -> meme couple compare.

BONNE PRATIQUE : logique extraite dans src/lib/periodes.ts - "tant 
qu'elle vivait dans un fichier de route Next, rien ne pouvait la 
tester isolement, et c'est elle qui s'est trompee". Rend le bug 
impossible a repeter silencieusement.

Verifie sur les 2 vraies disponibilites de Julien - 3 cas sur 4 
corriges. Le 4e ("non datee") : attente initiale d'Opus fausse, code 
correct des le depart - TEST CORRIGE plutot que force a passer.
```

##### Défaut 2 — deux scores contradictoires sur la même fiche

```
Le bandeau "Score d'affinite" affichait Swipe.affinityScore (un 
instantane fige au moment du swipe, different par sens - meme famille 
que l'asymetrie deja trouvee) a cote du nouveau score de paire 
recalcule. RETIRE. Un seul score desormais, celui de la paire, avec 
lecture qualitative + bouton recalcul, en tete de fiche et dans 
l'en-tete du chat.

Raison : l'instantane ne survit pas a l'edition des annonces qu'il 
note - celui du match de Jean-Charles decrivait un etat disparu 
depuis 3 jours.

DETTE TECHNIQUE CONNUE, ACCEPTEE (volume minuscule) : les 8 
Swipe.affinityScore figes existent toujours en base, ne sont plus 
affiches nulle part, MAIS restent lus par le tri du feed - les 
swipes anciens gardent un classement a l'ancienne formule jusqu'a 
rejeu. Pas corrige, volume trop faible pour justifier l'effort 
maintenant.
```

##### ✅ Correction de donnée autorisée

```
Cause du score a 22% du match de reference identifiee : une annonce 
de Jean-Charles porte des dates aout-septembre 2025 (annee revolue) 
alors que creee le 31/07/2026 - faute de frappe quasi certaine 
(2025 au lieu de 2026). Ne recouvrira JAMAIS aucune disponibilite 
tant que non corrigee.

✅ AUTORISÉ (03/08) : corriger l'année en 2026. Opus avait bien fait 
de demander avant de toucher au contenu d'une annonce utilisateur.
```

---

### Ordre du feed et saisonnalité

#### STRATÉGIE DE MARCHÉ — Déséquilibre remplaçant/assistant + saisonnalité (03/08)

##### Deux constats de Jean-Charles

```
1. Beaucoup de remplaçants, pas assez d'assistants. Souhait : un 
   flux incitatif qui récupère implicitement une partie des 
   remplaçants vers l'assistanat.
2. Saisonnalité : mai-octobre a MOINS de candidats visibles que 
   octobre-mai. Souhait : booster la visibilité de ceux qui 
   cherchent quand même sur cette fenêtre creuse.
```

##### Connexion avec l'existant

```
Le point 1 est EXACTEMENT le cas d'usage qui justifie la vision 
chercheur/pourvoyeur déjà documentée en Phase 3 ("on peut chercher 
des remplas puis vouloir se poser"). Décision : ne pas attendre la 
refonte complète - tester une version légère (suggestion 
contextuelle, pas de refonte du modèle de données) pour valider 
l'intuition à moindre coût avant d'investir dans l'architecture 
complète.

Le point 2 s'articule naturellement avec le travail du jour sur la 
désirabilité (sortie du score, vivant désormais dans l'ordre du 
feed) - le bon endroit pour ajouter un boost saisonnier, sans 
toucher au calcul de compatibilité.
```

##### Investigation du boost saisonnier — résultat et validation (03/08)

```
LIEU CONFIRMÉ : getDesirabilityPercent (lib/desirability.ts), 
appliqué en post-traitement dans api/feed/route.ts:105-106.

TROIS CONSTATS QUI CHANGENT LA CONCEPTION :
1. La désirabilité vaut 0 pour TOUS les candidats aujourd'hui (jamais 
   facturés, aucun override/statut partenaire) - le boost saisonnier 
   ne serait donc pas "un facteur parmi d'autres" mais LE SEUL signal 
   de classement du feed cabinet. Change complètement l'enjeu du 
   dosage.
2. 🔴 CATCH IMPORTANT : un boost ABSOLU aurait déclassé les cabinets 
   qui ne recrutent pas l'été - 3 annonces cabinet sur 8 sont sans 
   date de fin (postes long terme, filtre inapplicable). Un cabinet 
   recrutant pour décembre aurait vu des candidats disponibles en 
   août remonter en tête, le score disant "dates éloignées" mais 
   trop tard - l'ordre déjà faussé. Trouvé AVANT d'être construit.
3. Les assistants structurellement exclus - poste sans dates (option 
   1, minMonths seul) donc aucun chevauchement calculable. Cohérent 
   avec la nature du poste, pas un défaut.

DONNÉES : seulement 3 disponibilités candidats en base (toutes dans 
mai-octobre), 8 annonces cabinet (5 démarrant dans la fenêtre). 
Aujourd'hui le boost serait INERTE (100% des candidats concernés, 
aucun ordre relatif changé) - bonne discipline de ne pas confirmer/
infirmer la rareté mai-octobre sur cette base ("c'est ton observation 
terrain qui fait foi, pas ces trois lignes").

✅ PROPOSITION VALIDÉE (03/08), trois arbitrages tranchés :
1. Boost CONDITIONNEL (pas absolu) - un candidat mai-octobre n'est 
   boosté que si le besoin du cabinet regardant recoupe aussi cette 
   fenêtre. Seule option évitant le déclassement trouvé au point 2.
2. Dosage : +30, sous le futur palier Premium (50) pour que la 
   monétisation future reste toujours prioritaire sur la saisonnalité
3. Assistants exclus : accepté, cohérent avec l'absence de fenêtre 
   saisonnière pour un engagement long terme

Règle de chevauchement simple retenue : test d'appartenance des mois 
couverts à mai-octobre, sans arithmétique d'années, pas de cas 
particulier au 31 décembre. Ligne de transparence prolongée 
(existante + mention saisonnalité).
```

##### Statut

```
✅ Boost saisonnier : investigation complète, 3 arbitrages validés, 
AUTORISÉ à implémenter (~30 lignes, lib/desirability.ts).
🟡 Suggestion légère assistanat pour remplaçants à profil compatible : 
prompt toujours en attente d'envoi, indépendant.
```

---

### Mise en relation — unicité

#### CONTRAT — refus explicite plutôt qu'un type deviné (13/08) — livré

##### Le repli

`contrat/route.ts` déterminait le gabarit ainsi :

```ts
missionTitulaire?.missionType ?? missionAutre?.missionType ?? MissionType.REMPLACEMENT
```

Sans mission d'aucun côté, il choisissait **REMPLACEMENT par défaut** — sans le moindre signal
à l'écran ni dans le PDF. Un contrat de remplacement aurait pu être généré, puis **signé**,
pour un assistanat.

##### Pourquoi maintenant

Inoffensif tant qu'un match portait toujours au moins une mission. **Ça ne l'est plus** :
l'unicité repose désormais sur la paire de missions (section 209) et `missionBId` est nullable.
Le repli est passé de « inatteignable » à « atteignable un jour », sur un document juridique.

##### Vérifié inatteignable AUJOURD'HUI, avant de pousser

- `Mission.missionType` est **NOT NULL** au schéma — les 22 missions en base en portent une ;
- l'**unique** chemin de création d'un `Match` (`api/swipe:244`) renseigne toujours les deux
  `missionId` ;
- aucun code ne remet un `missionId` à `null`.

Aucun cas légitime n'est donc cassé.

##### Ce qui remplace le repli

Un **422** nommant la cause et l'action : « aucune annonce n'est rattachée à cette mise en
relation, le type de contrat ne peut donc pas être déterminé. Rattachez l'annonce concernée
avant de poursuivre. »

Un contrat absent se remarque et se corrige ; un contrat faux se découvre trop tard. C'est la
règle d'écriture opposable appliquée au document lui-même.

##### Vérifié en production, en atteignant réellement le garde

Le refus est **le troisième** de la route : signature, puis identité contractuelle, puis type.
Pour l'atteindre il a fallu une mise en relation entre les **deux seuls comptes à identité
complète** (Jean-Charles DUBIEN et Julien MORISOT), sans aucune mission, appelée en
`?draft=true` pour franchir le garde de signature. Le message attendu s'affiche. Base
restaurée — 0 mise en relation.

`contrat-info` rend déjà `null` sans deviner : rien à y changer. Les autres occurrences de
`MissionType.REMPLACEMENT` sont des valeurs par défaut **à la création** (absence, présence,
type de poste), où l'utilisateur choisit — pas la même famille.

---

#### UNICITÉ D'UN MATCH — de la paire de personnes à la paire de missions (13/08) — livré

##### Ce qui contraignait

`@@unique([profileAId, profileBId])` : **une seule relation par paire de personnes**, tous
types confondus. Un cabinet et un candidat ouverts à la fois au remplacement et à l'assistanat
ne pouvaient pas mener les deux — invisible à 0 mise en relation, mais coûteux à changer une
fois le volume arrivé.

##### La contrainte, désormais

```sql
UNIQUE (COALESCE("missionAId","profileAId"), COALESCE("missionBId","profileBId"))
-- index Match_paire_missions_key
```

**Le `COALESCE` n'est pas un ornement.** `missionBId` est nullable — une relation peut naître
sans mission côté candidat — et **Postgres traite chaque `NULL` comme DISTINCT** dans un index
unique. Un `UNIQUE(missionAId, missionBId)` nu aurait donc laissé passer autant de relations
« cabinet ↔ Jean sans mission » qu'on voudrait. Le repli sur `profileXId` ramène l'unicité à
celle de la personne dans ce cas précis — exactement le comportement voulu.

##### Arbitrage retenu

| | Objets à maintenir | Déclarable dans Prisma |
|---|---|---|
| **Index d'expression `COALESCE`** *(retenu)* | **1** | non |
| `@@unique([missionAId, missionBId])` + 2 index partiels | 3 | partiellement — les partiels échappent de toute façon à Prisma |

Une règle vaut mieux que trois. La contrepartie — pas de clé composée typée, donc pas de
`findUnique` sur cette paire — est sans coût réel : le garde applicatif devait changer de
sémantique de toute façon et utilise `findFirst`.

**La contrainte n'apparaît pas dans `schema.prisma`** (Prisma ne sait pas déclarer un index
d'expression) : un commentaire l'y signale, à l'emplacement de l'ancien `@@unique`.

##### Le garde applicatif suit

`api/swipe` vérifiait « ces deux personnes ont-elles déjà une relation ? ». Il vérifie
désormais « cette **paire de missions** a-t-elle déjà une relation ? » — code et base disent la
même chose.

##### Migration

`DROP CONSTRAINT` + `CREATE UNIQUE INDEX`, appliqués à la main via
`prisma db execute --url $DIRECT_URL`. **0 mise en relation en base** : aucune donnée à
réconcilier, aucun risque. C'est précisément la fenêtre où l'opération est gratuite.

##### Vérifié par l'échec, contre la base réelle (13/08)

Trois insertions successives entre **Jean-Charles DUBIEN** et **John Doe** — ce dernier n'ayant
aucune mission, donc `missionBId = NULL` des deux côtés, ce qui est précisément le cas piège :

| | Résultat |
|---|---|
| 1. Relation sur l'annonce A | créée |
| 2. Seconde relation, **mêmes personnes**, autre annonce | **créée** — refusée sous l'ancienne contrainte |
| 3. Doublon sur la **même paire de missions** | **refusé, P2002** |

Le cas 3 est la démonstration du `COALESCE` : les deux lignes portaient `missionBId = NULL`, et
un `UNIQUE(missionAId, missionBId)` nu les aurait acceptées toutes les deux. Base restaurée
après essai — 0 mise en relation.

##### Ce que cela ouvre, et qui n'est pas encore exercé

Deux personnes peuvent désormais avoir **plusieurs relations**, sur des missions différentes.
Rien ne l'exploite aujourd'hui : `NO_ACTIVE_MATCH_FILTER` retire du feed toute mission déjà
engagée, si bien qu'une seconde relation ne peut pas naître spontanément.

⚠️ Deux endroits raisonnent encore **par personne** et devront être revus le jour où ce cas
existera : `detachAssistantPostForMatch` (détache par cabinet + assistant) et le calcul
`enRelation` de `api/missions/[id]/interesses` (exclut une personne dès qu'une relation existe,
quelle qu'elle soit).

#### Le mot « confirmée » est réservé au contrat signé (15/10) — livré

Constaté pendant le parcours aide-soignant testé à l'écran : une relation encore `EN_ATTENTE`
s'affichait « Mise en relation confirmée » sur sa fiche, et la frise du Compte annonçait
« 1 mission confirmée ». Or `MatchStatus.CONFIRME` n'est posé qu'à la seconde signature
(`signature/route.ts`) — un poste salarié, sans contrat sur la plateforme, ne l'atteint jamais.

- Fiche `/match/[id]` : titre selon `match.status` — « Mise en relation confirmée » (CONFIRME),
  « Mise en relation close » (DECLINE, EXPIRE), « Mise en relation » sinon.
- Feuille de détail du fil : « Vous êtes en relation » au lieu de « confirmée ».
- Frise du Compte : ne charge plus que les relations vivantes (`ACTIVE_MATCH_STATUSES`) ; le
  compteur dit « N mises en relation · M confirmées », M ne comptant que les CONFIRME.

Dans le même lot : après une publication (offre ou disponibilité), le client appelle
`router.refresh()` en plus de la navigation. Le layout serveur n'étant pas recalculé par une
navigation client, l'en-tête affichait « 0 annonces » juste après la première publication.

---

### Contrat, identité contractuelle, déontologie

#### État au 09/11 — blancs au PDF, identité exigée à la signature, lecture de la conversation

- **PDF : plus aucune mention orange.** Toute donnée manquante (RPPS, n° d'ordre, SIRET,
  adresse, date, taux…) s'imprime en blanc à remplir (`lib/contrats/blanc.ts`), à l'encre du
  texte. Les « [N° RPPS à compléter] » orange gras se lisaient comme des erreurs sur un
  document envoyé à l'autre partie.
- **Identité du signataire exigée pour signer, drapeau ou non.** La route de signature refuse
  (422) tant que l'identité de la personne qui signe est incomplète ; les champs se saisissent
  sur la page du contrat, au-dessus du bouton, et les boutons restent grisés tant qu'ils sont
  vides. Chaque partie passant par ce contrôle, un contrat signé des deux côtés est complet.
  `enforceContractProfile` ne gouverne plus que le contrôle de l'AUTRE partie et le blocage
  dès la génération.
- **Lecture de la conversation par DeepSeek** (`lib/contrats/lectureConversation.ts`, route
  `POST /api/match/[id]/contrat-ia`). Propose dates, rétrocession, redevance, délai de
  paiement convenus dans le chat, chacun avec la phrase qui le fonde (revérifiée mot pour mot
  dans les messages, sinon écartée) ; rien ne s'applique sans « Appliquer ». Les demandes hors
  champs (ex. « encaissés » → « réalisés ») remontent en « À régler entre vous », sans toucher
  au modèle. Lancée d'office depuis « Envoyer un contrat » du chat (`?lire=1`), sinon sur
  bouton ; budget DeepSeek habituel, repli dégradé. Absente une fois les termes figés.
- **En-tête du chat :** le nom de l'interlocuteur, le rôle passe en sous-titre.
- **Bandeau « contrat à signer »** (`components/ui/ContratsASigner`, layout) : tant que l'autre
  partie a signé et pas moi — « Contrat signé le 6 novembre par X (type, période) — vous ne
  l'avez pas encore signé » + « Relire et signer ». Source : `mesContrats` état `A_SIGNER`.
  Masqué sur la page du contrat ; la page rafraîchit le layout après signature ou annulation.
- **Base de la rétrocession (remplacement kiné) :** « encaissés » (texte CNOMK, défaut, non
  transmis) ou « réalisés » (actes faits pendant le remplacement, y compris encaissés après son
  terme). Réglage sous le taux, repris au résumé ; la lecture IA le propose quand le chat l'a
  demandé et accueilli (`lib/contrats/clausesHonoraires`, paramètre `assiette`).

#### SUIVI — Vérification déontologique du système de notation (29/07)

##### Statut

```
✅ RÉSOLU — vérifié directement, portée : RemplacantRating (le 
cabinet évalue le remplaçant) ne porte aucun champ de commentaire 
libre ; l'asymétrie voulue par l'article R.4321-99 est respectée à 
ce niveau du modèle. Ce prompt original — plus précis que le cadrage 
en 7 points fait le lendemain — visait exactement ce point, et 
c'est lui qui répond à la question, pas l'audit élargi.

⚠️ CE QUE "RÉSOLU" COUVRE ICI, PRÉCISÉMENT (convention de portée 
adoptée suite au malentendu du 23/07, voir plus bas) : l'absence de 
champ de commentaire libre sur le modèle RemplacantRating. 
NE COUVRE PAS : une revue exhaustive de tous les points où le 
produit touche à la déontologie (voir la section "AUDIT 
DÉONTOLOGIQUE" du 03/08 pour ce périmètre plus large, séparément 
traité).

Historique : resté marqué 🔴 en attente pendant 6 jours (29/07→03/08) 
sans confirmation qu'il avait été transmis à une session Opus — 
symptomatique de la même faille que celle nommée dans la règle de 
méthode n°7.
```

---

#### VÉRIFICATION DÉONTOLOGIQUE — Cadrage et 7 points identifiés (03/08)

##### Méthode retenue

```
Opus a correctement refusé de rendre un avis déontologique (ni 
juriste ni CDO) - propose à la place un audit FACTUEL, même méthode 
qu'aujourd'hui : chaque affirmation adossée au code/base. Livrable : 
tableau surface produit -> règle concernée -> ce que fait l'app 
aujourd'hui (avec preuve) -> question à trancher.

Point de départ encourageant : les modèles de contrat contiennent 
déjà un avertissement "à faire valider par avocat/Ordre", clause 
RCP, saisine préalable du CDO (R.4321-99 al.2), déclaration 
d'absence de convention secrète, Article 21 (communication à 
l'Ordre sous un mois).
```

##### 3 points FACTUELS, concrets, avec correctifs clairs (approuvés)

```
1. COMMUNICATION À L'ORDRE = une clause, pas un acte. Le contrat dit 
   qu'elle "sera communiquée" sous un mois - rien dans le produit ne 
   le rappelle après signature, n'en trace la date, ni ne relance. 
   Obligation réglementaire, et la plateforme sait exactement quand 
   un contrat est signé.

2. enforceContractProfile À FALSE PAR DÉFAUT — RPPS/Ordre/adresse/
   SIRET ne sont que des avertissements. Un contrat peut être signé 
   avec une identité contractuelle incomplète, sans vérification que 
   le signataire est bien inscrit au tableau. (Connexion : ce flag 
   était déjà identifié tôt dans le projet comme "à activer au 
   Sprint 3", jamais fait.)

3. AUTORISATION DE REMPLACEMENT jamais demandée — un remplaçant doit 
   en détenir une, délivrée par son CDO. Aucun champ de ce type dans 
   le schéma.
```

##### 4 points D'ARBITRAGE, documentés sans trancher (pour le CDO)

```
4. Publicité et valorisation — pages publiques annoncent CA/taux, 
   indexées Google Jobs. Frontière information loyale / promotion 
   commerciale ?

5. Notation entre confrères — 3 modèles existent, ratingAvg participe 
   au tri du feed. ⚠️ PRÉCISION DEMANDÉE (23/07→03/08, question 
   initiale de ce fil) : la question FACTUELLE (champ commentaire 
   libre côté notation candidat existe-t-il ? est-il déjà en usage 
   réel ?) reste à établir précisément, séparément de la question 
   d'arbitrage plus large.

6. Mise en avant payante — rendue transparente ce matin (feed). 
   Question de fond : classement dépendant de l'abonnement, tenable 
   vis-à-vis de l'égalité entre confrères ?

7. 🔴 SIGNALÉ EN PRIORITÉ — Commission au contrat (plan Structure : 
   "89€/mois + 20€/contrat"). Une commission indexée sur le NOMBRE 
   DE CONTRATS entre professionnels de santé touche potentiellement 
   au COMPÉRAGE et au PARTAGE D'HONORAIRES — notions à vraie portée 
   en droit de la santé français, pas une simple nuance. Si le 
   modèle économique lui-même pouvait être requalifié ainsi, c'est 
   une question de STRUCTURE TARIFAIRE à revoir, pas juste une 
   fonctionnalité à ajuster. À faire remonter en priorité au CDO, 
   avant les 3 autres points d'arbitrage.
```

##### Statut

```
✅ Périmètre validé par Jean-Charles. Opus continue sur les points 
1-3. Point 5 : précision factuelle demandée avant classement 
définitif en arbitrage. Point 7 : signalé comme le plus consequential 
des 4, priorité de remontée au CDO.
```

---

#### AUDIT DÉONTOLOGIQUE — Résultat des 3 points factuels (03/08)

##### 1. Communication à l'Ordre : une clause, jamais un acte

```
Obligation bien présente dans les 3 templates de contrat (article 
21). Mais "Ordre" n'apparaît QUE dans les PDF - aucune autre surface 
produit ne le mentionne. AUCUN champ de suivi en base (pas de date 
d'envoi, pas de statut, pas de relance) - alors que la plateforme 
trace déjà CONTRACT_SIGNED et sait exactement quand agir.
```

##### 2. Vérification d'identité : un avertissement, pas une condition

```
PlatformConfig.enforceContractProfile = FALSE en production, vérifié 
en base. Mécanisme de blocage existe (contrat/route.ts:132) mais 
désarmé.

Mesure sur les 8 comptes réels : UN SEUL compte sur huit est vérifié 
RPPS. Un contrat peut aujourd'hui être signé entre deux praticiens 
dont ni l'inscription au tableau ni le numéro d'Ordre ne sont 
renseignés.
```

##### 3. Autorisation de remplacement : n'existe pas dans le modèle

```
Aucun champ nulle part - le schéma porte rpps/numeroOrdre/adresse/
siret/isVerified, rien qui corresponde à l'autorisation delivrée par 
le CDO que doit détenir un remplaçant. Des contrats de remplacement 
sont générés sans jamais demander la pièce qui les autorise.
```

##### 4 points d'arbitrage — précision sur le point 5

```
Notation entre confrères : 3 modèles existent (Rating, CabinetRating, 
RemplacantRating), ratingAvg participe au tri du feed — MAIS ZÉRO 
NOTATION EN BASE À CE JOUR. Le sujet est donc entièrement ouvert, 
pas encore un risque actif (contrairement à la crainte initiale d'un 
usage réel déjà en cours). Bon moment pour décider AVANT tout 
premier usage, pas pour corriger un usage existant.
```

##### Décision — Fix 1 pris en premier

```
✅ ARMER enforceContractProfile — décision prise par Jean-Charles 
("1"). Effet à connaître : 7 comptes sur 8 seraient bloqués tant 
qu'ils n'ont pas complété leur profil. Opus vérifie précisément CE 
QUE le blocage bloque (génération PDF seule, ou aussi signature) 
avant de basculer - bonne prudence, en cours.

Rappel : points 4, 6, 7 restent à faire valider par le CDO de Jean-
Charles, pas par Opus ni Sonnet - l'inventaire ne vaut pas avis.
```

---

#### enforceContractProfile ARMÉ — Effet réel mesuré + trou de sécurité trouvé (03/08)

##### Bascule effectuée

```
✅ false -> true en production, via toggle /admin/config existant. 
Aucun code modifié.
```

##### Effet réel, corrigé après vérification (pas l'estimation initiale)

```
Règle réelle (lib/contractProfile) : praticiens = RPPS + numéro 
Ordre + adresse ; structures = SIRET + adresse. Le SIRET N'EST PAS 
exigé d'un praticien - correction de l'estimation initiale ("7 sur 
8").

Résultat mesuré : SEULEMENT 2 comptes sur 8 passent (Jean-Charles 
DUBIEN, Julien MORISOT) - et ce sont précisément les deux qui ont 
une relation/contrat en cours. Les 6 autres sont bloqués avec 
message explicite ("Identité contractuelle incomplète") jusqu'à 
complétion de profil.
```

##### 🔴 TROU DE SÉCURITÉ TROUVÉ — le garde protège le PDF, pas la signature

```
Vérifié AVANT de basculer (bonne discipline) : le blocage ne vit QUE 
dans la génération du PDF (contrat/route.ts:132). La route de 
SIGNATURE ne vérifie RIEN - aucune occurrence du contrôle d'identité.

En pratique le parcours normal est fermé (sans PDF généré, 
l'utilisateur n'atteint pas l'étape de signature via l'interface). 
Mais l'ENDPOINT reste ouvert : rien au niveau API n'empêche de 
signer un contrat dont l'identité contractuelle est incomplète.

Formule retenue : "Le drapeau protège le chemin normal, pas la porte 
de service." 

CONNEXION : même famille que l'audit permissions complet mené plus 
tôt dans le projet (findings #1-8, protection UI sans equivalent 
serveur) - une 9e variante du même défaut de fond.

✅ DÉCISION (03/08) : fermer aussi ce trou. Correctif ciblé demandé : 
même vérification, mêmes conditions, ajoutée dans signature/route.ts.
```

##### Ce qui reste ouvert (inchangé)

```
- Rappel post-signature de communication à l'Ordre (avec champ de 
  suivi) - pas encore pris
- Champ "autorisation de remplacement" - pas encore pris
- 4 arbitrages (publicité, notation, mise en avant payante, 
  rémunération au contrat) - pour le CDO de Jean-Charles, pas Opus 
  ni Sonnet. Note utile sur la notation : zéro note en base 
  actuellement, moment favorable pour décider avant tout usage réel.
```

##### Statut

```
✅ enforceContractProfile armé et vérifié. 🟡 Fermeture de la faille 
signature/route.ts autorisée, en attente d'envoi/exécution.
```

##### FERMETURE DE LA PORTE DE SERVICE — Signature protégée + message proactif décidé (03/08)

###### Livré

```
✅ Garde étendu à signature/route.ts (commit 1b40bd7) - mêmes 
conditions que la génération PDF. Message adaptatif selon le côté 
défaillant ("complétez votre profil" vs "l'autre partie doit 
compléter le sien"). Non vérifié à l'écran par choix éthique (aurait 
nécessité de monter une relation avec un compte tiers incomplet, 
refusé de le faire sans directive explicite) - raisonnement logique 
jugé suffisant (les 2 seuls comptes complets sont precisement ceux 
qui passent).
```

###### ✅ LIVRÉ — Message proactif aux deux emplacements (commits, dont 1a52258)

```
DEUX EMPLACEMENTS, RAISON DISTINCTE POUR CHACUN :
- "Mon compte" : prévient "un jour" - bandeau visible à la prochaine 
  connexion si identité incomplète. Calcul sur L'ÉTAT COURANT DU 
  FORMULAIRE (pas le profil enregistré) - disparaît en tapant, sans 
  attendre la sauvegarde. Bon détail UX, évite de reprocher à 
  l'utilisateur ce qu'il vient de saisir.
- Fiche de mise en relation, au-dessus du bouton contrat : prévient 
  "maintenant, pour CE contrat-là", avec lien direct "Compléter mon 
  profil →" vers /compte. RIEN affiché pour un poste salarié (aucun 
  contrat n'y est généré, évite d'inquiéter sans objet).

Les deux ensemble évitent l'angle mort qu'un seul aurait laissé : on 
ne va pas sur "Mon compte" sans raison, et découvrir l'exigence sur 
la fiche sans savoir où la résoudre agace.

✅ ARCHITECTURE SALUÉE : AUCUNE DUPLICATION DE LOGIQUE. Les 4 
surfaces (2 gardes serveur + 2 avertissements) appellent TOUTES 
missingContractLabels (lib/contractProfile) - "source unique de 
vérité, partagée serveur et client", déjà conçue comme telle avant 
même cette feature. Si la règle change, les 4 suivent 
automatiquement.

Non vérifié à l'écran (le match test JC↔Julien concerne précisément 
les 2 seuls comptes complets, donc rien à voir sur cette fiche pour 
ce cas) - jugé non nécessaire, la logique s'appuie sur la même 
fonction déjà éprouvée par les gardes serveur (exigence de justesse 
plus haute que celle-ci). À observer à la prochaine connexion 
naturelle sur un compte incomplet.
```

###### Récapitulatif de l'audit déontologique — état final de la session

```
✅ FAIT : enforceContractProfile armé + garde étendu à la signature 
   (fermeture complète du "chemin normal" ET de la "porte de service")
✅ FAIT : message proactif décidé, prompt prêt
🟡 RESTE À PRENDRE (proposé par Opus, pas encore choisi) : rappel 
   post-signature de communication à l'Ordre (avec champ de suivi), 
   champ "autorisation de remplacement"
⚪ POUR LE CDO DE JEAN-CHARLES, PAS POUR OPUS NI SONNET : publicité/
   valorisation des annonces, notation entre confrères (moment 
   favorable - zéro note en base), mise en avant payante, 
   rémunération au contrat (compérage/partage d'honoraires - le plus 
   consequential, signalé en priorité)
```

---

#### RÉ-AUDIT FINAL DE LA SESSION — 6/7 vérifiés, découverte sur la portée du droit de retrait (03/08, clôture)

##### Découverte — le droit de retrait est plus large qu'annoncé

```
Testé en conditions réelles : Paul a supprimé une annonce publiée 
par le TITULAIRE (pas par lui-même) sur son propre poste - le garde 
ouvert ce matin autorise le retrait de TOUTE couverture posée sur le 
poste, quel qu'en soit l'auteur, pas seulement "ce que j'ai publié" 
comme présenté initialement.

CAUSE : le modèle de données ne porte aucun champ d'auteur (Mission 
n'a que profileId=cabinet et cabinetPostId=poste) - impossible de 
distinguer "ma demande" de "celle du cabinet" sans migration.

DEUX OPTIONS PRÉSENTÉES, DÉCISION PRISE :
1. ✅ RETENUE — Assumer : le poste est celui de l'assistant, la 
   couverture concerne son absence, il en dispose (comportement 
   actuel, aucun changement nécessaire)
2. Restreindre — ajouter createdByUserId, migration, garde affiné 
   (NON retenue)
```

##### ✅ BONNE PRATIQUE NOTÉE — commentaire de code corrigé pour refléter la portée réelle

```
Commit a4d4933, commentaire SEUL, aucun changement de comportement. 
Le commentaire décrivait initialement un droit plus étroit ("retirer 
ce que j'ai publié") que ce que le code accorde réellement. Corrigé 
pour documenter la PORTÉE RÉELLE + LA RAISON DE L'ARBITRAGE 
(contrainte du modèle de données + décision assumée), pas seulement 
le comportement.

PRINCIPE À RETENIR : un commentaire qui explique le POURQUOI d'un 
arbitrage, pas seulement le QUOI du code, évite qu'un futur lecteur 
(humain ou IA) ne "corrige" par erreur un comportement volontaire en 
le prenant pour un oubli.
```

##### Bilan des vérifications du ré-audit — 6 sur 7

```
| Correctif | Statut |
|---|---|
| Bandeau proactif "compléter le profil" | ✅ vérifié à l'écran, compte Paul |
| Réglage "ouvert aux postes salariés" | ✅ vérifié, section dédiée |
| "Ouvrir les champs" masqué sur desktop | ✅ largeur nulle à 1440px |
| Anti-doublon | ✅ 409 nommant l'annonce, depuis les 2 comptes |
| Sous-lignes du planning (z-index) | ✅ brique 47px sur sa propre bande |
| Chaîne titulaire→assistant→décembre | ✅ les 2 vues, publication ET retrait |
| Message d'état vide établissement | ⏳ SEUL non observé - reporté |
```

##### Décision de clôture de session

```
✅ Le point restant (message établissement) N'EST PAS vérifié à 
l'écran ce soir - raisonnement jugé suffisant (condition déjà 
confirmée vraie en production par requête directe, changement de 
texte pur, risque faible). Reporté à la prochaine connexion 
naturelle sur ce compte, pas de session supplémentaire forcée.

PRINCIPE DE CLÔTURE RETENU (citation à conserver) : "l'expérience de 
cette session dit qu'un écran non regardé cache parfois un titre en 
double ou un libellé resté en vocabulaire candidat" - la meilleure 
synthèse de la leçon de toute la journée : la compilation et la 
logique seules ne garantissent jamais qu'un écran dit ce qu'on croit 
qu'il dit. Principe à conserver pour toutes les sessions futures.
```

---

#### RATTACHEMENT AUTOMATIQUE — Bug CONFIRMÉ avec preuve en production (03/08)

##### Le bug, avec preuve réelle

```
attachAssistantPostForMatch (signature/route.ts:196) a pour garde :
if (cabinet.type !== TITULAIRE || assistant.type !== ASSISTANT) return;

Mais le feed autorise DEUX types à matcher une mission d'assistanat :
oppositeTypes = [REMPLACANT, ASSISTANT]

Un profil REMPLACANT peut donc signer un contrat d'assistanat SANS 
jamais être rattaché - silencieusement, sans erreur, sans trace.

PREUVE EN PRODUCTION (pas hypothétique) : le SEUL contrat d'assistanat 
jamais signé sur la plateforme (23/07, match cmrujdgx1...) n'a créé 
AUCUN rattachement. 12 postes ont fini avec linkedUserId = null. 
Même angle mort au détachement (l.97).
```

##### Décision — interprétation retenue

```
Deux lectures possibles :
1. Voulu (un remplaçant qui signe un assistanat devrait d'abord 
   changer de type de profil, à lui dire au moment du match/signature)
2. Oubli (le type de profil décrit ce qu'on cherche, pas ce qu'on 
   devient - le garde doit s'élargir au type de MISSION, pas au type 
   de candidat)

✅ DÉCISION (03/08) : Interprétation 2 retenue, préférence d'Opus 
suivie. Cohérent avec le principe déjà posé "collaborateur = 
assistant", et avec le fait que le feed encourage lui-même ce match. 
CONNEXION IMPORTANTE : c'est une manifestation concrète et déjà 
survenue de la tension "chercheur/pourvoyeur" documentée plus tôt 
(section vision architecture) - le type de profil comme identité 
figée VS comme simple préférence de recherche. Contrairement à la 
grande refonte de Phase 3, ce correctif reste CIRCONSCRIT (une 
condition à 2 endroits : attache + détache), pas une réécriture de 
ProfileType partout - traité maintenant, pas différé.
```

##### ✅ CORRIGÉ LE 13/08 — dix jours après la décision

La décision du 03/08 est restée dix jours sans exécution : documentée, jamais livrée. C'était
le plus ancien défaut fonctionnel ouvert du produit.

**Ce que « rattaché » veut dire, concrètement** : `CabinetPost.linkedUserId = userId` du
candidat — le lien entre le compte et le poste du Planning. **Le `ProfileType` n'est pas
touché**, conformément à la décision : « le type de profil décrit ce qu'on cherche, pas ce
qu'on devient ». C'est la mission signée qui fait foi, et son type est vérifié en amont.

**La garde n'était pas entièrement un oubli** — vérifié avant de la lever. Elle portait deux
conditions dans une seule ligne :

| Condition | Verdict |
|---|---|
| `cabinet.type !== TITULAIRE` | **protection réelle, conservée** — c'est elle qui détermine quel camp porte le poste ; sans elle, un match sans titulaire inverserait les rôles |
| `assistant.type !== ASSISTANT` | **l'oubli** — le feed propose les assistanats aux DEUX types (`oppositeTypes = [REMPLACANT, ASSISTANT]`) |

Le côté candidat accepte désormais `REMPLACANT` **ou** `ASSISTANT`. Le contrôle n'a pas été
supprimé : le laisser tomber ferait passer un match TITULAIRE↔TITULAIRE, où l'« assistant »
désigné serait le propriétaire d'un autre cabinet.

**Les deux points sont indissociables.** Le détachement (l.97) portait la même garde :
relâcher l'attache seule aurait créé des rattachements qu'aucune annulation ne défait — un
poste resterait occupé par quelqu'un dont le contrat est rompu.

##### Vérification — fonction réelle, base réelle

Le module TypeScript a été chargé tel quel (via `jiti`) et exercé contre la base de
production, sur le poste « Mathéo » du cabinet de Jean-Charles :

| Cas | Rattaché | Attendu | |
|---|---|---|---|
| REMPLACANT (John Doe) | oui | oui | ✅ le correctif |
| ASSISTANT (Paul) | oui | oui | ✅ pas de régression |
| TITULAIRE (Cabinet la Palmeraie) | non | non | ✅ protection intacte |

Le détachement a été vérifié dans la foulée : `linkedUserId` repasse à `null`. État restauré
après essai — 0 mise en relation, 0 poste rattaché, 5 postes pour le cabinet (inchangé, le cas
TITULAIRE n'a créé aucun poste parasite).

⚠️ **Portée de cette vérification** : elle couvre la fonction de rattachement et son
détachement, contre de vraies données. Elle **NE couvre PAS** le parcours complet depuis
l'interface — un enchaînement swipe → match → double signature aurait signé un contrat au nom
d'un tiers réel, action sortante hors du cadre d'une vérification technique. La route de
signature appelle cette fonction sans condition supplémentaire
(`signature/route.ts:222`), le maillon non rejoué est donc l'appel lui-même, pas la logique.

---

### Donnée, traçabilité et destination institutionnelle

#### AUDIT TRACEEVENT — Résultat et point d'urgence identifié (03/08)

##### Constat d'Opus (verbatim, important)

```
Avec 46 publications, 3 mises en relation et 2 contrats, la base ne 
supporte aujourd'hui aucune affirmation territoriale. L'enjeu de cet 
audit n'est pas de produire des chiffres maintenant, c'est de 
garantir qu'ils seront là quand le volume viendra — et surtout qu'ils 
ne seront pas déjà perdus, ce qui est le cas des annulations.
```

##### Le vrai trou identifié

```
Les ANNULATIONS de matches/contrats après signature ne sont PAS 
tracées par TraceEvent actuellement. Contrairement au petit volume 
(pas un problème - se corrige avec le temps), une donnée 
d'annulation non capturée aujourd'hui est PERDUE DÉFINITIVEMENT, 
meme quand le volume grossira. C'est le seul point vraiment urgent 
de l'audit, par irreversibilite.
```

##### Statut

```
🔴 Prompt de fix prioritaire rédigé (capture TraceEvent des 
annulations) - passe avant les ameliorations de confort, en attente 
d'envoi.
```

##### CAPTURE TRACEEVENT DES ANNULATIONS — Livré (03/08, commit b4bd1f1)

###### 5 points de destruction couverts (2 de plus que prévu par l'audit initial)

```
| Chemin | Origine | Avant |
|---|---|---|
| DELETE /api/match/[matchId] "Annuler la mise en relation" | MATCH_SUPPRIME | suppression totale, sans trace |
| PATCH /api/matches/[id] -> DECLINE/EXPIRE | DECLINE | statut change, sans trace |
| DELETE /api/missions/[id] | ANNONCE_SUPPRIMEE | cascade silencieuse (non isole par l'audit initial) |
| DELETE /api/absences | ABSENCE_SUPPRIMEE | cascade silencieuse (non isole par l'audit initial) |
| DELETE /api/admin/missions/[id] | ADMIN | cascade silencieuse |
```

###### Architecture retenue

```
UN SEUL eventType (MATCH_CANCELLED), pas deux - le moment de 
l'annulation est porte par metadata.stade, evite le risque de double 
comptage/oubli dans une future agregation.

Metadata capture : stade (EN_ATTENTE/DISCUSSION/CONFIRME/
CONTRAT_SIGNE), phase (avant/apres signature), signatures (0/1/2 - 
le cas 1 seule signature distingue explicitement), joursDepuisMatch, 
initiateur, origine. Plus type de relation et matchId en colonnes 
indexees.

Motif de l'annulation : PAS capture, aucune interface ne le collecte 
- rien invente cote UI, conforme a la consigne.
```

###### ✅ Décision privacy-by-design saluée

```
PAS de profileId ecrit, seulement le ROLE (CABINET/CANDIDAT/ADMIN/
SYSTEME). Raisonnement d'Opus : mesurer la fiabilite du marche 
n'exige pas de savoir QUI annule ; conserver l'identite permettrait 
de profiler les praticiens qui se desistent, ce que le cadre RGPD 
deja pose exclut. Decision reversible (le champ existe, pourrait 
etre rempli plus tard si besoin reel et justifie).

Applique proactivement la discipline RGPD deja posee (agregation, 
jamais de profilage individuel) sans qu'elle ait ete redemandee pour 
cette feature precise - bon signe de bonne comprehension du 
principe, pas juste d'execution mecanique d'une consigne.
```

###### Vérification en attente — décision prise

```
Le capteur n'a pas encore ete declenche reellement (compteur a zero, 
seule mise en relation en base = celle avec Julien MORISOT). Opus 
demandait si detruire ce match pour verifier le capteur.

DÉCISION (03/08) : NON, ne pas détruire le match Julien pour ce 
test. La premiere annulation reelle (test ou naturelle) validera le 
capteur d'elle-meme ; le match Julien sert encore a d'autres 
verifications en attente (B12 notamment) - ne pas le sacrifier pour 
un test qui peut attendre.
```

###### Statut

```
✅ LIVRÉ, poussé (b4bd1f1). Vérification empirique différée, pas 
bloquante.
```

---

#### VISION STRATÉGIQUE — Au-delà du SaaS : donnée, MCP, et l'avenir du commerce numérique (03/08)

##### Thèse de Jean-Charles

```
La mode SaaS (interface web classique) a encore 2-3 ans devant elle 
pour generer du revenu, mais l'evolution vers des agents IA (via 
MCP notamment) va commoditiser la couche interface. Ce qui restera 
rare et monnayable : la DONNEE et le rapport donnee/recherche - 
savoir quoi interroger pour obtenir une reponse utile sur un marche 
precis. Question posee : comment penser Soignect des maintenant dans 
cette logique, sans attendre que le changement soit acte ?
```

##### Ce qui existe déjà et va dans ce sens (sans avoir été nommé ainsi)

```
TraceEvent (construit depuis le debut du projet) accumule deja un 
historique territorial - qui remplace ou, quand, a quel taux, quels 
postes restent vacants combien de temps. C'est deja, de facto, la 
construction d'un actif donnee, pense a l'origine pour le "Soignect 
Observatoire" (produit institutionnel ARS/CGSS deja identifie tres 
tot dans le projet). La reflexion de Jean-Charles rejoint et 
generalise quelque chose deja engage, sans lien explicite fait 
jusqu'ici entre les deux.
```

##### Action concrète proposée — serveur MCP léger

```
Le MCP (Model Context Protocol) est le protocole par lequel un agent 
IA interroge un service externe - c'est litteralement le mecanisme 
par lequel cette conversation elle-meme fonctionne avec des outils 
tiers. Si la these est juste, la vraie preparation n'est pas 
philosophique mais TECHNIQUE ET PEU COUTEUSE : exposer les 
capacites de Soignect (chercher une annonce, publier une 
disponibilite, verifier un statut de match) via un serveur MCP, en 
parallele de l'interface web.

Faisabilite : toutes les routes API existent deja (les memes 
routes /api/* qui servent l'interface web) - un serveur MCP est 
essentiellement un habillage different autour de ce qui tourne deja, 
pas une reconstruction. Cout d'implementation faible relativement a 
la valeur strategique de positionnement.

STATUT : idee capturee, PAS construite maintenant (regle du gel), 
mais identifiee comme le chantier le plus concret et le moins couteux 
si Jean-Charles veut avancer sur cette reflexion au-dela de la pure 
theorie. Candidat naturel pour une session dediee en Phase 3, une 
fois la beta stabilisee.
```

##### Limite légale à poser dès maintenant sur la donnée

```
Monnayable proprement : PATTERNS AGREGES ET ANONYMISES uniquement - 
taux de remplissage par zone, delai moyen avant match, saisonnalite 
des tensions, taux de retrocession moyens par secteur.

JAMAIS directement monnayable sans consentement RGPD specifique : 
donnees individuelles (RPPS, comportement d'un candidat precis).

DISCIPLINE A ADOPTER DES MAINTENANT : construire l'habitude 
d'agreger/anonymiser a la source (dans la conception des futures 
requetes/exports), plutot que de devoir retravailler retroactivement 
plus tard un historique de donnees individuelles accumule sans cette 
precaution.
```

##### ✅ DÉCISION DU 03/08 — orientation adoptée MAINTENANT, pas différée

```
Jean-Charles précise : ce n'est PAS une reflexion pour plus tard, 
c'est L'ORIENTATION A PRENDRE DES MAINTENANT. Reformulation explicite 
de la mission du produit :

Soignect n'est PAS "un Uber du remplacement" (une marketplace de 
matching, point final). C'est un FOURNISSEUR DE RESSOURCES ET 
D'INTELLIGENCE SUR LES RESSOURCES DE SANTE. 

L'INTERLOCUTEUR INITIAL (celui qui utilise le produit au quotidien) 
: le remplacant, le cabinet - c'est le moteur de collecte.
L'INTERLOCUTEUR DE DESTINATION A TERME : les grandes organisations 
de sante - hopitaux, CPTS, recruteurs institutionnels, ARS/CGSS.

La marketplace n'est pas la finalite du produit - c'est le mecanisme 
qui genere la donnee dont la finalite a besoin.
```

##### Trois actions concrètes adoptées immédiatement

```
1. MISSION DU PRODUIT REFORMULEE (ce document) - voir ci-dessus, a 
   reprendre dans toute presentation/pitch futur du produit.

2. NOUVELLE REGLE PERMANENTE (ajoutee a PLAN_PASSATION_SPRINTS.md) : 
   toute nouvelle feature doit desormais etre evaluee aussi sous 
   l'angle "quelle donnee ca fait remonter, utile a l'interlocuteur 
   institutionnel futur" - pas seulement sous l'angle UX immediat.

3. AUDIT TRACEEVENT DEMANDE (prompt ci-dessous) - verifier la 
   couverture reelle par rapport a cette destination.
```

##### Statut

```
✅ ADOPTÉ COMME ORIENTATION ACTIVE, pas différé. Le serveur MCP 
(section precedente) reste un chantier futur (Phase 3), mais la 
DISCIPLINE DE COLLECTE, elle, s'applique des maintenant a toute 
nouvelle feature.
```

##### Prompt d'audit TraceEvent rédigé (à envoyer à Opus)

```
Prompt complet redige pour auditer la couverture reelle de 
TraceEvent au regard de cette mission institutionnelle - liste des 
eventType existants, signaux manquants identifies (delai de 
remplissage, taux reels pratiques, annulations post-signature, 
saisonnalite, taux de conversion par etape). Lecture seule, aucun 
code. En attente d'envoi.
```

---

### Module embarquable pour sites de territoire

#### LE MODULE DE LA CPTS NORD BASSE-TERRE MET SES ZONES PRIORITAIRES EN AVANT (15/10) — livré

Constat de Jean-Charles : la CPTS Nord Basse-Terre est la CPTS témoin, et une simple liste de
postes ne lui apporte rien. Elle veut répartir ses ressources vers les communes où elle manque
de soignants.

- **Toutes les professions.** L'instance déclarait « kiné » seulement (titre « Postes de
  kinésithérapie »). Elle couvre désormais `VOCABULAIRE_PROFESSION` (kinés, infirmiers,
  aides-soignants) : titre « Postes de santé », profession écrite sur chaque ligne, libellé
  `libelleTypePoste` (un CDI d'établissement n'est plus une « Collaboration »).
  `filtreAnnoncesVivantes` accepte une liste de professions, toujours explicite.
- **Zones prioritaires en tête.** `InstanceEmbed.clientNom` relie le module à
  `ClientInstitutionnel`. `zonesPrioritairesDuClient` (lib/territoire) lit ses
  `PrioriteTerritoriale` vivantes, avec les mêmes conditions que le fil (déclaration non échue,
  relation client active). Le bloc « Zones prioritaires de la CPTS » liste chaque commune ×
  profession, avec ses postes mis en évidence (« Zone prioritaire »). Une commune prioritaire
  sans poste reste affichée : « Aucun poste publié — proposez-vous ». Viennent ensuite les
  « Autres postes du territoire » (10 au plus). La requête n'a plus de plafond de 10 qui
  pouvait couper un poste prioritaire.
- **Postes cliquables.** Un clic ouvre une fiche dans l'iframe (`PostesEmbed`). Elle montre ce
  que la page publique montre sans compte : type, lieu, période, rémunération, accroche
  tronquée. Elle propose « Je suis disponible sur ces dates », qui ouvre
  `/disponibilites/create?startDate&endDate` pré-rempli (la connexion garde le chemin,
  section 290 ; un poste commencé propose ses jours restants), et « Voir l'annonce sur
  Soignect ».
- **Provenance.** Liens et inscription portent `src=embed-nord-basse-terre`. La page
  `/annonce/[id]` enregistre ce `src` dans sa trace : sans lui, une arrivée depuis le site de
  la CPTS se comptait comme un clic Facebook.
- Les dates du module sont formatées en UTC : à l'heure locale, elles reculaient d'un jour
  (visible en local seulement, le serveur de prod tournant en UTC).

#### QUATRE PORTES D'ENTRÉE — troisième axe du module (14/08) — livré

##### Ce qui empêche l'explosion en matrice

Trois axes pourraient laisser craindre un produit cartésien de textes à maintenir. Il n'en est
rien, parce que **chaque axe ne déclare que ce qui varie avec lui** :

| Axe | Ce qu'il porte |
|---|---|
| `Profession` | le vocabulaire — 4 formes du même mot, plus le `slug` d'URL |
| `Territoire` | le nom, la préposition, la forme courte — des **données**, pas des phrases |
| `Porte` | les **phrases**, écrites comme fonctions de `(profession, territoire)` |

La porte compose ; les deux autres sont ses ingrédients. **Ajouter une porte = une entrée.
Ajouter un territoire = une entrée.** Le module tient en 220 lignes pour trois dimensions.

La porte `CHERCHEUR` **délègue** aux champs déjà portés par `Territoire` : ces textes étaient
les siens depuis l'origine, sans être nommés. Nommés sans être réécrits — les trois pages
géographiques, vérifiées à l'écran, ne changent pas d'un caractère et **gardent leur chemin
historique**, indexé et partagé depuis des semaines.

##### Les six pages

| Porte | URL | À qui |
|---|---|---|
| Chercheur *(existant)* | `/remplacement-kine-{territoire}` × 3 | remplaçants, assistants |
| Cabinet | `/recrutement-kine-guadeloupe` | cabinets libéraux qui recrutent |
| Établissement | `/emploi-kine-guadeloupe` | hôpital, clinique, EHPAD, SSR, CAMSP |
| MSP / CPTS | `/territoire-kine-guadeloupe` | structures territoriales |

Motif `{porte}-{profession}-{territoire}`, dont `remplacement-kine-guadeloupe` était déjà un cas.

##### La porte territoire ne suit PAS le gabarit — délibérément

Les trois premières s'adressent à quelqu'un qui vient **chercher ou pourvoir un poste** : une
liste d'annonces y est l'argument. **Une CPTS ne cherche pas un poste**, elle pilote une offre
de soins. Lui dérouler un fil d'annonces répondrait à côté.

Sa page affiche donc une **répartition par zone, calculée en direct** via `COMMUNE_ZONE`, puis
un argumentaire en trois points. Le **traitement de diffusion est identique** — même trace,
même entrée admin, même partage : c'est la mise en page qui diffère, pas le régime.

##### /admin/diffusion est dérivé du module, plus recopié

La liste des pages y était écrite à la main. Elle est désormais **calculée** depuis `PORTES` et
`TERRITOIRES` : une porte ajoutée y apparaît sans toucher cet écran. C'est l'oubli qu'on rend
impossible — Jean-Charles avait déjà découvert des pages en ligne dont il ignorait l'existence.
Le module embarquable y figure aussi, bien qu'il ne soit pas une page de campagne.

##### Un défaut trouvé par la trace, pas par la compilation

`cheminPage` construisait l'URL depuis `Profession.court` — **« kiné », accentué**. Les chemins
générés pointaient vers `/emploi-kiné-guadeloupe` quand la route est `/emploi-kine-guadeloupe`.

Les pages répondaient (la route existe), donc rien ne se voyait : mais le lien « Ouvrir ↗ » de
`/admin/diffusion` aurait renvoyé un **404**, les `canonical` et `og:url` étaient faux, et les
clés de trace divergeaient des historiques. **Les deux formes compilent aussi bien** — c'est
la lecture des traces en base, après déploiement, qui l'a révélé.

`Profession` porte maintenant un **`slug` déclaré**, pas translittéré : une normalisation
automatique marcherait ici et échouerait ailleurs, et surtout elle serait invisible. Un chemin
public se lit, il ne se devine pas.

##### Vérification

Les six pages répondent en 200, et **les sept clés de trace attendues existent en base**, avec
la distinction humains/robots — aucune clé inattendue, aucune page en « non tracée ». Les 5
traces accentuées, toutes issues de mes propres appels de vérification, ont été retirées pour
ne pas scinder les compteurs.

⚠️ **Non vérifié à l'écran** : l'extension navigateur s'est déconnectée avant le contrôle de
`/admin/diffusion`. La liste y est dérivée du même module que les chemins vérifiés ci-dessus,
et les compteurs lisent les clés confirmées en base — mais le rendu de cet écran n'a pas été
regardé.

---

#### /embed/territoire/[zone] — v1 postes ouverts (13/08) — livré

##### URL et intégration

```
https://www.soignect.fr/embed/territoire/nord-basse-terre
```

```html
<iframe src="https://www.soignect.fr/embed/territoire/nord-basse-terre"
        title="Postes de kinésithérapie — Nord Basse-Terre"
        style="width:100%; height:520px; border:0;"
        loading="lazy"></iframe>
```

Hauteur conseillée **520 px** pour 5 postes (~70 px par ligne + en-tête + CTA). La largeur suit
l'hôte, la mise en page est fluide. Une iframe ne s'auto-dimensionne pas : au-delà d'une
dizaine d'annonces, prévoir un `height` plus grand ou accepter le défilement interne.

##### Trois mécanismes déjà en place — rien à créer

| Besoin | Ce qui existait |
|---|---|
| Rendu sans chrome | le layout **racine** n'a ni en-tête ni menu ; la navigation vit dans le groupe `(app)`. Être hors de ce groupe suffit — comme `/annonce/[id]` et les pages de campagne |
| Accès public | **aucun middleware** dans le produit : chaque route appelle `auth()` si elle en a besoin. Celle-ci ne le fait pas |
| Iframe autorisée | **aucun `X-Frame-Options` ni `frame-ancestors`** servi en production (vérifié par `curl`) |

##### Filtre partagé, pas réécrit

`lib/annoncesTerritoire.filtreAnnoncesVivantes(zones, communes)` porte les deux corrections
apprises sur la page de campagne, qu'une réécriture aurait refaites :

- **macro-zones ET communes acceptées** — les annonces antérieures au système de zones n'ont
  qu'un `location` en texte libre ; ne comparer que les zones en écartait 3 sur 10 ;
- **expiration écrite en positif** — `NOT (null < maintenant)` ne vaut pas vrai en SQL et
  faisait disparaître toutes les annonces sans date de fin.

La page `/remplacement-kine-guadeloupe` l'utilise désormais aussi : une seule source.

##### Neutralité visuelle — dont un défaut trouvé à l'écran

Gris, une seule couleur d'accent pour le CTA, aucun aplat de marque.

**Le `<body>` de l'application impose `background-color: var(--md-background)`** (globals.css).
Dans une iframe plus haute que son contenu, cette couleur débordait et dessinait une bande
étrangère sur le site hôte. Le fond est désormais **transparent** sur cette route : celui de
l'hôte passe au travers, clair ou sombre.

Le CTA s'ouvre **hors de l'iframe** (`target="_blank"`) : enfermer une inscription dans un
cadre de quelques centaines de pixels sur un site tiers ne mènerait nulle part.

##### Périmètre du territoire

`NORD_BASSE_TERRE` au sens du produit — **Pointe-Noire, Deshaies, Sainte-Rose, Lamentin**.
5 annonces actives au 13/08, toutes à Pointe-Noire.

⚠️ **Le périmètre réel de la CPTS Nord Basse-Terre n'a pas été vérifié** et peut différer de
cette macro-zone, qui est un découpage produit. À confirmer avec Jean-Charles avant diffusion :
un module qui prétend couvrir un territoire doit couvrir le bon.

##### v2 non construite, emplacement réservé

L'**indicateur de tension** est marqué en commentaire dans le code, non implémenté. Sa source
n'est pas tranchée : le zonage ARS (arrêté 971-2024, 2 catégories en Guadeloupe) est un
classement réglementaire régional, l'APL de la DREES est une donnée nationale brute — deux
couches distinctes. Un indicateur de tension faux sur le site d'une CPTS coûterait plus cher
que son absence.

La page est **non indexée** (`robots: noindex`) : son contenu duplique la page de campagne, qui
reste canonique. Sa fréquentation est tracée sous la clé `embed-nord-basse-terre`, visible dans
`/admin/diffusion`.

---

### Diffusion et acquisition

#### VISION — Multiples points d'entrée adressés par cible (27/07)

##### Constat déclencheur

```
Aujourd'hui, tout lien externe (post Facebook, etc.) mène vers 
/login — une porte de service sans argument, sans preuve, sans 
réponse à "pourquoi moi, pourquoi maintenant". Un seul point 
d'entrée pour des cibles aux besoins radicalement différents.
```

##### Décision de cadrage

```
DES PORTES DIFFÉRENTES, PAS DES NOMS DIFFÉRENTS. La vision 
multi-marque (section 185, différée) reste hors sujet ici : "Soignect" 
n'est même pas encore déposé à l'INPI, créer plusieurs identités 
maintenant serait une dilution avant l'établissement de la marque 
mère. Une seule marque, plusieurs pages d'entrée adressées, qui 
débouchent toutes sur la même inscription — en PRÉ-SÉLECTIONNANT le 
type de profil (gain d'usage, pas seulement marketing).
```

##### Cibles identifiées et leur douleur spécifique

```
- Titulaire Guadeloupe : veut arrêter de galérer à trouver quelqu'un
- Remplaçant local : veut voir ce qui se passe près de chez lui
- Remplaçant métropolitain : ne cherche pas un poste, cherche une 
  aventure sécurisée (logement, véhicule, à quoi ressemble la vie 
  là-bas) — PRIORITÉ, cible la plus rare et la plus différenciante
- Jeune diplômé : l'Avenant 7 ferme l'installation directe en 2027, 
  le remplacement devient sa porte d'entrée obligée, personne ne le 
  lui explique clairement
- Établissement : cherche du salarié, ne se reconnaît dans aucun des 
  discours ci-dessus
```

##### Pages envisagées (une seule construite pour l'instant)

```
- /venir-en-guadeloupe (métropolitain) — PRIORITAIRE, en cours
- /assistanat (jeune diplômé, argument réglementaire 2027)
- /cabinets (titulaire)
- /etablissements (salariat)
```

##### Bénéfice secondaire

```
Chaque porte devient un point de mesure. TraceEvent déjà en place — 
permet enfin de savoir quel canal produit des inscriptions, ce qui 
est impossible aujourd'hui avec un point d'entrée unique.
```

##### Discipline de séquencement

```
Une seule page construite d'abord (métropolitain), mesurée, puis 
généralisation SEULEMENT si conversion prouvée. Rappel du risque 
déjà vécu : lancer plusieurs chantiers d'un coup a fait reculer la 
bêta de 4 jours (audit du 21/07).
```

##### Statut

```
✅ Prompt complet rédigé et remis à Jean-Charles pour envoi (27/07). 
Cumulé dans PROMPTS_EN_ATTENTE.md (B7). Contrainte de portée explicite 
dans le prompt : une seule page construite, pas les 3 autres, pas de 
nom de marque distinct.

🔴 CORRECTION DE SUIVI (03/08) : B7 N'A JAMAIS ÉTÉ CONSTRUITE. Le ✅ 
ci-dessus documentait que le prompt était rédigé et remis — pas 
qu'il avait été exécuté. Aucune vérification n'a jamais confirmé 
l'exécution. MÊME FAMILLE que le "malentendu du 23/07" (voir section 
dédiée) : un ✅ affirmant plus qu'il ne sait.

Ce qui existe réellement : une page DIFFÉRENTE, /remplacement-kine-
guadeloupe (origine exacte non tracée), trouvée et largement corrigée 
le 03/08 par Opus (filtres zones, disponibilités remplaçants absentes 
du côté preuve, annonces expirées affichées comme actives, piège SQL 
NOT(null<now), messaging gratuité). 

✅ DÉCISION (03/08) : ne pas construire B7 séparément. Utiliser 
/remplacement-kine-guadeloupe comme page de diffusion, avec l'ajout 
de la pré-sélection du profil au CTA (~30 lignes, voir prompt ci-
dessous). Cohérent avec la discipline de simplification déjà 
engagée — ne pas construire deux fois la même chose.

B7 reste documenté ci-dessus pour mémoire historique, mais n'est PLUS 
un chantier actif.
```

---

#### PAGE DE DIFFUSION — /remplacement-kine-guadeloupe corrigée, décision prise (03/08)

##### Corrections livrées (commit 1aef755)

```
| | Avant | Après |
|---|---|---|
| Annonces affichées | 7 | 9 |
| Dont chercheurs de poste | 0 | 2 |
| Promesse chiffrée fausse | présente | retirée |

FILTRE ZONES corrigé : comparait une liste figée de 32 communes au 
champ libre "location" - accepte désormais les deux (une annonce 
antérieure au système de zones n'en a pas). Saint-Martin/Saint-Barth 
restent exclus (pages dédiées).

DISPONIBILITÉS REMPLAÇANTS ENFIN VISIBLES - leur "location" valait 
une macro-zone ("Sud Basse-Terre") ou une liste, ne passait jamais le 
filtre exact. "Une page censée prouver que ça bouge des deux côtés 
n'affichait que des cabinets."

FILTRE ANNONCES EXPIRÉES ajouté - aucun avant, une annonce à période 
passée s'affichait comme preuve d'activité. PIÈGE SQL TROUVÉ EN 
EXÉCUTANT (pas en relisant) : NOT (null < maintenant) ne vaut pas 
vrai en SQL - 3 annonces sans date de fin ("dès septembre") 
disparaissaient silencieusement dans la première version du fix.

GRATUITÉ : plus aucun seuil/date annoncé pour les cabinets. Confirmé 
: triggerBillingIfNeeded ne s'applique qu'au type TITULAIRE - un 
chercheur de poste n'est JAMAIS facturé, quel que soit le devenir du 
mode bêta. Message : "Remplacement, assistanat, collaboration : la 
recherche de poste est gratuite, sans frais ni engagement."
```

##### 🔴 Découverte majeure — /venir-en-guadeloupe (B7) n'a jamais existé

```
Voir correction dans la section B7 plus haut. Résumé : un suivi 
erroné a laissé croire pendant des jours qu'une page dédiée existait, 
alors que seul le prompt avait été rédigé, jamais confirmé exécuté.
```

##### ✅ Décision (03/08)

```
Utiliser /remplacement-kine-guadeloupe comme page de diffusion, ne 
pas construire B7 séparément. Ajouter la pré-sélection du profil au 
CTA d'inscription (actuellement /register nu, sans lecture du type 
de profil souhaité).
```

##### Statut

```
✅ Corrections de fond livrées et vérifiées. 🟡 Prompt de 
pré-sélection du profil rédigé ci-dessous, en attente d'envoi.
```

---

### Géographie du matching

#### COMMUNE ↔ ZONE — comment le score géographique est résolu (13/08)

##### Trois granularités, deux portées par le même modèle

| Rôle | Champ | Remarque |
|---|---|---|
| Proposeur | `Mission.location` (`String`) | commune, obligatoire |
| Chercheur | `Mission.zones` (`ZoneGeographique[]`) | macro-zones souhaitées |
| Territoire | `Profile.region` | Guadeloupe / Saint-Martin / Saint-Barth — **pas** une zone |

Les deux premiers vivent sur `Mission`, pas un par camp : la distinction cabinet/candidat est
un **usage**, pas une contrainte de schéma.

##### La correspondance EST résolue — par une constante, pas par la base

`scoreGeo` (`deepseek.ts:101`) pivote sur `zoneOfCommune()`, qui n'est qu'un accès à
`COMMUNE_ZONE` — 35 entrées en TypeScript.

```
25 pts — la commune de l'un tombe dans les zones souhaitées de l'autre
25 pts — communes identiques
18 pts — communes différentes, MÊME macro-zone
12 pts — commune manquante d'un côté
 6 pts — rien en commun
```

La comparaison est **toujours commune ↔ zones de l'autre**, jamais zones ↔ zones : la
flexibilité géographique n'existe que côté candidat, le cabinet a une adresse fixe.

**Le poids réel n'est pas 20/100** : `geoRaw` est sur 25, puis renormalisé au socle —
**30 en remplacement, 25 en long terme**, eux-mêmes au prorata des bonus en jeu.

##### Les couches ne sont PAS mélangées

`communes.ts` porte deux objets distincts, sans aucune valeur APL :

- `COMMUNE_ZONE` — commune → **macro-zone produit**, découpage maison, sans rapport avec l'ARS ;
- `ZONE_3_INTERMEDIAIRE` / `ZONE_4_NON_PRIORITAIRE` — le **zonage réglementaire** (arrêté
  971-2024).

Le seul piège est le mot « zone », qui désigne deux choses. `CommuneAPL` porte bien la donnée
DREES (couche 2), nationale par construction.

---

#### COMMUNEZONE — table générée depuis COMMUNE_ZONE (13/08) — livré

##### Deux référentiels d'accord par chance

`CommuneZone` (table Prisma, 35 lignes) dupliquait `COMMUNE_ZONE` (35 entrées). Comparés entrée
par entrée le 13/08 : **zéro écart** — mais **rien ne les synchronisait**. Aujourd'hui ils
coïncident ; demain, rien ne le garantissait.

La table n'est lue par **aucun code produit** : elle sert les analyses SQL par territoire
(Soignect Observatoire). C'est la constante qui décide du matching.

##### La constante est désormais la source, la table en est dérivée

`scripts/sync-commune-zone.mjs`, dans la convention maison (`.mjs`, idempotent, mode simulation
par défaut) :

```
node scripts/sync-commune-zone.mjs           → rapporte les écarts, n'écrit rien, sortie 1
node scripts/sync-commune-zone.mjs --apply   → régénère        (npm run db:sync-zones)
                                                                 npm run db:check-zones
```

Il lit `COMMUNE_ZONE` **depuis le vrai module TypeScript** (via `jiti`), jamais une copie : le
script et `scoreGeo` voient forcément la même chose. Une recopie aurait recréé le problème
qu'on ferme.

Régénération par `upsert`, pas `TRUNCATE` + `INSERT` : la table n'est jamais vide, même une
fraction de seconde.

**`scoreGeo` et `zoneOfCommune` sont inchangés** — le scoring reste synchrone et lit toujours
la constante. Aucun changement de comportement.

##### Vérifié en provoquant la divergence

La conformité seule ne prouvait rien (les deux étaient déjà d'accord). Trois écarts ont donc été
introduits en base, un de chaque nature :

| Écart | Détecté | Corrigé par `--apply` |
|---|---|---|
| `Deshaies` classée en `MARIE_GALANTE` | ✅ | ✅ → `NORD_BASSE_TERRE` |
| « Commune fantôme » absente de la source | ✅ | ✅ supprimée |
| `Goyave` retirée de la table | ✅ | ✅ recréée |

Sortie **1** en mode vérification, **0** après régénération, table revenue à ses 35 lignes
d'origine. La sortie 1 rend le script utilisable tel quel comme garde-fou — **le projet n'a ni
CI ni hook de pré-commit** (aucun `.github/workflows`, aucun `.husky`), donc rien à y brancher
aujourd'hui : `npm run db:check-zones` est le crochet prêt à l'emploi le jour où l'un des deux
existera.

##### Le commentaire du schéma dit maintenant le danger

Une modification faite dans la table serait effacée à la régénération **et**, plus grave,
n'aurait aucun effet sur le matching entre-temps — le scoring ne la lit pas. C'est écrit
au-dessus du modèle, avec le renvoi vers la source et la commande.

#### LE PONT COMMUNE → CODE INSEE (17/08) — livré

##### Ce que l'investigation du 13/08 n'avait pas vu

Elle avait cartographié `Mission.location`, `Mission.zones`, `CommuneAPL` et le zonage ARS, et
conclu que `CommuneAPL` « porte la bonne donnée mais reste non alimentée ». **Deux erreurs dans
cette phrase**, trouvées le 17/08 en interrogeant la base au lieu de lire le schéma :

1. **La table EST alimentée** : 112 lignes, dont les **32 communes de Guadeloupe**, `aplKine`
   renseigné partout. « Alimentation absente » désignait l'absence de **script**, pas de
   données — la nuance décide s'il faut créer des lignes ou seulement les lire. Il ne faut pas.
2. **Rien ne reliait cette table à une annonce.** `CommuneAPL` est clé par `codeInsee` ; or
   `codeInsee` n'apparaissait **nulle part** hors du schéma et de `/admin/apl`. La donnée était
   à la fois présente et inatteignable. C'est le vrai obstacle, et il n'était nommé dans aucune
   des deux investigations.

##### Le décalage de libellés, mesuré et non déduit

La jointure évidente (`WHERE commune = location`) échoue sur **7 libellés sur 35** :

| Forme du piège | Libellés | Ce que fait la jointure naïve |
|---|---|---|
| Produit désambiguïsé, INSEE non | `Grand-Bourg (Marie-Galante)`, `Saint-Louis (Marie-Galante)`, `Terre-de-Haut (Les Saintes)`, `Terre-de-Bas (Les Saintes)` | perd les 4, en silence |
| Deux libellés, un territoire | `Marigot (Saint-Martin)`, `Grand Case (Saint-Martin)` | correspondance **non injective** |
| Pas une commune du tout | `Grand Case (Saint-Martin)` | aucun code propre, emprunte celui de Saint-Martin |

Le rapport de scoping annonçait « au moins 4 » sur la foi de la nomenclature INSEE. **7** après
comptage : il avait manqué Saint-Martin (×2) et Saint-Barthélemy.

##### `COMMUNE_INSEE`, déclaré et non dérivé

Table dans `src/lib/communes.ts`, aux côtés de `COMMUNE_ZONE`, plus `inseeOfCommune()`.
**Troisième application de la même règle** après le `slug` d'URL (14/08) et `Profession.enumBase`
(17/08) : aucune normalisation automatique (retirer la parenthèse, comparer sans accents) ne
survivrait au cas « deux libellés, un code », et surtout elle serait invisible.

**Un code valide ne garantit pas une ligne APL.** `CommuneAPL` ne couvre que 971/972/973/974 :
Saint-Martin (978) et Saint-Barthélemy (977) ont quitté la Guadeloupe en 2007. Leurs 3 codes
sont exacts et ne trouveront jamais rien — fait administratif, pas défaut à corriger.

##### `npm run db:check-insee` — rapporte, ne répare pas

Volontairement **sans `--apply`**, contrairement à `db:sync-zones`. Là-bas une constante fait
autorité et la table en est dérivée ; ici les deux côtés sont autoritaires et aucun ne peut
réparer l'autre — un code INSEE ne s'invente pas, et la donnée DREES n'a pas à être réécrite
depuis le produit. **Un `--apply` aurait été le vrai danger** : il aurait fabriqué des lignes APL
vides pour faire taire l'alerte.

Sortie 1 réservée au cassant (libellé non ponté, entrée orpheline, code introuvable dans un
département couvert). Les absences 977/978 sont signalées **sans** faire échouer.

##### Vérifié en cassant, comme le précédent

| Écart injecté | Détecté |
|---|---|
| `Deshaies` → code inexistant `97199` | ✅ `INTROUVABLE dans CommuneAPL` |
| `Goyave` retirée du pont | ✅ `dans le produit, absente du pont` |
| « Commune Fantôme » ajoutée au pont | ✅ `dans le pont, absente du produit` + partage de code signalé |

Sortie **1** sur le pont cassé, **0** après restauration. À l'état sain, le script affiche les
4 libellés que seul le pont rapproche — le décalage est montré, pas supposé.

**Aucun consommateur au moment de sa livraison** : le pont a été construit avant son premier
lecteur. Celui-ci est arrivé le jour même — voir la priorité territoriale ci-dessous.

#### PRIORITÉ TERRITORIALE DÉCLARÉE (17/08) — livrée

##### Ce qui existait, et ne faisait rien

`CommuneAPL.boost*` (−10 à +10, une colonne par profession) est éditable dans `/admin/apl`
depuis longtemps. **16 des 32 communes de Guadeloupe portent une valeur non nulle**, dont trois
des quatre communes de Nord Basse-Terre (Pointe-Noire, Deshaies, Sainte-Rose à +2). Aucune
logique produit ne les lisait. L'écran invitait donc à régler un curseur sans effet, pendant que
le feed affirmait à l'utilisateur que ce curseur agissait.

##### Ces valeurs ne sont pas des déclarations — mesuré le 18/08

La phrase ci-dessus est vraie et a été lue de travers, ici comme dans le ROADMAP : « quelqu'un a
déjà déclaré des priorités dans l'admin ». **Personne n'a jamais touché ces curseurs.**

Les **112 lignes** de `CommuneAPL` portent un `updatedAt` identique **à la milliseconde**
(`2026-06-28T18:16:37.780Z`). La colonne est `@updatedAt` : une seule saisie dans `/admin/apl`
aurait décalé sa ligne. Aucune ne l'est. Les `boost*` sont entrés avec l'import initial, et
suivent l'indicateur APL au lieu de le contredire :

| `boostKine` | communes | `aplKine` observé |
|---|---|---|
| 3 | 11 | 0 (aucune donnée) |
| 2 | 22 | 24,6 → 166 |
| 1 | 23 | 117,5 → 203,7 |
| 0 | 56 | 0,3 → 405 |

Réparti uniformément sur les quatre départements — 16/32 (971), 17/34 (972), 11/22 (973),
12/24 (974). Une CPTS de Guadeloupe n'aurait pas classé Maripasoula ni Cilaos.

**Ce que le module met donc en avant est une dérivation d'un indicateur national, pas un jugement
porté par une institution locale.** Le comportement reste défendable — une commune sous-dotée
mérite d'être montrée. Le récit ne l'était pas : c'est la même erreur que `979ccd8` d'un cran plus
bas. En `979ccd8` le mécanisme n'existait pas ; ici il existe, mais on attribuait à une
institution un chiffre que personne n'avait posé. Attrapée avant tout push.

Conséquence sur la colonne elle-même : `boost*` **ne peut pas devenir** le canal de déclaration
d'une CPTS. Elle est déjà occupée par une valeur dérivée, et une colonne qui mélange les deux rend
une déclaration indistinguable d'un calcul — c'est le manque n°3 déjà nommé sur `CommuneAPL`.

##### Où elle vit : dans l'ordre, jamais dans le score

`src/lib/territoire.ts`, appliqué dans `/api/feed` à côté de la désirabilité et du bonus
saisonnier. La discipline du 03/08 vaut telle quelle : « cette commune manque de kinés » est un
jugement de santé publique porté par une institution, il ne dit rien de l'accord entre deux
personnes et n'a rien à faire dans `computeAffinityScore`.

**Dosage — facteur 3, soit ±30 au maximum.** Le boost brut (±10) ajouté tel quel serait noyé
face à un palier Premium de 50. ±30 le met à égalité avec le bonus saisonnier et sous le palier
Premium, ce qui se défend en une phrase devant une CPTS comme devant un abonné : une commune
déclarée prioritaire au maximum pèse autant que la fenêtre de tension, jamais autant qu'un
abonnement payé.

##### Elle ne joue que dans un sens, et c'est délibéré

« Il manque des kinés à Deshaies » veut dire : montrer les **postes** de Deshaies aux candidats.
Pas : mettre en avant les **candidats** habitant Deshaies auprès des cabinets — un cabinet de
Deshaies cherche quelqu'un, pas quelqu'un du coin. Le bonus ne s'applique donc qu'aux lecteurs
candidats. Le produit avait déjà un bonus directionnel en sens inverse (le saisonnier ne joue
que devant un cabinet) : les deux ne se rencontrent jamais.

##### La mention de transparence est revenue, mais conditionnée

Retirée le matin faute d'être vraie, remise l'après-midi avec son mécanisme. Elle n'apparaît que
si au moins une annonce du feed courant est réellement remontée à ce titre (en-tête
`x-feed-priorite-territoriale`), et se tait sinon. **Ne jamais la réécrire en inconditionnel** :
une phrase en dur redeviendrait fausse le jour où plus aucune commune n'est déclarée, et
personne ne le remarquerait — c'est exactement ainsi que la version précédente a survécu depuis
`979ccd8`.

**« par sa CPTS » retiré le 18/08.** La condition portait sur le mécanisme et tenait ; c'est
l'attribution qui était fausse (voir ci-dessus : personne n'a rien déclaré). La mention affichée
ne nommait donc plus d'auteur.

**Et remise le 20/08 (B2, `d238531`)** — troisième version de cette phrase, la première qui
puisse être vérifiée. Voir le détail plus bas ; en résumé : elle nomme l'institution quand une
seule a déclaré, et retombe sur une formule **sans auteur** dans tous les autres cas. Le repli
n'est jamais une attribution approximative.

##### Vérifiée sur la donnée réelle

| Cas | Attendu | Obtenu |
|---|---|---|
| Bornage `+99` / `−99` | ±30 | ±30 |
| `Deshaies`, `Pointe-Noire`, `Sainte-Rose` (boost 2) | +6 | +6 |
| `Lamentin` (boost 0) | 0 | 0 |
| **`Terre-de-Bas (Les Saintes)`**, base écrit `Terre-de-Bas` | +3 | **+3** |
| `Grand Case (Saint-Martin)`, hors périmètre APL | 0 | 0 |
| Profession `INFIRMIER`, mêmes communes | boosts différents | 3 entrées |

La ligne en gras est celle qui compte : **sans le pont `COMMUNE_INSEE`, elle aurait rendu 0 en
silence.** C'est la démonstration que le bloc précédent n'était pas une précaution théorique.

##### Effet réel aujourd'hui : AUCUN — vérifié à l'écran, contre l'attente

6 des 12 annonces de cabinet vivantes sont à Pointe-Noire, seule commune déclarée qui porte des
annonces, et le bonus leur donne bien +6. **L'ordre affiché est pourtant identique avec et sans
le bonus**, comparé ligne à ligne :

```
SANS bonus            AVEC bonus
100  Pointe-Noire ×6   106  Pointe-Noire ×6      ← même rang
  0  Le Gosier           0  Le Gosier
  0  Saint-Claude        0  Saint-Claude          (…)
```

**Parce que ces 6 annonces sont celles du cabinet fondateur**, dont `isFounding` fixe la
désirabilité à 100. Elles étaient déjà en tête, pour une raison qui n'a rien de territorial.
Le bonus les fait passer de 100 à 106 : rien ne bouge.

La première formulation de cette section affirmait « le levier déplace réellement quelque chose,
le PoC est démontrable ». **C'était faux**, et l'erreur mérite d'être gardée : elle vient d'avoir
lu que 6 annonces recevaient le bonus, sans vérifier ce qu'elles valaient sans lui. Un bonus qui
s'applique n'est pas un bonus qui déplace.

##### La tension structurelle que ça révèle

Le plafond du levier institutionnel est **+30** ; `isFounding` vaut **100**. Une commune déclarée
prioritaire par une CPTS ne peut donc JAMAIS faire remonter une annonce au-dessus de celles du
cabinet fondateur. Sur un feed où ce cabinet publie, la priorité territoriale ne réordonne que
ce qui est déjà sous lui.

Ce n'est pas un défaut de dosage — remonter le facteur ferait passer une préférence gratuite
devant un abonnement payé, ce que le §dosage écarte explicitement. C'est un arbitrage entre deux
leviers qui n'avaient jamais eu à cohabiter, **à trancher avant la démonstration à la CPTS** :
sur le territoire de Nord Basse-Terre, le cabinet fondateur et la commune prioritaire sont le
même endroit (Pointe-Noire), donc la démonstration ne montrerait rien.

Pour rendre l'effet visible il faudrait une commune déclarée prioritaire portant des annonces
d'un cabinet NON fondateur — aujourd'hui Le Gosier, Saint-Claude, Baie-Mahault, Pointe-à-Pitre
et Les Abymes sont toutes à désirabilité 0 et aucune n'est déclarée.

##### L'arbitrage, tranché le 18/08 : le dosage n'était pas la question

**Verdict : `isFounding` garde la tête, le facteur ne bouge pas — mais pas pour la raison
avancée ci-dessus.** Le défaut n'est pas que 30 soit trop petit devant 100 : c'est que ces deux
nombres s'**additionnent sur un seul axe** alors qu'ils sont de deux natures.

| | Nature | Valeurs |
|---|---|---|
| Désirabilité | **échelle de rang** commerciale — qui paie, qui possède | Gratuit 0 · Premium/Structure 50 · Boost 80 · Fondateur 100 |
| Saisonnier, territorial | **modulations** — une tension du terrain | +30 · ±30 |

Les sommer oblige chaque nouveau levier à se doser contre le tarif. C'est ce qui a produit la
fausse alternative — « trahir l'abonné » ou « un levier inerte » : les deux branches sont
mauvaises parce que la question l'est.

**La forme juste est un tri lexicographique** : rang commercial d'abord, modulations ensuite au
sein du rang. Aucun levier gratuit ne passe alors devant un abonnement payé quel que soit son
dosage, et `FACTEUR_PRIORITE_TERRITORIALE` cesse de porter une signification commerciale qu'il
n'aurait jamais dû porter.

**Elle n'est pas implémentée, et c'est le point.** Elle protégerait un levier institutionnel qui
n'existe pas : la colonne lue ne contient aucune déclaration. L'écrire aujourd'hui serait de
l'architecture à vide — la règle qui garde `FENETRE_TENSION_GUADELOUPE` en constante plutôt qu'en
table. Le déclencheur est nommé dans le code : le jour où une institution écrit vraiment dans le
produit, c'est le tri qu'on change, pas le facteur.

##### Ce qui bloque réellement la démonstration à la CPTS

Ni le dosage ni l'ordre. Deux faits mesurés le 18/08 sur les **11** annonces de cabinet vivantes :

1. **Le cabinet fondateur est celui de Jean-Charles** (`isFounding`, `institutionalPartner`), et
   il porte **6 des 11 annonces**, toutes à **Pointe-Noire** — la commune de Nord Basse-Terre
   dont il serait question. Montrer « votre commune prioritaire remonte » y afficherait le
   cabinet du vendeur, en tête pour une raison qui n'a rien de territorial. Aucune règle de tri
   ne corrige ça ; seul le choix du terrain, ou le dire à voix haute, le corrige.
2. **Rien n'a été déclaré par personne**, donc il n'y a pour l'instant aucune priorité de la CPTS
   à lui montrer — seulement notre import du 28/06.

**Mise à jour du 20/08.** Le point 2 est levé : la CPTS Nord Basse-Terre a une relation ouverte
et une déclaration réelle (Deshaies). Le point 1 tient, avec des chiffres qui ont bougé — **5
des 10** annonces de cabinet vivantes sont au cabinet fondateur, toutes à Pointe-Noire (le total
était de 11 le 18/08). Les mesures ci-dessus restent datées du 18/08 et ne sont pas réécrites :
ce qui a changé se lit ici.

**L'ordre des chantiers s'inverse donc.** B3 (écran de déclaration) n'est pas la suite de B2, il
en est le **prérequis** : tant qu'une institution ne peut pas écrire dans une colonne qui ne
contient QUE des déclarations, il n'y a pas de levier institutionnel — ni à arbitrer, ni à
mentionner, ni à démontrer.

**Mais `Mission.location` n'est pas toujours une commune.** Sur les annonces vivantes on trouve
`« Cabinet des ravines »` (un nom de cabinet), `« Sud Basse-Terre »`, `« Sud Grande-Terre »`,
`« Toute la Guadeloupe »` (des zones, saisies par des candidats). `inseeOfCommune` rend `null`
et le bonus vaut 0 : **pas de boost plutôt qu'un mauvais boost**, ce qui est le bon échec. Il
reste qu'une annonce de cabinet sur douze ne pourra jamais en bénéficier tant que sa `location`
n'est pas une commune. À traiter comme une question de saisie, pas de scoring.

#### B3 — LE CANAL DE DÉCLARATION (19/08, `b669afa`) — livré

##### Le défaut n'était pas la valeur, c'était le support

Un entier nu ne dit ni qui a déclaré, ni quand, ni sur quelle base : rien dans `boostKine = 2`
ne distingue un jugement de santé publique d'un résultat de calcul. **Toute phrase attribuant
ce 2 à une institution était donc invérifiable par construction** — ce qui a produit deux
affirmations fausses d'affilée (`979ccd8`, puis la mention « par sa CPTS » retirée le 18/08).

`PrioriteTerritoriale` est le support qui peut porter la vérité : **aucune ligne n'existe sans
nommer son institution, sa date de déclaration et l'administrateur qui l'a co-saisie.**

| Choix | Motif |
|---|---|
| Table, pas colonne de plus | une déclaration a un auteur ; `boost*` ne pouvait pas en porter un |
| **Table vide au départ** | amorcer depuis les 56 communes à `boost != 0` aurait fabriqué 56 déclarations que personne n'a faites |
| Échelle **1..10**, plus −10..+10 | une institution déclare un manque, pas qu'une commune mérite d'être enfoncée |
| `@@unique([codeInsee, profession])` | deux déclarations concurrentes poseraient « laquelle gagne ? », sans réponse honnête |
| `expireLe` | sans lui, un jugement de 2026 classerait encore le feed en 2031 |
| Commune et profession non modifiables | les changer ne corrige pas une déclaration, ça en fabrique une autre sous l'auteur de la première |

**Le feed ne lit plus `boost*`.** Ces colonnes restent éditables dans `/admin/apl` et ne sont
plus lues par aucune logique produit — ce qu'on en fait est une question ouverte, pas un oubli.

##### Le gating par relation client (19/08, `35e25aa`)

Une déclaration ne suffit pas. Le levier territorial est un **service institutionnel vendu** —
PoC gratuit aujourd'hui, client payant demain. S'il s'appliquait dès qu'une valeur existe en
base, le produit distribuerait gratuitement ce qu'il est censé vendre.

`PrioriteTerritoriale.institution` était du **texte libre** : « CPTS Nord Basse-Terre » et
« test » se valaient. Remplacé par `clientId` → `ClientInstitutionnel`, qui porte la nature de
la relation (`POC_GRATUIT` / `CLIENT_PAYANT` / `GRATUITE_NEGOCIEE`), son début et son échéance.

C'est la **troisième fois** que la même faute se présente sous un autre visage, et c'est ce qui
justifie de ne pas la traiter par un drapeau :

1. `boost*` agissait sans que personne ne l'ait déclaré → B3 a créé un support pour l'auteur ;
2. `institution` en texte libre ne prouvait aucune relation → cette version la remplace ;
3. un statut nu (« client actif : oui ») aurait affirmé une relation sans pouvoir la prouver
   → `ClientInstitutionnel` porte nature, début et échéance de revue.

À chaque étape, le correctif donne au support la capacité de porter ce qu'on lui fait dire —
jamais un champ de plus qui l'affirme.

##### `revueLe` est une date de revue, PAS une preuve de fonction active

La gratuité CPTS est conditionnée à une fonction (« tant que Jean-Charles en est secrétaire »).
**Un rôle institutionnel ne s'interroge par aucune API** : le produit ne peut pas constater
qu'il est toujours exercé. Un champ nommé `fonctionActive` aurait affirmé le contraire — la
faute exacte déjà commise avec `boost*`.

Ce que la colonne garantit est plus modeste et vrai : **la relation n'est jamais silencieusement
permanente.** `NOT NULL`, donc aucune relation ne naît sans échéance. 6 à 12 mois.

**L'échéance ÉTEINT le levier, elle ne se contente pas de signaler.** Si le boost continuait de
courir après la date, la revue ne serait qu'un post-it que personne n'est obligé de lire.
L'extinction est le défaut, la reconduction un geste explicite.

##### Vérifié contre la base — matrice de six cas

`chargerPrioritesTerritoriales` filtre **deux conditions indépendantes, toutes deux en SQL** :
la déclaration est vivante, ET la relation est active.

| Cas | Attendu | Obtenu |
|---|---|---|
| Relation active | 1 | 1 |
| Revue dépassée | 0 (levier éteint) | 0 |
| Reconduite | 1 | 1 |
| Relation close | 0 | 0 |
| Déclaration échue | 0 | 0 |
| `clientId` inexistant | refus | refusé par la base (P2003) |

L'expiration est filtrée en SQL et non après coup, `expireLe: null` devant passer — un `lt` seul
les écarterait toutes, piège classique du NULL en SQL.

##### L'écran, vu en conditions réelles le 20/08

`/admin/priorites` porte les deux blocs — relations au-dessus, déclarations en dessous. Les
séparer inviterait à saisir la seconde sans regarder la première. Une colonne « Agit ? » dit non
*et pourquoi*.

**La réserve « jamais vu à l'écran » est levée** : Jean-Charles a ouvert la relation et saisi la
déclaration de bout en bout, « Agit ? oui » confirmé. Deux défauts relevés à cette première
utilisation, corrigés depuis (`d8bb6ca`) :

| Défaut | Cause | Correctif |
|---|---|---|
| Une déclaration saisie le 20/08 s'affichait **19/08** | ces champs sont des **dates**, stockées à minuit UTC ; rendues dans le fuseau du navigateur elles reculent partout à l'ouest de Greenwich — en Guadeloupe (UTC−4), minuit UTC le 20 est le 19 à 20 h | `timeZone: "UTC"` à l'affichage |
| Le compteur « Déclarations » restait à **0** | il vient de `_count`, calculé au chargement serveur ; rien ne le mettait à jour après une création | mise à jour à la création **et** à la suppression |

Le premier correctif porte sur le **rendu**, jamais sur la donnée : décaler la valeur stockée
aurait cassé la comparaison d'échéance que le feed fait en SQL.

##### État réel au 25/08 — deux déclarations, aucune créditée, mention muette

| | |
|---|---|
| Relation | **CPTS NORD BASSE TERRE** — CPTS, `POC_GRATUIT`, ouverte le 20/08, revue le 20/02/2027, non close |
| Déclarations | **Deshaies** (20/08) et **Sainte-Rose** (21/08) — `KINESITHERAPEUTE`, niveau 2 → 6 points, sans échéance |
| Annonces créditées | **0 sur 14** |
| Mention affichée | **aucune** |

Aucune des deux communes ne porte d'annonce. Le levier est donc **actif et sans effet**, et la
mention se tait — le comportement correct, pas un échec.

##### Pointe-Noire : déclarée le 25/08, retirée le jour même

Elle est la seule commune du territoire qui porte des annonces (5), et elle a été déclarée pour
tester ce que ça produirait. **Trois faits mesurés avant retrait**, qui valent d'être gardés :

1. **La mention s'est affichée pour la première fois**, et elle nommait son auteur : « …une
   commune **déclarée prioritaire par CPTS NORD BASSE TERRE** ». La branche « une seule
   institution → on la nomme » est donc exercée pour de vrai, pas seulement simulée.
2. **L'ordre n'a pas bougé d'un rang.** Les 5 annonces créditées passent de 100 à 106 — ce sont
   celles du cabinet fondateur, déjà en tête. `937c884` reproduit à l'identique quatre jours plus
   tard, sur une déclaration réelle cette fois au lieu d'une valeur dérivée de l'APL. **Le levier
   s'applique ; il ne déplace rien.**
3. **La démonstration aurait été trompeuse** : « déclarée prioritaire par CPTS NORD BASSE TERRE »
   se serait affiché au-dessus de cinq annonces appartenant à Jean-Charles. Un observateur peut
   en conclure que la déclaration met en avant le cabinet de celui qui vend l'outil. C'est faux —
   elles seraient premières sans elle — mais l'écran ne le dit pas.

Retirée pour cette raison. Ce n'est pas un défaut du levier : c'est le levier qui rend visible un
conflit d'intérêt préexistant, et le bon geste est de ne pas s'en servir là.

##### « Agit ? oui » ne veut pas dire « a un effet »

L'écran `/admin/priorites` affiche **« Agit ? oui »** pour Deshaies et Sainte-Rose alors que 0
annonce est créditée. Ce n'est pas faux : la colonne dit que la déclaration est **en vigueur**
(relation active, déclaration non échue), pas qu'elle change quelque chose au feed aujourd'hui.

La distinction n'est pas anodine dans un produit qui a passé une semaine à corriger des écrans
affirmant plus qu'ils ne savent. Un administrateur peut lire « Agit ? oui » comme « ça marche ».
**À reformuler si le doute se confirme à l'usage** — pas corrigé aujourd'hui faute d'avoir vu
quelqu'un s'y tromper.

##### Ce qui reste bloqué, et ce n'est pas technique

La chaîne est complète et vérifiée de bout en bout, mention comprise. Ce qui manque pour une démo
qui **montre** un déplacement n'est pas du code : il faut **un cabinet non fondateur publiant sur
une commune déclarée**. Sur les quatre communes du territoire, trois portent 0 annonce et la
quatrième n'en porte que du cabinet fondateur. C'est du recrutement d'annonceur.

**Le niveau 2 des deux déclarations est une valeur posée par défaut, pas un arbitrage de la
CPTS** — noté dans chaque ligne, modifiable dans `/admin/priorites`. À niveau égal, le levier ne
peut pas trancher entre deux communes déclarées ; il ne le pourra que si la CPTS hiérarchise
réellement son territoire.

#### B2 — LA MENTION NOMME L'INSTITUTION (20/08, `d238531`) — livrée

##### Trois versions de la même phrase, deux fausses

| Version | Ce qu'elle affirmait | Pourquoi c'était faux |
|---|---|---|
| `979ccd8` → 17/08 | « et zones prioritaires » | **aucun mécanisme n'existait** — `getDesirabilityPercent` ne contenait aucun terme géographique |
| 18/08 (matin) | retirée | — |
| 18/08 (ap.-midi) | « déclarée prioritaire par sa CPTS » | le mécanisme existait, mais **l'auteur était inventé** : `boost*` dérivait de l'APL, personne n'avait rien déclaré |
| **20/08 (B2)** | « déclarée prioritaire par CPTS NORD BASSE TERRE » | **vérifiable** — adossée à une ligne `PrioriteTerritoriale` réelle, portée par une relation client active |

La phrase n'a pas changé de nature en changeant de mots : elle a changé de nature quand le
produit a acquis **la capacité de désigner un auteur**. C'est tout l'objet de B3 et du gating.

##### Le transport, et pourquoi il est fait comme ça

`chargerPrioritesTerritoriales` rend désormais `{ points, institution }` au lieu d'un nombre nu.
**Le nom voyage avec les points** : il ne peut pas se retrouver associé à la mauvaise commune,
puisqu'il ne s'en sépare jamais.

L'en-tête `x-feed-priorite-institutions` porte les institutions distinctes à créditer **pour ce
lecteur**, en `JSON` + `encodeURIComponent`. Un en-tête HTTP est du latin-1 : un nom accentué
(« Communauté… ») le casserait ou le mutilerait en silence. **Aucune institution accentuée
n'existe aujourd'hui — c'est précisément pourquoi le faire maintenant**, pendant que l'absence
de bug est vérifiable plutôt qu'espérée. Même raisonnement que le filtre de profession du 17/08.

##### La règle d'écriture, qui est la vraie livraison

| Cas | Phrase |
|---|---|
| **1** institution | « une commune **déclarée prioritaire par {nom}** » |
| **plusieurs** | « une commune où votre profession est signalée comme manquante » |
| **aucune**, en-tête absent, JSON illisible | idem — formule sans auteur |

Énumérer trois CPTS dans une mention de 10 px la rendrait illisible ; en choisir une serait
arbitraire. **Le repli n'est jamais une attribution approximative** : c'est exactement ce qui a
rendu cette phrase fausse deux fois. Une phrase sans auteur est vraie ; une phrase au mauvais
auteur ne l'est pas.

Le `try/catch` autour du décodage retombe sur la liste vide, donc sur la formule sans auteur —
un en-tête corrompu ne peut pas produire un nom inventé.

##### Vérifiée par simulation, puis une fois en conditions réelles (25/08)

La réserve du 20/08 — « la phrase nommée n'a jamais été vue à l'écran » — **a été levée le 25/08**
par la déclaration temporaire de Pointe-Noire (voir plus haut) :

```
annonces créditées : 5 sur 14
x-feed-priorite-territoriale : 5
x-feed-priorite-institutions : %5B%22CPTS%20NORD%20BASSE%20TERRE%22%5D
PHRASE : « …une commune déclarée prioritaire par CPTS NORD BASSE TERRE »
```

La branche « une seule institution → on la nomme » a donc bien été exercée. Pointe-Noire retirée
depuis, la mention est de nouveau muette — mais on sait désormais qu'elle fonctionne, ce qui
n'était pas le cas jusque-là.

Les branches à plusieurs institutions et à en-tête illisible restent vérifiées **par simulation
uniquement** : elles demandent une seconde CPTS, qui n'existe pas.

#### PAGES PERSONA FILTRÉES PAR AUDIENCE (25/08) — livré

##### Le défaut : chaque page montrait le camp du visiteur

`filtreAnnoncesVivantes` filtrait la profession, le territoire et l'expiration — **jamais qui
avait publié**. La page « Je recherche un kinésithérapeute pour renforcer mon cabinet » affichait
donc 18 annonces dont l'essentiel étaient **les offres d'autres cabinets** : sans le moindre
intérêt pour un visiteur qui recrute, et noyant l'unique disponibilité candidate — la seule qu'il
était venu chercher.

**Règle retenue : chaque page montre à son visiteur l'inverse de lui-même, jamais son propre
camp.** C'est la logique d'`oppositeTypes` de `/api/feed`, appliquée aux pages publiques où elle
manquait.

##### Le discriminant est `Profile.type`, pas `missionType`

| Camp | Types de profil |
|---|---|
| `EMPLOYEUR` | `TITULAIRE` — couvre cabinets libéraux **et** structures (EHPAD, clinique, SSR) : une STRUCTURE est un TITULAIRE dont `titulaireKind` vaut STRUCTURE, jamais un type à part |
| `CANDIDAT` | `REMPLACANT` **+** `ASSISTANT` confondus |

`missionType` (REMPLACEMENT / ASSISTANAT / COLLABORATION) décrit la **nature du poste**, pas qui
le publie : un cabinet cherchant un remplaçant et un remplaçant cherchant un cabinet portent tous
deux `REMPLACEMENT`. Filtrer par là aurait marché sur les libellés et menti sur le sens.

Chaque camp voit l'**intégralité** du pool d'en face, ce qui préserve le multi-préférences : un
candidat publiant plusieurs types de recherche reste visible depuis les pages employeur, quel que
soit leur nombre.

##### Le camp est déclaré par la porte, et le paramètre est obligatoire

`Porte.montre` porte le camp affiché. Déclaré plutôt que dérivé : **ajouter une porte oblige à
trancher à qui elle parle**, au lieu de laisser un défaut décider en silence.

Le paramètre `camp` de `filtreAnnoncesVivantes` est **obligatoire et sans valeur par défaut** —
même raison que la profession le 17/08 : un défaut aurait refermé la fuite aujourd'hui et l'aurait
rouverte à la première page oubliée.

| Page | Visiteur | Affiche |
|---|---|---|
| `/recrutement-kine-guadeloupe` | cabinet | **CANDIDAT** |
| `/emploi-kine-guadeloupe` | établissement | **CANDIDAT** |
| `/remplacement-kine-guadeloupe` | chercheur de poste | **EMPLOYEUR** |
| `/territoire-kine-guadeloupe` | CPTS | **EMPLOYEUR** |
| `/embed/territoire/[zone]` | candidats | **EMPLOYEUR** |

**La porte TERRITOIRE était concernée, contrairement à l'attente.** Elle n'affiche pas de liste —
seulement une répartition par zone — mais elle **comptait les deux camps** tout en écrivant
« combien de postes cherchent preneur » et « les postes publiés par les cabinets et les
établissements ». Son chiffre contredisait sa propre légende.

##### Vérifié en base

```
sans filtre de camp : 20 annonces
camp EMPLOYEUR : 13  → types distincts : [TITULAIRE]
camp CANDIDAT  :  7  → types distincts : [REMPLACANT]
```

13 + 7 = 20 : les deux camps sont **disjoints et exhaustifs**, aucune annonce n'est perdue ni
comptée deux fois.

##### Deux effets de bord, assumés

**Longueur limitée à 8** (`take: 20` auparavant). Une page d'entrée montre un échantillon, pas un
inventaire : au-delà, elle devient une liste à faire défiler et le CTA passe sous le pli.

**`isSelfPresence: false` ajouté au filtre.** Une absence du titulaire (congés, formation) n'est
pas une offre. Le feed l'écarte depuis longtemps ; les pages publiques la laissaient passer. Même
correction, un cran plus loin — non demandé, mais du même geste et de la même famille.

#### TROIS MENTIONS « KINÉ » EN DUR DANS DES ÉCRANS INTERNES (25/08) — livré

Prolongement de l'audit du 19/08, qui n'avait regardé que B0-B3. Un balayage plus large a trouvé
trois endroits nommant le kiné en dur **dans des écrans que toute profession utilise** — invisible
aujourd'hui, les 22 comptes étant tous kiné, donc du défaut latent au sens strict.

| Fichier | Avant | Après |
|---|---|---|
| `missions/create` (×3) | « Vacation **kiné** sport », « recrute un **kiné** en CDI », « équipe de 4 **kinés** », « Recherche CDI **kiné** sport » | « Vacation temps partiel », « recrute un **praticien** », « équipe de 4 **praticiens** », « Recherche CDI temps plein » |
| `premium:169` | « votre visibilité auprès des **kinésithérapeutes** » | « auprès des **remplaçants et assistants disponibles** » |
| `layout:19` | chaîne en dur | interpolée depuis le **registre** (`KINESITHERAPEUTE.pluriel`) |

##### Neutralisés dans le texte, pas paramétrés — et c'est un arbitrage

`missions/create` et `premium` sont des composants client dont la session **ne porte pas la
profession** : `useSession` expose `profileType`, `isEmployeur`, `profileId` — pas
`Profile.profession`. Y câbler la profession aurait demandé soit de l'ajouter au JWT, **figé au
sign-in** et déjà responsable d'un défaut cette semaine, soit une requête de plus pour un
placeholder.

« Praticien » dit la même chose et reste vrai pour les cinq professions de l'enum. Du texte, pas
de la logique — le coût de la généricité était ici plus élevé que son bénéfice.

Détail relevé au passage : la page premium disait déjà « des **soignants** » dans sa branche
établissement et « des **kinésithérapeutes** » dans sa branche cabinet. La correction aligne les
deux, et la nouvelle formule nomme le **camp** visé plutôt qu'un métier — plus précise que
l'ancienne, pas seulement plus générique.

##### La méta-description reste kiné, et c'est voulu

`layout.tsx` est une métadonnée publique sans contexte utilisateur. La rendre neutre
(« professionnels de santé ») aurait été **moins exact**, pas plus : le produit ne sert qu'une
profession, et le dire est vrai. Ce qui change est la source — le jour où une seconde s'ouvre,
cette ligne suit le registre au lieu d'être un oubli de plus à retrouver.

##### Non touché, délibérément

Les URLs de campagne (`/recrutement-kine-guadeloupe` et voisines) assument le kiné dans leur
adresse même, et les **gabarits de contrat CNOMK** — ~850 lignes de droit — sont légitimement
propres à la kinésithérapie. Les y neutraliser serait faux.

#### GABARITS DE CONTRAT INFIRMIER — PHASE A (27-28/08)

Premier gabarit d'une profession autre que le kiné :
`template-infirmier-remplacement-autorisation.tsx`, transcrit du modèle du **Conseil national de
l'Ordre des infirmiers (15/11/2023)**, variante « remplaçant titulaire d'une autorisation ».

##### Ce qui a été vérifié sur les sources avant d'écrire une ligne

**Le commentaire du CNOI est séparable du texte contractuel.** Les PDF fournis sont les versions
commentées, qui portent « vous ne devez pas l'utiliser comme contrat à signer ». Les blocs sont
délimités par un marqueur littéral `Commentaire :` — 9 dans ce document — et n'ont pas été repris.

**Le comptage des alternatives a dû être corrigé deux fois**, et c'est la leçon de méthode :

| Détection | Ce qu'elle manquait |
|---|---|
| `OU` seul sur une ligne | un `OU` coupé par le rendu PDF en `O` + `U` |
| idem, corrigé | les `OU` en **milieu de phrase** et les `Option :` |

Décompte annoncé puis réel : **0 → 3** pour cette variante, **3 → 5** pour « confrère installé »,
**5 → 9** pour la collaboration. Une méthode de comptage n'est fiable que confrontée au texte.

##### Les trois alternatives, tranchées par Jean-Charles

| Article | Retenu | Motif |
|---|---|---|
| 2 — Durée | « du … au … » + planning annexé | `startDate`/`endDate` existent ; rien ne décrit une liste de jours |
| 5 — Honoraires | CPS **du remplaçant** | modalité pratique, sans incidence sur le modèle de données |
| 11 — Non-concurrence | **rayon en km** | `rayonKm` existe et sert la clause équivalente côté kiné |

Ces choix sont **inscrits dans le gabarit**, pas rendus configurables : un choix par contrat
aurait multiplié les combinaisons sans besoin réel. Ils sont documentés en tête de fichier.

##### Le piège du document : la rétrocession va dans l'autre sens

Chez le CNOMK, le remplaçant encaisse et reverse un pourcentage au remplacé. **Ici c'est
l'inverse** : le remplaçant n'étant pas installé, le remplacé perçoit et lui reverse. Réutiliser
`retrocessionPct` aurait **inversé un pourcentage sur un document signé** — d'où un type dédié,
`ContractDataRemplacementInfirmierAutorise`, avec `reversementDirectPct` et
`reversementTiersPayantPct` nommés dans le sens réel, et leurs deux délais que le modèle sépare.

##### Trois champs que `Profile` n'a pas, saisis à la génération

Le modèle exige le **numéro d'autorisation** de remplacement, sa **date**, et la **CPAM** de
rattachement. Portés par `ContractParty` et saisis au moment de générer le contrat — décision (b)
du 27/08 — plutôt que déclarés à l'inscription : un champ rempli une fois l'an devient un levier
dormant, et le produit en compte déjà quatre.

##### Le vocabulaire de l'Ordre passe par le registre

Le CNOMK écrit « N° Ordre », le CNOI « **n° ordinal** » — même donnée, deux vocabulaires.
`LIBELLE_NUMERO_ORDRE: Record<Profession, string>` dans `professions.ts`, à côté de
`PROFESSION_LABELS_CONTRAT` et pour la même raison. Le `Record` impose l'exhaustivité.

`party-identity.tsx` lit ce registre via `ContractParty.professionEnum`. **La valeur kiné reste
« N° Ordre »** : les PDF déjà générés ne changent pas d'un caractère.

##### Les trois gabarits sont écrits (28/08)

| Fichier | Articles | Modèle |
|---|---|---|
| `template-infirmier-remplacement-autorisation.tsx` | 13 | CNOI 15/11/2023 |
| `template-infirmier-remplacement-confrere.tsx` | 13 | CNOI 15/11/2023 |
| `template-infirmier-collaboration.tsx` | 21 + préambule | CNOI 15/11/2023 |

**Les 11 alternatives ont toutes été tranchées par Jean-Charles**, clause par clause, avant
transcription. Aucune n'a été devinée. Elles sont documentées en tête de chaque fichier.

##### Une conséquence de l'arbitrage R-3, signalée parce qu'elle n'est pas évidente

Le choix « le remplaçant facture avec ses propres identifiants » ne retire pas une phrase : il
retire **une économie entière**. Dans le modèle, le `OU` de l'article 5 sépare deux régimes :

- **A)** le remplaçant facture avec ses identifiants → il encaisse → option de redevance ;
- **B)** il utilise ceux du remplacé → « il perçoit **pour le compte** du remplacé » → suivent le
  bordereau récapitulatif et les deux pourcentages que le remplacé lui reverse.

A ayant été retenu, tout le bloc B est écarté, **reversements compris**. Les conserver aurait
produit un contrat où le remplaçant garde les honoraires *et* reçoit une rétrocession —
économiquement absurde. C'est une lecture de la structure du document, pas une évidence
typographique ; elle est signalée comme telle dans le fichier.

##### R-3 revérifié le 28/08 — la lecture tenait, le commentaire du CNOI l'a confirmée

Jean-Charles a demandé si le remplaçant ne devait pas **obligatoirement** encaisser au nom du
remplacé, par nature de la pratique. Le commentaire du CNOI sur l'article 5 — écarté de la
transcription, mais consulté pour cette vérification — tranche :

> « lors du remplacement par un infirmier **lui-même installé**, ce dernier **a la possibilité**
> d'utiliser ses propres feuilles de soins ou sa CPS. Dans ce cas, le Remplaçant percevra lui-même
> les honoraires qu'il aura facturés, **il n'y aura pas de rétrocession**. […] Il revient alors aux
> cocontractants de **choisir** l'une ou l'autre des clauses. »

Ce n'est donc pas une norme déguisée : c'est un choix contractuel, ouvert **parce que** le
remplaçant est installé, donc conventionné. C'est exactement ce qui sépare les deux variantes.
Aucun texte cité ne rend l'encaissement au nom du remplacé obligatoire — `L.4311-15`, cité dans
l'autre variante, porte sur l'inscription au tableau, pas sur la facturation.

Le « il n'y aura pas de rétrocession » valide aussi l'écart des deux pourcentages de reversement :
les conserver aurait produit un contrat où le remplaçant garde les honoraires *et* reçoit une
rétrocession.

##### Trois ajouts issus de ce commentaire, validés le 28/08

Ils ne figurent pas dans le texte contractuel du modèle, mais l'Ordre les pose ou les recommande :

| Ajout | Nature |
|---|---|
| Art. 4.2 — la CPAM est informée de **l'option de facturation retenue** | **Obligation** : « La CPAM doit être informée de l'option choisie » |
| Art. 5 — assiette de la redevance explicitée, **frais kilométriques exclus** | Recommandation : ces frais sont avancés par le remplaçant, le remplacé n'a rien déboursé |
| Clause de **répétition d'indus** | Rédaction proposée textuellement par le CNOI, reprise mot pour mot |

L'Ordre signale par ailleurs qu'un pourcentage de redevance trop élevé « pourrait s'apparenter à un
partage d'honoraires, prohibé par l'article **R.4312-30** », et constate un usage de **5 à 10 %**.
Ces repères ne sont pas imposés par le gabarit — le montant reste saisi — mais ils sont consignés
dans son en-tête pour que le prochain lecteur sache où se situe la limite.

**Les trois gabarits infirmier sont désormais définitifs côté contenu.**

##### Le registre `GABARITS`, et pourquoi une liste

`src/lib/contrats/gabarits.ts`. La sélection se faisait sur `missionType` seul, ce qui supposait
un gabarit unique par type. Deux faits l'ont démenti : le remplacement infirmier a **deux**
modèles selon le statut du remplaçant, et l'`ASSISTANAT` n'existe pas chez les infirmiers.

Une liste est **naturellement partielle** — l'absence se lit comme un fait, là où un trou dans une
table imbriquée se lit comme un oubli. Vérifié :

```
KINESITHERAPEUTE  ["REMPLACEMENT","ASSISTANAT","COLLABORATION"]
INFIRMIER         ["REMPLACEMENT","COLLABORATION"]
INFIRMIER/REMPLACEMENT -> 2 variantes
INFIRMIER/ASSISTANAT   -> 0
```

Le module **ne référence aucune fonction de rendu** : il reste importable côté client, sans tirer
`@react-pdf/renderer` dans le bundle du navigateur.

##### `ASSISTANAT` retiré du formulaire, et la profession vient du serveur

`missions/create/page.tsx` devient une **enveloppe serveur** qui charge `Profile.profession` et la
passe en prop à `CreateMissionClient.tsx`. Deux voies écartées, et pourquoi :

- **le JWT** — figé au sign-in, jamais relu ; il a déjà produit un défaut cette semaine, et une
  profession modifiée dans `/compte` n'aurait pris effet qu'à la reconnexion suivante ;
- **une route dédiée** — la profession est nécessaire **au premier rendu** ; une route aurait
  affiché « Assistanat » puis l'aurait retiré sous les yeux de l'utilisateur.

La correspondance besoin → `MissionType`, jusqu'ici reconstruite à la soumission, est remontée en
constante partagée : **le filtre d'affichage et l'envoi parlent désormais de la même table**, sans
quoi on pourrait masquer une option tout en continuant de l'accepter.

##### Un effet de bord traité : les professions sans gabarit

`MEDECIN`, `SAGE_FEMME` et `ORTHOPHONISTE` n'ont aucun modèle — le filtre leur laissait donc une
grille **vide, sans explication**. Un blocage muet aurait été pire que le défaut qu'on ferme. Le
formulaire affiche désormais que la publication est suspendue faute de modèle de contrat.

Aucun compte n'est concerné aujourd'hui (les 22 profils sont kiné), mais le cas devient atteignable
dès qu'on change sa profession dans `/compte`.

##### Ce qui n'est PAS fait

**Le retrait d'`ASSISTANAT` est effectif** — un infirmier ne peut plus publier un poste dont aucun
contrat ne pourrait sortir.

##### Le branchement (28/08) — la route sélectionne par le registre

`/api/match/[matchId]/contrat` ne choisit plus sur `missionType` seul. Trois gardes s'ajoutent,
toutes en **refus explicite** plutôt qu'en repli silencieux — la règle posée le 13/08 quand le
`?? REMPLACEMENT` a été fermé :

| Situation | Réponse |
|---|---|
| Les deux parties ne déclarent pas la même profession | **422** — le modèle applicable dépend de l'ordre concerné |
| Aucun gabarit pour (profession × type) | **422** — « ce statut n'a pas nécessairement d'équivalent d'un ordre à l'autre » |
| Plusieurs variantes, aucune choisie | **422**, avec la liste des choix (`id`, `libelle`, `quandLUtiliser`) |

**La première garde n'est pas théorique** : le feed borne chaque lecteur à sa profession depuis le
17/08, mais `Profile.profession` reste modifiable dans `/compte` **après** la mise en relation.
Générer un contrat de kiné entre un kiné et un infirmier produirait un document faux, et signé.

**La troisième non plus.** Les deux variantes du remplacement infirmier sont économiquement
opposées — dans l'une le remplaçant encaisse et verse une redevance, dans l'autre le remplacé
perçoit et reverse. Prendre la première par défaut aurait **inversé le sens de l'argent**.

##### Le choix remonte jusqu'à l'écran

`contrat-info` renvoie désormais les modèles applicables. Le formulaire affiche :

- **un seul modèle** → rien à demander, retenu d'office ;
- **plusieurs** → un sélecteur, avec le `quandLUtiliser` de chacun et sa source réglementaire ;
- **aucun** → un message, plutôt qu'un bouton qui échouerait en 422 après le clic.

S'y ajoute le **partage des forfaits** (art. 6.2), affiché pour la seule collaboration infirmier :
trois modes qui décrivent des organisations de cabinet différentes, et qu'il aurait été faux de
figer au gabarit.

##### Non-régression kiné

Le diff de la route ne **supprime qu'une ligne** — l'ancien `if (missionType === REMPLACEMENT) {`,
devenu un `else if`. Les trois appels kiné sont intacts, et les trois fichiers de gabarit kiné
n'ont jamais été touchés (diff vide, vérifié à chaque étape).

**Réserve** : je n'ai pas pu rendre les PDF hors de l'application — le harnais de test ne compile
pas le TSX. Ce qui est vérifié est la compilation des quatre gabarits, le typage de la route et la
résolution du registre ; **pas le rendu final**, qui reste à constater à l'écran.

##### Les champs propres aux variantes ne sont pas tous saisissables

Le n° d'autorisation, sa date, la CPAM, les préavis et les durées d'information sont acceptés par
la route en paramètres, avec des défauts bornés — mais **aucun champ de saisie ne les expose**
encore. Ils s'impriment donc en placeholder `[à compléter]`, comportement normal du système de
placeholders, jamais un blanc silencieux. À compléter quand un contrat infirmier réel sera préparé.

##### Les sources restent hors du dépôt

Les 9 PDF (102 Mo) sont ignorés, nommés par motif et non par `*.pdf` — même règle que
`Zonage MK_2024.pdf` le 17/08, pour qu'une future source à versionner ne soit pas écartée en
silence. Les gabarits citent leur modèle par titre et date de mise à jour : c'est la référence
qui compte, pas le binaire.

#### PHASE B — CONTRAT DE TRAVAIL SALARIÉ (28-29/08)

##### Le CNOMK ne publie aucun CDI pour un kinésithérapeute salarié

Vérifié trois fois, sur trois surfaces différentes : les **23 documents** de
`contrats.ordremk.fr/contrats/`, ses pages de catégorie, et les recherches internes des deux
domaines (`contrats.ordremk.fr` et `www.ordremk.fr`). Aucun.

Les seuls fichiers portant « CDI » concernent l'**activité physique adaptée** — le salarié y est
un intervenant APA, **pas un kinésithérapeute**. Une synthèse de moteur de recherche affirmait le
contraire ; c'était faux, et la lecture de l'objet réel de chaque document l'a démenti.

Le seul contrat salarié kiné publié est un **CDD de remplacement** (28/03/2023).

##### Les cinq clauses essentielles du CDD kiné se scindent en deux groupes

Lues une à une dans leur texte, plutôt que déduites de leur numéro :

| Clause | Portée | Transposable en CDI |
|---|---|---|
| Inscription au tableau de l'Ordre | générale | ✅ |
| Absence de contre-lettre | générale | ✅ |
| **L.4113-9** — communication à l'Ordre | générale (« le présent contrat ainsi que tout avenant ») | ✅ |
| **R.4321-107 al. 3** — « cesser toute activité **pendant la durée du remplacement** » | remplacement | ❌ |
| **R.4321-130** — « le MK **qui a remplacé** un confrère… ne doit pas s'installer » | remplacement | ❌ |

**Conséquence structurante** : la clause de non-concurrence du CDD kiné repose entièrement sur
R.4321-130. En CDI ce support disparaît, et la clause relève du seul droit du travail — qui exige
une **contrepartie financière à peine de nullité**. Ce qui est une option dans le CDD devient une
condition de validité dans le CDI.

##### `ContractDataSalarie` — un type partagé, deux axes rendus structurels

Comparaison champ par champ entre le CDD kiné et les CDI/CDD infirmier. Le socle est commun parce
que c'est du **droit du travail**, identique quel que soit l'ordre : durée, essai, rémunération,
temps de travail, congés, protection sociale, non-concurrence, précarité, rupture.

Quatre divergences seulement portent des données — répartition horaire et indemnité de
non-concurrence côté kiné, véhicule côté infirmier, heures complémentaires au temps partiel. Les
autres écarts d'articles sont du **texte fixe sans variable**, donc sans effet sur le type.

Les deux axes sont des **unions discriminées**, pas des champs optionnels :

```ts
NatureSalariat  = CDI | CDD_TERME | CDD_SANS_TERME
TempsDeTravail  = COMPLET | PARTIEL   // PARTIEL exige répartition + heures complémentaires
```

**Le temps partiel ne peut pas être construit sans sa répartition horaire.** Un booléen avec un
champ facultatif l'aurait permis — or le Code du travail l'exige, et son absence rend le contrat
requalifiable en temps complet. Le type interdit le cas plutôt que de compter sur la vigilance.

De même, `CDD_SANS_TERME` n'a **pas** de champ `fin` : un `fin?: string` optionnel aurait laissé un
contrat sans date de fin ressembler à un oubli de saisie.

##### Le CDI kiné est COMPOSÉ, et le PDF le dit

Décision de Jean-Charles, en connaissance de l'absence de modèle officiel. Le gabarit porte
l'avertissement **en premier bloc du document**, avant les parties — un signataire doit le savoir
avant de lire une clause :

> « Le Conseil national de l'ordre des masseurs-kinésithérapeutes ne publie pas de contrat-type de
> contrat à durée indéterminée […]. Le présent document a donc été composé à partir des clauses
> déontologiques confirmées du contrat-type de remplacement CNOMK du 28 mars 2023, lorsqu'elles
> sont générales, et des dispositions standard du droit du travail […]. Sa validation par un
> avocat est indispensable avant toute signature. »

Il nomme aussi les deux clauses écartées et pourquoi. Le pied de page diffère des autres
gabarits — « Document **COMPOSÉ, sans modèle-type de l'Ordre** » là où les autres renvoient à un
modèle d'Ordre.

L'ossature suit le CDI infirmier (secret professionnel, DPC, assurance, résolution des différends,
protection sociale détaillée) : texte fixe déontologique déjà vérifié sur source officielle, dont
la substance ne dépend pas de l'ordre. Le vocabulaire, lui, est celui du CNOMK.

##### Le salariat entre par `TitulaireKind`, pas par `MissionType` (29/08)

Deux formes étaient possibles. Le recensement a tranché.

**`MissionType` est lu par 43 fichiers, et aucun ne l'énumère exhaustivement** — pas un seul
`Record<MissionType, …>` dans le dépôt. Les décisions se prennent en ternaires et en chaînes
`if/else` terminées par un `else`. Ajouter `SALARIE` à l'enum aurait donc **compilé partout en
silence**, et une valeur inconnue serait retombée dans la branche par défaut :

| Endroit | Ce qu'un `SALARIE` serait devenu |
|---|---|
| Génération de contrat | un **contrat de collaboration libérale** — faux, et signé |
| `socleFor` (scoring) | barème remplacement, **et le label `"REMPLACEMENT"`** enregistré dans les `scoreDetails` |
| `annonceAI` | jamais extrait — les trois valeurs sont codées dans le **prompt** envoyé au modèle |

La bifurcation retenue existait déjà : `TitulaireKind.STRUCTURE` fait basculer le vocabulaire des
formulaires depuis longtemps. On l'a branchée, pas inventée. **Le mécanisme `Gabarit[]` libéral et
les sept gabarits ne sont pas touchés** — diff vide, et le chemin libéral de la route n'a perdu
que deux déclarations, déplacées plus haut.

##### La superposition `MissionType` × camp, rendue explicite

Le formulaire relabelle déjà les trois types pour un employeur, mais la **valeur stockée reste la
même**. Un `COLLABORATION` en base signifie donc deux choses opposées :

```
COLLABORATION + cabinet libéral → « Collaboration »  (engagement libéral, redevance)
COLLABORATION + structure       → « CDI »            (contrat de travail, subordination)
```

Cette correspondance vivait dans un **ternaire de libellés**, où rien ne disait qu'elle décidait
aussi de la nature juridique. Elle est désormais déclarée dans `NATURE_PAR_MISSION`, un
`Record<MissionType, "CDI" | "CDD">` — donc si l'enum gagne une valeur, la compilation casse ici.

Pas de colonne dédiée : elle serait nulle pour toutes les annonces libérales et devrait être tenue
en cohérence à chaque écriture — la définition même du levier dormant, dont le produit compte déjà
quatre exemplaires.

⚠️ **Ce que cette forme ne résout pas** : une requête `missionType = COLLABORATION` continue de
mélanger collaborations libérales et CDI salariés. La dérivation rend l'interprétation lisible,
elle ne désambiguïse pas la base. Compter les CDI demandera de joindre sur `titulaireKind`.

Le sous-cas du CDD — terme précis ou non — ne se déduit pas du `MissionType` : il se tranche à la
génération, comme la variante de remplacement infirmier.

##### Le blocage du salariat change de motif

`contrat/page.tsx` refusait la génération **parce que c'était un salariat**. Il la refuse désormais
**parce qu'aucun modèle applicable n'existe** — ce qui est la vraie raison, et reste vrai pour les
trois cas non écrits. Un CDI kiné passe ; un CDD kiné ou un contrat infirmier obtient un refus
explicite, jamais un PDF d'un autre gabarit.

L'écran affiche en plus un avertissement quand le gabarit retenu est **composé sans modèle-type**,
en écho à celui imprimé en première page du PDF.

##### Une fin de fonction partagée, et pourquoi

La première version de la branche salariée renvoyait son propre PDF. Elle divergeait déjà sur
trois points avant le premier commit : `inline` au lieu d'`attachment`, pas de
`Cache-Control: no-store` sur un document contractuel, et surtout **aucun email « contrat
disponible »** à l'autre partie. Les deux branches partagent donc la même queue — dupliquer une
fin de fonction, c'est accepter que les copies divergent.

##### Ce qui reste

Trois gabarits salariés sur quatre ne sont pas écrits : **CDD kiné, CDI et CDD infirmier**. Leur
absence est un fait déclaré dans le registre, pas un oubli — la route refuse explicitement.

##### VÉRIFICATION À L'ÉCRAN (31/08) — la chaîne ne s'exécutait pas

Toute la chaîne ci-dessus était vérifiée par le typage et le build, jamais exécutée. Un compte
STRUCTURE de test a été créé, une annonce COLLABORATION publiée, un match formé, et la route
appelée pour de vrai. **Elle répondait 422.**

**Le branchement était du code mort.** Un refus inconditionnel hérité de la section 161 — « le
contrat de travail est établi par l'établissement, hors plateforme » — subsistait une centaine de
lignes plus haut dans la même route. Il interceptait toute STRUCTURE avant que la bifurcation
salariée ne soit atteinte. Le typage ne pouvait pas le voir : les deux gardes sont individuellement
bien typés, c'est leur ORDRE qui annulait le second. Retiré, pas déplacé.

**Ce n'était pas un cas hypothétique.** Le recensement qui accompagnait la section 217 annonçait
« aucun compte STRUCTURE en base ». C'est faux : il en existe **deux, réels**, créés le 13/07 et le
10/08 (Hôpital Beauperthuy, Clinique l'Espérance). Sur 33 profils — et non 22. Les deux
établissements recevaient le message « hors plateforme » pour un CDI que le produit savait produire.

**Un second défaut, visible seulement en lisant le document.** L'article 4 (période d'essai) était
rendu conditionnellement, et les numéros d'article sont écrits en dur : sans période d'essai, le
contrat signé passait de l'« Article 3 » à l'« Article 5 ». Une renumérotation dynamique était
exclue — l'article 1er renvoie nommément à l'« article 8 ci-après ». L'article est donc toujours
rendu, et énonce l'absence de période d'essai quand il n'y en a pas : un contrat muet sur ce point
et un contrat qui l'écarte ne sont pas le même contrat. **Rédaction confirmée par JC le 22/09**
(section 257, arbitrage n°4).

**Constaté sur le PDF réel** (4 pages, 16 Ko), après correction : articles 1er → 20 contigus,
qualité de « masseur-kinésithérapeute » tirée de `professionLabel(_, "contrat")`, avertissement
« Document composé — aucun modèle-type de l'Ordre ne couvre ce cas » en tête de première page et
rappelé en pied de dernière page, identités des deux parties, `Content-Disposition: attachment`,
`Cache-Control: no-store`, et **l'email « contrat disponible » effectivement déclenché vers le
salarié** — la régression corrigée le 29/08 ne s'est pas reproduite. En `draft=true` : filigrane
« BROUILLON — DOCUMENT NON OFFICIEL », nom de fichier suffixé, et **aucun email**.

Les deux refus CDD (annonce basculée en ASSISTANAT puis en REMPLACEMENT, que `NATURE_PAR_MISSION`
mappe toutes deux sur CDD) renvoient bien 422 avec le motif exact, sans repli sur le gabarit CDI.

**Une réserve subsiste.** Le rendu a été obtenu en appelant le handler avec `auth()` simulé, faute
de pouvoir ouvrir une session : tout ce qui précède l'authentification n'est pas couvert.

##### Les deux imperfections cosmétiques : une vraie, une inventée par l'instrument (31/08)

**Le « 1 octobre » était réel, et corrigé.** `fmtDateUTC` existait en **sept copies rigoureusement
identiques** — empreintes comparées, toutes égales. Elle vit désormais dans `lib/contrats/date.ts`,
importée par les sept gabarits, et écrit « 1er octobre ». Le premier du mois est le seul quantième
ordinal en français et `Intl` ne le produit pas ; les autres restent cardinaux. La lecture en UTC,
elle, est délibérée et inchangée : en fuseau guadeloupéen (UTC−4), l'interpréter localement ferait
reculer une prise d'effet au mois précédent.

**L'espace parasite n'existait pas.** Le « CARPIMKO , » que j'avais rapporté est un artefact de
`pypdf`, qui insère une espace sur un écart de crénage après certaines capitales. Trois preuves
concordantes : le source écrit `CARPIMKO,` sans espace, `pdftotext` (poppler) extrait `CARPIMKO,`
sans espace, et le rendu image de la page le montre correctement composé. Le même faux positif
frappait `URSSAF,` et `NGAP,` dans des transcriptions CNOMK/CNOI que personne n'avait touchées —
ce qui aurait dû m'alerter avant que je le signale. **Aucune correction n'était nécessaire.**

**Non-régression.** Un banc de rendu hors ligne produit les 7 gabarits plus une variante CDI sans
période d'essai, avec des données fixes couvrant à la fois un 1er du mois et un jour banal. Diff
textuel avant/après : **les 7 occurrences attendues du « 1er », rien d'autre** — le « 14 novembre »
reste cardinal, et le retrait des commentaires devenus orphelins laisse les documents strictement
identiques.

Données de test supprimées après vérification (compte, annonce, match) ; suppression constatée par
recomptage. Aucun compte STRUCTURE de test conservé.

#### SCALABILITÉ À PLUSIEURS CPTS (20/08) — audit et deux correctifs

Nord Basse-Terre est le **secteur de test**, pas la cible. Vérification que rien ne suppose une
institution unique. **Trois points sur cinq étaient déjà génériques ; deux ont été corrigés.**

##### Ce qui l'était déjà, vérifié en base

| Point | Constat |
|---|---|
| Plusieurs relations actives | ✅ Aucun `findFirst`, aucune notion de « la » relation — tout est `findMany`. **Testé : 2 relations actives simultanément.** |
| Étanchéité entre institutions | ✅ Chaque déclaration porte `clientId`. **Testé** : Deshaies remonte 6 pts au nom de la CPTS Nord Basse-Terre, Petit-Bourg 15 pts au nom d'une seconde — chacune avec la sienne, aucune interférence. |
| « CPTS Nord Basse-Terre » en dur | ✅ **Nulle part en logique.** Occurrences : un `placeholder` de formulaire, des commentaires. C'est une donnée saisie, jamais une référence. |

##### Les territoires chevauchants ne sont PAS représentables — et c'est délibéré

`@@unique([codeInsee, profession])` ne contient **pas** `clientId`. Deux institutions ne peuvent
donc pas déclarer la même commune pour la même profession : la seconde est refusée par la base
(**P2002, vérifié**). La même commune reste ouverte à une **autre profession** (vérifié aussi :
Deshaies/`INFIRMIER` par une seconde CPTS passe).

**Ce n'est pas un défaut de scalabilité, c'est un refus d'arbitrer à la place des institutions.**
Autoriser deux déclarations concurrentes obligerait le produit à choisir laquelle fait foi — la
plus forte ? la plus récente ? la payante ? Aucune de ces réponses n'est honnête, et le levier
perdrait ce qui fait sa valeur : être attribuable à quelqu'un.

**L'unicité est donc conservée. C'est le MESSAGE qui a été corrigé.** Il disait, quelle que soit
la situation : « la modifier plutôt que d'en ajouter une seconde ». Bon conseil quand une
institution se corrige elle-même ; **très mauvais entre deux institutions différentes** — modifier
la déclaration de l'une ferait passer le jugement de l'autre sous son nom. L'erreur d'attribution
que toute cette section existe pour empêcher, refaite par un administrateur suivant une consigne.

Deux conflits, deux messages, distingués par comparaison de `clientId` (champ `conflit` :
`meme-institution` / `chevauchement`). Le second dit explicitement de **ne pas** modifier la
déclaration existante, et que le territoire est à arbitrer entre les deux institutions.

##### Le module embarquable marchait, mais aurait été invisible

Le registre `ZONES` vivait dans `src/app/embed/territoire/[zone]/page.tsx`. Il était **bien
formé** — ajouter une zone = ajouter une entrée — mais visible de cette page seule. Or
`/admin/diffusion` codait son entrée **à la main** (chemin, titre, clé de trace), alors que le
reste de ce fichier est dérivé du module de portes depuis le 14/08, précisément pour fermer le
risque de pages découvertes après coup.

**Une deuxième CPTS aurait donc fonctionné côté module et n'aurait jamais paru côté
administration** — le même défaut que les pages Saint-Martin/Saint-Barth de juillet, à un endroit
différent.

Registre extrait dans `src/lib/embedTerritoire.ts`, consommé par les deux. **Ajouter une CPTS =
une entrée**, la page et l'écran d'administration s'alignent seuls. Vérifié que le chemin et la
clé de trace dérivés sont **identiques au caractère près** à ceux codés en dur
(`embed-nord-basse-terre`) : l'historique de fréquentation n'est pas coupé en deux.

Le champ `destinataire` est purement descriptif — **le module embarquable ne dépend d'aucune
relation client** : il liste des annonces publiques, il n'applique aucune priorité territoriale.

#### AUDIT DE GÉNÉRICITÉ PROFESSION SUR B0-B3 (19/08, `a7d4de8`)

Tout ce qui a été construit depuis B0 n'avait jamais été relu sous l'angle « suppose-t-il
kiné ? ». **Cinq éléments sur six sont génériques par construction** ; un seul défaut trouvé.

| Élément | Verdict |
|---|---|
| `CommuneAPL` | générique — 5 colonnes `apl*` + 5 `boost*`, une par profession |
| Script DREES | générique — boucle sur un tableau déclaratif, borné par la source (pas d'orthophoniste) |
| `PrioriteTerritoriale` | générique — unicité sur la **paire** commune+profession : une CPTS peut déclarer kiné niveau 4 **et** infirmier niveau 2 sur la même commune, sans migration future |
| Bonus territorial | générique — profession en paramètre ; la table `COLONNE_BOOST` de B1 a disparu avec B3 |
| `COMMUNE_INSEE` / `COMMUNE_ZONE` | profession-neutres — `Record<commune, …>`, aucune profession dans la signature |
| Module embarquable | inchangé depuis le 14/08, B4 non commencé |

**Le défaut :** la mention affichée au candidat disait « une commune signalée comme manquant de
**kinés** » alors que le feed est borné par la profession du **lecteur** depuis `924e329`. Un
infirmier aurait lu « manquant de kinés » dans son propre feed. Invisible aujourd'hui — les 16
profils en base sont tous kiné — donc exactement le défaut latent que `924e329` documentait,
réintroduit dans la phrase voisine le lendemain, dans `9b4322c`.

**Corrigé sans nommer aucune profession** : « une commune où **votre profession** est signalée
comme manquante ». `chargerPrioritesTerritoriales` ne remonte que les déclarations portant sur
la profession du lecteur — « votre profession » est donc *plus exact* qu'un mot décliné, ne
demande aucun câblage, et reste vrai pour toute profession future sans être retouché.

**Second correctif, même famille :** la liste des professions de `/admin/priorites` était
recopiée à la main. Une 6ᵉ profession ajoutée à l'enum n'y serait jamais apparue — sans erreur
de compilation, la colonne l'acceptant. Elle est désormais **dérivée de l'enum Prisma** par la
page serveur. Le vocabulaire reste **déclaré** (`VOCABULAIRE_PROFESSION`, partiel à dessein) :
`libelleProfession` rend la valeur d'enum telle quelle quand rien n'est déclaré — voir
`SAGE_FEMME` dans une liste **signale** que sa déclaration manque, là où un « Sage-femme »
fabriqué par translittération l'aurait masqué.

**N'ouvre aucune profession** : c'est la forme du code qui change, pas ce que le produit sert.

**Défaut connu, non corrigé** : `/admin/apl` affiche 3 colonnes de boost sur 5 (kiné, infirmier,
médecin) alors que le formulaire d'édition en propose bien 5. Sage-femme et orthophoniste sont
éditables mais invisibles au tableau. Antérieur à B0, mis en file séparément.

---

### Zonage ARS et données APL

#### ZONAGE ARS — vérifié contre la source officielle (12/08)

##### Le barème codé est exact et à jour

`src/lib/communes.ts` porte deux `Set` de communes, référencés à l'**arrêté n°971-2024 du
31 décembre 2024**. Confronté au PDF officiel de l'ARS Guadeloupe (annexes 1 et 2) : **zéro
écart**. 12 communes en zone intermédiaire, 20 en zone non prioritaire, classées à l'identique
une par une. La cartographie de l'annexe 2 porte la légende « 3-Zone Intermédiaire (12) /
4-Zone non prioritaire (20) » — le code nomme ses Sets `ZONE_3_` et `ZONE_4_`.

L'arrêté ne compte que **2 catégories** : aucune zone sous-dotée ni très sous-dotée en
Guadeloupe aujourd'hui. `ZonageType` conserve `SOUS_DOTEE` et `TRES_SOUS_DOTEE` pour d'autres
professions et territoires — ce n'est pas un résidu.

Les libellés du code suffixent `Grand-Bourg (Marie-Galante)`, `Terre-de-Bas (Les Saintes)`…
là où l'arrêté écrit `Grand-Bourg`, `Terre-de-Bas`. C'est **volontaire** : la comparaison est un
`Set.has()` exact sur `Mission.location`, qui utilise le vocabulaire de `COMMUNES_GUADELOUPE`.

##### Trois couches à ne pas confondre

| Couche | Portée | Où elle vit |
|---|---|---|
| Méthodologie de calcul APL (arrêté du 20/03/2024) | nationale, propre au métier de kiné | nulle part — c'est un document |
| **Donnée APL brute DREES**, par commune et profession | **nationale** | `CommuneAPL.aplKine…` |
| **Zonage régional** (arrêté ARS 971-2024) | **Guadeloupe seule** | `communes.ts`, Sets codés |

Seule la troisième est territoriale : elle applique des seuils régionaux sur la donnée
nationale. L'arrêté 971-2024 vise d'ailleurs nommément celui du 20/03/2024 — la chaîne est
explicite dans la source.

**Le Set ne mélange pas ces couches** : il ne contient aucune valeur APL, seulement le
résultat du seuillage. La séparation est respectée.

##### Correctif livré le 12/08 — le zonage n'était calculé qu'à la création

`Mission.zonage` est **dérivé** de la commune, jamais saisi. Il n'était calculé qu'au POST :
`PATCH /api/missions/[id]` acceptait `location` sans jamais recalculer le classement. Changer
la commune d'une annonce laissait l'ancien.

Constaté en production : une annonce du **Gosier** portait `INTERMEDIAIRE`, alors que Le Gosier
est non prioritaire **depuis toujours** dans le barème (Sets inchangés dans tout l'historique
git). La valeur ne venait donc pas du calcul — elle avait survécu à une édition de commune.

Corrigé : le zonage se recalcule dès que la commune bouge. La ligne fautive a été rectifiée en
base ; **0 écart sur 21 annonces** après vérification.

##### Les 12 lignes « sans zonage » ne sont PAS un défaut (rectifié le 12/08)

Une version antérieure de cette section présentait « 12 annonces sur 21 sans zonage » comme un
second trou à corriger, et le champ `location` comme portant deux natures confondues.
**C'est faux.** Jean-Charles a posé la règle métier : le zonage ne qualifie que **le lieu où le
kiné va effectivement exercer**, donc la commune du cabinet cible. La granularité commune est
la bonne, et les 12 lignes se répartissent en trois natures, toutes légitimement sans zonage :

| Nature | Exemples | Pourquoi aucun zonage |
|---|---|---|
| 6 disponibilités de CANDIDAT | `location` = « Sud Basse-Terre », « Sud Grande-Terre » | le candidat déclare où il ACCEPTE d'aller, pas où il travaillera |
| 5 occupations de poste | `location` vide — « Léa », « Mathéo », « Marion »… | briques de planning, pas des offres |
| 1 absence déclarée | « Cabinet des ravines », titre « Congés » | pas une offre |

**Les 7 vraies annonces de cabinet portent toutes leur zonage, et il est juste.** Aucune
exception. `location` n'est donc pas ambigu : il est cohérent avec le côté qui publie — un
cabinet ancre une commune, un candidat déclare des zones. Deux vocabulaires pour deux
intentions, pas une confusion à réparer.

**Conséquence de conception** : si le zonage sert un jour côté candidat, ce ne sera pas à la
publication mais **au match**, en héritant du zonage du cabinet retenu — c'est à ce moment que
le lieu d'exercice devient connu.

**Impact réel aujourd'hui : nul.** `Mission.zonage` et `Profile.zonage` ne sont lus NULLE PART
— ni scoring, ni contrat, ni affichage. Donnée écrite et jamais relue. Le correctif empêche
qu'elle se dégrade avant d'avoir un usage.

**Après ce correctif, la base est exacte : 0 écart sur 21 lignes** entre le zonage stocké et
celui que le barème calcule.

#### CommuneAPL — structure nationale, alimentation absente (constaté le 12/08)

```
112 lignes · 971 (32) · 972 (34) · 973 (22) · 974 (24)
codeInsee unique — exactement la clé « Code commune » de l'annexe 1 de l'arrêté
aplKine renseigné 112/112 · min 0 · médiane 144,9 · max 405
```

**La structure est nationale par construction** : rien n'y suppose l'outre-mer. Alimentée, elle
servirait n'importe quelle commune de France sans une ligne de code supplémentaire. C'est le
bon porteur si le zonage doit un jour sortir du code.

Trois manques identifiés le 12/08. **Les deux premiers sont fermés depuis le 19/08**, le
troisième a été résolu autrement que prévu (voir la priorité territoriale déclarée) :

1. ~~**Le script d'alimentation n'existe pas.**~~ **Fermé — il existait déjà.** Le schéma
   annonçait « Alimenté par `scripts/update_apl.py` (cron annuel) », fichier qui n'a jamais
   existé ; la mention est retirée. Mais `scripts/sync-commune-apl.mjs`, lui, était **complet et
   fonctionnel**, committé par erreur dans `924e329` — un commit sur le filtrage par profession.
   Il a été listé comme « absent » pendant une semaine alors qu'il était dans le dépôt.
   Lancement `npm run db:check-apl` (rapport, sortie 1 sur écart) / `db:sync-apl` (`--apply`).

   **Le piège de l'homonyme est réel, et inversé.** Le bon jeu DREES (« Accessibilité potentielle
   localisée (APL) aux professionnels de santé », Licence Ouverte v2.0, publication ANNUAL) porte
   `records_count = 0` et `has_records = false` : sa donnée est dans **10 pièces jointes XLSX**,
   pas dans `/records`. C'est le *mauvais* jeu — structures médico-sociales personnes âgées — qui
   répond à `/records`. Un script écrit « naturellement » sur `/records` aurait donc importé la
   donnée des EHPAD en croyant lire l'APL des kinés, **sans une seule erreur à l'écran**. Le
   script contrôle le titre du jeu à chaque exécution plutôt que de le supposer une fois.

   Couverture : kiné, infirmiers, médecins généralistes, sages-femmes. **Pas d'orthophonistes** —
   le jeu 530 n'en publie pas, `aplOrthophoniste` restera NULL tant qu'une autre source n'est pas
   choisie. Limite de donnée, pas de code : le script boucle sur un tableau déclaratif
   `{ colonne, piece, entete }`, ajouter une profession y est une ligne.
2. ~~**Aucun millésime.**~~ **Fermé (`f3e2f20`, migration appliquée le 19/08).** `aplAnnee`,
   `aplSource` et `aplImportedAt` existent en base. **Aucun backfill** : les 112 lignes
   existantes restent à NULL, qui se lit « millésime inconnu » et qui est la vérité — leur
   inventer une année aurait affirmé ce que personne ne sait. Le premier `--apply` les
   renseignera par un fait vérifié.

   ⚠️ **Le message du commit `f3e2f20` dit « migration livrée, non appliquée »** : vrai à
   l'écriture, faux depuis. L'historique git n'est pas réécrit ; la correction vit ici.

   **`db:sync-apl` n'a jamais été exécuté.** Mesuré : **105 des 112 lignes changeraient** (kiné
   62↑/39↓, infirmier 21↑/84↓, médecin 49↑/54↓, sage-femme 58↑/35↓). À regarder avant
   d'autoriser, pas à lancer sur confiance.
3. **Elle mélange déjà deux natures.** Les colonnes `boost*` ne sont pas de la DREES : ce sont
   des leviers produit éditables en admin (−10 à +10), et **16 des 32 communes de Guadeloupe en
   portent un non nul**. Donnée externe immuable et réglage maison cohabitent sans rien qui les
   distingue. **Pire que prévu, mesuré le 18/08** : les `boost*` non nuls n'ont jamais été
   saisis à la main — ils sont entrés avec l'import et dérivent de `apl*`. La colonne « réglage
   maison » contient donc aujourd'hui une copie retraitée de la donnée externe, ce qui rend le
   mélange invisible dans les deux sens. Conséquence directe : elle **ne peut pas** servir de
   canal de déclaration à une institution.

L'écran `/admin/apl` liste la table et permet d'éditer les 5 boosts. Si le zonage la rejoignait,
il devrait y être **en lecture seule, avec sa référence d'arrêté** : c'est un acte du directeur
général de l'ARS, pas un réglage.

##### L'écran affichait 3 colonnes de boost sur 5 — corrigé le 20/08

Le formulaire d'édition proposait bien les cinq professions, mais le tableau n'en affichait que
trois (kiné, infirmier, médecin). **Sage-femme et orthophoniste étaient donc réglables sans
jamais être relisibles.** Les colonnes sont désormais dérivées de `BOOST_FIELDS`, et le `colSpan`
est calculé (`4 + BOOST_FIELDS.length + 1`) plutôt qu'écrit : le `8` en dur qu'il remplace serait
redevenu faux à la première colonne ajoutée, et un `colSpan` faux ne casse rien visiblement — il
décale la ligne d'édition d'une case, en silence.

**Rendre les cinq colonnes visibles ne suffisait pas, et aurait même aggravé les choses.** Depuis
B3, le feed ne lit plus `boost*` : ces curseurs restent éditables et **ne pilotent plus rien**.
Les afficher tous sans le dire aurait rendu un levier mort *plus* visible qu'avant — exactement
le défaut que cette section a passé trois jours à fermer, commis une fois de plus en croyant
l'améliorer.

L'écran porte donc un bandeau qui dit trois choses vérifiables : ces curseurs ne pilotent plus
l'ordre du feed ; la priorité territoriale se déclare dans `/admin/priorites` ; et les valeurs
présentes viennent de l'import DREES du 28/06, personne ne les a saisies. Elles sont **conservées,
pas maintenues** — ce qu'il faut en faire reste une question ouverte.

---

### Exploitation, incidents, veille

#### INVITATION EXPIRÉE : ÉCHEC SILENCIEUX DES DEUX CÔTÉS (21/08) — non corrigé

##### Ce qui s'est passé

Une invitation a été envoyée le **13/08 09:16** pour le poste « Marion » du cabinet fondateur,
valable 7 jours. L'invitée a créé son compte le **20/08 14:13** — soit **4 h 57 après
l'expiration**. L'invitation est restée `PENDING`, jamais consommée, et le poste jamais rattaché.

Elle s'est retrouvée **titulaire de son propre cabinet**, qu'elle a nommé du nom du cabinet
invitant. Le compte non fondateur trouvé plus tard à Pointe-Noire venait de là.

##### Le code a fait exactement ce qui est écrit

`src/app/api/profiles/route.ts` exige `status === "PENDING"` **et** `expiresAt > new Date()` **et**
l'email correspondant. La deuxième condition était fausse, et le bloc est dans un `try/catch`
dont le commentaire assume le silence : « un token périmé ne doit pas faire échouer une
inscription par ailleurs valide ». **Aucun cabinet fantôme n'a été créé** : le profil vient du
formulaire ordinaire, avec le type et le nom que l'utilisatrice a saisis.

##### Le défaut réel : le motif est calculé, renvoyé, et jeté

`/api/poste-invitations/[token]` distingue précisément `introuvable`, `utilisée`, `expirée`,
`poste supprimé`. **`register/page.tsx` ne lit que `d.valid` et ignore le motif.**

Du point de vue de l'invitée : elle clique sur « Créer mon compte → » dans l'email, arrive sur un
formulaire vierge sans mention du cabinet ni du poste, remplit ce qu'elle croit devoir remplir, et
devient titulaire. **Rien ne lui a dit que son invitation avait expiré.**

Le silence côté serveur est défendable ; il repose pourtant sur une hypothèse fausse — que
l'utilisateur sait pourquoi le contexte n'apparaît pas.

**Portée : toute invitation ouverte après 7 jours produira le même résultat.** Non corrigé — le
motif existe déjà côté serveur, l'afficher est peu coûteux.

##### Remise en état (21/08, données uniquement)

Sur demande explicite de Jean-Charles, la personne voulant être rattachée : profil passé de
`TITULAIRE` à `ASSISTANT`, rattaché au poste « Marion » (ligne 2 du Planning, vérifiée dans
l'ordre `isOwnerSeat` puis ancienneté — c'est bien le poste que visait l'invitation), puis
suppression de ses 2 annonces et de son siège de cabinet devenus sans objet.

Dépendances contrôlées **avant** suppression, toutes à zéro : aucun swipe reçu, aucun match,
aucun swipe émis. Sauvegarde JSON intégrale écrite avant effacement. Compte et profil conservés.

⚠️ `titulaireKind` **n'est pas nullable** : le profil garde `CABINET` bien qu'il ne soit plus
titulaire. Donnée dormante, sans effet aujourd'hui (seul `STRUCTURE` est lu, pour dériver
`isEmployeur`). Signalée, pas forcée.

#### MÉLANGE APPARENT ENTRE DEUX COMPTES (19/08) — cache de routeur, pas fuite de données

##### Le signalement

Sur `/planning`, sous la session `jcdubien@gmail.com` : barre de tête affichant **« Cabinet des
ravines · TITULAIRE · Pointe-à-Pitre · 3 annonces actives »**, corps de page affichant
**« 5 postes · Jean-Charles DUBIEN »** avec les bons postes (Marion, Mathéo, Léa, JP,
Jean-Charles DUBIEN). « Cabinet des ravines » est un autre compte du même utilisateur,
`osteoguadeloupe@gmail.com`.

##### Ce que l'investigation a écarté, dans cet ordre

| Hypothèse | Verdict |
|---|---|
| Mélange en base | **Non.** Deux `Profile` distincts, deux jeux de `CabinetPost` **strictement disjoints**. Les 5 postes appartiennent tous à `jcdubien` ; `osteoguadeloupe` n'en a que 2 (Assistant 1, Cabinet des ravines). Aucun poste partagé. |
| JWT périmé | **Non.** Le corps affichait les bons postes, donc `session.user.profileId` valait bien celui de `jcdubien` au moment du rendu. |
| `planning/page.tsx` fautif | **Non.** Il tire un seul `profileId` de la session et s'en sert pour l'en-tête et les postes — un mélange y est structurellement impossible. |
| `(app)/layout.tsx` lisant `session.user` en aveugle | **Non.** Il requête la base sur le **même** `profileId`. |

##### La cause

`router.push` est une navigation **côté client**. Dans l'App Router, un layout n'est pas re-rendu
à l'intérieur de son propre segment : le segment `page` est refetché, le segment `layout` est
servi depuis le **cache du routeur**. Après une bascule de compte, la barre gardait donc le nom,
la commune et le compte d'annonces de la session précédente au-dessus d'un corps correct.

**Aucune des deux moitiés n'était fausse — elles dataient de deux instants différents.** Les
trois valeurs de la barre correspondent exactement au profil `osteoguadeloupe` en base, le
sous-titre du corps exactement à `jcdubien`.

`export const dynamic = "force-dynamic"` sur le layout **ne protège pas de ça** : il gouverne le
rendu serveur, pas le cache client.

##### Correctif (`9c0e8e5`, vérifié à l'écran par Jean-Charles avant push)

`window.location.assign` aux deux bascules d'identité — `SignOutButton.tsx` et `login/page.tsx`
— ce qui vide le cache du routeur par construction. `router.refresh()` aurait marché, mais il
faudrait penser à l'ajouter à chaque nouveau point d'entrée ; un rechargement dur ne s'oublie
pas. **Les quatre destinations** de la connexion sont traitées pareil : n'en durcir que
certaines aurait laissé le défaut vivant sur les autres, et c'est ainsi qu'il a survécu.

##### Le motif, fermé aux 4 points d'entrée (20/08)

Recherche systématique de `signIn`/`signOut` dans tout `src/` : **quatre sites, pas un de plus**.
Tous corrigés, tous par `window.location.assign`.

| Site | Bascule | Corrigé |
|---|---|---|
| `SignOutButton.tsx` | déconnexion | 19/08 (`9c0e8e5`) |
| `login/page.tsx` | connexion — **les 4 destinations** | 19/08 (`9c0e8e5`) |
| `register/page.tsx` | inscription | 20/08 (`8fe8292`) |
| `CompteForm.tsx` — `handleDeleteAccount` | **suppression de compte** | 20/08 |

Le dernier était le pire des quatre, et c'est pour ça qu'il méritait d'être traité seul : les
trois autres montraient une identité **périmée**, celui-ci montrait une identité **effacée** — la
barre aurait nommé un compte qui venait d'être supprimé.

`useRouter` a disparu des quatre fichiers : il n'y servait plus. C'est le meilleur contrôle que
le motif est clos — il ne reste aucun outil pour le refaire par distraction à ces endroits.

**Pourquoi le rechargement dur plutôt que `router.refresh()`** : `refresh()` marcherait, mais il
faudrait penser à l'ajouter à chaque nouveau point d'entrée. Un rechargement dur ne s'oublie pas.
Le motif s'est justement propagé à quatre endroits parce que `router.push` était le geste naturel.

##### Portée réelle, et ce qui reste ouvert

Rien de propre à ces deux comptes : **sur tout poste où deux personnes se succèdent** (cabinet
partagé, démonstration, ordinateur d'accueil), la barre affichait l'identité de la précédente.
Les données servies restaient les bonnes — c'est le nom affiché qui mentait, ce qui suffit à
faire croire à une fuite.

**`register/page.tsx:220` porte le même motif** (`signIn` puis `router.push`) et n'est pas
corrigé : le symptôme y est moins probable (le layout n'a en principe rien en cache pour un
compte qui vient de naître), mais quelqu'un s'inscrivant depuis une session ouverte tomberait
dessus.

#### ÉTAT CONSOLIDÉ DU PRODUIT — 26/07/2026

##### Sprint 0 : ✅ TERMINÉ À 100% CÔTÉ TECHNIQUE

Tous les items de sécurité pré-diffusion, bugs bloquants, et 
fondations sont livrés et vérifiés en production.

##### Sécurité & infrastructure

```
- Audit permissions API complet : 8/8 failles corrigées, dont 2 
  critiques (fuite de données PII/facturation via routes ouvertes 
  sans authentification)
- Rate-limiting DeepSeek : 200 appels/utilisateur/jour, 3000/jour 
  global, repli neutre si dépassement (jamais de blocage utilisateur)
- Tableau de bord admin /admin/deepseek (fuseau Guadeloupe)
- Sentry en production, capture réellement des erreurs (5 issues 
  détectées et corrigées dès la première semaine — voir bilan ci-dessous)
- Lien "Signaler un problème" câblé dans l'app
```

##### Bilan Sentry — 5 premières issues (preuve que le monitoring fonctionne)

| Issue | Nature | Statut |
|---|---|---|
| NEXTJS-1 | Self-test volontaire | Faux positif, à résoudre manuellement |
| NEXTJS-2 | P1017 — connexion pooler DB fermée (/api/notifications) | Corrigé (53d0465) |
| NEXTJS-3 | P2000 — bioTinder trop long à l'inscription | Corrigé + migration prod (1c5f396) |
| NEXTJS-4 | SyntaxError JSON (formulaire annonce) | Corrigé (b3f8a72) |
| NEXTJS-5 | P2000 — pitch trop long (annonce cabinet) | Corrigé + migration prod (b3f8a72) |

**Leçon transverse retenue** : des colonnes DB en VarChar avaient une limite inférieure au plafond réellement autorisé côté formulaire/validation Zod. Balayage complet effectué — toutes les colonnes d'accroche (bioTinder/pitch) alignées à 700 caractères. Point de vigilance permanent : toute nouvelle migration Prisma doit être appliquée **manuellement** en prod (le build Vercel ne fait pas `migrate deploy` automatiquement).

##### Cycle de vie des matches (3 états)

```
- Contrat signé des deux côtés -> sort de la liste "Relations" 
  active, reste accessible via la timeline (clic sur la période)
- Fiche /match/[id] autonome avec chat intégré
- Notifications de message renvoient directement vers 
  /match/[id]?chat=1 (ouverture directe de la conversation)
- Une annonce/disponibilité matchée disparaît du feed de TOUS les 
  autres utilisateurs (filtre NO_ACTIVE_MATCH)
```

##### Parcours candidat/assistant

```
- Bug "publier disponibilité grisé" + timeline vide -> corrigé 
  (dates obligatoires remplaçant)
- Assistant "sans dates" -> vue dédiée AssistantDispoView, minMonths 
  requis, édition accroche
- Menu rapide timeline : ancrage du tap mobile corrigé, plage 
  éditable, mécanisme de blocage unifié
- État vide du swipe : espace vide sous les cartes corrigé
```

##### Contrat

```
- Clauses négociables éditables in-app (mode de paiement, délai, 
  modalités)
- Slider de taux de redevance élargi 10-50% (cas réels sous 20% 
  couverts)
```

##### UI/UX & cohérence

```
- Préfixe accroche différencié : "Je propose" (cabinet) vs 
  "Je recherche" (candidat)
- Logo : damier de transparence retiré, vraie transparence
- Accroche : retour à la ligne forcé (bug de coupure au bord corrigé)
- Badges de candidatures en attente/confirmée rendus fiables
- Badge "Vérifié RPPS" : ne s'affiche plus à tort si la vérification 
  échoue réellement
- Email "a consulté votre annonce" -> lien direct vers l'annonce du 
  visiteur
- Menu "Choisir la mission cible" ne ferme plus la fiche prématurément
```

##### Facebook — Share Dialog

```
⚠️ CORRIGÉ LE 12/08 — CE PARAGRAPHE ÉTAIT FAUX. Il annonçait un Share 
Dialog « codé derrière un flag NEXT_PUBLIC_FACEBOOK_SHARE_ENABLED ». 
Vérifié : ce drapeau n'existe NULLE PART dans le code, et aucun code de 
Share Dialog n'y figure. ShareActions propose « Copier le lien » et 
navigator.share(), rien d'autre. Le bouton Facebook a été retiré le 
03/08 — ce que ce document notait plus bas sans jamais corriger ici.
```

---

#### ACTIONS JEAN-CHARLES EN ATTENTE (à relancer chaque session)

```
1. connection_limit=1 sur DATABASE_URL (Vercel) — mitigation racine 
   du problème de pooler DB (NEXTJS-2). PAS ENCORE FAIT.
2. ANS_API_KEY sur Vercel — sans ça, la vérification RPPS ne 
   fonctionne pas réellement (juste l'affichage a été corrigé pour 
   ne plus mentir, mais la fonctionnalité reste inactive tant que 
   la clé manque). PAS ENCORE FAIT.
3. Sentry DSN — FAIT, monitoring actif.
4. ⚠️ SANS OBJET (constaté le 12/08) — cette action réclamait une 
   configuration Meta pour une fonctionnalité qui n'existe pas dans le 
   code. Rien à faire tant qu'un Share Dialog n'est pas réellement 
   construit.
5. Résoudre/archiver manuellement l'issue Sentry self-test (NEXTJS-1) 
   dans le dashboard Sentry.
6. Toujours en attente : dépôt INPI "Soignect", soumission du sitemap 
   à Google Search Console. ✅ Le domaine soignect.fr est RÉSERVÉ ET EN 
   LIGNE (le site est servi depuis www.soignect.fr, vérifié le 12/08).
```

---

#### RAPPORT D'ACTIVITÉ OPUS — 28/07 → 03/08 (5 jours, 37 commits)

> ⚠️ Reçu le 03/08, alors que le suivi ci-dessus s'était arrêté au 
> 29/07 (Sprint 0.5). Beaucoup de prompts déjà cumulés dans 
> PROMPTS_EN_ATTENTE.md ont été traités en parallèle, hors du canal 
> de suivi habituel. Réconciliation faite ci-dessous.

##### 🔴 DEUX POINTS CRITIQUES À RETENIR

```
1. LE TAUX DE RÉTROCESSION AFFICHAIT L'INVERSE DE SA VALEUR AU 
   CONTRAT (corrigé le 29-30/07). Pendant la fenêtre où ce bug 
   existait, un cabinet et un remplaçant ont pu voir un pourcentage 
   different de celui réellement écrit dans leur contrat PDF.
   ⚠️ ACTION REQUISE : demander à Opus de dater precisement la 
   fenetre du bug et de verifier s'il y a un ecart entre ce que les 
   parties croient avoir accepte et ce que le contrat dit, pour tout 
   contrat signe sur cette periode.

2. AGENDA PRIVÉ EXPOSÉ PUBLIQUEMENT (corrigé le 30/07) — toute ligne 
   de planning (absence, congé, présence) avait sa PROPRE PAGE 
   PUBLIQUE en HTTP 200, avec carte de partage nominative. 
   Maintenant : seules les annonces EN RECHERCHE sont publiques ; 
   l'image OG renvoie 404 hors annonce publique ; source unique pour 
   l'URL publique (lib/appUrl) sur emails/Stripe/sitemap.
```

##### Réconciliation avec PROMPTS_EN_ATTENTE.md — prompts résolus

```
✅ B1 (design carrousel swipe mobile / textuel desktop) — fait
✅ B6 (fusion bioTinder + texte libre) — fait, avec 3 itérations sur 
   la place du titre avant stabilisation
✅ A4 (unification vocabulaire "mises en relation") — fait, + 
   "compte cabinet" plutôt que "titulaire" (au-delà de ce qui était 
   demandé, cohérent)
✅ B9 (modification dates absence non répercutée sur timeline) — fait
✅ B10 (statut annonce absent sur ligne titulaire pour son propre 
   congé) — fait
✅ Login jcdubien@gmail.com (Sprint 0.5, urgence #3) — cause 
   probable identifiée : normalisation email à la connexion (casse/
   espaces parasites faisaient échouer un mot de passe correct). 
   Corrige aussi les emails Resend en échec silencieux (le SDK ne 
   lève pas d'erreur sur refus) — possiblement liés à l'échec 
   d'emails de réinitialisation signalé par Jean-Charles.
🟡 B12 (match depuis notification consultation) — DIAGNOSTIC ET FIX 
   FAITS, PAS ENCORE COMMITÉS, en attente de vérification live. 
   Cause réelle : 3 verrous en série, pas juste un bouton manquant 
   (voir détail technique ci-dessous). Nouveau paramètre ?card=<id> 
   introduit, distinct de missionId. Julien MORISOT a swipé RIGHT 
   sur 3 annonces de Jean-Charles — le match est prêt à se produire 
   dès qu'un "Intéressé" réciproque est donné.
```

##### Détail technique B12 (pour mémoire, une fois vérifié)

```
1. La notif menait à /annonce/<id> (page publique SEO) — sait 
   présenter, pas décider. Son seul CTA menait vers /annonces SANS 
   l'identifiant : cible perdue en route.
2. Le paramètre ?missionId= existant servait à tout autre chose 
   (présélection de LA PROPRE mission active de l'utilisateur dans 
   un sélecteur de chips) — y passer l'id d'un tiers aurait cassé ce 
   sélecteur, pas ouvert sa fiche.
3. Le feed appliquait un filtre de chevauchement de dates avec le 
   chip sélectionné (souvent une annonce périmée par défaut) — la 
   cible n'avait aucune chance d'apparaître dans le flux, même en 
   cherchant manuellement.

Fix : nouveau paramètre ?card=<id>, ouvre directement la fiche 
décisionnelle (MissionDetailSheet, Passer/Intéressé) hors feed, sans 
subir les filtres de dates. Libellé du CTA adapté au type de 
propriétaire de la fiche.
```

##### Autres travaux notables (28/07-30/07)

```
- Planning : refonte du "siège du titulaire" en poste ordinaire 
  (migration cabinet_post_owner_seat, 2 phases avec garde-fou 
  intermédiaire) — les co-titulaires traités comme des assistants
- Fusion absence/annonce : publier sur une absence la transforme ; 
  gestion du retour en arrière sur une période publiée
- Suppression d'absence : refus si engagée dans une mise en 
  relation ; notification de l'autre partie au retrait d'une période
- Correction de "Qu'est-ce qui manque ?" qui réclamait des infos 
  déjà saisies
- Layouts desktop deux colonnes généralisés (création annonce, 
  matches, match, compte employeur) — au-delà du seul écran de 
  création initialement demandé
- Texte d'aide mobile recouvert par la pile de cartes — corrigé
```

##### ⚠️ POINT À RÉCONCILIER — PRODUCT_SPEC.md réécrit par Opus le 30/07

```
Le rapport indique que Claude Code a réécrit le PRODUCT_SPEC.md du 
DÉPÔT (le vrai fichier, dans le code) "de fond en comble" le 30/07 : 
audit prod, vision des points d'entrée, bugs Sentry, fondations 
retrouvées. Ce document-ci (tenu dans cette conversation) a 
continué en parallèle, avec notamment la reconstitution des 
fondations marketing d'origine (section dédiée plus haut).

RISQUE DE DIVERGENCE : deux versions de PRODUCT_SPEC.md existent 
peut-être maintenant — celle du dépôt (réécrite par Opus, avec accès 
à l'historique git réel) et celle-ci (avec le contenu reconstitué de 
la conversation antérieure retrouvée). À réconcilier : demander à 
Opus de partager sa version du PRODUCT_SPEC.md pour comparaison, 
avant que Sonnet ne travaille sur une version incomplète.
```

##### Suggestion d'Opus retenue

```
"Passe systématique sur chaque notification a-t-elle une action au 
bout ?" — les notifs message/match/signature pointent vers /matches 
et /match/<id>/contrat, a priori saines mais non vérifiées 
formellement. Bon réflexe après la découverte du bug B12 (même 
famille : notification qui alerte sans donner prise) — à ajouter au 
Sprint 1.
```

---

#### 📌 VEILLE — Hausse de tarif DeepSeek annoncée (03/08)

```
Email officiel DeepSeek : hausse significative des tarifs API a 
venir, chiffres non encore communiques ("sujet a notice officielle"). 
Pas d'action requise maintenant.

IMPACT POTENTIEL SUR SOIGNECT : DeepSeek est utilise pour extraction 
texte libre (creation annonce), composante "Profils" du score de 
matching, aide a la redaction, suggestions d'optimisation. Protection 
deja en place : rate-limiting/budget existant (deepseekBudget.ts, 
plafonds journaliers user + global, depuis Sprint 0) - limite le 
risque d'emballement de cout meme si le prix au call augmente.

ACTION SUGGEREE QUAND LES VRAIS CHIFFRES TOMBERONT : demander a Opus 
le volume d'appels reel des 30 derniers jours (logs existants) pour 
chiffrer l'impact concret avant de reagir. Si marginal, ne rien 
changer. Si lourd, evaluer alternatives (autre fournisseur LLM, 
reduction frequence d'appels non critiques) a ce moment-la.
```

---

## PARTIE IV — DÉCISIONS OUVERTES ET CHANTIERS NON PRIS

#### DÉCISIONS PRODUIT OUVERTES (non bloquantes)

```
- Expéditeur des emails -> passer à noreply@soignect.fr une fois le 
  domaine vérifié dans Resend
- Faut-il nommer explicitement le visiteur dans le mail de 
  consultation (aujourd'hui anonymisé "Un cabinet/remplaçant") ?
- Redirection post-publication côté remplaçant : rester sur 
  /annonces (nudge réciprocité) ou atterrir sur /disponibilites ?
- Point mineur : l'inscription ne borne pas bioTinder différemment 
  par type de profil côté serveur (280 candidat souhaité vs limite 
  actuelle uniforme) — à trancher si jugé important
```

---

#### RANGÉ — Affichage liste trié par affinité, en complément du swipe (08/09)

Investigation menée, conception discutée, **décision de ranger le sujet** avant toute ligne de
code. Rien n'a été écrit. Les mesures ci-dessous évitent de refaire le travail le jour où la
question revient.

##### Ce qui a été mesuré

Le score d'affinité (`computeAffinityScore`, `lib/deepseek.ts:166`) n'est calculé **qu'au moment du
swipe, et seulement sur un swipe DROITE** (`api/swipe/route.ts:144`). Il est stocké sur la ligne
`Swipe` et c'est lui que `/api/tray` trie pour « Vos choix ». **Il n'existe donc pour aucune annonce
non swipée** — c'est-à-dire pour tout le contenu du feed.

Le feed, lui, renvoie les missions avec leur profil expurgé et **est déjà trié — par désirabilité**
(classement commercial effectif, bonus saisonnier, priorité territoriale déclarée), jamais par
affinité. La désirabilité avait été délibérément sortie du score de compatibilité : « le statut
d'abonnement de l'annonceur n'est pas une propriété de l'accord entre deux personnes. »

##### Pourquoi ça s'est refermé

Trois décisions successives de Jean-Charles ont borné le sujet : écran séparé, score **sans
DeepSeek** (le drapeau `skipDeepSeek` existe déjà, coût nul, zéro appel API), et **désirabilité
maintenue en tri principal** — l'affinité n'étant qu'affichée.

Or, une fois ces bornes posées, il ne restait presque rien :

| Mention affichée | Ce que la ligne montre déjà |
|---|---|
| « Même secteur » / « Secteurs éloignés » | la commune |
| « Dates compatibles » | les dates |
| « Profils compatibles » | **rien — la mention est fausse** |

`scoreBio` sans DeepSeek renvoie `15/30` constant, ratio 0,5, tranche « moyen ». **Vérifié par
exécution** : un remplacement à 22/100, dates disjointes et secteurs éloignés, affiche quand même
« Profils compatibles ». Aucun profil n'est comparé. En liste, ce repli deviendrait l'état
permanent.

Second cas : les **11 annonces long terme n'ont aucune date** (le formulaire les masque et exige une
durée minimale). `scoreDates` rend son neutre 17/35 → « Dates partiellement compatibles », qui
annonce un recouvrement jamais calculé.

##### L'argument de volume

**32 annonces actives** — 21 remplacements, 9 assistanats, 2 collaborations. Un fil de swipe les
absorbe sans difficulté ; l'intérêt d'une liste croît avec le catalogue. Le problème mesuré sur ce
produit est ailleurs : **14 candidats sur 19 n'ont jamais publié**, et cette population totalise
zéro mise en relation. Une liste n'y change rien.

##### Si le sujet revient

Deux versions restent défendables, et la conception est faite :

- **liste sans affinité du tout** — vue de balayage, même ordre que le swipe, aucune mention. Livre
  le seul gain qui tienne : voir plusieurs annonces d'un coup ;
- **liste avec affinité réelle**, ce qui suppose de résoudre d'où vient le score bio — précalcul en
  tâche de fond, ou acceptation du coût DeepSeek.

Ce qu'il ne faut PAS refaire : une liste qui affiche des mentions d'affinité issues d'un score
neutre. Elle promettrait plus qu'elle ne tient, et affirmerait à chaque ligne une compatibilité de
profils que personne n'a évaluée.

---

#### CLARIFICATION — Robustesse du match automatique en cas d'interet simultane (29/07)

##### Question posée

```
Si un cabinet et un candidat swipent "interesse" l'un sur l'autre a 
peu pres au meme moment, le match automatique se cree-t-il de facon 
fiable dans tous les cas, y compris en cas de quasi-simultaneite 
(risque de concurrence/race condition) ? Les deux parties sont-elles 
bien notifiees dans tous les cas ?
```

##### Statut

```
🟡 Prompt de verification rédigé, en attente d envoi. Question de 
solidite posee en amont, pas un bug constate.
```

---

#### VISION ARCHITECTURE DE FOND — Chercheur d'emploi / pourvoyeur d'emploi, statut décidé à la recherche effective (03/08)

##### Proposition de Jean-Charles

```
Par definition, un "assistant" n'est assistant que s'il est rattache 
a un cabinet - avant rattachement, l'appeler ASSISTANT est premature. 
Proposition de simplification :

- Un TITULAIRE avec des postes ouverts a des postes de titulaires, 
  assistants ou collaborateurs (ceci existe deja structurellement - 
  CabinetPost types)
- Mais l'identite de la PERSONNE elle-meme, a l'inscription, 
  pourrait etre juste binaire : CHERCHEUR D'EMPLOI / POURVOYEUR 
  D'EMPLOI
- Le STATUT PRECIS (remplacant, assistant, collaborateur, associe) 
  se decide au moment ou la recherche devient EFFECTIVE (match/
  contrat), pas fige des l'inscription

Cette proposition RESOUD DIRECTEMENT la tension decouverte dans 
l'audit precedent (assistant "a la fois chercheur de poste ET 
pourvoyeur de poste") - si l'identite de base etait deja binaire 
chercheur/pourvoyeur, cette dualite ne serait plus un cas special a 
contourner (espace "Mes recherches de remplacement" invente pour 
s'en sortir) mais une consequence naturelle du modele.
```

##### Coût réel identifié — pourquoi ne pas le faire maintenant

```
ProfileType (TITULAIRE/STRUCTURE/REMPLACANT/ASSISTANT) est verifie 
QUASIMENT PARTOUT dans l'application : formulaires (le bug qu'on 
vient de corriger en est un exemple direct - "le mode couverture a 
ete cable sur les mots, pas sur les champs"), templates de contrat, 
filtres du feed, libelles de notifications, badges, scores de 
matching. Ce n'est pas un detail isole, c'est une colonne vertebrale 
du modele de donnees.

Le bug recemment corrige illustre precisement le risque : une 
logique CONTEXTUELLE (je couvre une absence) s'appuyant sur une 
IDENTITE FIGEE (profileType) produit des bugs. La proposition de 
Jean-Charles inverserait cette logique partout, pas seulement a cet 
endroit - ce qui est juste, mais massif.
```

##### Décision (03/08)

```
❌ PAS MAINTENANT — trop risqué a ce stade (proche d'une beta 
stabilisee, sortir tout juste d'une vague de bugs du meme type sur 
un perimetre plus restreint). Ouvrir ce chantier maintenant risquerait 
de generer une nouvelle vague de bugs similaires sur TOUTE la surface 
de l'app d'un coup.

🔴 CORRECTION DE SUIVI (03/08, trouvée par Opus) : la phrase 
ci-dessous, écrite plus tôt le même jour, était ambiguë et a été lue 
à tort comme "déjà construit". Précision : "Mes recherches de 
remplacement" n'a JAMAIS existé dans le code — c'était une 
PROPOSITION de nom d'espace, jamais un fait. Ce qui a RÉELLEMENT été 
construit et livré à la place, plus tard le même jour, c'est plus 
simple : une carte "Couverture de mon absence" directement sous la 
bannière violette (voir section "CLÔTURE COMPLÈTE — Le fil 
rattachement assistant"). Les deux noms ne désignent PAS la même 
chose — le second a remplacé le premier dans les faits, sans jamais 
mettre à jour cette note-ci en conséquence. Même famille que le 
"malentendu du 23/07" : une formulation qui affirme plus qu'elle ne 
sait, cette fois causée par moi (Sonnet), pas par le produit.

✅ CE QUI CONTINUE EN PARALLELE, SANS CONTRADICTION : le correctif 
pragmatique PROPOSÉ à ce moment-là ("Mes recherches de remplacement", 
espace léger côté assistant — jamais construit sous ce nom) - 
n'entre pas en conflit avec cette vision, l'anticipe même 
partiellement, sans necessiter de refonte immediate.

✅ CAPTURE POUR PHASE 3+ : vision documentee ici en detail, pour ne 
pas se perdre. PREREQUIS avant d'y toucher un jour : un audit complet 
de tous les usages de ProfileType dans le code (chaque route, chaque 
composant, chaque template) pour mesurer precisement le rayon 
d'impact avant de se lancer - pas une decision a prendre a la legere 
au detour d'une session.
```

---

#### FEATURE — Bloc-notes d'événements (poste + mise en relation) (03/08)

##### Besoin exprimé

```
Carnet de bord manuel pour documenter des evenements qui ne rentrent 
dans aucun champ structure : contact telephonique, contact email, 
annonce postee ailleurs, date probablement amenee a changer. 
DISTINCT de TraceEvent (automatique/systeme) - ici c'est manuel, 
saisi par l'utilisateur.
```

##### Périmètre tranché

```
LES DEUX NIVEAUX, meme mecanisme technique reutilise :
- Attache au POSTE (CabinetPost) - contexte general, independant du 
  candidat en cours (ex: annonce postee ailleurs)
- Attache a une MISE EN RELATION (Match) precise - suit cette 
  relation specifique (ex: appel telephonique a un candidat donne)

Modele generique propose (TimelineNote, entityType POSTE|MATCH, 
entityId polymorphique) - a valider par Opus avant implementation.
```

##### Statut

```
🟡 Prompt rédigé, demande explicitement un rapport de structure 
avant code (nouvelle feature, pas un correctif). En attente d'envoi.
```

---

## PARTIE V — STRATÉGIE ET FONDATIONS

#### RECONSTITUTION — Stratégie marketing & différenciation (reconstruite le 29/07, gap identifié post-incident du 24/07)

> Cette section reconstitue le contenu perdu lors de l'incident de 
> fichier. Contrairement au reste du document (état consolidé sans 
> détail historique), ces éléments méritent d'être conservés dans 
> leur substance complète — ce sont des décisions stratégiques 
> réfléchies, pas des faits d'implémentation.

##### A. Neuf pistes de différenciation produit (acquisition remplaçants/assistants)

```
Contexte : les remplaçants/assistants ont déjà plethore d'offres 
disponibles (Physiorama, Facebook) — il faut un vrai différenciateur 
produit, pas juste plus de canaux de diffusion.

1. "GLASSDOOR DU CABINET" — avis/notation post-mission entre pairs. 
   Infrastructure déjà partiellement existante (routes 
   /api/recommendations/{cabinet,remplacant}, scores ponctualité/
   qualité soins/accueil/matériel/contrat/ambiance déjà dans le 
   schéma). Transparence avant engagement = argument unique sur ce 
   marché. Prompt de construction déjà rédigé (voir PROMPTS_EN_ATTENTE 
   historique).

2. GARANTIE DE RÉPONSE — badge "Cabinet réactif, répond sous 48h". 
   Traite la frustration du silence après candidature. Incite le bon 
   comportement cabinet.

3. CALCULATEUR DE REVENU NET ESTIMÉ — comparer deux offres sur une 
   base chiffrée (taux rétro + logement inclus ou non). Validé par le 
   terrain : une annonce réelle (Mayotte) publie déjà son CA 
   spontanément ("CA d'environ 8000e, rétro à 25%").

4. "KIT REMPLACEMENT TOURISTE" — fiche pratique par zone (coût de la 
   vie, transport, activités). Réduit l'anxiété du métropolitain qui 
   hésite entre la Guadeloupe et une région plus proche. Travail de 
   CONTENU d'abord, pas seulement de code.

5. BADGE "CERTIFIÉ CPTS" (PAS "recommandé SNMKR" — corrigé le 24/07 : 
   aurait semblé être Jean-Charles se recommandant lui-même, étant 
   président du syndicat). CPTS = structure multi-professionnelle 
   plus neutre. CONDITIONNÉ à un vrai financement/partenariat CPTS 
   réel — pas un badge marketing sans substance. Rejoint le "Soignect 
   Territoire" (produit institutionnel CPTS/MSP, ~99€/mois, identifié 
   très tôt dans le projet). Recommandation : attendre des résultats 
   concrets de bêta avant d'aller demander ce partenariat — argument 
   plus solide qu'une idée sur papier. RETENU dans le plan, PAS 
   construit (seule des 9 pistes non lancée en code).

6. CONFIANCE BIDIRECTIONNELLE — indicateur de fiabilité côté CANDIDAT 
   (taux d'engagements honorés), symétrique à la piste 2. Les cabinets 
   craignent aussi les désistements de dernière minute.

7. ALERTE INSTANTANÉE DE CORRESPONDANCE — notification immédiate 
   quand une nouvelle annonce correspond aux zones/critères d'un 
   candidat, plutôt que d'attendre qu'il consulte le fil.

8. COMMUNAUTÉ DES REMPLAÇANTS GUADELOUPE — espace léger d'échange 
   entre pairs ayant déjà fait une mission ici, indépendant d'un 
   match précis. Transforme Soignect d'un outil transactionnel en 
   communauté avec effet de réseau.

9. CHECKLIST "PREMIER REMPLACEMENT EN GUADELOUPE" — spécificités 
   locales de pratique, démarches administratives. Travail de CONTENU 
   d'abord (rédaction par Jean-Charles).

DÉCISION DU 24/07 : gel levé consciemment pour les pistes 1-4 et 
6-9 (8 features), prompts rédigés pour toutes. Seule la piste 5 
(CPTS) reste en attente d'une vraie démarche institutionnelle.
```

##### B. Vision multi-marque (nom variable par profession/région) — DIFFÉRÉE Phase 3+

```
Principe (23/07) : la plateforme reste techniquement unique (même 
backend), mais l'identité visuelle/nom varie selon deux axes :
- AXE PROFESSION : un nom différent par profession ciblée (kinés, 
  futurs médecins) plutôt qu'un seul nom générique pour tout le 
  monde. "Soignect" reste la marque ombrelle/technique.
- AXE RÉGION : branding spécifique Guadeloupe pour le lancement 
  (impression d'initiative locale), puis déclinaisons Martinique/
  Réunion (variations graphiques, même backend central).

Raison d'être : renforcer l'ancrage local perçu, cohérent avec la 
stratégie d'acquisition (crédibilité personnelle de Jean-Charles 
dans son réseau SNMKR/CPTS) — une marque qui "sent" le local 
convertit mieux qu'une plateforme anonyme nationale.

Complexité réelle à anticiper (pas un pur cosmétique) : mécanisme de 
détermination du branding à afficher (sous-domaine, paramètre URL, 
détection région), cohérence dans emails/PDF/OG, protection INPI des 
noms secondaires, cohérence de navigation entre régions/verticales.

STATUT (27/07) : chantier de fond hors scope de la bêta en cours, 
nécessite une vraie session de conception avant tout développement. 
DISTINCT de l'accent visuel léger Guadeloupe (palette tropicale + 
colibri, sans drapeau — celui-là a été construit, voir plus bas 
dans l'historique récent) et DISTINCT des pages d'entrée multiples 
adressées par cible (construites en partie, voir section dédiée) — 
ces deux derniers points sont des solutions plus légères au même 
besoin, choisies délibérément à la place du multi-marque complet.
```

##### C. Internationalisation (i18n) — DIFFÉRÉE Phase 3+

```
Principe (23/07) : beaucoup de jeunes kinés sont hispanophones, 
lusophones, germanophones, anglophones (mobilité européenne des 
professionnels de santé) — proposer des déclinaisons internationales 
de la plateforme.

Complexité réelle : traduction UI (infrastructure i18n à poser, 
next-intl ou équivalent) + POINT LÉGAL IMPORTANT — les templates de 
contrat (modèle CNOMK, droit français) doivent très probablement 
RESTER EN FRANÇAIS quelle que soit la langue de l'interface, avis 
juridique requis avant tout développement + formatage locale/SEO 
multilingue + coût de maintenance récurrent (chaque nouvelle feature 
à traduire dans toutes les langues actives).

STATUT : différée, à prioriser selon la demande réelle observée 
pendant la bêta (est-ce que des profils non-francophones se 
manifestent vraiment ?) plutôt que d'anticiper sans donnée.
```

##### D. Modèle de pricing à la carte (façon Physiorama/LeBonCoin) — QUESTION OUVERTE

```
Rappel : le "Boost ponctuel concept" (paliers Silver/Gold/Platinum) 
était déjà identifié très tôt dans le projet comme item v1.1+ 
différé, jamais tranché.

Raisonnement (23/07) : l'abonnement mensuel (39-79€/mois) peut être 
dissuasif pour un titulaire avec un besoin PONCTUEL (un seul 
remplacement à pourvoir) — un modèle à la carte (payer pour booster 
UNE annonce précise) correspond mieux à ce cas d'usage.

Piste non tranchée : les deux modèles pourraient coexister — 
abonnement pour usage régulier, paiement à la carte pour usage 
occasionnel (comme LeBonCoin le fait). Nécessiterait un flux Stripe 
one-off distinct de l'abonnement existant.

STATUT : pas d'urgence — freeAccessMode actif, aucune facturation 
réelle en cours. Bon moment pour trancher : au Sprint 3 (Conversion 
& Activation), quand le palier 1 sera en vue. LIÉ au point E ci-dessous.
```

##### E. Le palier 1 doit-il intégrer un seuil côté remplaçants, pas seulement les cabinets ? — QUESTION OUVERTE

```
Palier 1 actuel = 46 cabinets actifs (seuil de déclenchement de la 
facturation, freeAccessMode désactivé à ce seuil).

Tension identifiée (23/07) : ce seuil ne compte que les cabinets 
(côté payant = revenu potentiel), mais un cabinet qui paie sans 
jamais trouver de remplaçant churn immédiatement — la valeur réelle 
dépend de la liquidité côté candidats, pas du nombre de cabinets.

Métrique candidate déjà existante mais non connectée au palier 1 : 
le plan de passation fixe une cible d'amorçage de 15-20 remplaçants/
assistants actifs (Sprint 1, volet acquisition) — vit séparément du 
déclenchement facturation aujourd'hui.

Piste suggérée, non tranchée : palier 1 = condition DOUBLE ("46 
cabinets ET 15-20 remplaçants/assistants actifs") plutôt qu'un seul 
chiffre — garantit que la facturation ne démarre que si les cabinets 
payants ont une vraie chance de trouver quelqu'un.

STATUT : à trancher au même moment que le point D (pricing), 
probablement Sprint 3.
```

##### F. Autres idées marketing capturées (différées, moins prioritaires)

```
- Archivage des contrats dans un espace dédié par compte (au-delà du 
  simple lien depuis la timeline) — Phase 3+
- Formulaire "1 pour 1" zones non prioritaires (transfert de 
  conventionnement) — interlocuteur confirmé CPAM (pas CDO, erreur 
  initiale corrigée), délai de 2 ans pour désigner un successeur. 
  Nécessite avis juridique avant automatisation. Emails RPS 
  confirmés pour DOM-TOM (rps@cgss-guadeloupe.fr, 
  rps@css-mayotte.fr) mais métropole utilise des formulaires web 
  (Dépot'doc), pas un email uniforme — complexité technique 
  supplémentaire si extension au-delà de la Guadeloupe.
```

---

### SECTION 218 — UN PASS S'ANNULE (01/09)

#### Le seul choix irréversible du produit

Une annonce passée affichait « Annonce passée / Vous avez passé cette annonce » et un bouton
« Fermer ». Rien d'autre. Le geste opposé, lui, se défait depuis « Vos choix » (MatchTray,
« Retirer ce choix ») — mais le pass, qui est le plus facile à faire par accident, ne se
rattrapait nulle part.

#### L'API n'avait besoin de rien

`DELETE /api/swipe?missionId=` fait un `deleteMany({ swiperId, swipedMissionId })` — **sans
regarder la direction de la ligne supprimée**. Un pass s'annulait donc déjà par le chemin exact
de l'intérêt ; il manquait uniquement le bouton. Aucune route n'a été modifiée.

#### Trois fichiers

`MissionDetailSheet.tsx` porte le bouton **« Annuler ce choix »** dans la branche
`swipeDirection === "LEFT"`, avec la même phrase de promesse que le MatchTray. La prop
`onUndoSwipe` est optionnelle : ouverte depuis le carrousel, la fiche n'a pas de choix à défaire.

`AnnoncesClient.tsx` remet `swipeDirection` à `null` **sans refermer la feuille** — refermer
aurait obligé à rouvrir l'annonce pour se prononcer.

`SwipeStack.tsx` reçoit une prop `refreshKey` et redemande le feed. Le feed est la seule autorité
sur ce qui est visible : on le REDEMANDE plutôt que de réinsérer la carte de mémoire, ce qui
inventerait un classement et raterait tout autre changement survenu entretemps.

#### Vérifié à l'écran, dans les deux sens (01/09)

Sur le compte `osteoguadeloupe@gmail.com` (Cabinet des ravines, TITULAIRE), serveur de dev, sur
des annonces réellement passées — aucune donnée de test fabriquée.

| Étape | Observé |
|---|---|
| Fiche d'une annonce passée | « Annonce passée » + bouton « Annuler ce choix » + la phrase de promesse |
| Clic | état intermédiaire « Annulation… », bouton désactivé |
| Après | la feuille revient à « VOTRE DÉCISION / Passer / Intéressé », **sans se refermer** |
| Base | la ligne `Swipe` a disparu (5 pass → 4) |
| Re-clic sur « Passer » | retour à « Annonce passée », ligne `LEFT` recréée |
| Feed (annonce de la même zone) | passe de 1 à 2 entrées et **contient la cible** |
| Écran | la vue Liste affiche la deuxième annonce **sans rechargement de page** |

État d'origine restauré par le même chemin : 5 pass, 1 intérêt, les cinq mêmes annonces.

#### Deux constats laissés de côté

**Le « Retirer ce choix » existant ne recharge pas le feed.** Il retire la ligne du tray ; sa
promesse (« l'annonce redeviendra visible dans votre feed ») n'est donc tenue qu'au rechargement
suivant. `refreshKey` corrige ce défaut pour le nouveau chemin uniquement — l'ancien n'a pas été
rebranché, hors périmètre.

**L'état `RIGHT` de la même fiche n'a pas de bouton d'annulation non plus.** Ce cas est couvert
ailleurs (« Vos choix »), contrairement au pass ; l'asymétrie est assumée, pas subie.

#### DÉFAUT DÉCOUVERT PENDANT LA VÉRIFICATION — une session survit à la suppression du compte

Le navigateur portait un cookie visant `paulgide@gmail.com` : compte ET profil absents de la base.
Le jeton restait valide un mois de plus, et l'application se comportait comme si quelqu'un était
connecté — `/annonces` répond 200, la barre de navigation s'affiche, et seul `/api/feed` trahit le
problème avec un `404 Profil introuvable`. Un état ni connecté ni déconnecté, que l'utilisateur ne
peut pas diagnostiquer.

Conséquence directe du JWT figé au sign-in. **Corrigé le 01/09 — voir section 219.**

---

### SECTION 251 — LE SIGNAL D'INTÉRÊT ATTEND QUE SON AUTEUR SOIT JOIGNABLE (15/09)

#### Le retour, et la mesure qui l'a tranché

Jean-Charles, en tant qu'utilisateur côté cabinet : « la majorité des notifications concernent des
candidats qui n'ont posé aucune disponibilité — cliquer ne mène nulle part ». Mesuré sur les 53
signaux du 3 au 15 septembre :

| Destinataires | Reçus | Sans publication | Taux |
|---|---|---|---|
| **Cabinets** | 32 | 19 | **59 %** |
| Candidats | 19 | 1 | **5 %** |
| *Global* | *53* | *20* | *38 %* |

Le global à 38 % aurait démenti le ressenti. **C'est l'asymétrie qui compte** : les 18 candidats
sans annonce swipent forcément des annonces de cabinets, donc toutes leurs impasses atterrissent du
côté payant. Jean-Charles était à 56 %, un autre cabinet à 88 %.

Concentration notable : les 20 impasses viennent de **6 personnes**, une seule en produit la moitié.

#### Le geste ne pouvait pas aboutir — structurellement

Le swipe réciproque est cherché parmi les annonces actives du swipeur :

```ts
myMissions = missions actives du swipeur
reciprocalMissionFilter = { swipedMissionId: { in: myMissions } }
```

Sans annonce, cette liste est vide et le filtre ne peut rien trouver. **Aucune mise en relation ne
peut se former.** Le verrou joue des deux côtés : le cabinet ne peut pas swiper cette personne non
plus, le fil étant construit sur des annonces.

Et la porte de sortie prévue n'en était pas une : la liste « Intéressés sans recherche » (section
206) n'affiche qu'un nom et une accroche — **aucun bouton, aucun contact**. Le cabinet apprenait
qu'on s'intéressait à lui et ne pouvait rien en faire.

#### La règle retenue : différer, pas supprimer

Décision de Jean-Charles parmi trois options. Le geste est conservé — le `Swipe` est enregistré
comme avant, rien n'est fermé au candidat. **Seule la notification attend** : elle part le jour où
il publie, c'est-à-dire le jour où le cabinet peut enfin agir.

Ce jour-là le message est plus fort qu'avant : la personne est désormais visible dans le fil, et
son intérêt est déjà acquis.

Les deux options écartées : exiger la publication avant de swiper (fidèle au principe fondateur,
mais un frein à l'entrée sur un vivier de 33 personnes), et ouvrir une action de contact depuis la
liste (entame le principe « pas de profils navigables »).

#### Deux points de conception

**Aucune trace n'est écrite quand on diffère.** `INTERET_SIGNALE` sert uniquement de déduplication
— vérifié, il n'est lu nulle part ailleurs. L'écrire sans notifier condamnerait le rattrapage : la
déduplication prendrait le signal pour déjà émis. Le geste reste horodaté dans `Swipe.createdAt`.

**Le type du profil est lu, pas reçu.** En mode couverture (section 153), un ASSISTANT publie une
annonce dont le propriétaire est le CABINET : un libellé passé par l'appelant aurait annoncé
« Un assistant » là où c'est un cabinet.

La règle vit dans `lib/interetSignale.ts`, appelée par la route de swipe **et** par celle de
publication. Une règle écrite deux fois finit par diverger — ce dépôt l'a payé quatre fois cette
quinzaine.

#### Signaler à nouveau son intérêt depuis une fiche déjà choisie (16/09)

Signalé le 13/09 : sur la fiche détaillée d'un profil déjà retenu (« Vos choix »), le seul geste
proposé était **« Retirer ce choix »**. Une fois l'intérêt signalé, il ne restait qu'à se dédire.

##### Le mot : « relance » est proscrit du produit

La fonctionnalité a d'abord été livrée sous le nom de **relance**, et JC l'a écarté le 16/09 :
*« c'est agressif »*. Il a raison, et la raison se nomme — en français, « relance » appartient au
registre du **recouvrement** (relance de paiement, relance commerciale). Le mot fait du
destinataire quelqu'un qu'on poursuit. Soignect met en relation des confrères qui vont travailler
ensemble ; le vocabulaire doit être celui d'un intérêt qui dure, pas d'une créance.

| Proscrit | Retenu |
|---|---|
| « X vous relance au sujet de … » | « X **s'intéresse toujours** à … » |
| « Relancer mon intérêt » | « **Signaler à nouveau** mon intérêt » |
| « Relance envoyée » | « Votre intérêt a été **signalé à nouveau** » |
| « À relancer » *(suivi Planning)* | « **À recontacter** » |

**La règle va jusqu'aux identifiants.** `DELAI_NOUVEAU_SIGNAL_MS`, `etatNouveauSignal`,
`nouveauSignal`, et la route `POST /api/missions/[id]/interet` — pas `/relance`. Un mot laissé dans
le code revient dans l'interface à la première relecture distraite, et une URL se lit, se copie
dans un ticket, apparaît dans les logs. La seule occurrence conservée est celle des commentaires
qui **expliquent** l'interdiction, dans `lib/interetSignale.ts`.

Deux endroits gardent le mot, sciemment : les sections de cette spec qui **racontent** des épisodes
passés (les rappels de publication du 07/09, par exemple) — les réécrire falsifierait le compte
rendu de ce qui s'appelait alors ainsi — et la clé `A_RELANCER` stockée en base sur les suivis
existants, dont seul le libellé affiché a changé : la renommer demanderait une migration pour un
mot que personne ne lit.

##### Ce que ce geste n'ouvre pas

**Le contact direct reste impossible, et ce n'est pas un réglage d'écran.** `Message.matchId` est
requis et lié à `Match` : tant que la réciprocité n'existe pas, il n'y a littéralement aucune ligne
où écrire un message. La règle est dans le schéma, pas dans l'interface — l'y contourner aurait
demandé un modèle de données différent, pas un bouton.

Le geste **réémet donc le seul signal non réciproque du produit** — celui qui part déjà au swipe
— et laisse au destinataire exactement la même décision qu'avant. Écarté pour la même raison qu'en
section 224 : ouvrir une action de contact depuis la liste entame le principe « pas de profils
navigables ».

##### Un signal par semaine et par annonce

Le signal est un email plus une notification chez quelqu'un qui n'a rien demandé. Sans borne,
le bouton se cliquerait deux fois par jour, et le côté payant — celui qui
absorbait 59 % de signaux sans issue avant le report du 15/09 — le paierait le premier.
`DELAI_NOUVEAU_SIGNAL_MS` = 7 jours. Sans ce geste, la déduplication reste **permanente** : un couple
(annonce, visiteur) ne produit qu'un signal, pour toujours.

**Le second signal se distingue du premier**, dans la notification comme dans l'objet de l'email :
« s'intéresse **toujours** à votre annonce », et non la répétition mot pour mot de « s'intéresse à
votre annonce ». Répéter à l'identique aurait laissé croire à un **second** visiteur là où c'est le
même qui revient — le destinataire aurait décidé sur une fausse idée du nombre de personnes
intéressées.

##### Quatre refus, tous nommés à l'écran

`etatNouveauSignal()` est une fonction **pure**, sans requête, appelée par deux endroits : le fil
« Vos choix », qui connaît ces faits en masse pour cinquante fiches, et la route d'intérêt, qui les
relit pour une seule. Leur imposer une forme de requête commune aurait produit cinquante requêtes
unitaires ; leur laisser chacun sa règle aurait produit la divergence habituelle.

| Raison | Ce que la fiche affiche |
|---|---|
| `deja_en_relation` | rien — le pied de fiche est celui du match, avec le chat |
| `annonce_inactive` | « Cette annonce ne recrute plus — un nouveau signal n'arriverait nulle part. » |
| `sans_recherche` | l'intérêt est enregistré mais transmis à personne, avec un lien « Publier ma recherche → » |
| `trop_tot` | « Vous pourrez le signaler à nouveau à partir du <date> » |

Le bouton n'est **jamais grisé en silence** : chaque impossibilité dit laquelle des quatre raisons
s'applique, et mène au geste qui la lève quand il y en a un.

##### La route ne croit rien de l'écran

`POST /api/missions/[id]/interet` relit les quatre faits et rappelle `etatNouveauSignal` — un état
d'écran n'est pas une autorisation. Elle exige en outre un **swipe RIGHT existant** : sans lui,
une URL forgée aurait permis de notifier n'importe quelle annonce sans jamais passer par le fil.
Et elle **attend** l'envoi au lieu du fire-and-forget du swipe : l'écran annonce « intérêt signalé
à nouveau », il ne doit pas l'annoncer avant de le savoir.

##### Vérifié à l'écran le 16/09

Sur un compte réel portant 8 choix (5 `ok`, 2 `deja_en_relation`, 1 `trop_tot`) :

```
fiche « trop tôt »      « Intérêt déjà signalé. Vous pourrez le signaler à nouveau à partir du … »
fiche « ok »            bouton « Signaler à nouveau mon intérêt » affiché
POST trop_tot        →  409 {raison:"trop_tot", prochaineLe:"2026-09-19T10:09:07.912Z"}
POST deja_en_relation → 409 {raison:"deja_en_relation"}
POST annonce jamais swipée → 403 « Aucun intérêt signalé sur cette annonce »
POST annonce inexistante   → 404
```

##### L'envoi, exercé en production le 16/09

L'envoi ne pouvait pas être vérifié en local : `RESEND_API_KEY` y est absent, et `sendEmail` ne
lève pas — l'email serait silencieusement resté à quai. Il a donc été fait sur `soignect.fr`, après
déploiement, vers une destinataire **choisie par JC** (Calista Camacaris, score 81) : ce geste
est un geste produit qui touche une vraie personne, pas une donnée de test.

```
écran                    « ✓ Votre intérêt a été signalé à nouveau. … dans une semaine. »
TraceEvent               2026-09-16T21:20:42.680Z   (le précédent datait du 09/09)
Notification             2026-09-16T21:20:43.119Z
  → « Un cabinet VOUS RELANCE au sujet de votre disponibilité … »   (et non « s'intéresse à »)
délai désormais actif    fil et route concordent : trop_tot, prochaineLe 2026-09-23T21:20:42Z
logs Vercel              POST /api/missions/<id>/… → 200, puis 409 sur la seconde tentative
                         0 Warning · 0 Error sur la fenêtre → aucun « [email] refus Resend »
tableau de bord Resend   calista.camacaris@gmail.com · statut DELIVERED
  → objet effectivement parti ce jour-là, dans l'ancienne formulation, corrigée depuis (voir
    « Le mot » ci-dessus). Un seul email est concerné.
```

**Les trois sources disent des choses différentes, et il faut les distinguer.** Les logs Vercel
prouvent que Resend n'a pas *refusé* ; seul le tableau de bord Resend porte la *remise*. Conclure
de l'absence d'erreur applicative qu'un email est arrivé serait le même raccourci que celui du
10/09 sur le déploiement — `sendEmail` ne lève pas, et un bounce survient après la réponse de
l'API, sans laisser la moindre trace côté produit.

**Déploiement sondé par le comportement, pas par une empreinte de build** : `POST` non authentifié
sur la route → 401 (route servie), contre 404 sur une route absente. L'erreur
du 10/09 — annoncer non déployé un commit en ligne depuis 23 minutes — venait d'avoir comparé des
hachages de chunks, que Vercel ne reproduit pas à l'identique.

⚠️ **Une lecture prématurée à noter comme méthode.** La première vérification en base, lancée
quelques secondes après le clic, n'a PAS vu la notification et m'a fait conclure trop vite à un
défaut : le pooler servait un instantané antérieur. La relecture l'a trouvée, horodatée 400 ms
après la trace. Sur une base derrière un pooler, une absence lue à chaud n'est pas une absence.

#### Vérifié par exécution réelle des deux routes

```
ÉTAPE 1  le candidat swipe deux annonces, sans rien avoir publié
         swipes enregistrés  2
         traces              0
         notifications       0

ÉTAPE 2  le candidat publie enfin
         publication         HTTP 201
         traces              2
         notifications       2   « Un remplaçant s'intéresse à votre annonce … »
```

#### Un faux négatif de mon instrument, le sixième

Le rattrapage a d'abord paru ne rien produire : mon comptage lisait `traces=0` cinq secondes après
la publication. Les traces existaient. `createNotification` et le rattrapage lui-même sont en
fire-and-forget, et ma mesure tombait avant leur achèvement — le même piège que le 03/09, où un
`process.exit` avait tué le travail différé. **Une mesure prise juste après un appel
fire-and-forget ne mesure rien.**

---

### SECTION 250 — LE FORMULAIRE ACCEPTAIT DES PÉRIODES DÉJÀ PASSÉES (15/09)

#### La cause en amont, trouvée en nettoyant ses effets

Les deux dernières annonces périmées du cabinet ont été dépubliées le 14/09. En les examinant, un
fait s'est imposé : **leurs dates étaient fausses dès la saisie**, pas simplement devenues
obsolètes.

| Annonce | Créée le | Période saisie | Écart |
|---|---|---|---|
| « Semaine du 31/08 au 05/09 » | 26/08/**2026** | 31/08 → 05/09/**2025** | un an dans le passé |
| « ambiance chaleureuse et conviviale » | 10/09/**2026** | 10/12/**2025** → 02/01/2026 | neuf mois |

Le formulaire les a acceptées sans rien dire. Elles ont recueilli **25 et 10 marques d'intérêt** de
candidats, pour des périodes révolues, sans jamais produire de mise en relation.

La cause n'est pas l'étourderie : un sélecteur de date propose l'année courante, et « 31 août »
saisi fin août 2026 pour la rentrée suivante tombe naturellement sur la mauvaise. Le titre de la
première le confirme — « Semaine du 31/08 au 05/09 », sans année.

#### On avertit, on ne bloque pas

Republier une annonce dont la période vient de s'achever est légitime : on corrige les dates
ensuite. Interdire forcerait à contourner ; dire suffit. Le texte nomme le piège — « **Vérifiez
l'année** » — parce que c'est là qu'il se trouve, pas dans le jour.

La date de **fin** prime quand elle existe : une période achevée est le cas qui compte. Un début
passé dont la fin est à venir décrit une annonce déjà en cours, ce qui est normal et ne mérite
aucun avertissement.

#### Un cas trouvé en exerçant la logique, pas en la relisant

Première version : toute valeur non vide était évaluée. Or `<input type="date">` rend des valeurs
**partielles pendant la frappe** — « 2025 » quand l'année est à moitié tapée. `new Date("2025T…")`
donne le 1er janvier, et l'avertissement surgissait au milieu d'une saisie encore valide.

Le prédicat exige désormais la forme complète `AAAA-MM-JJ`. Les dix cas passent :

```
✓ fin août 2025 (cas réel)          → avertit
✓ fin janvier 2026 (cas réel)       → avertit
✓ période à venir                   → silencieux
✓ début passé, fin à venir          → silencieux
✓ aujourd'hui même                  → silencieux
✓ champs vides                      → silencieux
✓ sans fin — début passé            → avertit
✓ sans fin — début à venir          → silencieux
✓ année seule, en cours de frappe   → silencieux
✓ jour + mois sans année            → silencieux
```

#### Vérifié à l'écran

Sur le formulaire réel : `31/08/2025` fait apparaître l'encart sous le champ, `01/03/2027` le fait
disparaître, une nouvelle date passée le ramène, un champ vidé le retire.

#### Une limite de mon instrument, la cinquième

Trois tentatives de frappe n'ont rien écrit dans le champ `type="date"`, alors que le clic le
focalisait bien — vérifié, `activeElement` était le bon élément. La saisie a dû passer par le
chemin que React écoute. **Le clic portait, la frappe non** : c'est une limite distincte de celle
du 10/09, où c'étaient les coordonnées qui étaient fausses.

---

### SECTION 249 — L'APERÇU DE PARTAGE MONTRAIT UNE DATE QUE LE SERVEUR NE SERVAIT PLUS (14/09)

#### Le diagnostic : ce n'était pas un bug Soignect

Signalé le 13/09, capture à l'appui : annonce modifiée pour démarrer le 5 octobre, aperçu WhatsApp
affichant encore « 1 octobre 2026 → 13 novembre 2026 ».

Vérifié à la source, à l'instant, en production :

```
og:description = « Remplacement · Pointe-Noire · 5 octobre 2026 → 13 novembre 2026 — sur Soignect »
Cache-Control (page)  private, no-cache, no-store, must-revalidate
X-Vercel-Cache        MISS
```

**Le serveur sert la bonne date.** L'image OG aussi — régénérée et relue : nouveau titre,
« oct. - nov. 2026 ». Ni cache applicatif, ni cache CDN.

C'est WhatsApp qui conserve l'aperçu scrapé au premier partage. Les plateformes indexent un lien
une fois et ne le revisitent pas ; rien, côté produit, ne les en empêche.

#### La parade : changer d'URL quand l'annonce change

Le lien de partage porte désormais `?maj=<updatedAt en secondes>`. Tant que l'annonce ne bouge pas,
le lien est stable et les partages s'accumulent sur la même entrée. Dès qu'elle est modifiée, c'est
une URL que la plateforme n'a jamais vue : elle la scrape, et l'aperçu est juste.

| Cas | Lien produit |
|---|---|
| Annonce inchangée | `/annonce/x?maj=1789297200` — stable |
| Après modification | `/annonce/x?maj=1789305501` — nouveau |
| `updatedAt` invalide | `/annonce/x` — repli nu, jamais `?maj=NaN` |

#### Les liens déjà partagés continuent de fonctionner

Vérifié en production sur trois formes — sans paramètre, avec un `maj` ancien, avec un `maj`
fantaisiste : **HTTP 200 et le même `og:title` pour les trois**. Le paramètre n'est lu nulle part,
ni par la page ni par la route d'image. Un ancien lien ouvre la même annonce ; il montre simplement
l'aperçu figé au moment où il a été scrapé — ce qui est déjà le cas aujourd'hui.

#### Une règle recopiée à huit endroits

`/annonce/${id}` était construit à la main dans huit fichiers. Tout passe désormais par
`cheminPartageAnnonce()`.

`updatedAt` y est **requis et non optionnel** : rendu facultatif, il aurait été omis au premier
appel pressé et le lien serait retombé en silence sur un aperçu périmé — le défaut même qu'on
corrige. Le compilateur a d'ailleurs listé les cinq types et les quatre requêtes auxquels le champ
manquait ; aucun n'aurait été trouvé à la relecture.

#### Ce que ça ne résout pas, et pourquoi on n'y touche pas

Facebook, contrairement à WhatsApp, suit `og:url` : il rattachera `/annonce/x?maj=…` à l'URL
canonique et pourra resservir son cache. Mettre le paramètre dans `og:url` le forcerait à rescanner
— mais déferait la décision de la section 158 : sans og:url canonique, Facebook comptait
« /annonce/x », « /annonce/x?fbclid=… » et le lien copié comme trois pages distinctes, sur la page
la plus partagée du produit. **On ne casse pas l'agrégation des partages pour rafraîchir un
aperçu** ; le rescan Facebook se demande par son propre outil de débogage.

#### Vérifié à l'écran

Bouton « copier le lien » sur une annonce réelle → presse-papier :
`…/annonce/cmu1arlqw0005leyskf63wmy1?maj=1789393630`, exactement l'horodatage de sa dernière
modification.

*(Note : l'annonce du signalement initial est devenue introuvable en cours de vérification — passée
en `CONFIRME` ce matin, donc retirée du public. Comportement voulu, sans rapport avec ce
correctif ; la vérification a été reprise sur une annonce encore en recherche.)*

---

### SECTION 248 — ANNULER UN CONTRAT AVANT LA SECONDE SIGNATURE (13/09)

#### L'impasse

Signalé le 12/09, cas réel : contrat transmis à Pauline Bouyrie avec de mauvaises dates,
Jean-Charles avait déjà signé sa part. En attente de l'autre signature, **aucune sortie** — ni
annulation, ni renvoi d'une version corrigée. Le produit obligeait à sortir de lui-même.

#### Les deux états n'ont rien en commun

Vérifié sur le contrat bloqué lui-même :

| | Signé d'UN côté | Signé des DEUX |
|---|---|---|
| `signature*Url` | un seul renseigné | les deux |
| `briqueStatus` des missions | `RECHERCHE` | `CONFIRME` |
| `matchedName` | `null` | rempli |
| Mise en relation | inchangée | passée à `CONFIRME` |
| **Facturation** | **rien** | `triggerBillingIfNeeded` + usage Stripe |

À un côté, il ne reste qu'une ligne de signature et un fichier. L'annulation est donc propre.

À deux, elle ne le serait pas : la seconde signature bascule le cabinet vers le payant et reporte
l'usage à Stripe. Rendre la main à ce stade voudrait dire rembourser, ou faire comme si de rien
n'était. **La route refuse en 409**, et renvoie vers l'avenant — la voie qui existe pour modifier un
contrat signé.

#### Ce que l'annulation ne touche pas

**`Match.status`.** Ce champ décrit la MISE EN RELATION — deux personnes se sont trouvées — et non
le contrat. Les confondre romprait la relation pour corriger une date. Vérifié après annulation :
`CONFIRME` intact.

**Les missions** non plus : à ce stade elles sont encore en `RECHERCHE`.

#### Les DEUX signatures sont effacées, pas seulement la sienne

Le contrat repart d'une page blanche. Laisser la signature d'en face sur un document dont les
termes vont changer reviendrait à lui faire signer autre chose que ce qu'elle a signé.

#### L'autre partie est prévenue, sans détour

Notification in-app **et** email : « ne signez pas la version précédente ». Elle a peut-être déjà le
PDF sous les yeux. Une annulation muette la laisserait signer un document qui n'engage plus
personne — ou constater sans explication que la signature d'en face a disparu.

Le motif est dit : la version précédente comportait une erreur, une version corrigée suivra.

#### Vérifié à l'écran, parcours complet

Couple de test reproduisant l'état bloqué, puis supprimé.

| Étape | Résultat |
|---|---|
| État initial | « Ma signature : Signée ✓ », bouton « Annuler ce contrat pour le corriger » présent |
| Après annulation | `titulaireSigned` passe à `false`, champs de dates modifiables, bouton disparu |
| Fichier de signature | effacé du bucket |
| Notification à l'autre partie | créée, au texte attendu |
| `Match.status` | `CONFIRME` — inchangé |
| Missions | `RECHERCHE`, `matchedName: null` — inchangées |
| Contrat signé des deux côtés | route **409**, bouton absent, bandeau « les termes ne sont plus modifiables » |

#### Un défaut de rendu attrapé au passage

Le texte d'aide affichait `n\\'est` — barre oblique comprise. Une chaîne échappée pour Python
recopiée telle quelle dans du JSX, où l'apostrophe n'a pas besoin d'échappement. Corrigé en
`&apos;`, et constaté à l'écran avant et après.

---

### SECTION 247 bis — L'AVERTISSEMENT NE TOUCHAIT PAS CEUX QUI EN AVAIENT BESOIN (13/09)

#### Trois défauts du correctif de la veille

**L'encart ne couvrait que les annonces NON rattachées.** Or les trois annonces périmées du
cabinet sont toutes attachées à un poste : l'encart n'en couvrait aucune. Les briques portaient le
⚠️ sans jamais dire quoi faire.

**Le ⚠️ s'affichait sur des OCCUPATIONS terminées.** Constaté à l'écran : les briques « Léa » et
« jp » le portaient, alors qu'elles décrivent une occupation achevée le 19/08 — `isActive: false`,
invisible des candidats, rien à corriger ni à dépublier. Un avertissement faux, et un avertissement
faux use les vrais. Le prédicat exige désormais `isActive && briqueStatus === "RECHERCHE"` — celui
qui existait déjà plus bas sous le nom `isAnnonceActive`.

**Et surtout : deux annonces sur trois étaient hors d'atteinte.**

| Annonce | Fin | Sur la frise |
|---|---|---|
| « Guadeloupe : remplaçant kiné… » | 02/01/2026 | brique de 150 px — ⚠️ visible |
| « …Semaine du 31/08 au 05/09 » | 05/09/2025 | brique de **33 px** — sous le seuil de 40 px, libellé masqué |
| « …3 semaines en équipe chaleureuse » | 17/01/2025 | **pas rendue** — hors fenêtre |

Une alerte posée sur la timeline ne peut pas couvrir ce cas : **plus une annonce est ancienne,
moins sa brique est visible** — alors que c'est précisément celle-là qui traîne dans le fil des
candidats. Poser l'encart dans « Gérer ce poste » ne suffisait pas non plus : ce panneau s'ouvre en
cliquant une brique, et deux d'entre elles n'étaient pas cliquables.

#### Un récapitulatif qui ne dépend d'aucune date

Une section « N annonces à mettre à jour » liste toutes les annonces périmées, postes et non
rattachées confondus, chacune avec son poste d'origine, l'encart et un bouton « Modifier cette
annonce ». Elle ne dépend ni de la largeur d'une brique ni de la fenêtre de la frise.

L'encart lui-même est extrait en un composant unique consommé aux trois endroits. Ce dépôt a déjà
payé quatre fois le prix d'une règle recopiée (236, 237, 238, 246) ; un texte d'avertissement
dupliqué finirait par diverger, et l'un des deux dirait ce que l'autre contredit.

`UnlinkedMission` charge désormais `isActive` au lieu de le déduire du `where` de la requête — une
valeur supposée depuis un filtre lointain survit mal à un changement de requête.

#### Vérifié à l'écran, sur les annonces réelles du cabinet

```
briques portant le ⚠️        1  (la seule annonce périmée réellement visible)
briques « Léa » et « jp »    propres — ce sont des occupations
section récapitulative       « 3 ANNONCES À METTRE À JOUR »
encarts rendus               3
boutons « Modifier »         3
```

Chaque ligne nomme son poste : « Jean-Charles DUBIEN », « Marion », « Léa ».

---

### SECTION 247 — LA BANDE MUETTE DISAIT VRAI, MAIS NE LE DISAIT PAS (12/09)

#### Le signalement, et ce qu'il recouvrait

Le 09/09 : « la bande de Marion n'affiche aucun texte d'annonce, juste son nom en vert, et cliquer
dessus ouvre une annonce non rattachée à un poste ». Soupçon d'un lien avec la correction manuelle
de son profil le 21/08, ou avec le bug de suppression de compte cabinet.

**Aucun des deux.** Le rattachement est intact : `linkedUserId` pointe bien vers son compte, et ses
deux annonces portent le bon `cabinetPostId`.

#### Pourquoi sa bande était muette — le comportement était juste

Chaque poste porte une brique d'**occupation** (`CONFIRME`, titrée du prénom) et des annonces de
**recrutement** (`RECHERCHE`). Toute la différence tenait à une date :

| Poste | Occupation | Fin |
|---|---|---|
| **Marion** | « Marion » | **aucune** → brique jusqu'au bord droit |
| Léa | « Léa » | 19/08/2026 |
| JP | « jp » | 19/08/2026 |

`departureDate ?? endDate ?? RANGE_END` : sans terme, la brique couvre toute la frise — voulu
depuis la section 57 (mode C, durée indéterminée). Le poste de Marion est simplement **occupé sans
terme connu**, quand ceux de Léa et JP se sont libérés et affichent donc leurs recrutements.

L'écran disait vrai. Il ne disait simplement pas ce qu'il voulait dire : un prénom vert, muet, sur
toute la largeur. La brique porte désormais « · sans date de fin » quand la place le permet, et
l'infobulle le dit toujours.

#### Ce que l'enquête a trouvé de plus grave

L'annonce active du poste de Marion a été **créée le 10/09 avec des dates du 10/12/2025 au
02/01/2026** — une période écoulée. Elle n'apparaît nulle part sur la frise, dont la fenêtre est à
venir.

Mais elle n'est pas seulement invisible : **le feed ne filtre pas sur les dates.**

```
5 annonces ACTIVES sur 38 ont une date de fin dépassée   (mesuré le 12/09)
  fin 2026-09-06   Cabinet la Palmeraie              « Remplacement »
  fin 2026-08-27   CABINET DE KINÉSITHÉRAPIE DE DAUBIN « Remplacement URGENT »
  fin 2026-01-02   Jean-Charles DUBIEN
  fin 2025-09-05   Jean-Charles DUBIEN
  fin 2025-01-17   Jean-Charles DUBIEN
```

**13 % du catalogue propose aux candidats une période déjà passée**, dont un « Remplacement
URGENT » terminé depuis trois semaines chez un cabinet réel.

Le seul qui puisse y remédier est l'auteur de l'annonce — encore faut-il qu'il le sache. La brique
porte un ⚠️ et la liste des annonces un encart nommant le problème et les deux issues : corriger
les dates, ou dépublier.

#### Le profil de Marion

Créé le 20/08 **comme cabinet**, corrigé en `ASSISTANT` le 21/08. Le type a suivi, pas le contenu :
le profil s'appelait encore « Cabinet Dubien », et son accroche est celle d'un recruteur — « Je
propose… un remplacement, présence d'une secrétaire ».

Nom corrigé en « Marion », le libellé que Jean-Charles avait lui-même donné au poste. **L'accroche
n'a pas été touchée** : c'est du texte qui décrit une offre, sur un profil qui devrait décrire une
personne. Le réécrire n'appartient qu'à elle. Sans annonce publiée, ce profil n'apparaît
aujourd'hui dans aucun fil — le texte est inerte, mais il ne le restera pas si elle publie.

#### Question ouverte, non tranchée

Faut-il **retirer du feed** les annonces dont la période est écoulée, ou se contenter d'avertir
leur auteur ? Avertir laisse une offre fausse en circulation ; filtrer fait disparaître l'annonce
d'un cabinet sans qu'il ait rien demandé. Ce lot ne fait qu'avertir.

---

### SECTION 246 — DEUX BROUILLONS INDISTINGUABLES (10/09)

#### Le signalement

Le 09/09 : « dates modifiées à l'écran, mais le PDF reprend celles de l'annonce initiale
(01/10/2026 → 31/12/2026) ». PDF joint. Traité comme une régression possible de la section 237,
vérifiée en détail la veille.

#### Ce n'était pas une régression

Reproduit sur la mise en relation exacte (Pauline Bouyrie), des deux côtés et dans les deux
environnements :

| Contrôle | Résultat |
|---|---|
| Route, 4 cas du lot 1 rejoués | identiques au 08/09 — saisie, effacement, 31 février, bornes inversées |
| Écran **en local** : frappe puis interception de la requête | `dateDebut=2026-11-15` transmis |
| Écran **en production** : même geste | `dateDebut=2026-11-15` transmis |
| Formulaire verrouillé ? | non — `bothSigned: false`, champ ni désactivé ni en lecture seule |
| Autre chemin appelant la route sans paramètres ? | aucun — tous les liens mènent à l'écran |

La chaîne écran → route → PDF honore la date saisie, partout.

#### Le vrai défaut : on ne pouvait pas distinguer deux brouillons

Le nom du fichier était **invariable** : `contrat-remplacement-brouillon.pdf`, à chaque génération,
quelles que soient les dates. Deux brouillons de la même mise en relation arrivaient donc dans le
dossier de téléchargement sous le même nom, le second suffixé « (1) » par le navigateur.

Et rien ne permettait de les départager : le PDF n'affiche qu'une **date** de génération, sans
heure. Deux brouillons produits le même jour sont identiques à l'œil.

Rouvrir le précédent donne **exactement** le symptôme décrit — un document aux dates d'origine,
alors que l'écran affichait bien la correction.

Ce n'est pas une erreur d'utilisateur : c'est le produit qui rendait la confusion possible, sur un
document destiné à la signature.

#### Le correctif

**Le nom du fichier porte la période.**

```
contrat-remplacement-2026-10-01_2026-12-31-brouillon.pdf
contrat-remplacement-2027-03-01_2027-06-30-brouillon.pdf
```

Deux périodes différentes, deux fichiers différents, visibles sans ouvrir. Sans dates, le nom reste
celui d'avant — il n'y a alors pas de période à annoncer.

**L'écran cesse de composer son propre nom.** Il en fabriquait un second, de forme différente et
sans les dates. Deux noms pour un même document, c'est la règle recopiée dont ce dépôt a déjà payé
le prix trois fois (sections 236, 237, 238). La route le compose, l'écran le lit dans
`Content-Disposition`.

#### Une leçon sur mon instrument, la quatrième

Au cours de cette enquête, j'ai cru un instant que la production refusait la saisie : ma frappe ne
changeait rien. C'était **mon clic** qui manquait le champ — j'avais calculé les coordonnées depuis
`getBoundingClientRect`, exprimé dans le repère de la fenêtre (1440 × 722), alors que l'outil de
clic travaille dans celui de la capture (1564 × 784). Un facteur d'échelle de 1,086.

C'est la même cause que les trois « faux négatifs » de la section 243. **Les coordonnées de clic se
lisent sur une capture, jamais d'un `getBoundingClientRect`.**

J'ai failli signaler un défaut de production inexistant.

---

### SECTION 245 — LA CONVERSATION N'ÉTAIT PAS PLEIN ÉCRAN (09/09)

#### La demande, et ce que le code disait déjà

Signalé le 08/09, capture à l'appui : « l'en-tête et la barre *Envoyer un contrat* défilent avec le
chat ». Demande : les fixer.

Or `ChatModal` les plaçait **déjà** hors de la zone défilante — conteneur `fixed inset-0` en
colonne, en-tête et barre en frères, seule la liste des messages en `overflow-y-auto`. Sur le
papier, il n'y avait rien à corriger. Ajouter un `sticky` aurait traité un symptôme dont la cause
était ailleurs.

#### La cause, mesurée à l'écran

Un ancêtre porte `animate-fade-up`, donc un `transform` non nul :

```
<div class="max-w-4xl mx-auto w-full px-4 py-6 animate-fade-up">   transform: matrix(1,0,0,1,0,0)
```

**Un ancêtre transformé devient le bloc conteneur de tout `position: fixed` descendant.** La modale
n'était donc pas fixée à la fenêtre : une boîte de **896 × 328 px** posée dans la page — mesurée —
alors que la fenêtre en fait 1440 × 722. La page défilait autour, emportant en-tête et barre.

C'est une règle CSS qu'aucune relecture du composant ne pouvait révéler : la cause vivait dans un
**autre fichier**, sur une classe d'animation sans rapport apparent.

#### Trois corrections, une par cause

**Portail vers `document.body`.** Rétablit un vrai `position: fixed`, hors de portée de toute
transformation d'ancêtre — présente ou future, ici ou ailleurs dans l'arbre. Retirer
`animate-fade-up` du conteneur aurait marché aujourd'hui et cassé au prochain ancêtre animé.

**`min-h-0` sur la zone des messages.** Sans lui, un enfant flex ne descend pas sous la taille de
son contenu (`min-height: auto` par défaut) : la liste pousserait le conteneur au lieu de défiler
dedans. C'est le motif déjà employé **quatre fois** dans `DisponibilitesBoard`, pour la même
structure colonne + zone défilante ; `ChatModal` ne l'avait pas.

**Verrou de défilement du fond.** Une surface plein écran par-dessus une page qui bouge encore est
ce qui donnait, en partie, l'impression que « tout défile ».

#### Vérifié à l'écran, conversation de 40 messages

```
parent de la modale         BODY                     (portail effectif)
modale                      y=0, h=722               fenêtre h=722
zone défilable              547 px pour 2832 px de contenu

défilement 1004 → 2285 px
en-tête                     y=0  avant  →  y=0  après     immobile
barre « Envoyer un contrat » y=65 avant  →  y=65 après     immobile
défilement du fond          hidden
```

L'en-tête et la barre ne bougent pas d'un pixel pendant que la liste parcourt 1 280 px.

---

### SECTION 244 — SUPPRIMER UN COMPTE EFFACE AUSSI SES FICHIERS (09/09)

#### Ce qui survivait à un effacement

La suppression de compte ne touchait **aucun fichier**. Elle effaçait les lignes — notes, messages,
mises en relation, missions, traces — puis le compte, et laissait derrière elle :

- la **photo de profil** et ses deux secondaires, dans le bucket `avatars`, qui est **public** ;
- la **signature manuscrite** apposée sur chacun de ses contrats, dans le bucket privé.

La photo restait donc accessible par son URL publique à qui l'avait vue une fois, indéfiniment
après l'effacement du compte.

C'est le raisonnement déjà écrit dans ce même fichier pour les `TraceEvent` — « elles survivraient
en silence en gardant l'identifiant d'une personne effacée. C'est ce qu'un droit à l'effacement
interdit » — appliqué à ce qu'il avait laissé de côté.

Repéré en livrant la signature conservée (section 242), qui posait la question pour les trois à la
fois. Le seul cas alors traité fut celui qu'introduisait cette section ; les deux autres sont
fermés ici.

#### Les chemins se relèvent AVANT la transaction

Le nom d'une photo est déterministe — `{profileId}.jpg`, `-s1`, `-s2`, toujours en `.jpg` puisque
la route d'upload fige l'extension. Il se reconstruit sans lire la base.

Celui d'une signature de contrat, non : il vit dans `Match.signature*Url`. Il est donc relevé
**avant** la transaction. Après, les matchs n'existent plus et les fichiers resteraient dans le
bucket sans que rien ne puisse plus les désigner.

**La signature de l'AUTRE partie part aussi.** Le contrat qu'elle signait disparaît ; une signature
manuscrite sans le document qu'elle engageait n'est plus une pièce, seulement une image d'écriture
personnelle conservée sans motif.

#### Le stockage ne bloque jamais une suppression

L'effacement des fichiers a lieu **après** la transaction et ne jette jamais. Un bucket
indisponible ne doit pas empêcher quelqu'un de supprimer son compte : les lignes effacées font
autorité, et un fichier orphelin dont plus aucun chemin ne mène à lui n'est plus atteignable par
le produit.

#### Vérifié par exécution réelle

Compte de test portant les six fichiers, puis `supprimerCompte()` appelée pour de bon :

```
AVANT    avatars     {id}.jpg / -s1.jpg / -s2.jpg          PRÉSENT (×3)
         signatures  profil/{id}.png                        PRÉSENT
         signatures  {match}/titulaire.png                   PRÉSENT
         signatures  {match}/remplacant.png                  PRÉSENT

APRÈS    les six                                            absent
```

---

### SECTION 243 — REPRENDRE LE TEXTE D'UNE ANNONCE PRÉCÉDENTE (08/09)

#### Ce qui existait

Le formulaire de publication a **deux** champs de texte libre selon le camp :

- `rawText` — le texte long, source de vérité dont les champs structurés sont extraits par l'IA.
  Affiché aux **cabinets** seulement ;
- `accroche` — l'accroche de la carte de swipe (`bioTinder`, `pitch` en repli), affichée à **tous**
  et qui EST le texte libre du candidat.

Aucune route ne listait les annonces du lecteur : `/api/missions` renvoie celles **des autres**
(camp opposé), et `active-check` ne renvoie que des identifiants. Nouvelle route nécessaire.

#### La garantie vit dans le `select`, pas dans l'écran

La consigne était de ne reprendre que le texte libre. Une annonce de l'an dernier porte des dates
périmées, une commune, un taux de rétrocession : les recopier en silence produirait une annonce
fausse que personne n'aurait relue.

`GET /api/missions/textes-precedents` **ne renvoie donc pas ces champs**. Pas « l'écran ne les
affiche pas » : ils ne sortent pas de la base. Une discipline d'affichage se perd au premier
refactor ; un `select` qui ne les contient pas rend l'erreur impossible à commettre. Même principe
que `stripMissionProfiles`.

`title` sort — mais pour **identifier** l'annonce dans la liste de choix, jamais pour être recopié.
Sans titre on ne saurait pas quel texte on reprend.

#### Ce que la route écarte

**Actives ou non**, délibérément : une annonce close est justement celle dont on veut reprendre le
texte pour republier. C'est le cas d'usage principal.

En revanche elle écarte ce qui n'est pas une annonce — les **absences** (`isSelfPresence`) et les
**marqueurs de calendrier privés** (`briqueStatus INDISPONIBLE`). Proposer « Congés » ferait passer
un blocage d'agenda pour une publication passée.

#### Remplacer puis annuler, plutôt que demander avant

Première version écrite avec `confirm()`. Vérification faite : le produit ne s'en sert que dans les
écrans **d'administration** — aucun écran utilisateur n'ouvre de boîte native.

Et ce formulaire a déjà son motif pour son seul autre geste destructif, la reformulation IA : il
remplace, puis propose d'annuler. On s'y aligne. Une question posée avant force à trancher sans
voir le résultat ; un retour arrière après coup laisse comparer.

Le retour arrière n'apparaît que s'il y avait quelque chose à perdre — sur un premier jet, champ
vide, il ferait du bruit pour rien.

#### Vérifié à l'écran

Profil de test avec une annonce passée **volontairement chargée de champs périmés** : Deshaies,
01/03/2024 → 30/04/2024, rétrocession 82 %, 6 mois minimum, CA 9 000 €, 4 demi-journées, logement
et véhicule. Plus une absence, qui ne devait pas apparaître.

| Contrôle | Résultat |
|---|---|
| Clés renvoyées par la route | `id`, `titre`, `creeeLe`, `rawText`, `accroche` — **aucun champ structuré** |
| Absence proposée dans la liste | non |
| Texte repris dans le champ | oui |
| Dates du formulaire après reprise | vides |
| Commune sélectionnée | aucune |
| Cases cochées | 0 |
| Champs numériques | vides |
| « 82 » ou « 9000 » présents sur la page | non |
| Annulation après reprise | brouillon restauré, bandeau disparu |

#### Trois faux négatifs de mon instrument

La bannière d'annulation a paru absente **trois fois**. À chaque fois la cause était mon test, pas
le produit : d'abord une injection JavaScript qui ne déclenchait pas le `onChange` de React, puis
deux clics qui manquaient la zone de texte — le champ restait vide, donc il n'y avait rien à
annuler.

Leçon consignée : **vérifier la condition de départ avant de conclure sur le résultat.** Trois
tentatives auraient été évitées par une lecture du champ avant d'agir.

---

### SECTION 242 — LA SIGNATURE SE CONSERVE, SUR CONSENTEMENT (08/09)

#### Ce qui se passait

La signature manuscrite était reprise en photo **à chaque contrat**. Le fichier vivait à
`{matchId}/{côté}.ext` dans le bucket privé `signatures`, et rien ne le rattachait à la personne :
`Profile` n'avait aucun champ pour ça. Migration nécessaire.

`photoUrl` existait, mais vit dans `avatars`, bucket **public** servant le feed. Y ranger une
signature manuscrite l'aurait rendue téléchargeable par son URL. Nouveau champ `Profile.signatureUrl`,
portant un **chemin dans le bucket privé**, jamais une URL publique.

#### La décision qui structure tout : on COPIE, on ne référence pas

Un contrat signé pointe vers **son propre fichier**, jamais vers celui du profil. Réutiliser
signifie donc dupliquer le fichier conservé à l'emplacement du match.

La différence n'est pas théorique. Si le match référençait le fichier de profil, refaire sa
signature en 2027 **changerait rétroactivement l'image apposée sur un contrat signé en 2026** —
en silence, sur un document engagé, et le PDF déjà téléchargé ne ressemblerait plus à celui
régénéré. Un contrat signé est figé : ce qui a été apposé reste apposé.

Coût : quelques dizaines de kilo-octets recopiés, une fois par signature.

#### Le consentement, et son retrait

La case « Enregistrer cette signature pour mes prochains contrats » est **décochée par défaut**.
Une signature manuscrite est une donnée personnelle ; un consentement pré-coché n'en est pas un.
Elle est posée **avant** le geste, pas après — on ne demande pas après coup l'autorisation de
garder ce qu'on a déjà gardé.

Elle se retire : `DELETE /api/profil/signature`, accessible depuis l'écran de contrat. **Route
séparée** de celle du match, parce que « effacer ma signature de ce contrat » et « ne plus
conserver ma signature » sont deux gestes de portée très différente et ne partagent pas un verbe.

Le retrait **ne touche pas les contrats déjà signés** — chacun porte sa copie. L'écran le dit.

La suppression de compte efface aussi le fichier conservé, après la transaction. Promettre de
garder une signature sans promettre de la détruire ne serait pas un consentement. *(À noter : le
stockage n'était jusqu'ici jamais nettoyé à la suppression — ni avatars, ni signatures de match.
Ce point reste ouvert pour ces deux-là.)*

#### Deux refus explicites

| Cas | Comportement |
|---|---|
| « Réutiliser » sans signature conservée | 422 — « prenez-la en photo » |
| Fichier conservé introuvable au moment de copier | 422 plutôt qu'une ligne pointant vers un fichier absent |

Le second compte : un `Match.signature*Url` pointant vers rien produirait un contrat qui **paraît
signé** et dont le PDF n'afficherait aucune signature.

À l'inverse, un échec de **conservation** ne fait pas échouer la signature : le contrat est valable,
la case pourra être recochée au contrat suivant. On ne casse pas un geste engageant pour une
commodité.

#### Vérifié à l'écran, sur le parcours complet

Couple de test à deux contrats, créé puis supprimé.

1. **Premier contrat** — case décochée par défaut sous le bouton de signature. Cochée, puis photo
   envoyée : `mineSigned: true`, `signatureEnregistree: true`.
2. **Second contrat** — l'écran propose « ✍️ Signer avec ma signature enregistrée », avec
   « Reprendre ma signature en photo » toujours accessible en dessous. Un clic : **« Ma signature —
   Signée ✓ »**, sans nouvelle photo.
3. **Trois fichiers distincts** en stockage, vérifiés un par un :
   ```
   profil/{profileId}.png                → 90 octets
   {contrat1}/titulaire.png              → 90 octets
   {contrat2}/titulaire.png              → 90 octets
   ```
4. **Retrait du consentement** — `signatureUrl` repasse à `null`, le fichier de profil est effacé,
   et **les deux contrats gardent leur signature intacte**.

---

### SECTION 241 — PLUS AUCUNE VALEUR N'ATTEINT LE PDF SANS PASSER PAR L'ÉCRAN (08/09) — lot 4 sur 4

#### L'inventaire, fait mécaniquement

Avant d'écrire une ligne, la liste exacte de ce qui restait invisible, obtenue en comparant les
paramètres **lus par la route** à ceux **envoyés par l'écran** :

```
LUS mais JAMAIS ENVOYÉS : 24 paramètres
```

Durées, préavis, non-concurrence et mentions administratives : leurs valeurs par défaut partaient
dans le document sans que personne ne les ait vues. Le même inventaire, rejoué après le lot,
renvoie **zéro** dans les deux sens — ni défaut invisible, ni levier dormant.

Quatre écarts apparents subsistaient au diff final ; les quatre ont été **vérifiés un par un** et
se sont révélés des artefacts de mon grep (envoi en abrégé d'objet, `params.set` sur plusieurs
lignes, lecture via une variable dans `periode.ts`). Mon instrument m'ayant déjà trompé trois fois
dans la journée, aucun n'a été écarté sur présomption.

#### Trois groupes repliés, mais jamais muets

La conception validée prévoyait des groupes repliables. Un groupe replié qui n'afficherait que son
titre **recréerait le défaut que ce lot ferme** : le préavis redeviendrait invisible.

L'en-tête porte donc toujours ses valeurs :

```
Durée et préavis            sans période d'essai · préavis 30 j
Non-concurrence             12 mois · contrepartie 25 % du salaire, versée mensuellement
Mentions administratives    5 sur 5 non renseignées — le contrat portera « à compléter »
```

Le troisième résumé **compte les champs restés vides**. Annoncer « tout est rempli » quand ce n'est
pas le cas serait le même mensonge d'écran que ceux corrigés aujourd'hui.

`<details>` natif plutôt qu'un état React : le repli reste utilisable au clavier et par un lecteur
d'écran sans qu'on ait à le réimplémenter.

#### Les derniers leviers dormants

Consignés au lot 3, fermés ici : `rayonKm` n'est lu ni par le remplacement infirmier entre
confrères ni par la collaboration infirmier ; `dureeAns` par aucun gabarit infirmier.

Et un troisième, **trouvé à l'écran seulement** : la case « Inclure une période d'essai de 3 mois »
s'affichait sur une collaboration infirmier. Ce gabarit ne lit pas `periodeEssai` — il a son propre
essai, en **mois**, désormais réglé juste en dessous dans « Durée et préavis ». Les deux
apparaissaient donc ensemble et **se contredisaient**. Vérifié : zéro lecture de `periodeEssai`
dans les gabarits infirmier.

#### Vérifié par la route et à l'écran

Cinq documents générés par la route réelle sur un couple de test (créé, puis supprimé) :

| Cas | Ce que le PDF imprime |
|---|---|
| CDI complet | `période d'essai fixée à 4 mois` · `préavis de 45 jours` · `durée de 18 mois` · `indemnité spéciale trimestrielle … égale à 33 %` |
| CDI, mentions | `URSSAF de Pointe-a-Pitre` · `AGIRC-ARRCO` · `Mutuelle Verif` · `Prevoyance Verif` |
| CDI sans essai | `Les parties ne conviennent d'aucune période d'essai. L'engagement est définitif dès la prise d'effet.` |
| Avec autorisation | `préavis de 12 jours` · `préavis de 21 jours` · `CPAM de Guadeloupe` |
| Entre confrères | `son propre cabinet sis Cabinet de Sainte-Anne` · `sollicitation … pendant une durée de six mois` |
| Collaboration | `durée de 18 mois, renouvelable 3 fois dans la limite … de 72 mois` · `Les 6 premiers mois … période d'essai` · `préavis de 21 jours` |

À l'écran, sur le CDI comme sur la collaboration infirmier : groupes repliés portant leurs valeurs,
ouverture au clic, et la mention légale disant enfin **« l'Ordre des infirmiers »** côté CNOI
(section 240 vérifiée de visu au passage).

#### UN DÉFAUT INTRODUIT PAR CE LOT, trouvé en vérifiant le déploiement

Les trois groupes ne concernent que le CDI et les modèles infirmier. Sur un contrat **kiné
libéral**, aucune de leurs conditions internes n'est vraie : le groupe « Durée et préavis »
s'affichait **vide** — pas de résumé, et un lien « Modifier » qui n'ouvrait rien.

C'est le cas **le plus courant** : quatre des six mises en relation réelles. Et c'est précisément
celui que je n'avais pas vérifié à l'écran — les deux que j'avais contrôlés, CDI et collaboration
infirmier, étaient justement les deux où le groupe avait du contenu.

Rien n'était perdu pour les gabarits kiné : leur préavis d'essai est porté par la case dédiée, leur
durée de non-installation est fixée par la loi et indiquée sous le rayon. Il n'y avait rien à
mettre dans ce groupe — il ne devait simplement pas exister. Chaque groupe, et la carte qui les
porte, ne sont désormais rendus que s'ils ont quelque chose à dire.

**Leçon, la quatrième de la journée sur le même thème** : vérifier deux écrans sur trois familles
de gabarits ne vérifie pas la troisième, surtout quand c'est la plus fréquente.

#### La série est close

Les quatre lots sont livrés. La règle tient dans les deux sens :

> Aucune valeur par défaut n'atteint le PDF sans que l'écran l'ait montrée.
> Aucun paramètre n'est transmis si le contrôle qui le règle n'est pas à l'écran.

---

### SECTION 240 — L'ÉCRAN NOMMAIT LE MAUVAIS ORDRE ET LE MAUVAIS ARTICLE (08/09)

#### Deux énoncés faux sur un écran juridique

Trouvés en vérifiant le lot 3 sur un contrat infirmier. L'écran de génération affichait, quelle
que soit la profession :

- « La durée est fixée à 2 ans par l'**art. R.4321-130** » — article du code de la santé publique
  propre aux **masseurs-kinésithérapeutes**. L'équivalent infirmier est **R.4312-87**, et il était
  déjà correctement transcrit dans le gabarit CNOI. Seule la coquille de l'écran restait kiné.
- « À faire valider par un avocat ou **l'Ordre des masseurs-kinésithérapeutes** » — sur un contrat
  relevant du Conseil national de l'ordre des infirmiers.

Ce ne sont pas des leviers dormants : ce sont des **affirmations fausses**, de la même famille que
tout ce que la section 237 a fermé.

#### Les PDF, eux, étaient justes

Le défaut est resté confiné à **un seul fichier** : `contrat/page.tsx`, une occurrence de chaque.
Chaque gabarit porte les références de son propre ordre — c'est en comparant les deux clauses de
non-installation que la bonne référence infirmier a été trouvée, déjà écrite depuis le 28/08.

#### `null` plutôt qu'une supposition

`ARTICLE_NON_INSTALLATION` et `LIBELLE_ORDRE` rejoignent `LIBELLE_NUMERO_ORDRE` dans
`lib/professions.ts`, typés `Record<Profession, …>` : ajouter une profession à l'enum casse la
compilation tant que son vocabulaire n'est pas écrit.

Pour les professions dont aucun gabarit n'est transcrit, l'article vaut **`null`** — je n'ai pas de
référence vérifiée, et **inventer un numéro d'article serait exactement le défaut qu'on corrige**.
L'écran omet alors la citation et n'énonce que la durée, qui, elle, est sûre : « La durée est fixée
à 2 ans par le code de la santé publique ».

La durée de deux ans, elle, est identique d'une profession à l'autre — vérifié sur les deux modèles
transcrits. Seul le numéro d'article change.

---

### SECTION 239 — UNE REDEVANCE DE 40 % PARTAIT SANS AVOIR ÉTÉ VUE (08/09) — lot 3 sur 4

#### Le défaut, et une erreur de ma part à corriger d'abord

À l'étape de conception, j'avais annoncé que le défaut de `reversementDirectPct` à 70 %
« inversait le sens de l'argent ». **C'était faux.** Dans le modèle de remplacement avec
autorisation, c'est le REMPLACÉ qui reverse au REMPLAÇANT — celui-ci n'étant pas installé, il ne
facture pas lui-même. 70 % y est une rétrocession parfaitement plausible. Je confondais deux
champs de sens opposés.

L'inversion existe bel et bien, mais ailleurs, et elle était pire que ce que j'annonçais.

#### `redevancePct` : un nom pour deux flux contraires

L'écran transmettait **systématiquement** `redevancePct`, y compris quand son curseur était
masqué. Sur un remplacement, l'écran affiche la rétrocession et cache la redevance — mais envoyait
quand même sa valeur par défaut, **40 %**.

Or le modèle de remplacement infirmier entre confrères lit ce même nom de paramètre. Le document
imprimait donc :

> Une redevance de **40 %** correspondant aux frais engagés pour le cabinet par le Remplacé est
> reversée par le Remplaçant au Remplacé.

Un taux jamais vu, jamais choisi, sur une clause où **l'Ordre constate un usage de 5 à 10 %** et
rappelle qu'au-delà une redevance s'apparente à un **partage d'honoraires, interdit par l'article
R.4312-30**.

| Modèle | Qui paie qui | Usage |
|---|---|---|
| Remplacement AVEC AUTORISATION | le remplacé **reverse au** remplaçant | taux élevés (rétrocession) |
| Remplacement ENTRE CONFRÈRES | le remplaçant installé **verse au** remplacé | 5 à 10 % (frais de cabinet) |

Deux sens opposés ne peuvent pas partager un nom de paramètre. Le gabarit entre confrères lit
désormais `redevanceCabinetPct`, distinct. Un client qui ne l'envoie pas retombe sur 5 % — le
comportement sûr.

#### La règle symétrique : rien ne part qui n'ait été montré

Le lot 2 avait posé qu'aucune valeur par défaut n'atteint le PDF sans avoir été affichée. Ce lot
pose la réciproque : **un paramètre n'est transmis que si le contrôle qui le règle est à l'écran.**

Les conditions d'affichage sont désormais des variables nommées une fois (`montreRetrocession`,
`montreRedevance`), lues par le JSX **et** par `buildUrl`. Tant que la condition ne vivait que dans
le JSX, rien n'empêchait l'envoi d'un paramètre masqué — ce qui est exactement arrivé.

#### Ce que l'écran montre désormais

Un bloc « Honoraires et reversements », dont le contenu dépend du modèle retenu :

- **avec autorisation** : part reversée sur les honoraires directs et sur le tiers payant, chacune
  avec son délai en mois ;
- **entre confrères** : la redevance de frais de cabinet, curseur borné à 30 %, avec un
  avertissement explicite sur R.4312-30 **au-delà de 10 %** ;
- **collaboration** : jour de versement de la redevance et délai de reversement des forfaits.

Chaque variante est introduite par une phrase disant **dans quel sens circule l'argent**.

#### Leviers dormants retirés

`retrocessionPct` n'est lu par **aucun** gabarit infirmier — il n'y figure que dans des
commentaires mettant en garde contre cette confusion. Le curseur de rétrocession disparaît donc
côté infirmier, comme les modalités de paiement (`modePaiement`, `delaiPaiementJours`,
`modalitesLocaux`), qu'aucun modèle CNOI ne lit non plus.

**Restent dormants, et assumés comme tels jusqu'au lot 4** : `rayonKm` sur le remplacement entre
confrères et la collaboration infirmier, et `dureeAns` sur la collaboration infirmier. Ce sont des
clauses de non-concurrence, sujet du lot 4 — les écrire ici les aurait mêlées à un lot sur
l'argent.

#### Vérifié par rendu réel des documents

Les gabarits ont été appelés directement et les PDF produits relus au texte extrait :

| Document | Phrase imprimée |
|---|---|
| Avec autorisation | `le Remplacé lui en reversera 85 %, et ce dans un délai de 2 mois` |
| Avec autorisation, tiers payant | `le Remplacé lui en reversera 80 %, et ce dans un délai de 3 mois` |
| Entre confrères, défaut | `Une redevance de 5 %` |
| Entre confrères, saisie | `Une redevance de 8 %` |

#### Vérifié ensuite par la ROUTE et à l'ÉCRAN, sur un couple de test

Aucune mise en relation infirmier n'existait en base — les six existantes sont toutes kiné. Un
couple de test a donc été créé sur autorisation de Jean-Charles, avec deux mises en relation
(remplacement et collaboration) pour couvrir les trois gabarits, puis **supprimé aussitôt après**.
Écrit directement en base, jamais via les routes : ni publication Facebook, ni email, ni
notification. Annonces `isActive: false`, invisibles dans le feed — l'en-tête affichait « 0 annonce
active ». `passwordHash` invalide : aucune connexion par le formulaire n'était possible.

**Le test décisif** — rejouer l'ancien envoi de l'écran :

| Paramètres transmis | Ce que le PDF imprime |
|---|---|
| `redevancePct=40`, **sans** `redevanceCabinetPct` (ancien écran) | `Une redevance de 5 %` |
| `redevanceCabinetPct=8` **avec** `redevancePct=40` encore présent | `Une redevance de 8 %` |

La fuite est fermée des deux côtés : le paramètre générique n'est plus lu, et son absence retombe
sur la valeur sûre.

Les autres cas, générés par la route puis relus au texte extrait :

| Gabarit | Phrase imprimée |
|---|---|
| Avec autorisation | `le Remplacé lui en reversera 85 %, dans un délai de 2 mois` |
| Avec autorisation, tiers payant | `le Remplacé lui en reversera 80 %, dans un délai de 3 mois` |
| Collaboration | `une redevance d'un montant équivalant à 30 % de son chiffre` |
| Collaboration, forfaits | `dans un délai de 45 jours à compter de la perception du forfait` |
| Collaboration, versement | `avant le 15 du mois suivant` |

À l'écran, les trois gabarits ont été ouverts : le sélecteur de modèle propose les deux variantes
de remplacement avec leurs descriptions, le bloc « Honoraires et reversements » s'adapte au modèle
retenu, et **l'avertissement R.4312-30 apparaît bien dès que la redevance dépasse 10 %** (constaté
à 14 %). Le curseur de rétrocession et les modalités de paiement sont absents, comme voulu.

#### DEUX AFFIRMATIONS FAUSSES trouvées à l'écran, hors périmètre du lot

L'écran de contrat **infirmier** affiche deux textes codés en dur pour les kinésithérapeutes :

- sous le rayon : « La durée est fixée à 2 ans par l'**art. R.4321-130** » — article du code de la
  santé publique propre aux **masseurs-kinésithérapeutes** ;
- en mention légale : « À faire valider par un avocat ou **l'Ordre des masseurs-kinésithérapeutes**
  avant signature » — sur un contrat relevant du CNOI.

Ce ne sont pas des leviers dormants mais des **énoncés faux**, affichés à un infirmier sur un écran
juridique. Ils préexistaient au lot 3 et n'ont pas été corrigés dans le même geste. **À trancher
avec Jean-Charles.**

---

### SECTION 238 — L'ÉCRAN ET LE PDF NE DÉSIGNAIENT PAS LE MÊME CONTRAT (08/09)

#### Quatre mises en relation sur six se contredisaient

`contrat-info` et la route de génération répartissaient chacune le match en « titulaire » et
« candidat », puis en déduisaient le type de contrat — avec des opérandes différents :

```ts
contrat-info : match.missionA?.missionType ?? match.missionB?.missionType
génération   : missionTitulaire?.missionType ?? missionAutre?.missionType
```

L'ordre A/B vient de qui a été enregistré en premier. Il ne dit **rien** du rôle : sur les six
mises en relation existantes, `profileA` est le candidat dans quatre cas. L'écran lisait donc
l'annonce du candidat, la génération celle du recruteur, et les deux répondaient des types
différents dès que les annonces divergeaient.

**Mesuré après correction, sur la base réelle : 4 des 6 mises en relation étaient concernées.**

| Mise en relation | L'écran disait | Le PDF produisait |
|---|---|---|
| `cmtooqrd` | Remplacement | Assistanat |
| `cmt7cw8y` | Remplacement | Assistanat |
| `cmsvtawu` | Remplacement | Collaboration → **CDI** |
| `cmsvtatr` | Assistanat | Collaboration → **CDI** |

#### Ce que ça donnait à l'écran

Sur `cmsvtatr`, l'écran annonçait « Assistanat libéral » puis **« aucun modèle de contrat n'existe
pour ce type de mission »** — un refus. La route, elle, générait sans difficulté un contrat de
travail à durée indéterminée. **Le produit refusait à l'écran ce qu'il savait faire.**

#### Troisième occurrence du même motif

Une règle recopiée dans deux fichiers finit par diverger. C'est le troisième cas en deux semaines,
tous sur le même chemin contractuel :

| Section | Ce qui était recopié | Ce que ça a coûté |
|---|---|---|
| 236 | le `select` d'identité | `name` manquant → « Nom complet » réclamé sans écran pour le satisfaire |
| 237 | la dérivation des dates, **7 fois** | période choisie en silence, jamais montrée |
| **238** | le partage titulaire/candidat, **2 fois** | l'écran et le PDF désignaient deux contrats différents |

`lib/contrats/cotes.ts` porte désormais `cotesDuMatch()` et `typeDeMissionDuContrat()`. Les deux
routes les appellent. La période, le lieu de travail par défaut, le registre de gabarits et
`isSalariat` en découlent — tous alignés d'un coup, puisqu'ils partaient tous du même partage.

#### La règle retenue est celle du PDF

L'annonce du **titulaire** d'abord : c'est elle qui décrit le poste à pourvoir, donc le contrat à
établir. Celle du candidat dit ce qu'il cherche — utile au rapprochement, pas à qualifier
l'engagement. Aligner l'écran sur le PDF, et non l'inverse, était le seul sens possible : **c'est
le PDF qui est signé.**

Deux effets de bord alignés au passage, qui divergeaient pour la même raison :

- `isSalariat` valait `false` dans `contrat-info` quand aucun profil n'était `TITULAIRE`, alors que
  la génération partait quand même dans la branche salariée ;
- le registre de gabarits était interrogé avec `profileA.profession` au lieu de celle du titulaire.

#### Le titre de l'écran mentait aussi

`MissionType.COLLABORATION` désigne **deux engagements opposés** selon le camp du recruteur : une
collaboration libérale chez un cabinet, un **CDI** chez une structure employeuse — c'est ce que
déclare déjà `NATURE_PAR_MISSION`. L'écran titrait « Collaboration libérale » au-dessus d'un
formulaire produisant un contrat de travail dont la première ligne dit « CONTRAT DE TRAVAIL À DURÉE
INDÉTERMINÉE ». Un second jeu de libellés s'applique désormais en salariat.

#### Vérifié sur les six mises en relation réelles

Les deux routes exécutées côte à côte contre la base de production, pour chaque match :

```
cmsvtatr  annonce titulaire COLLABORATION | écran : COLLABORATION [KINE_SALARIAT_CDI]
          → PDF produit : contrat-travail-cdi-brouillon.pdf
          → première ligne du document : CONTRAT DE TRAVAIL À DURÉE INDÉTERMINÉE
```

**Les six concordent désormais.** Les trois `422` restants sont le garde d'identité contractuelle
(section 150), vérifié sans rapport avec ce correctif. Non-régression du remplacement kiné
confirmée : `cmto8a96` produit le même `contrat-remplacement-brouillon.pdf` qu'avant.

---

### SECTION 237 — LES DATES DU CONTRAT SE NÉGOCIENT (08/09) — lot 1 sur 4

#### Le contrat tranchait un désaccord sans le dire

Chaque partie publie son annonce avec ses propres dates. Elles ne coïncident presque jamais : sur
les **six mises en relation existantes au 08/09, les six** portaient des périodes différentes.

La route de génération retenait celle du titulaire, par un `??` recopié à l'identique dans les sept
gabarits. Le PDF sortait donc avec une période qu'une des deux parties n'avait **jamais vue ni
acceptée** — et l'écran de génération ne mentionnait pas les dates du tout : le mot « date »
n'apparaissait nulle part dans `contrat/page.tsx`.

Cas réel, mise en relation `cmto8a96` : l'annonce du cabinet dit 01/10 → 31/12, celle du remplaçant
30/11 → 20/12. Le contrat imprimait `1er octobre 2026 → 31 décembre 2026`, sans un mot.

#### Sept copies d'une même règle

```ts
missionTitulaire?.startDate?.toISOString() ?? missionAutre?.startDate?.toISOString() ?? null
```

Écrite **sept fois**, une par branche de gabarit. C'est le motif exact qui avait fait perdre `name`
au `select` de la route de signature (section 236) : une liste recopiée est une liste qui divergera.

La règle vit désormais dans `lib/contrats/periode.ts`, et les **deux** routes la lisent —
génération et `contrat-info`. L'écran ne peut donc plus afficher une date que le PDF ne reprendrait
pas : c'est la même fonction qui les calcule.

#### Ce que l'écran montre

Un bloc « Période du contrat » en tête de formulaire, **toujours déplié** — c'est la clause que les
deux parties regardent en premier, et la seule que le document reprenait sans l'avoir montrée.

La date de fin n'apparaît que pour les gabarits qui la **consomment** : remplacement kiné et les
deux remplacements infirmier. L'assistanat, les collaborations et le CDI décrivent leur terme
autrement (durée en mois, durée indéterminée) — y proposer une date de fin offrirait un levier sans
effet sur le document, l'anti-motif du levier dormant.

Quand les deux annonces divergent, l'écran les affiche **toutes les deux** et indique sous chaque
champ d'où vient la valeur reprise (`d'après votre annonce` / `d'après l'annonce de X`). Il ne
choisit pas en silence.

#### L'annonce n'est jamais réécrite

Décision de Jean-Charles, tenue : ce qui est saisi vaut **pour ce contrat**. Une annonce dit ce que
son auteur cherche, un contrat ce qui a été convenu. Écrire l'un dans l'autre modifierait le feed et
les correspondances d'un tiers depuis un écran de génération de PDF.

#### Trois refus explicites

| Saisie | Comportement |
|---|---|
| Fin antérieure au début | **422** — pas d'inversion silencieuse des bornes |
| Date inexistante (31 février) | rejetée — `new Date` la décalerait au 3 mars sans rien dire |
| Champ vidé | « pas de date » assumé → `[date à compléter]` au PDF |

Ce dernier point impose une distinction que l'écran respecte : **paramètre absent ≠ paramètre
vide**. Absent, le repli d'annonce s'applique ; vide, l'utilisateur dit explicitement qu'il n'y a
pas de date. Les confondre rendrait impossible d'effacer une date héritée d'une annonce. L'écran
transmet donc toujours les deux paramètres, même vides.

#### Vérifié par génération réelle de PDF

Routes exécutées contre la base de production, texte extrait des documents produits (`pdftotext`) —
pas seulement l'écran de saisie :

| Cas | Phrase imprimée dans le PDF |
|---|---|
| Sans paramètre (remplacement kiné) | `débutera le 1er octobre 2026 et prendra fin le 31 décembre 2026` |
| Dates saisies | `débutera le 1er mars 2027 et prendra fin le 30 juin 2027` |
| Dates effacées | `débutera le [date à compléter] et prendra fin le [date à compléter]` |
| 31 février | `[date à compléter]` — pas de décalage au 3 mars |
| Fin avant début | HTTP 422 |

Même vérification sur la **branche salariée**, qui avait sa propre dérivation : `Il prend effet le
31 août 2026` sans paramètre, `le 1er mars 2027` avec. Non-régression confirmée des deux côtés.

---

### SECTION 237bis — LE CONTRAT DE TRAVAIL N'INVENTE PLUS SON SALAIRE (08/09) — lot 2 sur 4

#### « Une rémunération mensuelle brute de 0 euros »

Le défaut de `remunerationBrutMensuelle` valait `0`. Le gabarit ne le traitait pas comme un vide —
son composant `Val` ne remplace que la chaîne vide — et imprimait donc, mot pour mot :

> En contrepartie de son travail, le salarié percevra une rémunération mensuelle brute de 0 euros.

Une phrase grammaticalement correcte, juridiquement fausse, sur un document destiné à la signature.
**Constaté au PDF avant correction, pas déduit du code.**

`0` n'est pas une valeur plausible pour un salaire : c'est une valeur absente. Une valeur absente ne
se devine pas. Le champ n'a donc plus de défaut, et la route **refuse la génération** — y compris
celle du **brouillon** : son objet est la relecture avant signature, et laisser relire un salaire
inventé serait pire que de ne rien produire.

#### Le temps partiel imprimait une liste vide

`repartitionHoraire` était facultatif. Un temps partiel sans répartition produisait
« réparties comme suit : » suivi de **rien**. L'article L.3123-6 en fait une mention obligatoire :
la route refuse désormais ce cas, et l'écran l'annonce avant le clic plutôt que de laisser
découvrir un 422.

#### Ce que l'écran montre désormais

Bloc « Rémunération et temps de travail », affiché **pour le salariat seulement** : rémunération
brute (obligatoire, vide au départ), lieu de travail (repris de l'annonce), durée hebdomadaire
(35 h, art. L.3121-27), temps partiel avec son éditeur de répartition jour/début/fin et son plafond
d'heures complémentaires.

Les valeurs pré-remplies viennent de `lib/contrats/defauts.ts`, lu par **les deux routes** — même
dispositif que `periode.ts`. C'est ce qui rend vraie la règle posée par Jean-Charles : aucune valeur
par défaut n'atteint le PDF sans avoir été montrée à l'écran au moins une fois.

#### Les leviers dormants du CDI ont disparu

Un contrat de travail affichait jusqu'ici « Taux de rétrocession pour le remplaçant », « Redevance
versée au titulaire », le mode et le délai de paiement, les modalités de locaux et une case
« période d'essai de 3 mois ». **Le gabarit CDI ne lit aucun de ces paramètres.** Six réglages
visibles, manipulables, sans le moindre effet sur le document produit.

Ils ne sont plus rendus en salariat. La case d'essai libérale est booléenne quand le CDI attend un
nombre de mois (`periodeEssaiMois`) — c'est le lot 4 qui apportera la vraie.

#### Vérifié par génération réelle de PDF

| Cas | Résultat |
|---|---|
| Sans rémunération | HTTP 422 |
| `remunerationBrutMensuelle=0` | HTTP 422 |
| 2600 €, lieu saisi, 35 h | `rémunération mensuelle brute de 2600 euros`, `au cabinet situé Cabinet de Baie-Mahault`, `durée de travail hebdomadaire du salarié est de 35 heures` |
| Temps partiel sans répartition | HTTP 422 (art. L.3123-6) |
| Temps partiel 24 h, lundi 08:00-16:00 et mardi 09:00-17:00, 3 h complémentaires | les deux lignes imprimées, `dans la limite de 3 heures` |

Non-régression libérale confirmée : le remplacement kiné produit un PDF identique au lot 1, même
taille, mêmes phrases de dates et de paiement.

#### Trouvé À L'ÉCRAN, pas dans le code (08/09, production)

La vérification sur `soignect.fr` avec le compte de Jean-Charles a montré ce que ni la relecture ni
la génération de PDF n'avaient révélé : **la mention de provenance ne disparaissait jamais.**

Après avoir remplacé le début par une date saisie à la main, puis après l'avoir effacé, l'écran
continuait d'afficher « d'après votre annonce » sous un champ qu'aucune annonce ne portait.

La condition ne regardait que `divergent` — un état calculé au chargement, jamais la valeur courante
du champ. Une mention d'origine qui survit à la modification de ce qu'elle explique est une
affirmation fausse, et c'est précisément le défaut que cette section ferme.

Corrigé : la mention n'est rendue que **tant que le champ porte encore la valeur reprise**. Elle
s'efface dès la première frappe.

**Ce cas justifie à lui seul la vérification à l'écran.** Le PDF était juste dans les cinq cas
testés, le build passait, les types aussi — et l'écran affirmait quand même quelque chose de faux.

#### Ce qui a été constaté de visu, et qui tient

Sur la mise en relation `cmto8a96` en production, compte `jcdubien@gmail.com` :

- bloc « Période du contrat » en tête de formulaire, déplié, `01/10/2026` et `31/12/2026`
  pré-remplis ;
- bandeau de divergence nommant les deux annonces : « Votre annonce : du 1er octobre 2026 au
  31 décembre 2026 » / « Annonce de Pauline Bouyrie : du 30 novembre 2026 au 20 décembre 2026 » ;
- champs modifiables, et avertissement « Aucune date de début n'est indiquée » dès que le champ
  devient incomplet ;
- clauses libérales bien présentes (rayon, rétrocession 75 %, mode de paiement, période d'essai) ;
- déploiement confirmé AVANT lecture de l'écran, en vérifiant que `contrat-info` renvoie bien
  `periode`, `jeSuisTitulaire` et `defautsSalarie` — pousser n'est pas déployer.

#### Ce qui n'a PAS été vu

**L'écran salarié (lot 2) n'a jamais été affiché.** Les deux seules mises en relation salariées
appartiennent à des utilisateurs réels (`sgr38@hotmail.fr`, `julienmorisot66@gmail.com`) : se
connecter avec leur compte n'était pas envisageable. Le bloc « Rémunération et temps de travail »,
le retrait des six leviers dormants et le libellé « Contrat à durée indéterminée » ne sont donc
prouvés que par la génération de PDF et le typage — pas par le rendu.

#### Reste des lots

**Lots 3 et 4 en attente** — taux de reversement infirmier, préavis et non-concurrence — sur
décision de Jean-Charles le 08/09 : sans urgence tant que la phase 2 infirmier n'est pas ouverte au
public.

---

### SECTION 236 — LE CONTRAT RÉCLAMAIT UN CHAMP QU'IL N'AVAIT PAS CHARGÉ (06/09)

#### Le champ existait, et il était rempli

Signalé avec captures : l'écran de signature réclame « Nom complet », introuvable dans `/compte`.

Le champ vérifié est `Profile.name` — **celui-là même que le formulaire intitule « Nom du
cabinet »**, et il était renseigné. Vérifié en base : **0 profil sur 36 n'a le nom vide.**

La cause est dans la requête, pas dans la donnée. La route de signature écrivait :

```ts
select: { id, titulaireKind, rpps, numeroOrdre, adresse, siret }   // `name` absent
```

`name` n'étant pas chargé valait `undefined`, et `missingContractFields` le déclarait manquant.
**Le blocage touchait donc TOUS les profils**, quel que soit leur contenu — pas certains.

Et il était sans issue : le message nommait « Nom complet », le formulaire affiche « Nom du
cabinet », et le champ était de toute façon déjà rempli. Aucune action de l'utilisateur ne pouvait
lever le blocage.

Il n'était visible que depuis peu : `enforceContractProfile` était encore à `false` (avertissement
seul) lors de l'écriture de cette garde ; il est passé à `true` depuis.

#### La cause profonde : une liste de champs recopiée

`contrat-info` avait déjà un `IDENTITY_SELECT` partagé, **et il contenait `name`**. La route de
signature en avait une seconde copie, écrite à la main, qui l'avait perdu.

La liste est désormais déclarée **une seule fois**, dans `lib/contractProfile.ts`, à côté de la
fonction qui la consomme — `CONTRACT_IDENTITY_SELECT`. Les deux routes la dérivent. Une liste de
champs recopiée est une liste qui divergera ; c'est la même cause que `fmtDateUTC` dupliqué sept
fois (section 220).

Aucune autre copie manuscrite ne subsiste : la seule autre requête qui sélectionne ces champs est
celle de `/compte`, qui charge `name` — vérifié.

#### Le libellé aussi était trompeur

`CONTRACT_FIELD_LABELS.name` disait « Nom complet ». Le formulaire intitule ce champ « Nom du
cabinet » ou « Votre nom » selon le camp. Même une fois la requête corrigée, un profil réellement
sans nom aurait été envoyé chercher un champ qui n'existe sous ce nom nulle part. Devenu « Nom ».

#### Vérifié par un avant/après réel

Sur une vraie mise en relation dont les deux parties sont complètes (Jean-Charles DUBIEN ↔ Pauline
Bouyrie), appel de la route **sans fichier** — ce qui échoue juste APRÈS le contrôle d'identité,
donc sans rien écrire :

| Version | Réponse |
|---|---|
| `select` bogué (rétabli temporairement) | **422** « Identité contractuelle incomplète … (Nom) » |
| `select` corrigé | **400** « Aucun fichier reçu » |

Le lien de cause est donc démontré, pas supposé : le contrôle d'identité passe, et seul le fichier
manquant arrête la requête.

---

### SECTION 235 — LA DIFFUSION FACEBOOK EST ANNONCÉE DANS LES CGU (06/09)

#### Le correctif de fond de la section 234

La case à cocher protégeait les candidats, mais **rien n'annonçait la diffusion** — vérifié le
06/09 : aucune occurrence de « Facebook » ni de « réseaux sociaux » dans les deux documents.

#### Format respecté, pas imposé

Les pages `/cgu` et `/confidentialite` ne contiennent pas de texte : elles lisent des **fichiers
Markdown à la racine** (`cgu-cgv.md`, `politique-confidentialite.md`) via `readLegalDoc`, rendus
par `MarkdownView`. Ce sont donc ces fichiers qui ont été modifiés, dans leur style existant —
sections `##` numérotées, phrases courtes, gras sur ce qui doit être lu.

Le modèle suivi est la section « Traitement par intelligence artificielle — **point d'attention** »
de la politique de confidentialité : une section dédiée, nommée, qui dit franchement ce qui se
passe. La clause Facebook reprend ce suffixe.

#### Où elle se trouve

| Document | Section | Renumérotation |
|---|---|---|
| CGU | **4. Diffusion de vos publications sur Facebook**, juste après « Description du service » | 4→5 … 10→11 |
| Confidentialité | **5. Diffusion publique sur Facebook — point d'attention**, juste après le point d'attention IA | 5→6 … 9→10 |

Aucun lien ni ancre ne référençait ces numéros — vérifié avant de renuméroter. Numérotation
contiguë constatée sur les pages rendues.

Deux compléments de cohérence : la **liste des finalités** (section 3 de la confidentialité) gagne
la diffusion, qui en est une — l'omettre y aurait laissé une liste incomplète. Et les **dates de
dernière mise à jour** passent au 06/09 : un document modifié qui garde son ancienne date se donne
pour inchangé.

#### Ce que la clause dit, et qui ne va pas de soi

Trois points qu'un texte de conformité aurait pu taire :

- **ce qui devient visible** — nom, secteur, dates — et pour qui : « y compris de personnes non
  inscrites sur Soignect » ;
- **l'indexation** : le contenu peut être repris par les moteurs de recherche ou des tiers, et
  Facebook lui applique ses propres règles ;
- **la limite du retrait** : « Supprimer votre annonce sur Soignect ne l'efface pas de Facebook
  automatiquement. » C'est vrai — l'implémentation de la section 234 publie, elle ne supprime
  jamais. Le taire aurait été promettre un effacement qui n'existe pas.

#### Vérifié

Pages rendues à **200**, titres contigus 1→11 et 1→10, et la clause lue à l'écran dans son rendu
Markdown réel.

#### Ce que cela ne règle pas

La clause **annonce** le retrait sur demande ; **aucun mécanisme ne le réalise**. Retirer un post
demande aujourd'hui une action manuelle sur la Page. Tant que le volume est nul, c'est tenable ;
une suppression déclenchée depuis le retrait de l'annonce reste à construire.

---

### SECTION 254 — L'IMAGE DE PARTAGE ÉTAIT TROIS FOIS ET DEMIE TROP LOURDE (16/09)

Signalé le 4 septembre : « aucune vignette lors du partage, WhatsApp Web **et** Facebook mobile ».
Resté ouvert onze jours faute de cause identifiée, trouvé le 15, corrigé le 16. C'est le seul
constat de l'audit qui touche l'**acquisition** : WhatsApp est le premier canal de diffusion du
produit en Guadeloupe, et chaque annonce y arrivait sans vignette.

#### Deux hypothèses fausses avant la bonne, toutes deux écartées par la mesure

**1. « La photo est trop fine. »** Le stockage sait servir une version réduite — 126 Ko deviennent
9 Ko. Gain sur le PNG produit : **17 %**. 901 Ko à 256 px de source, contre 1 066 Ko à pleine
résolution. Le PNG est reconstruit en 1200×630 quoi qu'il arrive, et l'agrandissement rend un
dégradé que cet encodeur paye de toute façon ~1,2 octet par pixel.

**2. « On met le gabarit à l'échelle avec `transform: scale`. »** Faux : le moteur l'ignore et
recadre simplement sur le quart supérieur gauche. **Troisième piège du même genre dans ce fichier**
après `objectPosition` et `WebkitLineClamp` — celui-ci se voyait à l'œil, les deux autres non. La
mesure de poids prise sur ce rendu cassé (94 Ko) était sans valeur : une image aux trois quarts
blanche se comprime admirablement.

#### Ce qui pèse, c'est le nombre de pixels

```
PNG produit                     1200×630 · RVBA 8 bits · 1,41 octet/pixel
même carte, source à 256 px     901 Ko          (−17 % seulement)
même générateur SANS photo      162 Ko          (dégradé + texte, 1200×630)
```

Le format n'est pas réglable : `next/og` n'émet **que** du PNG — vérifié dans `types.d.ts`, aucune
option de format ni de qualité. Un JPEG pèserait dix fois moins pour une photographie, il n'est pas
offert. Restait donc la dimension de sortie.

**600×315, et pas plus bas** : c'est le minimum documenté par Facebook pour une carte « grand
format ». En dessous, l'aperçu bascule en vignette carrée — on perdrait la vignette en voulant
l'alléger.

#### Le gabarit reste écrit en 1200×630

`px()` est le seul endroit qui connaît l'échelle. Diviser à la main les quarante tailles de police,
largeurs et espacements aurait fait dériver une composition réglée au pixel près — colonne de
sécurité de 600, césure du titre calculée sur une largeur de glyphe mesurée à 0,48 em. La
simulation de césure, elle, **reste en unités de gabarit** : le rapport police/largeur ne change
pas avec l'échelle, et la convertir ajouterait deux arrondis inutiles.

#### Un effet de bord, qui répare un défaut plus ancien

À taille réduite, les avances de glyphes sont arrondies au pixel entier : le texte occupe
proportionnellement **plus** de largeur, et un titre calculé pour deux lignes en sortait sur trois.
`LARGEUR_GLYPHE_EM` passe de 0,50 à 0,55.

En comparant au rendu d'avant pour vérifier qu'il s'agissait bien d'une régression, constat
inverse : **le défaut préexistait**. Le titre de `cmu1arlqw` sortait déjà sur trois lignes en
production, et le pied de page déjà sur deux. La garantie « titre sur 2 lignes max » était violée
avant cette correction ; elle tient maintenant, vérifiée sur le titre le plus long en base
(85 caractères).

#### Mesures, avant et après

```
AVANT   1 066 260 octets   4,8 s   ·   X-Vercel-Cache: MISS systématique
APRÈS     211 à 281 Ko     0,3 s   ·   X-Vercel-Cache: HIT dès le second appel

en production, quatre annonces :  280 789 · 246 090 · 211 407 · 210 862 octets
```

Le `Cache-Control` est le second levier : chaque scrape refaisait tout le travail. Un cache long ne
fige aucun aperçu périmé, puisqu'une annonce modifiée **change déjà d'URL de partage** (paramètre
`maj`, section 249) — le lien qui circule ensuite est une URL que le cache n'a jamais vue.

#### Ce qui n'a pas bougé, et pourquoi

Les images de partage de la racine et des trois pages d'atterrissage restent en 1200×630 : mesurées
à 162 Ko, elles sont déjà sous le seuil, et les toucher serait du risque sans gain.

**Marge honnête** : 211–281 Ko contre un seuil WhatsApp de ~300 Ko. C'est sous la barre, ce n'est
pas confortable. Le seul levier restant serait de ré-encoder le PNG en JPEG après génération, ce
qui demande une dépendance d'encodage (`sharp`) et se décide, plutôt que de se glisser dans un
correctif de performance.

#### SECTION 254 bis — le ré-encodage JPEG, et le retour à la pleine dimension (19/09)

Arbitré par JC : « ajoute la conversion JPEG pour une marge plus confortable ». `sharp` est donc
une dépendance directe, et la route laisse `next/og` produire son PNG puis le ré-encode
(`mozjpeg`, qualité 82).

##### Le gain qui compte n'est pas celui qu'on est allé chercher

Le poids demandé était acquis dès la première mesure — 47 à 77 Ko contre 211–281. Mais la
conséquence intéressante est ailleurs : **la sortie repasse en 1200×630**. Le 600×315 du 16/09
n'était pas un choix de conception, c'était la seule prise qu'on avait sur le poids d'un PNG. La
contrainte levée, garder la concession aurait été garder une cicatrice sans raison.

L'aller-retour a coûté **une constante** : le gabarit étant resté écrit en 1200×630 derrière
`px()`, il a suffi de remettre `ECHELLE` à 1. C'est précisément ce que cette indirection achetait.

Même raisonnement pour `LARGEUR_FOND`, remontée de 192 à 768 : la photo avait été étouffée pour
alléger un PNG, sur une hypothèse qui ne gagnait que 17 %. Elle ne sert plus qu'au délai de
téléchargement, et le fond redevient net.

##### Balayage de qualité, sur les quatre annonces de référence

```
qualité   72       78       82       88
poids     34-58    40-67    45-75    59-94   (Ko)
```

Tout passe très largement — même 88 reste à un tiers du seuil. **Le poids n'est donc plus le
critère de choix** : 82 est retenu pour la qualité d'image. Le commentaire que j'avais écrit
(« au-dessus, le gain de poids s'arrête ») était faux et a été corrigé : le poids continue de
monter, c'est la marge qui rend le choix indifférent.

##### Avant / après, mêmes quatre annonces, mesuré en production

| Annonce | PNG 1200×630 (04/09) | PNG 600×315 (16/09) | JPEG 1200×630 (19/09) |
|---|---|---|---|
| `cmu1arlqw` | 1 066 260 o | 280 789 o | **73 969 o** |
| `cmtssvi4f` | — | 211 407 o | **50 546 o** |
| `cmtu87g8q` | — | 246 090 o | **77 313 o** |
| `cmsjyzntb` | — | 210 862 o | **46 563 o** |

Délai : 4,8 s → 0,34 s. Dimension recommandée retrouvée, `og:image:type` passé à `image/jpeg`,
`og:image:width/height` à 1200×630.

##### Une vérification de déploiement qui n'en était pas une

`@img/sharp-linux-x64` est bien dans `package-lock.json` — vérifié avant de pousser, parce qu'un
binaire natif installé sur darwin-arm64 ne dit rien de ce que Vercel trouvera. C'est la seule
façon d'être sûr qu'une dépendance native ne casse pas le build en silence.

**Ce qui reste invérifiable de mon côté** : ce que WhatsApp affiche réellement. Aucun outil à ma
disposition ne le montre ; seul un partage depuis un téléphone tranche.

### SECTION 389 — /matches : LES CONVERSATIONS PAR PERSONNE (06/11)

**Constat (JC, 06/11)** : « ces conversations se perdent ». Trois causes, vérifiées sur son compte :
- une même personne est éclatée en plusieurs relations, une par couple d'annonces (jusqu'à 4 pour
  un même candidat) ;
- une relation déclinée part dans le groupe replié « Déclinées / Expirées » avec tous ses messages
  (17 dans un cas) ; un contrat signé des deux côtés quitte la liste (section 183) ;
- la colonne de l'écran principal lâche une relation après 7 jours sans échange (section 381).

**Vue par défaut : « Conversations »** — une carte par personne, triée par dernier message (ou
création de la relation), toutes relations confondues, signées et déclinées comprises. La carte
montre le dernier message, les non-lus cumulés, le nombre de relations et de messages, puis une
ligne par relation : l'annonce du recruteur (ce qui distingue les relations avec une même
personne), le statut (« contrat signé » prime), le nombre de messages, et un lien qui ouvre la
conversation (`/match/[id]?chat=1`, sans restriction de statut).

**Recherche** par nom ou titre d'annonce (`?q=`), insensible à la casse et aux accents, par
formulaire GET : sans JavaScript, et l'URL se partage ou se garde en favori.

**« Par statut »** (`?vue=statut`) garde l'ancienne présentation et ses actions (décliner,
contrat signé hors Soignect), qui n'ont pas leur place sur une ligne de conversation.

### SECTION 388 — LE REFUS POUR DOUBLON MÈNE À L'ANNONCE EXISTANTE (05/11, ROADMAP 63)

À la publication d'un remplacement sur un poste du Planning, `POST /api/missions` refuse (409) si
une annonce de remplacement en recherche couvre déjà une période qui chevauche. Le message disait
« Modifiez-la ou retirez-la » sans dire où ; `duplicateMissionId` était renvoyé mais pas lu.

La réponse porte désormais aussi `duplicateModifiable` (l'annonce appartient au demandeur). Une
annonce de poste appartient toujours au cabinet, même publiée par l'assistant rattaché :
- **le cabinet** voit « Modifier l'annonce existante → » (`/missions/create?editId=…`) ;
- **l'assistant rattaché**, qui ne peut pas la modifier, voit « Voir mes demandes de couverture → »
  (`/disponibilites`, où il peut la retirer).

Le lien est une navigation complète (`<a>`), pas un `Link` : le formulaire d'édition lit `editId`
à son montage, une navigation client sur la même route garderait l'état de la saisie en cours.
Le lien s'efface à la soumission suivante.

### SECTION 387 — LE RATTACHEMENT MANUEL ACCEPTE LES COMPTES REMPLAÇANT (05/11, ROADMAP 49)

**Le trou.** `POST /api/cabinet-posts/[id]/link` (Planning → « + Rattacher un compte assistant »)
n'acceptait qu'un profil `ASSISTANT`. Depuis la fusion des chercheurs de poste (29/10), toute
inscription crée un profil `REMPLACANT` : le rattachement manuel refusait donc tout compte créé
depuis, avec « Ce compte n'est pas un profil assistant ». Le rattachement automatique à la
signature (section 201) acceptait déjà les deux types ; l'invitation par email (section 187)
n'en filtre aucun.

**La règle, alignée sur la signature** : tout compte chercheur de poste (`REMPLACANT` ou
`ASSISTANT`) peut être rattaché. Le type décrit ce qu'on cherche, pas ce qu'on devient — il n'est
pas modifié. Un `TITULAIRE` reste refusé (422, « Ce compte est celui d'un cabinet ou d'un
établissement : il ne peut pas occuper un poste. ») : rattaché, le propriétaire d'un autre
cabinet deviendrait l'occupant de ce poste.

### SECTION 386 — CONSEIL DU JOUR (04/11, ROADMAP)

Demande du 21/09 (ROADMAP « Splash screen avec tip aléatoire »), choisie par JC le 04/11. Les 30
conseils rédigés alors n'ont jamais été versés au dépôt, et le « mode d'emploi » qu'ils devaient
lier n'existe pas : **24 conseils réécrits à partir du code** (`lib/conseils`), chacun vérifié sur
un écran existant au 04/11 — rien n'y affirme ce que le produit ne fait pas. Un conseil devenu
faux se retire là, c'est la seule liste.

- **Publics** : tous, candidat, recruteur (cabinet et établissement), cabinet seul (« Faire un
  contrat », fermé aux établissements), établissement seul. Plusieurs portent un lien vers l'écran
  concerné (/ecartes, /contrats, /matches, /compte, /planning, publier une disponibilité).
- **Quand** : une fois par jour, sur l'écran principal (`/annonces`) seulement — ailleurs (une
  signature ouverte depuis un email) il interromprait un geste. 1,2 s après l'ouverture, pour que
  le fil apparaisse d'abord. Le jour n'est noté qu'à l'affichage.
- **Ordre** : on avance dans la liste d'un jour à l'autre (pas de tirage au sort : pas de
  répétition avant d'avoir tout vu). « Conseil suivant », « Compris », Échap, clic à côté ;
  « Ne plus afficher » coupe définitivement.
- **Mémoire** : par navigateur et par profil (`localStorage`), simple confort ; sans stockage
  disponible, rien ne s'affiche.

**Essai essai_p68** (comptes .invalid, schéma supprimé) : candidat → premier conseil, « Conseil
suivant », « Compris », rechargement → plus rien le même jour ; cabinet → conseils des recruteurs
et « Faire un contrat » ; « Ne plus afficher » → plus rien ; affichage vérifié à 375 px.

### SECTION 385 — JOURNAL DES EMAILS ENVOYÉS (04/11, ROADMAP)

Demande en file (ROADMAP n° 0, « Stocker l'id Resend à l'envoi »), choisie par JC le 04/11.
L'id rendu par `resend.emails.send()` était jeté : un email « jamais reçu » (réinitialisation de la
CPTS, invitation, en août) ne se retrouvait plus dans le tableau de bord Resend.

**Table `EnvoiEmail`** (migration additive `20261104150000_envoi_email`, RLS, ajoutée à
`prisma/enable-rls.sql`) : une ligne par appel à Resend — `resendId`, destinataire (en minuscules),
sujet, statut `envoye` (ACCEPTÉ par Resend, pas reçu) ou `refuse`, et le refus. Écrite par
`sendEmail` (`lib/email`), le seul chemin d'envoi du dépôt ; **jamais bloquante** : une écriture
qui échoue (table absente, base lente) ne fait ni échouer ni attendre un envoi. Sans clé Resend,
rien n'est appelé, rien n'est écrit.

**Conservation 90 jours** (`CONSERVATION_JOURNAL_EMAIL_JOURS`) : l'adresse est une donnée
personnelle ; la tâche quotidienne (`/api/cron/message-reminders`) purge au-delà
(`emailsPurges` dans sa réponse ; rien en simulation).

**`/admin/emails`** (« Emails envoyés » dans le menu admin) : les 100 derniers envois, recherche
par adresse ou partie d'adresse, nombre de refus des dernières 24 h ; l'id ouvre le message dans
Resend (`resend.com/emails/<id>`), qui dit s'il a été délivré, a rebondi ou a été signalé. Les
webhooks Resend restent différés (ROADMAP).

**Essai essai_p67** (comptes .invalid, fausse clé Resend, aucun email parti, schéma supprimé) :
« mot de passe oublié » → ligne `refuse`, « validation_error: API key is invalid » ; tâche
quotidienne → la ligne de 100 jours purgée, celle de 10 jours gardée ; recherche « recent » → la
ligne et son lien Resend ; non-admin redirigé.

### SECTION 384 — CE QUE J'AI ÉCARTÉ SE RETROUVE (04/11, ROADMAP)

Demande en file (ROADMAP « Annuler un pass », 26/08), choisie par JC le 04/11. Le bouton existait
déjà : « Annuler ce choix » sur la fiche d'une annonce passée (section 218, 01/09). Mais cette
fiche ne s'ouvrait que par le bandeau des cinq dernières annonces consultées ou par un lien reçu :
**un pass d'il y a quelques jours ne se rattrapait plus**. Même chose côté recruteur pour un
candidat passé, ou décliné depuis « Vous attendent » (section 381).

**Page `/ecartes`** (`lib/ecartes`) : mes swipes LEFT dont la mission est encore ouverte
(`offreOuverteLe` — une annonce échue ou pourvue ne réapparaîtrait pas), mêmes filtres de camp et
de profession que « Vos choix », 100 au plus, du plus récent au plus ancien. Titre « Annonces
écartées » (candidat) ou « Candidats écartés » (recruteur). Chaque ligne : nom, type et titre,
période, commune, date du pass ; **« Remettre dans mon fil »** (DELETE `/api/swipe`, la route de
la section 218, aucune route modifiée) et « Voir la fiche » (`/annonces?card=`). Personne n'est
prévenu, ni du pass ni de son annulation. Accès : lien sous le message du fil vide (« Revoir les
annonces écartées » / « les candidats écartés »), bouton « Écartés » sur /matches.

**Essai essai_p66** (comptes .invalid, schéma supprimé) : un candidat ayant passé un poste ouvert,
un poste échu, une disponibilité d'un autre candidat et un poste infirmier → seul le poste ouvert
listé ; « Remettre dans mon fil » → il revient dans le fil et quitte la liste. Côté titulaire :
candidat passé listé ; lien du fil vide et bouton vérifiés à l'écran.

### SECTION 383 — « MES CONTRATS » (04/11, ROADMAP)

Demande en file (ROADMAP « Espace Mes contrats », choisie par JC le 04/11). L'investigation
préalable qu'elle exigeait : **un contrat n'est pas un fichier stocké**. C'est une mise en relation
qui porte au moins une signature, avec ses termes figés à la première (`termesContrat`, 27/10) ;
le PDF officiel se régénère à chaque téléchargement. Ce qui manquait, c'est l'endroit où les
retrouver : signé des deux côtés, un contrat **sort de /matches** (section 183) et ne s'atteignait
plus que par le Planning.

**Page `/contrats`** (`lib/mesContrats`) : les relations où je suis partie ou le remplacé désigné,
avec au moins une signature (une annulation efface les signatures : le contrat quitte la liste).
Quatre états, dans cet ordre : **À signer** (l'autre a signé, pas moi), **En attente de l'autre
signature** (avec son nom), **Signature en cours entre le remplacé et le remplaçant** (le titulaire
du compte quand un assistant signe à sa place), **Signé des deux côtés**. Chaque ligne : type de
poste, autre partie, période, commune, date de la dernière signature ; elle ouvre
`/match/[id]/contrat` (relire, signer, télécharger le PDF officiel). Le côté de signature vient de
`coteDeSignature` — la même règle que la route de signature. Accès : carte « Mes contrats » en tête
de Mon compte, bouton « Mes contrats » sur /matches.

**Essai essai_p65** (comptes .invalid, schéma supprimé) : 6 relations — signée, signée par un seul
côté (×2), sans signature, avec remplacé désigné, d'un autre cabinet. Cabinet : 4 contrats (sans
signature et autre cabinet exclus), états justes ; remplaçante : 5, dont 2 « À signer » (une avec
l'assistant remplacé) ; assistant remplacé : 1. Page et carte vérifiées à l'écran.

### SECTION 382 — MISE EN AVANT PAYANTE DES POSTES SALARIÉS (04/11, étape 6)

Dernière étape du plan du 29/10. Décisions de JC (04/11) :
- **Acheteur** : les établissements seuls (compte titulaire de genre STRUCTURE). Une CPTS ou une
  MSP n'embauche pas et a déjà le boost territorial ; les praticiens sont gratuits.
- **Effet** : la même remontée que le boost territorial — `PLAFOND_BOOST` (35), le maximum des
  boosts et jamais la somme, au plus une carte remontée par fenêtre de 3 — et une mention sur la
  carte : « ⭐ Mis en avant — Mise en avant payée par <établissement> ». La phrase « Ordre
  d'affichage » du fil l'ajoute quand un tel poste est servi (`x-feed-mises-en-avant`). Devant un
  candidat seulement.
- **Durée** : 30 jours ; « +30 j » ajoute une période à la suite ; s'arrête plus tôt si le poste
  n'est plus ouvert (le fil ne sert que les offres ouvertes).
- **Activation** : par l'administrateur, dans `/admin/missions` (colonne « Mise en avant », postes
  d'établissement seulement : « Mettre en avant 30 j », « +30 j », « Retirer »), à réception du
  paiement — facture hors Soignect, vente en ligne fermée. **Interrupteur** `/admin/config`
  (`PlatformConfig.miseEnAvantPosteSalarie`), **éteint par défaut** : éteint, une mise en avant
  enregistrée n'a aucun effet. Prix à fixer (pas encore dans `tarifsPartenaire`).

Code : `lib/miseEnAvantPoste` (règles), `/api/feed` (boost + champ `misEnAvant` + trace
`FEED_MISE_EN_AVANT_POSTE`, servies et remontées par poste : ce qu'on dira à l'établissement),
`/api/admin/missions/[id]/mise-en-avant` (POST / DELETE). Une période retirée garde sa ligne
(`retireeLe`).

**Migration additive** `20261104120000_mise_en_avant_poste` (colonne + table `MiseEnAvantPoste`,
RLS, ajoutée à `prisma/enable-rls.sql`). **À appliquer en production avant le déploiement** : le
fil d'un candidat lit la colonne.

**Essai essai_p64** (comptes .invalid, schéma supprimé) : 6 cabinets et une clinique (dernière du
tri) ; cabinet refusé (400), non-admin refusé (403) ; mise en avant enregistrée, interrupteur
éteint → ordre inchangé ; allumé → la clinique passe 1re avec ⭐ et l'en-tête vaut 1 ; « +30 j »
→ fin repoussée de 30 jours ; retrait → 2 périodes closes, ordre d'origine ; fil d'un
établissement non touché. Vérification à l'écran non faite (disque de la machine plein).

### SECTION 381 — « VOUS ATTENDENT » : UNE LISTE QUI SE VIDE (03/11)

Signalé par JC (03/11) : sur l'écran principal, cliquer les personnes de « Vous attendent »
n'aboutissait à rien et la liste restait ouverte indéfiniment. Réévaluation du tiroir, constatée
sur son compte (lecture seule) :

1. **Des personnes déjà en relation y restaient.** Deux candidates étaient en relation avec lui
   (28 et 29/10), sur leur disponibilité, via une autre de ses annonces ; elles avaient aussi
   retenu l'annonce d'assistant en MSP. Le garde ne regardait que la paire (candidat, annonce
   retenue), alors que le geste porte sur la disponibilité du candidat : « Mettre en relation »
   retombait sur la relation existante et la ligne ne partait jamais.
   → `/api/interets-recus` écarte toute disponibilité déjà en relation avec moi (quel qu'en soit
   l'état).
2. **Aucun moyen de vider la liste.** La fiche proposait « Retirer ce choix » — geste de « Vos
   choix » — qui effaçait un swipe inexistant. → « **Décliner** » : un « pas intéressé » sur la
   disponibilité (aucun effet pour l'autre, rien n'est envoyé) ; la route l'écarte ensuite.
3. **Sur ordinateur, le panneau latéral allongeait toute la page** (1 900 px mesurés) : le gabarit
   est en `min-h-screen`, rien ne bornait la hauteur, la zone du fil s'étirait d'autant et son
   message (« Vous avez déjà vu tous les candidats ») se centrait hors de l'écran — l'écran
   paraissait vide. → la liste défile dans un calque qui ne compte pas dans la hauteur.
4. Détails : la ligne quitte la liste dès le geste ; Échap ferme les fiches (`BottomSheet`) ; les
   boutons disent ce qu'ils font pendant l'envoi ; une relation déclinée ou expirée ne s'affiche
   plus 7 jours sous « Mise en relation » (elle reste dans /matches).

**Essai essai_p63** (comptes .invalid, schéma supprimé) : un titulaire, deux annonces ; un
candidat en relation via l'annonce A qui avait aussi retenu l'annonce MSP → absent de la liste ;
« Décliner » et « Mettre en relation » à l'écran → la ligne part, la relation apparaît ; fiche
fermée par Échap ; avec 20 lignes dans le panneau, message du fil centré et panneau qui défile.

**Durée de présence dans la colonne (03/11, décision JC)** — appliquée par `/api/tray`, plus par
l'écran ; tout reste dans /matches :
- une **mise en relation** y reste **7 jours sans activité**, comptés depuis son dernier message
  (ou sa création s'il n'y en a pas). Avant : 7 jours après la création, ce qui retirait une
  conversation en cours et gardait une relation muette ;
- un **choix** sans réciprocité y reste **7 jours** (30 jusqu'au 25/11, décision JC : 22 lignes
  chez lui), comptés depuis le swipe ou le dernier « signaler à nouveau ». Le geste reste
  enregistré : une réponse tardive forme la relation, qui réapparaît. Depuis le 25/11, un choix
  sur quelqu'un avec qui une relation vit déjà (en attente ou sous contrat) n'y paraît pas, une
  même personne n'y figure qu'une fois, et la colonne desktop n'en montre que 3 (« Voir les N
  autres ») ;
- « Vous attendent » n'est pas borné (décision JC) : la liste se vide par « Décliner » ou
  « Mettre en relation ».

### SECTION 380 — VITRINE DU TERRITOIRE (02/11, étape 5)

Demande de JC (29/10, étape 5 « module de promotion d'un territoire ») précisée le 02/11 : une
**vitrine du territoire** que la structure rédige elle-même. Décisions (02/11) : **première
publication relue** par l'administration, les modifications suivantes paraissent directement ;
**jusqu'à 4 photos** légendées.

**Migration additive** `20261102120000_vitrine_territoire` : `VitrineTerritoire` (1 par structure,
`StatutVitrine` BROUILLON / A_VALIDER / PUBLIE / RETIREE) et `JournalVitrine` (ajout seul,
déclencheur SQL, sans clé étrangère). RLS activée (ajoutée à `prisma/enable-rls.sql`).
**À appliquer en production avant le déploiement du code** : `/p` et le fil lisent la table.

**Contenu** (`lib/vitrineTerritoire`, source unique) : accroche (20 à 200 caractères), trois
rubriques de 1 500 caractères au plus (cadre de vie ; offre de soins et exercice coordonné ; aides
à l'installation), 4 photos légendées (120 caractères). Mêmes interdits que les besoins : ni
numéro, ni email, ni lien. Publication possible dès qu'une rubrique fait au moins 80 caractères.

**Cycle** (`lib/vitrineTerritoireServeur`, chaque geste journalisé dans la même transaction)
- Édition depuis `/gestion` (bloc « Vitrine du territoire », éditeur nommé, jamais sur une page
  de démonstration ni hors abonnement). Pendant la relecture : rien ne se modifie (409).
- 1re publication → A_VALIDER, l'administration est notifiée (`/admin/vitrines`, critères
  affichés, mention « structure liée à l'administrateur » comme pour les besoins). Refus motivé
  → brouillon avec le motif.
- Validée : les modifications et les ajouts de photos paraissent directement ; l'administration
  est notifiée pour information. La structure peut masquer sa vitrine et la republier sans
  relecture.
- **Retrait** par l'administration (motif obligatoire) → RETIREE, `valideLe` remis à null : la
  publication suivante est relue. Les éditeurs sont notifiés de chaque décision.

**Photos** : bucket `avatars`, `vitrines/<clientId>/<aléa>.jpg`. Réduites dans le navigateur
(2 000 px) puis réécrites au serveur : contenu relu (JPEG/PNG/WebP réels seulement), orientation
appliquée, JPEG 1 600 px, métadonnées (EXIF, GPS) retirées. 4 Mo au plus par envoi. Le retrait
efface le fichier ; le CDN de Supabase peut encore le servir un moment.

**Affichage** (`VitrineAffichee`, même rendu partout) : page publique `/p` (« Notre territoire »,
après le message d'accueil) ; dans le fil, lien « Découvrir le territoire » sur la carte d'un
besoin de la structure (vitrine publiée, page réelle, relation active) ; aperçu dans `/gestion` ;
écran de validation. Les chemins de stockage ne sortent jamais vers le navigateur.

**Essai essai_p62** (schéma temporaire : ancien schéma + migration, diff vide avec le nouveau ;
comptes .invalid ; schéma supprimé, photos effacées du stockage) : anonyme et soignant 403 ;
photo avant textes 409 ; accroche courte, numéro, lien, email en légende 400 ; demande →
A_VALIDER, modifications et photos 409 pendant la relecture ; invisible sur `/p` et dans le fil
avant validation ; refus sans motif 400 ; éditeur sur la route admin 403 ; validation → visible
sur `/p` et dans le fil ; modification directe visible ; masquer / republier sans relecture ;
retrait sans motif 400, retrait → invisible, republication → A_VALIDER ; faux JPEG et GIF 400 ;
4 photos puis 409 ; fichier servi 1 600 × 1 067 sans EXIF ; légendes modifiées ; retrait d'une
photo efface le fichier ; `/admin/vitrines` sans fuite pour éditeur, soignant, anonyme.

**Étape 6** (mise en avant payante des postes salariés, construite éteinte) : livrée, section 382.

### SECTION 379 — ESPACE STRUCTURE : CPTS, MSP, COLLECTIVITÉS, ÉTABLISSEMENTS (29/10, étape 4)

Demande de JC (29/10) : une CPTS, une MSP s'inscrivent comme utilisateurs, sans swipes, avec accès
à leur page de diffusion et aux outils qui leur sont vendus ; un établissement garde ses swipes et
reçoit les mêmes outils. Décision : **accès après validation par l'administrateur**.

**Migration additive** `20261029120000_territoire_structures` (appliquée en production le 29/10
avant le code) : `ClientInstitutionnel.territoire` et `DemandePartenariat.territoire`, défaut
GUADELOUPE (2 clients existants, tous deux Guadeloupe ; aucune demande).

**Parcours**
- Inscription : nouvelle carte « CPTS, MSP, collectivité » → `/partenaire?compte=1` (île cochée
  reprise). Le formulaire de partenariat demande l'île (communes de cette île) et propose
  « Créer l'espace de ma structure » (mot de passe + CGU). Compte et demande sont créés dans la
  même transaction ; un email déjà inscrit est refusé (409, « connectez-vous »). Le compte n'a
  **aucun profil soignant** et n'ouvre **aucun outil** : connexion immédiate, arrivée sur
  `/structure` — « En cours d'examen ».
- Validation = la conversion existante (`/admin/partenariats`) : client à l'île de la demande
  (communes de cette île seulement), page en démonstration, et le compte rattaché comme éditeur
  par son email (`rattacherEditeur` le trouvait déjà) — pas de lien d'activation à transmettre.
- `/structure` (hors du segment des swipes) : pour chaque structure active, « Gérer votre page »
  (`/gestion` : besoins, priorités, mesure), sa page publique, les pages de diffusion de son île
  (territoire, maisons de santé, établissements), et le **suivi du territoire** (mêmes agrégats
  que l'Espace territoire, signalement d'une commune de son île). Relation échue : « à
  renouveler », outils fermés. Sans structure : la demande et son statut, ou un lien pour en faire
  une avec l'email du compte.
- Un compte sans profil qui est éditeur ou auteur d'une demande est conduit à `/structure` (plus
  à `/register`). Un établissement (ou tout éditeur avec profil) a le lien « Espace structure »
  dans l'en-tête ; son fil est inchangé.
- `/api/territoire/demandes` : ouvert à l'éditeur d'une structure active, borné à son île.
- Les liens de partenariat des pages de diffusion de Martinique cochent la Martinique ; les
  sélecteurs de communes de `/admin/pages` et `/admin/priorites` couvrent les deux îles.

**Ce qui reste à l'administration** : palier payant, accord de publication du nom, priorités
réelles, sortie de démonstration — décisions de `/admin/pages`, inchangées. La vente reste fermée.

**Essai essai_p61** (comptes .invalid, schéma supprimé) : demande + compte (201, commune de
Guadeloupe écartée d'une demande de Martinique) ; doublon 409 ; sans CGU 400 ; `/annonces` sans
profil → `/structure` « En cours d'examen » ; signalement avant validation 403 ; conversion avec
une commune de Guadeloupe 400, puis 200 sans lien d'activation ; client MARTINIQUE, éditeur = le
compte ; `/structure` montre la structure, ses liens, les pages de Martinique seules et le suivi ;
signalement Fort-de-France 201, Le Gosier 400 ; `/gestion` reconnaît l'éditeur nommé ;
établissement : lien dans l'en-tête, demande à faire ; candidat : pas de lien ; parcours complet
du formulaire dans le navigateur jusqu'à l'espace.

### SECTION 378 — UN SEUL CHERCHEUR DE POSTE, UN FIL QUI MONTRE TOUT (29/10, étapes 1 à 3)

Demande de JC (29/10) : fusionner à l'inscription les chercheurs de poste ; un candidat voit tous
les postes (remplacements, assistanats, collaborations, postes salariés) et les besoins
territoriaux ; un recruteur voit tous les candidats aux dates compatibles et peut proposer un
assistanat à qui cherche un remplacement, et inversement ; un établissement peut proposer un poste
salarié à qui ne cherche qu'un remplacement. Décisions (29/10) : **lever la barrière du
salariat** ; compte enregistré **REMPLACANT**, types choisis dans la disponibilité ; CPTS/MSP
autonomes **après validation admin** (étape 4, à venir) ; ordre : inscription et fil d'abord.

**1. Inscription** — une carte « Je cherche un poste » remplace « Remplaçant·e » et
« Assistant·e / Collaborateur·rice ». Le compte est REMPLACANT ; la disponibilité dit ce qu'il
cherche (elle le permettait déjà, section 191). Les comptes ASSISTANT existants ne bougent pas ;
`?profileType=ASSISTANT` reste accepté. Libellé « Inscription en tant que candidat·e ».

**2. Fil du candidat**
- Barrière du salariat levée dans `/api/feed` : un candidat non opté voit les postes des
  établissements ; un établissement voit tous les candidats. « Ouvert au salariat » reste
  déclaré (compte, disponibilité) et s'affiche aux établissements ; il ne filtre plus. Textes
  des deux cases et message du fil vide d'un établissement mis à jour.
- Cartes : « 💼 Poste salarié » sur un poste d'établissement ou salarié ; « 💼 Ouvert·e au
  salariat » sur un candidat qui l'a dit.
- Besoins territoriaux : déjà dans le fil (24/10) ; désormais limités à l'île du lecteur
  (plus l'autre s'il a coché « voir aussi »).

**3. Fil du recruteur** — il voyait déjà tous les candidats, et le filtre de dates laisse passer
les disponibilités sans date de fin (section 256). Le score ne pénalise pas un type différent et
le contrat suit l'annonce de celui qui propose (`posteId`, côté titulaire). La carte d'un candidat
dit ce qu'il cherche (« Cherche un assistanat », « Remplaçant disponible ») suivi de « vous pouvez
lui proposer tout type de poste ».

**Essai essai_p60** (comptes fictifs .invalid, schéma supprimé) : candidat non opté → voit le
cabinet ET le CDI de l'établissement ; établissement → voit le candidat non opté ; besoins :
Guadeloupe → Le Gosier seul, Martinique → Le Lamentin seul, établissement → aucun ; écran
d'inscription à une seule carte chercheur ; cartes vérifiées à l'écran.

**À venir** : étape 4 (comptes CPTS/MSP, outils des établissements — livrée, section 379), 5 (module de promotion d'un
territoire — livrée, section 380), 6 (mise en avant payante des postes salariés, construite éteinte — livrée, section 382).

### SECTION 377 — TEXTES SANS ÎLE, ESPACE TERRITOIRE PAR ÎLE, PAGES PUBLIQUES FACTORISÉES (29/10)

Demande de JC (29/10) : « texte générique : missions ponctuelles sur votre territoire, espace
territoire à différencier, produis les pages publiques en les factorisant et en les rendant
adaptables, y compris aux autres départements ».

**1. Choix du profil à l'inscription** — « Je cherche des missions ponctuelles sur mon
territoire » (phrase à la première personne, comme les autres cartes). L'île se choisit à l'étape
suivante.

**2. Espace territoire par île** (`/territoire`, `lib/statsTerritoire`)
- Un partenaire lit **l'île de son compte** et elle seule : annonces publiées (`Mission.territoire`),
  priorités en vigueur (code INSEE parmi les communes de l'île), mises en relation confirmées dont
  l'une des parties est de l'île. Le paramètre `?ile=` n'a aucun effet pour lui.
- La liste des communes à signaler est celle de son île ; l'API refuse (400) une commune de
  l'autre île. L'administrateur bascule entre les deux îles et peut signaler partout.
- Les zones s'affichent par leur libellé (« Centre (CACEM) ») — elles l'étaient par leur clé
  technique (`CENTRE_CAP_EXCELLENCE`).

**3. Pages publiques : une route, un registre**
- Les 13 dossiers `src/app/*-guadeloupe`, `remplacement-kine-saint-*` sont remplacés par **une
  route** `src/app/[pagePublique]` (page + image de partage). Elle ne sert que ce que déclare
  `PAGES_PUBLIEES` (`lib/pagesDiffusion`) ; tout autre chemin répond 404. Les 13 chemins
  historiques sont inchangés (test).
- Chaque territoire porte son **périmètre** (zones + communes, dérivé de `lib/communes` ; celui
  de la Guadeloupe est identique à la liste que les pages recopiaient — test), son `slug`, son
  `ile` (préréglage de l'inscription) et ses formes (« de Guadeloupe », « toute la Guadeloupe »,
  ses parties). `PERIMETRE_GUADELOUPE` disparaît.
- **Un département = une entrée** `departement({...})` : la Guadeloupe et la Martinique en sont
  deux, avec exactement les mêmes textes, île changée (ceux de la Guadeloupe sont inchangés au
  caractère près — test). Ouvrir un autre département = ses communes et zones dans `lib/communes`,
  une entrée ici ; pages, plan du site et `/admin/diffusion` suivent. Aucun n'est déclaré
  au-delà de la Martinique.
- Les **bas de page** sont écrits une fois par porte, en fonction de (profession, territoire) ;
  la porte déclare aussi son appel, son compte présélectionné (`typeCompte`) et ses titres de
  partage. `PagePorte` sert désormais aussi les trois pages historiques des kinés ; la page CPTS
  devient le composant `PageTerritoire`.
- **Martinique : 11 pages**, le même jeu que la Guadeloupe (kinés : 5 portes ; infirmiers : 4 ;
  aides-soignants : 2), liens d'inscription avec `&territoire=MARTINIQUE`. Aucun texte de ces
  pages ne nomme la Guadeloupe ni ses lieux (test). Pied de l'image de partage : « … en
  Martinique ».
- Chaque page liste la même page sur les autres territoires (« Aussi sur Soignect : … »).

**Ce qui change à l'écran pour les pages existantes** (relevé avant/après sur essai_p59) :
- kinés Guadeloupe (remplacement) : lien « Se connecter » et lien Martinique ajoutés, rien d'autre ;
- Saint-Martin, Saint-Barth et remplacement infirmier : même mise en page que la page
  guadeloupéenne (carte d'annonce disant le type de poste, inscription en compte remplaçant,
  bas de page « ce que couvre Soignect ») ; Saint-Martin et Saint-Barth ne montrent plus que
  des offres de kinés (elles montraient toutes les annonces, toutes professions et tous camps) ;
- emploi infirmier : la liste d'employeurs vient de la profession (« SSIAD, HAD » au lieu de
  « centres de santé ») ; recrutement infirmier : même bas de page que celui des kinés ;
- images de partage : nouvelle adresse (`…/opengraph-image/partage`), produites une fois puis
  servies en cache (vérifié : MISS puis HIT, `immutable`).

**Textes de repli sans territoire (15/12, 5cfe831)** — l'image de partage racine
(`src/app/opengraph-image.tsx` : « Le job board des professionnels de santé »), le pied par défaut
de `ogPage`, la description du `layout` et celle du `manifest` ne nomment plus aucune île. Ils
servent toute page sans image propre (accueil, connexion, inscription, pages légales) : un
confrère de Martinique y lisait « en Guadeloupe ». Une page liée à un compte nomme le territoire
de ce compte (lien d'activation : section 364) ; les pages de diffusion nomment le leur.

### SECTION 376 — OUVERTURE DE LA MARTINIQUE (28/10, en cours)

Décisions de JC (28/10) : **chacun son île** — chacun voit d'abord les annonces de son
territoire, une case « voir aussi l'autre île » ajoute l'autre ; **mêmes professions** qu'en
Guadeloupe (kinés, infirmiers, aides-soignants), mêmes contrats et mêmes règles ; **zones = les
trois intercommunalités**.

**Étape 1 — référentiel et colonnes (aucun écran ne les lit encore)**

- `lib/communes.ts`, source unique : les 34 communes, noms et codes INSEE relevés dans `CommuneAPL`
  (972, données APL 2024 déjà présentes), sauf **« Sainte-Anne (Martinique) »** — la Guadeloupe a
  sa Sainte-Anne, déjà portée par des annonces sous le libellé nu. Trois zones :
  Centre (CACEM : Fort-de-France, Le Lamentin, Schœlcher, Saint-Joseph), Nord (Cap Nord, 18
  communes), Sud (Espace Sud, 12 communes). **Vérifié le 28/10** (demande de JC : « vérifie le
  découpage sur FCPTS ») : la carte de la FCPTS (561 CPTS, `adherent.fcpts.org/api/carte/
  cpts-liste.json`) ne recense **aucune CPTS en Martinique** (trois en Guadeloupe : Horizon Santé
  Guadeloupe, Nord Grande-Terre, du Levant) ; la CPTS Madinina, seule trouvée, se présente comme
  couvrant toute l'île — pas de découpage CPTS possible. La composition des trois
  intercommunalités (Wikipédia) correspond commune pour commune à celle du code.
- **Territoire** (`GUADELOUPE` | `MARTINIQUE`) : le tableau d'annonces d'un compte ou d'une
  annonce, distinct de `Profile.region`, qui dit d'où vient la personne (2 comptes existants ont
  la région « Martinique » et travaillent sur le tableau de la Guadeloupe : s'en servir les aurait
  basculés sur un fil vide). Saint-Martin et Saint-Barthélemy restent sur le tableau de la
  Guadeloupe. `ZONE_ORDER` et `COMMUNES_GUADELOUPE` restent ceux de la Guadeloupe ;
  `ZONES_PAR_TERRITOIRE`, `COMMUNES_PAR_TERRITOIRE`, `territoireDeCommune`, `territoireDeZone`.
- Migration additive `20261028120000_territoire_martinique`, **appliquée en production le
  28/10** : trois valeurs de `ZoneGeographique`, type `Territoire`, `Profile.territoire`
  (défaut GUADELOUPE), `Profile.voirAutreTerritoire` (défaut false), `Mission.territoire`
  (défaut GUADELOUPE). Vérifiée avant sur une copie du schéma de production (`essai_p56`,
  purgé) : appliquée deux fois sans erreur, aucun écart avec `schema.prisma`. En production :
  125 comptes et 108 annonces, tous GUADELOUPE.
- 4 tests (`communesMartinique.test.ts`) : 34 communes, codes 97201 à 97234 chacun une fois,
  chaque commune dans une zone de Martinique, aucun libellé commun aux deux îles, Guadeloupe
  inchangée (35 communes, 10 zones).
- **Non fait** : `CommuneZone` (table d'analyse, lue par aucun code) n'a pas encore les communes
  de Martinique — `npm run db:sync-zones` après validation du découpage par JC. Les deux scripts
  de contrôle (`db:check-insee`, `sync-commune-zone` sans écriture) n'ont pas pu être lancés
  sur la production (refus du classificateur) ; les tests couvrent les mêmes points.

**Étape 2 — formulaires et assistance IA**

- Le territoire du compte voyage dans la session (`session.user.territoire`, relu en base à chaque
  revalidation ; un jeton antérieur vaut Guadeloupe). Lu par : la liste des communes de l'annonce,
  les zones de la disponibilité (formulaire complet et feuille express du fil), « Toute la
  Guadeloupe / Martinique » (`libelleZones`, source unique — les deux formulaires recopiaient la
  dérivation), la page « Faire un contrat » et sa route.
- Assistance IA : l'invite nomme l'île du compte, les communes et les zones reconnues sont celles
  de son territoire. Pour la Guadeloupe, l'invite est inchangée au caractère près.
- Accroche automatique de l'annonce en 4 champs : les communes de Martinique sont reconnues
  (sinon une accroche déduite à Fort-de-France aurait passé pour un texte du cabinet).

**Étape 3 — chacun son île**

- Toute annonce porte le territoire de son auteur, posé à la création (`lib/territoireServeur`) :
  annonce, disponibilité, absence, présence et poste du Planning, préavis (copie de l'annonce
  d'origine), contrat avec un confrère hors Soignect.
- Le fil (`/api/feed`, et l'ancienne liste `/api/missions`) ne montre que les annonces des
  territoires du lecteur (`territoiresVus` : le sien, plus l'autre île si « voir aussi »). Les
  comptes « aucun cabinet de votre profession » et « candidats ouverts au salariat » sont
  comptés sur ces mêmes territoires — sinon un kiné de Martinique se serait entendu dire que des
  cabinets existent.
- **Page Facebook : les deux îles sur la même page** (décision de JC du 28/10, d'abord réservée à
  la Guadeloupe en attendant). Sans commune, le message nomme l'île de l'annonce — il donnait la
  valeur brute de la région (« GUADELOUPE »).
- Les pages publiques « …-guadeloupe » filtrent déjà par zones et communes de la Guadeloupe :
  une annonce de Martinique n'y apparaît pas.
- **Essai** `essai_p57` (purgé), deux cabinets et deux remplaçants kinés `.invalid`, un par île :
  chaque création porte le bon territoire (annonce, disponibilité, absence, confrère) ; commune
  inconnue refusée (400) ; fil du remplaçant de Guadeloupe = l'annonce du Gosier seule, de
  Martinique = celle de Fort-de-France seule, avec « voir aussi » = les deux ; chaque cabinet ne
  voit que le candidat de son île. Navigateur : Martinique → 34 communes dont « Sainte-Anne
  (Martinique) », 3 zones, « Toute la Martinique », pas de case Facebook ; Guadeloupe → 35
  communes, 10 zones, « Toute la Guadeloupe », case Facebook présente. 21 tests.

**Étape 4 — ouverture (découpage validé par JC le 28/10)**

- **Inscription** : « Votre île » (Guadeloupe / Martinique) sous la profession, Guadeloupe par
  défaut ou `?territoire=MARTINIQUE` depuis une page d'entrée. Île inconnue refusée (400).
- **Page Compte** : « Votre île (annonces que vous voyez et publiez) », distincte de la zone
  géographique (provenance), et « Voir aussi les annonces de la Guadeloupe / Martinique ». Changer
  d'île : les annonces déjà publiées restent où elles sont (c'est dit sous le champ), les
  suivantes prennent la nouvelle ; la session est relue aussitôt (`update({})` — sans argument,
  `update()` n'est qu'une lecture et le jeton gardait l'ancienne île : trouvé à l'essai).
- Le confrère ajouté par un cabinet prend l'île du cabinet.
- **Textes** : les exemples des formulaires (lieux, « en Guadeloupe ») sont transposés pour un
  compte de Martinique (`pourIle`, `exemplesPourIle` — Sud (Sainte-Luce, Le Diamant),
  Fort-de-France, Le Lamentin) ; inchangés au caractère près en Guadeloupe (testé). Sous-titres
  « Visible par … en Martinique ». Page publique d'une annonce, données Google Jobs et image de
  partage : l'île de l'annonce. En-tête : un compte de Martinique y lit « Martinique » ; un compte
  de Guadeloupe sa région, comme avant ; un cabinet sans annonce lisait la valeur brute
  « GUADELOUPE », il lit « Guadeloupe ».
- **Essai** `essai_p58` (purgé) : inscription par l'API sans île → GUADELOUPE, avec MARTINIQUE →
  MARTINIQUE ; inscription complète dans le navigateur (photo, île Martinique) → session
  Martinique, formulaire de disponibilité en Martinique (zones, exemples, sous-titre), fil = la
  seule annonce de Fort-de-France ; page Compte d'un cabinet de Guadeloupe → Martinique + voir
  aussi, enregistrés, session à jour sans reconnexion, 34 communes et exemples transposés dans le
  formulaire d'annonce ; annonce de Martinique publiée → tentative Facebook dans le journal (jeton
  absent), page publique « en Martinique » et `addressRegion` Martinique. 22 tests.
- **Restent en Guadeloupe** : l'Espace territoire (institutions partenaires, données APL de la
  Guadeloupe) ; l'écran de choix du profil à l'inscription (« missions ponctuelles en
  Guadeloupe »), avant le choix de l'île ; les pages publiques « …-guadeloupe ». Pages publiques
  Martinique : à faire avec JC. `CommuneZone` (analyse) : `npm run db:sync-zones`.

### SECTION 375 — ANNONCE ET DISPONIBILITÉ : LE CODE COMMUN EN UN SEUL ENDROIT (28/10)

Les formulaires de publication (`missions/create` côté cabinet ou établissement,
`disponibilites/create` côté candidat) recopiaient deux mécanismes à l'identique, ligne pour
ligne. Ils sont mis en commun, sans changement de comportement :

| Fichier | Contenu |
|---|---|
| `src/lib/useAllerAuxChamps.ts` | bouton d'envoi à deux états : tant qu'il manque quelque chose, il révèle les champs (mobile) et y fait défiler |
| `src/components/publication/AssistanceIA.tsx` | `useAssistanceIA` (appel à `/api/ai/annonce`, états, annulation de la reformulation) et `AssistanceIA` (les quatre boutons, le bandeau d'annulation, le repli dégradé, les suggestions) |

Ce qui diffère reste chez l'appelant : le rôle transmis au modèle (`candidat`, `cabinet`,
`employeur`), l'application des champs extraits, le message « Rien à ajouter — … », les lignes
d'aide sous « Remplir les champs » et « Proposer un titre », et le résumé « Ce que j'ai compris ».
Les deux formulaires perdent 315 lignes.

- **Vérifié** sur `essai_p55` (purgé), un remplaçant et un cabinet `.invalid`, réponses de l'IA
  simulées dans le navigateur (aucun appel réel) : sur chaque formulaire, les quatre boutons et
  leurs lignes d'aide sont inchangés ; « Qu'est-ce qui manque ? » affiche « Rien à ajouter » puis
  les suggestions, et transmet les informations déjà saisies telles qu'au moment du clic ;
  « Proposer un titre » remplit le titre ; « Reformuler » remplace le texte, et « Annuler la
  reformulation » le restaure ; « Remplir les champs » pose l'accroche et la date, puis affiche
  « 2 informations détectées ». Le bouton « Compléter ma fiche → » révèle les champs masqués et y
  descend, au premier comme au second appui. Build, lint et 15 tests passent.

### SECTION 374 — PLANNING DÉCOUPÉ ; « MODIFIER LA PÉRIODE » RÉPARÉ (28/10)

`PlanningBoard.tsx` faisait 3 374 lignes : types, calculs, frise, menus, panneau et formulaires
dans un seul fichier. Il est découpé **à l'identique**, en deux commits de pur déplacement
(chaque déclaration déplacée d'un bloc avec ses commentaires, imports recâblés) :

| Fichier | Contenu |
|---|---|
| `modele.ts` | types, constantes de la frise, sous-lignes, plage de dates, statuts, calculs purs |
| `frise.tsx` | `MissionBrick`, `TimelineRow`, `MobilePostCard` |
| `PostMenu.tsx` | menu d'un poste ou d'une brique |
| `FormulairePeriode.tsx` | modifier les dates d'une période |
| `panneau.tsx` | panneau latéral, suivi d'une annonce ou d'un poste, compte assistant, annulation |
| `formulaires.tsx` | déclarer une absence, ajouter un poste |
| `modales.tsx` | choix sur une zone non couverte, confirmation |
| `encarts.tsx` | période écoulée, poste déjà tenu |

`PlanningBoard.tsx` garde le composant principal (833 lignes).

- **Preuve d'identité du rendu** : essai `essai_p54` (purgé), un cabinet aux postes variés
  (siège avec absence et annonce qui la couvre, confrère, assistant occupé puis préavis,
  collaboration en recherche, poste vide, annonce non rattachée). Le HTML rendu de `/planning`
  est **identique au caractère près** à la référence prise avant tout changement, après chaque
  étape. Les parties qui ne s'affichent qu'au clic (menus, panneau, formulaires, fenêtre de
  zone non couverte) ont été ouvertes une à une dans le navigateur.
- **Tests** : la règle des sous-lignes (section 264 : une inclusion reste sur la bande de son
  hôte, un croisement en ouvre une seconde, un hôte entièrement recouvert aussi) a ses tests
  (`planningModele.test.ts`), possibles maintenant que le calcul est un module pur.
- **Défaut trouvé pendant la vérification, antérieur au découpage** (depuis `d2badf6`,
  section 266) : dans le menu d'un poste occupé, « Modifier la période » ouvrait une fenêtre
  vide — le bouton changeait d'étape sans désigner la période à modifier. Réparé dans un commit
  séparé ; vérifié jusqu'à l'enregistrement de la nouvelle date de fin.

### SECTION 373 — MOT DE PASSE OUBLIÉ ET CONFRÈRE PAS ENCORE ACTIVÉ (28/10)

Le compte d'un confrère hors Soignect est créé par le cabinet, puis activé par le confrère
lui-même (lien `/activer/<jeton>` : mot de passe, acceptation des conditions). Ce lien porte le
même jeton que la réinitialisation de mot de passe (`User.resetToken`). Deux défauts :

- **Contournement de l'activation** : ouvert sur `/reset-password?token=…`, le lien d'activation
  posait un mot de passe sans acceptation des conditions, et le compte devenait utilisable.
- **Lien cassé** : « Mot de passe oublié » sur l'email saisi par le cabinet remplaçait le jeton ;
  le lien d'activation partagé cessait de fonctionner, sans explication.

Correctif, règle écrite une fois (`lib/compteEnAttente`) — « compte de confrère en attente » =
pas d'acceptation des conditions ET partie invitée d'une mise en relation hors Soignect :

- `forgot-password` : jeton conservé, aucun email, réponse 200 inchangée (rien n'est révélé).
- `reset-password` : 400 « Ce compte n'est pas encore activé. Ouvrez le lien d'activation que le
  cabinet vous a transmis… ».
- Connexion : refusée pour ce compte (défense en profondeur ; son mot de passe initial est
  inutilisable de toute façon).
- **Étroit à dessein** : 4 comptes sur 123 n'ont pas d'acceptation enregistrée en production le
  28/10, dont **1 seul** confrère en attente. Les 3 autres sont des comptes ordinaires anciens :
  ils se connectent et réinitialisent comme avant.
- Essai `essai_p53` (purgé, aucun email envoyé) : lien d'activation intact après « oublié » ;
  réinitialisation par le jeton d'activation refusée, ni mot de passe ni conditions posés ;
  connexion refusée même avec un mot de passe connu ; activation normale puis connexion,
  « oublié » et réinitialisation comme pour tout compte ; compte ancien sans acceptation
  inchangé (connexion, réinitialisation).

### SECTION 372 — « FAIRE UN CONTRAT » EN ENTRÉE PRINCIPALE DU CABINET (28/10)

Le contrat avec un confrère trouvé hors Soignect (sections 363 et suivantes) n'était accessible
que par un lien souligné en petit sous le titre du Planning. C'est pourtant ce que la
concurrence n'offre pas, et c'est le chemin le plus court vers un contrat signé. Trois entrées,
cabinets libéraux seulement (`lib/contratDirect` : libellés et règle d'accès lus à un seul
endroit) :

- **En-tête** : bouton « 📝 Faire un contrat » à côté de « + Annonce », dès la largeur `md`
  (à `sm` l'en-tête déborde déjà).
- **Publication d'annonce** (annonce en 4 champs, section 369) : en tête, « Vous avez trouvé
  votre remplaçant ou votre assistant en dehors de Soignect ? Faites le contrat ici… ». C'est
  l'entrée mobile, atteinte par le bouton « + » de la barre du bas. Affichée une fois le profil
  chargé, pour ne pas apparaître un instant chez un établissement.
- **Planning** : un vrai bouton « Faire un contrat avec un confrère hors Soignect ».
- Depuis le 25/11, un confrère déjà inscrit n'est plus refusé : il est reconnu et la proposition
  lui arrive sur son compte (section 364). Le texte d'invitation le dit. 28/10 également : la photo reste obligatoire à
  l'inscription (décision de JC, proposition retirée avant commit).
- Essai `essai_p52` (purgé) : cabinet — bouton d'en-tête sur toutes les pages, ligne en tête de
  la publication, bouton du Planning, `/confreres` 200 ; établissement et remplaçant — aucune
  entrée, `/confreres` redirigé vers le fil ; établissement sur son écran de publication
  habituel.

### SECTION 370 — L'INSCRIPTION EN UN ÉCRAN (28/10)

L'inscription tenait en trois écrans : le profil, l'identité, puis « Votre accroche » avec les
CGU. L'accroche n'a jamais été exigée par le serveur, mais elle se présentait comme une étape.
Les écrans 2 et 3 n'en font plus qu'un : email, mot de passe, nom, profession, photo, CGU, et
« Rejoindre Soignect ». Le téléphone (avec le consentement WhatsApp) et l'accroche (avec ses
débuts de phrase) sont repliés sous « Téléphone et accroche (facultatif, modifiable plus tard) ».

- Le choix du profil reste un écran à part : c'est un clic, et il fixe les libellés du formulaire
  (nom du cabinet, profession recherchée…). Sauté comme avant quand la page d'entrée l'a déjà
  posé (`?profileType=`), avec « Changer ».
- Rien ne change dans ce qui est exigé ni envoyé : photo obligatoire, profession sans défaut
  (section 283), CGU obligatoires, notifications email cochées par défaut et visibles, WhatsApp
  non coché ; même appel `/api/profiles`, mêmes destinations après inscription.
- Essai `essai_p51` (purgé) : un remplaçant venu de `?profileType=REMPLACANT` s'inscrit sans
  ouvrir le volet (pas d'accroche ni de téléphone), arrive sur la publication de disponibilité ;
  un cabinet passé par l'écran de profil remplit téléphone et accroche (« Je propose… »),
  arrive sur le fil ; photo enregistrée pour les deux ; bouton grisé sans photo ou sans CGU.

### SECTION 369 — L'ANNONCE EN 4 CHAMPS ; « REPUBLIER COMME LA DERNIÈRE » (28/10)

Audit du 27/10 : publier une annonce demandait un texte libre d'au moins 40 caractères, un titre,
puis des champs repliés derrière un lien sur mobile. Un cabinet libéral qui **crée** une annonce
voit désormais quatre champs : **type, dates, commune, argent** (rétrocession ou redevance ; la
rémunération brute pour un poste salarié). Le reste (texte libre et assistance IA, titre,
accroche, flexibilité des dates, logement, véhicule, secrétariat, exercice coordonné, CA) est
replié sous « Plus de détails », facultatif.

- **Titre et accroche déduits** (`lib/annonceRapide`) des seuls champs saisis : « Remplacement à
  Le Gosier · 02/08 → 20/08 » ; « Remplacement à Le Gosier du 02/08/2027 au 20/08/2027.
  Rétrocession de 70 % pour le remplaçant. » Ce que le cabinet écrit lui-même prime toujours.
  Comme ils portent les dates, ils sont **reconnus à leur forme exacte** (commune de la liste
  fermée comprise) et recomposés quand les dates changent, en modification comme à la
  republication ; un texte écrit à la main n'est jamais touché (tests `annonceRapide.test.ts`).
- **Préremplissage visible** (`GET /api/missions/derniere`) : la commune et l'argent de la
  dernière annonce, dans les champs visibles, avec la mention « repris de votre dernière
  annonce ». L'argent est repris **par type** : le pourcentage change de sens (part du remplaçant
  sur un remplacement, redevance au cabinet sur un assistanat) ; changer de type remplace le
  chiffre repris, jamais un chiffre saisi par le cabinet. Brouillon restauré : rien n'est écrasé.
- **« Republier comme la dernière »** : type, commune, argent, durée minimale, options et texte ;
  ce qui est repris est énuméré à l'écran. **Jamais les dates ni le poste du Planning** : la route
  ne les renvoie pas (même principe que la section 243). Depuis le siège du titulaire, c'est le
  dernier remplacement qui est repris.
- Inchangés : l'édition (écran complet), l'établissement (cartes salariées), l'assistant en
  couverture, la route de création. Le formulaire est découpé en blocs définis une fois, rendus
  dans l'une ou l'autre mise en page.
- Essai `essai_p50` (purgé) : route sans dates ni poste, sans les annonces d'un autre cabinet,
  absences exclues, 401 anonyme ; préremplissage 70 % → 25 % → vide → 70 % selon le type, 72 %
  saisi conservé ; publication avec les quatre champs seuls (titre et accroche déduits en base) ;
  republication : ancienne accroche datée écartée, recomposée avec les nouvelles dates ;
  modification d'une date : titre et accroche suivent, annonce rédigée à la main intacte ;
  établissement sur l'écran habituel.

### SECTION 368 — GRATUIT POUR LES PRATICIENS, PAYANT POUR LES INSTITUTIONS (27/10)

Décision de JC après l'audit du 27/10 : aucun compte payant sur 123 ; concurrence gratuite
(Kinexion, MKDE, PhysioJob, Rempleo — contrat intégré —, groupes Facebook ; Kinejob 9 €,
Physiorama 11,90 à 95,20 € : tarifs relevés chez un concurrent, **à vérifier**).

- **Source unique** `lib/gratuite` : `PRATICIENS_GRATUITS = true` et la liste de ce qu'un praticien
  a gratuitement (`GRATUIT_POUR_PRATICIEN`). Prix de l'abonnement Structure ramenés à
  `TARIF_STRUCTURE` (lib/tarifsPartenaire) ; ils étaient écrits en dur dans quatre écrans.
- **Accès** : `hasPremiumAccess` reçoit `estStructure` ; un praticien (`false` explicite) a tout,
  mode lancement actif ou non. Les quatre appelants le passent (page et route du contrat,
  `contrat-info`, page de mise en relation, fil). Un établissement garde la règle d'avant.
- **Bascule payante** (`triggerBillingIfNeeded`) : jamais pour un cabinet libéral.
- **Paiement** : Premium et Boost refusés (410) ; Structure inchangé (fermé tant que la vente l'est).
- **/premium** (URL gardée pour les liens et emails existants) : pour un praticien, « Soignect est
  gratuit pour les praticiens », la liste, et un lien vers l'offre partenaire ; pour un
  établissement, l'offre Structure. Les cartes Premium 9 € et Boost 29 € ont disparu. Pastille
  d'en-tête, bandeau et « Passer Premium » du compte : établissements seulement. Compte : « Soignect
  est gratuit pour les praticiens ».
- Non touché : le classement par plan (`desirability`, aucun compte payant), le webhook Stripe.
- Essai `essai_p49` (purgé), **mode lancement désactivé** : cabinet et remplaçant ont l'accès
  contrat, brouillon 200 ; contrat signé des deux côtés sans bascule payante ; établissement sans
  accès (règle d'avant) ; paiement Premium et Boost 410, Structure 403 (vente fermée) ; /premium
  vérifié dans le navigateur.

### SECTION 367 — CONTRAT EN TROIS GESTES ; TERMES FIGÉS À LA PREMIÈRE SIGNATURE (27/10)

Audit du 27/10 (production) : 29 mises en relation, 4 contrats avec une signature, **1 signé des
deux côtés** ; identité contractuelle complète sur 9 profils sur 123. C'est la fuite principale.

- **Défaut trouvé : les termes n'étaient stockés nulle part.** Chaque partie recalculait le contrat
  depuis SON écran (paramètres de la route de génération) : le cabinet réglait 75 % et signait, le
  remplaçant voyait les valeurs par défaut ; le PDF « officiel » dépendait de qui le téléchargeait.
- **Termes figés** (`Match.termesContrat`, migration additive `20261027130000_match_termes_contrat`,
  `lib/contrats/termes`) : la première signature enregistre la chaîne de paramètres affichée
  (sans `draft`, écriture conditionnelle) ; la seconde partie signe ces termes ; la route de
  génération les lit en priorité, brouillon comme officiel. « Annuler pour corriger » les efface.
  Contrats antérieurs (termes null) : paramètres de l'écran, inchangé.
- **Écran** (« Votre contrat ») : un résumé en quelques lignes lu sur la même chaîne que le PDF
  (modèle, période, rétrocession ou redevance, salaire, balnéo, télétransmission, non-installation /
  non-concurrence, paiement) ; « Relire le contrat (PDF) » et « Partager » dans ce bloc ; le
  formulaire complet replié sous « Modifier les conditions » (ouvert d'office s'il reste un modèle
  à choisir ou un salaire à saisir), absent une fois les termes figés.
- **Identité demandée au moment de signer** : les champs manquants du signataire (RPPS, n° Ordre,
  adresse, SIRET selon le profil ; `contrat-info.identiteAFournir`) s'affichent au-dessus du bouton
  de signature et sont enregistrés sur le profil (PATCH `/api/profiles/{id}`) avant la signature.
  Plus de détour par /compte. Laissés vides : « à compléter » au contrat, comme avant
  (`enforceContractProfile` reste à false).
- Parcours d'un signataire avec signature conservée : ouvrir le contrat → (relire) → signer.
- Essai `essai_p48` (purgé ; faux stockage local, rien envoyé au stockage réel) : termes stockés
  sans `draft` ; l'autre partie voit les mêmes ; un brouillon demandé avec d'autres paramètres
  reste à 75 % / 15 km ; seconde signature avec d'autres termes : termes inchangés ; PDF officiel
  identique pour les deux ; annulation après deux signatures 409 ; annuler pour corriger efface
  termes et signatures ; sans termes figés, l'écran fait foi ; signature sans termes (ancien
  navigateur) : termes restés null. Navigateur : résumé, formulaire replié, champ N° Ordre, puis
  signature depuis l'écran — termes figés, N° Ordre enregistré, avertissement disparu.
- **Mise en production** : migration avant le push, comme la section 366.

### SECTION 366 — REMPLACEMENT D'UN ASSISTANT DU CABINET : L'ASSISTANT EST LA PARTIE QUI SIGNE (27/10)

JC : « il peut être la partie qui signe quand il est remplacé ».

- **Saisie** (`/confreres`, remplacement seulement) : « Qui est remplacé ? » — « Moi-même » (défaut)
  ou un assistant rattaché à un poste du cabinet (`CabinetPost.linkedUserId`, hors siège du
  titulaire). Le poste doit appartenir au cabinet (400 sinon) ; un assistanat ne peut pas désigner
  de remplacé (400).
- **Modèle** : `Match.remplaceProfileId` (facultatif, `ON DELETE SET NULL`), migration additive
  `20261027120000_match_remplace`. Null = le titulaire du compte, comme avant : **tous les contrats
  existants sont inchangés**. La mission reste celle du cabinet, placée sur le poste de l'assistant
  (sa ligne du Planning).
- **Contrat** : l'identité de la partie remplacée (nom, RPPS, Ordre, adresse) est celle de
  l'assistant ; le gabarit reste choisi d'après le cabinet (profession, nature). Contrôle d'identité
  sur les deux signataires.
- **Signature** (`lib/contrats/cotes` : `roleDansLeMatch`, `coteDeSignature`) : l'assistant signe le
  côté « titulaire » ; le titulaire du compte voit le contrat et l'état des signatures sans pouvoir
  signer (403, message sur la page). Les notifications de signature et d'annulation vont à toutes
  les parties sauf l'auteur — sans remplacé désigné, c'est l'autre partie, comme avant.
- **Prévenir l'assistant** : notification in-app à la création, lien vers le contrat. Aucun email.
- Essai `essai_p47` (purgé) : poste d'un autre cabinet 400 ; assistanat + remplacé 400 ; mission sur
  le poste ; titulaire observateur, signature refusée 403 ; assistant côté titulaire ; PDF au nom et
  RPPS de l'assistant, sans ceux du titulaire ; autre cabinet 403 ; après activation le remplaçant a
  l'assistant en face ; sans remplacé : contrat au nom du titulaire, assistant 403.
- Non fait : la page de la mise en relation (`/match/[id]`, messagerie) reste aux deux parties ;
  l'assistant accède au contrat par la notification. Même chose possible plus tard pour un
  remplacement publié par l'assistant lui-même dans Soignect — non branché (contrats existants).
- **Ordre de mise en production** : migration en base AVANT le push du code (le client Prisma lit
  la colonne sur chaque requête `Match`).

### SECTION 365 — CLAUSES BALNÉO ET AIDE À LA TÉLÉTRANSMISSION ; LIEN SANS EMAIL (24/10)

- **Clauses optionnelles** (modèles kiné libéraux : remplacement, assistanat, collaboration ;
  `lib/contrats/clausesHonoraires`, source unique des options et des phrases) :
  - balnéothérapie : comprise dans l'assiette de la rétrocession / redevance, reversée en totalité
    au titulaire, ou conservée en totalité par le remplaçant / l'assistant / le collaborateur ;
  - aide à la télétransmission : reste acquise au praticien, ou reversée au titulaire selon les
    mêmes modalités de paiement. Fond donné par JC : le remplaçant facture sur sa CPS de
    remplaçant ; l'aide est reversée si les parties l'ont décidé.
  - Non choisies (défaut) : aucune phrase, contrat inchangé. Insérées DANS l'article de la
    rétrocession (art. 6) ou de la redevance (art. 4 / 5), sans renuméroter : la clause de
    non-concurrence (art. 19 assistanat, art. 20 collaboration) et la non-installation (art. 9
    remplacement) restent intactes. Rédaction Soignect. **Balnéo validée par JC le 28/10** (les
    trois choix : reversée au cabinet, même rétrocession que les actes, gardée par le praticien) ;
    **télétransmission validée par JC le 28/10** (reste acquise au praticien, ou reversée au
    titulaire selon les mêmes modalités de paiement).
- **« Juste un lien »** (JC : produit d'appel pour ceux qui ne veulent pas rédiger leurs contrats
  seuls) : l'email du confrère devient facultatif sur `/confreres`. Sans lui, le compte porte un
  email provisoire `@activation.soignect.local` (jamais une boîte réelle, distinct du `.invalid` des
  essais) ; le confrère saisit le sien à l'activation (email déjà inscrit refusé), puis arrive
  connecté sur sa proposition de contrat. Phrase d'accueil sur la page d'activation : contrats
  suivants pré-remplis et signés en ligne.
- **Chaque partie remplit la sienne** : celle du titulaire est reprise de son profil (identité
  contractuelle) ; sur la page d'activation, le confrère relit et complète la sienne — RPPS, n°
  Ordre, adresse professionnelle, préremplis avec la saisie du titulaire — enregistrée dans son
  profil. Essai `essai_p46` : « Adresse, N° Ordre » manquants avant, plus rien après activation.
- **Rappel non-concurrence** (JC : « attention à ne pas l'oublier ») : sur `/confreres`, un encadré
  rappelle que la clause est toujours au contrat (non-installation en remplacement) et que rayon et
  durée se règlent sur la page contrat (20 km et 2 ans par défaut).
- **Essai** (schéma `essai_p45`) : texte des PDF lu avec `pdftotext` — aucune phrase sans option ;
  phrases attendues avec options ; valeur inconnue ignorée ; articles de non-concurrence présents
  et à leur numéro ; ajout sans email, activation avec email (déjà pris → 409), connexion avec
  l'email choisi, contrat visible.

### SECTION 364 — CONFRÈRE TROUVÉ HORS SOIGNECT : SAISIE, CONTRAT, COMPTE À ACTIVER, PARTAGE (24/10)

- **Besoin (JC)** : deux assistants convenus hors Soignect pour janvier. Saisir leurs
  caractéristiques et les conditions, éditer le contrat, créer leur compte, leur faire récupérer le
  contrat dans l'application et par le partage du système.
- **Écran `/confreres`** (cabinets libéraux ; lien « + Un confrère trouvé hors Soignect » dans
  l'en-tête du Planning) : prénom, nom, email, type (remplacement, assistanat, collaboration),
  commune, début, fin (remplacement) ou durée minimale (assistanat, collaboration), part du
  remplaçant ou redevance ; RPPS, n° Ordre, adresse facultatifs. Liste des confrères ajoutés :
  statut d'activation, signatures, « Préparer / récupérer le contrat », « Partager le lien
  d'activation » (feuille de partage du système, sinon copie), « Nouveau lien ».
- **Création** (`lib/confrereHorsSoignect`, une transaction) :
  - compte du confrère SANS mot de passe utilisable ni consentement (`acceptedTermsAt` nul) — il ne
    peut pas se connecter avant d'avoir activé ;
  - annonce du titulaire déjà pourvue (`OCCUPE` / `CONFIRME`) : jamais dans le fil, visible au
    Planning ;
  - mise en relation confirmée, `Match.horsSoignect = true` (migration additive
    `20261024200000_match_hors_soignect`, défaut false — appliquée en production, 24 relations
    existantes inchangées) ;
  - la page contrat existante fonctionne telle quelle ; aucun email n'est envoyé.
- **Confrère déjà inscrit (25/11, `lib/propositionDirecte`)** — avant toute création, la route
  cherche le confrère parmi les inscrits de la même profession au compte activé : email exact, ou
  prénom + nom quel que soit l'ordre et les accents. S'il en trouve, elle répond 409 avec la liste
  (nom, photo, disponibilité publiée) et l'écran propose « Lui proposer » ou « C'est une autre
  personne : créer son compte » (`nouveauCompte`). « Lui proposer » (`inscritProfileId`) crée sur
  SON compte : annonce du titulaire `EN_ATTENTE` (Planning, jamais le fil ; titre sans son nom),
  mise en relation `EN_ATTENTE` rattachée à sa disponibilité si les dates se recoupent,
  notification + email `sendPropositionDirecteEmail` (qui, quoi, quand), trace `MATCH_CREATED`
  `origine: proposition_directe`. Aucun compte créé. Même confrère + même début avec une relation
  vivante : 409. Constaté le 24/11 (John Crevon) : saisi avec un email qu'il n'utilisait pas, il
  avait reçu un second compte ; à l'activation son email habituel était refusé, et connecté il ne
  voyait rien — il avait activé le doublon (fusionné le 25/11 : identité professionnelle et mot de
  passe d'activation reportés sur son compte d'origine, doublon supprimé par `supprimerCompte`).
  Proposition déclinée (`PATCH /api/matches` DECLINE) ou expirée (`lib/matchsDormants`) :
  `libererPropositionClose` repasse la brique `EN_ATTENTE` du titulaire en `RECHERCHE`, nom effacé —
  comme la suppression d'une relation. Reste ouvert : pas d'outil de fusion de comptes.
- **Activation `/activer/[token]`** (90 jours, non indexée) : le confrère choisit son mot de passe,
  accepte lui-même les CGU, choisit les notifications email, puis arrive sur le contrat. Lien à
  usage unique.
  Aperçu du lien (WhatsApp, SMS, email ; 15/12) : image et description propres à la page, qui
  nomment le **département du titulaire** (`Profile.territoire`, lu par `activationEnAttente`) —
  « Le job board des professionnels de santé en Martinique ». Lien invalide ou déjà utilisé :
  aperçu neutre, sans territoire. Image calculée à chaque aperçu (une lecture en base), pas au
  build : coût négligeable, ces liens sont rares. Un lien déjà partagé avant le 15/12 garde
  l'aperçu mis en cache par la plateforme. `og:url` = l'adresse de la page d'activation elle-même (16/12) : héritée du
  layout, elle valait l'accueil, et Facebook/Messenger, qui reconstruisent l'aperçu depuis
  `og:url`, montraient celui de l'accueil.
- **Partage du PDF** (page contrat) : « Partager l'aperçu » et « Partager le PDF officiel » ouvrent
  la feuille de partage du système quand le navigateur sait partager un fichier ; sinon le
  téléchargement habituel. Rien ne change pour les autres boutons.
- **Mode de redevance** (ajout du même jour) : assistanat et collaboration libéral hors infirmier —
  pourcentage, forfait mensuel, pourcentage plafonné (`LIBELLE_MODE`, `normaliserRetrocession`,
  section 296). Remplacement : pourcentage seul. Essai `essai_p44` : forfait 900 € et plafond
  1 200 € portés au PDF ; forfait sans montant refusé ; un mode envoyé sur un remplacement retombe
  à POURCENTAGE.
- **Traces** `CONFRERE_HORS_SOIGNECT` (ajout, activation ; type de poste seulement, sans nom).
- **Essai** (schéma `essai_p43`, comptes `.invalid`) : ajout 200, doublon 409, remplacement sans fin
  400 ; connexion refusée avant activation ; brouillon PDF généré ; activation sans CGU 400, avec
  CGU 200, lien réutilisé 400 ; le confrère accède au contrat ; l'annonce n'apparaît pas dans le fil
  d'un autre assistant ; écran vérifié dans le navigateur.
- **Limite connue** : « mot de passe oublié » sur un compte non activé permet de définir un mot de
  passe sans passer par l'acceptation des CGU (même chemin que les comptes d'éditeur, section 314).

### SECTION 363 — UNE MSP N'EMBAUCHE PAS : PAGES « MAISON DE SANTÉ » RÉÉCRITES (24/10)

- **Règle (JC, 24/10)** : « la MSP ne peut embaucher personne. Elle recouvre une SISA de membres
  autonomes. Son coordinateur ne peut qu'exprimer un besoin et mettre en relation. » Même chose
  pour les CPTS : les besoins du territoire suffisent, pas de compte recruteur ni d'annonces.
- **Corrige la section 299**, qui faisait « recruter » une MSP comme un cabinet (« publiez le poste
  de votre MSP », contrat pré-rempli). L'orientation des MSP vers le compte cabinet (d87be19) a été
  annulée (d2fb3e8).
- **Pages « maison de santé »** (kiné, infirmier ; `PORTES.MAISON_DE_SANTE`) :
  - titre « Votre maison de santé a besoin d'un … ? » ; accroche : le coordinateur déclare le
    besoin, les disponibles manifestent leur intérêt, la mise en relation se fait avec les membres,
    chaque membre publie depuis son propre compte ;
  - appel principal « Déclarer le besoin de la MSP » → demande de partenariat (`ctaPartenariat`,
    `lienPartenariat("MSP")`), pas une inscription ;
  - lien secondaire « Vous êtes membre de la MSP ? Publiez votre poste depuis votre compte
    cabinet » (`src=membre-…`) ;
  - bas de page commun (`basDePageMsp`) ; plus aucune mention de contrat ;
  - les candidats disponibles restent affichés, avec « ouvert·e au salariat ».
- **Page territoire** : « Vous coordonnez une maison de santé ? ».
- **Essai** (schéma `essai_p42`) : deux pages rendues, liens vérifiés, image de partage 200,
  aucune occurrence de « contrat ».
- **Audit des comptes de structure (même jour)** : un seul compte « Établissement », une profession
  par compte ; plusieurs professions par compte écarté pour l'instant (touche le fil et le score).

### SECTION 362 — PAGES « EMPLOI » ET « MAISON DE SANTÉ » : QUI EST MONTRÉ, SOUS QUELLE ÉTIQUETTE (24/10)

- **Constat** (24/10, production) : la page « emploi » (établissements) montrait tous les candidats,
  étiquetés « Remplaçant » ; le fil d'un établissement ne lui propose que ceux ouverts au salariat.
  Kinés : 45 montrés, 21 ouverts ; infirmiers : 5 montrés, 0 ouvert.
- **Principe (JC)** : une CPTS ou une MSP recherche un salarié OU un libéral ; un établissement
  (hôpital, clinique, EHPAD, SSR, SSIAD) recrute des salariés.
- **Page « emploi »** : seuls les candidats ouverts au salariat (`ouvertSalariat`), étiquetés
  « Candidat·e » — sauf profession salariée par nature (`contratFourniParEmployeur`, ex.
  aide-soignant), inchangée. Sans candidat : « Aucun candidat ouvert au salariat … pour le moment —
  publiez votre offre, elle sera visible dès qu'il y en aura. »
- **Page « maison de santé »** : tous les candidats, étiquette habituelle (« Remplaçant·e »,
  « Assistant·e »), plus « ouvert·e au salariat » quand le candidat l'a dit.
- **Reste ouvert** : le FIL d'une MSP inscrite comme établissement ne montre que les candidats
  ouverts au salariat — à régler dans l'audit des comptes de structure.
- **Essai** (schéma `essai_p40`, 3 candidats `.invalid`) : emploi-kine 1 candidat « Candidat·e » ;
  maison-de-sante-kine 2 candidats dont 1 badge ; emploi-infirmier : message d'absence.

### SECTION 361 — MESURE DES BESOINS : AFFICHAGES ET INTÉRÊTS, AVEC LE SEUIL D'AGRÉGATION (24/10)

- **Trace `BESOIN_VUE`** à chaque affichage d'un besoin : dans le fil (`/api/besoins/fil`), sur la
  page d'une structure et sur les pages métier (`besoinsPublics`, robots exclus via `estRobot`).
  Métadonnées : besoin, structure, lieu ; aucun identifiant de personne. Ce sont des affichages, pas
  des personnes distinctes.
- **Page de gestion** : sous chaque besoin publié, « publié jusqu'au … · N affichages · N
  intéressés ». Affichages lus avec le seuil d'agrégation (`affichagesLisibles`, `SEUIL_AGREGATION`
  = 5) : « aucun affichage », « moins de 5 affichages », puis le nombre. Les intéressés sont comptés
  et nommés (ils ont consenti à la transmission à la structure).
- **Essai** (schéma `essai_p39`, comptes `.invalid`) : aucun → moins de 5 (2 fils + 1 page ; le
  passage d'un robot n'est pas compté) → 5 affichages ; traces sans identifiant.

### SECTION 360 — BESOINS SUR LA PAGE PUBLIQUE DE LA STRUCTURE ET SUR LES PAGES MÉTIER (24/10)

- **Chargement commun** `lib/besoinsPublics` : besoins publiés et non échus, par profession et
  communes, ou par structure. Nom de la structure seulement avec son accord (sinon « une CPTS »…).
  Aucune donnée sur une personne. Affichage : `components/territoire/BlocBesoinsPublics` (composant
  serveur, sans interaction).
- **Page publique `/p`** : « Les besoins de notre territoire », ceux de la structure, profession
  nommée sur chaque ligne ; aucun sur une page de démonstration.
- **Pages métier** (`PagePorte`) : « Besoins du territoire », seulement sur les portes qui
  s'adressent aux soignants (celles qui leur montrent des employeurs : remplacement, poste salarié,
  territoire), pour la profession de la page et les communes du territoire. Pas sur les portes
  destinées aux employeurs (« emploi », « recrutement », « maison de santé »).
- **Appel à l'action** : créer un compte (profession préremplie, provenance de la page conservée
  pour la mesure) ou se connecter ; l'intérêt s'exprime ensuite depuis le fil, avec le consentement
  à la transmission du nom (section 358).
- **Essai** (schéma `essai_p37`) : `/p` avec accord « Oui » → nom affiché, besoin retiré absent ;
  accord « Non » → « déclaré par une CPTS », nom absent ; page remplacement infirmier → 2 besoins ;
  page emploi infirmier (établissements) et page remplacement kiné → aucun.

### SECTION 359 — BESOINS : L'ADMINISTRATION PRÉVENUE DE CHAQUE PUBLICATION, LISTE COMPLÈTE, RETRAIT MOTIVÉ (24/10)

- **Notification** (cloche, aucun email) à chaque publication : « à valider » pour la première d'une
  structure, « publié » ensuite.
- **`/admin/besoins`** (« Besoins du territoire ») : les besoins à valider, puis tous les autres
  (publiés, brouillons, archivés, 200 au plus) avec les soignants intéressés (nom — ils ont consenti
  à la transmission à la structure et à Soignect).
- **Retrait** d'un besoin publié par l'administration (`retirerBesoinAdmin`) : modération après coup
  des publications qui ne passent plus par la validation. Motif obligatoire, inscrit au journal (avec
  « Structure liée à l'administrateur » quand c'est le cas) ; le besoin est archivé.
- **Essai** (schéma `essai_p37`) : notifications « à valider » puis « publié » ; liste avec
  intéressé ; retrait sans motif → 400, avec motif → archivé, journal au nom de l'administrateur.

### SECTION 358 — LES BESOINS DU TERRITOIRE DANS LE FIL, AVEC UN CONTACT PAR CONSENTEMENT (24/10)

- **Décision de JC** : afficher les besoins dans le fil (après le correctif de pagination, section
  357) ; contact par transmission du nom avec consentement explicite, la structure n'ayant pas de
  messagerie Soignect.
- **Affichage** (`components/territoire/BesoinsDuFil`, `GET /api/besoins/fil`) : au-dessus du fil,
  pour les soignants de la profession du besoin (pas pour un établissement), au plus 3, les plus
  récents. Hors du classement des annonces : ni dans la pagination, ni devant une annonce. Étiquette
  « Besoin du territoire — déclaré par … » : le nom de la structure seulement si son accord de
  publication est noté (`PageClient.accord` = OUI, hors démonstration), sinon « une CPTS », « une
  maison de santé »… « Masquer » : 30 jours, dans ce navigateur.
- **« Je suis intéressé·e »** (`/api/besoins/[id]/interet`) : affiche d'abord le consentement
  (`consentementInteret`) — nom et profil transmis à la structure et à Soignect, retirable — puis
  « Transmettre mon nom ». Refusé sans consentement (400), pour une autre profession ou un
  établissement (403), sur un besoin non publié (409). Les éditeurs actifs de la structure sont
  prévenus dans la cloche (lien vers leur page de gestion), aucun email. Trace `BESOIN_INTERET`
  sans identifiant de personne. « Retirer mon intérêt » supprime la ligne.
- **Table** `BesoinInteret` (migration additive `20261024010000_besoin_interet`, appliquée en
  production le 24/10, RLS activée).
- **Page de gestion** : « N soignants intéressés » pour tous ; les noms (et profession, date) pour
  les éditeurs connectés seulement — ils ont consenti à la transmission à la structure, pas à
  quiconque détient le lien. Mise en relation : par le compte Soignect de l'éditeur ou par Soignect.
- **Essai** (schéma `essai_p36`, comptes `.invalid`) : infirmière → 1 besoin, « déclaré par une
  CPTS » (accord NON) ; kiné et établissement → 0 ; refus sans consentement, autre profession,
  établissement ; intérêt → notification de l'éditeur avec lien de gestion ; page de gestion : nom
  pour l'éditeur, nombre seul en consultation ; retrait → 0 ligne ; carte vue à l'écran.

### SECTION 357 — CORRECTIF DE PAGINATION DU FIL : CLASSEMENT GLOBAL, PUIS PAGE (23/10)

- **Le défaut** : `/api/feed` ne lisait que `limit` annonces (20) dans l'ordre SQL — note, puis date
  — et n'appliquait qu'ensuite le classement (cabinet fondateur, abonnements, partenaire CPTS,
  bonus saisonnier, priorité territoriale, densité). Une annonce au-delà des 20 premières lues ne
  pouvait jamais être remontée ; seule la priorité territoriale avait une requête de rattrapage
  (section 312). Au 23/10 : 43 annonces de remplaçants kiné et 23 de cabinets ouvertes. La vue
  liste, elle, s'arrêtait aux 20 premières.
- **Correctif** : lecture de toutes les annonces éligibles (au plus `PLAFOND_LECTURE_FIL` = 500),
  classement global (`ordonnerFil`), puis découpe de la page. La requête de rattrapage disparaît
  (couverte). Paramètre `apres` (position dans le classement) et en-tête `x-feed-restantes` ; la
  vue liste (côté cabinet) propose « Voir plus (N autres) ». La vue cartes est inchangée : les
  cartes choisies sortent du fil, l'appel suivant rend la suite du classement.
- **Coût** : seules les opérations de classement portent sur toutes les annonces lues ; tout ce qui
  suit (scores, traces, expurgation) porte sur la page, comme avant.
- **Essai** (schéma `essai_p35`, comptes `.invalid`) : 25 annonces de cabinets, dont un Boost et le
  fondateur notés 0 et les plus anciens — absents de la page 1 avec l'ancien code — → page 1 :
  fondateur, Boost, puis les autres ; `apres=20` → les 5 dernières, sans doublon (25 sur 25) ;
  côté cabinet, 20 puis 5 ; à l'écran, vue liste : 20 lignes, « Voir plus (5 autres) », 25 lignes.
  Les 7 tests du classement passent.

### SECTION 356 — ENCART RELU POUR ÊTRE COMPRIS SANS CONNAÎTRE L'APL (23/10)

- **Question de JC** : « que signifie 3e sur 32 ? vérifie l'intelligibilité du texte ». Relecture de
  chaque phrase comme un coordinateur de CPTS : « 3e sur 32 » se lisait comme un bon classement ;
  « APL 100,9 » était sans unité ni repère ; « cases », « palier », « réglage écrit » étaient du
  vocabulaire interne ; la réassurance figurait deux fois.
- **Réécrit** (`texteRecommandation`, rang et territoire dans lib/indicateursTerritoire) :
  - données : « Pointe-Noire est la 3ᵉ commune la moins bien dotée en kinésithérapeutes, sur 32 en
    Guadeloupe » ; « Indicateur d'accessibilité de la DREES (APL 2024) : 100,9, pour une commune
    médiane à 156,4. Plus il est bas, plus l'accès est difficile » (médiane calculée sur la même
    source, par profession, dans le département) ; « 4 kinésithérapeutes en libéral à Pointe-Noire,
    soit 6,9 pour 10 000 habitants (moyenne de la Guadeloupe : 24,5), plus N salariés (hôpital,
    clinique…) » ;
  - réglages : « 12 sur 12 zones à accès faible, selon les données, sont prioritaires sur votre
    page. Vous en avez ajouté ou ajusté N » (les niveaux ajustés comptent désormais) ;
  - propositions : « Faire connaître le manque de kinésithérapeutes à Pointe-Noire », « Classer … en
    « accès très faible » », « Rendre … prioritaire », « Pas de dermatologues recensés sur votre
    territoire » ; une seule phrase de réassurance, adaptée à l'action ; bouton « Préparer le
    brouillon… » ;
  - « Voir le calcul » : ce qu'est l'APL, le classement en quarts (convention Soignect), et pourquoi
    APL et densité peuvent diverger (communes voisines, distances, âge de la population).
- **Correction de règle** : « relever une priorité » ne conteste plus un écart d'un cran, que les
  règles autorisent sans explication (comme « abaisser »). Constaté sur la page Nord Basse-Terre,
  qui avait ajusté Pointe-Noire de « très faible » à « faible » le 23/10 à 21 h 53 (heure de
  Guadeloupe) : l'encart proposait aussitôt de revenir en arrière.
- **Essai** (schéma `essai_p34`, données publiques copiées, compte `.invalid`, à l'écran) : texte
  lisible de bout en bout ; ajustement d'un cran non contesté et compté dans « vos réglages ».

### SECTION 355 — LA DENSITÉ DE PRATICIENS PORTE SUR L'EXERCICE LIBÉRAL (23/10)

- **Remarque de JC** : les aides-soignants sont surreprésentés à Pointe-Noire à cause de l'hôpital
  Beauperthuy. Le biais vaut pour toutes les professions : l'Annuaire Santé compte chaque praticien
  là où il exerce, donc un établissement compte son personnel salarié dans sa commune.
- **Mesuré le 23/10** (infirmiers, pour 10 000 habitants, total / libéraux) : Pointe-Noire 111 / 35 ;
  Les Abymes (CHU) 215 / 28 ; Basse-Terre 403 / 89 ; Guadeloupe 92 / 30. Médecins généralistes :
  Basse-Terre 81 / 26, Guadeloupe 16 / 9.
- **Correctif** (`lib/indicateursTerritoire`) : la densité et la référence Guadeloupe comptent
  l'exercice libéral — la mesure pertinente pour l'accès aux soins de ville. L'encart affiche « N en
  libéral à … · X pour 10 000 hab. (Guadeloupe : Y) · M autres, salariés pour la plupart ». La règle
  « aucune activité déclarée » (R8) reste sur le total : une consultation hospitalière est une offre
  réelle, elle ne doit pas être présentée comme un manque.
- **Sur les pages réelles (calcul en lecture seule)** : Pointe-Noire, kiné 4 libéraux, 6,9 pour 10 000
  (Guadeloupe : 24,5) ; Capesterre-Belle-Eau, kiné 35 libéraux sur 37, 19,8 (24,5).

### SECTION 354 — INCIDENT : PAGES D'ADMINISTRATION LISIBLES SANS SESSION — CLOS (22-23/10)

- **Constat (22/10)** : sans session, une page `/admin/*` répondait une redirection (307) dont le
  corps contenait déjà les données lues par la page — le layout redirigeait, mais Next rend layout et
  page en parallèle, et les pages lisaient la base sans contrôle propre.
- **Exposé** (déduit du code, non prouvé pour la période ancienne) : emails et noms des comptes
  (Utilisateurs, Profils, Annonces, Statistiques, Désirabilité, Diffusion), commentaires des
  recommandations, emails des éditeurs (Priorités), liens d'édition et liens publics des 2 pages
  clients (Pages clients, depuis le 20/10). Téléphones non transmis par la page Utilisateurs.
  Période : probablement depuis la création de chaque page (01/07/2026 pour la plupart) jusqu'au
  correctif. Accès effectifs : **inconnus** (journaux Vercel limités à 1 heure, consultations non
  tracées).
- **Correctif** `cf51f62` (22/10, 15 h 09 heure de Guadeloupe) : `exigerAdmin()` en tête de chaque
  page d'administration.
- **Vérification (23/10, sans session, en production)** : les 15 pages d'administration redirigent
  sans aucune donnée ; les 30 routes `/api/admin/*` répondent 401 ou 403.
- **Suites** : liens d'édition des 2 pages clients régénérés par JC le 23/10 (vers 21 h 17, heure de
  Guadeloupe) ; question du signalement à la CNIL traitée par JC le 23/10. **Incident clos.**

### SECTION 353 — DENSITÉ DE PRATICIENS DANS L'ENCART, RÈGLE « AUCUNE ACTIVITÉ DÉCLARÉE » (23/10)

- **Indicateur** (`lib/indicateursTerritoire`, source unique) : praticiens recensés pour 10 000
  habitants, comparés à la Guadeloupe entière calculée de la même façon (Saint-Martin et
  Saint-Barthélemy exclus de la référence). Données : section 352. Une profession absente de la
  source donne « inconnu », jamais zéro.
- **Dans l'encart** : chaque proposition qui porte sur une case montre « N praticiens recensés à … ·
  X pour 10 000 hab. (Guadeloupe : Y) » ; « Voir le calcul » cite l'Annuaire Santé (date
  d'extraction) et la population (INSEE 2023), et rappelle qu'un praticien compte dans chaque
  commune où il exerce et que les aides-soignants ne sont recensés que lorsqu'une structure les a
  enregistrés (trop partiel pour un indicateur).
- **Règle R8 `PERIMETRE_SANS_PRATICIEN`** : pour une profession affichée sans APL mais présente dans
  l'Annuaire Santé, si AUCUN praticien n'a d'activité déclarée sur tout le périmètre, l'encart le
  dit — en précisant que les patients peuvent consulter ailleurs, que c'est une indication et non un
  constat de manque — et propose « Préparer… » sur la commune la plus peuplée (case libre, plafond
  de besoins non atteint). Avec au moins un praticien : rien. « Données insuffisantes » ne vaut plus
  que pour les professions sans donnée exploitable (aide-soignant : recensement trop partiel, voir
  section 352).
- **Sur les pages réelles (calcul en lecture seule)** : Nord Basse-Terre — kiné à Pointe-Noire,
  4 praticiens, 6,9 pour 10 000 (Guadeloupe : 26,5). Horizon (démonstration) — aucun dermatologue
  sur ses 3 communes (Guadeloupe : 0,5 pour 10 000) ; « données insuffisantes » pour les
  aides-soignants seulement.
- **Essai** (schéma `essai_p33`, données publiques copiées, compte `.invalid`, à l'écran) : encart
  R8 avec chiffres et sources ; « Préparer… » → formulaire prérempli sur Petit-Bourg, la commune la
  plus peuplée du périmètre.

### SECTION 352 — IMPORT DES POPULATIONS ET DES EFFECTIFS DE SANTÉ PAR COMMUNE (23/10)

- **Tables** (migration additive `20261023200000_demographie_effectifs`, appliquée en production le
  23/10, RLS activée) : `DemographieCommune` (population par commune, source, millésime) et
  `EffectifPraticiens` (praticiens par commune et profession, dont libéraux, source, date
  d'extraction). **Des totaux seulement** : aucun nom, aucun identifiant conservé.
- **Script** `scripts/import-demographie.mjs` (simulation par défaut, `--apply` remplace les
  données). Sources publiques, Licence Ouverte :
  - population : API Découpage administratif (geo.api.gouv.fr, Etalab), qui cite les populations
    de référence INSEE 2023 (au 1er janvier 2023, en vigueur au 1er janvier 2026) — millésime noté
    par le script, **à vérifier** à chaque import (l'API ne le renvoie pas) ;
  - praticiens : ANS, Annuaire Santé, extraction en libre accès « personne-activité » (data.gouv.fr),
    **lue en flux** (environ 800 Mo, rien sur le disque), communes 971, 977, 978. Une personne est
    comptée une fois par commune d'exercice, grâce à son identifiant RPPS, qui ne quitte pas la
    mémoire du script.
- **Correspondances** : kiné 70, infirmier 60, sage-femme 50, dentiste 40, orthophoniste 91,
  orthoptiste 92 ; médecins par savoir-faire (généraliste SM53/SM26/SM54, dermatologie SM15, etc.).
  Gynécologie : médicale seulement (pas la gynécologie-obstétrique SM20). Anciens codes de
  Saint-Barthélemy (97123) et Saint-Martin (97127) regroupés sous 97701 et 97801.
- **Non couvert** : aide-soignant. **Correction du 23/10** (remarque de JC) : il figure bien dans
  l'extraction, mais comme « acteur caractérisé par un rôle » (code 99, rôle 313) et seulement quand
  une structure l'a enregistré — 4 271 en France, 84 en 971/977/978, tous salariés, concentrés là où
  une structure les a inscrits (Sainte-Rose 16, Pointe-Noire 12, aucun à Pointe-à-Pitre). Trop partiel
  pour une densité : non importé, « données insuffisantes » maintenu.
- **Import du 23/10** : 34 communes (population de la Guadeloupe : 384 160), extraction du
  22/10/2026, 266 totaux commune × profession. Exemple de cohérence : Pointe-Noire, 4 kinés (APL
  3ᵉ sur 32).

### SECTION 351 — PAGE DE GESTION SIMPLIFIÉE POUR UNE MAISON DE SANTÉ (23/10)

- **Demande de JC** : le même type de page que pour les CPTS, en plus simple, pour les MSP. Pas de
  nouvelle page : `/gestion/<jeton>` s'adapte (`simple` = structure de type MSP ; l'offre MSP porte
  1 commune et 8 cases). Mêmes blocs, mêmes règles, mêmes routes, mêmes contrôles.
- **Ce qui change pour une MSP** : titre « Votre maison de santé — … » ; « Professions
  prioritaires » sur sa commune au lieu de « Zones prioritaires » ; journal replié (« Afficher le
  journal », avec le nombre d'entrées).
- **Ce qui change pour tout périmètre d'une seule commune** : la commune s'affiche sans liste
  déroulante dans l'ajout de priorité et dans le formulaire de besoin ; « L'APL de votre commune ».
- **Choix par défaut** (JC n'a pas tranché) : la MSP garde ses priorités, limitées à sa commune —
  c'est ce que porte l'offre MSP. Encart et besoins inchangés.
- **Essai** (schéma `essai_p32`, compte `.invalid`) : MSP d'une commune → titre, « Professions
  prioritaires », commune affichée sans liste (priorités et besoins), journal replié ; CPTS de deux
  communes → page identique à avant.

### SECTION 350 — ENCART : « PRÉPARER UN BESOIN » OUVRE LE FORMULAIRE PRÉREMPLI (23/10)

- **Règle R5** `PREPARER_BESOIN` (lib/recommandationTerritoire) : une commune du premier quart
  (palier 2) pour une profession affichée par la page, sans besoin en cours sur la case (brouillon,
  à valider ou publié — toutes structures). **Une proposition par profession** : la commune la
  moins bien placée. Aucune si la structure a déjà ses 10 besoins actifs ; information seule sur une
  page de démonstration. Ordre : après « régler une commune », avant « données insuffisantes ».
- **« Préparer… »** ouvre le formulaire du bloc Besoins prérempli (commune, profession), le met en
  évidence et y amène l'éditeur ; rien n'est enregistré avant qu'il ne relise et enregistre.
  Trace `preremplie` comme les autres règles.
- **Effet en production** : la CPTS Nord Basse-Terre, qui voyait « Rien à proposer », verra une
  proposition de besoin par profession disposant d'une APL (communes du premier quart).
- **Essai** (schéma `essai_p31`, compte `.invalid`, à l'écran) : périmètre Pointe-Noire (3ᵉ sur 32)
  et Deshaies (4ᵉ) pour le kiné → une proposition, Pointe-Noire ; « Préparer… » → formulaire
  prérempli et surligné ; brouillon enregistré → la proposition passe à Deshaies ; traces
  `affichee` et `preremplie`.

### SECTION 349 — ÉCRAN DES BESOINS DANS LA PAGE DE GESTION (23/10)

- **Où** : `/gestion/<jeton>`, bloc « Besoins du territoire » après « Zones prioritaires »
  (`components/territoire/BlocBesoins`). Règles et libellés lus dans lib/besoinTerritoire ;
  enregistrement par `/api/page-client/<jeton>/besoins` (éditeur nommé).
- **Ce qu'on y fait** : préparer un besoin (commune du périmètre, profession, spécialité
  facultative, nature, texte, ce que la structure propose) ; **aperçu** tel que les soignants le
  liront (étiquette « Besoin du territoire — déclaré par … », « déclaré par la structure », contact
  par la messagerie) ; enregistrer le brouillon ; le modifier ; demander la publication
  (« Demander la publication » tant que la structure n'a aucun besoin validé, « Publier » ensuite) ;
  renouveler (90 jours) ; archiver. Compteur « N / 10 besoins actifs ». Motif d'un refus affiché
  sur le brouillon. Archivés repliés. Critères de validation dépliables.
- **Contrôles à la saisie** (longueur, numéro, email, lien) identiques à ceux du serveur, qui
  reste seul juge.
- **Consultation sans session** : la liste seule, sans aucun bouton. **Page de démonstration** :
  lecture seule, avec la mention « les besoins s'ouvrent avec l'abonnement ».
- Aucun affichage pour les soignants à ce stade (voir section 345, point 3).
- **Essai** (schéma `essai_p30`, comptes `.invalid`, à l'écran) : numéro dans le texte → message et
  aperçu bloqué ; aperçu ; brouillon ; demande → « en attente » ; refus motivé → brouillon avec le
  motif ; nouvelle demande et validation → publié jusqu'au 21/01/2027 ; renouvellement ; second
  besoin publié directement ; archivage ; consultation sans bouton ; journal complet (9 lignes).

### SECTION 348 — PREMIUM ET BOOST FERMÉS TANT QUE LA VENTE EST FERMÉE OU LE MODE GRATUIT ACTIF (23/10)

- **Constat** (audit Stripe du 23/10) : `VENTE_EN_LIGNE_OUVERTE` ne fermait que le forfait
  Structure et les liens partenaires. Premium (9 €) et Boost (29 €) restaient payables depuis
  `/premium`, les 6 variables Stripe étant présentes en production, alors que le mode gratuit
  débloque déjà tout.
- **Décision de JC** : les fermer. Règle unique `souscriptionEnLigneOuverte(freeAccessMode)`
  (lib/tarifsPartenaire) = vente ouverte ET mode gratuit inactif. Appliquée à la route de paiement
  (403 pour Premium, Boost et Structure, avant tout appel à Stripe), à `/premium` (ni prix ni
  bouton, la phrase de gratuité et « l'abonnement n'est pas ouvert à la souscription en ligne »),
  au bouton « Passer Premium » et à la mention de l'offre Structure de « Mon compte », à la
  pastille de l'en-tête et au bandeau de découverte.
- **Pour rouvrir** : passer `VENTE_EN_LIGNE_OUVERTE` à true ET quitter le mode gratuit
  (/admin/config). Avant : les points de l'audit Stripe (facturation des 20 € par contrat, réglages
  du tableau de bord, TVA, établissements publics).
- **Essai** (schéma `essai_p29`, compte `.invalid`, fausse clé Stripe pour atteindre la règle) :
  mode gratuit inactif puis actif → Premium, Boost, Structure refusés (403) ; « Passer Premium » et
  pastille absents ; `/premium` à l'écran : ni prix ni bouton. Aucun appel à Stripe.

### SECTION 347 — CABINET FONDATEUR TOUJOURS EN TÊTE DU FIL, PAR CONSTRUCTION (23/10)

- **Décision de JC (23/10)** : le bonus « cabinet fondateur » est maintenu (avantage en nature
  voulu) et doit être STRICTEMENT au-dessus de l'avantage CPTS et de tout autre.
- **Constat** : le fondateur valait 100 (`getDesirabilityPercent`), mais un abonnement Boost (80)
  avec le bonus partenaire CPTS (+20) valait aussi 100 (égalité), et le boost territorial s'ajoute
  au score de base : Premium + CPTS (70) en commune prioritaire (+35) = 105, devant le fondateur.
  Vérifié avec l'ancien algorithme : `premium+cpts+zone > boost+cpts > fondateur`. Aucun cabinet
  réel n'atteint ces scores au 23/10.
- **Correctif** : `ordonnerFil` (lib/boostTerritorial) pose les annonces des cabinets fondateurs
  AVANT tout score, puis ordonne le reste par `ordonnerAvecDensite` (densité 1 sur 3 et boost
  territorial inchangés, la fenêtre commence après elles). Sans fondateur dans le fil, l'ordre est
  identique à l'ancien. Le fil (`/api/feed`) l'utilise.
- **Mention retirée (23/10, décision de JC)** : « le cabinet fondateur de la plateforme apparaît
  en premier » a été ajoutée puis retirée le même jour (« ça n'a pas à être connu »), avec son
  en-tête `x-feed-fondateur-en-tete`. L'ordre, lui, reste garanti par `ordonnerFil`. La mention de
  transparence du fil dit toujours que les comptes abonnés et partenaires apparaissent en premier.
- **Tests** (`npm test`, `src/lib/__tests__/classementFondateur.test.ts`, 7 cas) : égalité Boost +
  CPTS, Premium + CPTS + boost maximal, densité 1 sur 3 avec plusieurs annonces boostées, override
  administrateur à 100, plusieurs annonces fondatrices, ordre inchangé sans fondateur. **Essai de bout
  en bout** (schéma `essai_p28`) : fil d'un candidat kiné → fondateur > Premium + CPTS en zone >
  Boost + CPTS ; en-tête à 1.

### SECTION 346 — LOGO : PNG OU JPEG, 1 MO, SVG REFUSÉ, JAMAIS SUR UNE PAGE DE DÉMONSTRATION (23/10)

Décisions de JC (23/10) sur la section 344 :
- **Formats** : PNG ou JPEG seulement, 1 Mo au plus. Le type déclaré ne suffit pas : le contenu est
  relu, et un SVG ou un WebP présenté comme PNG est refusé.
- **Affichage** : page publique `/p` seulement si l'accord est « Oui » **et** que la page n'est pas
  une démonstration (même si l'accord y est noté) ; page de gestion d'une démonstration : pas de
  logo.
- **Stockage sans transformation d'image Vercel** : le logo est réécrit une fois au dépôt (PNG de
  512 px au plus, métadonnées retirées), dans la fonction, puis servi tel quel depuis le stockage
  par une balise `<img>` — aucune URL `/_next/image`, aucun quota de transformations consommé.
- **Essai** (schéma `essai_p27`) : SVG (déclaré SVG ou PNG), WebP (déclaré WebP ou PNG), fichier de
  1 Mo + 1 octet → 400 ; PNG et JPEG → 200 ; page publique avec accord « Oui » → logo ; page de
  démonstration avec accord « Oui » → pas de logo (publique comme gestion) ; accord « Non » → pas de
  logo ; aucune URL `/_next/image`. Logos d'essai retirés, dossier de stockage vide.

### SECTION 345 — BESOINS : CRITÈRES DE VALIDATION ÉCRITS, VALIDATEUR NOMMÉ, STRUCTURE LIÉE À L'ADMINISTRATEUR (23/10)

- **Décisions de JC (23/10)** : 90 jours renouvelables ; 10 besoins actifs par structure, pour
  toutes, pendant le pilote, à réviser après usage.
- **Critères de validation** écrits (`CRITERES_VALIDATION`, lib/besoinTerritoire), affichés sur
  `/admin/besoins` : manque du territoire et non offre d'un employeur ; texte factuel, sans
  promesse ; aucune coordonnée, aucun lien, aucune personne nommée ; pas de doublon (communes
  voisines à vérifier) ; ton respectueux ; lien avec l'administrateur inscrit au journal, sans
  avantage d'affichage. **Rédigés par moi, à valider par JC.**
- **Validateur nommé** au journal : `auteurId` (compte) et `auteurNom` = nom de profil +
  « (administration) ».
- **« Structure liée à l'administrateur »** : règle générale, sans nom de structure dans le code —
  un administrateur est éditeur nommé actif de la structure (`structureLieeAdmin`). La mention
  s'affiche sur l'écran de validation et s'inscrit dans le motif du journal (validation comme
  refus). Au 23/10, elle vaut pour la CPTS Nord Basse-Terre.
- **Réponses à JC (23/10)** :
  1. RLS active sur `BesoinTerritoire` et `JournalBesoin` ; journal en ajout seul par déclencheurs
     SQL (modification, suppression et vidage refusés) — vérifié en production.
  2. Après la première validation : un besoin publié ne se modifie plus (seul un brouillon se
     modifie) ; chaque nouveau besoin d'une structure validée est publié sans relecture, mais tout
     texte (création, modification) passe le filtre automatique (`contientUnNumero`, emails,
     liens).
  3. Aucun usage de `BesoinTerritoire` hors de ses propres fichiers : `EST_UNE_OFFRE`, fil et
     statistiques d'ouverture inchangés. Aucun affichage dans le fil avant la correction de la
     pagination et l'ouverture de la profession concernée.
  5. Les notifications de validation sont internes (cloche) : `createNotification` n'écrit qu'en
     base, aucun email.
- **Essai** (schéma `essai_p27`, comptes `.invalid`) : critères affichés ; mention présente pour la
  structure dont un administrateur est éditeur, absente sinon ; journal VALIDATION et REFUS avec
  validateur nommé et motif.

### SECTION 344 — LOGO D'UNE STRUCTURE, DÉPOSÉ DEPUIS L'ADMINISTRATION (23/10)

- **Demande de JC.** Dans `/admin/pages`, chaque structure a une ligne « Logo » : déposer,
  remplacer, retirer (administration seulement, `/api/admin/clients/<id>/logo`).
- **Traitement** (`lib/logoClient`, source unique) : PNG, JPEG ou WebP, 2 Mo au plus ; le fichier
  est réécrit en PNG de 512 px au plus (transparence conservée, métadonnées retirées), stocké dans le
  bucket public `avatars` sous `structures/<clientId>.png`. Un fichier qui n'est pas une image est
  refusé.
- **Affichage** : page de gestion de la structure (toujours) ; page publique `/p` **seulement si
  l'accord est « Oui »**, même règle que le nom.
- **Migration** additive `20261023190000_logo_client` (colonne `ClientInstitutionnel.logoUrl`),
  appliquée en production le 23/10 ; aucun logo déposé.
- **Essai** (schéma `essai_p26`, comptes `.invalid`) : non-administrateur et anonyme → 403 ; GIF,
  faux PNG, fichier trop lourd → 400 ; dépôt d'un 1200 × 600 → stocké en 512 × 256 ; page publique
  sans accord → pas de logo, avec accord → logo ; retrait → fichier supprimé du stockage, champ vidé.

### SECTION 343 — OBJET « BESOIN DU TERRITOIRE » : TABLE, JOURNAL, GARDE-FOUS (23/10)

Étape 2 du chantier, lancée par JC le 23/10. Pas encore d'écran éditeur ni d'affichage (fil, /p,
pages métier) : ce sont les étapes suivantes.

- **Table distincte** `BesoinTerritoire` (migration additive `20261023180000_besoin_territoire`,
  appliquée en production le 23/10 via `prisma db execute`, RLS activée, 0 ligne) : structure,
  commune du périmètre, profession, spécialité facultative, nature (installation libérale, exercice
  en MSP, vacations, poste salarié), texte, ce que la structure propose (« déclaré par la
  structure »), statut, échéance. Aucun lien avec `Mission` : `EST_UNE_OFFRE`, statistiques
  d'ouverture et contrats inchangés.
- **Journal** `JournalBesoin` en ajout seul (déclencheurs SQL), sans clé étrangère, au nom de
  l'auteur : création, modification, demande de publication, validation, refus, publication,
  renouvellement, archivage.
- **Cycle** : brouillon → première publication d'une structure **à valider** par l'administration
  (`/admin/besoins`, notification « besoin ») → publié 90 jours, renouvelable → archivé. Les
  publications suivantes d'une structure déjà validée sont directes. Un refus se motive et renvoie
  en brouillon. Seul un brouillon se modifie. Échéance passée : archivé automatiquement (journal
  « Soignect (échéance) ») avant tout contrôle.
- **Garde-fous** (lib/besoinTerritoire, source unique) : aucun numéro, email ni lien dans les
  textes (contact par la messagerie Soignect) ; commune du périmètre de la page ; un seul besoin
  actif par commune × profession × spécialité, toutes structures (premier arrivé), tenu aussi par
  un index unique partiel en base ; 10 besoins actifs par structure. **À valider par JC** : 90 jours
  et 10 besoins.
- **Pilotage** depuis la page de gestion de la structure (`/api/page-client/<jeton>/besoins`,
  éditeurs nommés ; page de démonstration en lecture seule). Demande de JC : une page du même type,
  plus simple, pour les MSP — à faire.
- **Contact provisoire** : la structure n'a pas de compte Soignect ; la messagerie suppose le point
  « structure typée ». En attendant : un bouton « Je suis intéressé » (étape « affichage »).
- **Essai** (schéma `essai_p25`, migration rejouée, comptes `.invalid`) : numéro, email, commune
  hors périmètre → 400 ; sans session → 403 ; démo → 409 ; refus sans motif → 400 ; refus motivé →
  brouillon ; validation → publié 90 jours ; même case par une autre structure → 409 ; autre
  spécialité → acceptée ; 2ᵉ besoin d'une structure validée → publié directement ; renouvellement,
  archivage ; échéance passée → archivé ; doublon actif inséré en SQL → refusé par l'index ;
  modification ou suppression du journal → refusée.

### SECTION 342 — « APPLIQUER… » PRÉREMPLIT LE RÉGLAGE, L'ÉDITEUR CONFIRME (23/10)

Étape 4. Sur une proposition qui a une action (éditeur connecté, page réelle) :
- **régler une commune non réglée** → le formulaire « Ajouter » est prérempli (commune,
  profession, niveau du palier APL) et mis en évidence ;
- **relever / abaisser** → le réglage de la case s'ouvre au niveau du palier ;
- **priorité échue / case sans fondement APL** → « Voir la priorité… » amène à la case, où
  « Retirer » reste le bouton habituel.
Rien n'est enregistré par l'encart : l'éditeur confirme avec le bouton existant, qui passe par les
mêmes contrôles (justification, chevauchement, plafond) et écrit le journal en ajout seul. La
trace `preremplie` compte le geste, le journal prouve l'application.
- **Essai** (schéma `essai_p24`) : « Appliquer… » sur Capesterre-Belle-Eau / kinésithérapeute →
  formulaire prérempli et surligné ; « Ajouter » → priorité déclarée niveau 2, journal
  « CREATION » au nom de l'éditeur, la proposition disparaît.

### SECTION 341 — ENCART « RECOMMANDATION SOIGNECT » SUR LA PAGE DE GESTION (23/10)

Étape 3 du chantier « diagnostic du territoire », validée par JC le 23/10. Données : l'APL seule
(DREES, en base) ; les imports INSEE et annuaire santé restent à faire.

- **En tête de `/gestion/<jeton>`**, fond sombre contrasté : ce que montrent les données (rang et
  APL de la case), vos réglages (cases désignées par l'APL qui ont une priorité, réglages écrits
  par la structure), la recommandation et sa raison, « Voir le calcul » (source, millésime, date
  d'import, règle des paliers, limites de l'APL). Mention fixe : « Indicatif. Calculé à partir de
  données publiques. Ce n'est pas un zonage officiel. » États : « Rien à proposer », « Données
  insuffisantes ». Une proposition principale, les autres sur demande.
- **Source unique** `lib/recommandationTerritoire` (pur) : règles, ordre, modèles de phrases,
  mention. Dans l'ordre : priorité échue ; relever ; abaisser (écart de plus d'un cran) ; retirer
  une case ajoutée sans fondement APL ; régler une commune non réglée (palier ≥ 1, professions de la
  page) ; données insuffisantes (professions affichées sans APL, en une ligne) ; date de revue à
  moins de 30 jours. Plafond de cases atteint : la proposition le dit, sans action ni invitation à
  changer d'offre. Page de démonstration : information seule. Même calcul pour toutes les
  structures. Aucun modèle de langage.
- **Chargement** `lib/recommandationTerritoireServeur`, partagé par la page et par la route de
  traces ; les textes sont remplis côté serveur.
- **Traces** `RECOMMANDATION_TERRITOIRE` (`POST /api/page-client/<jeton>/recommandation`) :
  affichée, ignorée (et préremplie, étape 4). Structure, règle, commune, profession ; aucune donnée
  personnelle. Seule une proposition réellement calculée pour la page est acceptée (404 sinon).
  « Ignorer » : éditeurs seulement, masqué 30 jours dans ce navigateur.
- **Essai** (schéma `essai_p24`, comptes `.invalid`) : les 7 règles se déclenchent dans l'ordre ;
  consultation sans session : encart sans bouton ; ignorée → masquée après rechargement ; clé
  inventée ou jeton faux → 404 ; « Régler », « Retirer » et l'accès anonyme refusé (403) inchangés.

### SECTION 340 — AUCUN NOM DANS LES DONNÉES GOOGLE JOBS D'UNE ANNONCE PUBLIQUE (23/10)

- **Constat** (audit anonyme de la production, 23/10) : sur les 76 annonces ouvertes, le nom du
  profil sortait en clair dans `hiringOrganization.name` du JobPosting, deux fois par page (balise
  de script et données de rendu), alors que l'écran le réserve aux membres. Les 53 annonces de
  candidats étaient aussi décrites comme des offres d'emploi, leur auteur comme « employeur ».
  Ailleurs (plan du site, pages de diffusion, page partenaire, module CPTS, API publiques, titres,
  descriptions, images de partage) : aucun nom de profil. Les mentions légales nomment l'éditeur
  du site, comme la loi l'exige.
- **Arbitrage de JC** : `hiringOrganization.name` = « Cabinet de santé » ou « Établissement de
  santé », jamais un nom ; aucune donnée structurée pour une annonce de candidat. Le nom n'est
  plus lu par la page d'annonce ni par les trois pages « remplacement kiné » (il n'y était pas
  affiché).
- **Restent, signalés à JC, non traités** : 3 accroches de candidats contiennent leur prénom
  (texte saisi par eux, entier dans les cartes des pages de diffusion) ; la photo du profil sert de
  fond à l'image de partage, candidats compris ; `check-email` dit si une adresse a un compte.
- **Essai** (schéma `essai_p22`, comptes `.invalid`) : cabinet → « Cabinet de santé »,
  établissement → « Établissement de santé », candidat → aucune donnée structurée ; aucun nom sur
  les pages de diffusion ni dans le plan du site.

### SECTION 339 — PACK WHATSAPP DE LA SEMAINE, À ENVOYER À LA MAIN (23/10)

- **Demande de JC** : vu l'usage de WhatsApp aux Antilles, les notifications devraient passer par
  l'API WhatsApp Business ; en attendant l'abonnement, un pack de messages à valider à la main
  chaque semaine.
- **`/admin/whatsapp`** (administrateurs, `exigerAdmin`) : pour les comptes qui ont accepté
  WhatsApp et donné un numéro, sur les 7 derniers jours (`PACK_JOURS`), une ligne par motif :
  « Nouvelle inscription » (compte créé dans la période) et « Activité en attente » (notifications
  non lues de type message, mise en relation, signature, intérêt). Bouton « Ouvrir WhatsApp » :
  lien `wa.me` fabriqué au clic par `/api/admin/whatsapp` (consentement revérifié), message
  pré-rempli et modifiable, envoyé par l'administrateur. Rien ne part seul.
- **Source unique** : textes dans `texteWhatsapp` (lib/whatsapp), règle « qui reçoit quoi » dans
  `packWhatsappDeLaSemaine` (lib/packWhatsapp) — la future file d'envoi de l'API Business.
- La trace `WHATSAPP_OUVERT` porte le motif ; une ligne ouverte dans la période s'affiche
  « Ouvert le … ». Aucun numéro dans la page ; la trace ne dit pas si le message est parti.
- **Essai** (schéma `essai_p23`, comptes `.invalid`) : seul le compte consentant apparaît, avec ses
  deux motifs ; ouverture « bienvenue » → texte de bienvenue ; compte sans accord → 409 ; anonyme
  → 403 (route) et 307 (page) ; après ouverture, 1 message restant sur 2.

### SECTION 338 — CONSENTEMENT WHATSAPP PROPOSÉ AUSSI À L'INSCRIPTION (23/10)

- **Arbitrage de JC (23/10)**, qui revient sur la section 292 (« ici et pas à l'inscription ») :
  au 23/10, 105 comptes sur 115 ont un téléphone mais 2 seulement ont accepté WhatsApp, parce que
  l'accord ne se donnait que dans « Mon compte ».
- La case « Me joindre sur WhatsApp » apparaît sous le téléphone dès qu'un numéro est saisi,
  **non cochée**. Mêmes mots que « Mon compte » : `CONSENTEMENT_WHATSAPP` (lib/whatsapp), source
  unique lue par les deux écrans. Le serveur n'enregistre l'accord qu'avec un numéro.
- **Essai** (schéma `essai_p23`, comptes `.invalid`) : numéro et accord → accord enregistré ;
  accord sans numéro → refusé ; numéro sans accord → pas d'accord. À l'écran : case absente sans
  numéro, présente et décochée avec.

### SECTION 337 — CORRIGÉ : MESSAGE AFFICHÉ EN DOUBLE QUAND LE PREMIER CHARGEMENT DÉPASSE 3 S (23/10)

- **Constat** (essai local du 23/10, section 333) : à l'ouverture d'une conversation, si le premier
  chargement des messages met plus de 3 s, la première interrogation périodique part avant lui,
  sans repère de date (`lastTimestampRef` encore vide) : elle récupère toute la liste et l'ajoute à
  la suite. Le même message s'affiche alors deux fois. Vu une fois, pendant la compilation de la
  route en local ; en production, un démarrage à froid lent peut produire la même chose.
- **Logique en cause antérieure** à la mise en pause onglet caché (`bcc4c49`), inchangée par elle.
- **Piste, non engagée** : n'ajouter que les messages dont l'identifiant n'est pas déjà affiché, ou
  ne lancer l'interrogation qu'après le premier chargement. Arbitrage de JC : on le traitera plus tard.

- **Corrigé le 24/10** : l'interrogation périodique attend la fin du premier chargement
  (`premierChargementRef`), et les messages reçus sont fusionnés par identifiant ; la version
  provisoire d'un message envoyé est retirée si l'interrogation a déjà rapporté le message réel.
  Essai (schéma `essai_p38`, serveur fraîchement démarré, premier chargement mesuré à 4,1 s) : le
  message existant s'affiche une fois ; un message envoyé s'affiche une fois après plusieurs
  interrogations.

### SECTION 336 — TRACE D'OUVERTURE DE L'INSCRIPTION CONFIÉE À `waitUntil` (23/10)

- L'écriture attendue (section 329) ajoutait ~450 ms à l'ouverture de `/register` : fonctions à
  Washington (`iad1`), base à Paris. Elle est désormais confiée à `waitUntil`
  (`@vercel/functions`, version épinglée 3.9.11) : la réponse part tout de suite, Vercel garde la
  fonction en vie jusqu'à la fin de l'écriture. Hors Vercel, l'écriture suit son cours.
- **Décision de JC (23/10)** : la région des fonctions doit être proche de la base (Paris). Essai
  de `cdg1` sur une préproduction après le passage au plan Pro, mesuré avant/après depuis la
  Guadeloupe sur `/register`, une page emploi et le fil.

### SECTION 335 — ÉTIQUETTE « ROBOT » SUR LA TRACE DES VISITES D'ANNONCES (23/10)

- Le pic du 22/10 (1 380 passages sur 46 annonces publiques en deux heures, jusqu'à 98 par minute)
  n'a pas pu être attribué : la trace `FACEBOOK_GROUP_CLICK` ne gardait ni user-agent ni étiquette.
- Elle porte désormais `robot`, calculé par le MÊME motif que les pages d'entrée (`estRobot`,
  lib/traceLanding, désormais exporté) : on étiquette, on n'exclut pas. Aucun compteur existant
  ne change ; les lignes passées restent sans étiquette.
- **Essai** (schéma `essai_p22`) : navigateur → `robot: false` ; Googlebot → `robot: true`, avec
  la provenance `src` conservée ; trace des pages d'entrée inchangée.

### SECTION 334 — LE 404 DE L'IMAGE DE PARTAGE D'UNE ANNONCE ÉCHUE MIS EN CACHE (23/10)

- **Mesure** (journaux Vercel, une heure, 23/10) : 24 appels de `/annonce/[id]/opengraph-image`,
  tous `facebookexternalhit` ; 18 sont des 404 sur 3 annonces échues, par rafales de 3 à 9 dans la
  même seconde, et 6 des relais 200. Aucun recalcul. Le CDN gardait les 200 (MISS puis HIT) mais
  jamais les 404 (`max-age=0`, MISS à chaque appel).
- **Correctif** : le 404 porte `public, max-age=3600, s-maxage=86400`, comme le 200. Une annonce
  rouverte publie sa vignette stockée, pas cette URL ; un déploiement vide le cache.
- **Essai** (schéma `essai_p21`) : annonce ouverte → 200 image ; échue et inexistante → 404 avec
  l'en-tête de cache.

### SECTION 333 — CLOCHE ET CONVERSATION EN PAUSE QUAND L'ONGLET EST CACHÉ (23/10)

- **Relevé** : dans les journaux Vercel, un onglet oublié appelait `/api/notifications` chaque
  minute (214 appels en 12 h), et une conversation ouverte interroge le serveur toutes les 3 s, soit
  1 200 appels par heure si elle reste ouverte onglet caché : le seul emballement possible repéré.
- **Correctif** : une seule règle, `lib/useRafraichissementVisible`, pour la cloche (60 s) et la
  conversation (3 s). Onglet caché : plus aucun appel. Au retour : un chargement immédiat, puis le
  rythme habituel. Rien ne change à l'écran.
- **Essai** (23/10, schéma `essai_p21`, comptes `.invalid`) : conversation ouverte, 11 appels en
  30 s visible ; 70 s cachée, 1 appel (déjà parti) ; au retour, un appel dans la seconde et le
  rythme reprend.
- **Constaté, non corrigé** (existant, logique inchangée) : si le premier chargement de la
  conversation dépasse 3 s, la première interrogation part sans repère et le message s'affiche en
  double. Vu une fois en local pendant la compilation de la route.

### SECTION 332 — IMAGES DE PARTAGE DES PAGES DE DIFFUSION FABRIQUÉES AU BUILD (23/10)

- **Relevé Vercel (23/10)** : la seule limite Hobby dépassée est le CPU actif (7 h 36 sur 30 jours
  pour 4 h). Presque tout date d'avant le 07/10 (vignettes recalculées à chaque passage de Facebook,
  corrigé par la section 286). Sur les 12 dernières heures, quatre images de partage déclarées
  `runtime = "edge"` (accueil, remplacement kiné Guadeloupe, Saint-Martin, Saint-Barthélemy)
  totalisaient 29 appels et ~30 s de CPU : une route edge n'est jamais fabriquée au build.
- **Correctif** : runtime par défaut. Le build les marque statiques (○), comme les onze autres images
  de pages ; elles ne coûtent plus aucun appel de fonction. Image produite comparée à celle de la
  production : identique.

### SECTION 331 — SUIVI DES ANCIENNES PAGES « REMPLACEMENT KINÉ » ALIGNÉ (22/10)

- Les boutons de `remplacement-kine-guadeloupe` envoyaient `src=gp-landing`, ceux de Saint-Martin et
  Saint-Barthélemy n'envoyaient AUCUNE provenance. Ils portent désormais la profession et la clé de
  la page (`cleTracePage`, la même que celle de ses visites), comme les autres pages ; Guadeloupe
  garde le type de compte remplaçant, Saint-Martin et Saint-Barthélemy n'en imposent pas (la page
  s'adresse aussi aux cabinets).
- `/admin/diffusion` compte l'ancienne provenance `gp-landing` sur la ligne Guadeloupe
  (`ALIAS_SOURCE`) : l'historique des inscriptions reste visible.
- **Essai** (22/10, schéma `essai_p20`, supprimé) : liens des trois pages, clic vers l'inscription
  compté sur chaque ligne, inscription ancienne (`gp-landing`) et nouvelle comptées ensemble.

### SECTION 330 — UN ÉTABLISSEMENT ÉTABLIT SON CONTRAT : AUCUNE GÉNÉRATION (22/10)

- **Arbitrage de JC** : pas de génération pour un compte « établissement », comme pour
  l'aide-soignant. Critère : le TYPE D'EMPLOYEUR, pas la profession ; les cabinets libéraux qui
  embauchent un salarié gardent leurs modèles. Les modèles CDI kiné / infirmier ne sont pas
  proposés à un établissement (relecture juridique avant).
- **Règle unique** : `contratEtabliParLEmployeur` (lib/contrats/gabaritsSalarie) = profession
  salariée seulement OU `titulaireKind = STRUCTURE`. Appliquée à : `modelesDuMatch` (option
  `employeurEtablissement`, rendue obligatoire), `contrat-info` (aucun modèle + drapeau),
  génération (`/api/match/[id]/contrat`, 422 avant toute bifurcation), écran de contrat,
  boutons « Envoyer un contrat » (tiroir et chat), identité contractuelle exigée (aucune).
- **Une seule phrase** `CONTRAT_RESTE_LE_VOTRE` : « Le contrat reste le vôtre : Soignect ne le
  génère pas et ne s'y substitue pas. » — sous l'appel des pages « emploi », en bas de ces
  pages, dans le formulaire de publication d'un établissement, sur l'écran de contrat (côté
  établissement ; le candidat lit que le contrat est établi par l'établissement). Le formulaire
  ne dit plus « le contrat généré suit le modèle-type de votre ordre » à un établissement.
- **Existant** (production, lecture) : 24 mises en relation ; modèles proposés inchangés pour 22,
  les 2 qui changent sont celles des établissements (expirées, sans signature) : CDI kiné → aucun.
- **Essai** (22/10, schéma `essai_p19`, supprimé ; 10 vignettes retirées du stockage de
  production) : établissement kiné CDD et CDI, établissement aide-soignant — aucun modèle,
  brouillon refusé (422, message) ; cabinet kiné CDD salarié, CDI salarié et remplacement libéral
  — modèles inchangés et trois brouillons PDF générés ; à l'écran, contrat « reste le vôtre »,
  pas de bouton contrat pour l'établissement, bouton présent pour le cabinet.

### SECTION 329 — PARCOURS ÉTABLISSEMENT (6) : MESURE DU CLIC, EMAILS, BASCULE PAYANTE, VOCABULAIRE (22/10)

- **Mesure** : `/register` devient une page serveur mince (écran inchangé, `RegisterClient`) qui
  trace `INSCRIPTION_OUVERTE` — provenance `src`, type et profession présélectionnés, drapeau
  établissement, robot, domaine référent ; aucune adresse publique à écriture libre. La trace
  `SIGNUP` porte `etablissement`. `/admin/diffusion` affiche par page : visites, clics vers
  l'inscription (humains), inscriptions. L'ancienne page `remplacement-kine-guadeloupe` envoie la
  provenance `gp-landing` : ses clics n'apparaissent pas sur sa ligne. L'écriture est ATTENDUE
  (`logTraceEventAttendu`, bornée à 1,5 s) : lancée sans attendre, elle n'aboutissait pas sur
  Vercel — la page répond trop vite et la fonction est figée (constaté en production le 22/10).
- **Inventaire des emails** (rendu réel, 15 emails, envoi intercepté, rien n'est parti) :
  - « Un cabinet / Un remplaçant a retenu votre profil » pour un EHPAD ou un aide-soignant →
    `unActeur` (lib/libellesPoste, source unique, partagée avec le signal d'intérêt) : « Un
    établissement », « Un candidat » (un infirmier vu par un établissement inclus) ;
  - « 2 cabinets attendent vos dates » à un candidat qui s'est adressé à des établissements →
    `quiAttend` / `motsRecruteurs` : cabinets, établissements ou « recruteurs » si mélange — même
    règle pour l'email et la feuille de saisie du fil (en-tête `x-feed-etablissements-en-attente`).
- **Bascule payante** : `triggerBillingIfNeeded` ne lisait pas le mode gratuit — signer un contrat
  pendant le lancement posait la bascule et envoyait « Votre accès Premium — action requise sous
  14 jours ». Désormais : rien en mode gratuit ; jamais pour un établissement tant que son
  abonnement est fermé (`VENTE_EN_LIGNE_OUVERTE`). La bascule déjà posée en production (1 compte)
  n'est pas touchée — **à décider (JC)**. La pastille « Gratuit · Premium » de l'en-tête est masquée
  pour un établissement dans le même cas.
- **Vocabulaire** : filtres du fil d'un établissement « Tout · Dates précises · Poste durable »
  (au lieu de Remplacement · Assistanat · Collaboration) ; écran 3 de l'inscription : « le début
  s'affiche sur votre carte, soignez-le » (au lieu de « les premiers verront votre profil en
  premier »).
- **Contrat salarié d'un établissement — à trancher (JC)** : les pages « emploi » disent « le
  contrat reste le vôtre », le formulaire « le contrat généré suit le modèle-type de votre ordre ».
  Le gabarit CDD kiné est le modèle CNOMK « pour le remplacement d'un masseur-kinésithérapeute
  libéral » (l'employeur y est « le masseur-kinésithérapeute remplacé ») : faux pour un EHPAD.
  CDI kiné et gabarits infirmier : employeur générique, usage par un établissement sous
  convention collective **à vérifier**. Non modifié.
- **Correction de la section 327** : les 4 offres des 2 établissements existants sont antérieures
  au 22/09 ; le registre (`contratSalarie`) les traite en contrat de TRAVAIL (CDI / CDD) et le fil
  ne les montre qu'aux candidats ouverts au salariat. Elles ne portent pas le drapeau
  `estSalariat`, mais ne sont pas des collaborations libérales au contrat.
- **Essai** (22/10, schéma `essai_p18`, supprimé ; 3 vignettes retirées du stockage de
  production) : ouvertures de l'inscription depuis les trois pages « emploi » et une page
  candidat (robot repéré), inscriptions avec drapeau ; intérêts d'un infirmier non publié pour un
  établissement et un cabinet (en-têtes 2 / 1) ; mise en relation — notifications « Un
  établissement a retenu votre profil », « Un candidat s'intéresse à votre annonce » ; garde de
  bascule (gratuit : rien ; payant : cabinet oui une fois, établissement non) ; entonnoir de
  /admin/diffusion ; filtres et en-tête de l'établissement à l'écran ; fils kiné, infirmier,
  aide-soignant 200.

### SECTION 328 — PARCOURS ÉTABLISSEMENT (5) : SOIGNECT.VERCEL.APP REDIRIGÉ VERS L'ADRESSE PUBLIQUE (22/10)

- **Constat** : `soignect.vercel.app` servait tout le site (canonical déjà sur www.soignect.fr) ;
  la session ne se partageait pas entre les deux domaines.
- **Redirection permanente (308)** dans `next.config.mjs` (`redirects`, condition d'hôte), hôte
  EXACT `soignect.vercel.app`, vers l'adresse publique lue dans les mêmes variables que
  `lib/appUrl` (AUTH_URL, puis NEXTAUTH_URL) ; sans adresse publique en https, aucune
  redirection. Chemin et paramètres conservés.
- **Exclus** : `/api/` et `/_next/` (un webhook ou une tâche configurés sur vercel.app ne suivent
  pas une redirection) ; les aperçus Vercel (`soignect-git-…`) ; www.soignect.fr et localhost.
- **Essai** (22/10, build de production local, en-tête Host simulé) : `/`, page d'entrée avec
  paramètres, annonce, inscription établissement, réinitialisation → 308 vers www.soignect.fr ;
  `/api/auth/csrf` 200 et `/api/stripe/webhook` non redirigés ; `/apiculture` redirigé (seul le
  préfixe `api/` est exclu) ; aperçu, www et localhost inchangés.
- **À vérifier (JC)** : l'URL du webhook Stripe et de tout rappel externe — si l'une pointe sur
  vercel.app, elle continue de fonctionner (exclue), mais autant la passer sur www.soignect.fr.

### SECTION 327 — UN ÉTABLISSEMENT NE PUBLIE QUE DU SALARIÉ : VACATION, CDD, CDI (22/10)

- **Constat** (essai de bout en bout du 22/10) : un établissement voyait « Vacation · CDD · CDI ·
  Salariat ». Les trois premières cartes étaient les types LIBÉRAUX renommés (remplacement,
  assistanat, collaboration). La carte « CDD » publiait un assistanat libéral, affiché « CDD » sur
  la carte et la page publique, vu des seuls candidats ouverts au salariat, et menant au contrat
  d'assistanat CNOMK. Le vrai contrat de travail était sous « Salariat ». Les 4 offres des 2
  établissements existants : **laissées telles quelles** (décision de JC) ; antérieures au 22/09,
  elles relèvent du contrat de travail par repli (voir section 329).
- **Formulaire établissement** : quatre cartes, toutes salariées — Vacation, CDD à terme précis,
  CDD sans terme précis, CDI. **La vacation est salariée** (décision de JC) : un CDD court, dates
  fixées, enregistré en CDD à terme précis (même contrat, mêmes dates exigées). Qualification
  d'une vacation à l'hôpital public (vacataire de droit public) **à vérifier**. Un préréglage
  libéral (`?needType=` du Planning, brouillon) est effacé ; l'extraction IA ne repose plus de type
  libéral. Les cabinets ne changent pas.
- **Modification** : la lecture d'une annonce (`GET /api/missions/[id]`) renvoie `estSalariat` et
  `natureSalariat` ; une annonce salariée se rouvre en salariat avec sa nature, **verrouillée**
  (la route de modification ne change ni l'un ni l'autre ; changer de carte n'aurait modifié que
  la forme du poste). Une annonce libérale d'établissement se rouvre sur l'ancien écran.
- **Message** : un CDD ou une vacation sans date de fin → « Renseignez les dates de début et de fin
  du contrat » (et non « vos dates de disponibilité »).
- **Essai** (22/10, schémas `essai_p16` puis `essai_p17`, supprimés ; 14 vignettes d'essai retirées
  du stockage de production) : publication à l'écran d'une vacation (blocage sans date de fin,
  puis publiée en CDD à terme salarié), lien du Planning sans carte cochée, CDI salarié rouvert
  verrouillé et enregistré inchangé, ancienne offre libérale rouverte sur l'ancien écran, cabinet
  inchangé, établissement aide-soignant (« Soignect ne le génère pas »), fils des candidats.

### SECTION 326 — DEMANDE DE PARTENARIAT : FORMULAIRE CPTS / MSP ET CONVERSION EN UN GESTE (22/10)

- **Pourquoi** : sur la page territoire, « Échanger sur un partenariat » et « Devenir partenaire »
  menaient à `/register` sans type ; sur les pages maison de santé, « Devenir partenaire » aussi.
  Une CPTS tombait sur « Je suis… Cabinet / Remplaçant » : elle n'a pas de compte soignant.
- **Formulaire public `/partenaire`** (hors index) : type de structure (présélectionné par le
  lien), nom, contact, fonction, email, téléphone, professions (kiné, infirmier, aide-soignant),
  communes (facultatif), besoin, accord de conservation (lien confidentialité). Champ piège
  anti-robot, 3 demandes par email et par 24 h. Confirmation : « rien n'est engagé ni facturé à ce
  stade ». Source unique : `lib/partenariat` (types, professions, limites, libellés, lien).
- **Aucun email** : la demande est enregistrée (`DemandePartenariat`, RLS) et signalée dans la
  cloche des administrateurs (🤝). Trace `PARTENARIAT_DEMANDE` sans donnée personnelle (type,
  provenance).
- **Automatisé** : `/admin/partenariats` — « Convertir » crée en un geste le client institutionnel
  (nature au choix, revue à 6 mois), sa page en **démonstration** (priorités calculées à
  l'affichage, rien dans le fil, accord DEMO : nom non publié), et rattache le contact comme éditeur
  nommé ; le lien d'activation s'affiche une fois, à transmettre par l'administrateur. Périmètre
  borné par l'offre (MSP : 1 commune). Palier payant, priorités réelles et accord OUI restent des
  décisions de `/admin/pages`. « Classer sans suite » archive la demande. Le rattachement d'éditeur
  est partagé avec `/admin/pages` (`rattacherEditeur`, lib/pageClient).
- **Liens** : territoire (deux boutons) → `/partenaire?type=CPTS` ; maison de santé, « Devenir
  partenaire » → `/partenaire?type=MSP`. Inchangés : « Publier le poste de la MSP » (inscription
  cabinet), « Devenir partenaire » des pages emploi (compte établissement, point 1).
- **Essai** (22/10, schéma `essai_p15`, supprimé) : liens des pages vérifiés ; demande valide 201,
  sans accord 400, type ARS 400, robot ignoré, 4e demande du même email 429, commune et profession
  hors liste filtrées ; notification admin ; conversion CPTS (2 communes) et MSP (2 refusées, 1
  acceptée), nom en double 409, demande déjà traitée 409 ; page démo avec bandeau, 0 priorité,
  0 ligne de journal ; inscription kiné, infirmier, aide-soignant, cabinet et fil inchangés.

### SECTION 325 — FUITE DES PAGES /ADMIN SANS SESSION, CORRIGÉE (22/10)

- **Constat** (22/10, en production, en lecture) : sans session, `GET /admin/users` répondait par une
  307 vers `/login` dont le CORPS contenait déjà le flux de la page — les adresses email des 114
  comptes. `/admin/pages` y laissait les liens d'édition des pages clients ; `/admin/stats` une
  dizaine d'adresses. Ni mot de passe ni empreinte. Cause : le contrôle était dans le layout
  `/admin` ; Next rend layout et page en parallèle, et la page lisait la base sans contrôle.
- **Correctif** : `lib/exigerAdmin` appelé en première ligne de chaque page serveur `/admin`, avant
  toute lecture. Le layout garde son contrôle. Essai local : sans session et avec un compte non
  administrateur, aucune donnée dans la réponse des 14 pages ; l'administrateur les voit.
- **Suites à décider (JC)** : régénérer les jetons d'édition des 2 pages clients (le lien seul ne
  permet plus de modifier depuis la section 314, mais il donne la lecture) ; durée d'exposition
  et éventuelle déclaration (CNIL, 72 h si violation de données personnelles) **à vérifier**.

### SECTION 324 — PARCOURS ÉTABLISSEMENT (4) : ABONNEMENT STRUCTURE FERMÉ, LIBELLÉS (22/10)

- **Abonnement Structure de /premium** (89 €/mois + 20 € par contrat signé) : fermé par le même
  interrupteur que les offres partenaires, `VENTE_EN_LIGNE_OUVERTE` (`lib/tarifsPartenaire`,
  source unique). Fermé, un établissement voit sur /premium la phrase de `lib/gratuite` (« Gratuit
  pendant le lancement : … » ou « Gratuit : … ») et « L'abonnement établissement n'est pas ouvert
  à la souscription en ligne pour le moment » — ni prix, ni bouton, ni mention Stripe.
  `/api/stripe/checkout` refuse `STRUCTURE` (403) côté serveur. Le bandeau « plan Gratuit »
  (hors mode gratuit) ne s'affiche plus pour un établissement, et /compte ne cite plus les 89 € ni
  « Passer Premium ». Raisons : la commission au contrat est un point signalé à faire relire
  (section 7, compérage / partage d'honoraires) ; le bandeau promettait « l'accès aux profils »
  contre paiement, alors que la mention de la section 323 le dit gratuit. Aucun compte n'avait
  d'abonnement Stripe (2 établissements, tous deux en gratuit). Cabinets : Premium et Boost
  inchangés.
- **Grille partenaire** : la ligne établissement dit « 1 établissement, 2 communes » — « forfait
  Structure inclus » renvoyait à l'abonnement désormais fermé. Prix inchangés (section 303).
- **Connexion** : la devise devient « Trouvez. Remplacez. Recrutez. » (« Collaborez » ne parlait
  qu'aux libéraux).
- **Stripe** : aucune clé en local, rien n'est lisible depuis le dépôt. Le nom des produits, le
  libellé sur relevé et la mention HT/TTC sont **à vérifier** dans le tableau de bord (geste de JC).
- **Essai** (22/10, schéma temporaire `essai_p14`, supprimé) : 3 établissements (pages emploi kiné,
  infirmier, aide-soignant), 1 cabinet, 3 candidats (kiné, infirmier, aide-soignant) — inscription
  201, connexion, fil 200 ; paiement Structure 403 pour tous, Premium cabinet inchangé jusqu'au prix
  manquant (503, clé factice, aucun appel Stripe) ; /premium établissement vu à l'écran mode
  gratuit actif et inactif, /premium cabinet inchangé ; aucun email (clé Resend vide).

### SECTION 323 — PARCOURS ÉTABLISSEMENT (3) : CE QUI EST GRATUIT, DIT EXPLICITEMENT (22/10)

- **Constat** : la page « emploi » ne disait nulle part que publier est gratuit (« Le contrat de
  travail relève de votre établissement »), et la grille de prix de l'offre partenaire suivait
  l'appel à publier — on pouvait croire la publication payante.
- **Ce qui est gratuit, vérifié dans le code** : publier une offre, voir les disponibilités dans
  le fil, échanger après une mise en relation — aucun contrôle d'abonnement. Seule la
  génération d'un contrat PDF libéral dépend du Premium ; un poste salarié n'en a pas (« le
  contrat de travail est établi par l'établissement »).
- **Mention** (`lib/gratuite`, source unique, lue par `PagePorte` sur les portes qui la
  déclarent — `mentionGratuite`, porte « emploi » seulement) : « Gratuit pendant le lancement :
  publier vos offres, voir les disponibilités des candidats et échanger avec eux » quand
  `freeAccessMode` est actif, « Gratuit : … » sinon. Elle ne promet rien au-delà de ce que le code
  fait ; la grille après le lancement reste une décision commerciale (**à arbitrer**).
- **Offre partenaire séparée** : sur ces pages, l'encadré commence par « Facultative : elle ne
  conditionne ni la publication de vos offres ni l'accès aux candidats ». La page territoire
  (CPTS) et les autres portes ne changent pas.
- **Essai** (22/10, schéma temporaire `essai_p13`, supprimé) : mode gratuit actif puis inactif —
  les deux formulations sur les trois pages « emploi », aucune sur maison de santé et territoire.
- **Relevé** : la grille partenaire indique encore « forfait Structure inclus » pour les
  établissements (renvoie à l'abonnement Structure de /premium) — point 4.

### SECTION 322 — PARCOURS ÉTABLISSEMENT (2) : « SE CONNECTER » VISIBLE (22/10)

- **Pages de diffusion à annonces** (`PagePorte` : les trois pages « emploi », et les pages
  cabinet, maison de santé et infirmier qui partagent le gabarit) : « Déjà inscrit ? Se
  connecter » sous le bandeau d'appel, vers `/login`. Aucune page de diffusion ne menait à la
  connexion. Les trois pages historiques « chercheur » kiné (gabarit propre) ne changent pas.
- **Inscription, écran 2** : « Déjà un compte ? Se connecter » sous le formulaire — c'est l'écran
  où arrive un établissement venu d'une page « emploi » (l'écran 1 est sauté) ; le lien
  n'existait que sur l'écran 1. Un seul composant (`DejaUnCompte`) pour les deux écrans ; la
  cible de retour (`return_to`) est transmise à la connexion.
- **Essai** (22/10, schéma temporaire `essai_p12`, supprimé) : lien présent sur les trois pages
  « emploi » et sur la page maison de santé kiné ; clic → écran de connexion ; lien visible sous
  le formulaire de l'écran 2 pour un établissement infirmier.
- **Relevé** : l'écran de connexion porte la devise « Trouvez. Remplacez. Collaborez. »,
  vocabulaire libéral pour un établissement (point 6 du parcours).

### SECTION 321 — PARCOURS ÉTABLISSEMENT (1) : ENTRÉE CLAIRE DEPUIS LES PAGES « EMPLOI » (22/10)

Contexte : 17 emails de prospection (21/10) renvoient vers /emploi-kine, /emploi-infirmier,
/emploi-aide-soignant-guadeloupe. Audit du 22/10 : le bouton « Publier une offre » ouvrait déjà
l'inscription établissement (profession préremplie) — le constat inverse ne s'est pas reproduit —
mais « Devenir partenaire » retombait sur « Je suis… », et l'établissement arrivait sur le fil.

- **Libellés** (`lib/inscription`, source unique, lue par /register) :
  - « Inscription en tant qu'établissement qui recrute des infirmiers » (profession au pluriel,
    `professionPluriel`) ; « … cabinet qui recrute des kinésithérapeutes » ; candidats
    inchangés (remplaçant·e, assistant·e / collaborateur·rice, candidat·e à un poste salarié) ;
  - l'en-tête au-dessus de la carte disait « Votre identité » à un établissement : il dit
    « Votre établissement » (« Votre cabinet », « Votre identité » selon le compte).
- **« Devenir partenaire »** sur la porte « emploi » porte le même type de compte que « Publier
  une offre » (`profileType=TITULAIRE&structure=1`). Autres portes inchangées (vérifié : liens
  d'inscription identiques à la production sur les pages maison de santé et territoire).
- **Arrivée après inscription** (`destinationApresInscription`) : un établissement arrive sur
  `/missions/create` (« Ouvrir un poste ») ; cabinets sur le fil, candidats sur leur
  disponibilité — inchangé (section 225).
- **Essai** (22/10, schéma temporaire `essai_p11`, serveur local sans email, sans DeepSeek et
  sans jeton Facebook) : page infirmier → « Publier une offre » → compte établissement créé
  (TITULAIRE / STRUCTURE / INFIRMIER, SIGNUP avec `src=emploi-infirmier-guadeloupe`) → arrivée
  sur « Ouvrir un poste » → offre CDI salariée publiée. Libellés vérifiés à l'écran pour les pages
  aide-soignant et kiné (partenaire) et pour un candidat aide-soignant. Photo et vignette
  d'essai supprimées du stockage, schéma supprimé.
- **Relevé en chemin, non traité ici** : le formulaire salarié dit « Le contrat généré suit le
  modèle-type de votre ordre professionnel » quand la page infirmier dit « Soignect ne le génère
  pas » ; les filtres du fil d'un établissement restent « Remplacement / Assistant /
  Collaboration » ; l'écran 3 de l'inscription dit « les premiers verront votre profil ».

### SECTION 320 — VALEURS APL : CE QUI EST INCERTAIN (22/10)

Point 11 de l'offre CPTS/MSP. Inventaire, sans code nouveau : ce que l'on sait des chiffres APL
qui fixent le niveau par défaut des cases (`CommuneAPL`, `lib/aplPalier`), et ce qui reste à
vérifier. Mesuré sur la base le 22/10.

**Ce qui est établi (lu dans la base et le script d'import)**
- Source : DREES, jeu Opendatasoft 530, pièces XLSX une par profession, millésime 2024, import
  du 20/10/2026 (`scripts/sync-commune-apl.mjs`). 112 communes : 971 (32), 972 (34), 973 (22),
  974 (24).
- Quatre professions ont une valeur : kiné, infirmier, médecin généraliste, sage-femme.
- **Aucune valeur par défaut** : une profession ou une commune sans APL donne `niveauApl = null`
  (`paliersApl` écarte les valeurs nulles, `niveauAplDe` rend null) ; la case exige alors une
  justification écrite (section 317). Aucun `?? 0` sur une valeur APL dans le code (vérifié).

**Incertain — à vérifier**
1. **Unités non homogènes.** Kiné, infirmier, sage-femme : ETP pour 100 000 habitants
   standardisés ; médecin généraliste : consultations-visites accessibles par habitant et par an
   (ordre de grandeur en base : kiné 67 à 323, médecin 1,6 à 5,2 en Guadeloupe). Noté dans le
   script d'import, **non revérifié sur la documentation DREES — à vérifier**. Sans conséquence
   aujourd'hui : chaque profession est classée séparément, jamais comparée à une autre.
2. **Médecins : variante retenue.** Le classeur publie quatre variantes (tous âges, hors
   médecins de 65, 62 et 60 ans et plus) ; seule « tous âges » est reprise. Choix d'import, **à
   valider** (la variante hors 65 ans décrit mieux l'offre à venir).
3. **Millésime.** « 2024 » est l'année affichée par la DREES ; l'année d'activité et l'année de
   population sous-jacentes **sont à vérifier**.
4. **Saint-Martin et Saint-Barthélemy absents.** Collectivités 978 et 977 depuis 2007, hors des
   départements publiés ; les anciens codes 97127 et 97123 manquent aussi dans 971. Leurs cases
   n'ont donc pas d'APL : tout niveau s'y justifie par écrit. Une autre source pour ces deux
   territoires **reste à chercher** ; aucune valeur n'est empruntée à la Guadeloupe.
5. **Professions sans APL.** Orthophoniste (colonne prévue, vide : non publiée dans le jeu 530),
   aide-soignant, orthoptiste, spécialités médicales, chirurgien-dentiste. **Le jeu 530 publie
   les chirurgiens-dentistes** selon le script d'import, mais ils ne sont pas importés : à
   ajouter si l'offre vise les dentistes (**à vérifier** dans la source).
6. **APL = 0 lu comme « aucun professionnel accessible ».** Le niveau 3 est donné à toute valeur
   nulle. En Guadeloupe : infirmier à Terre-de-Bas ; sage-femme à Capesterre-de-Marie-Galante,
   Terre-de-Bas, La Désirade, Grand-Bourg et Saint-Louis. Que 0 signifie « personne dans le
   rayon » et non une valeur masquée ou arrondie **est à vérifier** dans la documentation DREES.
7. **Les paliers 1 et 2 sont une convention Soignect, pas un seuil DREES.** Rang dans le
   département : premier quart → 2, deuxième quart → 1, reste → 0 (`paliersApl`). Rien dans la
   source ne dit qu'une commune du premier quart « manque » de soignants ; le libellé « accès
   très faible » est le nôtre. **À faire relire** avant de le présenter comme un constat.
8. **Recalcul manuel.** Un nouveau millésime n'agit qu'après « Recalculer depuis l'APL » dans
   `/admin/pages`, client par client (section 317 : les réglages humains sont conservés,
   comptés « à revoir » si l'écart devient injustifié).

### SECTION 319 — MESURE DE LA MISE EN AVANT : SEUIL DE 5, LECTURE VERROUILLÉE 6 MOIS (22/10)

Point 10 de l'offre CPTS/MSP. Aucune migration : tout passe par `TraceEvent.metadata`.

- **Instrumentation** (depuis le 22/10, pas de rattrapage) :
  - `FEED_PRIORITE_TERRITORIALE.metadata.parClient[clientId] = { servies, remontees }` —
    annonces de la zone servies dans un fil candidat, dont celles que le boost a fait passer
    devant ;
  - `SWIPE_RIGHT.metadata.zone = { clientId, niveau }` — intérêt d'un candidat pour un poste de
    zone prioritaire (absent quand c'est un cabinet qui swipe) ;
  - `MATCH_CREATED.metadata.zone` (+ `posteId`, et `profession` désormais renseignée) — mise en
    relation sur un poste de la zone ; la zone se lit sur l'annonce du cabinet, quel que soit
    celui qui conclut.
  La zone est calculée sans bloquer la réponse (`zonePrioritaireDe`, lib/territoire).
- **Agrégation** (`mesureDuClient`, lib/mesureTerritoriale) : par mois, affichages, remontées,
  intérêts, mises en relation.
- **Seuil** `SEUIL_AGREGATION = 5` (lib/mesureRegles, source unique) : une case sous 5 s'affiche
  « moins de 5 ». Pas de ligne de total — elle permettrait de retrouver une case masquée par
  soustraction.
- **Lecture verrouillée** `DELAI_LECTURE_MOIS = 6` — **durée à confirmer** (« plusieurs mois ») —
  à compter du plus tardif du début de la relation et du 22/10/2026. Verrou pour tous, client
  comme administration ; seules les traces brutes restent en base. Nord Basse-Terre et Horizon :
  lecture le 22/04/2027.
- **Où** : bloc « Mesure de la mise en avant » sur `/gestion` (pages réelles) et dans
  `/admin/pages`.
- **Limites** : les traces sont écrites après la réponse (fire-and-forget) — une fonction
  serverless gelée peut en perdre quelques-unes, comme les autres traces du produit ; les
  affichages comptent chaque chargement du fil, pas des personnes. La comparaison avant/après
  et avec les professions non boostées se fera à la lecture, sur ces mêmes traces.
- **Essais** (22/10, schéma temporaire `essai_p10`, serveur local sans email ni DeepSeek,
  supprimé) : fil → `parClient` ; intérêt du candidat → zone, swipe du cabinet → sans zone ;
  mise en relation → zone et profession ; lecture verrouillée jusqu'au 22/04/2027 ; après :
  novembre 6 intérêts, 10 affichages, 5 remontés, l'autre client exclu ; 3 et 1 masqués.

### SECTION 318 — PALIER « PARTENAIRE FONDATEUR » (GRATUIT) RATTACHÉ À LA STRUCTURE ; « ACCÈS GRATUIT » AU JOURNAL (22/10)

Point 9 de l'offre CPTS/MSP. Migration `20261022180000_palier_offre`.

- **Palier rattaché à la structure** : `ClientInstitutionnel.palier` (enum `PalierOffre` : MSP,
  ETABLISSEMENT, CPTS, HOPITAL, PARTENAIRE_FONDATEUR). `null` = palier déduit du type, comme
  avant (`PALIER_DU_TYPE`). Réglable dans `/admin/pages` (« Palier de l'offre »).
- **Partenaire fondateur** : une ligne de la grille `TARIFS_PARTENAIRE` (source unique), prix 0,
  `gratuit`, `prive` (absente du bloc tarifaire public des pages de diffusion), mêmes plafonds
  que l'offre CPTS (tout le territoire, cases sans plafond, densité du fil). Mêmes règles
  (premier arrivé, réglages ±1, justification), même étiquette, même journal : aucun cas
  spécial dans le code. `PERIMETRE_MAX` (par type) est remplacé par `limitesDuClient`.
- **CPTS Nord Basse-Terre** : palier PARTENAIRE_FONDATEUR depuis le 22/10. Ses plafonds ne
  changent pas (ceux d'une CPTS).
- **Journal** : chaque ligne porte `palier` et `accesGratuit` au moment du geste.
  `accesGratuit` = palier gratuit OU relation non payante (PoC, gratuité négociée) — Horizon,
  PoC sur le palier CPTS, est donc aussi « accès gratuit ». Affiché « accès gratuit » sur
  `/gestion`. Les lignes antérieures (aucune en production) ont ces champs vides.
- **Reste en dur** : la configuration du module embarquable (`lib/embedTerritoire`) nomme le
  client « CPTS Nord Basse-Terre » — c'est l'aiguillage du module vers son client, pas un accès.
- **Essais** (22/10, schéma temporaire `essai_p9`, supprimé) : journal d'un fondateur → palier
  et accès gratuit ; d'une CPTS payante → accès payant ; une MSP rattachée au palier fondateur
  prend ses plafonds (9 cases posées), une MSP sans palier reste à 8.

### SECTION 317 — RÉGLAGES FINS DES CASES (±1 LIBRE, AU-DELÀ JUSTIFIÉ) ET JOURNAL EN AJOUT SEUL (22/10)

Point 8 de l'offre CPTS/MSP. Migration `20261022120000_journal_reglage`.

- **Niveau par défaut = APL.** `PrioriteTerritoriale.niveauApl` garde le niveau que l'APL DREES
  donne à la case (tenu à jour par chaque recalcul) ; `null` quand la profession ou la commune
  n'a pas d'APL — aucune valeur par défaut inventée. `niveau` reste la valeur effective.
- **Règle** (`erreurReglage`, lib/boostTerritorial, seuils `NIVEAU_MAX = 3`, `ECART_LIBRE = 1`,
  justification 20 à 280 caractères) : ±1 autour de `niveauApl` sans justification ; au-delà,
  ou sans APL, justification écrite obligatoire (`PrioriteTerritoriale.justification`). Le
  niveau va de 1 à 3 partout (l'admin acceptait 1 à 10, sans effet au-delà de 3 depuis la
  section 315).
- **Où** : `/gestion` (ajout et nouveau bouton « Régler » par case du client, route PUT),
  `/admin/priorites` (création et modification), même règle.
- **Recalcul APL** : une case réglée (niveau ≠ APL, ou justifiée, ou déclarée) n'est plus
  écrasée ni retirée par le calcul ; seul `niveauApl` suit le millésime. Un réglage que le
  nouveau millésime rend injustifié est compté `aRevoir` dans le bilan, jamais corrigé en
  silence.
- **Journal `JournalReglage`, en ajout seul** : une ligne par création, modification et retrait
  de case, écrite dans la même transaction que le geste (lib/casesPriorite) — tous les chemins :
  `/gestion`, `/admin/priorites`, recalcul APL (auteur « Recalcul APL »), passage en
  démonstration, reprise d'une case éteinte. Champs figés, sans clé étrangère : client, nature
  de la relation (pilote ou payant, pour le point 9), case, niveau avant/après, niveau APL,
  justification, auteur (compte et nom), motif. Un déclencheur SQL refuse UPDATE, DELETE et
  TRUNCATE ; RLS activée (`enable-rls.sql`).
- **Lecture** : les 50 dernières entrées sur `/gestion`, pour les éditeurs connectés seulement
  (le journal nomme les auteurs).
- **À vérifier (juriste)** : le journal garde le nom de l'éditeur après la suppression de son
  compte — c'est sa raison d'être, mais c'est une donnée personnelle conservée.
- **Essais** (22/10) dans un schéma Postgres temporaire `essai_p8` (copie de la structure et de
  l'APL, serveur local branché dessus, supprimé ensuite) : aucune ligne d'essai dans le journal
  de production, qui ne s'efface pas. 18 vérifications passées : ±1 libre, écart 2 refusé puis
  accepté justifié, niveau 4 refusé, case sans APL justifiée, retrait journalisé, même règle
  côté admin, réglage conservé au recalcul, UPDATE/DELETE/TRUNCATE refusés, journal visible pour
  l'éditeur seul. Non testé : `aRevoir` sur changement de millésime.

### SECTION 316 — CASES PRIORITAIRES : UNICITÉ, CHEVAUCHEMENT (PREMIER ARRIVÉ), PLAFOND PAR PALIER (21/10)

Point 7 de l'offre CPTS/MSP. Une CASE = une ligne `PrioriteTerritoriale` (commune × profession).

- **Source unique des paliers** : `TARIFS_PARTENAIRE` (lib/tarifsPartenaire) porte désormais
  `communesMax` et `casesMax` à côté des prix ; `PALIER_DU_TYPE` rattache chaque type de
  structure à sa ligne. `PERIMETRE_MAX` (lib/pageClient) en est dérivé — valeurs inchangées.

  | Palier | Types | Communes | Cases |
  |---|---|---|---|
  | MSP | MSP | 1 | 8 |
  | Établissement | EHPAD, SSIAD, SSR, clinique | 2 | 16 |
  | CPTS | CPTS, collectivité | sans plafond | sans plafond, soumise à la densité du fil (section 315) |
  | Hôpital | hôpital | sur devis | sur devis — à vérifier |
  | — | ARS, CGSS, autre | sans plafond codé | sans plafond codé (aucune offre publiée) |

- **Un seul contrôle** (`controlerCase` / `poserCase`, lib/casesPriorite) pour les trois chemins
  qui créent une case : ajout depuis `/gestion`, déclaration dans `/admin/priorites`, recalcul
  APL dans `/admin/pages`.
- **Règle de chevauchement, premier arrivé** :
  1. une case n'a qu'un titulaire (`@@unique([codeInsee, profession])`) — pas de double
     étiquette, pas de cumul de boosts ;
  2. tant que la déclaration du titulaire est vivante (non échue, relation active), la case lui
     reste, même face à une structure plus locale (MSP dans le territoire d'une CPTS) : refus
     409 qui nomme le titulaire ;
  3. éteinte (échéance, revue dépassée, clôture), la case se libère : la structure suivante la
     reprend, la ligne éteinte est remplacée dans la même transaction et sa trace gardée dans la
     note (« Case reprise de X (déclaration éteinte) ») ;
  4. le produit ne tranche jamais entre deux structures vivantes ; l'administrateur retire une
     case à la demande de son titulaire.
- **Plafond** : au-delà de `casesMax` (cases non échues du client), refus 409 ; au recalcul APL,
  les cases les plus fortes passent d'abord, le reste est compté `horsPlafond` dans le bilan.
- **Recalcul APL** : retire d'abord les lignes APL devenues inutiles, puis crée — le plafond ne
  compte pas des lignes sur le point de partir.
- **Essais** (21/10, clients et compte `.invalid` purgés) : MSP sur Pointe-Noire → 3 cases
  ignorées (tenues par Nord Basse-Terre), refus nommant NBT ; reprise d'une case éteinte ;
  doublon refusé ; MSP 9e case refusée ; CPTS sans plafond ; les 12 priorités de NBT identiques
  à l'octet. Testé au niveau de la bibliothèque, pas par appel HTTP des routes.

### SECTION 315 — BOOST TERRITORIAL : FORMULE, PLAFOND 35, DENSITÉ 1 SUR 3 ; ÉTIQUETTE « ZONE PRIORITAIRE » SOUS ACCORD (21/10)

Points 4 et 5 de l'offre CPTS/MSP. Source unique : `src/lib/boostTerritorial.ts` (pur, sans
Prisma), lue par le fil, l'écran `/admin/priorites` (qui portait sa propre copie du facteur ×3,
retirée) et la carte du candidat.

- **Formule.** Niveau 1 → 15 points, 2 → 25, 3 et au-delà → 35 (`POINTS_BOOST_PAR_NIVEAU`,
  `PLAFOND_BOOST = 35`). Remplace l'ancien `niveau × 3` (6 points pour un niveau 2).
- **Maximum, pas somme** (`boostRetenu`). Plusieurs boosts sur une annonce : seul le plus fort
  compte. Aujourd'hui l'unicité commune × profession n'en laisse qu'un ; le bonus saisonnier ne
  joue que devant un cabinet et reste dans le score de base.
- **Un boost ne remplace pas un plan.** Gratuit boosté = 35 < Premium = 50. En revanche un
  Premium en zone prioritaire (85) passe devant un plan Boost hors zone (80) — VOULU (JC,
  21/10) : le boost corrige un manque d'accès aux soins là où il existe ; un cabinet qui paie
  le plan Boost garde la tête partout ailleurs, et devant tout gratuit boosté.
- **Densité** (`DENSITE_BOOST = 3`, paramètre unique) : au plus 1 annonce REMONTÉE par le boost
  par fenêtre de 3 cartes (`ordonnerAvecDensite`, glouton, stable). Une annonce qui serait
  passée sans boost (cabinet fondateur, Premium en zone) n'est pas « remontée » et ne consomme
  pas la fenêtre ; une annonce boostée en trop reprend son score de base. Sans boost
  applicable, l'ordre est exactement l'ancien tri. Côté cabinet, rien ne change.
- **Périmètre** (point 5) : toutes les annonces de la commune × profession, sans liste de
  membres — c'était déjà le cas, inchangé.
- **Étiquette** sur la carte du candidat : « 📍 Zone prioritaire — <institution> » et « Mise en
  avant demandée par <institution> », UNIQUEMENT si `PageClient.accord` = OUI ; aucune
  étiquette anonyme sinon (champ `zonePrioritaire` absent de la réponse du fil). Posée sur
  toute annonce de la zone, remontée ou non.
- **Mention de bas de pile** : elle ne nomme l'institution qu'avec son accord. CPTS Nord
  Basse-Terre : accord passé à OUI le 21/10 (JC) — nommée sur sa page, dans la mention et sur
  l'étiquette.
- **Trace** `FEED_PRIORITE_TERRITORIALE` : ajoute `remontees` (annonces réellement passées
  devant) à côté de `misesEnAvant` (annonces de la zone).
- **Effet mesuré sur le fil kiné réel** (candidat `.invalid`, 20 offres) : seules les positions
  7 à 9 changent — la 2e annonce de Sainte-Rose passe de 7 à 9 (densité). Le cabinet fondateur
  reste 1 à 5. Essai sage-femme (profession sans utilisateur réel, client d'essai accord OUI) :
  ordre B · · B · · B B, étiquette sur les 4 annonces de Bouillante. Tout purgé.

### SECTION 314 — ÉDITEURS NOMMÉS DES PAGES CLIENTS ; LE LIEN D'ÉDITION NE FAIT QUE CONSULTER (20/10)

Point 6 de l'offre CPTS/MSP, prérequis à tout classement payant : une priorité agit sur le fil,
et le lien `/gestion/{jeton}` n'identifiait personne.

- **Modèle `EditeurClient`** (client, compte, nom, fonction, administrateur qui a rattaché,
  `retireLe`). Un retrait se date, la ligne reste : ce qu'un éditeur a saisi garde son auteur.
  RLS activée.
- **Le plus petit dispositif** : un compte Soignect ordinaire, sans profil soignant quand la
  personne n'exerce pas. Depuis `/admin/pages` (« Éditeurs nommés ») :
  - email d'un compte existant → rattaché, sans que le compte soit modifié ;
  - sinon → compte créé (mot de passe aléatoire inconnu de tous, `emailOptIn` faux) et **lien
    d'activation** valable 7 jours, affiché une fois à l'administrateur, qui le transmet
    lui-même. Soignect n'envoie aucun email. Le lien mène au choix du mot de passe
    (`/reset-password`), puis à la connexion, puis à la page de gestion.
- **`/gestion/{jeton}`** : sans session d'éditeur, consultation seule (champs désactivés, aucun
  bouton) et un lien de connexion. Connecté : « Connecté·e : <nom> ».
- **API `/api/page-client/{jeton}`** : PATCH, POST, DELETE exigent un éditeur non retiré du client
  (`editeurConnecte`, lib/pageClient) ou un administrateur ; sinon 403. Une priorité ajoutée a
  pour `saisiParId` l'éditeur lui-même, et sa note le nomme. Un administrateur rattaché comme
  éditeur du client apparaît sous son nom d'éditeur (bandeau, note) ; sinon sous « Administrateur
  Soignect » (21/10).
- **Connexion** : un compte sans profil qui revient vers `/gestion/…` y retourne au lieu de
  partir vers l'inscription.
- **Vérifié en local** (comptes `.invalid`, envoi d'email désactivé) : anonyme → consultation
  seule et 403 ; ajout → lien d'activation ; activation → 200 ; éditeur → page modifiable,
  PATCH 200, ajout de priorité 409 (page démo), API admin 403 ; retrait → 403 et consultation
  seule ; administrateur → 200. Non vérifié à l'écran : la redirection navigateur après connexion.
- **À noter** : la page de la CPTS Nord Basse-Terre n'a aucun éditeur — elle ne se modifie plus
  que depuis l'administration tant qu'il n'en est pas ajouté un. L'éditeur créé ici n'a accepté
  aucunes CGU (« à vérifier » avec la relecture juridique).

### SECTION 313 — TRACES : LA PROFESSION DE L'ACTEUR SUR SWIPE ET SIGNUP (20/10)

Prérequis n°2 de l'offre CPTS/MSP : sans profession, une trace ne se rapporte à aucun marché, et
la mesure d'une priorité territoriale (par profession) ne pouvait pas compter les intérêts.

- `logTraceEvent` (lib/trace) : quand l'appelant ne fournit pas `profession` (`undefined`) et
  nomme un `profileId`, la profession est lue sur le profil dans la même chaîne
  fire-and-forget. Un `null` explicite reste `null`. Vaut pour tous les appelants du logger.
- `SIGNUP` la passe explicitement (profil tout juste créé) ; `SWIPE_RIGHT` la reçoit du logger.
- Pas de rattrapage des lignes passées.
- Vérifié en local (comptes `.invalid`, envoi d'email désactivé) : `SWIPE_RIGHT` →
  KINESITHERAPEUTE, `SIGNUP` → INFIRMIER.
- **Hors périmètre, à savoir** : le swipe à gauche n'est pas tracé (la ligne `Swipe` existe) ;
  six écritures directes de `TraceEvent` contournent le logger (`DEEPSEEK_CALL`, préavis,
  intérêt signalé…) et restent sans profession.

### SECTION 312 — FIL : REQUÊTE DE FUSION DES ANNONCES À PRIORITÉ TERRITORIALE (20/10)

Prérequis n°1 de l'offre CPTS/MSP, sans nouveau boost.

- **Défaut.** Le fil lisait `limit` annonces (20 par défaut, 50 au plus), triées en SQL par note
  puis date, et la priorité territoriale ne réordonnait QUE cette page. Une annonce de commune
  prioritaire classée au-delà n'apparaissait jamais.
- **Correctif** (`api/feed`). Le prédicat du fil devient une valeur unique, `whereFil`. Une
  seconde requête lit, avec ce même prédicat, les annonces des communes à priorité vivante pour
  la profession du lecteur (`communesAvecPrioriteVivante`, mêmes conditions que
  `chargerPrioritesTerritoriales` via `declarationVivante`), hors première page. Les deux sont
  fusionnées, triées comme avant, puis recoupées à `limit`. Mention de transparence, trace et
  en-têtes portent sur la page servie, après recoupage.
- **Candidat seulement**, comme la priorité elle-même.
- **Non-régression vérifiée** (comptes `.invalid` kiné, infirmier, aide-soignant, cinq requêtes
  chacun) : seul `limit=3` kiné change, la 3e annonce boostée entrant dans la page. Fil par
  défaut, `limit=50`, filtres REMPLACEMENT et POSTES, fils infirmier et aide-soignant :
  identiques.
- `libellesDuCode` passe dans `lib/communes` (source unique, partagée par le fil et les pages).

### SECTION 311 — PAGE CLIENT : CE QUI EST VISIBLE, ET LE NOM SOUS ACCORD (20/10)

Corrections demandées après lecture de la page Horizon en ligne. Elles valent pour la page
(`/p/{jeton}`) et le module embarqué, qui partagent `PostesDuTerritoire`.

1. **Compteur** : « N postes dans le territoire », N = postes réellement affichés (zones
   prioritaires + autres postes, plafond compris). Masqué à 0. Il annonçait « 2 postes ouverts »
   au-dessus de trois « Aucun poste publié ».
2. **Se proposer, par profession** : sous chaque commune prioritaire, une ligne par profession.
   - des postes s'y trouvent → « N postes ci-dessous » ;
   - profession ouverte (vocabulaire déclaré dans `VOCABULAIRE_PROFESSION` : kiné, infirmier,
     aide-soignant) → « Proposez-vous → », `/register?profession=…&src=…` ;
   - sinon (médecins, sages-femmes…) → « Bientôt sur Soignect », sans lien : il n'existe pas de
     page d'intérêt à ce jour.
3. **Dates** (`lib/datesPoste`) : l'année s'écrit si une borne n'est pas dans l'année en cours,
   ou si le poste commence dans plus de six mois ; dans une période, une seule fois à la fin
   quand les deux bornes la partagent.
4. **Lieu** : le titre libre reste tel que saisi ; la ligne de contexte passe par
   `libelleCommune` (libellé canonique, « Petit-Bourg »).
5. **Nom du client** : `PageClient.accord` (`OUI` / `NON` / `DEMO`, défaut `NON`), réglé dans
   `/admin/pages`. Le nom (en-tête, titre d'onglet, « zones prioritaires de … ») n'est publié que
   sur `OUI`. Une page `demo` ou d'accord `DEMO` porte le bandeau « Démonstration » tant que
   l'accord n'est pas `OUI`. Migration : pages démo → `DEMO`, les autres → `NON` — la page de la
   CPTS Nord Basse-Terre ne montre donc plus son nom tant que l'accord n'est pas noté.

### SECTION 310 — PAGE CLIENT HÉBERGÉE, SERVIE PAR LIEN (20/10)

Demande de Jean-Charles : plutôt qu'un module à intégrer, qui dépend « du bon vouloir du
webmaster », une page par client (CPTS, MSP, établissement), servie par un lien avec un jeton,
avec un étage de réglages minimal, et qui tient compte de l'abonnement et de l'APL des communes.

Décisions du 20/10 :
- le client règle lui-même sa page, depuis son propre lien d'édition ;
- les priorités sont calculées par l'APL ;
- le module embarquable est gardé, avec le même rendu.

#### Modèle

- **`PageClient`** (1 par `ClientInstitutionnel`) porte :
  - `jetonPublic` et `jetonEdition`, régénérables ;
  - `communes`, en codes INSEE ;
  - `professions` (vide = toutes) ;
  - `messageAccueil` (700) et `contact` (200) ;
  - `creeParId`, l'admin qui répond des priorités ajoutées par le client.

  RLS activée.
- **`PrioriteTerritoriale.origine`** vaut `APL` (calculée) ou `DECLAREE`. Les 12 priorités de la
  CPTS Nord Basse-Terre sont marquées `APL`.
- La migration `20261020120000_page_client` a été appliquée à la main (additive, idempotente).

#### Règles

- **`lib/aplPalier`** : la règle du rang (section 309) écrite une seule fois. Le classement se fait
  sur le département entier, jamais sur le seul périmètre du client.
- **`lib/pageClient`** :
  - `PERIMETRE_MAX` découle de la grille tarifaire : MSP 1 commune, établissements 2,
    CPTS/collectivité/hôpital sans plafond ;
  - `relationActive` est la même règle que celle du fil ;
  - `synchroniserPrioritesApl` crée, met à jour et retire les lignes `APL` du client. Elle ne
    touche jamais une ligne `DECLAREE`, ni la ligne d'un autre client.
- **Hors abonnement**, la page publique affiche « n'est plus active », et le lien d'édition
  n'écrit plus rien.

#### Écrans

- **`/p/{jetonPublic}`** : la page des soignants, avec le nom du client, son message et son
  contact, puis le composant commun. Non indexée.
- **`/gestion/{jetonEdition}`** : réglages du client.
  - Il peut :
    - copier le lien public ;
    - modifier son message, son contact et les professions affichées ;
    - ajouter une priorité déclarée dans son périmètre ;
    - retirer seulement les priorités qu'il a lui-même déclarées.
  - Il voit aussi le tableau APL de ses communes (valeur, rang, accès) et ses visites humaines
    (total et sur 30 jours).
  - API : `/api/page-client/{jeton}` (PATCH, POST, DELETE).
- **`/admin/pages`** : ouvrir la page d'un client, régler son périmètre (refusé au-delà de
  l'offre, avec un recalcul APL dans le même geste), régénérer un jeton, recalculer depuis l'APL.
- **`components/territoire/PostesDuTerritoire`** : rendu unique pour le module et la page. Les
  communes prioritaires portent leur niveau d'accès (« accès très faible »…).

#### État

- La page de la CPTS Nord Basse-Terre est ouverte (4 communes). Ses liens sont dans `/admin/pages`.
- Testé en local sur la base de prod :
  - page publique ;
  - écran d'édition ;
  - API : ajout, doublon refusé, commune hors périmètre refusée, jeton faux refusé, priorité APL
    non retirable, retrait d'une priorité déclarée ;
  - écran admin et recalcul.

  Les écritures de test ont été annulées, le compte admin de test supprimé, les traces effacées.
#### Page de démonstration (20/10, CPTS Horizon Santé Guadeloupe)

- **`PageClient.demo`** : les priorités sont calculées à l'affichage depuis l'APL
  (`prioritesDeLaPage`). Rien n'est écrit dans `PrioriteTerritoriale`, donc aucun effet sur le
  fil réel.
- **Rien n'est attribué au client**, qui n'a rien déclaré : le bloc s'intitule « Là où l'accès aux
  soins est le plus faible », sans « Zones prioritaires — <client> ».
- Le lien d'édition refuse l'ajout de priorités (409). L'admin bascule entre démo et page réelle :
  vers la démo, les lignes `APL` du client sont retirées ; vers le réel, elles sont écrites.
- **Client créé** : « CPTS Horizon Santé Guadeloupe » (CPTS, POC_GRATUIT, du 20/10/2026 au
  20/01/2027, avec une note « prospect »). Périmètre : Petit-Bourg, Goyave, Capesterre-Belle-Eau.
  Aucune priorité en base.
- **Titre du territoire** : les noms des communes jusqu'à trois, puis la zone, sinon le nombre.

- **Après chaque import APL** (`scripts/sync-commune-apl.mjs`), cliquer « Recalculer depuis
  l'APL » pour chaque client. Le script ne peut pas le faire lui-même (.mjs sans accès au code TS).

### SECTION 309 — PRIORITÉS CPTS SELON L'APL DE CHAQUE PROFESSION, MODULE OUVERT À TOUTES LES PROFESSIONS (20/10)

Décisions de Jean-Charles du 20/10 : « toutes les communes de la CPTS Nord Basse-Terre sont
prioritaires », pour chaque profession « en fonction de l'APL », puisque « chaque profession a son
APL distinct ». Lamentin a été retirée pour les kinés, Pointe-Noire est gardée.

#### Données (en base, sans commit)

- **APL actualisés** : millésime DREES 2024 (jeu 530, publié le 22/07/2026), importé avec
  `scripts/sync-commune-apl.mjs --apply` pour 112 communes. Les lignes portent désormais leur
  millésime et leur source.
- **Calcul du niveau** : celui que suivaient les anciens `boost*`, retrouvé et vérifié sans aucun
  écart sur les 4 professions. Les communes du département sont classées par APL croissant :
  - APL nul → niveau 3 ;
  - premier quart → niveau 2 ;
  - deuxième quart → niveau 1 ;
  - reste → 0, sans déclaration.

  C'est un **rang**, pas un seuil fixe. Le commentaire « boost 2 ↔ apl ≤ 166 » était faux et a été
  corrigé dans `lib/territoire.ts`.
- **12 déclarations** `PrioriteTerritoriale` (client CPTS NORD BASSE TERRE) :
  - kiné : Deshaies, Pointe-Noire et Sainte-Rose (2) ;
  - infirmier : Deshaies et Sainte-Rose (1) ;
  - médecin généraliste : Deshaies (1), Pointe-Noire (1), Sainte-Rose (2) ;
  - sage-femme : Deshaies (2), Pointe-Noire, Sainte-Rose et Lamentin (1).

  Les orthophonistes et les autres professions n'ont pas d'APL DREES, donc aucune priorité.
- Le script n'écrit pas les `boost*`. `/admin/apl` affiche donc encore les anciens paliers, que le
  produit ne lit plus.

#### Module CPTS

- **Toutes les professions** de l'enum, et non plus les trois qui ont un vocabulaire de campagne.
  Avant, la moitié des priorités (médecins et sages-femmes) étaient filtrées.
- **Une ligne par commune**, avec ses professions à la suite, au lieu d'une ligne par profession.
- La **source est citée** (« APL de la DREES, 2024 »). Le millésime est lu en base, et rien n'est
  cité s'il est inconnu.

### SECTION 308 — UNE SEULE CONCLUSION, UN SEUL REGISTRE DE CONTRAT, POUR TOUTES LES PROFESSIONS (16/10)

Suite de la 307, demande de Jean-Charles : « factorise et assure-toi du comportement homogène sur
tout le scope de professions ».

#### Le trou que la 307 ouvrait

« Libre jusqu'à signature » ne valait que pour qui PEUT signer dans Soignect : contrat PDF réservé
aux abonnés, 3 natures salariées sur 4 sans modèle, aide-soignant (contrat de l'employeur),
professions sans modèle libéral (tout sauf kiné et infirmier). Pour tous les autres, l'annonce ne
se fermait plus jamais. Mesuré : **1** contrat signé des deux côtés dans Soignect, **11** accords
passés par l'ancien bouton « Confirmer », qui ne fermait rien et pouvait venir de l'une ou l'autre
partie.

#### Une seule conclusion — `lib/relationConclue.ts`

`conclureRelation(matchId)` : missions du match en `CONFIRME` (avec le nom de l'autre partie),
match en `CONFIRME`, rattachement de l'assistant. Deux chemins y mènent :

| Chemin | Qui | Facturation / trace |
|---|---|---|
| Double signature dans Soignect (route de signature) | les deux parties | bascule payant + décompte établissement ; `CONTRACT_SIGNED` |
| **« Contrat signé hors Soignect »** (`PATCH /api/matches/[id]` `status: CONFIRME`) | **le recruteur seul** (décision JC) | **aucune** (décision JC) ; `CONTRACT_SIGNED_HORS_SOIGNECT` |

Le geste remplace « Confirmer » sur l'écran Relations, et apparaît aussi sur la fiche de mise en
relation, côté recruteur, tant que la relation est en attente. Seconde pression demandée. Le
candidat reçoit une notification (« vos dates sont réservées »). Côté API : 403 pour le candidat,
409 sur une relation close.

Une conclusion occupe les dates du candidat : sa disponibilité passe en `CONFIRME`, que la
vérification de planning (section 306) lit comme « pris ». Comme pour la signature, c'est toute
sa disponibilité liée au match qui passe en confirmé, pas seulement les jours du poste
(comportement préexistant, inchangé).

Titre de la fiche : « Contrat signé » quand les briques sont confirmées ; « Mise en relation
confirmée » reste pour les 11 relations confirmées d'avant, qui ne sont pas reprises
automatiquement.

#### Un seul registre de contrat — `lib/contrats/registre.ts`

« Salarié ou libéral, et quels modèles ? » avait trois réponses :
- **écran de contrat** : règle de la section 294 ;
- **génération du PDF** : structure en repli toujours ;
- **fiche** : structure seule, et « Générer le contrat PDF — Modèle CNOMK » proposé à toute
  profession libérale.

Un orthophoniste se voyait donc proposer l'abonnement pour un contrat qui n'existe pas.

Désormais `contratSalarie`, `natureDuContrat` et `modelesDuMatch` servent les trois écrans :
- **sans modèle**, la fiche affiche « Contrat hors plateforme » et l'écran de contrat l'explique,
  avant toute offre Premium ;
- **avec modèle**, le sous-titre nomme la vraie source (CNOMK ou CNOI).

Vérifié sur les 20 relations en base : aucune ne change de registre, et les kinés gardent tous
leur modèle.

**Testé à l'écran** (comptes orthophonistes isolés, supprimés ensuite, traces comprises) :
- candidat : geste absent, API 403 ;
- recruteur : geste, confirmation, « Contrat signé », « 0 annonces actives » ;
- en base : 2 briques `CONFIRME`, notification au candidat ;
- page publique de l'annonce : 404 ; candidat PRIS sur la période ;
- fiche et écran de contrat : « Contrat hors plateforme ».

**Reste à trancher par JC :** les 11 relations « confirmées » d'avant. Lesquelles ont abouti, pour
les passer en conclues ?

### SECTION 307 — UNE ANNONCE RESTE LIBRE JUSQU'À LA SIGNATURE (16/10)

**Signalé par Jean-Charles :** le Planning proposait de partager « Assistant 4 » (« Kiné assistant
Pointe-Noire Guadeloupe 1600€/mois en MSP »), et le lien menait à « page introuvable ».

**Cause :** une mise en relation `EN_ATTENTE` depuis le 08/10. Depuis la section 184, toute
relation en cours (`EN_ATTENTE`, `DISCUSSION`, `CONFIRME`) retirait l'annonce du fil de tous les
autres, et depuis la section 298 fermait sa page publique et son image de partage (404). Une
relation sans réponse suffisait à tuer un lien partagé sur Facebook ou WhatsApp.

**Décision de Jean-Charles :** « une annonce devrait être libre jusqu'à signature ».

**Ce qui change :** `offreOuverteLe` (lib/feedFilters) ne filtre plus les relations en cours.
`NO_ACTIVE_MATCH_FILTER` est supprimé, et `offreRecevableLe`, devenu identique, est fondu dans
`offreOuverteLe`. La signature des deux côtés pose `briqueStatus = CONFIRME` sur les missions du
match : `EST_UNE_OFFRE` (`RECHERCHE`) les écarte d'elle-même. Rien d'autre n'est nécessaire.

`ACTIVE_MATCH_STATUSES` reste pour compter les relations et refuser les gestes qui appartiennent à
la relation (section 276).

**Mesuré au 16/10 :** 51 annonces ouvertes avant, 69 après. Les 18 rouvertes portent des relations
`EN_ATTENTE` (5) ou `CONFIRME` (13). Une relation `CONFIRME` est un accord posé par le bouton
« Confirmer » : aucune n'a de contrat signé des deux côtés (une seule signature titulaire, sur une
relation en attente). Si l'une correspond à un poste pourvu hors plateforme, son annonce
réapparaît : le titulaire la retire ou la passe en occupé depuis le Planning.

**Vérifié :** build OK ; `/annonce/cmv6qf0o20009txlblmfwtvej` répond 200 (trace de ma visite
supprimée).

### SECTION 306 — UN INTÉRÊT SE VÉRIFIE SUR LE PLANNING DU CANDIDAT (15/10)

Demande de Jean-Charles : un chercheur de poste trouve un poste qui lui plaît, l'application
vérifie sur son planning qu'il est libre, et lui propose de publier ses dates. S'il n'est libre
qu'en partie, il se propose sur les jours libres. S'il n'est pas libre, son intérêt est refusé.

**Planning lu** (`lib/disponibiliteSurPeriode`, calculs purs dans `lib/disponibilitePure`) : les
briques actives du candidat. Sont **occupés** les jours d'un remplacement signé (`CONFIRME`) et
les dates bloquées (`INDISPONIBLE`) ; une relation en attente n'occupe rien. Sont **couverts**
les jours d'une disponibilité publiée (`RECHERCHE` datée). Jours civils inclusifs, lus en UTC.
Une période déjà commencée n'est examinée qu'à partir d'aujourd'hui.

**Quatre états**, calculés par `POST /api/swipe` sur tout « Intéressé » d'un candidat sur une
offre à période fermée :

| État | Condition | Effet |
|---|---|---|
| `PRIS` | aucun jour libre | **refus 409 avant toute écriture**, le message nomme le conflit (« dates bloquées du 25 janv. au 15 févr. ») ; rien n'est signalé au cabinet |
| `PARTIEL` | des jours occupés, d'autres libres | intérêt enregistré ; feuille « Vous n'êtes libre qu'en partie » qui nomme le conflit, liste les jours libres et pré-remplit la plus longue plage non publiée (pastilles s'il y en a plusieurs) |
| `LIBRE` | tout libre, une partie non publiée | intérêt enregistré ; feuille « Ouvrez ces dates pour ce poste », dates pré-remplies |
| `COUVERT` | tout libre et déjà publié | rien de plus qu'avant |

La feuille est `FeuilleDispoExpress` (section 288). Elle s'ouvrait seulement pour qui n'avait
rien publié ; elle s'ouvre désormais aussi pour qui a publié, quand ses disponibilités ne
couvrent pas les dates du poste. Sur une plage tirée du planning, le choix « poste long terme »
est masqué. Une offre sans période fermée (poste durable) garde la règle d'avant.

Vérifié à l'écran le 15/10 avec des comptes de test isolés (profession orthophoniste, absente de
la base), supprimés ensuite : refus sur B, feuille partielle sur A avec publication du 6 au 8
janvier, feuille « Ouvrez ces dates » sur C.

**Complété le 15/10, même jour :**

- **Le fil n'affiche plus une offre où le candidat est entièrement pris.** Le filtre est
  `sansOffresOuJeSuisPris`, une requête pour tout le lot. Libre en partie, il la voit toujours.
- **La fiche ouverte par lien (`/annonces?card=<id>`) applique la même règle.** Elle appelait la
  route de swipe sans la feuille. Elle ouvre désormais `FeuilleDispoExpress` sur les jours
  libres, puis se referme, sans quoi elle couvrirait la feuille. `/api/missions/[id]/card`
  renvoie `estSalariat`.
- **Module CPTS : le bouton « Ça m'intéresse » remplace « Je suis disponible sur ces dates ».**
  Il mène à `/annonces?card=<id>`, où l'intérêt se vérifie sur le planning et parvient au
  recruteur. L'ancien lien ouvrait le formulaire complet, qui ne vérifiait rien et ne disait
  rien au recruteur. Hors connexion, la connexion garde le chemin.

Vérifié à l'écran avec des comptes orthophonistes isolés, supprimés ensuite :
- arrivée non connectée sur `/annonces?card=`, connexion, retour sur la fiche ;
- « Intéressé », puis feuille partielle ;
- offre « entièrement prise » absente du fil.

### SECTION 305 — LES DEUX PAGES DES AIDES-SOIGNANTS (14/10)

Demande de Jean-Charles : une page pour l'aide-soignant qui cherche un poste, une pour qui recrute.

- **Nouvelle porte `CANDIDAT_SALARIE`** (slug `poste`, montre les offres EMPLOYEUR) : la porte
  CHERCHEUR parle remplacement libéral, faux pour un AS. Page `/poste-aide-soignant-guadeloupe` :
  « Je cherche un poste d'aide-soignant », CTA « Publier ma disponibilité », lien d'inscription
  avec `profileType=REMPLACANT` (l'écran du choix libéral est sauté, et l'inscription dit
  « candidat·e à un poste salarié »).
- **Page recruteur** `/emploi-aide-soignant-guadeloupe` (section 304) inchangée dans sa forme.
- **Qui emploie, par métier** : `Profession.employeurs` — AS « EHPAD, SSIAD, cliniques, hôpitaux,
  SSR » ; infirmier ajoute SSIAD et HAD ; kiné inchangé. Utilisé par la méta-description et
  l'image de partage de la porte établissement et par la nouvelle porte.
- SSIAD : ajouté à la grille partenaire (« EHPAD, SSIAD, SSR, clinique ») et à `TypeInstitution`
  (appliqué en production le 14/10).
- Cartes d'annonce : une offre d'établissement (`titulaireKind = STRUCTURE`) est étiquetée
  « Établissement », plus « Cabinet ».

**Infirmier libéral employeur d'un AS : non promis.** R.4311-4 CSP limite la collaboration
infirmier–aide-soignant aux établissements et services (sanitaires, sociaux, médico-sociaux) ;
en libéral, les soins de l'AS ne sont pas facturables à l'Assurance maladie. Aucune page cabinet
pour les AS ; rien ne bloque pour autant un cabinet de choisir AIDE_SOIGNANT à l'inscription.

### SECTION 304 — LES AIDES-SOIGNANTS, PROFESSION SALARIÉE SEULEMENT (14/10)

Demande de Jean-Charles, pour vendre l'offre partenaire aux EHPAD (premier besoin : IDE et AS).
Enum `Profession` + `AIDE_SOIGNANT` (ajout appliqué en production le 14/10).

**Décision : le contrat est celui de l'employeur.** Pas d'ordre, pas de libéral, pas de modèle-type
à transcrire ; le contrat d'un AS dépend de la convention collective de l'établissement (FHP,
FEHAP, CCN 51) ou du droit public à l'hôpital. En composer un serait faux pour la plupart des
employeurs. `CONTRAT_FOURNI_PAR_L_EMPLOYEUR` (lib/contrats/gabaritsSalarie) l'écrit ;
`salariatPublicable` remplace `aDesGabaritsSalarie` dans les prédicats de publication et du fil.
`aDesGabaritsSalarie` reste faux pour les AS, exprès.

- Publication : aucun type libéral (aucun gabarit), tuile « Salariat » ouverte.
- Disponibilité candidat : « Vacations, CDD court » / « Poste durable » ; pas d'assistanat, pas
  d'encart rétrocession ; « ouvert au salariat » n'est pas une case — toujours vrai.
- Fil : un AS est ouvert au salariat par nature (filtres `ouvertSalariat` levés pour la profession).
- Contrat : écran « établi par l'employeur », la route refuse en 422 avec la même phrase.
- Diffusion : `AIDE_SOIGNANT` dans le vocabulaire, page `/emploi-aide-soignant-guadeloupe`
  (porte établissement seule) avec image de partage ; colonne au tableau de la page CPTS
  (`courtPluriel`). Pour une profession sans type libéral, les textes disent « les
  aides-soignants », pas « ouverts au salariat ».

**Admin et diffusion mis en cohérence** : `/admin/diffusion` regroupe les pages par profession
(groupe dérivé de `courtPluriel`) ; les pages employeur proposent « Vous recrutez aussi un… »
vers les autres métiers de la même porte, et la page CPTS renvoie aux pages MSP et
établissement de chaque métier — liens dérivés de `PAGES_PUBLIEES`. Les listes de professions de
l'admin (profils, priorités, statistiques) dérivaient déjà de l'enum.

**Passe vocabulaire salariat (15/10)** — partout où un AS ou un établissement est nommé, la
règle vit dans `lib/libellesPoste` (`libelleRoleSalariat`, `libelleAuteur`, `libelleTypePoste`,
`phraseIntentionPartage`), prédicat `contratFourniParEmployeur` :
- Inscription : écran 1 réduit à Établissement / Candidat·e pour une profession salariée seule.
- Identité contractuelle : `requiredContractFields` vide pour l'AS (contrat, signature, Compte).
  Page Compte : ni RPPS ni ordre, champ facultatif « N° de diplôme (DEAS) » (`numeroOrdre`),
  aucun astérisque, mention « contrat établi par l'employeur » ; pas de choix cabinet/structure
  pour un établissement AS.
- Rôles : en-tête, chat, relations, carte, fiche détail, liste des intéressés, notification
  d'intérêt disent « Établissement » / « Candidat », jamais « Cabinet » / « Remplaçant ». Un AS
  en compte ASSISTANT est « Candidat », pas « Assistant ».
- Type de poste d'un candidat AS : « Disponible en CDD, vacations » / « Cherche un poste
  durable ». L'ASSISTANAT n'existe pas pour lui : POST et PATCH `/api/missions` le rangent en
  COLLABORATION côté serveur, quel que soit le chemin (formulaire, feuille express, édition).
- Feuille express (section 288), courrier d'intérêt en souffrance (290), bandeau long terme,
  tableau Mes disponibilités, vides du fil : « établissement(s) » et « poste durable ».
- Page publique `/annonce/[id]` et vignette de partage : libellé via `libelleTypePoste` avec
  `natureSalariat` (un CDI d'établissement ne s'affiche plus « Collaboration libérale ») ;
  Google Jobs reçoit FULL_TIME / TEMPORARY / PER_DIEM pour un poste salarié, plus CONTRACTOR.
  Les vignettes déjà stockées gardent leur ancienne phrase jusqu'à leur régénération.
- Parcours testé à l'écran le 15/10 (deux comptes test, supprimés ensuite). Corrigé à la suite :
  pas de « Envoyer un contrat » (chat, tiroir des relations) quand le contrat est celui de
  l'employeur ; Planning d'un établissement : badge CDI/CDD via `libelleTypePoste`, légende
  « En poste » / « Remplacement en cours » ; Compte candidat AS : plus de bascule « ouvert au
  salariat », « Accès gratuit à vie pour les candidat·es » ; « Nom de l'établissement » et
  exemple d'accroche d'établissement (inscription, Compte) ; limite d'accroche affichée selon
  le type (700 / 280) ; « Visible par les établissements », « signale votre nom à
  l'établissement » ; mention saisonnière sans « remplaçants » pour un établissement AS.
- Mes disponibilités d'un compte REMPLACANT : ses recherches long terme SANS dates (feuille
  express, formulaire « poste durable ») s'affichent en cartes au-dessus de la frise, avec
  Modifier / Supprimer / partage (composant `RecherchesPosteDurable`, partagé avec la vue
  assistant). Avant, la frise datée ne les montrait nulle part. Vaut aussi pour les kinés.

**Limites** : un établissement = une profession par compte, donc un EHPAD qui recrute IDE et AS
ouvre deux comptes. L'assistance IA reste réservée aux kinés (section 294). Parcours non testé de
bout en bout (inscription → publication → fil) : vérifié au typage, au build et au rendu.

### SECTION 303 — L'OFFRE PARTENAIRE A UN PRIX (14/10)

Grille arrêtée par Jean-Charles, affichée dans `BlocPartenaire` (portes territoire, MSP, emploi) ;
source unique `lib/tarifsPartenaire.ts`. HT, à l'année, engagement d'un an.

| Structure | Contenu | Prix | Lancement (5 premiers, 1re année) |
|---|---|---|---|
| Maison de santé | 1 commune, toutes professions | 590 € | 290 € |
| CPTS, collectivité | tout le territoire, module, bilan trimestriel | 1 900 € | 950 € |
| EHPAD, SSR, clinique | 1 établissement, 2 communes (« forfait Structure inclus » retiré le 22/10, section 324) | 1 900 € | 950 € |
| Hôpital | plusieurs sites, bilan trimestriel | dès 4 900 € | 2 900 € |

La ligne de la porte visitée est mise en évidence ; les autres restent visibles. « Sur devis » a
disparu. Le tarif de lancement se donne contre logo et retour d'expérience à six mois. La CPTS
Nord Basse-Terre reste gratuite (conflit d'intérêts : JC en est secrétaire).

**Paiement** : chaque ligne porte un `lienPaiement` (Payment Link Stripe, tarif de lancement,
annuel) ; vide, la ligne n'a pas de bouton. Les 4 liens sont créés et en ligne depuis le 14/10 (bouton « Souscrire
en ligne »). Le webhook ignore ces paiements (aucun `profileId`) :
l'administrateur saisit les communes à réception, et applique à la main le « forfait Structure
inclus ». `TypeInstitution` gagne HOPITAL, EHPAD, SSR, CLINIQUE (14/10, ajout appliqué en production).

### SECTION 302 — LA PAGE CPTS PARLE DE TOUTES LES PROFESSIONS (14/10)

Signalé par Jean-Charles : la page territoire ne comptait que les postes de kiné, en liste, sous un
titre « Structurer l'offre de kinésithérapie ». Une CPTS pilote toutes les professions.

- « Postes ouverts » devient un tableau zone × profession (colonnes = `VOCABULAIRE_PROFESSION`,
  aujourd'hui kinés et infirmiers), avec totaux de ligne et de colonne ; un zéro s'affiche « – ».
- Titre, accroche, méta et image de partage disent « offre de soins ». L'URL garde `kine` (indexée).
- La phrase « vérification de l'inscription à l'Ordre avant signature » est retirée : le blocage
  (`enforceContractProfile`) est à faux en production, la page promettait ce qui ne tourne pas.
- La trace compte désormais les postes toutes professions confondues.

### SECTION 301 — L'OFFRE PARTENAIRE EST ENFIN DITE (14/10)

Demande de Jean-Charles : mettre en avant qu'une MSP, un EHPAD, une CPTS ou un hôpital, **en devenant
partenaire (payant)**, obtient une mise en avant de ses zones en tension — pour orienter l'offre selon
ses objectifs, pas seulement recruter au coup par coup.

**Le levier existait déjà (section 214) et n'était annoncé nulle part.** Vérifié dans le code avant
d'écrire une ligne : une `PrioriteTerritoriale` (commune × profession), portée par un
`ClientInstitutionnel` actif, ajoute des points à l'ORDRE du fil des candidats de cette profession ;
la carte porte « déclarée prioritaire par <structure> ». Le levier s'éteint à `revueLe` ou à la
clôture. En base le 14/10 : 1 client (CPTS, `POC_GRATUIT`), 2 priorités.

Bloc `BlocPartenaire` sur les portes `offrePartenaire` : TERRITOIRE, MAISON_DE_SANTE, ÉTABLISSEMENT
(kiné et infirmier). Absent des portes chercheur et cabinet. CTA « Devenir partenaire » →
`/register?src=partenaire-<porte>-<profession>` (sous la limite de 40 caractères de `src`).

**Ce que le bloc ne dit pas, délibérément :**
- « remontent **dans** le fil », pas « en tête » : ce sont des points ajoutés à la désirabilité, pas
  un rang garanti. La première version poussée (c629f5c) disait « en tête » — corrigé au commit suivant ;
- aucun prix : aucun n'est arrêté — « offre payante, sur devis » ;
- la remontée vaut pour **toutes** les annonces de la commune, pas pour celles du seul partenaire :
  on promeut une zone en tension, pas un employeur.

**Nuance non écrite sur la page** : la mention nomme la structure quand une seule institution
apparaît dans le fil du candidat ; s'il y en a plusieurs, la formule devient neutre (« où votre
profession est signalée comme manquante »).

**Limites à connaître avant de vendre** : `TypeInstitution` ne connaît ni hôpital ni EHPAD (seulement
`AUTRE`) ; le partenaire ne règle rien lui-même, il demande et l'administrateur saisit (section 233).

La page CPTS disait « Gratuit pour les structures territoriales pendant la bêta » : elle dit désormais
« Consultation gratuite pendant la bêta. Mise en avant de vos zones : offre partenaire. »

### SECTION 300 — LES PAGES DU GABARIT COMMUN N'AVAIENT PAS D'IMAGE DE PARTAGE (14/10)

Signalé par Jean-Charles : les miniatures des pages infirmier ne s'affichaient pas sur Facebook. Cause :
une page qui déclare son propre `openGraph` sans image ne reprend PAS l'image du segment racine. Les
pages composées par `PagePorte`, et la page CPTS, servaient donc un partage sans `og:image` — défaut
ancien sur recrutement / emploi / territoire kiné, révélé par les nouvelles pages.

Chaque route a désormais son `opengraph-image.tsx`, qui délègue à `lib/ogPorte` ; titres et
sous-titres courts portés par la porte (`ogTitre`, `ogSousTitre`). Runtime Node : le module des pages
lit les enums Prisma. Vérifié en production avec l'agent `facebookexternalhit` : 8 images en 200 PNG.
Facebook garde en cache un partage déjà scrapé : repasser chaque URL dans le Sharing Debugger.

### SECTION 299 — UNE PAGE PAR PUBLIC : CPTS, MSP, ÉTABLISSEMENTS, ET LES INFIRMIERS (14/10)

#### Ce qui change

| Page | Public | Nouveau |
|---|---|---|
| `/maison-de-sante-kine-guadeloupe` | MSP qui recrutent un kiné | oui |
| `/maison-de-sante-infirmier-guadeloupe` | MSP qui recrutent un infirmier | oui |
| `/remplacement-infirmier-guadeloupe` | infirmiers qui cherchent un poste | oui |
| `/recrutement-infirmier-guadeloupe` | cabinets infirmiers qui recrutent | oui |
| `/emploi-infirmier-guadeloupe` | hôpitaux, cliniques, EHPAD, SSR, centres de santé | oui |
| `/territoire-kine-guadeloupe` | CPTS et collectivités — **ne parle plus aux MSP** | modifiée |

Une MSP recrute : elle reçoit la page d'un employeur (porte `MAISON_DE_SANTE`, camp montré
`CANDIDAT`), pas l'argumentaire territorial d'une CPTS, qui pilote une offre sans recruter. La page
CPTS renvoie vers les deux pages MSP.

#### Les types de poste se dérivent des contrats

Les textes nommaient « assistanat » en dur. Il n'existe pas chez les infirmiers (aucun modèle de
l'Ordre) : les phrases lisent désormais `missionTypesPour(profession)`, la même source que le
formulaire de publication. Une page ne peut plus annoncer un poste que l'écran refuse.

`Profession` porte trois formes de plus — `unSingulier`, `deSingulier`, `deCourt` — parce que
« de infirmier » ne se corrige pas par composition. Déclarées, pas dérivées (même règle que `slug`).

**Contrôle de non-régression** : les 90 textes kiné (3 territoires × 4 portes × titres, accroches,
méta, chemins) comparés avant/après. **Seules les 9 lignes de la porte TERRITOIRE changent**, celles
qui retirent les MSP. Les chemins et clés de trace historiques sont intacts.

#### Un registre des pages servies

`PAGES_PUBLIEES` alimente le sitemap et `/admin/diffusion`. Le sitemap n'en listait que 3 sur 7 :
recrutement, emploi et territoire n'y avaient jamais été. Il en liste 12.

Le bouton d'inscription de `PagePorte` porte désormais `src=<clé de trace>` : on saura quelle page
produit des inscriptions, pas seulement des visites.

#### Ce que ces pages ne disent pas, et pourquoi

- **Rien sur un badge « exercice coordonné »** : la case compte dans le score de compatibilité d'un
  candidat qui la recherche, mais aucune carte ne l'affiche et le fil ne trie pas dessus.
- **Pas de page infirmier Saint-Martin / Saint-Barth, ni de page territoire infirmier** : aucune
  annonce infirmière n'y existe.

#### Points ouverts, constatés en base le 14/10

- **0 infirmier ouvert au salariat** (15 kinés). La page établissement infirmier décrit un mécanisme
  vrai, sans public aujourd'hui.
- La page établissement montre **tous** les candidats du camp, y compris ceux qui ne sont pas ouverts
  au salariat — comportement antérieur, commun aux deux professions.
- Un compte titulaire porte **une** profession : une MSP qui recrute kiné et infirmier a besoin de
  deux comptes.
- La page CPTS affirme « vérification de l'inscription à l'Ordre avant signature » ; tant que
  `enforceContractProfile` est à `false`, c'est un avertissement, pas un blocage.

### SECTION 298 — UNE ANNONCE ÉCHUE N'EST PLUS PROPOSÉE (13/10)

**Mesure (13/10, lecture seule)** : 68 offres actives, dont 4 à période échue (2 depuis < 30 j,
2 depuis 1 à 6 mois), toutes servies au fil. Sur 30 jours : 1 swipe « intéressé », 2 signaux
d'intérêt dont 1 après la fin ; depuis toujours, 3 emails « quelqu'un s'intéresse à votre
annonce » partis pour une période passée. Aucune relation créée sur un poste échu (0/19).

**Un prédicat, trois échelons** (`lib/feedFilters.ts`), la borne de date écrite une fois :

| Prédicat | Contenu | Utilisé par |
|---|---|---|
| `offreOuverteLe` | offre + aucune relation en cours + période non échue | fil (et ses compteurs), liste `/api/missions`, page publique, image de partage, sitemap, pages de diffusion, embed, Saint-Barth/Saint-Martin, rattrapages |
| `offreRecevableLe` | offre + période non échue | route de swipe, `signalerInteret`, « signaler à nouveau », tiroir, intérêts reçus |
| `periodeNonEchueLe` | `endDate` nulle ou ≥ jour local | les deux ci-dessus |

`offreRecevableLe` existe parce que la mise en relation depuis le tiroir des intérêts reçus doit
rester possible sur une annonce déjà engagée ailleurs — la garde du swipe ne filtrait pas les
relations en cours avant, elle ne le fait pas davantage.

**Jour local** (`lib/jourLocal.ts`) : `endDate` est stockée à 00:00 UTC du jour civil ; on la
compare à 00:00 UTC du jour de la Guadeloupe. L'ancienne borne `setHours(0)` prenait minuit UTC
sur le serveur — dès 20 h locales, une annonce finissant le jour même sortait. Les pages de
diffusion comparaient à l'instant présent : l'annonce disparaissait la VEILLE à 20 h.

**Filtre à la lecture** : `isActive`, `briqueStatus` et les données ne bougent pas. Le cabinet
garde l'annonce au Planning ; l'encart dit « n'est plus visible par les candidats » et garde ses
deux issues, et il bascule à la même borne (il s'affichait dès le dernier jour).

**Swipe** : un « intéressé » sur une carte échue restée à l'écran → 409 avant toute écriture
(aucun swipe, aucun signal, aucune notification), message affiché dans le fil. Un « pas
intéressé » reste accepté. La réciprocité n'attache plus la relation à une annonce échue du
swipeur.

**Écarté** : la carte `/api/missions/[id]/card` (historique, fiche d'une annonce déjà vue ou en
relation) reste servie — un swipe depuis la fiche est refusé par la route. Les images déjà
stockées restent à leur URL de stockage ; la page et la route d'image, elles, répondent 404.

**Changement de comportement à connaître** : la page publique et l'image de partage d'une annonce
engagée dans une relation en cours répondent désormais 404, comme une annonce dépubliée.
**Annulé le 16/10 (section 307)** : seule la signature ferme une annonce.

### SECTION 297 — LE REMPLAÇANT EN PLACE A SA PROPRE NUANCE (13/10)

**Constat** : sur la ligne de Marion, « SIMON » (remplaçant de Marion du 26/10 au 06/11) avait le
vert exact de l'occupation de Marion, sans terme, qui couvre toute la ligne. Vert sur vert, et
aucun bord entre deux briques. Simon remplace aussi le titulaire du 21 au 23/10, même défaut.

**État distinct, dérivé** : « remplaçant en place » = occupation confirmée, bornée, posée DANS la
période d'une occupation confirmée plus longue du même poste (`remplaceUnOccupant`). Pas lu du
type d'annonce : la route `presence` type l'occupation d'après le POSTE, si bien que Simon sur le
poste d'une assistante était enregistré « assistanat » (retypé en REMPLACEMENT en base le 13/10
à la demande de JC) et la présence du titulaire sur son siège « remplacement ».

| État | Fond | Texte | Bord | Contraste |
|---|---|---|---|---|
| Confirmé | `--vert-palme` #3D7A5C | blanc | — | 5,1:1 |
| Remplaçant en place | `--vert-palme-clair` #DCEDE3 | `--vert-palme-fonce` #1F4A35 | 2 px #3D7A5C | 8,3:1 |

Écart en niveaux de gris entre les deux fonds : 4,2:1 ; le liseré porte aussi la différence.
Chaque brique a un filet blanc d'1 px (délimitation entre briques qui se chevauchent). Brique,
infobulle et légende lisent `BRIQUE_STATUS` — une source. Le Planning des disponibilités
(côté remplaçant) n'a pas d'inclusion d'occupants : inchangé.

**Non fait** : la cause (formulaire « déclarer l'occupant » qui type d'après le poste) n'est pas
corrigée — l'état dérivé ne dépend plus du type. Doublon « Marion » 26/10→06/11 laissé en base.

### SECTION 296 — FORFAIT ET PLAFOND : SUR LA REDEVANCE, PAS SUR LE REMPLACEMENT (13/10)

**Correction d'arbitrage de JC** : les modes FIXE et PLAFONNÉE livrés en 293 sur le remplacement
appartiennent à l'**assistanat et à la collaboration** (collaborateur = assistant). Un remplaçant
se rétrocède en pourcentage, point.

| Annonce | Champ `retrocessionRate` | Modes offerts |
|---|---|---|
| Remplacement libéral | part que le remplaçant **perçoit** | pourcentage seul |
| Assistanat / collaboration libéral (hors infirmier) | **redevance** versée au titulaire | pourcentage, forfait mensuel, pourcentage plafonné |
| Collaboration infirmier | redevance | pourcentage seul — l'art. 7 CNOI est une clause réglementaire au % du CA |
| Salariat | — | aucun |

- Le plafond porte sur la **redevance**, donc toujours sur la part du cabinet ; au-delà, les
  honoraires restent acquis à l'assistant/collaborateur. Unité : le mois.
- Une source : `lib/retrocession.ts` — `resumeRedevance` (résumé), `clauseRedevance` (art. 4
  assistanat / art. 5 collaboration, phrase d'origine mot pour mot en mode pourcentage),
  `resumeRetrocession` (remplacement, pourcentage seul). L'article 6 du remplacement est revenu à
  sa phrase d'origine.
- Règle appliquée **dans les routes** (`modesRedevanceAutorises` + `normaliserRetrocession`) :
  hors assistanat/collaboration libéral, le mode retombe à POURCENTAGE et les montants à null. Le
  PATCH relit type, salariat et profession du **propriétaire** en base.
- Trouvé en route : le curseur de redevance du contrat partait d'un 40 % figé, ignorant le taux
  publié par le cabinet. Il part désormais de l'annonce (repli 40).
- Vignette de partage : inchangée sur le remplacement (pourcentage) ; la redevance n'y est toujours
  pas affichée — à décider.
- Base au 13/10 : 58 remplacements, 28 assistanats, 4 collaborations, tous en POURCENTAGE — rien
  à migrer.

### SECTION 295 — LA RÉTROCESSION SUR L'IMAGE DE PARTAGE (09/10)

#### Une seule source de texte, et c'est la contrainte principale

`resumeRetrocession()` nourrit désormais l'image, la phrase du fil et l'article 6 du contrat.
Réécrire la formule dans la vignette produirait une image qui promet autre chose que le contrat —
et c'est l'image qui circule **hors du produit**, là où rien ne la corrige : un aperçu Facebook
déjà scrapé n'est pas rattrapable.

Les libellés ont donc été repris à la source, pas dans l'image :

```
POURCENTAGE  « 75 % des honoraires pour le remplaçant »
PLAFONNEE    « 75 % pour le remplaçant · part du cabinet plafonnée à 3 200 €/mois »
FIXE         « Forfait 2 400 €/mois »
```

**LE SENS EN TOUTES LETTRES.** `retrocessionRate` est la part que le remplaçant PERÇOIT (défaut
70, article 6 : « le remplaçant percevra 70% »), quand l'usage appelle « rétrocession » les 30 %
qui reviennent au cabinet. L'ancien texte, « 75 % de rétrocession », laissait le lecteur choisir
le sens — sur une image publique, sans personne à qui demander.

**RIEN SI LE MONTANT MANQUE.** Un plafond annoncé sans montant ne se dégrade PAS en simple
pourcentage : « 75 % pour le remplaçant » décrirait un accord non plafonné, c'est-à-dire la
lecture la plus favorable d'une annonce qui ne la promet pas. Et jamais le repli de 70 % : il sert
à rédiger un contrat, il n'est pas une promesse.

#### Pas sur un assistanat, et c'est une question de sens

Sur un assistanat, la MÊME colonne porte le sens inverse : le formulaire la nomme « Redevance
versée au cabinet » et l'explique comme « la part des honoraires que l'assistant reverse ». Le
même `25` veut donc dire « le remplaçant garde 25 % » d'un côté, « l'assistant reverse 25 % » de
l'autre. Une image publique ne peut pas porter cette ambiguïté — et aucun gabarit n'imprime
d'ailleurs ce chiffre côté assistanat.

#### Deux pièges de rendu, tous deux vérifiés à l'image

**U+202F.** `(12500).toLocaleString("fr-FR")` rend « 12 500 » avec une ESPACE FINE INSÉCABLE —
vérifié, `codePointAt` donne bien `202F`. Absente de beaucoup de polices, elle serait sortie en
carré vide au milieu du montant. Formatage à la main en U+00A0, contrôlé sur 800 / 2 400 / 3 200 /
12 500 / 125 000 : aucun U+202F.

**Pleine largeur, pas une ligne étiquette/valeur.** Les lignes DATES et LIEU tiennent en 460 px
parce qu'elles portent une date ou une commune. La phrase plafonnée fait 65 caractères : dans la
même colonne, l'ellipsis l'aurait coupée après « part du cabinet plafonnée à… », supprimant le
montant **tout en laissant croire qu'il existe**. Elle occupe donc les 600 px de la zone de
sécurité, à 26 px, et revient à la ligne — pas de `WebkitLineClamp`, ignoré par ce moteur.

#### Vérifié en production, banc purgé

Cinq images regardées sur `www.soignect.fr`, dont le pire cas : titre de 93 caractères (cap
produit : 100) **et** plafond à 12 500 €. Deux lignes de titre tronquées par le calcul existant,
deux lignes de rétrocession, aucun chevauchement avec le pied, aucun montant coupé, glyphes de
l'espace insécable et du séparateur `·` corrects.

Banc : 1 cabinet, 6 annonces, domaine `.invalid`, purgé — contrôle à 0. Base : 88 profils,
81 annonces, toutes en `POURCENTAGE`.

#### Ce que ça expose, et ce qui reste à décider

La vignette n'a **aucune garde de session** : c'est l'image que Facebook et WhatsApp affichent à
qui n'a pas de compte. Le chiffre devient donc public dès qu'une annonce est partagée — alors
que la page publique `/annonce/[id]` et les pages de diffusion, elles, ne l'affichent pas.
C'est un écart assumé le temps que l'exploitant tranche ; une case « Afficher la rétrocession sur
la vignette » est décrite dans le rapport du 09/10, non implémentée.

**La clause FIXE mérite un avis juridique avant d'être rendue plus visible** : un forfait mensuel
versé à un remplaçant libéral indépendamment des honoraires encaissés s'écarte du modèle CNOMK,
qui raisonne en pourcentage de ce que le remplaçant encaisse. Ce point est signalé à l'exploitant,
pas tranché ici.

---

### SECTION 294 — CE QUI TRAHISSAIT ENCORE UNE APPLICATION « POUR KINÉS » (09/10)

Dix infirmiers entrent en bêta sur une base de 88 profils, **zéro infirmier**. Relevé des
surfaces qui les trahissaient, puis correction. Aucune donnée fictive : bancs en `.invalid`,
purgés, contrôle à 0.

#### Vocabulaire

**« jusqu'à 8 séances »** — l'Avenant 7 des kinés — s'affichait dans les DEUX formulaires de
publication, sous la case « exercice coordonné », quelle que soit la profession. Phrase désormais
dérivée : l'avantage nommé là où il est vrai, la structure décrite ailleurs.

Je n'écris PAS un `Record<Profession, string>` complet. Il faudrait affirmer, métier par métier,
ce que l'exercice coordonné ouvre — accès direct des infirmiers, des orthophonistes, des
podologues. Je ne tiens pas ces règles, et une phrase juridique inventée dans un formulaire est
pire qu'une phrase générale : elle est crue. Ajouter une profession = ajouter une ligne, le jour
où la règle est vérifiée.

Deux autres, trouvées au grep :

- `/compte` proposait **« Kiné passionné… »** comme exemple d'accroche à un infirmier, sur
  l'écran où il se décrit. Le module des exemples (section 278) tenait déjà la phrase
  infirmière — elle n'était branchée qu'à l'inscription.
- La carte d'un remplaçant portait l'étiquette courte **« Kiné »**. Le type `Publieur` ne porte
  pas la profession, et la lui ajouter obligerait à traverser dix appelants pour cinq lettres :
  « Rempl. » dit la même chose, abrégé.

**LAISSÉ VOLONTAIREMENT** : les pages de diffusion (`/remplacement-kine-guadeloupe`,
`/emploi-kine-guadeloupe`, Saint-Martin, Saint-Barth) et leurs images. Elles s'adressent aux
kinés par construction, jusque dans leur URL — les neutraliser détruirait leur objet. Elles sont
déjà paramétrées par {profession × territoire} : ouvrir une page infirmière = ajouter une entrée.
Également laissés : les gabarits de contrat kiné, et les deux mots « kiné » des gabarits
infirmier — ce sont des commentaires, rien de visible.

#### Assistance IA

Les quatre invites nomment « kinésithérapeute » : « extracteur pour une plateforme de mise en
relation de KINÉSITHÉRAPEUTES », « cabinet de KINÉSITHÉRAPIE qui recrute ». Ce n'est pas un détail
de ton — le modèle s'en sert pour décider ce qu'est un acte, une organisation plausible. Soumise
au texte d'un infirmier, l'extraction lit des tournées à domicile avec une grille de cabinet.

**Désactivée hors kiné**, pas élargie : remplacer le mot par « professionnel de santé » rendrait
l'invite grammaticalement correcte et silencieusement moins juste. Un extracteur qui se trompe
sans le dire est pire qu'un bouton absent.

Boutons **retirés** et non grisés — un bouton désactivé invite à chercher ce qui le débloquerait,
et ici rien ne le débloque. La route refuse en 409 nommé : masquer suffit à l'écran, pas à l'API.

**État pour les médecins** : identique à toutes les professions hors kiné — aucune assistance,
aucun bouton, saisie manuelle entière. Elle n'a jamais dépendu de l'IA.

#### Partage

L'image de repli du produit ENTIER — accueil, connexion, inscription, pages légales — affichait
« Le job board des kinés de Guadeloupe ». La méta-description nommait les seuls
kinésithérapeutes. Les deux sont neutres.

La note de 2025 sur cette description disait : « le produit ne sert qu'une profession, le dire ici
est exact ; le jour où une seconde s'ouvre, elle suivra le registre ». Le jour est arrivé. Elle ne
nomme plus personne en particulier : énumérer onze professions la rendrait illisible, en citer
deux ferait une hiérarchie.

Une annonce d'infirmier partagée ne portait déjà aucun mot kiné : `vignetteAnnonce` et les
métadonnées d'annonce viennent de l'annonce elle-même.

#### Salariat — deux défauts enchaînés, dont un en impasse

`isSalariat` suivait `titulaireKind === "STRUCTURE"`, d'un temps où seules les structures
employaient. La section 262 a ouvert le salariat aux cabinets LIBÉRAUX — le modèle CNOMK du CDD
est écrit pour eux — sans que ce test suive. Il lit désormais l'annonce (`estSalariat` /
`natureSalariat`), avec repli sur la structure pour les annonces antérieures au 22/09, date
d'apparition du champ. Mesuré avant bascule : 41 annonces de titulaires, 4 de structures, toutes
antérieures. **Zéro annonce change de registre.**

La nature vient aussi de l'annonce : un cabinet qui a coché « CDI » ne doit pas se voir proposer
un CDD parce que son annonce est rangée en assistanat.

**LE SECOND DÉFAUT N'EST APPARU QU'AU BANC**, et il était pire. Tous les champs d'argent du
formulaire étaient branchés sur `isEmployeur` — le PROFIL — et non sur l'annonce. Un cabinet
libéral publiant un poste salarié voyait « CA mensuel estimé » au lieu de « Rémunération brute »,
et la soumission forçait `remunerationBrute: null`. L'annonce se publiait, la mise en relation se
formait, le bon gabarit était proposé — puis la génération échouait en 422, « la rémunération
mensuelle brute n'est pas renseignée », **sans qu'aucun écran n'ait jamais permis de la
renseigner.** Une impasse complète, invisible jusqu'à la dernière étape.

Troisième, trouvé dans la foulée : le salaire n'était pas repris de l'annonce sur l'écran de
contrat. Deux saisies du même chiffre, donc deux chiffres possibles — et c'est le second qui est
imprimé et signé.

#### Marché vide

Le fil est cloisonné par profession depuis le 17/08 : un infirmier ne verra aucune carte, et
l'écran vide disait « Plus d'annonces pour le moment — revenez plus tard », qui décrit une
attente passagère. La vérité est autre.

Il lit maintenant qu'il est parmi les premiers de sa profession, avec le seul geste utile —
publier — et **rien à cliquer s'il l'a déjà fait** : proposer de publier à qui l'a fait
laisserait croire que sa publication n'a pas pris.

Le compte porte sur les PROFILS cabinets, pas sur les annonces : « aucun cabinet n'est encore
là » et « aucun cabinet ne publie en ce moment » appellent deux phrases différentes, et seule la
première justifie de dire à quelqu'un qu'il est parmi les premiers. Compté uniquement quand le
fil est vide.

#### Mesure d'ouverture

`GET /api/admin/ouverture?profession=INFIRMIER&jours=30`. **Aucune trace nouvelle** : `SIGNUP`,
`MISSION_PUBLISHED` et `SWIPE_RIGHT` existent depuis la section 86 et portent de quoi retrouver
la profession par jointure. L'y copier aurait figé une COPIE — un compte qui change de profession
rendrait la trace fausse, la jointure suit.

« Premiers swipes » = le premier geste de chaque personne, pas le volume : dix swipes d'une seule
personne ne disent pas qu'une profession s'est mise en mouvement.

#### Vérifié au banc, purgé

```
fil d'un infirmier            0 annonce servie ✓ (cloisonnement)
                              x-feed-ma-profession-pluriel: infirmiers
                              x-feed-marche-ferme: (vide) ✓ les gabarits existent
assistance IA                 HTTP 409 nommé ✓
publication recherche IDE     201 ✓
annonce salariat CDI
  par un cabinet LIBÉRAL      201 ✓
swipe réciproque              mise en relation créée ✓
écran de contrat              isSalariat true ✓ · INFIRMIER_SALARIAT_CDI ✓
                              identité contractuelle complète des deux côtés ✓
PDF CDI et CDD                200, %PDF valide, empreintes MD5 DISTINCTES ✓
salaire pré-rempli            2600, repris de l'annonce ✓
```

Purge : traces 11 · swipes 2 · matchs 1 · notifications 2 · missions 2 · profils 2 · comptes 2.
Contrôle à 0. Base inchangée : 88 profils, 80 annonces, 0 profil infirmier.

#### Non vérifié, et dit

Le TEXTE des PDF n'a pas été lu à l'écran : le navigateur les télécharge au lieu de les afficher,
et le bac à sable bloque les téléchargements. Vérifié autrement — les gabarits infirmier ne
contiennent aucun mot kiné visible (seulement deux commentaires), et `gabaritsSalariePour` filtre
par profession, donc un infirmier ne peut pas se voir proposer un gabarit kiné.

Le parcours libéral infirmier (remplacement, deux modèles CNOI : « autorisation » et
« confrère ») n'a pas été joué : le banc portait un salariat. Les deux modèles existent avec
leurs propres champs de reversement.

---

### SECTION 293 — RÉTROCESSION FIXE ET PLAFONNÉE, ET UN COMMENTAIRE QUI MENTAIT (09/10)

> **Remplacée par la section 296** : les modes fixe et plafonné sont passés sur la redevance
> d'assistanat/collaboration. Le remplacement est revenu au pourcentage seul.

#### Le piège du mot, trouvé en ouvrant le sujet

`Mission.retrocessionRate` stocke **la part que le remplaçant PERÇOIT**, pas celle qu'il reverse.
L'article 6 du contrat le dit — « le remplaçant percevra 70% des honoraires qu'il aura encaissés »
— le défaut de 70 n'a de sens que dans ce sens-là, et le formulaire cabinet l'énonce déjà
correctement : « un “75/25” se saisit 75 ».

**`contrats/types.ts` affirmait l'inverse** : « chez le kiné, le remplaçant reverse un pourcentage
au remplacé ». Faux. La confusion vient de l'usage, qui appelle « rétrocession » les 30 % revenant
au cabinet, quand la colonne stocke le complément.

Aucun contrat n'a été affecté — ce commentaire décrivait les variantes infirmier, qui ont leurs
propres champs (`reversementDirectPct`, `redevancePct`), et aucune n'a jamais lu
`retrocessionPct`. Mais un commentaire faux sur le sens d'un pourcentage signé est exactement ce
qui finit par produire une inversion : corrigé, avec la raison écrite.

**La convention n'a PAS été touchée.** L'inverser aurait réinterprété 80 annonces en base et
chaque contrat déjà signé — un 70 devenu 30 sur un document que deux personnes ont paraphé.

#### Trois modes

```
POURCENTAGE  le remplaçant perçoit N % de ce qu'il encaisse        (comportement d'avant)
FIXE         il perçoit un montant mensuel, quel que soit son CA   le cabinet porte le risque
PLAFONNEE    il perçoit N %, mais la part gardée par le CABINET
             ne dépasse jamais P €/mois                            un remplaçant productif
                                                                   n'est plus pénalisé
```

**Le plafond porte sur la part du cabinet, pas sur celle du remplaçant.** C'est le sens courant de
l'accord, et c'est contre-intuitif au regard du champ voisin, qui exprime l'autre part : d'où un
libellé explicite à l'écran (« Part du cabinet plafonnée à »), parce que confondre les deux
mettrait un faux montant dans un contrat signé.

**L'unité est le mois**, pour les deux montants. `remunerationBrute` est déjà mensuelle et les
postes longue durée raisonnent en mois. Un remplacement de trois jours s'en accommode moins bien :
c'est le coût assumé d'une unité unique, contre la confusion certaine d'un sélecteur
jour/semaine/mois répété à côté de chaque montant.

**Réservés au REMPLACEMENT.** Sur un assistanat, le même champ nomme une redevance versée au
cabinet, et aucun gabarit ne l'imprime : y greffer un forfait aurait promis une clause qu'aucun
contrat ne porterait.

#### Une clause, un seul endroit

`lib/retrocession.ts` produit **et** la phrase du fil **et** l'article 6. Les séparer, c'est
accepter qu'une annonce promette un plafond que le contrat ne mentionne pas. Le texte du mode
POURCENTAGE est repris mot pour mot de l'article d'origine : un contrat signé hier et un contrat
généré aujourd'hui dans le même mode se lisent à l'identique.

Repli systématique sur cette phrase d'origine quand le montant du mode manque — mieux vaut
l'article juridiquement éprouvé qu'une clause tronquée sur un montant absent.

#### Un seul montant survit, et la règle est côté serveur

L'écran masque le champ de l'autre mode, mais son état garde la valeur déjà tapée : un cabinet qui
essaie « plafonnée à 3200 » puis bascule sur « fixe » enverrait les deux. Le plafond oublié
finirait dans l'article 6. Les routes de création ET de modification remettent donc à `null` ce
que le mode ne réclame pas — là où la règle ne peut pas être contournée.

Le PATCH relit le mode **déjà en base** quand le formulaire ne le renvoie pas : sans cette seconde
lecture, modifier le seul montant d'une annonce « fixe » l'aurait fait retomber au pourcentage.

#### L'écran de génération suit le mode

Il présentait un curseur de pourcentage dans tous les cas. Sur une annonce au forfait, il aurait
laissé croire qu'on négocie une part d'honoraires alors que le PDF aurait imprimé un montant fixe.
Il affiche désormais le forfait en clair, non modifiable — **le curseur négocie un taux, pas la
nature de l'accord** : changer un forfait en pourcentage au moment de générer le PDF contredirait
ce que le cabinet a publié et ce que le remplaçant a retenu. C'est à l'annonce d'être modifiée.

#### Vérifié

```
clause produite par le code livré, six cas :
  POURCENTAGE 75 %     → « percevra 75% des honoraires… »        (mot pour mot l'original)
  POURCENTAGE sans taux→ repli sur 70 %
  FIXE 2400            → « une somme forfaitaire de 2 400 € par mois, quel que soit le
                           montant des honoraires… calculée au prorata »
  FIXE sans montant    → repli sur l'article d'origine
  PLAFONNEE 75/3200    → « …sans que la part conservée par le remplacé puisse excéder
                           3 200 € par mois. Au-delà, les honoraires restent acquis au
                           remplaçant. »
  PLAFONNEE sans plafond → repli sur l'article d'origine

base après migration : 80 annonces, 80 en POURCENTAGE, 0 montant égaré,
                       18 taux existants conservés
```

#### Non fait, et su

L'extraction IA (`annonceAI.ts`) ne connaît que le pourcentage. Un cabinet qui colle « 2400 €
fixe par mois » n'obtiendra pas de pré-remplissage — le nombre dépasse le cap 0-100 et sera
rejeté, donc rien ne sera corrompu, mais rien ne sera proposé non plus. Le champ reste à saisir à
la main.

Et la rétrocession **n'est affichée nulle part au candidat** : ni sur la carte, ni sur la page
publique d'une annonce. Elle se saisit côté cabinet, et n'apparaît qu'au moment du contrat.
`resumeRetrocession()` existe et est prête pour le jour où on décidera de la montrer — ce qui est
une question de produit, pas de code : afficher « 2 400 € / mois » dans le fil changerait la
nature de ce que le fil promet.

---

### SECTION 292 — LES NUMÉROS FUIENT AVANT LE CONTRAT, PAS APRÈS (08/10)

#### La mesure, et ce qu'elle renverse

```
messages de chat contenant un numéro     7 / 100   (7 %)
conversations concernées                 6 / 17    (35 %)
personnes                                6
textes de profil                         0 / 88
textes d'annonce                         0 / 80
postérieurs à une signature de contrat   0
```

Deux faits commandent toute la section. La fuite est **exclusivement conversationnelle** :
personne ne met son numéro dans son annonce ou son profil. Et **aucun de ces échanges ne suit un
contrat signé**.

L'hypothèse de départ était qu'on s'échange un numéro une fois la relation scellée, pour
s'organiser. C'est l'inverse : **on s'échange un numéro AU LIEU de contractualiser.** Un tiers des
conversations sort de la plateforme avant qu'elle n'ait servi à quoi que ce soit.

Réserve de taille : 100 messages, 17 conversations. 7 % ± beaucoup.

#### Le téléphone était déjà là, et le consentement aussi

```
User.phone          79 / 88 comptes renseignés (90 %)   GP 31 · FR 48
User.whatsappOptIn  0 à true — ZÉRO occurrence dans src/
```

`whatsappOptIn` existe depuis la section 50-51 et n'était **ni lue ni écrite nulle part** : zéro
compte à `true`, non par refus mais parce qu'aucun écran ne permettait de cocher. Le consentement
n'était pas à inventer, il était à brancher. Et le numéro n'a jamais été exposé à l'autre partie —
il vit sur `User`, que `stripSensitiveProfile` ne touche pas, mais qu'aucune route ne sert à un
tiers.

#### La règle de détection, et pourquoi elle est plus étroite qu'au départ

La première passe cherchait aussi les suites de dix chiffres sans préfixe. Sur les sept
trouvailles elle n'a rien apporté — les sept commençaient par `+` ou `0` :

```
international  +590…  × 3        dix chiffres nus  × 0
mobile 06/07          × 4
```

Elle n'aurait ramassé que des faux positifs. `lib/numeroTelephone.ts` exige donc le préfixe :
**7 vrais sur 7, zéro faux** sur ce corpus. Contrôles négatifs qui doivent rester muets, et le
restent : SIRET à 14 chiffres, RPPS à 11, `3500 2026`, `01.02.2026`, `97139 2026`.

(Une première lecture avait annoncé « 4 faux positifs probables » : l'erreur était dans l'analyse,
pas dans les données — le `0` initial était masqué comme les autres chiffres dans les silhouettes.)

#### Avertir, jamais bloquer

Partager un numéro est légitime : celui du cabinet pour une visite, une référence, un numéro mal
recopié. Et un blocage se contourne en trois secondes (« zéro six point… ») : il ne retiendrait
que les gens honnêtes.

Le panneau s'interpose **une fois par conversation et par visite**, au-dessus du champ et non en
modale assombrie — ce n'est pas un geste à arrêter, c'est une information à donner. L'ordre des
boutons porte la décision : **« Envoyer quand même » d'abord et en plein**, « Modifier » ensuite
et en retrait.

> 📱 **Vous partagez un numéro.** C'est votre droit — mais hors de Soignect, vous perdez la trace
> écrite de vos échanges, le contrat type et le rappel des dates.

#### Le comptage se rejoue tout seul

La mesure du 08/10 a demandé de relire TOUS les messages en base et d'y passer un motif. Faisable
à 100 messages, plus longtemps ensuite — et il faut toucher au contenu des conversations à chaque
fois qu'on veut savoir si le chiffre a bougé.

La trace `NUMERO_PARTAGE` déplace la mesure au moment de l'écriture. Elle ne porte **ni le
contenu, ni le numéro** : seulement « un message de cette conversation en contenait un ». Posée
côté serveur et non sur le clic de l'avertissement — on compte ce qui est RÉELLEMENT parti, pas ce
que l'écran a montré.

#### wa.me : administration seulement, et ce n'est pas une étape

Un lien `wa.me` ouvre la conversation **chez l'expéditeur, numéro en clair**. Donner ce bouton aux
cabinets livrerait le numéro du candidat ET institutionnaliserait la sortie que la mesure vient de
constater. Le bouton vit donc dans `/admin/users`, et nulle part ailleurs.

Le numéro ne descend jamais au navigateur avec la liste : la page ne reçoit qu'un drapeau
`joignableWhatsapp`. Il ne sort qu'au moment du clic, pour une personne, via
`/api/admin/whatsapp` — qui **revérifie le consentement**, car la page peut avoir dix minutes.
Pas de bouton grisé pour les non-consentants : un bouton désactivé divulguerait une préférence.

Le message pré-rempli ne contient **aucune donnée de l'autre partie** — ni nom de cabinet, ni
titre d'annonce, ni dates. Un message WhatsApp se transfère et se capture ; le contenu reste
derrière la connexion.

> Bonjour, vous avez une activité en attente sur Soignect. https://www.soignect.fr/annonces

`WHATSAPP_OUVERT` journalise qu'un canal a été **ouvert**, par qui, vers qui. Ni le numéro, ni le
texte. Et c'est bien une ouverture, pas un envoi : personne ne sait si le message a été expédié
une fois WhatsApp lancé — la trace ne doit donc rien affirmer de plus.

#### Textes légaux

CGU §5 « Notifications WhatsApp (facultatif) » et Politique de confidentialité §6 « Notifications
WhatsApp — point d'attention », calquées sur le traitement déjà en place pour la diffusion
Facebook : canal optionnel, consentement explicite, et le transfert à un tiers nommé. Base légale
posée (consentement, art. 6.1.a). Les deux documents sont redatés du 08/10.

#### Trouvé en vérifiant

`/admin` manquait au `matcher` du middleware de la section 290 : un lien profond vers une page
d'administration perdait encore sa destination après expiration de session. Ajouté.

#### Vérifié à l'écran, banc jetable purgé

```
/admin/users          numéro dans la page HTML : 0 occurrence ✓ (drapeau seul)
/api/admin/whatsapp   consentant → lien ✓ · non consentant → 409 ✓ · non-admin → 403 ✓
trace WHATSAPP_OUVERT numéro présent : non ✓
/compte               décoche puis recoche → whatsappOptIn persiste ✓
chat                  numéro tapé → panneau affiché ✓
                      « Envoyer quand même » → message parti ✓
                      second numéro, même conversation → plus d'avertissement ✓
trace NUMERO_PARTAGE  3 sur 4 messages (le quatrième n'avait pas de numéro) ✓, sans contenu ✓
```

Banc de quatre comptes sur un domaine `.invalid`, purgé : contrôle à 0.

---

### SECTION 291 — UN REFUS D'ENVOI NE DOIT PLUS POSER DE MARQUEUR (08/10)

La section 290 s'est terminée sur une réserve : `envoyes: 7` comptait les appels revenus sans
exception, **pas les acceptations de Resend**. En tirant ce fil, le défaut s'est révélé plus large
que le compteur.

#### Le défaut

`sendEmail` renvoie un booléen depuis la panne du 30/07. **Aucune des seize fonctions d'email ne
le remontait** : toutes rendaient `void`. Un refus — domaine non vérifié, quota, clé invalide —
était donc indiscernable d'un succès pour l'appelant, alors même qu'il partait dans
`console.error` et dans Sentry.

Ça n'aurait été qu'un compteur imprécis si quatre endroits n'écrivaient pas un **marqueur** juste
après l'envoi. Un marqueur posé sur un silence ne se contente pas d'être faux : il **interdit la
reprise**.

| Endroit | Ce qu'un refus produisait |
|---|---|
| `matchsDormants` | Le marqueur de préavis autorise l'expiration 3 jours plus tard. Refus → **la mise en relation disparaît sans que personne n'ait été averti.** |
| `interetSignale` | La trace est le verrou `deja_signale`. Refus → le cabinet n'apprend rien, et plus rien ne peut le rattraper. |
| `interetEnSouffrance` | Refus → la personne sort en « déjà destinataire » sans avoir rien reçu, écartée de toute reprise. |
| `surveillanceJeton` | Refus → l'alarme du jeton Facebook devient muette pour ce seuil. C'est la seule qui prévient que la publication va cesser. |

**Dans trois de ces quatre cas, le commentaire promettait déjà le bon comportement.**
`matchsDormants` disait « un échec en cours de route laisse la relation sans marqueur » ;
`interetEnSouffrance` disait « marquer un envoi qui n'a pas eu lieu ferait perdre la personne
définitivement ». Les deux ne tenaient que pour une EXCEPTION — or un refus de Resend ne lève pas.
Le `void` rendait la promesse invérifiable, donc fausse sans que rien ne le signale.

#### Trois états, pas un booléen

```ts
export type ResultatEnvoi = "envoye" | "refuse" | "optout";
```

Un booléen confondrait « refusé » et « volontairement pas envoyé » : quelqu'un qui a coupé ce
canal n'est pas un échec d'acheminement, et le compter comme tel ferait croire à une panne. Même
forme que `ResultatSignal` et `ResultatVignette`.

Les seize fonctions rendent ce type. Les appelants en fil-et-oublie n'ont rien à changer — ils
ignorent simplement la valeur, mais ils **peuvent** désormais la lire.

#### Ce que les quatre endroits font maintenant

Tous suivent la même règle : **le marqueur ne se pose que si l'envoi n'a pas été refusé.**
`optout` marque (la personne a été traitée, la décision est la sienne) ; `refuse` ne marque pas et
laisse la reprise possible.

La campagne de la section 229 change aussi de politique. Elle marquait TOUT LE MONDE, y compris
sur refus, pour que son cron quotidien ne reprenne pas indéfiniment les injoignables. L'intention
était bonne pour une adresse malformée — définitif — mais un refus de Resend n'est presque jamais
propre à la personne : domaine non vérifié, quota, clé invalide sont des pannes GLOBALES. **Une
heure d'indisponibilité marquait la cohorte entière du jour comme traitée**, et ces gens
n'auraient plus jamais reçu le courrier. L'adresse malformée reste marquée ; le refus ne l'est
plus.

LE RISQUE ASSUMÉ EN ÉCHANGE : un destinataire que Resend refuse DURABLEMENT (liste de suppression
après rebond) sera retenté chaque jour. Il est alors visible deux fois — dans `refuses` et dans
Sentry — là où l'ancien comportement le perdait en silence. Un compteur de tentatives bornerait
proprement ce cas ; il n'existe pas encore.

#### Un déplacement à connaître

Dans `interetSignale`, la trace était écrite AVANT l'appel ; elle le suit désormais. Deux appels
simultanés sur la même annonce pourraient franchir la lecture de déduplication avant que l'un
n'écrive. Le geste humain qui y mène est déjà dédupliqué en amont, et un second courrier vaut
mieux qu'un verrou posé sur un silence.

L'écran gagne une raison distincte. `/api/missions/[id]/interet` répondait `trop_tot` pour tout ce
qui n'était pas `differe` — un refus aurait donc dit à la personne qu'elle venait de signaler son
intérêt et devait attendre, alors que rien n'était parti. La raison `acheminement` dit l'inverse :
*« L'envoi n'a pas abouti — rien n'a été transmis. Vous pouvez réessayer. »*

#### Vérifié à l'écran, banc jetable purgé

Serveur lancé avec une clé Resend invalide : l'API répond un vrai refus, aucun courrier ne part.

```
[email] refus Resend (validation_error): API key is invalid

A · cabinet joignable, Resend refuse   → trace INTERET_SIGNALE ABSENTE  ✓ signalable à nouveau
B · cabinet ayant coupé ses emails     → trace INTERET_SIGNALE ÉCRITE   ✓ geste bien consommé
```

Les deux branches du tri-état sont donc couvertes, sans qu'aucun email ne parte vers une adresse
réelle. Banc de trois comptes sur un domaine `.invalid`, purgé : contrôle à 0.

#### Corrigé au passage

`leonie04.cappelaere@gmail.coml` → `leonie04.cappelaere@gmail.com`. Un `l` de trop rendait le
compte injoignable depuis son inscription du 17/09 — et c'est l'adresse de connexion. Aucune
collision : l'adresse corrigée était libre. Plus aucun domaine proche d'un domaine connu ne
subsiste dans la base.

---

### SECTION 290 — UN COURRIER POUR CEUX QUE LA FEUILLE N'ATTEINDRA JAMAIS (08/10)

**ENVOYÉ le 08/10 à 11 h 10 UTC, aux sept destinataires validés.** Préparé puis soumis au compte
avant déclenchement ; l'envoi n'est parti qu'après accord explicite sur le nombre.

#### Pourquoi la section 288 ne suffit pas

Sa feuille de saisie n'atteint que ceux qui REVIENNENT sur le fil. Huit personnes ont un
« Intéressé » posé sur une annonce encore ouverte sans avoir jamais rien publié ; leur dernière
activité remonte de onze à trente-trois jours, et la plus ancienne attend depuis le 23 août.
Six semaines de silence établissent qu'elles ne reviendront pas d'elles-mêmes.

#### Deux défauts trouvés AVANT d'écrire le courrier, et corrigés

**1. Le rattrapage n'appliquait aucune des exclusions qu'il annonce** (section 289, `7d0da31`).
`rattraperInteretsDifferes` ne filtrait que sur `isActive`. Sur la population visée, 27 annonces
auraient été notifiées à la première publication, dont **14 sur lesquelles personne ne peut plus
rien** : postes pourvus, périodes closes depuis août et septembre, annonces déjà engagées avec
quelqu'un d'autre. Le nombre annoncé dans le courrier et le nombre d'emails réellement partis
auraient divergé. `offreOuverteLe()` nomme les trois conditions en un seul objet, partagé par le
compteur du fil et par le rattrapage.

**2. Le lien du courrier n'atteignait pas sa destination.** Vérifié à l'écran : `(app)/layout.tsx`
redirige vers `/login` NU. Le formulaire sait pourtant revenir quelque part — il lit
`?return_to=` — mais seule la page publique d'une annonce le posait. Un clic depuis l'email
donnait donc : `307 → /login`, connexion, puis `/disponibilites` par défaut. La feuille, qui ne
vit que sur le fil, n'était jamais atteinte.

Ça ne concernait pas que l'email : **toute arrivée profonde** depuis un signet, une notification
ou un lien partagé perdait sa destination dès que la session avait expiré.

Un layout de serveur ne connaît pas l'URL demandée — limite de l'App Router, pas un oubli. D'où
le premier middleware du dépôt, qui **ne décide rien** : pas de session, pas de redirection, pas
d'appel à la base. Il recopie le chemin dans un en-tête de requête et laisse passer ; le contrôle
d'accès reste entier dans le layout. Le `matcher` est nominatif, limité aux segments servis par
`(app)/layout.tsx`.

#### Ce que le courrier dit, et ce qu'il se garde de dire

Il serait FAUX d'écrire « ces cabinets ont été prévenus » : `lib/interetSignale` diffère le signal
tant que rien n'est publié, donc personne n'a rien reçu. Le courrier dit l'état exact — le geste
est enregistré, il n'est pas arrivé, et la publication le fait partir le jour même.

Les deux formes sont écrites en entier, phrase par phrase. Le premier rendu disait « un cabinet
[…] il n'y a aucune fiche à **leur** montrer » : un accord posé au mot près finit toujours par en
oublier un.

#### Garde d'envoi

Trois verrous sur `POST /api/admin/interet-en-souffrance` : session ADMIN, `?envoyer=1` explicite
(simulation par défaut), et **`VERCEL_ENV === "production"`**. Ce dernier est la garde demandée et
il est vérifiable : la variable est posée par la plateforme, jamais par le dépôt. Sur un poste de
développement elle est absente, l'envoi est refusé AVANT toute écriture, et **aucun marqueur ne
peut être posé depuis un local**. Sans elle, un `npm run dev` pointé sur la base de production
aurait suffi à consommer la campagne pour de vrai — le marqueur interdisant ensuite de la rejouer.

Le marqueur `INTERET_SOUFFRANCE_RAPPEL` est écrit une fois par destinataire, après l'envoi. La
fenêtre de silence de sept jours regarde AUSSI `RELANCE_PUBLICATION` (section 229) : elle protège
la personne, pas la campagne.

#### Le compte d'essai de l'exploitant est écarté par une règle, pas par une adresse en dur

La première liste comptait huit destinataires, dont `jcdubien+test@gmail.com` — le compte d'essai
de l'exploitant, qui aurait reçu un vrai courrier de campagne dans sa propre boîte et gonflé d'une
unité le nombre soumis à validation.

Mettre l'adresse en dur l'aurait figée et n'aurait couvert que ce cas. La règle retenue décrit ce
qu'EST un compte d'essai : **une sous-adresse `+` dont l'adresse de base a déjà un compte**.
Vérifié sur toute la base le 08/10 — un seul compte y répond, et c'est bien celui-là. Une
sous-adresse dont la base n'a pas de compte reste un destinataire normal.

**Sept destinataires** : Simoni (3 cabinets), Iturralde Alzua (2), MILOVANOVIC Flora, Hippolyte
JUE, Frédérique Hallpike, Ferreira, Amarante Domarle (1 chacun).

#### L'envoi

```
POST /api/admin/interet-en-souffrance?envoyer=1   (production, session ADMIN)
  environnement = production · simulation = false
  examines 7 · envoyes 7 · echecs 0

marqueurs INTERET_SOUFFRANCE_RAPPEL posés : 7, un par destinataire
second appel : examines 0 — les sept sortent en « déjà destinataire de ce courrier »
journaux Vercel sur la fenêtre de l'envoi : Warning 0 · Error 0 · Fatal 0
```

UNE RÉSERVE DE LECTURE SUR CE COMPTEUR, LEVÉE DEPUIS (section 291). Au moment de cet envoi,
`envoyes` comptait les appels revenus sans exception, pas les acceptations de Resend : les
fonctions d'email ne remontaient pas le booléen de `sendEmail`. C'est pourquoi la preuve de
non-refus est ici la LECTURE DES JOURNAUX ci-dessus, et non le compteur. Les appelants lisent
désormais le résultat, et le marqueur ne se pose plus sur un envoi refusé.

UN DÉPLOIEMENT DE TROP A FAILLI PASSER. La première simulation en production a répondu
`examines = 8` : le correctif qui écarte le compte d'essai n'était pas encore servi, alors que le
middleware, lui, l'était déjà — vérifier « le middleware répond » ne prouvait donc pas « le bon
commit sert ». L'envoi a attendu que la simulation retourne 7 et les sept noms attendus. Pour une
action irréversible, la précondition à tester est celle qui PORTE le changement, pas une autre qui
se trouve dans le même déploiement.

#### Vérifié à l'écran, banc jetable purgé

```
lien du courrier → /annonces, SANS session
  307 → /login?return_to=%2Fannonces     ✓
  connexion → /annonces                   ✓
  feuille ouverte : « Un cabinet attend vos dates »  ✓
```

Un cas connu, laissé tel quel : « Plus tard » vit dans le `sessionStorage` de l'onglet. Qui a
écarté la feuille puis clique le courrier DANS LE MÊME ONGLET ne la reverra pas de la visite.
Marginal, et le bandeau ambre reste en place avec son bouton.

---

### SECTION 288 — L'INTÉRÊT SE POSE DANS LE FIL, LA DISPONIBILITÉ AUSSI (07/10)

Point de départ : un compte de test dit « Intéressé » sur une vraie annonce, et son auteur ne
retrouve l'intérêt nulle part. Le premier soupçon était la perte de swipe signalée en 287.

**Il était faux.** Le swipe est en base, horodaté, intact. Ce qui manquait, c'est tout le reste.

#### Ce que la mesure a trouvé

```
CANDIDATS « INTÉRESSÉ » SANS AVOIR JAMAIS PUBLIÉ : 11
  intérêts totalisés              : 30
  avec photo (publiables en l'état) : 11
  SANS photo (garde 422 bloquerait) :  0
  avec région au profil             : 11

  Simoni              ASSISTANT  10 intérêts · depuis le 11/09
  Hippolyte JUE       REMPLACANT  7 intérêts · depuis le 23/08
  Frédérique Hallpike             2 · Ferreira 2 · Amarante Domarle 2 · Iturralde Alzua 2
  MILOVANOVIC Flora 1 · Faustine Roussel 1 · Petillon 1 · Olivier Villard 1

TYPE D'ANNONCE RETENUE : REMPLACEMENT 15 · ASSISTANAT 15
```

Onze personnes réelles, trente gestes, zéro effet. Le produit se comportait exactement comme
prévu : `lib/interetSignale` diffère le signal tant que le candidat n'a rien publié (section 268),
et `/api/interets-recus` les COMPTE sans les servir, faute de fiche à ouvrir et de mission à
swiper en retour. Des deux côtés l'intérêt existe, et personne ne peut rien en faire.

#### Pourquoi l'avertissement ne suffisait pas

Le bandeau de la section 227 dit déjà la vérité — « Vous n'apparaissez dans aucun fil » — et il
est honnête. Mais son appel à l'action **sort du fil** : « Publier ma recherche → » menait au
formulaire complet, dans un autre écran, qui perd le contexte du geste qu'on venait de faire.
Les 30 intérêts dormants mesurent le coût de ce détour. Un avertissement juste qui demande de
partir ailleurs n'est pas un avertissement efficace.

Trois faits rendaient la correction facile, et c'est la mesure qui les a établis :

1. **Personne n'est bloqué par la garde photo** (11/11 en ont une, 11/11 ont une région).
2. **Le rattrapage existait déjà** : `POST /api/missions` appelle `rattraperInteretsDifferes`.
   Le jour où l'un d'eux publie, ses dix intérêts partent d'un coup. Rien à construire côté signal.
3. **Une disponibilité minimale, c'est deux champs** : `createMissionSchema` n'exige que `title`
   et `location`. Les deux seules gardes conditionnelles sont les dates pour un remplacement en
   recherche (section 165) et la durée minimale pour un poste (section 179).

#### Ce qui a été construit

`components/swipe/FeuilleDispoExpress.tsx` — la saisie se fait SUR PLACE, à l'instant où
l'intention vient d'être prouvée. Deux déclencheurs, une seule feuille :

- **après un « Intéressé »** quand le lecteur n'a rien publié — l'annonce retenue fournit le
  pré-remplissage : ses dates, et la zone de sa commune. C'est précisément ce à quoi la personne
  vient de dire oui ;
- **à l'arrivée sur le fil** quand des cabinets attendent déjà ses dates — le rattrapage des 11,
  **sans aucun envoi sortant**. Le nombre vient du serveur (`x-feed-cabinets-en-attente`), pas
  d'une supposition, et il compte des cabinets DISTINCTS : « 7 cabinets attendent vos dates » à
  quelqu'un qui a retenu trois annonces du même cabinet serait faux.

Le compteur ne se paie que par ceux qui en ont besoin : il est sauté dès que le lecteur a publié
quoi que ce soit, donc pour la quasi-totalité du trafic.

La feuille **ne réécrit aucune règle** : elle publie par `POST /api/missions`, exactement comme
le formulaire complet. Photo, dates, durée minimale, rattrapage des signaux — tout est appliqué
une seule fois, à un seul endroit. Une route « express » qui aurait recopié ces gardes aurait fini
par en diverger.

Ce qu'elle ne demande pas, et c'est délibéré :

- le **titre** est généré, pas saisi. On n'abandonne pas un formulaire sur un champ de trois
  secondes, mais on abandonne sur un champ dont on ne sait quoi écrire ;
- l'**accroche** est sautée. Une dispo sans accroche est plus faible dans le fil, mais
  faible-et-visible bat invisible ; elle se complète ensuite ;
- la **diffusion Facebook** reste à `false` et n'est pas même posée en question. La section 234
  en fait un choix explicite du candidat parce que sa disponibilité nomme une personne, ses dates
  et son secteur : l'embarquer dans une feuille de trois secondes produirait une publication
  publique qu'il n'a pas voulue.

Le bandeau de la 227 reste, avec sa phrase inchangée, mais son lien devient un bouton qui ouvre
la feuille au lieu de quitter le fil.

#### Trouvé pendant la vérification, et corrigé

Le premier passage du banc a produit ceci :

```
titre  : « Remplacement — Centre / Cap Excellence — 1 nov. au 23 nov. »
dates  : 2026-11-02 → 2026-11-24
```

Un jour d'écart aux deux bouts. `new Date("2026-11-02").toLocaleDateString("fr-FR", …)` lit la
chaîne comme minuit UTC puis l'affiche en heure locale : à l'ouest de Greenwich, c'est la veille
au soir. **La Guadeloupe est à UTC−4 — le décalage est systématique, pas occasionnel.** La
disponibilité aurait porté un titre faux, lu par des cabinets qui s'organisent sur ces dates.
`formatJour` découpe désormais le texte civil du champ, sans traverser aucun fuseau.

C'est la deuxième fois que ce produit paie une date construite par `new Date` sur une chaîne
courte. La règle à retenir : **une date déjà en `yyyy-mm-dd` se formate par découpage, jamais par
`Date`.**

#### Vérifié à l'écran, banc jetable purgé

Deux comptes sur un domaine `.invalid` (aucun envoi n'est techniquement possible), un cabinet,
une annonce, un candidat sans publication.

```
1. Après « Intéressé » sur l'annonce du banc, feuille ouverte avec
   « Un remplacement » présélectionné · dates 02/11 → 24/11 de l'annonce
   · zone « Centre / Cap Excellence » déduite des Abymes
2. Publication → disponibilité créée, titre et dates concordants
3. INTERET_SIGNALE écrit = 1  ✓ le signal différé est parti à la publication
4. « Vous attendent » côté cabinet : 1 intérêt, 1 AFFICHÉ (carte ouvrable), 0 compté muet
5. Branche poste : « Poste long terme — Sud Grande-Terre, Sud Basse-Terre — 6 mois minimum »
   ASSISTANAT · début 01/12 · AUCUNE date de fin ✓ (section 179) · minMonths 6
6. Rattrapage : candidat remis dans l'état des 11 → à l'arrivée sur le fil,
   « Un cabinet attend vos dates », rien de pré-rempli, bouton désactivé tant que
   dates et secteur manquent
```

Purge : traces 3 · swipes 1 · matchs 0 · notifications 3 · missions 2 · profils 2 · comptes 2.
Contrôle après purge : 0 · 0 · 0. **Les 85 profils existants n'ont pas été touchés, et aucun
email n'est parti vers une vraie adresse.**

#### Comment ça se mesurera

Sans nouvel instrument. Quand l'un des 11 publie, `rattraperInteretsDifferes` écrit N lignes
`INTERET_SIGNALE` d'un coup pour un profil qui n'en avait aucune. La trace existe depuis la
section 268 ; il suffit de la relire.

#### Ce que cette section NE corrige PAS

La perte de swipe signalée en 287 reste **ouverte et non confirmée**. Le geste manuel qui a
ouvert cette section a bien été enregistré : il ne reproduit pas le symptôme, il ne l'infirme pas
non plus. Les deux sujets sont distincts et le resteront jusqu'à une observation propre.

---

### SECTION 287 — LE PRODUIT DEMANDAIT UN NUMÉRO ET EN IMPRIMAIT UN AUTRE (07/10)

Trouvé en parcourant le produit **en infirmier**, pas en relisant du code.

#### Le défaut

L'écran qui bloque la génération d'un contrat réclamait un « **N° d'inscription à l'Ordre** ».
Le PDF, lui, imprime ce même champ via `libelleNumeroOrdre` — qui rend « **N° ordinal** » pour un
infirmier, vocabulaire relevé sur les modèles du CNOI.

Même donnée, deux noms : le produit demandait une chose et en imprimait une autre. Invisible tant
que tout le monde était kiné, où les deux formulations se confondent.

C'est exactement la famille que la section 240 a fermée — un texte d'écran resté kiné pendant que
les gabarits PDF, eux, étaient corrects. **Ce morceau-là y avait survécu.**

#### La cause racine n'était pas le libellé

`CONTRACT_IDENTITY_SELECT` — la liste de champs partagée par tous les gardes d'identité — **ne
chargeait pas `profession`**. La fonction qui nomme les champs ne *pouvait donc pas* connaître le
métier ; coder une formule générique en dur était la seule issue. Le libellé était le symptôme,
la colonne absente était la cause.

#### Ce qui change

| | avant | après |
|---|---|---|
| libellé réclamé, infirmier | « N° d'inscription à l'Ordre » | « **N° ordinal** » |
| libellé réclamé, kiné | « N° d'inscription à l'Ordre » | « **N° Ordre** » |
| libellé imprimé au PDF | « N° ordinal » / « N° Ordre » | inchangé — **et désormais le même** |

`contractFieldLabel(champ, identité)` résout le libellé pour une identité donnée, et emprunte
`libelleNumeroOrdre` : l'écran et le PDF lisent la MÊME déclaration, celle de `lib/professions`.

**Une fonction, pas une seconde table.** Un seul champ varie selon la profession ; dupliquer les
cinq libellés par métier aurait fait diverger les quatre qui ne bougent pas.

**Repli explicite.** Sans profession connue, on garde la formule générique plutôt que le repli de
`libelleNumeroOrdre` (« N° Ordre »), qui est le vocabulaire du CNOMK et parlerait kiné à quelqu'un
dont on ignore le métier.

#### Deux recopies retirées au passage

- `contrat-info/route.ts` listait `profession: true` à la main **en plus** du select partagé : le
  doublon se faisait écraser par le spread. Retirée — c'est le motif même de cette constante.
- `CompteForm` construit son identité à la main sur l'état du formulaire. Elle transmet désormais
  la profession **courante** et non la valeur enregistrée : quelqu'un qui change de métier dans
  ce formulaire voit le libellé suivre, comme c'est déjà le cas des autres champs.

#### Vérifié à l'écran, deux professions côte à côte

```
API contrat-info, libellés réclamés
  INFIRMIER          Adresse professionnelle · N° RPPS · « N° ordinal »
  KINESITHERAPEUTE   Adresse professionnelle · N° RPPS · « N° Ordre »
```

Et sur l'écran lui-même, pour l'infirmier : « N° ordinal » dans la liste de ses champs manquants
**et** dans la phrase qui nomme ceux de l'autre partie.

Banc de quatre comptes jetables (deux infirmiers, deux kinés) et deux mises en relation, démonté :
85 comptes, 79 missions, 20 matchs, 61 vignettes — l'état d'avant.

#### Trouvé pendant le même parcours, NON corrigé

Un clic « Intéressé » qui **anime la carte sans envoyer de requête** : vu trois fois, par deux
entrées différentes (bouton du carrousel, puis bouton de la fiche détaillée en modale stabilisée).
La carte s'envole avec le tampon « OUI ! », quitte la pile, et le journal du serveur ne compte
aucun `POST /api/swipe` — la base garde l'état d'avant. Le même geste via l'API répond 200 et crée
la mise en relation normalement.

Je ne peux pas exclure que l'automatisation produise une séquence d'événements de pointeur
différente d'une main réelle : c'est signalé **à confirmer**, pas établi. Si c'est réel, c'est
grave — l'utilisateur croit avoir dit « intéressé » et rien n'est enregistré.

### SECTION 286 — MA PRÉVISION ÉTAIT FAUSSE, ET LA MESURE DIT POURQUOI (07/10)

La section 285 se terminait sur une prévision : « les invocations devraient tomber de ~246 à
quelques unités ». **Remesuré après déploiement : elles ont doublé.**

#### Le chiffre

| fenêtre | invocations | CPU |
|---|---|---|
| 12 h avant bascule | 246 | 6 min |
| **6 h après bascule** | **187** | **6 min** |

En six heures, la route consommait ce qu'elle consommait en douze.

La bascule fonctionnait pourtant : vérifié sur la production, `og:image` **et** `twitter:image`
pointent vers le stockage, et le HTML ne référence la route **nulle part**.

#### La cause, lue dans les journaux Vercel

```
User Agent     facebookexternalhit/1.1
Path           /annonce/<id>/opengraph-image
Search Params  f867dce05889de97        ← l'ANCIEN hachage d'URL
```

Facebook **ne scrape pas la page** : il revalide les URL d'images qu'il garde en cache,
publication par publication. Ces URL ne figurent plus nulle part dans le HTML, mais elles vivent
dans ses propres enregistrements — et le produit totalise 6 349 clics venus de ses groupes.

**L'erreur de raisonnement est nommable** : j'ai supposé que les appels venaient de scrapes de
PAGES, alors qu'ils viennent de revalidations d'IMAGES. La 285 avait pourtant identifié le bon
mécanisme — garder la route vivante « parce que les aperçus déjà scrapés pointent sur son URL ».
Elle n'en a pas tiré la conséquence : si ces URL sont encore demandées, elles le resteront.

#### Ce que la route n'a plus de raison de faire

Recalculer. La vignette existe déjà : elle est relayée.

| | avant | après |
|---|---|---|
| coût par appel | ~1,47 s (Satori + sharp) | une lecture base + un transfert |
| 187 appels / 6 h | **6 min** | **~10 s** |

#### Relayer plutôt que rediriger — et pourquoi j'ai changé d'avis

La proposition initiale était une redirection 308 vers le fichier stocké : plus économe encore,
puisque les octets ne transiteraient plus par Vercel. **Écartée.** Elle suppose que chaque robot
suive une redirection sur une image, et je ne peux pas le vérifier sans forcer un re-scrape
depuis un vrai compte Facebook.

C'est exactement le type de supposition qui a rendu la prévision précédente fausse. Le relais ne
suppose rien : la réponse reste une image, octet pour octet celle d'avant. Et la bande passante
ne change pas — ces octets transitent déjà par Vercel aujourd'hui, c'est le CPU qu'on visait.

**Repli silencieux** : si le stockage ne répond pas en 3 s, on rend. Mieux vaut payer le rendu
que servir une image cassée sur la page la plus partagée du produit.

#### Vérifié

```
fichier stocké   46 ko · sha 3c0c15241fe74381
route (relais)   46 ko · sha 3c0c15241fe74381 · 751 ms · image/jpeg   → IDENTIQUE
repli (annonce sans vignette)   HTTP 200 · 1200×630 · 32 ko · 2 549 ms
```

Le repli a demandé une annonce jetable créée **directement en base** — toutes les annonces
réelles ayant désormais leur vignette, il n'était plus exerçable autrement. Banc démonté :
85 comptes, 79 missions, 61 fichiers, 61 datations.

#### Ce qui reste à mesurer, et que je ne prédis pas cette fois

L'effet attendu est une chute du CPU de la route d'un facteur ~30 **à nombre d'invocations
constant** — les invocations, elles, ne baisseront que lorsque Facebook renouvellera ses URL en
cache, à un rythme qu'il décide seul. La prochaine mesure dira si le facteur est au rendez-vous.
Elle se fait sur `Active CPU` de `/annonce/[id]/opengraph-image`, pas sur le compte d'appels.

### SECTION 285 — LA VIGNETTE DE PARTAGE SE CALCULE UNE FOIS, PAS À CHAQUE SCRAPE (07/10)

Le compte Vercel affichait **« Exceeded free resources — Fluid Active CPU : 8 h 52 / 4 h »**,
222 % du quota gratuit. Sur un plan Hobby, c'est ce dépassement — et non un build en échec — qui
finit par suspendre un projet.

#### La mesure, et sa concentration

Observabilité Vercel, production, 12 heures :

```
/annonce/[id]/opengraph-image   246 invocations    6 min      ← ~80 % du total
/api/notifications              787                41 s
/                               778                23 s
/api/matches/[id]/messages      383                15 s
/annonce/[id]                    30               2,9 s
tout le reste (40 routes)                       < 1 s chacune
```

**1,47 s de CPU par vignette**, et le reste du produit ne pèse rien à côté.

#### Ce qui n'était PAS la cause

Trois pistes mesurées puis écartées, dont deux que j'ai d'abord crues bonnes.

**L'en-tête de cache n'est pas cassé.** Deux appels successifs donnent `MISS` puis `HIT` : il
fonctionne. L'en-tête SERVI est `public, max-age=3600` — j'ai failli y voir la preuve d'un cache
court, à tort : Vercel **consomme** `s-maxage` et ne le réémet pas. Cet en-tête ne dit donc rien
du TTL réel.

**Le coût unitaire n'est pas le levier.** Chronométré en local sur une image 1200×630 :

| | temps | poids |
|---|---|---|
| JPEG q82 + `mozjpeg` (en place) | **54 ms** | 93 ko |
| JPEG q82 sans `mozjpeg` | 7 ms | 125 ko |

`mozjpeg` coûte 8× le temps d'encodage — mais 54 ms sur 1 470, soit 4 %. Le retirer aurait
alourdi l'aperçu WhatsApp pour un gain négligeable. **Non fait.**

**La vraie cause est la FRÉQUENCE** : **251 requêtes CDN pour 246 invocations**. Le cache ne sert
quasiment jamais, parce que les robots de Facebook et WhatsApp scrapent depuis des points de
présence distincts, chacun avec son propre cache. Allonger l'en-tête n'y change rien : le travail
est refait à chaque PoP. (Le détail par robot est réservé au plan Pro — cette explication reste
donc la plus probable, pas une certitude.)

#### Le raisonnement

Une vignette ne dépend QUE de l'annonce : même titre, mêmes dates, même photo donnent exactement
la même image. La régénérer à chaque scrape, c'est refaire un calcul dont le résultat était déjà
connu. Elle se calcule donc **à la publication**, une fois, et se stocke.

Mesuré avant de construire — c'est le rapport qui décide :

```
régime actuel     ~15 000 générations / mois     ≈ 6 h 10 de CPU
régime livré            55 générations / mois     ≈ 81 s
                  (créations + modifications réelles d'annonces sur 30 jours)
rattrapage              61 vignettes, une fois    ≈ 92 s
```

#### Ce qui rend la bascule sûre

**Vérifié à l'écran avant d'en dépendre, et j'avais tort** : je croyais que le fichier
`opengraph-image.tsx` écrasait `openGraph.images` (règle « le fichier l'emporte sur la
configuration »). Sonde posée sur la vraie page : **`openGraph.images` gagne**. La conséquence
est heureuse — en OMETTANT le champ, on laisse Next servir la route dynamique, c'est-à-dire
exactement le comportement d'avant.

La route dynamique est donc **conservée**, et ce n'est pas une précaution de style :

1. les aperçus **déjà scrapés** par Facebook pointent sur son URL ; la supprimer casserait ce qui
   circule déjà, sur la page la plus partagée du produit ;
2. une annonce dont la génération échoue garde `vignetteAt` à `null`, la métadonnée ne bascule
   pas, et le repli sert l'image comme avant.

La bascule est donc **annonce par annonce, sans date de coupure**, et un échec ne dégrade rien.

#### Les pièces

| | |
|---|---|
| `lib/vignetteAnnonce.tsx` | le rendu, extrait de la route pour être appelable hors HTTP |
| `lib/vignetteStockage.ts` | génération + téléversement + datation ; **ne lève jamais** |
| `Mission.vignetteAt` | `null` = repli. Une DATE et non un booléen : elle sert aussi de version |
| bucket `vignettes` | public, JPEG, 2 Mo max — séparé d'`avatars` : un dérivé calculé, purgeable en entier |
| `api/admin/vignette` | régénère UNE annonce ; clé d'infrastructure ou session admin |
| `scripts/rattrapage-vignettes.mjs` | à blanc par défaut, `--ecrire` pour agir ; reprenable |

**La date est posée EN DERNIER**, après le téléversement : un envoi à moitié fait ne peut pas
produire un `og:image` qui pointe vers un fichier absent.

**L'URL est versionnée** (`?v=<horodatage>`). Les caches sociaux retiennent trop longtemps pour
qu'on s'en remette à une expiration : une annonce modifiée obtient une URL neuve, et l'ancienne
devient inatteignable plutôt que périmée. C'est ce qui autorise un `cacheControl` d'un an sur
l'objet.

**`await`, pas fire-and-forget.** Sur une plateforme serverless, une promesse non attendue est
tuée quand la réponse part : un `void` aurait produit une génération qui n'aboutit qu'une fois
sur deux, et un défaut intermittent se diagnostique dix fois plus mal qu'une seconde d'attente.

#### Une limite mesurée, écrite plutôt que tue

`effacerVignette` supprime bien l'objet du bucket — mais **le CDN de Supabase continue de servir
sa copie** jusqu'à expiration (un an). Vérifié : après suppression de l'annonce, l'URL répond
encore 200.

Conservé ainsi, et c'est un arbitrage : l'URL étant versionnée, son contenu est immuable, et un an
est la durée juste ; la raccourcir ferait payer à toutes les annonces vivantes le cas rare de la
suppression. L'impact réel est faible — `/annonce/[id]` renvoie 404, donc aucun aperçu NEUF ne
peut être construit. Mon premier commentaire promettait davantage ; il a été corrigé pour dire ce
qui est vrai.

#### Vérifié de bout en bout, sur les deux chemins

Bancs jetables, par les vraies routes authentifiées :

| | création (`POST /api/missions`) | modification (`PATCH`) | suppression (`DELETE`) |
|---|---|---|---|
| `vignetteAt` | posé ✅ | posé ✅ | remis à `null` ✅ |
| fichier stocké | 31 ko ✅ | 33 ko ✅ | retiré du bucket ✅ |
| `og:image` | URL de stockage + `?v=` ✅ | idem ✅ | — |

Image téléchargée et relue : **1200×630 JPEG**, titre, dates, lieu et badge d'intention corrects —
identique à ce que produisait la route. Avant génération, `og:image` pointe bien vers la route
dynamique ; après, vers le stockage. URL publique : `HTTP 200`, `cache-control: max-age=31536000`.

Bancs démontés : 85 comptes, 79 missions, 0 fichier dans le bucket, 0 `vignetteAt` posé — l'état
d'avant.

#### Appliqué en production, et ce qui reste à faire

- **Migration jouée** (`ALTER TABLE "Mission" ADD COLUMN IF NOT EXISTS "vignetteAt"`), colonne
  vérifiée en base : nullable, aucune annonce affectée.
- **Bucket `vignettes` créé** (public, JPEG, 2 Mo).
- **Rattrapage lancé le 07/10 sur accord de Jean-Charles** : **61 générées, 0 sans objet,
  0 échec**, en 278 s (développement, plus lent que la production).

```
base     61 missions datées · 61 proposables · 0 sans vignette
bucket   61 fichiers · 3,7 Mo · 62 ko en moyenne
         0 fichier orphelin · 0 datation sans fichier  → concordance stricte
URLs     5/5 répondent 200 image/jpeg
```

  Contrôle visuel sur une vignette réelle (cabinet de Pointe-Noire, photo en fond) : 1200×630,
  voile sombre, titre sur deux lignes, dates et lieu lisibles — identique à ce que produisait la
  route.

  **L'effet n'apparaîtra qu'au déploiement** : la production sert encore un code qui ignore
  `vignetteAt`, donc toutes les annonces restent momentanément sur le repli dynamique. La bascule
  sera immédiate et complète dès la mise en ligne, les 61 vignettes étant déjà en place.

### SECTION 284 — LE FIL NE PROMET PLUS CE QU'IL NE PEUT PAS TENIR, ET L'OUVERTURE SE MESURE (07/10)

Les deux propositions de la 283, approuvées par Jean-Charles.

#### Le message qui mentait

L'état vide du fil disait à **tout** candidat : « Plus d'annonces pour le moment — Revenez plus
tard, ou publiez vos disponibilités pour être visible des cabinets. »

Pour un chirurgien-dentiste, les deux moitiés sont fausses : il n'y aura pas d'annonces à son
prochain passage — aucun cabinet de sa profession ne peut publier, faute de modèle de contrat —
et publier ne le rend visible d'aucun cabinet. Un message rassurant qui ment est pire qu'un écran
vide, et c'est l'écran où un inscrit passe son temps.

Le prédicat est **le même** que celui de l'écran de publication (section 278) : deux définitions
de « profession sans gabarit » finiraient par diverger, et les deux écrans doivent dire la même
chose.

**Côté titulaire, on se tait** : il ne peut même pas publier, l'écran de publication le lui a déjà
dit, et lui annoncer qu'aucun cabinet de sa profession n'existe n'aurait aucun sens — c'est lui,
le cabinet.

#### La phrase, et ce qu'elle a coûté à écrire

> 🚧 **Aucun cabinet de votre profession n'est encore sur Soignect**
> Les modèles de contrat ne sont pas encore intégrés — sans eux, un cabinet ne peut pas publier
> d'annonce pour des chirurgiens-dentistes. Votre recherche reste visible et vous serez prévenu
> dès qu'ils arriveront : vous n'aurez rien à republier.

Elle dit la **cause**, ne promet **pas** de retour prochain, et conserve la seule chose vraie — la
publication est gardée.

**Première version rejetée après l'avoir lue.** Elle nommait l'Ordre (« les modèles de contrat de
l'Ordre des chirurgiens-dentistes »), ce qui imposait une branche pour les professions qui n'en
ont pas — orthoptiste, orthophoniste. Cette branche produisait : « Les modèles de contrat **de
votre profession** ne sont pas encore intégrés : les cabinets **de votre profession** ne peuvent
donc pas publier. » La redite dans une seule phrase. Nommer la profession **une fois**, par son
pluriel, dit la même chose sans cas particulier — et l'en-tête n'a plus qu'un champ au lieu de
deux.

L'icône passe de 🌊 (« revenez plus tard ») à 🚧. Une vague qui invite à patienter serait un
contresens sur un marché qui n'existe pas encore.

#### Le comptage par profession

Rien ne le mesurait. `/admin/profiles` **chargeait** la colonne et la déclarait dans son type sans
jamais l'afficher ; `/admin/stats` n'agrégeait que par `type`. Impossible, donc, de répondre à
« l'ouverture produit-elle des inscriptions ? » — la seule question qui compte une fois la porte
ouverte, et elle se pose depuis le 05/10.

- `/admin/stats` : bloc « Profils par profession », trié par **effectif décroissant** (l'ordre de
  l'enum ne répond pas à « qui s'inscrit ? »), avec le compte des professions représentées **sur
  16** — qui permet de voir d'un coup d'œil ce qui manque sans afficher quinze lignes à zéro.
- `/admin/profiles` : la colonne existante est affichée. Les `colSpan` des lignes dépliées et de
  l'état vide ont suivi, sinon le tableau se décale d'une case.

#### Vérifié — et pourquoi pas au navigateur cette fois

**L'extension Chrome s'est déconnectée en cours de session.** Le rendu a donc été lu autrement :
session authentifiée réelle par `curl` (jeton CSRF + `callback/credentials`), puis lecture du HTML
rendu par le serveur. C'est moins qu'une capture, et c'est dit plutôt que tu.

```
en-tête x-feed-marche-ferme
  dentiste (sans gabarit)       → « chirurgiens-dentistes »   ✅
  orthoptiste (sans gabarit)    → « orthoptistes »            ✅
  témoin kiné (gabarits)        → VIDE, marché ouvert         ✅
```

```
/admin/stats    Profils par profession (3 professions représentées sur 16)
                Kinésithérapeute — 86 · Chirurgien-dentiste — 1 · Orthoptiste — 1   ✅
/admin/profiles colonnes : Email/Nom | Type | PROFESSION | Plan | Désir. | Annonces | Flags | Action
                ligne : Banc284 orthoptiste · Remplaçant · Orthoptiste · FREE        ✅
```

La phrase elle-même a été **imprimée pour les seize professions** et relue, pas seulement typée.

Trois comptes jetables (`@example.com`, RFC 2606, non délivrable), dont un passé `ADMIN` le temps
de lire les écrans d'administration, tous supprimés : 85 comptes, 85 profils, tous
`KINESITHERAPEUTE`, un seul compte `ADMIN` — l'état d'avant.

#### ⚠️ Rien de tout ceci n'est en production

Cette section rejoint une file de **sept commits poussés et non déployés** depuis `642abb3`
(05/10, 22:34 UTC). Voir le constat en tête de la section 283 : le chunk de `500ae18` renvoie 404
sur soignect.fr tandis qu'un chunk de `642abb3` renvoie 200, et le passage de cron du 06/10 à
09:30 n'a produit aucun préavis alors que trois étaient dus. Tant que le déploiement n'est pas
rétabli, tout ce qui a été écrit depuis hier soir est inerte.

### SECTION 283 — LA PROFESSION NE TOMBE PLUS PAR DÉFAUT (07/10)

#### Le défaut que la 278 avait laissé derrière elle

Le champ existait, mais **présélectionné sur « Kinésithérapeute »**. Avec une valeur déjà choisie,
`required` ne force rien : un infirmier qui ne touche pas à la liste devenait kiné **en silence**,
et le cloisonnement ne lui montrait ensuite que des annonces de kinés, sans qu'aucun écran ne lui
dise pourquoi.

C'est exactement le défaut que la 278 corrigeait — une valeur qui tombe au lieu d'être déclarée —
survivant en plus petit, un étage plus bas. Il était sans conséquence tant que 100 % des inscrits
étaient kinés ; il devenait un piège au premier inscrit d'une autre profession.

#### Ce qui change

| | avant | après |
|---|---|---|
| valeur initiale du select | `KINESITHERAPEUTE` | **vide** — « Choisissez votre profession… » |
| `required` | inopérant | effectif |
| bouton « Continuer » | actif sans choix | **grisé** tant que rien n'est choisi |
| `POST /api/profiles` | `profession` optionnelle, repli sur le défaut de colonne | **obligatoire**, `400` si absente ou inconnue |

Le bouton grisé n'est pas une ceinture redondante : `required` ne parle qu'**après** le clic, là
où le bouton dit avant qu'il manque quelque chose. Les autres champs obligatoires de cet écran
sont traités ainsi ; la profession ne devait pas faire exception.

**Les 85 profils existants ne sont pas touchés** : la contrainte porte sur la création, pas sur
la colonne. Leur `KINESITHERAPEUTE` reste, et il est vrai.

#### Une seule présélection : celle que le visiteur a déjà faite

Les pages de diffusion sont propres à une profession (`PagePorte` reçoit son vocabulaire). Qui
arrive par « remplacement kiné Guadeloupe » a déjà dit ce qu'il exerce en cliquant ; le lui
redemander serait une friction gratuite. Les deux liens vers l'inscription portent donc
`?profession=<enumBase>`.

**Le paramètre est validé contre l'enum avant d'être retenu.** Une URL documente une provenance,
elle n'autorise rien : `?profession=VETERINAIRE` retombe sur le champ vide, vérifié à l'écran.

#### `POST /api/profiles` est le seul chemin de création

Vérifié plutôt que supposé : un balayage du dépôt ne trouve **aucune autre** création de
`Profile` — ni `prisma.profile.create`, ni `upsert`, ni second `profile: { create }`. La garde
posée là couvre donc tout le produit.

#### Vérifié à l'écran, compte jetable supprimé

Adresse en `@example.com` (RFC 2606, non délivrable) : aucun courrier ne pouvait partir vers une
vraie adresse.

| | |
|---|---|
| select par défaut | « Choisissez votre profession… », « Continuer » grisé ✅ |
| `?profession=KINESITHERAPEUTE` | présélectionné ✅ |
| `?profession=VETERINAIRE` | **ignoré**, champ vide ✅ |
| API sans `profession` | `400 · {"profession":["Required"]}` ✅ |
| API avec `VETERINAIRE` | `400 · Invalid enum value` ✅ |
| inscription complète en DENTISTE | `profession: DENTISTE` en base ✅ |

Base restaurée : 85 profils, tous `KINESITHERAPEUTE`, zéro résidu, photo du bucket supprimée.

#### CE QUE VOIT UNE PROFESSION SANS GABARIT, ET LE SEUL ÉNONCÉ QUI RESTE FAUX

Parcouru avec le compte dentiste jetable :

1. **Pendant l'inscription — rien.** Aucun écran n'indique que le marché n'est pas ouvert pour sa
   profession. Le texte d'aide dit « chaque profession a son propre fil », ce qui est vrai mais
   ne dit pas que le sien est vide.
2. **Juste après — l'atterrissage prévient.** Un compte neuf arrive sur `/disponibilites/create`
   (section 225) et le bandeau ambre s'y affiche **immédiatement** : « Chirurgien-dentiste : les
   modèles de contrat ne sont pas encore intégrés […] une mise en relation n'est donc pas
   possible aujourd'hui. » Il l'apprend donc au premier écran, avant d'avoir rempli quoi que ce
   soit.
3. **Mais le fil le contredit.** Sur `/annonces`, l'état vide affiche : « Plus d'annonces pour le
   moment — Revenez plus tard, ou publiez vos disponibilités pour être visible des cabinets. »
   Les deux moitiés sont fausses pour lui : il n'y aura pas d'annonces à son prochain passage
   (aucun cabinet de sa profession ne peut publier), et publier ne le rendra visible d'aucun
   cabinet. C'est un message rassurant, et il ment.

**Message proposé, non codé** (attend l'accord de Jean-Charles) — pour un lecteur dont la
profession n'a aucun gabarit, en remplacement de l'état vide générique :

> **Aucun cabinet de votre profession n'est encore sur Soignect.**
> Les modèles de contrat des chirurgiens-dentistes ne sont pas encore intégrés : les cabinets de
> votre profession ne peuvent donc pas publier d'annonce. Votre recherche reste visible et vous
> serez prévenu dès qu'ils arriveront — vous n'aurez rien à republier.

Il dit la cause, ne promet pas de retour prochain, et conserve la seule chose vraie : la
publication reste utile parce qu'elle est conservée.

#### Comptage par profession en admin : il n'existe pas

Vérifié : `/admin/profiles` **charge** `profession` et la déclare dans son type, mais ne
l'affiche nulle part ; `/admin/stats` agrège par `type` (`groupBy(["type"])`), jamais par
profession. Rien ne permet donc de mesurer l'ouverture qu'on vient de livrer.

**Proposé, non codé** : ajouter `prisma.profile.groupBy({ by: ["profession"] })` au tableau de
`/admin/stats`, à côté du comptage par type, et afficher la colonne déjà chargée dans
`/admin/profiles`. Deux lignes et une colonne — mais c'est le seul moyen de répondre à
« l'ouverture produit-elle des inscriptions ? », qui est la question du moment.

### SECTION 282 — PRÉSÉLECTION CÔTÉ ASSISTANT, ÉTIQUETAGE CÔTÉ REMPLAÇANT (06/10)

Deux des quatre options proposées après la mesure des paires convergentes : A1 (présélection) et
R1 (étiquetage). Les deux autres — remontée dans l'ordre et champ « j'accepte aussi un poste » —
ne sont pas faites.

#### A1 — ce que mesure le choix

```
profils ASSISTANT                8
swipes émis                     61
  sur des offres REMPLACEMENT   28  (46 %)
  taux de « oui » global        21 %
  taux de « oui » sur REMPLACEMENT   1/28  (4 %)
```

Un assistant consacre près de la moitié de ses décisions à ce qu'il refuse à 96 %. Le 1/24 relevé
le 29/09 est confirmé avec quatre observations de plus : **1/28**.

Le symétrique ne justifie rien de tel : un remplaçant consacre aussi 46 % de ses swipes au long
terme, mais y dit « oui » à **12 %** contre 13 % sur les remplacements. Il les traite pareil.
L'asymétrie ne va que dans un sens, et la présélection non plus.

#### A1 — et le défaut que la mesure a forcé à corriger

Mesuré **avant** de livrer : retirer les remplacements fait passer un assistant de 15 cartes à 7.
Mais sur les huit, **deux tombent à 1 et à 0**. Un filtre par défaut qui vide un fil est pire que
le défaut qu'il corrige.

En cherchant la sortie de secours, un défaut plus profond est apparu : **la barre de pastilles
filtrait côté CLIENT**, sur la page déjà chargée, pendant que le préchargement se déclenche sur la
liste BRUTE (`missions.length < 4`). Un lecteur qui restreignait ses types épuisait ses cartes
visibles sans jamais redemander la suite : écran vide, et de l'offre réelle à l'autre bout de la
requête. Le défaut existait déjà pour les pastilles `ASSISTANAT` et `COLLABORATION` — il devenait
le chemin **par défaut** de tout assistant.

Le filtre est donc porté **côté serveur** (`/api/feed?types=…`), pour tous les boutons et non
pour le seul nouveau : deux mécanismes pour une même barre auraient divergé.

`POSTES` n'est pas une valeur de `MissionType` : c'est l'union de ce qui engage dans la durée,
salariat compris. Le salariat n'ayant pas de valeur d'enum propre (section 262 — un CDI est stocké
`COLLABORATION`, un CDD `REMPLACEMENT`), un CDD salarié est rattrapé par `estSalariat`, faute de
quoi il tomberait du mauvais côté de la ligne.

**Présélection, pas verrou.** La pastille « Tout » est à un clic, et quand le filtre ne laisse
rien, l'écran **nomme ce qu'il masque** : « 6 annonces de remplacement sont masquées par ce
filtre » + un bouton « Voir aussi les 6 remplacements ». Règle de l'état vide filtré (section 7),
qui vaut d'autant plus ici que le masquage n'a pas été demandé.

#### R1 — une étiquette, et pourquoi surtout pas un classement

Sur une carte de poste longue durée présentée à un remplaçant dont une disponibilité dépasse
30 jours, et dont le début tombe à moins de 30 jours du sien :

> 🎯 Poste longue durée · démarre à 28 jours de votre disponibilité

**Elle ne touche pas à l'ordre, et c'est délibéré.** Le tri du fil est une somme de points où vit
le levier territorial — le seul adossé à une relation client payante. Y ajouter la convergence de
dates reviendrait à distribuer gratuitement ce que le produit vend, ce que la doctrine interdit
(« jamais une option ambiante »).

**Et rien ne dit encore qu'elle convertit.** Sur les 31 paires convergentes réellement vues à ce
jour, le taux de « oui » est de **13 %** — exactement le taux de base. 31 observations ne peuvent
ni montrer ni exclure un gain modeste. L'étiquette est donc posée D'ABORD comme instrument : le
champ `convergenceJours` est **absent** plutôt que `null` quand il n'y a rien à dire, si bien
qu'une carte non étiquetée ne porte aucune trace du mécanisme et que la comparaison étiquetées /
non étiquetées reste possible. Si l'écart apparaît, la remontée se discutera avec un chiffre.

La phrase dit un **fait vérifiable**, jamais une recommandation : « ça pourrait vous intéresser »
serait une affirmation que rien ne soutient.

#### Ce que la mesure a aussi montré, et qui n'est pas traité ici

- **31 des 50 paires « jamais vues » portent sur une offre déjà engagée** dans une relation
  active, donc invisible pour tous. Aucune règle de classement ne les atteint — c'est l'expiration
  des dormantes (sections 279-281) qui en libérera une partie.
- **8 disponibilités sur 29 (28 %) déclarent une double intention en texte libre** (« Recherche
  remplacement ou CDD », « remplaçant/assistant »), faute de champ pour la dire.
- **La bannière des sections 271-272**, qui invite à publier une seconde annonce, totalise
  **5 affichages, 0 clic, 0 écartement** — et le chemin qu'elle propose est emprunté par **1
  candidat sur 30**. Demander une seconde publication ne fonctionne pas.
- **Aucun CDD salarié n'existe en base** : la branche `estSalariat` du filtre est écrite pour un
  type que personne ne publie encore.
- **« Jamais swipée » n'est pas « jamais affichée »** : le produit trace `SWIPE_RIGHT` et
  `CARD_CONSULTED`, pas les impressions du carrousel. L'imputation au classement reste donc une
  hypothèse, pas un fait.

#### Vérifié à l'écran, banc jetable à deux profils

| | |
|---|---|
| remplaçant, pastille par défaut | « Tout » ✅ |
| remplaçant, pastille « Postes longue durée » | rechargement serveur, postes seuls ✅ |
| étiquette de convergence | « démarre à **28 jours** de votre disponibilité » sur un poste au 30 nov pour une dispo au 2 nov ✅ |
| assistant, pastille par défaut | **« Postes longue durée »** ✅ |
| assistant, carte servie | assistanat, **sans** étiquette (réservée au remplaçant) ✅ |
| assistant, postes épuisés | « Aucun poste longue durée… 6 annonces de remplacement sont masquées » + bouton ✅ |
| clic sur le bouton de secours | les remplacements réapparaissent ✅ |

État restauré : 85 comptes, 79 missions, 9 847 traces avant comme après, zéro résidu.

### SECTION 281 — LE CRITÈRE N'EST PLUS « A PARLÉ », C'EST « EST SILENCIEUSE » (06/10)

Dernier arbitrage ouvert de la 279, tranché par Jean-Charles : les relations qui ont échangé puis
se sont tues expirent elles aussi, à 15 jours de silence, et l'annonce repart au fil si rien
d'autre ne la retient.

#### Ce que la mesure a dit, et qui renverse mon propre argument

La 279 excluait délibérément ces relations, et argumentait longuement qu'une conversation réelle
ne devait pas être close par un automate. **La base dit autre chose.** La seule relation que
l'ancien périmètre épargnait portait 6 messages — tous échangés dans ses deux premiers jours — et
était **silencieuse depuis 40 jours** :

```
EN_ATTENTE          âge    messages   silence
                     50 j     0        50 j
                     50 j     0        50 j
                     42 j     6        40 j   ← « épargnée » par l'ancien critère
                     11 j     1        11 j
```

« A parlé » ne veut pas dire « est vivante ». Ce que l'ancien critère protégeait, ce n'était pas
une discussion en cours, c'était son souvenir.

#### Le critère

La **dernière activité**, pas le nombre de messages. Sans message, on compte depuis la création du
match ; avec messages, depuis le plus récent. Les deux tiennent dans un seul prédicat —
`messages: { none: { createdAt: { gt: seuil } } }` conjugué à `createdAt <= seuil` : sans message
la clause est vraie par vacuité et c'est la création qui décide. Un seul filtre, donc aucun risque
que les deux cas divergent avec le temps.

Seuils inchangés : préavis à 12 jours de silence, expiration à 15.

**Ce qui reste hors de portée, et qui compte** : seules les relations `EN_ATTENTE` sont examinées.
Une relation `CONFIRME` est un accord, et le silence ne défait pas un accord — c'est le cas de
**15 des 20** relations en base.

#### Deux énoncés que l'élargissement rendait faux

**1. Le courrier.** Le préavis disait « mais la conversation n'a jamais commencé ». Adressé à
quelqu'un qui a échangé six messages, c'est un énoncé faux — dans un courrier qui demande
précisément qu'on lui fasse confiance. Il branche désormais sur la dernière activité : « Votre
conversation avec X s'est arrêtée il y a N jours. »

**2. L'invariant des deux crons.** La 279 écrivait : « le rappel s'adresse aux conversations qui
ont au moins un message ; l'expiration ne regarde que celles qui n'en ont aucun — aucune relation
ne peut donc relever des deux ». **Cet invariant meurt avec l'élargissement** : une conversation
ancienne a des messages (le rappel la voit) et son dernier message est vieux (l'expiration aussi).
Sans garde, la même personne recevrait dans la même minute « quelqu'un attend votre réponse » et
« cette relation prend fin dans 3 jours ». Le rappel cède donc la main au-delà du seuil de
dormance — passé ce point, la relation n'appartient plus au registre de la conversation à
poursuivre. Sur la base actuelle le cas ne se présentait pas (les deux conversations concernées
avaient déjà leur `reminderSentAt`), mais il devient atteignable dès qu'un passage de cron est
manqué entre le 1ᵉʳ et le 12ᵉ jour.

#### « Si non pourvu ailleurs » — rien à construire

Le retour au fil n'est pas une action : c'est **l'absence d'une exclusion**. `feedFilters` écarte
`EXPIRE` de `ACTIVE_MATCH_STATUSES`, et toutes les autres raisons de masquer une annonce
continuent de s'appliquer indépendamment :

| ce qui retient encore l'annonce | mécanisme |
|---|---|
| pourvue par une **autre** relation vivante | `NO_ACTIVE_MATCH_FILTER` voit l'autre match |
| poste fermé depuis le Planning | `briqueStatus ≠ RECHERCHE` |
| annonce désactivée ou supprimée | `isActive: false` |
| période d'absence, pas une offre | `isSelfPresence: true` |

Vérifié sur les quatre annonces concernées : aucune n'est retenue par l'un de ces motifs, elles
reviendraient donc toutes au fil — ce qui est le résultat voulu.

**Limite connue, hors périmètre** : `/api/feed` n'exclut pas globalement les annonces dont la
période est écoulée (son filtre de dates ne joue que lorsqu'un cabinet a sélectionné une puce).
`interets-recus` le fait, lui. Une annonce rendue au fil alors que ses dates sont passées
resterait donc visible — défaut **préexistant**, pas introduit ici, et qui mérite sa propre
décision.

#### Vérifié sur la base réelle, et sur un banc à deux cas

Périmètre mesuré à la main, puis confronté à la route : **3 examinées, 3 préavis** — les deux
muettes de 50 jours et la conversation silencieuse depuis 40. La relation de 11 jours reste
dehors.

Banc jetable portant les deux formes, chemin complet par la vraie route :

| | muette (50 j, 0 message) | bavarde (42 j, 2 messages, silence 40 j) |
|---|---|---|
| préavis | ✅ « la conversation n'a jamais commencé » | ✅ « s'est arrêtée il y a 40 jours » |
| expiration (préavis antidaté) | `EXPIRE` ✅ | `EXPIRE` ✅ |
| trace | `origine: EXPIRATION`, `initiateur: SYSTEME` ✅ | idem ✅ |
| annonces rendues au fil | 2/2 ✅ | 2/2 ✅ |

Le courrier a été **lu**, pas supposé : une sonde temporaire dans `sendEmail` a journalisé le HTML
réellement produit (aucune clé Resend en local, donc rien n'est parti), les deux formulations ont
été vérifiées, puis la sonde a été retirée.

État restauré au bit près : **20 relations, 9 801 traces, 453 notifications** avant comme après,
mêmes statuts, zéro résidu. Les préavis posés sur les 3 relations réelles pendant l'essai ont été
défaits — aucun email ne pouvait partir en local, et un préavis tracé sans avertissement reçu
produirait exactement l'expiration silencieuse que ce mécanisme existe pour empêcher.

#### Conséquence à connaître avant le prochain passage

La relation **Sylviane JEAN-CHARLES ↔ Gaelle ferbal** (1 message, silence 11 jours) entrera dans
le périmètre **dans un jour**. C'est la plus fraîche du tableau, et son unique message est resté
sans réponse. Le préavis ne la détruit pas — un seul message la maintient — mais elle n'était pas
concernée hier et le sera demain.

### SECTION 280 — `EXPIRE` DEVIENT LE DOMAINE RÉSERVÉ DE L'AUTOMATE (06/10)

Suite directe de la 279, et fermeture de l'arbitrage qu'elle laissait ouvert : fallait-il un
bouton « expirer à la main » ? Non — et la bonne réponse n'était pas d'en ajouter un, mais de
fermer la porte qui existait déjà sans que personne la surveille.

#### Ce qui était ouvert

`PATCH /api/matches/[id]` acceptait **toute** valeur de `MatchStatus`, `EXPIRE` comprise, de la
part de l'une ou l'autre partie du match. Aucun écran n'y menait — `MatchStatusActions` n'envoie
que `CONFIRME` ou `DECLINE`, et les deux autres appelants de cette route passent `targetMissionId`
ou `rescore`, jamais de statut. La capacité existait donc en pur excédent.

#### Ce qu'un bouton aurait rendu faux

L'initiateur se déduisait du **statut**, pas de qui agit :

```ts
initiateur: status === MatchStatus.EXPIRE ? "SYSTEME" : (CABINET | CANDIDAT)
```

Vrai tant que l'automate de dormance est le seul chemin vers cette valeur ; **faux à la seconde où
un humain la poste**. Un abandon humain se serait compté comme une péremption système — l'inverse
exact de ce que la trace sert à mesurer, et la même famille de contradiction que la 279 venait de
fermer deux lignes plus haut (une origine `DECLINE` posée pour un `EXPIRE`).

#### Pourquoi le bouton n'avait pas lieu d'être

`EXPIRE` est le **constat que personne n'a agi**. L'intéressé ne peut pas le poser sur lui-même
sans se contredire : s'il agit, c'est qu'il n'y a pas eu inaction. Le geste humain d'abandon
existe déjà et s'appelle `DECLINE`. Ajouter « expirer » à côté de « décliner » aurait été inventer
un troisième geste que personne n'a demandé, sur un produit qui compte vingt relations.

#### Ce qui est accepté désormais

Deux valeurs, et deux seulement : `CONFIRME` et `DECLINE`. Toute autre reçoit un **400** nommant
la raison. `EN_ATTENTE` et `DISCUSSION` sortent au passage — le premier est l'état initial, le
second n'est posé par **aucun code du dépôt** (vérifié). Les accepter laissait écrire des états
que le produit ne produit pas.

`EXPIRE` appartient maintenant à `lib/matchsDormants` seul, qui écrit en base directement. La
déduction de l'initiateur n'a plus de branche `EXPIRE` à tenir : la contradiction ne peut plus
naître, elle n'est pas seulement corrigée.

#### Vérifié à l'écran, sur un banc jetable

Compte et relation créés pour le test, par la vraie route, puis supprimés.

| requête | résultat |
|---|---|
| `status: "EXPIRE"` | **400** — « seuls "confirmer" et "décliner" sont des gestes humains » ✅ |
| `status: "DISCUSSION"` | **400** ✅ |
| `status: "EN_ATTENTE"` | **400** ✅ |
| `status: "N_IMPORTE_QUOI"` | **400** ✅ |
| clic « Décliner » | **DECLINE**, trace `origine: DECLINE`, `initiateur: CABINET` ✅ |
| `status: "CONFIRME"` | **200**, carte passée dans « Confirmées » ✅ |

La régression qui comptait — les deux gestes légitimes — est donc couverte dans les deux sens.
État restauré au bit près : 20 relations, mêmes statuts, 9 801 traces avant comme après, zéro
résidu. Une trace `PLANNING_ACTIVE` orpheline, laissée par la navigation du compte de test, a été
trouvée et retirée : mon premier filtre de nettoyage ne portait que sur `matchId`.

#### Ce qui reste ouvert

- **Les relations qui ont parlé puis se sont tues** ne sont toujours pas expirées (section 279).
  C'est l'arbitrage restant, et il demande une décision produit.
- **Un levier d'administration** (`initiateur: "ADMIN"` existe déjà dans `OrigineAnnulation`)
  n'est pas construit : il n'ouvrirait aucun bouton aux utilisateurs, mais personne ne l'a
  demandé.

### SECTION 279 — UNE MISE EN RELATION PEUT ENFIN PRENDRE FIN (06/10)

Question du 05/10 : « est-ce que les matchs restent indéfiniment, même sans nouvelles depuis
plusieurs semaines ? » Oui. Et ce n'était pas qu'un encombrement de liste.

#### Ce que la dormance coûtait réellement

`MatchStatus.EXPIRE` existait depuis l'origine, et **rien ne le posait jamais** : aucun automate,
et aucun écran — `MatchStatusActions` n'offre que « Confirmer » et « Décliner ». La valeur n'était
atteignable que par un PATCH direct, dont le code de traçage `initiateur: "SYSTEME"` attendait un
appelant qui n'a jamais existé.

Or `ACTIVE_MATCH_STATUSES` compte `EN_ATTENTE` comme vivant, et `NO_ACTIVE_MATCH_FILTER` retire
du fil de **tous** les autres utilisateurs toute annonce engagée dans une telle relation. Une
réciprocité obtenue puis jamais suivie d'un mot gelait donc les deux annonces **indéfiniment** :
le poste sortait du marché sans que personne ne l'occupe. Mesuré avant d'écrire : **3 annonces
gelées** par 2 relations de 50 jours, sur un marché dont la section 268 a montré qu'il manque
d'offre visible.

#### Le périmètre, et ce qu'il épargne exprès

On n'expire QUE les relations **sans un seul message**. La mesure du 21/09 est explicite : les 4
mises en relation confirmées se sont toutes formées en **moins de 24 h**, et celles qui ont traîné
— de 1,9 à 14,9 jours — sont restées en attente ou ont été déclinées. **Rien n'a jamais abouti
après un long délai.**

Une relation où les deux parties ont échangé puis se sont tues est un cas **différent**, et il
n'est pas traité : décider qu'un automate peut clore une conversation réelle est un arbitrage
produit, pas un correctif. Le périmètre épargne donc, sur la base réelle, **1 relation de 42 jours
portant 6 messages** — exactement la ligne que le filtre existe pour ne pas franchir.

`DISCUSSION` n'y est pas non plus, pour une raison plus simple : vérifié, **aucun code du dépôt ne
pose jamais ce statut**. Toute relation vivante est `EN_ATTENTE`.

#### Le préavis n'est pas une politesse, c'est la clé d'entrée

On n'expire que ce qui a reçu un préavis il y a au moins 3 jours. Pas d'expiration possible sans
avertissement émis — la condition est structurelle, pas une étape qu'un chemin pourrait sauter.

Cette forme règle aussi, **sans cas particulier**, le premier passage sur l'existant : un arriéré
de relations dormantes depuis des mois ne part pas en masse le jour de la mise en ligne. Il reçoit
son préavis, et expire trois jours plus tard, comme toutes les suivantes.

Préavis à **12 jours**, donc expiration effective à **15** — arbitrage de Jean-Charles du 06/10,
resserré depuis les 18/21 de la première écriture.

**Ce que ce resserrage assume, et qu'il faut dire.** La mesure du 21/09 donne une fourchette de
1,9 à 14,9 jours pour les relations qui ont fini par bouger — aucune n'a abouti, mais elles ont
bougé. À 18 jours, le préavis tombait au-delà de tout ce que la base avait vu vivre ; à 12, il
tombe dedans. Ce n'est pas un oubli : le préavis ne détruit rien, il annonce une échéance et offre
de la lever d'un seul message — le geste qui manquait précisément à cette relation. L'expiration,
elle, reste au-delà du plus long délai observé (15 > 14,9).

**Mesuré avant d'appliquer** : sur la base du 06/10, 18 et 12 désignent **exactement les mêmes
deux relations** (50 jours chacune). La seule relation plus jeune (11 jours) porte déjà un message
et sort du périmètre par ce critère, pas par l'âge. Le resserrage ne reclasse donc rien de
l'existant — il rend l'annonce au fil six jours plus tôt, pour les suivantes.

Les deux parties sont prévenues : elles ont dit oui toutes les deux, aucune n'a écrit, et n'en
avertir qu'une désignerait un coupable que les données ne nomment pas.

Vocabulaire : le courrier ne « relance » pas — mot proscrit, registre du recouvrement. Il annonce
une échéance et offre de la lever d'un geste.

#### Pourquoi c'est greffé dans un cron existant

Le plan Vercel Hobby n'autorise que **deux** entrées dans `vercel.json`, et les deux sont prises
(`message-reminders` 9h00, `publication-reminders` 9h15). Une troisième ne se déploierait pas —
pire, le dépôt a déjà payé l'apprentissage qu'une entrée de cron invalide **bloque silencieusement
tous les builds**.

La greffe est de surcroît le bon endroit : les deux traitements partent du même objet et se
répondent exactement. Le rappel s'adresse aux conversations qui ont **au moins** un message ;
l'expiration ne regarde que celles qui n'en ont **aucun**. Aucune relation ne relève des deux,
aucune ne tombe entre les deux. Les deux blocs sont indépendants à l'échec.

#### Ce qui n'est pas détruit

`EXPIRE` ne supprime rien : la ligne reste, lisible dans « Déclinées / Expirées ». Même parti pris
que l'invitation qui reste `PENDING` plutôt que de disparaître. Et l'annonce se libère **seule** —
`feedFilters` exclut `EXPIRE`, la mission n'a jamais quitté `RECHERCHE`. Aucune écriture
supplémentaire, donc aucune à oublier.

#### Un champ qui se contredisait lui-même

`api/matches/[id]` posait `origine: "DECLINE"` pour un `EXPIRE`, tout en écrivant
`initiateur: "SYSTEME"` sur la même ligne — un refus attribué à personne. Les confondre faisait
compter comme refusées des relations que **personne n'a refusées**, alors que la fiabilité du
marché se mesure précisément sur cet écart. `OrigineAnnulation` gagne `EXPIRATION`.

#### Vérifié sur la base réelle

Périmètre mesuré en lecture seule, puis confronté à la route : **mêmes chiffres**.

```
20 mises en relation · 4 EN_ATTENTE · 15 CONFIRME · 1 DECLINE
périmètre (EN_ATTENTE, 0 message, ≥ 12 j)   2   (deux annonces du même couple, 50 j)
épargnées (ont échangé)                     2   (42 j / 6 messages · 11 j / 1 message)
simulation de la route                      examinees 2 · preavis 2 · expirees 0
```

Chemin complet exercé sur un **couple jetable** (match de 50 jours, 0 message, préavis antidaté de
5 jours), par la vraie route — exercé aux seuils 18/21, inchangé par le resserrage puisque les
deux bornes se comparent de la même façon :

| | |
|---|---|
| statut après balayage | `EXPIRE` ✅ |
| annonce avant / après | gelée → **proposable** ✅ |
| trace | `MATCH_CANCELLED`, `origine: EXPIRATION`, `initiateur: SYSTEME`, `stade: EN_ATTENTE`, `joursDepuisMatch: 50` ✅ |
| notifications | 2 (expiration seule — le préavis avait déjà été consommé) ✅ |

Le balayage réel a aussi posé un préavis sur les **2 relations réelles**, ce qui était attendu :
**supprimé immédiatement**, car aucun email n'est parti (pas de clé Resend en local) et un préavis
tracé sans avertissement reçu aurait produit exactement l'expiration silencieuse que cette section
existe pour empêcher. État restauré au bit près — 453 notifications avant comme après, 20 relations,
mêmes statuts, 0 trace de préavis, 0 résidu du banc.

#### Points d'exploitation

- `?simulation=1` compte ce qui serait fait **sans rien écrire ni envoyer**, les deux traitements
  compris. C'est par là qu'on vérifie un périmètre avant de laisser l'automate agir.
- La route reste protégée par `CRON_SECRET`, configuré en production.
- Les seuils sont deux constantes exportées (`SEUIL_DORMANCE_JOURS`, `DELAI_PREAVIS_JOURS`) : les
  changer ne demande pas de relire la logique.

#### Ce qui n'est PAS fait

- **Les relations qui ont parlé puis se sont tues** ne sont pas touchées. C'est l'arbitrage laissé
  ouvert, et il demande une décision, pas du code.
- **Aucun écran ne permet encore d'expirer à la main** : `MatchStatusActions` n'offre toujours que
  Confirmer / Décliner. L'automate est le seul chemin vers `EXPIRE`.

### SECTION 278 — L'INSCRIPTION DEMANDE ENFIN LA PROFESSION (05/10)

Le blocage dur du 30/09, levé. `Profile.profession` existait depuis le 17/08, le feed s'en
servait pour cloisonner, les gabarits infirmiers étaient écrits — et **aucun écran ne posait la
question**. Les 85 profils en base sont donc tous `KINESITHERAPEUTE`, non parce qu'ils le sont
tous, mais parce que la colonne tombait sur son défaut.

#### L'enum, et ce qui s'en dérive

`DENTISTE` et `ORTHOPTISTE` entrent dans `Profession`, qui compte désormais **seize** valeurs.
Migration manuelle appliquée (`prisma/migration-278-dentiste-orthoptiste.sql`, `ADD VALUE IF NOT
EXISTS` — rejouable), vérifiée en base.

Même discipline que la 277 : ce qui leur est propre s'écrit, ce qui leur est commun se dérive.
Deux faits méritaient d'être écrits plutôt que supposés — **les orthoptistes n'ont pas d'ordre
professionnel** (c'est ADELI qui les enregistre, d'où `N° ADELI` et une formule neutre pour
l'autorité), et aucun gabarit n'étant transcrit pour ces deux professions,
`ARTICLE_NON_INSTALLATION` y vaut `null` plutôt qu'un numéro d'article inventé.

#### La liste déroulante, et la garde qui la protège

Groupée en trois familles (`GROUPES_PROFESSION`) — seize entrées à plat se lisent mal, et le
groupe dit ce que l'enum ne peut pas dire : les dix marchés médicaux relèvent du même ordre.

**Une garde d'exhaustivité à la compilation** a été ajoutée, et elle n'est pas décorative. Tout
le reste de `lib/professions.ts` est protégé par `Record<Profession, …>` : ajouter une valeur
casse la compilation tant que son libellé manque. La liste de groupes, elle, n'était qu'un
tableau — une profession absente de tout groupe serait restée **invisible dans l'inscription**,
sans que rien le signale. C'est le défaut même qu'on vient de corriger à l'échelle du produit ;
le laisser revenir dans le code qui le corrige aurait été le reproduire un étage plus bas.

#### Les huit phrases kiné, dont la plus coûteuse

`lib/exemplesPublication.ts` : la structure est commune (deux contextes × trois champs), le
contenu est écrit pour kiné et infirmier, et retombe sur une forme neutre construite depuis le
libellé pour les quatorze autres. Pas de gabarit à trous — il aurait aplati la seule chose qui
rend un exemple utile, nommer un geste du métier.

Sept phrases vivaient dans les deux formulaires de publication. **La huitième a été trouvée en
parcourant l'inscription à l'écran**, et c'est la pire : à l'étape 2, juste après avoir choisi
« Infirmier·ère », le champ d'accroche proposait *« Kiné passionné de sport »*. Une lecture du
code ne l'aurait pas donnée — elle vit dans `register/page.tsx`, pas dans les formulaires de
publication que la factorisation visait.

#### Le cloisonnement, sur les surfaces qui ne l'avaient pas

Le feed borne le fil à la profession du lecteur depuis le 17/08 : un swipe inter-profession ne
peut plus **naître**. Mais il peut **survivre** — `/compte` laisse changer de profession, et les
gestes passés restent en base. C'est mot pour mot l'invariant de la section 226 sur le camp, et
le filtre est donc à la LECTURE, pour la même raison : purger à l'écriture ne réparerait que les
bascules futures.

| Surface | Camp | Profession |
|---|---|---|
| `api/feed` | ✅ (déjà) | ✅ (déjà, 17/08) |
| `api/tray` — « Vos choix » | ✅ (déjà, 226) | ✅ **ajouté** |
| `api/missions/[id]/interesses` | ✅ (déjà, 226) | ✅ **ajouté** |
| `api/interets-recus` — « Vous attendent » | ❌ **ajouté** | ✅ **ajouté** |
| Territoire (`annoncesTerritoire`) | ✅ (déjà) | ✅ (déjà) |
| Recommandations | n/a — bornées par le match | n/a |

`api/interets-recus` est né **après** la section 226 et ne l'avait jamais appliquée : une
personne inscrite d'abord comme candidate puis devenue titulaire y figurait parmi celles qui
attendent une réponse, avec un bouton « Mettre en relation » en face.

#### Ce que voyait une profession sans modèle de contrat, et ce qu'elle voit maintenant

L'écran cabinet annonçait déjà « la publication est donc suspendue ». **L'énoncé était faux.**
Le formulaire filtrait ses trois types libéraux sur les gabarits mais laissait passer le salariat
sans condition — délibérément, ses modèles vivant dans un registre séparé. Tant que seuls des
kinés et des infirmiers existaient, « pas de gabarit libéral » et « pas de gabarit du tout »
coïncidaient. Un cabinet dentaire lisait donc la suspension **et gardait une tuile « Salariat »
cliquable**. Le salariat se filtre désormais sur son propre registre (`aDesGabaritsSalarie`).

Deuxième porte au même garde : `?needType=` préréglait un type sans vérifier qu'un gabarit
existe, contournant l'écran entier. Fermée.

**Côté candidat il n'y avait aucun garde — ni blocage, ni énoncé.** Il reste **sans blocage**, et
c'est un choix : une recherche publiée n'est pas un contrat, et interdire le seul geste qu'une
profession nouvelle peut faire le jour de son ouverture reviendrait à ouvrir l'inscription pour
rien. Le silence, lui, n'était pas tenable — un bandeau dit que les modèles ne sont pas intégrés,
que les cabinets de cette profession ne peuvent pas encore publier, et qu'aucune republication ne
sera nécessaire le jour venu.

#### Une phrase fausse dans le premier message reçu

`cibleVisibilitePour` écrivait « kinésithérapeutes en recherche de poste » **en dur**. Elle part
dans l'email de bienvenue et dans le courrier aux inscrits sans publication. À l'ouverture, elle
aurait annoncé à un chirurgien-dentiste qu'il serait vu par des kinésithérapeutes — faux, et faux
sur le point précis qui décide s'il publie. Elle prend maintenant la profession en paramètre.

#### Vérifié à l'écran, sur la route réelle

Deux comptes jetables créés par le formulaire d'inscription, puis supprimés — base et bucket
vérifiés à zéro, 85 profils avant comme après.

| | infirmier | chirurgien-dentiste |
|---|---|---|
| inscription | ✅ 16 professions groupées, valeur enregistrée | ✅ |
| accroche à l'inscription | ✅ exemple infirmier | ✅ « Chirurgien-dentiste, expérience 5 ans… » |
| publication candidat | ✅ aucun bandeau, exemples infirmiers (« tournées à domicile, pansements complexes ») | ✅ bandeau ambre nommant l'Ordre des chirurgiens-dentistes, exemple neutre |
| publication cabinet | n/a | ✅ **aucune tuile**, salariat compris ; « il reste à renseigner : le type de poste » |

#### Ce qui n'est PAS fait

- **`VOCABULAIRE_PROFESSION` reste partiel** (kiné seul) : les écrans admin affichent donc
  `DENTISTE`, `MEDECIN_ORL` en brut. C'est la décision du 14/08 — « ce qui n'a pas été décidé
  doit se voir » — et elle est conservée, mais elle devient visible sur quinze valeurs au lieu de
  quatre.
- **Aucun gabarit de contrat** pour dentiste, orthoptiste et les dix marchés médicaux. L'ouverture
  rend l'inscription possible, pas la contractualisation.
- **Les 85 profils existants ne sont pas touchés**, conformément à la décision du 30/09. Ils
  restent `KINESITHERAPEUTE`, ce qui est leur valeur réelle.

### SECTION 276 — METTRE FIN À UNE OCCUPATION SANS SUPPRIMER LE POSTE (01/10)

Signalé le 30/09 sur le poste JP, tenu par Camille du 19/10/26 au 18/04/27 : aucune action ne
permettait de dire « cette personne n'occupe plus ce poste » en gardant le poste ouvert.

#### L'impasse, chiffrée

```
occupations sur un poste                                    11
   sans aucun match                                         10   ← DELETE les refuse
   bornées (date de fin) → préavis NON proposé               8
```

`DELETE /api/missions/[id]` refusait toute brique `CONFIRME` en renvoyant vers « Annuler la mise
en relation ». Or une occupation déclarée via « Occupation externe (hors Soignect) » **n'a aucun
match** : le produit renvoyait **10 occupations sur 11** vers une action qui, pour elles, n'existe
nulle part. Il ne restait qu'à raccourcir les dates en silence, ou supprimer la ligne entière.

#### Le mécanisme existait, pas la porte

`departureDate` — « date de départ prévue » — est **déjà** la fin effective partout : la brique
(`departureDate ?? endDate ?? RANGE_END`), le calcul des trous, les sous-lignes. Seul le bouton
manquait : « Indiquer une date de départ » n'apparaissait que sur une occupation **sans** date de
fin.

**Un seul geste, pas deux.** Un départ est une date ; le préavis n'est que la même chose annoncée
à l'avance — une date future laisse la couverture courir jusque-là, aujourd'hui y met fin tout de
suite. Deux boutons écrivant la même colonne auraient fini par diverger. Le bouton est donc
**remplacé**, pas doublé, et ouvert à toute occupation.

#### La contrainte qui commande tout

`briqueStatus` reste **intact**. « Le contrat est-il signé ? » n'a pas de colonne : il se dérive de
`briqueStatus === CONFIRME` (`lib/matchEtat`). Toucher au statut pour dire « elle est partie »
ferait mentir le contrat.

Et la période libérée ne demande rien : un trou n'est aucun objet en base, c'est un intervalle
calculé entre deux briques. Poser la date suffit — la zone « non couvert » et son alerte
reviennent seules.

#### La bifurcation

| l'occupation porte… | ce que fait le produit |
|---|---|
| **aucun match** | met fin ici — rien à annuler, personne à prévenir |
| **un match vivant** | refuse, et nomme « Annuler la mise en relation » |

#### Deux bogues corrigés dans la même foulée

**1. Le refus de `DELETE` ne désignait pas le bon chemin.** Il reste — supprimer effacerait qui a
tenu le poste — mais distingue désormais les deux cas et nomme l'action qui existe vraiment.

**2. « Fermer temporairement » cassait le contrat signé dérivé.** Il posait `briqueStatus = FERME`,
« Rouvrir » réécrivait `CONFIRME`. Sur une occupation **appariée**, fermer faisait donc basculer le
contrat signé à **faux**, puis à vrai au retour — sur un document opposable. Le serveur refuse
maintenant tout changement de statut ou de date de départ sur une période engagée ; l'écran ne
propose plus ces gestes.

La liste des statuts de match vivants est **exportée** depuis `feedFilters` plutôt que réécrite :
« cette mission est-elle engagée ? » se pose désormais à deux endroits.

#### Vérifié à l'écran

Couple de test jetable reproduisant exactement le cas JP/Camille — occupation bornée, `CONFIRME`,
sans match.

```
bouton présent là où rien n'existait            ✓
date du jour par défaut                         2026-10-01
confirmation nommant le départ et le poste      « …ne tiendra plus ce poste à partir du 1 oct. 26 »
                                                « Le poste, lui, reste ouvert. »
après confirmation : departureDate              2026-10-01
                     briqueStatus               CONFIRME — intact
                     poste                      vivant
                     alerte                     « non couvert dès aujourd'hui »
```

Puis la même occupation **engagée** dans un match : bouton remplacé par la mention, « Fermer
temporairement » retiré, et les trois routes refusant en 409 avec le bon message. Enfin, le
message de suppression sur une occupation sans match : *« Utilisez Mettre fin à cette occupation
— le poste reste ouvert. »*

Données de test supprimées ; **l'occupation réelle de Camille vérifiée inchangée** (19/10/26 →
18/04/27, aucune date de départ, `CONFIRME`).

### SECTION 275 — UNE ANNULATION N'EST PAS UNE PANNE, ET UNE CORRECTION DE MON PROPRE RAPPORT (01/10)

#### D'abord, ce que la section 274 affirmait à tort

Elle disait que « Impossible de charger les annonces », vu cinq fois, était un **faux** message
causé par une annulation prise pour une panne. **C'était une déduction, pas une observation** : le
message de console correspondant n'a jamais été lu.

La preuve pointe ailleurs. Le journal de développement montre `○ Compiling /api/feed ...` **avant**
la requête, et le « 200 in Xms » ne compte **que l'exécution du gestionnaire**, pas la compilation
à la demande :

```
○ Compiling /api/feed ...
GET /api/feed?limit=20 200 in 6802ms
```

Compilation **plus** traitement peuvent donc réellement dépasser les 12 s du client. Les erreurs
observées étaient très probablement de **vrais délais dépassés**, en développement.

#### Le défaut réel, lui, existe bien

`catch` posait `setFeedError(true)` pour **toute** erreur, `AbortError` compris. Mais — vérifié —
le seul `controller.abort()` du fichier était celui du minuteur, et **aucun effet ne nettoyait la
requête en vol**. Distinguer l'annulation du délai aurait donc été du code mort.

**On annule donc aussi**, et c'était le vrai manque. Six appelants relancent `fetchFeed` — montage,
changement d'annonce active, rechargement parent, réassort sous 4 cartes, bouton Réessayer — sans
que rien n'arrête la précédente. Deux réponses se disputaient `missions`, `loading` et `feedError`,
la plus lente écrasant la plus récente.

| origine de l'abandon | `parDelai` | écran |
|---|---|---|
| minuteur de 12 s | **vrai** | erreur affichée |
| requête remplacée | faux | silence, `loading` laissé à la suivante |
| démontage | faux | silence |

`parDelai` n'est posé **que** dans le callback du minuteur : un délai réellement dépassé continue
donc d'afficher l'erreur. Un abandon sans ce drapeau vient forcément du produit lui-même —
accuser le réseau d'un geste qu'on a soi-même déclenché serait un mensonge.

Le silence s'étend à `loading`, laissé à la requête qui prend la suite : sans cela l'écran
clignoterait sur un état vide entre les deux.

#### Ce qui n'a pas pu être vérifié

Les deux branches d'abandon n'ont **pas** été exercées à l'écran. Le carrousel ne répond qu'à de
vrais gestes de pointeur — les clics synthétiques ne déclenchent ni swipe ni réassort — et les
autres déclencheurs de rechargement sont trop étroits pour être pilotés depuis le harnais.

Vérifié en revanche : l'écran **charge normalement** après le changement, aucune régression sur le
chemin nominal. Et le discriminant est lisible statiquement — une seule affectation, dans le seul
callback du minuteur.

### SECTION 274 — LES DEUX DERNIERS CŒURS, ET UN FAUX MESSAGE D'ERREUR TROUVÉ EN CHEMIN (30/09)

La section 273 avait traité le motif « cœur entre deux photos » et laissé deux occurrences hors de
ce motif. Elles partent aussi.

#### Le glyphe était contraint, pas choisi

`⇄` dit ce que le produit nomme — **deux parties reliées, dans les deux sens** — et il est **libre
de tout autre usage** dans l'interface. Ce n'était le cas d'aucun autre candidat plausible :

| glyphe | déjà employé pour |
|---|---|
| 🤝 | « Collaboration » — 9 occurrences (tuiles de publication, Planning) |
| 🔗 | « Copier le lien » |
| 💬 ✍️ 👀 🙋 | les autres types de notification |

Réutiliser l'un d'eux aurait échangé une fausse piste contre une autre. `⇄` prolonge par ailleurs
le trait posé en 273 entre les deux portraits : même famille — un **connecteur typographique**
plutôt qu'un sentiment.

#### Un glyphe n'est pas un emoji

Deux ajustements de rendu, mesurés à l'écran :

- **Liste de notifications** — les emojis portent leur propre graisse et leur propre couleur ; un
  glyphe non. Il reçoit donc le gras et le bleu de la marque. Vérifié : 16 px, graisse 700,
  `rgb(40, 71, 119)`, **même boîte de 16 px** que 💬 et 🙋 à côté.
- **État vide de `/matches`** — gris clair et `aria-hidden` : c'est une décoration, le texte dit
  déjà tout.

**Plus aucun 💚 nulle part dans `src/`.**

#### Ce qui n'a toujours pas pu être vu

Le bandeau de célébration. Deuxième tentative, échouée pour une autre raison : le clic a atterri
sur une autre carte de la pile, et aucune mise en relation n'a été créée. La confirmation se fera
**au prochain match réel** — c'est ce qui a été convenu.

#### CE QUE LA TENTATIVE A RÉVÉLÉ : « Impossible de charger les annonces » est un faux

Ce message est apparu cinq fois au cours des dernières sessions, chaque fois écarté comme une
lenteur de développement. Il ne l'est pas.

```
GET /api/feed  200 in 6331ms
GET /api/feed  200 in 4711ms
GET /api/feed  200 in 1635ms
```

**Toutes les requêtes servies répondent 200.** Les échecs affichés correspondent donc à des
requêtes qui n'atteignent jamais le serveur. Or le `catch` de `fetchFeed` traite **`AbortError`
comme une panne** :

```ts
} catch (e) {
  if ((e as Error).name === "AbortError") { console.error("… feed timeout après 12s"); }
  else { console.error(…); }
  setFeedError(true);          // ← dans les DEUX cas
}
```

Un `AbortError` ne vient pas que du délai de 12 s : il vient de **toute annulation** — navigation,
démontage du composant, re-rendu qui relance l'effet. L'écran affiche alors « Impossible de
charger les annonces · vérifiez votre connexion » pendant que le serveur va parfaitement bien.

En développement la fenêtre est large (le feed met 4 à 6 s) ; en production elle est plus étroite
mais non nulle. **Non corrigé** : c'est une autre affaire que les cœurs, et toucher à la gestion
d'erreur du fil sans vérification risquerait de masquer de vraies pannes.

### SECTION 273 — LE CŒUR ENTRE LES DEUX PHOTOS (30/09)

Demandé le 21/09, encore là le 29/09, capture à l'appui.

#### Pourquoi il partait

Un cœur vert entre deux portraits est le signe visuel d'une **application de rencontre** —
reproche déjà formulé par un utilisateur réel. Le dépôt avait d'ailleurs retiré, pour exactement
cette raison, les deux gros boutons ronds ✕/♥ du carrousel : *« donnaient une couleur application
de rencontre »*. Le cœur entre deux visages était le dernier reste du même registre.

#### Il y en avait deux, pas un

Le même motif vivait à deux endroits :

| écran | nature |
|---|---|
| « Mise en relation confirmée » | cœur entre les deux photos — celui de la capture |
| « Nouvelle mise en relation ! » | cœur entre les deux avatars, **plein écran et animé** |

Le second est celui où la métaphore s'entendait le plus fort. N'en retirer qu'un aurait laissé le
plus visible des deux.

#### Un trait, pas une flèche

Le trait garde ce qu'il fallait garder : lire les deux portraits comme une **paire**. Une flèche
aurait donné une **direction** à une relation mutuelle — les deux parties se sont choisies, aucune
ne va vers l'autre. Et « rien du tout » aurait laissé deux photos côte à côte sans lien lisible.

#### Deux cœurs subsistent, et c'est délibéré

L'état vide de `/matches` (un gros cœur décoratif, **aucune photo autour**) et l'icône des
notifications de type match. Ni l'un ni l'autre ne met deux visages en regard : ce n'est pas le
motif visé. Signalés, pas touchés.

#### Vérifié, et ce qui ne l'a pas été

Aucune bascule d'incarnation n'existe et l'écran demande d'être partie à un match : un **couple de
test jetable** a donc été créé sur localhost, avec une mise en relation. Résultat à l'écran sur
« Mise en relation confirmée » : **cœur absent, trait présent** entre les deux avatars.

Le **bandeau de célébration n'a pas pu être vérifié visuellement**. Le déclencher demandait un
swipe réciproque en conditions réelles ; le fil a refusé de charger en développement à plusieurs
reprises, puis l'extension navigateur s'est déconnectée. Même substitution de trois lignes, typée
et compilée, mais **non vue**. À confirmer au prochain match réel.

Données de test supprimées, vérifiées à zéro — 17 matchs en base, le compte d'avant.

### SECTION 272 — UNE BANNIÈRE QU'ON NE VOYAIT PAS, ET QU'ON NE POUVAIT PAS MESURER (30/09)

Suite directe de la section 271, volet E.

#### Ce que la mesure disait, et ce qu'elle ne pouvait pas dire

```
remplaçants ayant franchi le seuil (2 intérêts long terme)   9
   ont écarté la bannière                                    0
   ont publié du long terme ensuite                          0
```

Zéro écartement sur neuf ne dit **pas** « elle ne convainc pas ». Ça dit qu'elle n'a probablement
jamais été **vue**. Mais ce n'était qu'une déduction : rien n'enregistrait ni l'affichage ni le
clic. L'exposition réelle n'a jamais été observable.

#### Elle suit le geste

Elle vivait sur `/compte`, une page qu'un candidat ouvre rarement. Le geste qui la déclenche —
retenir deux postes d'assistanat — se fait **dans le fil**. Elle y est déplacée, au-dessus du
carrousel, à côté du bandeau qui tient déjà ce rôle de l'autre côté (« Intéressés sans
recherche »).

**Retirée de `/compte`** : elle ne vit qu'à un endroit, sinon l'exposition se compterait deux fois.

#### Et elle se trace — c'était le vrai manque

Trois évènements sur `TraceEvent.eventType`, qui est une chaîne libre : **aucune migration**.

| geste | trace | éteint la bannière ? |
|---|---|---|
| affichage | `SUGGESTION_LT_VUE` | **non** |
| clic | `SUGGESTION_LT_CLIC` | **non** |
| fermeture | `SUGGESTION_LT_ECARTEE` | **oui** |

**Ce que chaque geste ne fait pas, délibérément.** « vue » et « clic » ne l'éteignent pas :
l'afficher une fois en tout n'est pas la montrer, et on peut partir publier puis renoncer en
route — elle doit être là au retour. Seul « écartée » l'éteint, parce que c'est le seul geste qui
dit non.

L'affichage ne se compte **qu'une fois par montage** : React monte deux fois en développement, et
sans ce garde la mesure d'exposition serait doublée dès le premier jour.

#### Un nom de colonne qui ment

`suggestionAssistanatVueAt` date l'**écartement**, pas la vue. Renommer demanderait une migration
pour un gain cosmétique ; l'avertissement est écrit aux deux endroits qui la lisent.

#### Vérifié à l'écran, avec un compte jetable

Aucune bascule d'incarnation n'existe et la bannière ne s'affiche que pour un remplaçant : un
compte candidat a donc été créé **sur localhost** (adresse `@example.com`, non délivrable par la
RFC 2606) avec exactement 2 intérêts sur de l'assistanat.

```
bannière affichée dans le fil                    ✓   « …intérêt pour 2 postes d'assistanat… »
trace VUE                                        1   (une seule, malgré le double montage)
clic → /disponibilites/create?type=ASSISTANAT    ✓   tracé
bannière au retour                               ✓   toujours là — le clic ne l'éteint pas
fermeture                                        ✓   tracée, colonne posée
après rechargement                               ✓   toujours masquée
```

Compte de test, swipes et traces supprimés, vérifiés à zéro.

#### Ce que ça permet maintenant

Trois questions qu'on ne pouvait pas poser : combien de fois elle s'affiche, combien de ces
affichages produisent un clic, et combien de clics produisent une publication. La première
mesure utile demandera quelques jours de trafic.

### SECTION 271 — LA CONVERGENCE EXISTAIT DÉJÀ ; C'EST LA RÈGLE DE DATES QUI ÉTAIT MUETTE (30/09)

Demande du 25/09 : faire converger remplacement et assistanat pour les chercheurs de poste, et
surpondérer l'assistanat. **La mesure a retourné les deux moitiés de la demande.**

#### La convergence n'était pas à faire

`/api/feed` **ne filtre pas sur `missionType`**. Le seul cloisonnement est le camp. Un remplaçant
voit donc déjà l'assistanat, par défaut. Le tri par type est un filtre **client** — les pastilles
`Tout · Remplacement · Assistanat · Collaboration`, initialisées sur `ALL`. La garde demandée
(« un remplaçant qui ne veut que du remplacement doit pouvoir filtrer ») était déjà là.

Manque réel, mais vide de données : **aucune pastille « Salariat »**, et **0 annonce** ne porte
`estSalariat`. Toute règle écrite pour lui aujourd'hui serait un levier dormant de plus.

#### La surpondération ne se justifie pas par le comportement

```
swipeur → annonce              droite  gauche   taux
REMPLACANT → ASSISTANAT           26     202    11 %
REMPLACANT → REMPLACEMENT         40     270    13 %
ASSISTANT  → REMPLACEMENT          1      23     4 %
```

**Un remplaçant accepte l'assistanat presque aussi souvent que le remplacement.** Et le score ne
les sépare pas davantage — sur les swipes à droite, moyenne **59** vers le long terme contre
**60** vers le remplacement, médianes 63 et 64. Le croisement se pratique déjà, au même prix.

*Angle mort à connaître* : **les swipes à gauche ne sont jamais scorés**. On ne peut donc pas
savoir si le score prédit un refus — ce qui interdit de régler un bonus sur des données.

Le déficit, lui, est bien réel, et il est **en amont** :

```
cabinets cherchent    long terme 13  ·  remplacement  9
candidats publient    long terme  6  ·  remplacement 27
profils actifs        47 remplaçants ·  7 assistants
```

Il n'est pas dans le classement : il est dans ce que les candidats **publient**.

#### E — la bannière de la section 191 ne convertit pas, et probablement parce qu'elle n'est pas vue

```
remplaçants ayant franchi le seuil (2 intérêts long terme)   9
   ont écarté la bannière                                    0
   ont publié du long terme ensuite                          0
```

**Zéro écartement sur neuf.** Si elle avait été vue, au moins une l'aurait fermée. Elle vit sur
`/compte` — une page qu'un candidat ouvre rarement, loin du fil où le geste se fait. Elle ne trace
ni son affichage ni son clic : l'exposition réelle n'est pas mesurable, et c'est en soi le défaut.

**Le frein est l'exposition, pas l'envie.**

#### B — la composante dates était muette sur près de la moitié des postes longs

```
annonces long terme vivantes          13
   sans date de fin                   13  (100 %)
   sans minMonths                      6
   sans date de début                  2
```

Pour ces 6, aucune branche de `scoreDates` ne s'appliquait : retour au **neutre 17/35**, identique
pour tout le monde.

Les deux camps ont pourtant des formes **symétriques** : 27 disponibilités de remplacement avec
début **et** fin (fenêtre médiane **116 jours**), 6 disponibilités longues avec début **et** durée
minimale. Le seul fait que les deux côtés énoncent toujours est la **date de début**. Pour un poste
sans terme, la question de date devient donc **« quand pouvez-vous commencer »** : le retard au
démarrage, amorti par la souplesse déclarée. Être disponible avant ne coûte rien.

**Ce qu'on ne dit pas, délibérément** : rien sur la durée. Une fenêtre de remplaçant borne une
période de **liberté**, pas un engagement maximal. Quelqu'un qui publie « libre du 15/10 au 30/11 »
prendrait peut-être un poste de six mois démarrant le 15/10 ; le déduire de sa fenêtre inventerait
une limite qu'il n'a jamais posée. Tant que l'intention n'est pas demandée, le barème se tait.

La branche `minMonths` est **inchangée** — elle discrimine réellement (médiane 116 jours contre des
minima de 3 à 12 mois). C'est la branche muette qui était fautive.

L'horizon de six mois est un **choix** : le point où « je serai libre un jour » cesse de répondre à
la question. Les annonces longues s'étalent sur huit mois de dates de début ; plus court les
écraserait toutes à zéro, plus long ne distinguerait plus rien.

**Effet mesuré** sur les 6 annonces auparavant muettes : **4 produisent désormais 4 à 12 valeurs
distinctes** au lieu d'une seule. Les 2 qui restent plates n'ont **aucune date de début** — rien à
dire, et le barème se tait.

#### Ce qui reste ouvert

A (bonus d'ordre directionnel), C (déclarer l'ouverture au long terme, sur le modèle
d'`ouvertSalariat`) et D (mention sur la carte) n'ont pas été faits : la mesure ne les justifie
pas encore. Et **2 annonces longues sans date de début** restent un problème de données, pas de
barème.

### SECTION 270 — LE RATTRAPAGE S'ÉTAIT FAIT TOUT SEUL, ET LE SCORE DÉCRIT ENFIN LE BON COUPLE (29/09)

Deux demandes du 29/09. La première était déjà accomplie ; la seconde ferme la divergence que la
269 avait nommée sans la corriger.

#### Le rattrapage n'a rien eu à rattraper

Les 2 `Match` manquants — favre Emma et Mélisande ZOUAG — **existaient déjà** au moment de lancer
la reprise, créés le **27/09 à 09:31 et 09:34**, soit après la mise en ligne de `c690ae9`. Le
correctif les a produits **par la route normale**, au premier geste réel qui les a traversés.

Et ils sont attachés aux bonnes annonces, exactement comme le rejeu l'avait prédit :

```
Mélisande ZOUAG  → « Kiné remplaçant Pointe-Noire Guadeloupe MSP… »   aiScore 82
favre Emma       → « Kiné Pointe-Noire Guadeloupe : assistant en… »   aiScore 70
```

**Aucune écriture n'a donc été faite.** Rejouer la reprise aurait buté sur le garde d'unicité, ou
pire, produit des doublons et de nouvelles notifications pour des gens déjà prévenus.

#### Quatre emails attendus, deux notifications émises, un seul email parti

La demande parlait de 4 emails. Le produit n'en envoie **pas** quatre, et c'est correct :

| | attendu dans la demande | réalité |
|---|---|---|
| notifications in-app | — | **2** (une par match, à la partie qui n'a pas swipé) |
| emails | 4 | **1** |

`sendNewRelationEmail` ne part qu'**une fois par match**, vers la partie qui subit le swipe — celui
qui agit voit la relation apparaître dans son écran, lui réécrire serait du bruit. Et sur ces deux
destinataires, **favre Emma est en `emailOptIn: false`** : son email a été supprimé par le produit,
comme il doit l'être. Seule Mélisande ZOUAG a reçu le sien.

Forcer un envoi à Emma aurait violé son propre refus ; le noter ici vaut mieux que de l'avoir fait.

#### La divergence score / aiScore, fermée

La réciprocité se résolvait **après** le scoring. Depuis la 269, la mise en relation s'attache à
l'annonce réellement retenue par le candidat — le score, lui, continuait de se calculer contre la
puce. `Swipe.affinityScore`, et `Match.aiScore` qui en est l'instantané, décrivaient donc un couple
qui n'était pas celui du match. C'est mot pour mot le défaut que le commentaire du bloc de scoring
décrivait déjà pour un autre repli : *« le score notait parfois un couple qui n'existait pas »*.

La résolution remonte donc avant le scoring, et la mission de mon côté devient **celle qui sera
appariée**. À défaut d'appariement — aucun oui réciproque — on retombe sur la puce puis sur le
meilleur recouvrement : aucun couple n'existe encore, le score ne peut que décrire l'hypothèse la
plus plausible.

**L'ordre des effets ne change pas**, et c'est ce qui rend le déplacement sûr : la réciprocité
n'est que de la **lecture** — elle interroge les swipes de l'autre partie, jamais le mien, qui
n'est pas encore écrit à ce stade. Vérifié après réorganisation : budget DeepSeek, appel modèle,
enregistrement de l'appel, upsert du swipe, trace, création du match — **un seul site d'appel
chacun**, dans cet ordre.

#### Vérifié

Banc d'essai sur la route réelle, couple de test jetable, `auth` et les 15 fonctions d'email
doublées. L'annonce de la puce **ne recouvre pas** la disponibilité ; celle retenue la recouvre
entièrement. Un score calculé contre la puce aurait donc donné **0** sur les dates :

```
match créé              oui
annonce rattachée       B  (celle que le candidat a retenue)
score de dates stocké   34   ← un calcul contre la puce aurait donné 0
Swipe.affinityScore     79
Match.aiScore           79   (égal — l'instantané décrit bien le même couple)
```

Données de test supprimées, vérifiées à zéro.

**Mesure finale sur la base**, comme demandé : **15 paires où les deux ont dit oui, 15 mises en
relation, zéro perdue.**

### SECTION 269 — LA PUCE FILTRAIT LA RÉCIPROCITÉ, ELLE NE FAIT PLUS QUE LA PRÉFÉRER (27/09)

Correctif du défaut trouvé en vérifiant la section 268. Arbitrage de Jean-Charles le 25/09.

#### Le défaut

Une puce d'annonce sélectionnée en haut du fil restreignait la recherche de réciprocité à **cette
seule annonce** :

```ts
if (targetMissionId) reciprocalMissionFilter = { swipedMissionId: targetMissionId };
else                 reciprocalMissionFilter = { swipedMissionId: { in: mesMissionsActives } };
```

Un oui réciproque posé sur une **autre** annonce du même cabinet était donc invisible au contrôle,
et jeté sans trace. **2 paires réciproques sur 14 — 14 %** n'avaient produit aucune mise en
relation. Mélisande ZOUAG avait retenu une annonce à 22:10, Jean-Charles avait retenu sa
disponibilité à 22:42 : trente-deux minutes, deux oui, et rien.

#### La puce change de rôle

Elle ne **filtre** plus, elle **préfère**. Si le candidat a justement retenu l'annonce
sélectionnée, c'est elle qu'on rattache ; sinon `pickBestPeriode` tranche entre celles qu'il a
réellement retenues.

Et le match s'attache désormais à l'annonce **réellement retenue**. Prendre `targetMissionId`
d'office aurait lié la relation à une annonce que le candidat n'a jamais vue — sans conséquence
tant que le filtre garantissait que les deux coïncidaient, plus du tout une fois la recherche
élargie.

#### Le resserrage n'est pas un ajout : il rend l'élargissement sûr

Chercher sur toutes mes missions `isActive` aurait fait entrer d'un coup **10 swipes posés sur des
briques d'occupation** — l'enregistrement de qui tient un poste — qui fuyaient dans le feed avant
la section 265. Le correctif aurait créé des mises en relation sur des personnes **déjà en poste**.

La recherche porte donc sur `EST_UNE_OFFRE`, et la garde vaut **des deux côtés** : repérée en
rejouant le correctif sur la base, une paire y apparaissait via un swipe historique posé sur une
annonce devenue inactive.

#### Une divergence nommée plutôt que tue

Le score se calcule contre la puce, alors que le match peut désormais s'attacher ailleurs :
`Swipe.affinityScore` — et `Match.aiScore` qui en est l'instantané — décrivent alors le couple de
la puce, pas celui du match. L'aligner demande de résoudre la réciprocité **avant** le scoring,
donc de réordonner une route qui enchaîne budget DeepSeek, appel modèle et upsert. Le prix du
réordonnancement dépasse celui de l'écart, qui ne porte que sur les cas où le candidat a retenu
une autre annonce que celle affichée. Écrit dans le code, à reprendre si la mesure le réclame.

#### Vérifié de deux façons

**Rejeu sur toute la base** : 13 paires appariées par la nouvelle logique, 11 déjà en base,
exactement **2 manquantes** — favre Emma et Mélisande ZOUAG, celles nommées par JC — et **zéro**
appariement sur une non-offre. Sans la garde symétrique, le rejeu en produisait 3, la troisième
venant d'un swipe historique sur une mission inactive.

**Banc d'essai sur la route réelle**, `auth` et les 15 fonctions d'email remplacées par des
doublures, couple de test jetable (adresses `@example.com`, non délivrables par la RFC 2606) :

```
candidat → B                       200 · aucun match          (attendu)
cabinet  → dispo, puce sur A       200 · match CRÉÉ, sur B    (l'annonce réellement retenue)
cabinet  → dispo DÉPUBLIÉE         200 · aucun match          (garde symétrique)
```

Données de test supprimées, vérifiées à zéro.

#### Ce qui n'est pas encore fait

Le rattrapage des 2 paires perdues. Il crée des `Match` et envoie **4 emails** à des gens qui ont
swipé il y a deux semaines et un mois — un envoi ne part pas du même geste que le correctif qui le
rend possible (règle du 20/09). Il attend la validation du hash `c690ae9`.

### SECTION 268 — 85 % DES « OUI » CANDIDATS N'ALLAIENT NULLE PART (26/09)

Item P1 de la liste du 26/09. La mesure a trouvé plus que ce qu'elle cherchait.

#### Le chiffre

```
intérêts de candidats vers une annonce de cabinet   78
   sans aucun match en retour                       66   (85 %)
   dont sur une annonce encore vivante              45
   le plus ancien                                   01/08/2026
```

16 cabinets concernés : Christelle Délé 14, Jean-Charles 8, Clinique l'Espérance 8, Cabinet des
ravines 7…

**Ce n'est pas un défaut de notification** : 104 signaux d'intérêt émis pour 119 swipes à droite,
et le compte par annonce existait déjà (`pendingCount`). Il vivait derrière le compteur du header,
qui se lit comme un **inventaire** — « 5 annonces actives » — et non comme une file d'attente.
Rien non plus ne les remontait dans le fil : l'ordre tient compte de la désirabilité commerciale,
du bonus saisonnier et de la priorité territoriale, **jamais** du fait qu'une personne a déjà dit
oui.

#### Ce qui est servi, et ce qui ne l'est pas

Sur les 45 intérêts en attente sur une annonce vivante : **24 viennent de candidats ayant publié**
une disponibilité — une fiche à ouvrir, un geste à faire. Les **21 autres viennent de 9 candidats
qui n'ont rien publié** : ni fiche ni mission à swiper, et `lib/interetSignale` diffère déjà leur
signal jusqu'au jour où ils publient.

On ne les sert pas, **mais on les compte**. Un écran qui laisse tomber la moitié de l'attente en
silence ment par omission.

#### Le geste, et celui qu'il ne fallait pas reprendre

« Mettre en relation », pas « Signaler à nouveau » — ce dernier est le geste de **celui qui
attend**, et n'a aucun sens du côté de celui qui est attendu. Il retient la disponibilité du
candidat ; `/api/swipe` voit la réciprocité et choisit lui-même celle de mes annonces dont la
période colle le mieux (`pickBestPeriode`). On ne lui impose donc pas d'annonce cible : ce choix
est déjà écrit ailleurs, et le refaire ici le ferait diverger.

Même logique pour le libellé : « En attente de réponse » dit que **j'attends l'autre** — vrai dans
« Vos choix », faux dans « Vous attendent », où c'est l'inverse. Le même mot pour les deux sens
inversait la responsabilité du geste.

#### CE QUE LA VÉRIFICATION À L'ÉCRAN A RÉVÉLÉ, ET QUI EST PIRE

Mélisande ZOUAG apparaissait dans **les deux** listes : elle attend une réponse, et j'attends la
sienne. Impossible par construction — sauf défaut.

```
21/09 22:10   Mélisande → RIGHT sur l'annonce « Kiné remplaçant … MSP secrétariat 75/25 »
21/09 22:42   Jean-Charles → RIGHT sur sa disponibilité « Disponible dès Septembre 2026 »
              match créé : AUCUN
```

**Deux « oui » à 32 minutes d'intervalle, et rien.** Mesuré sur toute la base : **2 paires
réciproques sur 14 n'ont produit aucune mise en relation — 14 %**, les deux sur le compte de JC
(favre Emma le 08/09, à 7 h d'écart ; Mélisande ZOUAG le 21/09, à 1 h).

**La cause est dans `/api/swipe`** : quand un cabinet swipe avec une « puce » d'annonce
sélectionnée, `targetMissionId` restreint la recherche de réciprocité à **cette seule annonce** —

```ts
if (targetMissionId) reciprocalMissionFilter = { swipedMissionId: targetMissionId };
else                 reciprocalMissionFilter = { swipedMissionId: { in: mesMissionsActives } };
```

Un candidat qui a retenu une **autre** de mes annonces est donc invisible au contrôle, et son oui
est jeté. C'était délibéré (« le candidat a-t-il swipé exactement la mission sélectionnée ? ») ;
la conséquence, elle, ne l'était pas.

**Correctif proposé, non appliqué** : chercher la réciprocité sur **toutes** mes missions actives
en toutes circonstances, et ne garder `targetMissionId` que comme *préférence* d'attachement —
`pickBestPeriode` sait déjà trancher entre plusieurs. Non appliqué parce que ça change la
sémantique du matching pour tout le monde, crée des `Match` et déclenche des emails : c'est un
arbitrage, pas un correctif de rendu. Les 2 paires déjà perdues demanderaient en plus une reprise
séparée, qui enverrait 4 emails.

> ✅ **APPLIQUÉ DEPUIS — ne pas lire ce paragraphe seul.** Jean-Charles a tranché le 25/09 ; le
> correctif est en ligne (`c690ae9`, **section 269** : la puce préfère au lieu de filtrer, avec le
> resserrage sur `EST_UNE_OFFRE` qui rend l'élargissement sûr), et la **section 270** ferme la
> divergence de score qu'il avait ouverte. Les 2 paires perdues n'ont demandé **aucune** reprise :
> la route normale les a créées d'elle-même le 27/09. Mesure finale : **15 paires réciproques,
> 15 mises en relation, zéro perdue.** Le 03/10, ce paragraphe a fait conclure à tort que le
> défaut était encore ouvert — d'où ce renvoi.

#### Vérifié à l'écran

3 fiches — Julien MORISOT depuis le 14 août sur 2 annonces, favre Emma depuis le 8 septembre,
Mélisande ZOUAG depuis le 21 — triées du plus ancien au plus récent, plus la mention des 2
candidats sans publication. Les libellés portent l'année (section 267), ces dates étant passées.

### SECTION 267 — L'ANNÉE QUI MANQUAIT, ET CE QU'ELLE A COÛTÉ (26/09)

Question du 25/09 : « j'ai posé une annonce pour fin octobre, vérifie qu'il est normal que je
n'aie pas de candidature en face ». Ce n'était pas normal.

#### Le diagnostic

L'annonce portait la période **19 octobre 2025 → 1er novembre 2025** — onze mois dans le passé.
Mesuré :

| | l'annonce « octobre » | l'annonce de décembre (témoin) |
|---|---|---|
| Candidats dont la période recouvre (tolérance 30 j) | **0 / 30** | 17 / 30 |
| Candidats à score de dates nul | 24 | 7 |
| Intérêts reçus | **0** | 4 |

`scoreDates` rend **0** sans le moindre recouvrement, et les dates pèsent **40 %** du barème d'un
remplacement. L'annonce était donc en fond de fil pour tout le monde — mais bien diffusée : le
filtre de dates du fil ne s'applique qu'à un **cabinet** qui lit son propre feed, jamais à un
candidat. Trois l'ont vue, les trois ont passé.

#### Ce qui rendait l'erreur invisible du seul public qui pouvait la signaler

La carte de swipe formate les dates **sans année** (`fmtDay`). Ces trois candidats ont lu
« 19 oct. → 1 nov. » — parfaitement plausible pour une annonce publiée en septembre. Ils n'ont pas
refusé une date passée : ils ont refusé une annonce qui, pour eux, ne disait rien d'anormal,
pendant que le barème la sanctionnait en silence.

Le cabinet, lui, **était prévenu** : son Planning affichait « ⚠️ Période écoulée » dès le matin
(section 247). L'asymétrie est le cœur du défaut — l'écran qui sait ne décide pas, l'écran qui
décide ne sait pas.

#### L'année n'est pas ajoutée partout, et c'est le point

Le format compact existe pour une raison : la carte est étroite, et « 21 déc. → 16 janv. » se lit
mieux que la même chose alourdie de deux années. L'année n'apparaît donc **que lorsqu'elle porte
une information** — quand la date n'est pas dans les douze mois à venir. Ce seuil couvre les deux
cas qui trompent : l'année fausse, **et** la période simplement écoulée, y compris dans l'année
courante.

Trois surfaces candidat la masquaient : la carte de swipe, la fiche détaillée, le tiroir des mises
en relation. La page publique `/annonce/[id]`, elle, l'affichait déjà — la décision se prenait donc
sur l'écran le moins bavard.

Vérifié sur 10 bornes, puis à l'écran sur un cas réel : la disponibilité de Cappelaere Léonie
s'affiche « **6 sept. → 31 mai 2028** » — début compact, fin datée — pendant que les annonces en
fenêtre gardent « 21 déc. → 16 janv. ».

#### Troisième surface à retenir sa propre définition de « publié »

L'en-tête comptait les « annonces actives » sur `isActive` **seul** — après le feed et les pages de
territoire (section 265). Une mission dont le contrat est signé passe en `CONFIRME` mais reste
active : elle était comptée et listée comme une annonce en recherche. Constaté : **6 annoncées pour
5 réelles**, la sixième étant un remplacement confirmé du 05/10 au 13/11. Même prédicat partagé
désormais.

#### Ce qui a été corrigé en base, et ce qui ne l'a pas été

Dates passées à 2026 (19/10 → 01/11), via le bouton « Modifier les dates » livré la veille — le
vivier qui recouvre la période passe de **0 à 11**. Les **trois swipes** posés sur les mauvaises
dates ont été annulés, bornés à leurs identifiants, après deux garde-fous : aucun match sur
l'annonce, et les trois cibles toutes `LEFT` sur cette mission.

Un **quatrième** swipe, apparu entre la lecture et la suppression, n'a **pas** été annulé : il date
d'après la correction. Cette candidate a vu la bonne année et a passé quand même — c'est un refus
informé, pas une victime de la date. L'annuler serait lui represser la même carte en espérant une
autre réponse.

#### Un faux doublon

Deux annonces portent le même titre (« Kiné remplaçant Pointe-Noire Guadeloupe MSP secrétariat
75/25 »). Vérification : **deux besoins distincts** — 30/09 → 04/10 sur la ligne de Léa, 19/10 →
01/11 sur le siège du titulaire, accroches différentes. Seul le titre a été recopié. Rien à
corriger côté produit ; à savoir que deux annonces au même titre sont indistinguables dans les
listes.

### SECTION 266 — DEUX CHEMINS VERS LE MÊME POSTE, DEUX MENUS DIFFÉRENTS (25/09)

Demandé le 25/09, capture à l'appui : pouvoir repartager une annonce, la modifier entièrement, et
redater vite. La lecture a trouvé **trois choses distinctes** derrière une seule demande.

#### Le menu ouvert depuis le libellé ne voyait pas les annonces du poste

`PostMenu` rend deux branches selon `isAnnonceActive`, dérivé de la mission **cliquée**. Or cliquer
le **libellé** du poste ouvre le menu avec `mission: null` : la branche « annonce » n'était donc
jamais atteinte, quel que soit ce que le poste portait réellement.

Relevé à l'écran sur le poste JP, qui porte une annonce bien en ligne :

```
par le LIBELLÉ   Poser une annonce · Définir l'occupation · Renommer · Retirer
par la BRIQUE    Voir les mises en relation · Modifier l'annonce · Copier le lien ·
                 Partager… · Je ne cherche plus · Suivi · Annuler l'annonce
```

Deux chemins vers le même poste, deux menus. Celui que JC empruntait proposait **« Poser une
annonce » à un poste qui en portait déjà une**, sans jamais donner accès à celle-ci.

Le menu liste désormais les annonces réellement en ligne, avec pour chacune partage, édition
complète et dates. Une **liste**, parce qu'un poste peut en porter plusieurs : la ligne de Léa en
a deux.

#### La modification rapide des dates n'existait pas là où elle sert

« Modifier la période » existait — mais **uniquement dans la branche sans annonce active**, donc
jamais sur une annonce en ligne. C'est pourtant le cas qui l'appelle : décaler trois jours sans
rouvrir l'édition complète.

Le formulaire est **extrait en composant** et prend sa cible en propriété. Monté avec une `key`, il
repart des bonnes valeurs à chaque changement d'annonce — en état local du menu, il aurait gardé
celles de la première ouverte. Vérifié sur Léa : la deuxième annonce donne bien `30/09 → 04/10`, la
première `13/11 → indéterminée`.

#### La frise ne dit pas qu'une annonce est dépubliée — et c'est l'origine de la demande

La brique est peinte sur le seul `briqueStatus` : une annonce **dépubliée** y est indistinguable
d'une annonce en ligne. **4 briques sur 10** étaient dans ce cas.

C'est exactement ce qui s'est passé : l'annonce de Marion, demandée « à repartager », n'était plus
publiée depuis un moment. Son lien aurait mené à un **404** — `/annonce/[id]` exige `isActive`.

On ne propose donc **pas** le partage dans ce cas. On nomme l'état (« · dépubliée » dans
l'en-tête), on explique, et on offre **« Republier cette annonce »**, qui en est le préalable.
Partager d'abord aurait livré un bouton qui produit un lien mort.

| état de l'annonce | ce que le menu propose |
|---|---|
| en ligne | partage · édition complète · dates |
| dépubliée | *avertissement* · republier · dates — **pas de partage** |

Accessoirement, « Poste vide — définissez son occupation » était faux dès qu'une annonce y
recrutait, et la liste juste en dessous le contredisait à l'écran.

#### Vérifié à l'écran, parcours complet

JP (une annonce en ligne, menu ouvert par le libellé), Léa (deux annonces, deux blocs de partage,
formulaire de dates reprenant bien celles de l'annonce choisie), Marion (dépubliée : mention,
avertissement, republication, partage absent).

L'**écriture** a été testée de bout en bout — sur l'annonce **dépubliée**, donc invisible des
candidats — puis la valeur d'origine rétablie et revérifiée en base. Tester une écriture sur une
annonce en ligne aurait fait bouger une période que des candidats consultent.

### SECTION 265 — CE QUI EST UNE OFFRE, ET CE QUI N'EN EST PAS (24/09)

Trois correctifs issus d'une même journée d'enquête, tous nés de la même question : **le produit
sait-il distinguer ce qu'il propose de ce qu'il enregistre ?**

#### Le point de départ : une annonce sur un poste déjà tenu

Sur le poste « JP », une annonce d'assistanat ouverte depuis le 07/09 était toujours en ligne
alors que Camille tient le poste jusqu'au 18/04/27. **31 swipes reçus, dont 3 à droite** — trois
personnes en attente sur un poste qui n'est pas libre.

Ce n'est pas un mécanisme oublié, **c'est un chemin qui n'en a pas**. Signer un contrat
*transforme* l'annonce (elle passe en `CONFIRME`) et la section 184 la retire du feed. Mais
« Définir l'occupation (hors Soignect) » crée une brique **séparée** et ne touche à aucune annonce
en cours : aucun match n'existe, donc rien ne se déclenche. Les deux façons de pourvoir un poste
ne produisent pas le même état.

L'écran **signale**, il ne ferme pas. Le produit ne peut pas savoir si l'annonce est obsolète ou
si elle cherche le successeur de l'occupant — auquel cas ce sont ses *dates* qui sont fausses, pas
son existence. Fermer d'autorité trancherait à la place du titulaire, et sur trois candidats en
attente.

**Le remplacement est exclu du prédicat, et c'est son cœur** : un remplaçant se loge par
définition dans une occupation en cours. Sans cette exclusion, l'avertissement se déclencherait
sur le cas nominal — l'annonce de trois semaines sur le siège du titulaire, sous sa propre
présence — et un avertissement faux use les vrais (leçon du 13/09).

Les deux motifs partagent la **même bande** récapitulative : « période écoulée » et « poste déjà
tenu » appellent le même geste — redater ou dépublier — et visent la même chose.

#### La fuite plus large : le feed n'avait pas la même définition de « publié »

Le feed décidait de la visibilité sur `isActive` seul, en n'écartant qu'`INDISPONIBLE`. Or le
produit dit « ceci est proposé » par le statut `RECHERCHE` : la page publique `/annonce/[id]`
l'exigeait déjà, le feed non.

Ce que ça laissait passer, mesuré :

| | servies avant | après | retirées |
|---|---|---|---|
| Feed | 36 | 34 | **2** |
| Pages publiques de territoire | 56 | 52 | **4** |
| Annonces en `RECHERCHE` perdues | — | — | **0** |

Les deux retirées du feed sont des **briques d'occupation** du Cabinet Christelle Délé — des
enregistrements de *qui tient* un poste, pas des annonces. Elles avaient absorbé **42 swipes** à
elles deux. La section 184 ne pouvait rien pour elles : elle masque ce qu'un match actif engage,
et ces briques n'ont aucun match.

Conséquence moins visible et plus grave : l'action « Je ne cherche plus personne » du Planning,
qui passe la brique en `FERME`, était **inopérante** — le feed continuait de la servir. Un bouton
qui dit qu'il retire une annonce et ne la retire pas est pire que pas de bouton.

Un seul prédicat exporté (`EST_UNE_OFFRE`), appliqué aux trois endroits. Le comptage des déjà-vus
devait suivre : calculé sur un périmètre plus large, il aurait annoncé des déjà-vus que le feed
ne propose plus.

**Pourquoi c'est sûr** : annuler un match **remet** la mission en `RECHERCHE`, elle réapparaît
donc comme la 184 le promet ; `DECLINE` / `EXPIRE` ne touchent pas au statut ; seule la signature
pose `CONFIRME`, et un poste dont le contrat est signé n'a plus rien à proposer.

#### Un contrat non signé affirmait avoir été signé électroniquement

Tous les gabarits impriment « Ce document a été signé électroniquement par apposition d'une image
de signature manuscrite ». **Six gabarits libéraux conditionnaient déjà cette phrase** à la
présence d'une signature ; les **trois gabarits salariés** — infirmier CDD, infirmier CDI, kiné
CDD, sections 259 à 261, les plus récents — l'imprimaient sans condition.

Or le produit laisse télécharger un **brouillon** sans aucune signature. Ces trois-là affirmaient
donc avoir été signés alors qu'ils ne l'étaient pas. Constaté en produisant un contrat destiné à
être signé **à la main, hors application** : le document annonçait une signature électronique qui
n'aurait jamais lieu.

Un document qui se trompe sur la façon dont il a été signé se trompe sur sa propre valeur
juridique — c'est la seule phrase du PDF qui parle du PDF.

La règle passe dans un **composant partagé** plutôt que dans dix conditions recopiées : la
divergence se lisait déjà sur trois documents opposables. Le style reste au gabarit, les deux
familles n'utilisant pas le même.

#### Un commentaire qui disait l'inverse du code

`numeroSecuriteSociale` était annoncé « demandé par le modèle CNOMK, pas par le CNOI ». Les deux
gabarits **infirmiers (CNOI) l'impriment**, et le **CDD kiné** — seule transcription fidèle d'un
modèle CNOMK — **ne l'imprime pas**. Le commentaire avait les deux ordres à l'envers.

Le modèle CNOMK n'étant pas sur le disque (section 261 : il avait fallu le demander), impossible
de trancher si cette absence est fidèle ou une omission. **On ne l'ajoute donc pas** : inventer
l'emplacement d'une mention dans un document qui porte la référence de l'Ordre en sous-titre est
exactement ce que la 261 s'interdit. Le commentaire, lui, décrit maintenant ce qui est.

#### Ce qui n'a pas été fait

L'annonce JP **n'a pas été fermée**. Elle porte trois intérêts en attente, et le produit signale
désormais le problème là où le titulaire le verra. La décision lui revient.

### SECTION 264 — UNE INCLUSION N'EST PAS UN CHEVAUCHEMENT (24/09)

Deux demandes du 24/09, une seule zone de code, traitées ensemble : qu'une sous-ligne n'apparaisse
qu'en cas de vrai chevauchement, et le correctif de hauteur ouvert depuis le 17/09.

#### Ce que la mesure a trouvé, et qui a changé la règle

Sur la base entière : **4 postes portaient une sous-ligne, et les 4 étaient des inclusions
strictes.** Aucun croisement partiel n'existait nulle part.

```
JC · siège      présence 01/09/26 → sans fin   ⊃  annonce 21/12 → 16/01
Marion          Marion   01/01/26 → sans fin   ⊃  annonce 10/12 → 03/01
ravines         occupation 01/01 → 30/09       ⊃  remplacement 07/09 → 25/09
JP              annonce  07/09/26 → sans fin   ⊃  Camille 19/10 → 18/04
```

Une inclusion n'a jamais eu besoin d'une seconde bande : **le contenant reste lisible des deux
côtés** de la brique qui se loge dedans. C'est littéralement « se loger dans le trou ». Ce qui
exige deux bandes, c'est le **croisement partiel** — tuilage de succession, double engagement —
où aucune des deux ne peut se dessiner sur l'autre sans lui manger une extrémité.

La ligne de Léa, 6 périodes enchaînées bout à bout sans jamais se croiser, est le modèle de ce à
quoi ressemble une ligne saine : **les périodes se chaînent, elles ne s'empilent pas.**

#### Deux hypothèses de travail écartées, chacune par une donnée

**« Une sous-ligne ne devrait apparaître que sur la ligne du titulaire. »** La règle se retourne :
le siège de JC et la ligne de Marion portent la **même structure à onze jours près** (occupation
sans terme + annonce de remplacement courte à l'intérieur). L'exception aurait **conservé la
sous-ligne signalée** et supprimé sa jumelle. Elle aurait par ailleurs masqué deux cas où
l'empilement est légitime : un poste à `maxSlots > 1` (le champ existe, aucun poste ne l'utilise
aujourd'hui) et un double engagement sur une ligne d'assistant.

**« Peindre le fait au fond, l'intention par-dessus. »** Sur le poste « JP », c'est l'**annonce
ouverte qui contient l'occupation de Camille** : la peindre par-dessus masquerait Camille
intégralement — l'inverse exact du but. La géométrie désigne déjà le bon fond partout (le
contenant), sans avoir à deviner ce qu'un statut veut dire.

#### Une correction de prémisse

« Un remplaçant n'existe que pour combler une absence **du titulaire** » n'est pas ce que le
modèle représente. Sur la ligne de Léa, deux remplacements couvrent l'absence **de Léa**. Le
serveur le dit déjà (`api/missions/route.ts`) : un assistant rattaché peut publier un remplacement
« pour couvrir **SON** absence ». La relation est **occupant de cette ligne ↔ celui qui le
couvre**, à chaque étage — c'est pourquoi les sous-lignes apparaissaient aussi bas dans la
hiérarchie.

#### La garde d'invisibilité

Si la brique intérieure couvre son hôte sur toute sa longueur, l'hôte disparaîtrait. On retombe
alors sur deux sous-lignes — parce que c'est **exactement le défaut d'invisibilité** que les
sous-lignes avaient été créées pour corriger (une brique de 47 px disparue sous une annonce de
1 280 px, mesurée en production). Le seuil vaut 6 px de l'hôte visibles d'un côté au moins,
converti dans l'unité des bornes à chaque vue.

#### Hauteur : une formule au lieu de deux cas

Avant : 36 px à une sous-ligne, **20 px dès deux**, pour une piste de 50. Une ligne partagée
perdait 44 % de sa hauteur pendant que sa voisine gardait la sienne — la « dissociation de
hauteur » signalée le 17/09. Désormais la piste **grandit** d'une sous-ligne (22 px) et les bandes
se partagent l'espace à parts égales. À une sous-ligne, la formule redonne **exactement 36 px** :
rien ne bouge pour les plannings sans chevauchement, c'est-à-dire tous, après la règle ci-dessus.

| sous-lignes | piste | bande |
|---|---|---|
| 1 | 44 px (historique) | 36 px |
| 2 | 66 px | 28 px |
| 3 | 88 px | 25,3 px |

#### Comptage : compter ce qui est dessiné, pas ce qui existe

Les sous-lignes se calculaient sur les missions **existantes**, le rendu ne dessinait que celles
dont la période tombe dans la plage affichée. Une période hors plage consommait donc un indice :
la piste grandissait pour une bande vide et la brique restante descendait dessous. Même bornage
des deux côtés maintenant.

#### Deux vues qui divergeaient sur les mêmes données

Le mobile bornait une occupation **sans terme** à la fin de la fenêtre affichée au lieu de
l'infini. Sur la carte de Marion, l'occupation s'arrêtait au 15/12 et l'annonce du 10/12 au 03/01
en dépassait : le mobile y lisait un croisement partiel là où le desktop voyait une inclusion.
Trouvé en vérifiant à 390 px — pas à 1440.

#### Vérifié

13 cas sur la fonction de placement, **extraite du fichier source plutôt que recopiée** pour
qu'aucune divergence ne s'installe entre le test et le code : les 4 paires réelles, la chaîne de
6 périodes de Léa, tuilage, double engagement, inclusion exacte, inclusion trop serrée, hauteurs.
Un cas a échoué — et c'était **l'attente qui était fausse** : une brique incluse doit suivre son
hôte sur sa sous-ligne, pas retomber sur une bande libre, sinon elle se lit comme une période
concurrente.

Puis à l'écran : desktop aux zooms Trimestre et 2 ans, mobile à 390 px. Toutes les lignes
reviennent à une bande unique — 44 px en desktop, 56 px en mobile — et la géométrie confirme que
le contenant reste visible de part et d'autre de l'incluse, peinte par-dessus.

### SECTION 263 — PARCOURIR LES ANNONCES DEPUIS LE DESKTOP, ET LA PREMIÈRE GARDE DE SAISIE (24/09)

Signalé le 24/09, capture à l'appui : sur « Modifier l'annonce » en desktop, la barre du haut ne
porte que **Admin**, **+ Annonce** et **Planning**. Rien pour aller voir le fil.

#### Ce que la lecture a trouvé

`/annonces` figure dans la barre du bas **mobile** depuis toujours (`layout.tsx`), et **nulle part**
sur desktop. Le seul chemin restant était le logo — qui mène au Planning, pas au fil — ou l'URL
tapée à la main. Le trou n'est donc pas propre à l'écran d'édition : il vaut pour tout le desktop,
et l'écran d'édition est simplement celui où il se voit le plus, puisqu'on y arrive depuis le fil.

#### « Parcourir », pas « Annonces »

Le layout porte déjà cette règle, écrite pour le candidat : *le bouton de CONSULTATION ne se
distinguait de celui de CRÉATION que par un « s »*. Face à « + Annonce », un lien « Annonces »
aurait reproduit exactement cette confusion. Le libellé nomme donc le **geste**, et le geste seul
tient pour les deux camps — un cabinet y parcourt des candidats, un candidat des annonces, le même
mot couvre les deux sans mentir à personne.

#### La garde de saisie — la première du produit

Quitter un formulaire d'édition, c'est perdre ce qu'on y a tapé. `beforeunload` n'existait nulle
part dans le dépôt, et n'aurait de toute façon rien donné : **les navigations `next/link` sont côté
client et ne le déclenchent pas**.

La garde ne couvre que ce qui n'est pas déjà couvert :

| Formulaire | Protection existante | Lève le drapeau ? |
|---|---|---|
| Candidat (publication) | Brouillon local à chaque frappe (section 252) | **Non** — rien n'y est perdu |
| Cabinet, mode création | Brouillon local (section 252) | **Non** |
| Cabinet, **mode édition** | **Aucune**, par décision de la 252 : un brouillon écraserait les valeurs chargées du serveur | **Oui** |

C'est ce dernier cas, et lui seul, que la confirmation protège. Une garde posée partout aurait
produit le faux positif le plus agaçant : une demande de confirmation sur un écran d'où rien ne
peut être perdu.

#### Un module partagé, pas un contexte React

`app/(app)/layout.tsx` est un composant **serveur** ; le formulaire qui sait s'il reste du texte non
enregistré est un composant **client**, monté bien plus bas. Un contexte aurait exigé d'envelopper
tout le layout dans un provider client — de faire passer l'arbre entier côté client pour un booléen.
`lib/saisieEnCours.ts` est donc un module partagé : un drapeau, des abonnés, rien d'autre.

C'est un **état de session d'écran, pas une donnée** : jamais persisté, jamais lu par le serveur.
Il retombe à deux moments, et les deux comptent :

- au **démontage** du formulaire — sans quoi la confirmation apparaîtrait sur un écran où l'on n'a
  rien tapé ;
- à la **publication réussie**, levé *avant* la navigation — sans quoi la garde se déclencherait sur
  un enregistrement qui a parfaitement marché.

La détection compare une **empreinte** (`JSON.stringify`) de l'état courant à celle prise *après* le
préremplissage. Prendre l'instantané avant aurait marqué comme « modifié » le simple chargement de
l'annonce depuis le serveur.

#### Vérifié à l'écran, en desktop, les quatre chemins

```
champ intact       -> clic « Parcourir »  ->  /annonces, sans confirmation
champ modifié      -> clic « Parcourir »  ->  « Quitter sans enregistrer ? »
« Rester »         -> modale fermée, texte modifié CONSERVÉ, toujours sur l'annonce
« Partir »         -> /annonces
formulaire quitté  -> clic « Parcourir »  ->  aucune modale fantôme
```

#### Une lenteur de dev qui a failli passer pour un bug

Le préremplissage de l'édition met **~12 s** en `next dev` (compilation à la demande). Une première
capture, prise dans cet intervalle, montrait le formulaire **vide** juste après un clic — de quoi
conclure que le lien effaçait la saisie. Il ne se passait rien d'autre qu'un écran pas encore
rempli. La leçon est la même qu'au 20/09 sur le pooler Supabase : **un écran lu trop tôt n'est pas
une observation, c'est une hypothèse.**

### SECTION 262 — LE SALARIAT DEVIENT UN TYPE DE POSTE PROPOSABLE (23/09)

Demandé le 22/09. Les quatre gabarits de contrat de travail existaient depuis la veille, mais rien
n'y menait explicitement.

#### La lecture préalable a renversé la prémisse

Un chemin de publication vers les gabarits salariés **existait déjà** — implicite, et confus :

```
titulaireKind === STRUCTURE
  → NATURE_PAR_MISSION[missionType]   COLLABORATION→CDI · ASSISTANAT→CDD · REMPLACEMENT→CDD
  → gabaritsSalariePour(profession, nature)
```

Une structure qui publiait « Collaboration » obtenait donc un **CDI**. Le formulaire relabellait
même les trois types en *Vacation / CDD / CDI* dès que `isEmployeur` était vrai — sans que la
valeur stockée change. Croisés sur les 24 titulaires réels : 22 cabinets cohérents, une structure
`isEmployeur=true`, et **une structure `isEmployeur=false`** — l'Hôpital Beauperthuy.

⚠️ **Correction du 23/09 au soir.** J'ai d'abord écrit que Beauperthuy « lisait des libellés
libéraux à la publication ». **C'est faux.** J'avais lu la colonne brute en base et conclu sur
l'écran sans le vérifier : le formulaire calcule `isEmployeur = session || titulaireKind ===
STRUCTURE`, et affichait donc déjà les bons libellés. La divergence réelle était ailleurs — voir
la section 262 bis.

#### Les trois arbitrages

| Question | Décision | Raison |
|---|---|---|
| Porteur du choix | **champ dédié sur `Mission`**, pas une 4ᵉ valeur de `MissionType` | mesure ci-dessous |
| Éligibilité | **tout titulaire**, structure ou libéral | le modèle CNOMK s'adresse au libéral |
| Sous-choix du CDD | **terme précis / sans terme précis** | vocabulaire des deux modèles d'ordre |

**La mesure qui a tranché le premier point.** La section 217 avait refusé d'ajouter `SALARIE` à
`MissionType` en invoquant le risque de compilation silencieuse. Chiffré le 23/09 : **45 fichiers**
touchent cet enum, **47 comparaisons littérales**, et seulement **2 `Record<MissionType, …>`**. Une
quatrième valeur n'aurait donc cassé la compilation que sur **2 sites sur 47** ; les 45 autres
auraient traité un salariat comme « autre chose », et un contrat de travail serait ressorti en
collaboration libérale par un `else` final. Le refus de 217 tient, et il est maintenant chiffré.

**Le deuxième point corrige un défaut, pas une contrainte.** Le modèle CNOMK transcrit la veille
s'ouvre sur « Afin de pourvoir à son remplacement temporaire, le masseur-kinésithérapeute
**LIBÉRAL** a la possibilité de conclure un CDD ». Exiger `STRUCTURE` rendait ce gabarit
inatteignable par exactement ceux à qui il s'adresse.

**Le troisième écarte le vocabulaire de la demande.** « Reconductible » ne figure dans aucun des
deux modèles : leur axe est *terme précis / sans terme précis*, et le renouvellement y est **fixe**
— deux fois, 18 mois. Les libellés à l'écran disent la chose sans le jargon : « Dates fixées,
renouvelable 2 fois » et « Jusqu'au retour de la personne remplacée ».

#### Ce qui a été conservé, et pourquoi

`titulaireKind === STRUCTURE` **reste un repli** dans la route de contrat. Les deux établissements
en base ont publié *avant* cette section, donc avec `estSalariat = false`. Retirer l'ancienne porte
aurait basculé leurs contrats en libéral — sans erreur, sans message, sur des documents signés.

De même, `NATURE_PAR_MISSION` reste le repli des annonces qui ne portent pas de nature déclarée.

#### Le défaut que seule l'exécution pouvait montrer

La contrainte `CHECK` posée en base **ne refusait rien**. Un `INSERT` volontairement incohérent est
passé, et mes deux premiers tests ont rapporté « KO » sans que je comprenne pourquoi.

**En SQL, une contrainte `CHECK` n'échoue que si son expression vaut `FALSE`. À `NULL`, la ligne
est acceptée.** Avec `natureSalariat` à `NULL` :

```
("estSalariat" = true)  AND  (NULL IN ('CDI', …))   →   TRUE AND NULL   →   NULL
FALSE  OR  NULL                                      →   NULL           →   ACCEPTÉE
```

Le cas même que la contrainte devait attraper était le seul qu'elle laissait passer. À la
relecture, la définition paraît juste — c'est la logique trivaluée qui trompe, pas la syntaxe.
Corrigée par un `IS NOT NULL` explicite, et revérifiée sur les **quatre** cas : salarié sans
nature, nature invalide, libéral avec nature, et le cas légitime.

C'est la troisième fois en trois jours qu'une vérification par exécution attrape ce qu'une
relecture validait — après `seuilFranchi()` qui renvoyait toujours 30 (section 255) et
`router.refresh()` sur une page supprimée (section 258).

#### Vérifié

```
écran     quatre cartes · sous-choix des trois natures à la sélection
          « Pour publier, il reste à renseigner : la nature du contrat salarié »
API       POST sans nature        → 422
          POST nature invalide    → 400 (zod)
          POST complet            → 201 · estSalariat=true · natureSalariat=CDD_TERME
                                    missionType dérivé en REMPLACEMENT
base      les quatre cas de la contrainte, après correction
```

L'annonce de test a été créée avec `diffuserSurFacebook: false` — rien n'est parti sur la Page —
puis supprimée, vérifiée à zéro.

### SECTION 262 bis — LE PLANNING LISAIT UN DRAPEAU HÉRITÉ AU LIEU DE LE DÉRIVER (23/09)

#### Où était vraiment la divergence

Quatre endroits manipulent `isEmployeur`. Trois le **dérivent** de `titulaireKind` :

| Endroit | Calcul |
|---|---|
| `lib/auth.ts` (session) | `isEmployeur ?? false \|\| titulaireKind === "STRUCTURE"` |
| `missions/create` | `session.isEmployeur \|\| titulaireKind === "STRUCTURE"` |
| `api/profiles/[id]` | écrit `isEmployeur: titulaireKind === "STRUCTURE"` à chaque mise à jour |
| **`planning/page.tsx`** | **lisait la colonne telle quelle** |

Un établissement dont la colonne héritée était restée à `false` recevait donc un Planning au
vocabulaire **libéral** — « créer une annonce » au lieu de « ouvrir un poste », type de poste par
défaut `TITULAIRE` au lieu d'`ASSISTANT` — pendant que ses contrats partaient bien en contrat de
travail. `PlanningBoard` affirmait pourtant l'équivalence dans son propre commentaire,
« `isEmployeur` ⇔ `titulaireKind === STRUCTURE` », sans que rien ne la garantisse en amont.

#### Le correctif retenu, et celui qui a été écarté

| | Décision |
|---|---|
| **Retenu** | Corriger la **source** : `planning/page.tsx` dérive comme les trois autres. Un seul endroit, aucune donnée publiée touchée, et cela protège tout futur établissement créé sans le drapeau. |
| **Retenu** | Aligner la colonne héritée du profil Beauperthuy — **une ligne**. C'est déjà ce que fait `/api/profiles` à chaque mise à jour de `titulaireKind` ; la valeur était simplement antérieure à cette règle. |
| **Écarté** | Migrer ses annonces publiées vers `estSalariat = true`. Son annonce active porte **8 swipes**, et la route de contrat la traite déjà correctement par le repli `STRUCTURE` conservé en section 262. Réécrire une annonce publiée pour un résultat identique, c'est du risque sans gain. |

Le troisième point mérite d'être retenu comme règle : **un correctif qui ne change rien au résultat
mais réécrit des données vivantes n'est pas un correctif.**

#### Vérifié à l'écran, sur les deux branches

Le cas ne pouvait pas se vérifier sur un compte réel sans consulter les données privées d'un
établissement. Un profil de test jetable a donc reproduit exactement la configuration —
`titulaireKind: STRUCTURE` **et** `isEmployeur: false` en base :

```
structure, colonne héritée à false   vocabulaire employeur rendu · vocabulaire libéral absent
cabinet libéral (compte de JC)       vocabulaire libéral conservé · aucune régression
```

Profil de test supprimé, vérifié à zéro. Les deux structures réelles portent désormais
`isEmployeur: true`, cohérent avec leur `titulaireKind`.

#### Une nuance de méthode sur la session

La session **re-dérive** `isEmployeur` à chaque lecture (`lib/auth.ts`). Un jeton forgé portant
`false` ressort donc à `true` : le test ne pouvait pas passer par là. C'est la **colonne en base**
que le Planning lisait, et c'est elle qu'il fallait mettre à `false` sur le profil de test pour
que la branche fautive soit réellement exercée.

### SECTION 261 — LE CDD SALARIÉ KINÉ, ET LES QUATRE GABARITS COMPLETS (23/09)

Dernier des quatre. Transcription du modèle CNOMK du **28 mars 2023** — 12 pages, 127 champs
AcroForm, 20 articles. Le bloquant du 8 septembre est entièrement levé.

#### Je n'ai pas écrit avant d'avoir la source

Le modèle n'était **nulle part sur le disque** : ni dépôt, ni téléchargements, ni Bureau, ni
Documents. J'avais pourtant des notes précises du 28/08 sur ce document — nombre de champs, cinq
clauses essentielles dont deux propres au remplacement. **Des notes sur un contrat ne sont pas le
contrat.** En transcrire les clauses de mémoire aurait produit un document qui *ressemble* au
modèle de l'Ordre tout en portant sa référence en sous-titre — exactement ce que l'avertissement
du CDI kiné existe pour éviter.

Deux tentatives de récupération par le site de l'Ordre ont échoué (pages tronquées pour l'outil de
lecture). J'ai arrêté et demandé le fichier plutôt que d'insister ou de contourner.

#### Ce modèle n'est pas une variante des deux infirmiers

| | Infirmiers (CNOI) | Kiné (CNOMK) |
|---|---|---|
| Articles | 21-22 | **20** |
| Clause véhicule | art. 9, deux branches | **aucune** — indemnité kilométrique inconditionnelle (art. 7) |
| Non-concurrence | droit du travail, durée négociée | **R.4321-130 CSP, deux ans fixés par le code** |
| Indemnité de violation | en euros | **en mois de rémunération brute** |
| Fin sans terme précis | à l'extinction du motif | **au retour du remplacé** |

#### La durée de non-concurrence ne se saisit pas, et c'est délibéré

Chez l'infirmier, la clause relève du seul droit du travail : durée et zone se négocient. Ici elle
découle de l'article **R.4321-130** — le kiné qui a remplacé un confrère pendant au moins trois
mois ne doit pas s'installer en concurrence directe pendant **deux ans**. Le gabarit l'imprime en
toutes lettres et n'expose pas le champ : l'ouvrir à la saisie aurait laissé croire qu'on peut en
négocier une autre.

Même raisonnement pour l'indemnité de violation : elle s'exprime en **mois de rémunération brute**.
Réutiliser le champ en euros du modèle infirmier aurait changé la clause.

#### Les deux articles 5

Le modèle publie **deux versions** de l'article 5 — « pour un CDD à temps complet » et « pour un
CDD à temps partiel » — aux clauses distinctes : délai de prévenance, heures complémentaires,
majorations 10 / 25 %. Le gabarit en rend **une**, choisie par l'union `TempsDeTravail`.

Rendre les deux, comme le fait le PDF de l'Ordre qu'on remplit à la main, produirait un contrat
signé portant **deux régimes horaires contradictoires**.

#### Vérifié par rendu réel, deux jeux opposés

```
jeu 1   terme précis · temps complet · avec essai
        5 pages · articles 2 à 20 tous présents · clause des 35 heures
        R.4321-130 et durée de deux ans · motif d'absence · « en deux exemplaires »
        ABSENTS : temps partiel, heures complémentaires, clause véhicule, vocabulaire infirmier

jeu 2   sans terme · temps partiel · sans essai
        fin « au retour du remplacé » · absence d'essai énoncée
        majorations 10 / 25 % · répartition horaire
        ABSENTS : date de fin, clause des 35 heures
```

⚠️ **Une sonde a d'abord annoncé `R.4321-130` absent.** Elle cherchait « R. » avec une espace, là
où le gabarit écrit `R.4321-130` — la forme déjà employée dans `lib/professions.ts`. Défaut de
sonde, pas de document. C'est la deuxième fois en deux jours qu'un instrument accuse une pièce
saine ; la leçon de la section 259 tient toujours.

#### Les quatre gabarits salariés

| Gabarit | Source | Statut |
|---|---|---|
| CDI kiné | **aucune** — composé | avertissement imprimé en tête |
| CDD kiné | CNOMK 28/03/2023 | transcription |
| CDI infirmier | CNOI 03/06/2025 | transcription |
| CDD infirmier | CNOI 03/06/2025 | transcription |

Le refus explicite de la route subsiste pour tout identifiant inconnu : un gabarit ajouté sans
branchement doit se voir, plutôt que de retomber sur un autre document.

**Aucun des trois nouveaux ne peut encore être déclenché** : les 64 profils en base sont tous
`KINESITHERAPEUTE`, et le CDD kiné suppose en outre un employeur `STRUCTURE`. Pour les infirmiers,
c'est la phase 2 qui commande — arbitrage toujours en attente depuis le 21/08.

### SECTION 260 — LE CDI SALARIÉ INFIRMIER, ET UNE RÈGLE DE FACTORISATION SUSPENDUE (23/09)

Deuxième des trois gabarits débloqués par les arbitrages de la section 257. 21 articles — un de
moins que le CDD, qui porte en plus l'indemnité de précarité ; rupture et transmission à l'Ordre y
sont donc numérotées 20 et 21, contre 21 et 22.

#### La méthode : differ les sources, pas les relire

Plutôt que de relire 20 000 caractères et de comparer de tête, les deux `.docx` « à remplir » ont
été **diffés**. Le diff isole six écarts de fond — et c'est lui, pas la lecture, qui a montré que
des articles d'apparence identique diffèrent en réalité.

| Article | Écart |
|---|---|
| 3 | durée indéterminée, une seule branche |
| 4 | renouvellement par L.1221-21, là où le CDD passe par un avenant |
| 9 | le CDI ajoute « (carte grise, assurance du véhicule …) » |
| 12 | reformulation — « de par l'exercice », « ces renseignements » |
| 14 | congés « au moins deux mois à l'avance » contre « dans un délai raisonnable » |
| fin | bloc « Fait à … en trois exemplaires », absent du CDD |

#### La règle de factorisation, suspendue et pourquoi

Les deux modèles partagent environ **90 %** de leur texte. Ce dépôt factorise d'ordinaire bien
moins que ça — la section 258 vient encore d'extraire une expression écrite trois fois. Ici la
règle ne s'applique pas, et le raisonnement mérite d'être écrit parce qu'il vaudra pour les
prochains gabarits :

**Factoriser du code qui se répète évite les divergences. Factoriser deux CONTRATS qui se
ressemblent en fabrique une — celle entre le gabarit et sa source.**

Partager ce texte imposerait de paramétrer chacun des six écarts, et surtout : une retouche future
au texte « commun » modifierait **en silence** deux transcriptions de deux documents officiels
distincts, que le CNOI peut faire évoluer séparément. Le risque n'est pas la duplication, c'est la
dérive par rapport à un modèle signé.

**Le type, lui, est partagé** : `ContractDataSalarieInfirmier` sert aux deux. Ce sont les mêmes
données — seule `nature` bascule, et l'indemnité de précarité vaut `null` en CDI. La duplication
est celle du TEXTE, pas de la structure.

#### Vérifié par rendu réel

```
CDI   articles 2 à 21 tous présents · durée indéterminée · L.1221-21 · carte grise
      usage hors horaires · congés à deux mois · rupture en 20 · transmission en 21
      bloc de clôture présent
      ABSENTS : précarité, article 22, vocabulaire CDD, consigne de remplissage

CDD   re-rendu APRÈS le renommage du type qu'il partage désormais :
      articles 2 à 22 intacts · précarité toujours là · article 14 inchangé
      pas de bloc de clôture CDI
```

Le second bloc est une vérification de **non-régression**, pas une redite : renommer un type que
deux gabarits partagent est exactement le genre de changement qu'un build vert laisse passer sans
rien dire du rendu.

#### Ce qui reste

**CDD kiné** — dernier gabarit non écrit, et le seul des trois adossé à un modèle-type du CNOMK
(28/03/2023). Comme le CDD infirmier, il ne pourra pas être déclenché tant que la phase 2 n'est pas
ouverte : les 64 profils en base sont tous `KINESITHERAPEUTE`, et le gabarit kiné salarié existant
(CDI composé) couvre déjà leur cas de CDI.

### SECTION 259 — LE CDD SALARIÉ INFIRMIER, TRANSCRIT (23/09)

Premier des trois gabarits salariés débloqués par les arbitrages de la section 257. 22 articles,
transcrits un à un.

#### Transcription, pas composition — et la différence s'imprime

Le CDI kiné porte un avertissement « document composé » parce qu'aucun modèle-type ne le couvre.
**Celui-ci suit un modèle-type officiel du CNOI.** Il ne porte donc pas cet avertissement, et
`composeSansModele` reste absent de son entrée au registre : le mettre partout l'aurait vidé de
sens là où il est mérité.

**La source a changé, et c'est ce qui rendait la transcription possible.** Le 28/08, seules les
versions *commentées* étaient disponibles — commentaire pesant trois à quatre fois le contrat, avec
le risque nommé alors : transcrire un commentaire comme une clause. Le `.docx` **« à remplir »**
lève la réserve : texte contractuel seul, 161 paragraphes, 20 387 caractères.

#### Les arbitrages du 22/09, appliqués

| Article | Décision | Rendu |
|---|---|---|
| 9 | véhicule : les deux branches | union `PERSONNEL \| EMPLOYEUR` — un booléen plus des champs optionnels aurait laissé produire un contrat mettant un véhicule à disposition **sans le désigner** |
| 11 | formulation large | « exercer sa profession pour son propre compte ou pour le compte d'autrui » |
| 11 | zone | rayon en kilomètres, comme tous les contrats libéraux du produit |
| 4 | période d'essai absente | l'article est **toujours rendu** et énonce son absence |

Même parti pris pour l'article 11, que l'Ordre marque lui aussi « facultative » : `dureeMois` à 0
signifie clause écartée, et le contrat **le dit** au lieu de se taire.

#### Deux écarts de données, portés par une extension du socle

`ContractDataSalarie` ne bouge pas ; `ContractDataSalarieInfirmierCdd` l'étend.

- **Le préavis se compte en MOIS.** Le socle porte `preavisJours` parce que le CDI kiné, composé,
  s'exprimait en jours. Transcrire un modèle officiel en changeant son unité, c'est déjà le
  réécrire.
- **L'article 11 exige trois données de plus** — mois de référence, dommages-intérêts forfaitaires,
  délai de renonciation — que le CDI kiné n'imprime pas. Les ajouter au socle en aurait fait du
  poids mort que le gabarit kiné devrait fournir sans l'utiliser.

#### Vérifié par rendu réel, deux jeux opposés

Un seul jeu de données ne montre jamais les branches qu'il n'emprunte pas. Texte extrait au
`pdftotext`, pas au jugé :

```
jeu 1   CDD à terme · essai · non-concurrence · véhicule employeur
        7 pages · articles 2 à 22 TOUS présents · formulation large rendue
        branche « s'installer en libéral » ABSENTE
        aucune consigne de remplissage du modèle (« barrer la mention inutile »,
        « clause facultative ») · aucun vocabulaire kiné

jeu 2   CDD sans terme · sans essai · sans non-concurrence · véhicule personnel
        durée minimale et extinction du motif rendues
        les deux absences ÉNONCÉES · assurance à la charge du salarié
        ni date de fin, ni contrepartie, ni véhicule employeur
```

⚠️ **Une sonde de vérification a d'abord tout rendu faux.** Mon premier extracteur de texte PDF a
rendu zéro caractère, et affichait donc « KO » sur les douze contrôles. Les défauts étaient dans la
sonde, pas dans le document — `pdftotext` a ensuite extrait 21 205 caractères et tout validé. Une
batterie de contrôles qui échoue *entièrement* accuse l'instrument avant la pièce.

#### Ce qui reste

**Ce gabarit ne peut pas encore être déclenché par un utilisateur** : les 64 profils en base sont
tous `KINESITHERAPEUTE`. C'est attendu — la phase 2 infirmier n'est pas ouverte, et l'arbitrage
« quelle profession en phase 2 » est toujours en attente côté marketing.

Restent **CDI infirmier** (même ossature, articles 8, 13 subdivisé et 21 en plus) et **CDD kiné**
(le seul des trois adossé à un modèle-type CNOMK, celui du 28/03/2023).

### SECTION 258 — ANNULER LA MISE EN RELATION DEPUIS LE CHAT (22/09)

Demandé le 21/09, captures à l'appui : l'écran de chat n'offrait que « Envoyer un contrat » et
l'envoi de message. Quand la discussion ne mène à rien, il fallait sortir de l'écran, retrouver la
fiche dans « Vos choix » et s'y désengager — c'est-à-dire connaître un chemin que rien n'indique.

#### Il manquait une porte, pas un moteur

La lecture préalable a montré que `DELETE /api/match/[matchId]` traitait **déjà** toutes les
conséquences :

| Conséquence | Déjà implémentée |
|---|---|
| Swipes réciproques supprimés → les deux peuvent se re-choisir plus tard | oui, et commenté comme voulu |
| Match supprimé, messages en cascade, notes → `null` | oui |
| Missions remises en `RECHERCHE`, `matchedName` effacé | oui |
| Poste assistant détaché | oui |
| Trace `MATCH_CANCELLED` écrite **avant** la suppression | oui |
| Email « mise en relation annulée » à l'autre partie | oui |

**Sur « un contrat signé des deux côtés est figé »** : la route ne l'interdit pas, elle l'encadre —
403 sans `?force=true`. La règle du document figé concerne le **PDF déjà signé** ; l'annulation met
fin à la relation *pour la suite*. Les deux coexistent sans se contredire.

#### Trois arbitrages

| Question | Décision de JC |
|---|---|
| Contrat signé des deux côtés | **Refus ici**, avec le motif affiché. Le Planning et les Disponibilités gardent leur `?force=true` ; annuler un contrat signé depuis une fenêtre de discussion est trop facile. Le bouton reste **visible** et dit pourquoi — un levier qui disparaît sans explication laisse chercher une option qui existe ailleurs. |
| Notification à l'autre partie | **In-app, pour toutes les annulations.** Posée dans la route partagée. |
| Placement | **En-tête, discret**, loin de la zone de saisie : une action irréversible ne voisine pas le bouton d'envoi. |

Le second point comble un manque antérieur à cette demande : l'annulation ne partait qu'en
**email**, alors que la section 155 a posé des notifications in-app pour quatre autres
déclencheurs. Quelqu'un qui revenait dans l'application trouvait une conversation disparue sans un
mot — et l'email dépend d'un opt-in qui peut être à faux. La notification ne pointe pas vers le
match, qui vient d'être supprimé : elle renvoie vers `/matches`, qui existe toujours.

#### Une règle qui commandait un refus, écrite trois fois

`missionA?.briqueStatus === "CONFIRME" || missionB?.briqueStatus === "CONFIRME"` existait à
l'identique dans la route d'annulation, dans le fil « Vos choix » et dans la trace — et deux
appelants de plus arrivaient avec ce bouton. Extraite dans `lib/matchEtat.ts`.

Ce n'est pas une préférence de style : **cette expression décide si une annulation part ou non**.
En cinq exemplaires, il aurait suffi qu'un seul oublie l'un des deux côtés pour qu'un écran
autorise ce qu'un autre interdit, sur le même match. `trace.ts` la réutilise sans élargir sa
portée — il garde son `signatures === 2 ||` en plus, parce que deux signatures suffisent même si
le `briqueStatus` n'a pas suivi.

Second point technique : `createNotification` est **attendue** dans cette route, contrairement à
son usage habituel. Ailleurs un traitement la suit ; ici la route rend la main juste après, et une
écriture flottante peut être coupée net quand la fonction serverless gèle. Elle n'échoue jamais —
l'attendre ne coûte qu'un aller-retour et supprime la course.

#### Vérifié à l'écran, les deux branches

```
match non confirmé   bouton actif · modale nommant les trois conséquences
contrat signé        bouton grisé · « …reste possible depuis le Planning »
DELETE sans force    403 « Contrat confirmé — annulation impossible »
```

#### Le parcours complet, exercé sur un couple de test (22/09)

Les trois matchs en base appartiennent à des personnes réelles — confirmer aurait détruit leur
conversation. Un couple de test a donc été créé sur décision de JC : deux profils, deux annonces
**`isActive: false`** pour ne pas les exposer au fil, swipes réciproques, match, message.

Vérifié après annulation depuis le chat :

```
match supprimé          oui
messages supprimés      oui (cascade)
swipes supprimés        oui  → les deux peuvent se re-choisir
missions en RECHERCHE   oui, matchedName effacé
notification in-app     « Une mise en relation a été annulée » → /matches
trace MATCH_CANCELLED   1
```

Données de test **entièrement supprimées**, vérifié à zéro sur les cinq tables. Le compte de test
préexistant est intact.

#### Un défaut que seule l'exécution pouvait montrer

Le premier passage s'est terminé sur **« Page introuvable »**. `onCancelled` déclenchait
`router.refresh()` — or `/match/[id]` décrit un match qui vient d'être supprimé, donc le
rafraîchissement tombait sur une 404. À la relecture, le code paraît juste : on rafraîchit après
une mutation, c'est le réflexe correct partout ailleurs.

Finir un geste délibéré par une erreur est une mauvaise fin de parcours. On navigue désormais vers
`/matches`, qui existe toujours et reflète l'annulation ; depuis `/matches`, c'est un
rafraîchissement. Rejoué sur un second match de test : on atterrit sur « Mes mises en relation ».

### SECTION 257 — LES ARBITRAGES DU CONTRAT SALARIÉ, TRANCHÉS (22/09)

Bloquant depuis le 8 septembre : trois gabarits salariés sur quatre ne sont pas écrits — **CDD
kiné, CDI et CDD infirmier** — et leur transcription attendait des décisions que je ne pouvais pas
prendre. Relevées le 28/08 par marqueurs structurels sur les modèles du CNOI : six branches `ou`
dans le CDI, six dans le CDD dont cinq identiques.

#### Deux des six n'étaient déjà plus des questions

Confronter la liste au code avant de la soumettre a supprimé un tiers du travail :

| # | Article | Branche du modèle | État avant arbitrage |
|---|---|---|---|
| 1 | Préambule | employeur personne physique **ou** société | **tranché** — `ContractParty.isStructure` bascule SIRET au lieu de RPPS/Ordre |
| 2 | Art. 4 | période d'essai incluse **ou** non | **tranché** — `periodeEssaiMois: number \| null` |
| 3 | Art. 9 | véhicule personnel **ou** fourni par l'employeur | absent du type |
| 4 | Art. 9 | si fourni : usage strictement professionnel **ou** aussi hors horaires | absent du type |
| 5 | Art. 11 | interdiction de **s'installer** ou d'**exercer pour son compte ou celui d'autrui** | formulation non portée par le type |
| 6 | Art. 11 | zone : **rayon en km** ou **liste de communes** | seul `rayonKm` modélisé — par défaut, jamais arbitré |

Le septième choix, propre au CDD — *terme précis* ou *sans terme précis* — était déjà structurel
(`NatureSalariat`). Côté CDD kiné, les branches propres (temps complet/partiel, répartition
horaire) le sont aussi, `PARTIEL` **exigeant** la répartition sous peine de requalification.

#### Ce que JC a tranché le 22/09

| # | Décision |
|---|---|
| 3-4 | **Les deux branches, au choix à la saisie.** Le véhicule est une clause du modèle CNOI ; l'omettre priverait les deux gabarits infirmiers d'un article que leur ordre prévoit. |
| 5 | **« exercer pour son compte ou pour le compte d'autrui »** — formulation large, qui couvre l'installation libérale *et* le salariat chez un concurrent. |
| 6 | **Rayon en kilomètres**, comme les contrats libéraux. Un seul vocabulaire de zone dans tout le produit. |
| 2 | **L'article 4 écarte expressément la période d'essai** quand il n'y en a pas. Lève la réserve « rédaction à confirmer » du 31/08. |

#### Trois décisions sur quatre décrivaient déjà le gabarit livré

Vérifié dans `template-kine-salariat-cdi.tsx` avant de rien changer :

```
art. 4   « Les parties ne conviennent d'aucune période d'essai. L'engagement est
           définitif dès la prise d'effet du contrat. »                          → conforme
art. 16  « …exercer sa profession pour son propre compte ou pour le compte
           d'autrui… »                                                            → conforme
art. 16  « …dans un rayon de {rayonKm} kilomètres autour du cabinet. »            → conforme
```

**Aucune ligne de code n'a changé.** Le seul arbitrage qui crée du travail est le véhicule (3-4),
et il ne concerne que deux gabarits qui n'existent pas encore. Les décisions ne sont donc pas
matérialisées dans le type tout de suite : ajouter des champs `vehicule` que rien ne rend
produirait exactement le levier dormant que ce dépôt combat. Ils arriveront avec les gabarits.

#### Ce qui reste, et son ordre

Les trois transcriptions sont désormais **débloquées**. Ordre proposé, du plus utile au moins :
CDD infirmier (deux établissements réels en base, Hôpital Beauperthuy et Clinique l'Espérance),
CDI infirmier, puis CDD kiné. La mention « validation par un avocat indispensable avant signature »
reste imprimée en tête de chaque document — ces arbitrages portent sur ce que le gabarit propose,
pas sur la validité juridique de ce qu'il produit.

### SECTION 256 — LE FIL ÉCARTAIT LES CANDIDATS QUE SON PROPRE BARÈME AURAIT NOTÉS (21/09)

Trouvé en mesurant l'entonnoir complet, à la demande de JC : 60 comptes, 47 annonces actives,
8 mises en relation.

#### La mesure d'abord, parce qu'elle a déplacé la question

| Question | Réponse mesurée |
|---|---|
| Annonces actives jamais swipées | **3 sur 47** (6 %) — la visibilité n'est pas le goulot |
| Décisions « Intéressé » | 70 RIGHT sur 425 — **16 %** |
| Réciprocité des RIGHT | 13 sur 70 — **19 %** |
| RIGHT émis par quelqu'un **sans annonce active** | **45 %** des non-réciproques |

Décomposition des swipes RIGHT restés sans réponse :

```
swipeur sans annonce active        45 %   réciprocité IMPOSSIBLE
dates incompatibles                12 %   invisible dès que le cabinet filtre
cible sans dates (filtre inactif)  33 %   visible — vraie non-réponse
dates compatibles, pas de réponse  10 %   visible — vraie non-réponse
```

**57 % de l'intérêt exprimé ne pouvait mécaniquement pas aboutir.** Le produit ne souffre pas d'un
manque d'attention : il perd celle qu'il reçoit.

#### Le défaut : une exclusion, là où le produit sait dégrader

Quand un cabinet cible une de ses annonces, `/api/feed` appliquait un chevauchement strict :

```ts
startDate: { lte: besoin.endDate }   ET   endDate: { gte: besoin.startDate }
```

Un candidat décalé d'un jour **disparaissait** — pas classé plus bas, absent de la requête. Et
parce qu'une comparaison SQL sur `NULL` est fausse, **tout candidat sans date de fin était écarté
d'office** : précisément les disponibilités long terme, que cherchent 13 des 25 annonces cabinet
(10 assistanat + 3 collaboration) face à 6 disponibilités qui en offrent.

```
sur les 11 annonces cabinet à deux bornes
3,7 candidats visibles sur 22 en moyenne · 18,3 écartés
dont 6 écartés dans TOUS les cas, faute de date de fin
une annonce n'en voyait aucun
```

**L'erreur de conception se nomme.** `scoreDates` sait déjà dégrader : il applique la souplesse
déclarée des deux parties (`dateFlexibility`), retombe sur `minMonths` quand les dates manquent,
rend un neutre quand on ne sait rien. Le filtre, placé **juste devant lui**, était plus grossier
que lui. *On ne filtre pas plus dur qu'on ne note.*

Au passage : `dateFlexibility` est renseigné chez 11 candidats sur 22 — le produit demandait une
marge de souplesse, l'affichait, puis l'ignorait au moment de filtrer.

#### L'invariant retenu

Le filtre ne doit retirer **que** des candidats auxquels `scoreDates` donnerait 0. Avec deux
périodes bornées, ce score est non nul si et seulement si :

```
candidat.fin >= besoin.début - tolérance   ET   candidat.début <= besoin.fin + tolérance
```

La tolérance est la plus généreuse déclarable (30 j) : une requête SQL ne peut pas lire la
souplesse de chaque candidat, et prendre le maximum garantit qu'on n'écarte personne de notable.
Les dates absentes ne sont plus une exclusion mais un cas que le barème sait traiter.

L'échelle de souplesse déménage de `deepseek.ts` vers `compatibilite.ts`. Elle n'était écrite qu'à
un seul endroit — et c'est exactement pour cela que le fil a pu filtrer plus dur que le score ne
notait. Deux règles de dates dans un produit qui met en relation **sur des dates**, c'est la
divergence la plus chère possible.

#### Vérifié sur le même chemin de code

La vraie route exécutée via le harnais (esbuild, `@/lib/auth` stubbée), la version d'avant
rebundlée depuis `HEAD` — pas une réimplémentation du filtre :

```
cabinet                      avant  après   dont sans date de fin
Cabinet la Palmeraie             1      6            0 → 4
Hôpital Beauperthuy              2      6            0 → 4
CABINET DE KINÉSITHÉRAPIE        0      6            0 → 4
Atelier souffle et santé         1      7            0 → 4
guillout henry                   1      8            0 → 4
```

Sur les 11 annonces à deux bornes : **4,5 → 13,3 candidats visibles**, et plus aucune annonce ne
voit zéro candidat.

Le compte de JC ne pouvait pas servir à cette vérification : il a déjà swipé les 8 candidats, son
fil renvoie `[]` quoi qu'on filtre. C'est ce qui a imposé le harnais plutôt qu'un test à l'écran.

#### Ce que cette section NE corrige pas

Les deux autres pertes mesurées restent ouvertes, et elles sont plus grosses que celle-ci :

- **45 % de l'intérêt vient de gens sans annonce publiée** — réciprocité impossible par
  construction. Le report du signal (section 251) en traite la notification, pas la cause.
- **Le vivier long terme manque** : 13 annonces cherchent de l'assistanat ou de la collaboration,
  6 disponibilités en offrent, et 3 profils Assistant sur 7 seulement ont publié.

Et un patron qui mérite d'être regardé plutôt que commenté : **les 4 mises en relation confirmées
se sont toutes faites en moins de 24 h** après publication. Celles qui ont traîné (1,9 à 14,9
jours) sont restées en attente ou ont été déclinées.

### SECTION 255 — L'EXPIRATION DU JETON FACEBOOK NE SERA PLUS SILENCIEUSE (21/09)

Point n°2 de l'audit, ouvert depuis le 6 septembre. `publierSurLaPage` journalise un refus et rend
la main — conduite correcte pour une publication en cours, puisqu'un Facebook en panne ne doit pas
transformer une publication Soignect réussie en erreur à l'écran. Mais **personne ne lit les
journaux d'une fonction qui n'échoue jamais bruyamment** : la diffusion se serait arrêtée un matin,
et on l'aurait découvert en constatant l'absence de posts.

#### L'échéance, vérifiée et non répétée

L'audit annonçait « expire en novembre ». C'était à établir : un jeton de Page dérivé d'un jeton
utilisateur longue durée peut être **permanent** — Graph renvoie alors `expires_at: 0`, et ce qui
expire est `data_access_expires_at`, fenêtre de 90 jours qui coupe l'accès aux données sans
invalider le jeton. Les deux échéances n'appellent pas le même geste.

Mesuré en production le 21/09, via `debug_token` :

```
jeton valide
échéance du jeton        5 novembre 2026     → 45 jours
accès aux données        5 décembre 2026
```

L'audit avait donc raison, et pour la bonne raison : c'est bien le jeton lui-même qui tombe, le
5 novembre. La première alerte partira au seuil de 30 jours, soit le **6 octobre**.

#### Trois pièces, et ce que chacune répond

| Pièce | Question à laquelle elle répond |
|---|---|
| `etatJetonPage()` | quand est-ce que ça casse ? |
| Alerte email (30/14/7/3/1 j) | me prévenir avant, sans que j'aie à y penser |
| Encart sur `/admin/diffusion` | est-ce que ça marche **en ce moment** ? |

`debug_token` est le seul point d'accès qui donne une échéance. Un essai de publication dirait
« ça marche aujourd'hui » — précisément l'information inutile ici. Repli prévu s'il refuse (il
attend parfois un jeton d'application) : on vérifie que le jeton répond, et on l'affiche sans
prétendre connaître la date. **Une échéance inventée serait pire qu'aucune échéance.**

**Une alerte par seuil, pas une par jour.** Prévenir tous les matins pendant un mois produirait un
message qu'on apprend à ignorer — c'est-à-dire le silence qu'on corrige, avec du bruit en plus.
Déduplication par `TraceEvent`, sans migration, et **la trace est écrite APRÈS l'envoi** : écrite
avant, un échec d'email marquerait un seuil comme prévenu alors que personne n'a rien reçu, et ce
seuil-là ne reviendrait jamais.

#### Greffé sur un cron existant, et c'est une contrainte d'hébergement

Le plan Vercel est **Hobby** : deux tâches planifiées au maximum, et les deux sont prises. Pire, un
cron surnuméraire ou infra-journalier dans `vercel.json` ne lève pas d'erreur mais **bloque
silencieusement tous les builds** — la production a déjà gelé pour cette raison. La surveillance
s'exécute donc à la fin de `publication-reminders`, sous sa propre clé de réponse, avec une
fonction qui ne jette jamais : une surveillance qui tombe ne doit pas emporter les rappels.

#### Le défaut trouvé en testant les bornes

`seuilFranchi()` utilisait `find()` sur un tableau **décroissant** `[30, 14, 7, 3, 1]` : pour toute
valeur ≤ 30, il renvoyait **toujours 30**. Une fois le seuil 30 signalé, la déduplication aurait
éteint les alertes à 14, 7, 3 et 1 jour — **le dispositif se serait tu au moment précis où il
devait crier**, reproduisant la panne silencieuse qu'il est fait pour supprimer.

Trouvé en déroulant les bornes une à une, pas en relisant le code : à la lecture, la ligne paraît
juste. Corrigé (plus petit seuil au-dessus des jours restants) et vérifié sur 18 cas — 120, 45, 31,
30, 20, 15, 14, 10, 8, 7, 5, 4, 3, 2, 1, 0, −4, `null`.

#### Une vérification de déploiement qui n'en était pas une

J'ai sondé quatorze fois `/api/cron/publication-reminders?simulation=1` en cherchant la clé
`jetonFacebook` dans la réponse, et conclu quatorze fois « pas encore déployé ». La route est
protégée par `CRON_SECRET` : je lisais un `401 {"error":"Interdit"}` à chaque essai. Le déploiement
était passé depuis longtemps. **Même erreur de méthode qu'au 10/09** — sonder un signal qui ne
répond pas à la question posée. Le bon sondage était l'écran lui-même, qui portait la réponse.

### SECTION 234 — PUBLICATION AUTOMATIQUE SUR LA PAGE FACEBOOK (06/09)

#### Le jeton ne vit que dans l'environnement

`process.env.FACEBOOK_PAGE_ACCESS_TOKEN`, jamais en dur : c'est un jeton de Page à longue durée
qui autorise à publier au nom de la marque. Écrit dans le dépôt, il partirait avec le premier
`git clone`. Son absence n'est pas une panne mais une fonctionnalité non configurée — c'est
l'état normal en développement, et le module le dit sans bruit d'erreur.

#### Aucune image envoyée — et c'est délibéré

On poste un **lien**. Facebook va chercher lui-même la prévisualisation sur `/annonce/[id]`, qui
porte déjà son bloc `openGraph` et son image générée (section 158, retouchée en 220). Joindre une
image au post créerait une **seconde source de vérité** pour la même carte : celle du post et
celle de la page divergeraient au premier changement de gabarit.

Conséquence directe sur le périmètre : l'image de partage n'existe que pour `isActive` +
`RECHERCHE`. On ne poste donc que ces cas — une absence produirait un lien sans prévisualisation
et un post intitulé « Congés ».

#### Deux régimes, et c'est le vrai sujet

| | Diffusion |
|---|---|
| **Cabinet** | automatique |
| **Candidat** | sur **choix explicite**, case cochée par défaut mais visible et décochable |

Une offre publiée par un cabinet **est faite pour circuler**, et n'expose aucune disponibilité
personnelle. La publication d'un candidat nomme **une personne, ses dates et son secteur** :
la diffuser sur une Page publique est un acte distinct de la publier ici, où le lecteur est un
professionnel connecté.

**Rien dans les CGU ni la politique de confidentialité n'annonce cette diffusion** — vérifié le
06/09. La case existe pour cette raison : à défaut d'une clause, le consentement se demande à
l'endroit et au moment où l'acte a lieu. Cochée par défaut parce qu'une case décochée est un canal
que personne n'active ; visible et explicite parce qu'une diffusion silencieuse serait un réglage
caché.

#### L'échec ne remonte jamais à l'écran

`publierSurLaPage` **ne jette jamais**. La publication sur Soignect est déjà faite quand elle
s'exécute : un jeton expiré ou un Facebook indisponible ne doit pas transformer une publication
réussie en erreur. Appel en *fire-and-forget*, délai borné à 6 s pour qu'un Facebook lent ne
retienne pas notre propre réponse.

Le message d'erreur de Graph est journalisé tel quel : c'est lui qui distingue un jeton expiré
(code 190) d'une panne, et c'est cette distinction qui dira s'il faut agir.

#### Vérifié — les quatre chemins

| Cas | Résultat |
|---|---|
| Jeton absent | `{publie:false, motif:"token-absent"}`, avertissement, aucune exception |
| Jeton expiré (Graph code 190) | `{publie:false, motif:"graph-190"}`, message Graph journalisé |
| Réseau injoignable | `{publie:false, motif:"reseau"}` |
| Succès | `{publie:true, postId:"61593123871262_999"}` |

Appel constaté : `POST https://graph.facebook.com/v21.0/61593123871262/feed`, corps
`{message, link, access_token}`. La case de consentement a été vue à l'écran, cochée par défaut,
avec sa mention complète.

#### Une limite de ma vérification

**Aucun post réel n'a été envoyé sur la Page.** Le jeton n'existe que dans Vercel ; en local
l'appel est ignoré. Les quatre chemins ont été exercés avec un `fetch` intercepté — l'URL, le
corps et le traitement des erreurs sont donc prouvés, mais pas l'acceptation par Facebook ni le
rendu réel de la carte dans le fil.

---

### SECTION 233 — L'ESPACE PARTENAIRE CONSULTE ET REMONTE, IL NE RÈGLE RIEN (05/09)

#### Correction de la section 232, le jour même

La 232 donnait au partenaire le **droit d'écriture** sur les priorités territoriales. Décision de
Jean-Charles quelques heures plus tard : il doit avoir **l'impression d'un espace d'administration**
sans pouvoir régler quoi que ce soit — trois ou quatre indicateurs, et un canal pour faire remonter
des besoins au vrai administrateur.

L'écriture a donc été **retirée**, et `/api/admin/priorites` refermée sur `ADMIN` seul — **y compris
en lecture** : elle expose le nom du client institutionnel et ses dates de revue, qui n'ont pas à
sortir. L'écran partagé `/territoire/priorites` a été supprimé.

#### Ce que l'espace montre

Quatre indicateurs, tous **agrégés** : postes ouverts, praticiens disponibles, mises en relation
confirmées sur 90 jours, communes actuellement priorisées. Plus une répartition **par zone** et la
liste des communes priorisées.

**Aucune donnée nominative ne sort de `lib/statsTerritoire`.** Ce n'est pas une précaution
d'affichage qu'un futur écran pourrait contourner : la fonction ne renvoie que des comptages. Le
regroupement se fait par ZONE et non par commune — une commune isolée à une seule annonce
redeviendrait nominative pour qui connaît le terrain.

Les priorités en vigueur sont montrées **sans nommer l'institution** qui les a déclarées : le
partenaire doit savoir ce qui est déjà priorisé pour ne pas le redemander, pas savoir avec qui la
plateforme travaille. L'exposition signalée en 232 disparaît donc d'elle-même.

#### Le canal de remontée

`DemandePriorite` — nouvelle table, migration manuelle avec RLS activée. Ce **n'est pas** une
`PrioriteTerritoriale` : elle n'a aucun effet sur le feed. Le motif est **obligatoire** (10
caractères minimum) : c'est la seule chose que le partenaire apporte que la plateforme ne sait pas
déjà mesurer.

La route vit dans `/api/territoire/`, **hors de `/api/admin/`** : ce n'est pas une action
d'administration, c'est la seule écriture d'un rôle qui n'administre rien. La ranger avec les
autres aurait brouillé la frontière que ce rôle existe pour tracer.

Côté administrateur, les demandes en attente s'affichent **en tête de l'écran des priorités** — une
file qu'il faut aller chercher n'est jamais traitée. **Retenir une demande n'applique rien** : la
déclaration reste un geste séparé, avec sa relation institutionnelle et sa date de revue.
Enchaîner les deux produirait un levier sans client rattaché, ce que le gating du 19/08 interdit.

#### Vérifié — refus et accès, sur un compte portant réellement le rôle

| | Partenaire | USER |
|---|---|---|
| `GET /api/admin/priorites` | **403** | 403 |
| `POST /api/admin/priorites` | **403** | 403 |
| `PATCH /api/admin/demandes/[id]` | **403** | 403 |
| `GET /api/territoire/demandes` | **200** | 403 |
| `POST /api/territoire/demandes` | **201** | 403 |

À l'écran, session portant le rôle : `/territoire` à **200**, `/admin`, `/admin/priorites` et
`/admin/users` à **307** vers `/annonces`.

Contenu de `/territoire` : les quatre indicateurs et le formulaire présents ; **0 occurrence** de
« CPTS NORD BASSE TERRE », de « @gmail.com », ou de la navigation admin.

#### Non fait

Le compte `urps971@gmail.com` n'existe toujours pas. Le rôle s'attribue depuis `/admin/users`.
Le rapport statistique trimestriel reste hors périmètre.

---

### SECTION 232 — RÔLE PARTENAIRE TERRITORIAL (05/09)

#### Ce que « ADMIN » ouvre vraiment

Recensement avant toute décision : le rôle `ADMIN` donne accès à **13 écrans et 20 routes**.
Entre autres — la liste de tous les comptes, leur **suppression**, le **changement de rôle**,
l'envoi d'**emails de masse**, le barème brut des scores, les notes, les statistiques, et
l'**édition de l'annonce de n'importe quel utilisateur**.

Le donner à un partenaire externe pour qu'il ajuste des priorités de commune serait hors de
proportion. Un seul compte l'a aujourd'hui.

#### Un rôle distinct, pas un ADMIN diminué

`PARTENAIRE_TERRITORIAL` s'ajoute à l'enum `Role` (migration `ALTER TYPE … ADD VALUE`, appliquée
via `prisma db execute` sur `DIRECT_URL`, conformément à l'usage du dépôt). Il ouvre **une seule
chose** : la priorisation territoriale.

#### Pourquoi son écran vit HORS de /admin

`/admin/layout.tsx` protège les 13 écrans **d'un seul contrôle**. Y admettre le partenaire aurait
obligé à ajouter une garde sur chacun des 12 autres — et surtout, **tout écran admin créé ensuite
aurait été ouvert par défaut.**

Le défaut doit rester « refusé ». Le partenaire a donc son propre segment `/territoire`, avec sa
propre garde, et `/admin` n'a pas bougé d'une ligne. L'écran lui-même n'est pas recopié : la page
`/territoire/priorites` **réexporte** celle de `/admin/priorites`, pour que deux formulaires
pilotant le même levier ne divergent jamais.

Côté API, `peutGererPriorites` ne remplace `isAdmin` que dans `/api/admin/priorites` et
`[id]` — les 18 autres routes gardent `isAdmin` intact.

#### Attribution du rôle

L'écran `/admin/users` passait d'un bouton à deux états à un **sélecteur à trois** : un cycle
USER → ADMIN → PARTENAIRE aurait obligé à cliquer deux fois pour revenir en arrière, sans que
l'ordre soit devinable. La route accepte la nouvelle valeur, mais **sa garde reste `ADMIN`** :
un partenaire ne peut ni se promouvoir ni promouvoir quelqu'un.

Une entrée « Priorités territoriales » apparaît dans l'en-tête pour ce rôle — sans elle, la
fonctionnalité n'existerait que pour qui connaît l'URL. Le bouton « Admin » reste réservé à ADMIN.

#### Vérifié — le REFUS autant que l'accès

Compte de test réel portant le rôle, huit routes exercées :

| Route | Partenaire | Admin |
|---|---|---|
| `admin/priorites` | **200** | 200 |
| `admin/users`, `profiles`, `stats`, `relance-publication`, `clients`, `apl`, `ratings` | **403** | 200 |

Un simple `USER` sur `/api/admin/priorites` : **403**.

Au niveau écran, avec une session forgée portant le rôle :

```
/territoire/priorites  -> 200
/admin                 -> 307 vers /annonces
/admin/priorites       -> 307 vers /annonces
/admin/users           -> 307 vers /annonces
/admin/stats           -> 307 vers /annonces
```

Le HTML rendu contient « Espace partenaire » et la liste des relations, et **aucun** marqueur de
navigation admin (`Utilisateurs`, `Statistiques`, `DeepSeek`, `Diffusion` : 0 occurrence).

#### Deux points à connaître

**Le partenaire voit les relations institutionnelles** (nom, date de revue, clôture) — il doit en
choisir une pour déclarer. L'URPS saura donc qu'une relation CPTS existe. C'est une exposition
réelle, assumée faute de pouvoir déclarer sans client.

**Le compte `urps971@gmail.com` n'existe pas encore.** Le rôle est prêt et s'attribue depuis
`/admin/users` une fois le compte créé.

---

### SECTION 231 — MODALE DE PARTAGE À LA PUBLICATION (05/09)

#### Ce qui existait déjà

`ShareActions` — deux actions : « Copier le lien » (toujours) et « Partager… » via
`navigator.share` (si supporté). Déjà présent sur la page publique ET dans le bandeau de
confirmation après publication, mais **replié sous une ligne de texte** : il fallait le remarquer.

Aucun second composant n'a été écrit. La modale a `ShareActions` pour corps, avec une option
`plateformes`. Une seconde implémentation aurait divergé de la première au premier changement —
c'est exactement ce qui est arrivé à `fmtDateUTC`, dupliqué sept fois (section 220).

#### Pourquoi le bouton Facebook revient, alors qu'il avait été retiré

Le fichier documentait son retrait : « le sélecteur natif propose déjà Facebook ». C'est vrai
**sur mobile et seulement si l'application est installée** — la réserve était d'ailleurs écrite
juste en dessous. Sur un ordinateur, `navigator.share` n'existe souvent pas (Firefox de bureau ne
l'implémente pas), et il ne restait alors **aucun** chemin vers Facebook. `sharer.php` couvre ce
cas, sans rien retirer au sélecteur natif.

#### Instagram : pas de bouton, parce qu'aucun n'est possible

Instagram n'expose **aucune** URL de partage de lien — ni équivalent de `sharer.php`, ni de
`wa.me`. Les schémas `instagram-stories://` sont réservés aux applications natives déclarant un
App ID et ne fonctionnent pas depuis une page web.

Un bouton « Instagram » ne pourrait donc que copier le lien en se faisant passer pour autre chose.
On dit ce qui est vrai, et le texte s'adapte à ce qui est réellement disponible :

- partage natif présent → « Passez par *Partager…*, Instagram y figure si l'application est installée » ;
- sinon → « Copiez le lien et collez-le dans votre story ou votre bio ».

#### Le partage quitte le bandeau

Le proposer aux deux endroits l'aurait dilué. Le bandeau garde ce qu'il fait de mieux — confirmer,
donner le lien d'édition — et porte désormais un simple lien « Partager cette annonce → » qui
rouvre la modale. Elle ne bloque rien : « Plus tard » la ferme, ce qui a été publié ne dépend pas
du fait de l'avoir partagé.

#### Vérifié à l'écran

Sur `/annonces?published=1&pid=…`, sans rien publier de réel.

| | |
|---|---|
| Modale à l'ouverture | titre, accroche, Facebook + WhatsApp, note Instagram, Copier + Partager…, « Plus tard » |
| Vocabulaire | « Votre **recherche** est en ligne » pour un candidat — suit l'auteur |
| URL Facebook | `sharer.php?u=…/annonce/<id>` — interceptée, pas supposée |
| URL WhatsApp | `wa.me/?text=<titre> — …/annonce/<id>` |
| Copier le lien | séquence relevée : `Copier le lien → ✓ Lien copié ! → Copier le lien` |
| « Plus tard » puis lien du bandeau | ferme, puis rouvre |

**J'ai failli rapporter un défaut inexistant.** Deux captures montraient « Copier le lien » sans
confirmation — mais elles tombaient hors de la fenêtre de 2 secondes. Il a fallu poser un
enregistreur avant le clic pour voir la séquence réelle. Même erreur de méthode que le
*fire-and-forget* du 02/09 : l'instrument de mesure trop lent, pas le produit en faute.

---

### SECTION 230 — UN COMPTE POUVAIT NE PAS ÊTRE SUPPRIMABLE (05/09)

#### Bien plus large que le symptôme signalé

Le signalement portait sur les cabinets ayant des postes de planning — 5 comptes. Le recensement
donne autre chose : **28 comptes sur 32 (88 %) ne pouvaient pas être supprimés.**

Presque rien ne cascade depuis `Profile`. `Swipe`, `Match`, `Message`, les trois tables de notes et
`CabinetPost` sont toutes en `Restrict` (aucun `onDelete` déclaré). **Un seul swipe donné suffisait**
— et 23 profils sur 32 en ont au moins un. Le défaut n'était pas rare, il était l'état normal.

Les **deux** chemins de suppression — self-service et admin — faisaient le même `user.delete()` nu
et échouaient identiquement en `P2003`. Aucun précédent réutilisable : une fonction partagée a été
écrite, plutôt qu'une seconde copie divergente.

#### Suppression explicite, pas cascade déclarative

Une cascade en base serait plus courte, mais elle ferait la même chose partout — or **deux
relations ne doivent surtout pas être suivies** :

| Relation | Traitement | Pourquoi |
|---|---|---|
| `CabinetPost.linkedUserId` | **détacher** (`null`) | Le poste appartient à un AUTRE cabinet. Effacer le compte de Marion ne doit pas démolir le planning de Jean-Charles. |
| `PrioriteTerritoriale.saisiParId` | **refuser**, en nommant | La priorité appartient à la CPTS, pas à l'administrateur qui l'a saisie. |

Le second est un **blocage assumé** : la colonne n'est pas nullable, on ne peut donc ni détacher ni
garder la trace sans conserver un lien vers une personne effacée. La route répond **409** — pas 500
— avec la liste de ce qu'il faut transférer. Rendre la colonne nullable lèverait ce cas ; c'est une
migration, hors périmètre.

#### Le principe diffère de celui du 03/09

Pour les swipes qui survivaient à un changement de camp, la règle était « désactiver, ne rien
supprimer » : il s'agissait de préserver un historique que **d'autres** lisent. Ici c'est le
**propriétaire** qui demande l'effacement de **ses** données — un droit, pas un nettoyage. On
supprime réellement, traces d'usage comprises : `TraceEvent.profileId` n'a aucune clé étrangère et
survivrait donc en silence en gardant l'identifiant d'une personne effacée.

#### Une convention du dépôt que j'avais enfreinte

La première version utilisait `$transaction(async tx => …)`. Elle a échoué en **P2028** contre le
pooler Supabase : le port 6543 est en mode « transaction » et ne tient pas une transaction
interactive entre deux requêtes. **Les six autres transactions du dépôt utilisent déjà la forme en
tableau** — c'était la convention, et elle suffit ici puisque tous les filtres sont calculés avant.
Seul le rendu à l'exécution l'a montré : le typage passait.

#### Vérifié sur une fixture complète

Cabinet de test doté de tout ce qui bloquait : 1 poste, 1 annonce, 1 swipe donné, 1 swipe reçu,
1 match avec **contrat signé des deux côtés**, 1 message, 1 note reçue, 1 trace, plus **un poste
appartenant à un autre cabinet** et rattaché à lui.

| | |
|---|---|
| Suppression | **200** — `postesDetaches:1, notesCabinet:1, messages:1, matchs:1, swipesDonnes:1, swipesRecus:1, missions:1, postes:1, traces:1` |
| Après | tous les compteurs à **0** |
| Poste de l'autre cabinet | **existe toujours**, `linkedUserId` à `null` |
| L'autre partie du match | **son compte et ses données propres survivent** ; seuls le match et les messages partagés disparaissent |
| Cas de refus (priorités) | **409** avec `["97111 · KINESITHERAPEUTE", "97129 · KINESITHERAPEUTE"]`, compte **intact** |

Données de test supprimées ; aucun compte ni poste `[TEST]` résiduel.

#### Effet de la relance, 20 h après (mesure honnête)

**0 des 18 personnes relancées n'a publié.** Les 5 annonces créées depuis l'envoi viennent de
Jean-Charles (3) et de deux inscriptions du jour (2), qui n'avaient pas reçu la relance. Vingt
heures est court pour conclure — mais le chiffre est celui-là, et il ne dit pour l'instant rien de
positif sur la campagne.

---

### SECTION 229 — RELANCE DES INSCRITS SANS PUBLICATION (04/09)

#### Le trou que les correctifs de la semaine ne bouchaient pas

L'email de bienvenue ne parle qu'au premier jour ; l'avertissement de la pile ne parle qu'à ceux
qui reviennent sur le fil. **Personne ne parlait à celui qui s'inscrit, ne publie rien, et ne
revient jamais.** C'est exactement le profil des 14 candidats sur 19 mesurés le 03/09 — population
qui totalise zéro mise en relation.

#### Conventions reprises du cron existant

`message-reminders` fixait le motif : route `GET /api/cron/…`, protection par `CRON_SECRET`
(en-tête `Authorization` **ou** `?key=`), marquage de la cible **même quand aucun email n'a pu
partir**, réponse `{ ok, … }` chiffrée. Tout est repris à l'identique.

**Fréquence quotidienne, jamais plus.** Un cron infra-journalier dans `vercel.json` bloque
silencieusement tous les builds sur le plan Hobby — la production a déjà gelé pour cette raison.
Le nouveau job tourne à 09h15, décalé de celui des messages (09h00).

#### Ce que « sans publication » veut dire exactement

La définition du feed, reprise mot pour mot : `isActive: true` **et** `briqueStatus ≠ INDISPONIBLE`.

Deux conséquences vérifiées en base plutôt que supposées :

- une **absence de cabinet** (`ABSENT_CONGE`) est `isActive: true` par défaut et compte donc comme
  publication — c'est correct, elle apparaît réellement dans le fil des candidats et constitue même
  la période à pourvoir (section 188) ;
- les **« Dates bloquées »** d'un candidat sont `isActive: false` : aucun écart possible, et il n'en
  existe aucune en base avec `isActive: true`.

#### Envoi unique, garanti par un marqueur partagé

Un `TraceEvent` `RELANCE_PUBLICATION` par profil — motif déjà utilisé dans le dépôt pour compter
sans migration (budget DeepSeek). Il sert aux **deux** chemins, cron et campagne : une personne
rattrapée par l'un ne peut pas être relancée par l'autre.

Le marqueur est écrit **même si l'email n'a pas pu partir** (opt-out, adresse invalide). Sans cela,
une adresse cassée serait retentée chaque jour à vie.

#### Deux points d'entrée

| | |
|---|---|
| `GET /api/cron/publication-reminders` | quotidien, inscrits de **plus de 2 jours** ; `?simulation=1` compte sans agir |
| `POST /api/admin/relance-publication` | campagne de rattrapage, **tous âges**, réservée `ADMIN` ; **simule par défaut**, envoie seulement avec `?envoyer=1` |

La campagne peut être rejouée sans risque : chaque cible est marquée à l'envoi, un second appel ne
trouve plus personne. C'est ce qui rend acceptable de laisser cet endpoint en place.

#### Population de rattrapage, mesurée

**19 comptes** sans aucune publication : **5 cabinets, 14 candidats**, tous en `emailOptIn`.
**18 joignables** — `marmushfares` est une adresse sans `@`, écartée de l'envoi mais marquée pour
ne pas être reprise indéfiniment.

#### Vérifié

- **Email rendu réellement** (interception de l'appel Resend), les deux camps, plus le cas
  opt-out : 3 appels, 2 emails, celui du désinscrit n'existe pas.
- **Sélection** : cron et campagne trouvent les mêmes 19, dont 18 envoyables.
- **Déduplication** : marqueur posé sur un profil → 19 devient 18, ce profil disparaît des cibles.
- **Garde de rôle** : un `USER` sur la route de campagne reçoit **403**.

**Un défaut de composition, encore, attrapé par le rendu.** Le texte disait « vous n'avez pas encore
publié **la** recherche » : `avecArticle` avait été conçu pour l'emplacement « c'est **la
recherche** qui vous rend visible » et sonne faux après « publier ». Remplacé par le possessif,
qui vaut pour les deux mots. **Quatrième occurrence de la même cause cette semaine** — une phrase
assemblée à partir d'un fragment prévu pour un autre usage.

#### Non fait à ce stade

**Aucun email n'a été envoyé.** La campagne attend la validation des 19 destinataires nommés.

---

### SECTION 228 — LE BARÈME BRUT N'EST PAS UN OUBLI DE DÉBOGAGE (04/09)

#### La fausse alerte

Signalé depuis une capture : sous les étiquettes lisibles de l'écran de mise en relation
(« Dates compatibles », « Même secteur »…), une ligne en police à chasse fixe —
`Remplacement · dates 34 · géo 30 · bio 24 · log 0 · véh 0 · sec 0 · coord 0 · socle/100`.
L'hypothèse naturelle était un affichage de débogage resté actif.

**Ce n'en est pas un.** La ligne existe à deux endroits, tous deux conditionnés au rôle :

| Fichier | Garde |
|---|---|
| `MatchScoreBlock.tsx:109` | `isAdmin && factors` |
| `MatchTray.tsx:189` | `isAdmin` |

Le drapeau vient de `session.user.role === "ADMIN"` dans les deux chaînes de props, sans détour.
Son objet est écrit dans le code : « le barème brut, pour diagnostiquer un score aberrant — ce qui
s'est déjà produit et qu'aucun affichage qualitatif ne révélerait ».

#### Un seul compte la voit

`ADMIN : 1` (jcdubien@gmail.com) contre `USER : 32`. Aucun utilisateur normal ne l'a jamais vue ni
n'aurait pu la voir.

À noter : le rôle vivait dans un jeton figé au sign-in jusqu'au 03/09. Depuis la section 219 il est
relu en base au plus toutes les 5 minutes — un compte rétrogradé perd donc cet affichage seul, ce
qui n'était pas vrai avant.

#### Décision : on n'y touche pas (04/09)

Options écartées : replier la ligne derrière un « détail du score » à déplier, ou la déplacer vers
`/admin`. **Décision de Jean-Charles : A — statu quo.** Le besoin qu'elle sert est réel et un seul
œil la voit.

Consigné ici pour que la même capture ne relance pas la même investigation : ce n'est pas un
résidu, c'est un outil de diagnostic assumé.

---

### SECTION 227 — LA PILE DE CARTES DIT ENFIN AU LECTEUR QU'IL EST INVISIBLE (04/09)

#### Ce qui manquait

`SwipeStack` ignorait totalement si le lecteur avait publié quelque chose — le feed ne renvoyait
même pas l'information. Un candidat sans recherche voyait donc « Intéressé » sans savoir que son
geste resterait sans suite possible.

La phrase honnête existait pourtant, mais **seulement dans la fiche détaillée**, qu'il faut penser
à ouvrir. Sur l'écran par défaut — celui où l'on atterrissait juste après l'inscription — rien.

Mesuré le 03/09 : **14 candidats sur 19 n'ont jamais publié**, et cette population totalise
**zéro mise en relation**.

#### Un fait du LECTEUR, donc un en-tête

`x-feed-a-publie` rejoint les autres en-têtes du feed (`x-feed-seen-available`,
`x-feed-priorite-territoriale`…). C'est une propriété de la personne qui lit, pas des annonces :
la répéter sur chaque carte aurait dit la même chose vingt fois.

`aPublie` vaut `null` tant que le feed n'a pas répondu, et **rien ne s'affiche dans cet état** —
plutôt qu'un avertissement qui pourrait être faux le temps d'un chargement.

#### La formulation ne dit pas que le geste est inutile

> **Vous n'apparaissez dans aucun fil.** Sans recherche publiée, « Intéressé » signale votre nom au
> cabinet concerné, mais aucune mise en relation ne peut se former.
> **Publier ma recherche →**

Un « Intéressé » sans recherche n'est pas perdu : le cabinet voit le nom dans son encart
(section 206). Ce qui manque, c'est la réciprocité. Écrire « ça ne sert à rien » aurait été faux
dans l'autre sens.

L'encart est sous les boutons, il ne bloque rien et ne les recouvre pas.

#### Côté cabinet, délibérément rien

Un cabinet sans annonce a le même problème de visibilité, mais son parcours a été explicitement
gardé hors périmètre (section 225, 50 % de publication contre 25 %). L'avertissement est donc
conditionné à `!isTitulaire`.

#### Vérifié à l'écran, les deux cas

| Cas | Observé |
|---|---|
| En-tête, candidat sans recherche | `x-feed-a-publie: 0` |
| En-tête, candidat avec recherche (Crevon John) | `x-feed-a-publie: 1` |
| Écran, `soignect test` sans recherche | encart ambre affiché sous les boutons |
| Écran, après publication d'une recherche | **encart disparu**, boutons inchangés |

Le cas négatif a été obtenu en publiant une recherche temporaire puis en la retirant : total des
missions revenu à 31, aucun résidu.

#### Constat annexe — non corrigé

Sur le serveur de développement, le premier chargement du feed dépasse parfois le délai de 12 s de
`SwipeStack` (mesuré à 9,4 s puis 2,4 s au second appel) et l'écran affiche « Impossible de charger
les annonces ». C'est la lenteur de compilation à froid en dev, pas un défaut de production —
signalé pour mémoire, non traité.

---

### SECTION 226 — UN SWIPE N'A DE SENS QU'ENTRE CAMPS OPPOSÉS (03/09)

#### Le défaut

Le feed ne présente que le camp d'en face : un swipe de même camp ne peut donc pas NAÎTRE. Mais il
peut **survivre** — quelqu'un qui change de camp garde ses gestes passés, et ceux-ci deviennent
alors des affirmations fausses.

Cas constaté, reconstitué par la trace :

```
27/08 13:02:31  SIGNUP {"src":"gp-landing","type":"REMPLACANT"}
27/08 13:03     5 swipes RIGHT sur des annonces de cabinets
28/08           profil devenu TITULAIRE
```

Etienne harzee s'était inscrit du mauvais côté, avait swipé dans la minute, puis s'était corrigé.
**Deux conséquences symétriques**, chacune invisible depuis l'autre côté :

- côté **cabinets** : il figurait parmi les « personnes intéressées » de 3 annonces, avec son offre
  de recrutement en guise d'accroche ;
- côté **lui** : « Vos choix » lui montrait 5 annonces de cabinets, indéfiniment « en attente de
  réponse », alors qu'aucun match ne peut s'y produire.

Ampleur : **6 swipes sur 194** (3 %), portés par 2 profils — Etienne (5) et Flora (1).

#### Le filtre est à la LECTURE, pas à l'écriture

`swipeExploitable(typeDuSwipeur, typeDuPropriétaire)` dans `lib/camp.ts`, à côté du vocabulaire des
camps posé par la section 222.

Supprimer les swipes au moment du basculement n'aurait réparé que les bascules **futures** : les
lignes déjà en base seraient restées fausses, et Etienne aurait continué d'apparaître. La règle
posée ici vaut quelle que soit la façon dont la donnée est arrivée — et **elle ne détruit rien**,
ce qui suit la décision « désactiver, ne rien supprimer » prise pour le changement de camp.

Appliqué aux deux versants : `api/missions/[id]/interesses` (ce que voit le propriétaire) et
`api/tray` (ce que voit celui qui a basculé).

#### Vérifié

Routes exercées sur les données réelles : « Vos choix » d'Etienne passe de **5 à 0** entrées ;
la liste des personnes signalées sur une annonce ne contient plus que des `REMPLACANT`.

À l'écran, sur l'annonce de Cabinet des ravines qui le listait : l'encart passe de **2 personnes à
1**, et ne montre plus qu'Hippolyte JUE. Etienne a disparu.

---

### SECTION 225 — LES CANDIDATS QUI N'EXISTENT PAS (03/09)

#### Le constat

**14 candidats sur 19 n'ont jamais publié de recherche** — 74 %. Aucun n'a publié puis désactivé :
ils ne sont pas partis, ils ne sont jamais entrés. Et cette population totalise **0 mise en
relation**.

Le cas pur : Hippolyte JUE, inscrit le 23/08, **12 « Intéressé », 0 « Passer », 0 publication**.
Il a dit oui à tout ce qu'on lui a montré, sur 12 annonces de 8 cabinets, et n'existe nulle part.

#### La chaîne causale, mesurée

1. **L'inscription atterrissait sur le fil de swipe** (`/annonces`), jamais sur la publication.
2. **La pile de cartes ne prévient de rien** : `SwipeStack` ne connaît pas `aPublieUneRecherche`
   — le feed ne le renvoie même pas. L'avertissement honnête n'existe que dans la fiche
   détaillée, qu'il faut penser à ouvrir.
3. **L'email de bienvenue disait le contraire de la vérité** (voir ci-dessous).
4. **Aucune relance** : un seul cron existe, pour les messages.

| Source d'inscription | Inscrits | Ont publié |
|---|---|---|
| direct | 9 | 4 — **44 %** |
| `gp-landing` (Google Ads) | 7 | **0 — 0 %** |

Délai médian avant la première publication : **10 minutes**. Cela se joue dans la foulée de
l'inscription, ou jamais.

#### L'email de bienvenue disait faux, des DEUX côtés

« Complétez votre profil pour être visible par les … », bouton vers `/compte`. Or **compléter son
profil ne rend visible de personne** : le feed interroge les PUBLICATIONS du camp opposé, jamais
les profils. Le tout premier message reçu envoyait au mauvais endroit avec une promesse que le
produit ne tient pas.

Il nomme désormais le geste qui rend visible, et y mène :

| Camp | Texte | Bouton |
|---|---|---|
| Candidat | « Publiez votre **recherche** pour apparaître auprès des cabinets et établissements qui recrutent » | Publier ma recherche → `/disponibilites/create` |
| Cabinet | « Publiez votre **annonce** pour apparaître auprès des kinésithérapeutes en recherche de poste » | Publier mon annonce → `/missions/create` |

Suivi de : « Tant qu'elle n'est pas publiée, votre profil n'apparaît dans aucun fil : c'est la
recherche qui vous rend visible, pas le profil. »

#### Le parcours candidat mène au geste qui le fait exister

Après inscription, un candidat arrive sur `/disponibilites/create` au lieu du fil. **Ce n'est pas
un passage obligé** : l'écran a son propre « Annuler ». Et `returnTo` garde la priorité — quelqu'un
venu depuis une annonce précise voulait cette annonce-là, l'inscription n'était qu'un péage.

**Côté cabinet, rien ne change — délibérément.** Le même raisonnement s'y applique et 4 titulaires
sur 8 n'ont jamais publié non plus, mais ils convertissent à **50 % contre 25 %** : deux situations
d'ampleur différente, et le périmètre demandé portait sur le parcours candidat. À trancher
séparément.

#### Mesure de suivi (16/09) : la redirection a doublé la publication candidat

Relevé douze jours après, en séparant les inscrits de part et d'autre du 03/09 :

| Camp | Avant 03/09 | Depuis 03/09 |
|---|---|---|
| Candidat | 5/18 = **28 %** | 10/16 = **63 %** |
| Cabinet | 10/14 = 71 % | 4/4 = 100 % *(n=4, non concluant)* |

**8 des 10 publient dans les 30 minutes** suivant l'inscription : le geste se fait sur l'écran de
redirection, pas au retour. L'écart entre camps n'est donc plus 45 % contre 76 % — ce cumul mélange
deux régimes ; depuis le 03/09 il est de 63 % contre 78 %.

##### Ce que la friction N'EST PAS

Trois hypothèses tombent à la mesure :

- **La longueur du formulaire.** 22 contrôles côté candidat contre 19 côté cabinet, mais **6 champs
  obligatoires contre 7** — c'est le cabinet qui en demande le plus, et c'est lui qui convertit.
- **La garde photo.** Les 52 profils en base ont une `photoUrl` : le blocage `needsPhoto` n'arrête
  personne, et le détour « ajoutez une photo » n'existe plus pour aucun compte.
- **Un abandon du produit.** Sur les 19 candidats sans annonce, **16 ont swipé** (5 à 19 annonces
  chacun), 3 n'ont rien fait. Ceux qui ne publient pas restent et reviennent.

##### La seule asymétrie réelle : la saisie perdue

Le candidat était le seul à **perdre sa saisie** en sortant. Le formulaire cabinet garde un
brouillon (`missionDraft`) — mais écrit à un seul moment, avant le détour photo, qui ne se
déclenche plus. Recopier cette politique n'aurait donc rien produit.

Le brouillon candidat (`brouillonDisponibilite`) s'écrit **à chaque frappe**, ce qui couvre la
sortie mesurée — « Plus tard », par où passent les 6 abandons — mais aussi l'onglet fermé et le
retour arrière, que ce bouton ne voit pas. Mécanisme dans `lib/brouillonLocal.ts`, politique dans
l'écran. Quatre règles, toutes vérifiées à l'écran le 16/09 :

| Règle | Pourquoi |
|---|---|
| Rien n'est écrit tant que la personne n'a rien tapé | l'accroche et « ouvert au salariat » sont pré-remplis depuis le profil ; les compter annoncerait une reprise à qui n'a rien saisi |
| Ni en édition, ni en mode blocage | éditer charge les vraies valeurs du serveur ; un brouillon les écraserait |
| L'URL gagne sur le brouillon | `?startDate` vient du menu rapide de la timeline : intention plus récente |
| Péremption à 7 jours | un brouillon porte des dates ; restauré trois semaines après, il repropose une période écoulée |

La reprise est **annoncée** (« Votre saisie précédente a été reprise — elle n'est pas encore
publiée ») et **réversible d'un clic**, même parti pris que « Reprendre un texte précédent » : on
agit, puis on offre le retour en arrière, plutôt que de poser une question. Le bouton de sortie dit
« Plus tard (saisie conservée) » — au moment de partir, pas seulement au retour.

##### Ce qui reste non mesurable, et doit être dit

Aucun `TraceEvent` ne marque l'arrivée sur un écran de publication : les seuls types écrits sont
`SIGNUP`, `LANDING_VIEW` (page publique), `SWIPE_RIGHT`, `MISSION_PUBLISHED`, `MATCH_*`,
`CONTRACT_SIGNED`, `INTERET_SIGNALE`, `FEED_*`, `PLANNING_ACTIVE`, `FACEBOOK_GROUP_CLICK`. Le taux
d'abandon **n'est pas mesurable en général**. Il ne l'est ici que par déduction, et seulement pour
les inscrits depuis le 03/09, chez qui la redirection garantit l'arrivée. Toute lecture du même
indicateur côté cabinet serait une estimation, pas une mesure.

#### Un défaut de composition, encore

Le rendu réel de l'email a montré « **c'est la annonce** qui vous rend visible ». La phrase était
composée en `la ${mot}` — juste pour « recherche », faux pour « annonce ». Le groupe nominal entier
voyage désormais dans `avecArticle`.

**Troisième occurrence de la même cause en une semaine**, après « 1 mise en relation… finalisez-les »
et « 3 personnes s'est signalée ». À chaque fois : une phrase fabriquée par morceaux, correcte dans
le cas testé et fausse dans l'autre. Et à chaque fois, seul le rendu l'a montrée.

#### Vérifié, et ce qui ne l'est pas

Les deux emails ont été **rendus réellement**, en interceptant l'appel réseau de Resend : texte
complet et destination du bouton conformes pour chaque camp.

**Le parcours d'inscription n'a pas été vérifié à l'écran.** Le faire supposerait de créer un compte
en saisissant un mot de passe, ce que je ne fais pas. Sont vérifiés par lecture : l'inscription
ouvre bien la session (`signIn` avant la redirection) et `/disponibilites/create` écarte les
titulaires — donc la destination est cohérente avec le camp qu'on y envoie.

#### Un défaut distinct, trouvé en tirant le fil — NON corrigé

**Etienne harzee est un TITULAIRE listé comme candidat intéressé** sur 5 annonces, avec son offre
de recrutement en guise d'accroche. La trace le prouve : `SIGNUP {"src":"gp-landing",
"type":"REMPLACANT"}` à 13:02:31, cinq swipes à 13:03, profil devenu TITULAIRE le 28/08.

Il s'est trompé de camp, a swipé dans la minute, s'est corrigé — et **ses swipes ont survécu au
changement de type**. Cela concerne directement la section 222 : le basculement désactive les
annonces, il ne touche pas aux swipes. Sur 19 entrées de ces encarts, **5 sont des cabinets**.

---

### SECTION 224 — LE REPLI DU LIEN D'INTÉRÊT MÈNE ENFIN QUELQUE PART (03/09)

#### L'impasse

Quand le visiteur qui signale son intérêt n'a **aucune publication active**, le bouton de la
notification et de l'email menait à `/planning` (ou `/disponibilites`) — c'est-à-dire nulle part en
rapport avec l'intérêt signalé. Le texte était déjà honnête depuis la section 205 ; le bouton, lui,
restait une promesse vide. Cas majoritaire, pas marginal : sur les 8 signalements les plus récents
examinés le 02/09, **6 visiteurs sur 8** n'avaient rien publié.

#### La destination existait déjà

`InteressesSansRecherche` (section 206) affiche la **liste nominative** des personnes signalées sur
une annonce donnée, rendue sur `/annonces?missionId=<id>`.

Ce n'est pas un rapprochement approximatif — les trois conditions se recoupent exactement :

| | Liste (section 206) | Repli (section 223) |
|---|---|---|
| source | swipes `RIGHT` | déclenché sur `RIGHT` |
| exclusion | personnes déjà en relation | ne part pas s'il y a match |
| « sans recherche » | `missions` actives = 0 | `annonceVisiteur` absent |

La personne qui vient de se signaler figure donc dans cette liste **par construction**, pas par
chance.

#### Côté candidat : pas de bouton du tout

Cette liste n'est rendue que sur `/annonces`, et seulement pour un `TITULAIRE`. Un candidat
propriétaire d'une disponibilité n'a **aucun écran équivalent** — l'API `interesses` le
permettrait (elle ne vérifie que la propriété), mais l'interface n'existe pas.

Plutôt que de le renvoyer vers `/disponibilites`, qui ne dit rien de cet intérêt, **l'email ne
porte aucun bouton**. Un bouton qui ne mène nulle part d'utile est pire qu'aucun bouton. Le texte
reste complet.

**Asymétrie assumée entre les deux canaux** : la ligne de la cloche est cliquable par construction
et `Notification.linkUrl` est non nullable en base — elle doit mener quelque part. Côté candidat
elle renvoie vers son propre espace, le message nommant déjà la publication concernée.

#### Deux pièges retirés au passage

**Un défaut imposé dans l'email.** `sendInteretEmail` faisait `opts.cta ?? { "Voir mes annonces",
"/planning" }` : il était donc **impossible de ne pas afficher de bouton**, alors que c'est
exactement ce qu'il faut ici. `layout` savait pourtant déjà n'en rendre aucun. Défaut supprimé.

**Une heuristique d'URL.** Le paragraphe « cette personne n'a pas encore publié » se décidait sur
`opts.cta.path.startsWith("/annonce/")`. Le nouveau repli `/annonces?missionId=…` donne le bon
résultat — mais **par coïncidence de chaînes, à un caractère près** (`/annonces?` ne commence pas
par `/annonce/`). Remplacé par un champ explicite `visiteurJoignable` : un fait de cette importance
ne se déduit pas d'un préfixe d'URL.

#### Une formulation qui sous-disait le geste

L'encart de la section 206 annonçait « Ces personnes **ont vu** votre annonce ». Cette liste se
construit pourtant sur des swipes `RIGHT` — c'était déjà vrai avant que le signal ne s'y aligne.
Devenue la destination du repli, elle nommait un fait plus faible que celui qui s'est produit.
Corrigé en « Ces personnes **se sont signalées** sur votre annonce ».

#### Vérifié à l'écran, les deux cas

**Cas A — propriétaire cabinet, visiteur sans publication.** Geste réel en production, depuis
`soignect test` :

| | |
|---|---|
| notification | `interet — « Un assistant s'intéresse à votre annonce « Congés » »` |
| lien | `/annonces?missionId=cms354dc…` — **conforme** |
| destination ouverte côté propriétaire | bande « **1 personne s'est signalée sur cette annonce** », dépliée : **« soignect test »** |

La chaîne est donc bouclée de bout en bout : le lien mène à une page qui **nomme la personne qui
vient de se signaler**. À titre de comparaison, la notification précédente du même compte dit
« a consulté votre annonce » et pointe `/planning`.

**Cas B — propriétaire candidat, visiteur sans publication.** Notification
`interet — « Un cabinet s'intéresse à votre disponibilité … »`, lien `/disponibilites`. Ce lien est
la preuve observable que `cta` valait `undefined` : **aucun bouton dans l'email**, comme voulu.

Données de test supprimées, y compris le geste porté sur une annonce réelle pendant l'essai
(0 sur les huit compteurs). L'unique `INTERET_SIGNALE` restant en base appartient à un **vrai
utilisateur** — un signalement du 03/09 à 08:20 en production — et n'a pas été touché.

#### Encart vérifié en production, et un défaut d'accord de plus

La phrase corrigée est bien en ligne sur une annonce réelle comptant trois signalements :
« Ces personnes **se sont signalées** sur votre annonce ».

La ligne d'en-tête, elle, affichait **« 3 personnes s'est signalée sur cette annonce »**. Même
défaut que celui trouvé le 02/09 sur le changement de camp, et que celui de la section 224 :
**un `s` conditionnel greffé sur un seul mot d'une phrase qui en accorde plusieurs.** Troisième
occurrence de la même cause en une semaine ; les deux formes sont désormais écrites en entier
plutôt que composées par morceaux.

**Ce que l'écran a montré au passage, hors périmètre.** Ces listes ne sont pas théoriques :
**12 annonces de 8 cabinets** ont au moins une personne signalée en attente, et un même candidat,
Hippolyte JUE, figure sur les 12 sans avoir jamais publié de recherche. C'est exactement le trou
que la section 206 vise, et il est mesurable.

---

### SECTION 223 — LE SIGNAL PART SUR L'INTÉRÊT, PLUS SUR LA VUE (02/09)

#### Ce que l'email disait, et ce qu'il valait

« Un remplaçant vient de consulter votre annonce ». Le déclencheur était `CARD_CONSULTED`, posé
dans `GET /api/missions/[id]/card` et appelé par `SwipeStack` **dès qu'une carte était présentée** —
« vue = consultation », section 157. Le garde était `!swipe` : on notifiait tant que le visiteur
n'avait rien décidé, et on cessait dès qu'il décidait. Le signal partait donc exactement quand il
valait le moins.

Mesuré sur les 235 consultations en base :

| | |
|---|---|
| suivies d'un geste | 182 — **77 %** |
| dont « Intéressé » | 34 — **14 %** |
| jamais suivies d'aucun geste | 53 — **23 %** |

**86 % des emails annonçaient l'attention de quelqu'un qui n'était pas intéressé**, ou qui ne s'est
jamais prononcé. Un cas du 02/09 : quatre annonces consultées en deux minutes, quatre emails
partis, quatre « Passer » ensuite.

#### Le correctif

Le signal quitte la route `card` pour la branche `RIGHT` de `POST /api/swipe`. Le geste de
consentement qui rend une personne notifiable est le swipe « Intéressé », pas l'affichage d'une
carte que le visiteur n'a pas choisi de voir.

**Il ne part pas s'il y a mise en relation** : le propriétaire reçoit déjà « nouvelle mise en
relation », qui dit strictement plus. Sinon, deux emails pour un seul geste.

Le texte suit le sens : « **X s'intéresse à votre annonce** », objet compris. `TraceEvent` passe de
`CARD_CONSULTED` à `INTERET_SIGNALE` — un « Intéressé » n'est pas une consultation. Le réglage
`notifyConsultation` et sa déduplication (au plus un signal par couple annonce × visiteur) sont
conservés tels quels : c'est le DÉCLENCHEUR qui change, pas le réglage.

Le libellé dans `/compte` promettait « M'avertir quand mon annonce est consultée ». Il annonce
désormais ce qui arrive : « quand quelqu'un s'intéresse à ma publication — uniquement sur un geste
d'intérêt, pas sur une simple vue ».

Les notifications `consultation` déjà en base gardent leur type et leur icône : leur contenu reste
vrai de ce qui s'est passé quand elles ont été émises.

#### Vérifié à l'écran, sur le vrai parcours

Couple de test vierge, destinataire en `.invalid`, `RESEND_API_KEY` absente en local — aucun
utilisateur réel ne pouvait être touché.

| Étape | CARD_CONSULTED | INTERET_SIGNALE | Notification |
|---|---|---|---|
| avant | 0 | 0 | 0 |
| ouverture de la fiche | **0** | **0** | **0** |
| clic « Intéressé » | 0 | **1** | **1** |

Notification obtenue : `interet — « Un cabinet s'intéresse à votre disponibilité « … » »`, avec un
lien vers la publication du visiteur. Le mot suit le destinataire (« disponibilité » pour un
candidat, « annonce » pour un cabinet).

Au banc, en amont : « Passer » ne déclenche rien, un second « Intéressé » ne redéclenche rien.

**Deux corrections à mon propre compte rendu.** J'ai d'abord observé « 0 notification » sur un
swipe RIGHT et failli le rapporter comme un défaut : c'était mon banc, dont le `process.exit`
coupait le travail *fire-and-forget*. Et ma première vérification « naviguer ne crée rien » n'était
pas concluante — la capture montrait une page de production encore affichée pendant que la
navigation locale se chargeait ; elle a été refaite sur un couple vierge.

Données de test supprimées, suppression constatée par recomptage (0 sur les six compteurs).

#### Effet de bord de mes propres vérifications

Deux consultations enregistrées les 01 et 02/09 viennent de mes tests d'écran : en ouvrant
`/annonces`, le feed présentait la carte de **Crevon John**, et le signal partait tout seul. Il a
donc reçu deux notifications à cause d'une vérification, sans le moindre geste de ma part — ce qui
illustre le défaut mieux que la mesure. Le correctif le rend impossible : naviguer n'écrit plus
rien.

---

### SECTION 222 — CHANGER DE CAMP EN SELF-SERVICE (02/09)

#### Le besoin

Le `Profile.type` de Marion a été changé à la main en base le 21/08, avec son accord, faute de
mécanisme. Il n'en existait effectivement aucun : `PATCH /api/profiles/[id]` n'accepte pas `type`.

#### Recensement — ce qui dépend de `Profile.type`

47 fichiers. Les points structurants :

- le **camp du feed** s'en déduit entièrement (`api/feed/route.ts`) ;
- les **gardes de route** : `/planning` redirige si ≠ TITULAIRE, `/disponibilites` si TITULAIRE —
  et elles lisent le type **dans le jeton**, pas en base ;
- **aucune contrainte de schéma** n'en dépend : rien ne casse structurellement.

**Le fait central : une `Mission` ne porte aucune marque de camp.** Son sens vient uniquement du
type de son propriétaire.

| | TITULAIRE (14) | REMPLACANT (16) | ASSISTANT (3) |
|---|---|---|---|
| missions | 21 (15 rattachées à un poste) | 10 (0 rattachée) | 0 |
| cabinetPosts | 12 | 0 | 0 |
| statuts de brique | RECHERCHE 15, CONFIRME 5, ABSENT_CONGE 1 | RECHERCHE 10 | — |

Basculer un titulaire retournerait donc le SENS de ses annonces — « je recrute un remplaçant »
devient « je suis disponible en remplacement », publié dans le feed d'en face. **11 titulaires sur
14 ont des données en jeu** ; 3 basculeraient sans rien perdre.

#### Deux décisions de Jean-Charles (01/09)

1. **Désactiver, ne rien supprimer.** Les annonces passent `isActive = false`, les `CabinetPost`
   sont conservés intacts.
2. **Bloquer s'il existe des relations vivantes.** Un match apparie un titulaire ET un candidat :
   après bascule les deux côtés seraient du même camp, et un contrat généré dessus serait faux.

#### Deux camps, pas trois types

`lib/camp.ts` traduit `ProfileType` en **Titulaire ↔ Chercheur de poste**. REMPLACANT et ASSISTANT
doivent fusionner (décision du 26/08) : exposer trois options égales installerait une distinction
qu'on a prévu de supprimer. La fusion elle-même n'est pas faite — `ProfileType` garde ses trois
valeurs, seule leur présentation est ramenée à deux.

**Conséquence assumée mais annoncée** : CHERCHEUR est stocké `REMPLACANT`. Un profil ASSISTANT qui
part vers Titulaire puis revient reviendra en Remplaçant. L'écran le dit avant de demander
confirmation, plutôt que de le faire en silence.

#### Une route dédiée, pas un champ de plus

`POST /api/profiles/[id]/type`. Changer de type n'est pas éditer un champ : c'est une bascule à
effets de bord, **qui doit pouvoir refuser**. La route générique répond 200 à ce qu'on lui donne ;
le refus n'y aurait eu nulle part où s'exprimer.

`GET` sur la même route rend l'impact, pour que l'écran annonce les conséquences sans les
recalculer de son côté. L'impact est **revérifié à l'écriture** : entre l'aperçu et la
confirmation, une mise en relation a pu naître.

#### Le jeton devait suivre

Les gardes de `/planning` et `/disponibilites` lisent `profileType` **dans le jeton**, que la
section 219 ne revalide qu'une fois toutes les 5 minutes. Sans correctif, l'utilisateur aurait été
renvoyé vers l'écran de son ANCIEN camp juste après avoir basculé. Le callback `jwt` force donc la
relecture sur `trigger === "update"`, et le client appelle `update()` après le changement.

#### Vérifié à l'exécution, aller-retour compris

Route exercée sur de vrais profils, `auth()` simulé.

| Cas | Observé |
|---|---|
| Titulaire avec une relation vivante | `GET` liste la relation (« Bisot ») ; `POST` → **409**, aucune écriture |
| Titulaire sans relation → Chercheur | **200**, type `REMPLACANT`, 3 annonces désactivées, **2 postes intacts** |
| Retour Chercheur → Titulaire | **200**, type `TITULAIRE`, postes toujours intacts |

L'aller-retour a corrigé une **formulation fausse** de l'écran : il annonçait « vous les
retrouverez si vous revenez ». C'est inexact — revenir ne republie pas les annonces, elles restent
retirées. Le texte dit maintenant qu'il faudra les republier.

État d'origine du profil de test restauré à l'identique (type, liste exacte des annonces actives,
nombre de postes), vérifié par comparaison avant/après.

#### VÉRIFICATION À L'ÉCRAN, EN PRODUCTION (02/09) — deux défauts que rien d'autre ne montrait

**Le blocage s'affiche correctement**, sur un compte titulaire ayant une relation vivante :
« Changement impossible pour l'instant / 1 mise en relation en cours : Bisot », bouton
« Confirmer » désactivé. La section est bien placée avant « Informations personnelles » — l'ordre
voulu, puisque le camp détermine ce que les champs suivants signifient (« Nom du cabinet » vs
« Votre nom »).

**Le chemin nominal s'affiche aussi**, depuis un compte chercheur sans données : « Passer en
Titulaire / cabinet », « Aucune donnée existante n'est concernée », et l'avertissement sur la
sous-catégorie ASSISTANT non mémorisée.

**Défaut 1 — accord grammatical.** L'écran affichait « 1 mise en relation en cours : Bisot.
Finalisez-**les** ou annulez-**les** d'abord. » L'accord ne portait que sur « mise(s) ». Corrigé :
au singulier, « Finalisez-la ou annulez-la ».

**Défaut 2 — le jeton ne se rafraîchissait pas, et c'est le grave.** Après confirmation, la base
passait bien en `TITULAIRE` mais la session restait `ASSISTANT`, et `/planning` renvoyait vers
`/annonces` : l'utilisateur basculait puis se retrouvait sur l'écran de son ancien camp, exactement
le défaut que le forçage `trigger === "update"` était censé empêcher.

La cause n'est pas le serveur — un POST manuel sur `/api/auth/session` rendait bien `TITULAIRE`.
C'est **`update()` sans argument qui fait un simple GET** :

```js
// next-auth/react
typeof data === "undefined" ? undefined : { body: { csrfToken, data } }
```

Seul un appel AVEC données envoie le POST qui vaut `isUpdate`, donc `trigger: "update"`. Sans
argument, la requête retombait sur la fenêtre de 5 minutes et rendait le jeton périmé. Corrigé en
`update({})`.

**Ce défaut était invisible autrement** : typage correct, build vert, route exercée rendant le bon
JSON, base correctement écrite. Seul le parcours complet à l'écran pouvait le montrer.

Compte de test restauré en `ASSISTANT` ; il n'avait ni annonce ni poste, avant comme après.

---

### SECTION 221 — LE PLANNING NE DEVINE PLUS QU'UN POSTE EST POURVU (01/09)

#### Ce que la capture montrait, et ce qui la causait vraiment

Une bande au vert « Confirmé » sans contrat signé. La cause n'est PAS le match lui-même — la
dérivation était déjà restreinte aux mises en relation `CONFIRME`, un premier correctif l'ayant
resserrée depuis « n'importe quelle mise en relation ».

Le vrai coupable : **`MatchStatus.CONFIRME` ne veut pas dire « contrat conclu »**. Le bouton
« Confirmer » de la page Relations, posé à côté de « Décliner », le pose à la main et se lit
« oui, cette relation m'intéresse ». Deux faits distincts vivaient sur la même valeur d'enum.

Constaté en base sur le cas signalé : mission stockée `RECHERCHE`, match `status = CONFIRME`,
**`signatureTitulaireUrl` et `signatureRemplacantUrl` tous deux à `null`**. Le vert n'était donc
pas écrit, il était calculé à l'affichage.

#### Le correctif

`getEffectiveStatus` ne dérive plus rien des mises en relation. Le Planning ne lit que ce qui a été
ÉCRIT :

- **(a) contrat signé des deux côtés** → la route signature écrit `briqueStatus = CONFIRME` ;
- **(b) déclaration explicite** → « Occupation externe (hors Soignect) », qui crée une brique
  `CONFIRME` sans `matchId`, et la route `cabinet-posts` pour un poste créé déjà occupé.

Tout le reste reste `RECHERCHE` : l'annonce recrute encore, et c'est vrai.

Aucun signal de remplacement n'a été introduit (« relation en cours » sur une autre couleur) :
ce serait rouvrir la même confusion ailleurs. Le nombre de relations est déjà affiché à côté.

#### (b) existait déjà — rien à construire

L'action explicite demandée existe sous le libellé **« Occupation externe (hors Soignect) »**, avec
le texte « Poste occupé par une personne recrutée hors Soignect. Enregistré comme confirmé, sans
lien à un match. » Elle couvre exactement le cas « signé en externe ».

#### Ampleur mesurée avant décision

| Population | Compte |
|---|---|
| Matches `status = CONFIRME` | 1 |
| … dont sans les deux signatures | **1** |
| Bandes vertes PAR DÉRIVATION, qui redeviennent `RECHERCHE` | **2** (les deux côtés du même match) |
| Missions stockées `briqueStatus = CONFIRME` | 5 |
| … adossées à un contrat signé | 0 |
| … déclarées à la création du poste (cas b) | **5** |
| … ni l'un ni l'autre (**orphelines**) | **0** |

**Aucune correction de données n'est nécessaire.** Le vert litigieux n'était jamais stocké : il
disparaît avec la dérivation. Les 5 briques stockées en vert relèvent toutes d'une déclaration
explicite.

#### Constat connexe, NON corrigé

Le basculement « Fermer temporairement » écrit `FERME`, et **son inverse réécrit `CONFIRME`** —
rouvrir une période fermée repeint donc la bande en « pourvu », alors que « rouvrir » ne veut pas
dire « pourvu ». C'est la même confusion, sur un autre chemin. Hors périmètre de ce correctif :
signalé pour décision séparée.

#### « Trop floue » : la photo était nette

Signalé depuis une capture Facebook. Vérification sur le rendu réel : **aucun flou, aucun `blur`
dans le code**. Ce qui se lisait comme du flou, c'était le **voile gris à 68 %** qui délavait la
photo au point de la faire passer pour hors focus.

Ce voile n'était pas arbitraire — il portait une mesure de contraste documentée (5,33:1 à 68 %).
Le baisser sans plus n'était donc pas une option : il fallait remplacer ce qu'il garantissait.

#### Le contraste devient local au lieu d'être global

Un voile uniforme fait payer à **toute** la photo la lisibilité de 30 % de sa surface. Le texte vit
dans une colonne centrée ; on protège donc cette colonne-là.

- voile global **68 % → 38 %**, il n'unifie plus que la photo ;
- **bandeau central** de 980 px, gris neutre à 58 %, fondu très large (0 → 30 % → 70 % → 100 %) ;
- **ombre portée** sur chaque texte, qui suit le glyphe au lieu d'assombrir le cliché.

Le bandeau est en gris neutre et non en couleur de marque : une teinte bleue dénaturait la photo
autant que le voile qu'on venait d'alléger. Le fondu est large parce qu'à 16 % la transition se
voyait comme un rectangle posé sur l'image — vérifié à l'œil, corrigé.

#### Contraste mesuré, pas estimé

Même protocole que la mesure d'origine (95e centile de la luminance du fond, hors glyphes, par
bande de texte), recalibré d'abord sur l'ancien rendu pour vérifier qu'il retrouve bien le 5,3:1
documenté.

| Cliché | Pire bande AVANT | Pire bande APRÈS |
|---|---|---|
| Cabinet très lumineux | **3,80:1** | **5,07:1** |
| Portrait | 5,28:1 | **8,39:1** |
| Établissement | — | **5,03:1** |

La photo la plus exigeante était donc **sous le seuil** avant ce changement, sur la bande du badge.
Elle repasse au-dessus tout en étant beaucoup plus visible.

#### L'étiquette devient une phrase

« Remplacement » ne dit pas si un cabinet cherche quelqu'un ou si quelqu'un se propose. Dans le
produit le contexte suffit ; sur Facebook, non. Trois tables dans `lib/libellesPoste`, à côté des
autres :

| Publieur | Exemple rendu |
|---|---|
| Cabinet libéral | « Ce cabinet recherche un remplaçant » |
| Établissement | « Cet établissement recrute en CDI » |
| Candidat | « Propose sa disponibilité comme remplaçant » |

Le badge portant désormais une phrase, sa taille est **calculée** pour tenir sur une ligne, comme
celle du titre — `whiteSpace: nowrap` ne rétrécit rien, il laisse déborder.

#### Deux pièges du moteur de rendu, dont un que j'ai déclenché

**`objectPosition` est silencieusement ignoré.** Remonter le cadrage sur le visage aurait du sens.
Vérifié en rendant la même annonce avec « 50% 0% » puis « 50% 100% » : **les deux PNG ont la même
empreinte MD5**. La propriété a été retirée plutôt que laissée à mentir — c'est le même piège que
`WebkitLineClamp`, déjà documenté dans ce fichier. Le cadrage reste centré.

**`textShadow: undefined` fait tomber toute l'image en 500.** Ce moteur lit une propriété dès
qu'elle EXISTE, même absente de valeur — règle déjà écrite ici pour `backgroundImage`, que j'ai
rouverte en posant l'ombre par ternaire. Constaté sur le repli sans photo, à 500. L'ombre est
désormais posée par spread, la clé est absente quand il n'y a pas de photo, et le repli rend un 200.

Aucune annonce n'a de profil sans photo aujourd'hui : ce repli n'est atteint que si le
téléchargement échoue au rendu. Il a donc fallu le **forcer** pour le vérifier — sans quoi le 500
serait parti en production pour n'apparaître qu'au premier stockage lent.

---

### SECTION 219 — LE JETON EST RECONFRONTÉ À LA BASE (01/09)

#### Ce qui n'allait pas

Le jeton n'était écrit qu'au sign-in et n'était **plus jamais relu**. Deux conséquences, la même
cause : une session survivait à la suppression du compte qu'elle désigne, et un rôle ou un type de
profil modifié n'était pris en compte qu'à la reconnexion suivante.

La suppression retire toujours le `User`, le `Profile` suivant en cascade
(`schema.prisma : onDelete: Cascade`). C'est donc **l'existence du compte** qui fait foi, pas celle
du profil.

#### Le correctif

Le callback `jwt` reconfronte le jeton à la base et **renvoie `null` si le compte n'existe plus**.
Auth.js purge alors le cookie — vérifié dans son code (`actions/session.js` : `if (token !== null)`
… `else sessionStore.clean()`) puis à l'exécution. Côté serveur, `auth()` rend une session vide,
donc la redirection habituelle vers `/login`.

Tant qu'on lit la ligne, les claims sont **relues à la source** plutôt que reprises du jeton :
`role`, `profileId`, `profileType`, `isEmployeur`. Un jeton figé affirmait un état que la base
pouvait avoir démenti depuis.

#### Deux garde-fous, chacun pour une raison précise

**Intervalle de 5 minutes.** Le callback s'exécute à chaque appel d'`auth()`, donc à chaque
requête. Une lecture systématique ajouterait un aller-retour base partout, sur une instance dont la
limite de connexions est déjà un sujet connu (P1017).

**Panne base ≠ compte supprimé.** Une erreur de connexion ne prouve rien sur l'existence du compte.
Déconnecter dans ce cas transformerait une coupure passagère en déconnexion générale de tous les
utilisateurs. Le `catch` conserve le jeton **sans toucher à `verifiedAt`**, donc on retente à la
requête suivante au lieu d'attendre la prochaine fenêtre.

#### Ce que l'intervalle ne borne pas

`verifiedAt` ne progresse que si le cookie est réécrit — ce que fait la route `/api/auth/session`,
mais **pas un rendu de composant serveur**, où Next interdit d'écrire un cookie. Une navigation qui
n'irait que sur des pages rendues côté serveur relit donc la base à chaque rendu : une lecture par
clé primaire, indexée. Accepté — c'est le prix de la garantie, très inférieur à celui d'une session
orpheline qui survit un mois.

#### Vérifié à l'exécution, sur la vraie route

Quatre jetons forgés avec `AUTH_SECRET` et soumis à `/api/auth/session` du serveur de dev.

| Cas | Attendu | Observé |
|---|---|---|
| Compte supprimé (l'id exact du cas du 01/09) | session purgée | `set-cookie: authjs.session-token=; Max-Age=0` et corps `null` |
| Compte réel, jeton périmé et claims fausses | claims relues | `profileId` correct renvoyé à la place de la valeur fausse du jeton |
| Compte réel, jeton frais (`verifiedAt` = maintenant) | aucune lecture | la valeur fausse du jeton est conservée — la base n'a pas été consultée |
| Base injoignable, revalidation forcée | session conservée | corps non nul, cookie réémis, **pas** de purge |

Le troisième cas est celui qui prouve l'intervalle : si la base avait été lue, la valeur fausse
aurait été corrigée.

**Réserve.** Vérifié au niveau de la route, pas à travers une session de navigateur — le correctif
vit entièrement dans le callback `jwt`, que ces quatre appels traversent réellement.

---

#### RÉCUPÉRATION D'UNE CONVERSATION ANTÉRIEURE — Fondations perdues retrouvées (29/07)

> ⚠️ CONTEXTE CRITIQUE : Jean-Charles a informé le 29/07 qu'il existait 
> une conversation Claude.ai ANTÉRIEURE à celle-ci (changée pour 
> limite d'upload de documents), dans laquelle le PRODUCT_SPEC 
> original a grandi de la section 1 à 98+ AVANT que la conversation 
> actuelle ne prenne le relais (qui a continué à partir de ~section 99 
> jusqu'à l'incident de perte de fichier). Recherché et retrouvé via 
> conversation_search. Ce qui suit reconstitue les piliers retrouvés — 
> une recherche exhaustive de TOUTES les sections 1-98 n'a pas été 
> faite (coût disproportionné), seulement les piliers marketing/business 
> demandés par Jean-Charles. D'autres éléments peuvent encore manquer.

##### 1. AMBITION D'ORIGINE : NATIONALE, PAS GUADELOUPE-FIRST

```
Le projet est né avec l'ambition explicite d'être "le plus gros job 
board paramédical de France" (verbatim Jean-Charles), sur le modèle 
de Physiorama.com "en plus moderne, Tinder-like". La stratégie 
Guadeloupe-first qu'on traite depuis des semaines comme LE plan est 
en réalité une PHASE 1 PRAGMATIQUE de cette ambition plus large — 
pas la vision finale elle-même. Expansion prévue documentée dès 
l'origine : DOM-TOM → national → autres professions (infirmiers, 
orthophonistes, médecins).

Territoires prévus dès le MVP (au-delà de la seule Guadeloupe) : 
Saint-Martin et Saint-Barth (collectivités distinctes, marché kiné 
propre) — enum Region à vérifier si elle les inclut dans le schéma 
actuel.
```

##### 2. LE VRAI DIFFÉRENCIATEUR D'ORIGINE : LA NOTATION (pas le matching)

```
"Différenciateur absolu" (verbatim du PRODUCT_SPEC original, §1) : 
notation des cabinets d'accueil par les remplaçants (PUBLIQUE) + 
évaluation des remplaçants par les cabinets (PRIVÉE, critères 
objectifs uniquement).

⚠️ CONTRAINTE JURIDIQUE VÉRIFIÉE ET STRUCTURANTE (recherche web faite 
à l'époque) : Article R.4321-99 du code de déontologie des 
masseurs-kinésithérapeutes interdit de "calomnier un autre, médire 
de lui, ou se faire l'écho de propos capables de lui nuire" — y 
compris sur les réseaux sociaux/plateformes numériques.

ASYMÉTRIE DE CONCEPTION VOULUE ET DOCUMENTÉE :
| | Notation CABINET (par le remplaçant) | Notation REMPLAÇANT (par le cabinet) |
|---|---|---|
| Visibilité | PUBLIQUE, visible de tous sans inscription | PRIVÉE, visible uniquement des cabinets premium |
| Commentaire libre | OUI, modéré (isPublished:false par défaut, validation admin) | NON — aucun champ de commentaire libre (évite la calomnie entre confrères) |
| Contenu | Score 1-5 + commentaire | Critères OBJECTIFS et FACTUELS uniquement (ponctualité, respect protocole, communication, tenue dossier patient) |
| Le remplaçant voit-il sa propre note ? | — | NON en V1 |

Règles métier associées : une notation ne peut être créée que si un 
Match existe entre les deux profils ; un profil ne peut noter qu'une 
fois par match (unicité matchId + authorId) ; scoreGlobal toujours 
recalculé côté serveur.

🔴 POINT DE VIGILANCE IMMÉDIAT : la feature "Glassdoor du cabinet" 
évoquée récemment dans cette conversation (piste de différenciation 
n°1, prompt déjà rédigé) mentionne des scores dans les deux sens 
(scorePonctualite, scoreQualiteSoins, scoreAccueil, scoreMateriel, 
scoreContrat, scoreAmbiance, trouvés lors de l'audit permissions) 
SANS que cette contrainte déontologique documentée ici ait été prise 
en compte explicitement. À VÉRIFIER EN PRIORITÉ : le système déjà en 
base respecte-t-il bien l'asymétrie (pas de commentaire libre côté 
notation du remplaçant, visibilité restreinte) ? Si un champ de 
commentaire libre existe côté notation candidat, c'est un vrai risque 
déontologique — particulièrement sensible pour Jean-Charles en tant 
que président du SNMKR Guadeloupe.
```

##### 3. MODÈLE ÉCONOMIQUE — plus riche que ce qui était tracé récemment

```
Grille de monétisation d'origine (3 paliers implicites Free/Premium/Pro) :
- Annonce gratuite basique : gratuit sur tous les paliers
- Mise en avant d'annonce (boost) : 9€ / annonce → 9-19€ → 15-29€
- Abonnement recruteur Premium : 39€/mois → 49€/mois → 79€/mois
- Badge "Structure Certifiée" : — → 29€/mois → 49€/mois (attribué 
  aux structures au-dessus de 4/5 avec un minimum d'avis — incitation 
  à bien traiter les remplaçants)
- Publicité ciblée (formation, matériel) : CPM/CPC sur paliers 2-3
- Accès CVthèque remplaçants : 99€/mois (palier 3 uniquement)
- Partenariats syndicaux/institutionnels : forfait annuel (paliers 2-3)

Projections revenus (hypothèses basses) :
- M6 : 20 cabinets premium × 39€ + boosts ≈ 1 200€/mois
- M12 : 80 cabinets × 49€ + pubs + badges ≈ 5 500€/mois
- M24 : 400 structures × 79€ + CVthèque + partenariats ≈ 35 000€/mois
Seuil de rentabilité estimé : M8-M10 avec charges minimisées.

À RECONCILIER avec les questions ouvertes plus récentes (pricing à 
la carte façon Physiorama/LeBonCoin, palier 1 = 46 cabinets) — cette 
grille d'origine est probablement la base à partir de laquelle ces 
questions plus récentes doivent être tranchées, pas un sujet séparé.
```

##### 4. MODULE CESSION & ASSOCIATION — entièrement spécifié à l'origine

```
Module premium avancé, jamais construit à ma connaissance, mais 
entièrement designé :

CADRE JURIDIQUE (vocabulaire validé) : ne JAMAIS dire "cession de 
conventionnement" (interdit) — dire "cession de droit d'accès à la 
patientèle" ou "cession d'activité libérale" ou "entrée en 
association".

TROIS CAS COUVERTS :
1. Cession complète d'activité (retraite, reconversion) — avec 
   estimation de prix AUTOMATIQUE basée sur CA moyen 3 ans × 
   coefficient zone APL (2.5 en très sous-dotée → 1.5 en non 
   prioritaire) + bonus équipement + bonus bail avantageux
2. Poste d'associé (SCM/SEL/SCP) — droit d'entrée, quote-part, 
   charges communes, conditions de sortie
3. Cession partielle de patientèle

Modèle Cession (Prisma) déjà spécifié en détail (voir conversation 
d'origine pour le schéma complet si besoin de le reconstruire).

Mention légale obligatoire sur chaque annonce : "Cette annonce 
concerne la cession de droit d'accès à la patientèle et/ou du 
matériel professionnel. Elle ne constitue pas une cession de 
conventionnement au sens du Code de la Sécurité Sociale [...] Faites 
valider les conditions par un expert-comptable et votre Ordre 
professionnel avant tout engagement."

Accès par plan : Gratuit = consultation seule ; Premium = 1 annonce ; 
Boost = illimité + estimation auto + mise en avant.

STATUT : conforme à la doctrine de prudence déjà appliquée ailleurs 
(🔒 nécessite avis juridique avant implémentation) — mais maintenant 
avec une vraie spec prête si/quand cet avis est obtenu.
```

##### 5. TROIS LEVIERS DE LANCEMENT (stratégie d'origine, plus riche que le volet 1.b actuel)

```
LEVIER 1 — LE GROUPE FACEBOOK (actif immédiat)
Jean-Charles dispose d'un groupe Facebook kinésithérapeutes de 
10 000 membres (à distinguer du groupe "Kinésithérapeutes de 
Guadeloupe" plus petit utilisé récemment pour les tests — vérifier 
lequel est lequel, et si Jean-Charles en est administrateur/a un 
rôle particulier permettant publication croisée automatique).
Actions prévues : annonce officielle avec teaser vidéo 60s, bêta 
gratuite sur invitation (exclusivité), publication croisée 
automatique des annonces du site vers le groupe, sondages réguliers 
(collecte de données + engagement).

LEVIER 2 — LÉGITIMITÉ INSTITUTIONNELLE
SNMKR Guadeloupe : communication officielle, newsletter aux 
adhérents. CPTS Nord Basse-Terre : porte d'entrée vers les médecins 
et structures dès la V2 (cohérent avec le badge "Certifié CPTS" 
discuté récemment, section différenciation piste 5). Partenariats 
IFMK pour capter les jeunes diplômés (cohérent avec l'argument 
Avenant 7 2027 déjà identifié).

LEVIER 3 — SEO DÈS LE MVP
Pages dédiées par région ("Remplacement kiné Guadeloupe", "Emploi 
kiné Martinique"...), fiches établissements indexées (chaque cabinet 
= une page SEO), contenu blog ("Comment bien rémunérer son 
remplaçant", "Checklist accueil assistant").

POSITIONNEMENT DISCRET DU CABINET DE JEAN-CHARLES (prévu dès l'origine) :
Première position dans les résultats région Guadeloupe (sponsoring 
interne non visible), badge "Cabinet Fondateur", accès prioritaire 
aux candidatures avant publication publique. 
COHÉRENT avec ce qui a été effectivement implémenté plus tard dans 
le projet (desirabilityScore avec isFounding=true, score fixe à 10, 
section historique) — bonne nouvelle, cette intention d'origine a 
bien été honorée techniquement.
```

##### 6. AUTRES ÉLÉMENTS FONDATEURS RETROUVÉS (résumé, non détaillés ici)

```
- Territorial algorithm vision (tension intra-territoriale vs 
  nationale) — sections 82-84 de l'ancien document
- Modèle institutionnel à 2 produits : Soignect Territoire (CPTS/MSP, 
  ~99€/mois) + futur Soignect Observatoire (ARS/CGSS, une fois les 
  données accumulées via TraceEvent)
- Principe des 2 langages visuels : sobre Material Design 3 pour les 
  titulaires (payants) vs engageant/visuel pour les remplaçants/
  assistants (moteur d'acquisition gratuit)
- Système de notation post-mission façon Airbnb : déclenchement J+1, 
  relances hebdomadaires jusqu'à J+30
- Limite de 10 messages dans le chat avant de forcer une décision 
  (contrat ou annulation)
- Question RPPS pré-remplie (façon annuaire Doctolib) — nuance 
  juridique déjà posée, avis RGPD/droit de la santé recommandé avant 
  implémentation

Ces éléments sont mentionnés pour mémoire — pas vérifiés un par un 
contre l'état actuel du code. À creuser si Jean-Charles le juge utile.
```

##### RECOMMANDATION IMMÉDIATE

```
1. 🔴 PRIORITÉ : faire vérifier par Claude Code si la feature de 
   notation récemment esquissée/construite (piste "Glassdoor du 
   cabinet") respecte bien l'asymétrie déontologique documentée ici — 
   avant toute diffusion large qui exposerait ce risque à des vrais 
   utilisateurs
2. Clarifier lequel des deux groupes Facebook (10 000 membres 
   national vs "Kinésithérapeutes de Guadeloupe" plus local) est le 
   bon levier de lancement, et si Jean-Charles y a un rôle 
   administrateur permettant l'automatisation prévue à l'origine
3. Décider si l'ambition nationale doit rester présente dans la 
   documentation de vision (même différée), pour ne pas que la phase 
   Guadeloupe soit confondue avec l'objectif final par une future 
   session de travail (Sonnet notamment)
```

---

## PARTIE VI — RÈGLES DE MÉTHODE ÉTABLIES

### Les 7 règles, rapatriées ici le 13/08

Elles vivaient dans `PLAN_PASSATION_SPRINTS.md`, que plus personne ne tient. Ce document les
citait sans les contenir — trois renvois, dont deux vers une règle n°7 **qui n'a jamais existé
dans ce fichier** : il n'en comptait que 6. La règle 7 était pourtant décidée et écrite ici
même (évaluation UX/UI du 03/08), avec la mention « désormais ajoutée au protocole permanent » —
ajout jamais fait. Encore une décision documentée comme livrée sans l'être.

1. **LE GEL** — pousser une idée vers un sprint ultérieur plutôt que la construire tout de
   suite.
2. **LA CHECKLIST DE CHAÎNE** — tout nouveau type / enum / acteur se vérifie sur toute la
   chaîne : inscription → feed → matching → contrat → notifications → partage. *(Le défaut du
   rattachement assistant est exactement ce que cette règle attrape : le feed ouvrait
   l'assistanat aux remplaçants, le rattachement ne suivait pas.)*
3. **LA RELANCE SYSTÉMATIQUE** — tout point « à tester / décider » est relancé à chaque session
   tant qu'il n'est pas confirmé.
4. **L'ALIGNEMENT VARCHAR / ZOD** — toute colonne texte a une limite DB alignée sur le plafond
   de validation du formulaire. *(Deux P2000 en production l'ont imposée.)*
5. **LA VÉRIFICATION AVANT RECONSTRUCTION** — avant de déclarer un fichier perdu ou de
   reconstruire quoi que ce soit, vérifier l'état réel de chaque fichier. Ne pas supposer.
6. **LA VIGILANCE DÉONTOLOGIQUE** — toute feature de notation entre profils respecte
   l'asymétrie de l'article R.4321-99 avant d'être construite.
7. **L'ÉCRITURE OPPOSABLE** — un écran n'affirme jamais ce qu'il n'a pas vérifié. Chaque
   message est rédigé pour le cas nominal ET pour « et si c'est faux ? ». C'est le défaut de
   fond unique identifié le 03/08 après manipulation des 4 parcours.

À quoi s'ajoute la **convention de portée** (en tête de ce document) : tout ✅ dit ce qu'il
couvre.

### Absorption de PRODUCT_SPEC_v1_1_addendum.md (13/08)

L'addendum « ParaBoard v1.1 » (juin 2026, ancien nom du produit) n'était pas une spec mais un
**plan de construction — et il a été exécuté**. Vérifié pièce par pièce contre le code :

| Ce qu'il prévoyait | État réel |
|---|---|
| `/admin/desirability` | ✅ existe |
| `/premium` | ✅ existe |
| Webhook Stripe | ✅ existe |
| `Profile.desirabilityScore/Override/Expiry`, `subscriptionPlan`, `isFounding` | ✅ tous en base |
| `/dashboard/billing` | ❌ jamais construit |

**Trois divergences, le code faisant foi :**

- **`bioTinder` : 280 → 700 caractères.** L'addendum décrit 280 ; la colonne vaut 700 des deux
  côtés (profil et annonce), alignée après deux P2000 en production.
- **Grille tarifaire divisée par ~4, et un 4ᵉ plan.** L'addendum annonce PREMIUM 39 €/BOOST 79 €.
  Réel : PREMIUM **9 €**, BOOST **29 €**, plus un plan **STRUCTURE** (89 €/mois + 20 €/contrat)
  qui n'existait pas — c'est lui qui porte la question de compérage signalée à l'audit
  déontologique.
- **La désirabilité n'ajoute plus de points au score.** L'addendum la décrit comme
  « jusqu'à 10 points ajoutés au score d'affinité ». **Faux depuis le 03/08** : elle a été
  sortie du score et vit uniquement dans l'ORDRE DU FEED, avec disclosure explicite. C'est la
  divergence la plus importante — elle contredit un mécanisme de fond.

Le reste de l'addendum (algorithme de score DeepSeek, comportement des cartes, ordre
d'implémentation par sprints) est soit périmé, soit déjà décrit ailleurs dans ce document, en
version vérifiée. **Rien d'autre n'en a été repris**, et le fichier n'a plus lieu d'être
consulté.

### Éléments livrés pendant le gel de ce document, revérifiés contre le code (13/08)

Entre le 06/08 et le 12/08, ce document était gelé : des travaux ont été livrés sans jamais y
entrer. Revérifiés dans le code, pas recopiés depuis `ROADMAP.md`.

- **`professionLabel` — divergence rendue impossible à la compilation.** `src/lib/professions.ts`
  type ses deux tables en `Record<Profession, string>` : ajouter une valeur à l'enum sans la
  traduire ne compile plus. Deux registres distincts, courant et contractuel.
- **`remunerationBrute` — chaîne complète.** Colonne en base, extraction IA (`annonceAI.ts`,
  5 occurrences), formulaire de création (8), routes POST et PATCH. C'est l'équivalent salarié
  du CA estimé, pour un établissement à qui « rétrocession » ne veut rien dire.
- **Édition d'annonce par `?editId=`** — le formulaire de création sert aussi de formulaire
  d'édition, côté annonce (`missions/create`) comme côté disponibilité
  (`disponibilites/create`). Un seul écran, deux usages.
- **Cartographie générique / kiné-spécifique** — investigation en lecture seule, aucun code.
  Son résultat vit dans `ROADMAP.md` (principe de factorisation) ; rien à documenter ici comme
  comportement.

⚠️ **La « vue liste desktop titulaire » n'existe PAS.** `ROADMAP.md` la porte à la fois comme
close (à verser ici) et comme prompt en file, non envoyé. Le code tranche : **aucune
occurrence**. C'est la file qui a raison. Elle n'est donc pas documentée ici — l'y écrire aurait
créé une spec décrivant une fonctionnalité inexistante, exactement le malentendu du 23/07.

---


#### 🎓 LE MALENTENDU DU 23/07 — quand un ✅ valide une marche et déclare l'escalier praticable

> Trouvé par relecture intégrale d'Opus (03/08, après-coup de la 
> session marathon). C'est la découverte méthodologique la plus 
> importante de tout ce document — elle montre que le défaut de 
> fond identifié dans l'évaluation UX/UI ("l'écran affirme ce qu'il 
> n'a pas vérifié") a aussi infecté LE SUIVI DE PROJET LUI-MÊME, pas 
> seulement le produit.

##### Les faits

```
18/07 (Sprint 3) : "Rattachement compte ASSISTANT à un poste cabinet 
(section 153) — non testé en conditions réelles, test end-to-end 
recommandé"

23/07 : "✅ Test assistant↔poste CONFIRMÉ OK par Jean-Charles — 
c'était le dernier vrai bloquant produit du Sprint 0. Levé."

03/08 (11 jours plus tard, session marathon) : découverte que TOUT 
ce qui vient après le rattachement manuel était cassé - le 
formulaire de couverture ne pouvait pas être soumis, l'assistant ne 
voyait pas ce qu'il publiait, ne pouvait pas le retirer, et le 
rattachement AUTOMATIQUE n'avait jamais fonctionné (toujours pas 
corrigé à ce jour, voir section dédiée).
```

##### Le diagnostic, dans les mots d'Opus

```
"Le test du 23/07 a validé la première marche et déclaré l'escalier 
praticable."

Ce n'est pas un reproche - c'est exactement l'erreur que la règle de 
méthode n°7 vise, et sa découverte PROUVE que cette règle est bien 
placée. Mais elle a une conséquence pratique très concrète : un ✅ 
"vérifié en prod" dans ce document ne dit pas QUELLE PORTION du 
parcours a été vérifiée. Un item marqué clos a masqué une chaîne 
rompue pendant onze jours.
```

##### Trois occurrences de la même famille, trois sessions différentes

```
1. §152 — le type ASSISTANT ne pouvait pas s'inscrire, bloquant 
   "tout le produit gold depuis le début"
2. §161 — un contrat CDD/CDI générait un PDF d'assistanat libéral 
   juridiquement incorrect (ANCÊTRE DIRECT du travail du 03/08 sur 
   isSalariat)
3. Le rattachement assistant (23/07 → 03/08, ci-dessus)

Trois occurrences, trois sessions, même famille : PAS une série de 
maladresses isolées, mais une PROPRIÉTÉ DU PRODUIT à traiter comme 
telle systématiquement, pas au cas par cas.
```

##### ✅ CONVENTION ADOPTÉE — distinguer la portée d'une vérification, symétriquement aux statuts d'attente

```
La légende de ce document distingue déjà finement les statuts 
d'ATTENTE (🟡🟠🔵⚪🔒). Il manquait la distinction symétrique côté 
FAIT : "✅ vérifié en prod" recouvrait aussi bien "mesuré à l'écran 
de bout en bout" que "confirmé sur un seul point d'entrée".

RÈGLE ADOPTÉE À PARTIR DE MAINTENANT : tout ✅ dans ce document doit 
préciser sa PORTÉE entre parenthèses ou en une phrase courte — 
"vérifié de bout en bout" vs "vérifié sur [étape précise], le reste 
de la chaîne non testé". Ne plus jamais laisser un ✅ nu sur un 
parcours à plusieurs étapes sans dire laquelle a été couverte.

Cette convention s'ajoute à la règle de méthode n°7 (PLAN_PASSATION_
SPRINTS.md) — elle en est l'application directe au suivi de projet 
lui-même, pas seulement au produit.
```

---

#### 🎓 ÉVALUATION UX/UI DE FIN DE SESSION — synthèse critique après 4 parcours manipulés en réel (03/08)

> Évaluation à chaud d'Opus, fondée sur la manipulation réelle des 4 
> parcours (une trentaine d'écrans), pas une grille théorique. À 
> conserver intégralement — c'est le document le plus utile de toute 
> la session pour la suite.

##### Ce qui est bon, et sous-estimé

```
1. LA SAISIE TEXTE LIBRE + EXTRACTION — "l'idée la plus forte du 
   produit". Enlève la marche administrative la plus haute sans 
   sacrifier la donnée structurée.
2. LA TIMELINE DU PLANNING — métaphore juste, une ligne par poste, 
   compréhension d'un coup d'œil. "Rare et difficile à concevoir."
3. L'ÉCRITURE — français soigné, vocabulaire adapté au profil, états 
   vides qui expliquent. "Quelqu'un s'en occupe vraiment."
4. LES CONTRATS — modèles sérieux, articles cités, clause Ordre.
```

##### 🔴 LE DÉFAUT DE FOND, UNIQUE ET RÉPÉTÉ

```
"L'écran affirme ce qu'il n'a pas vérifié." PAS une accumulation de 
bugs — UN BIAIS D'ÉCRITURE : le produit rassure par défaut, chaque 
message rédigé pour le cas nominal, jamais "et si c'est faux ?"

Six exemples réels rencontrés dans CETTE session :
- "Aucun candidat disponible" alors qu'un candidat attendait depuis 
  3 swipes
- "Dès qu'un candidat correspond, il apparaît ici" — aucun ne 
  pouvait apparaître
- "Email envoyé !" au-dessus d'un paragraphe disant l'inverse
- Score de compatibilité à 0 — pas un jugement, un calcul jamais fait
- Poste "Confirmé" en vert — sur la foi d'une conversation en cours
- "Détails réservés aux membres" — à un membre déjà connecté

CETTE RÈGLE EST DÉSORMAIS AJOUTÉE AU PROTOCOLE PERMANENT (voir 
PLAN_PASSATION_SPRINTS.md, correction de méthode n°7).
```

##### Trois motifs additionnels, moins graves

```
1. LES IMPASSES — une notif menant à une vitrine sans action, un 
   bouton vers un formulaire non soumissible, un CTA Premium pour un 
   PDF qui n'existera jamais. Le produit propose souvent une action 
   de plus qu'il ne peut en tenir.
2. LE PRODUIT NE MONTRE PAS CE QU'IL FAIT — l'assistant publiait et 
   ne retrouvait rien ; une brique existait, invisible sous une 
   autre. La donnée est là, l'interface ne l'expose pas.
3. LA PROFONDEUR — rattacher un assistant demande de cliquer une 
   période (pas le lien évident), puis dérouler un panneau. Trois 
   niveaux pour une action structurante, ratée du premier coup même 
   par Opus lui-même.
```

##### Ce qu'Opus changerait, dans l'ordre

```
1. Une règle d'écriture opposable (ci-dessus, adoptée)
2. Toute action a une issue — un bouton mène quelque part, un 
   blocage dit comment le lever
3. Montrer à l'utilisateur ce qu'il vient de faire — "le correctif 
   qui a le plus changé le parcours assistant"
4. Alléger le formulaire de publication — texte libre + 4 boutons IA 
   + repli + 2 colonnes + sélecteur + 8 champs + encart prérequis. 
   "L'idée d'origine se noie dans son propre outillage." 
   ⚠️ NOUVEAU CHANTIER DE SIMPLIFICATION À CONSIDÉRER, distinct de 
   ceux déjà identifiés (partage Facebook, etc.)
```

##### Jugement d'ensemble (à retenir mot pour mot)

```
"C'est un produit conçu par quelqu'un qui connaît son métier, avec 
un modèle de données qui le montre. Les défauts ne sont pas des 
maladresses de débutant : ce sont des écarts entre ce que le système 
sait et ce que l'écran raconte, ce qui est typique d'un développement 
rapide où la donnée avance plus vite que la mise en scène.

Pour une bêta, le socle est là. Ce que je surveillerais en priorité 
n'est pas l'esthétique — elle est correcte et cohérente — mais la 
véracité des écrans. Dans un outil où des praticiens engagent des 
contrats, un message qui ment coûte plus cher qu'un bouton mal 
aligné."
```

---

#### CORRECTION DE SUIVI — La vérification déontologique n'était pas "en attente depuis le début" (03/08)

##### Erreur reconnue

```
Sonnet a affirmé à plusieurs reprises que la vérification 
déontologique était "le point le plus ancien, en attente depuis le 
début de la session" - FAUX. Le prompt avait été rédigé le 29/07 
dans une session antérieure, mais jamais confirmé transmis à cette 
session-ci d'Opus. Sonnet a continué à le lister comme "en attente" 
sur la seule base de l'intention de Jean-Charles de l'envoyer, sans 
jamais vérifier la réception réelle - exactement l'erreur de 
méthode déjà identifiée et nommée plus tôt dans cette même session 
(incident ROADMAP.md, fausse alerte timeline) : vérifier avant 
d'affirmer. Leçon non appliquée à son propre suivi.

Conséquence limitée : l'audit finalement mené (en réponse à "comment 
vérification déontologique ?") est excellent et couvre largement le 
besoin - juste une reformulation nécessaire, pas de perte réelle.
```

---

#### 🚨 DÉCOUVERTE STRUCTURELLE — Deux PRODUCT_SPEC.md divergents, source des malentendus répétés (03/08)

##### Le problème, nommé clairement

```
Le PRODUCT_SPEC.md tenu par Sonnet dans cette conversation (celui-ci) 
N'EST PAS le PRODUCT_SPEC.md que lit Opus (celui du dépôt réel, 
réécrit par Opus le 30/07 - déjà flagué comme risque à ce moment-là, 
jamais réconcilié depuis).

CONSÉQUENCE CONCRÈTE, 4 OCCURRENCES EN UNE SEULE JOURNÉE : un prompt 
cite une section de CE document comme source ("lis PRODUCT_SPEC.md, 
section X") ; Opus consulte SON document (le dépôt), ne trouve pas 
la section, rapporte à raison qu'elle "n'existe pas" :
1. /venir-en-guadeloupe
2. "Mes recherches de remplacement" (déjà trouvé et corrigé plus haut)
3. Section "STRATÉGIE DE MARCHÉ"
4. Section "investigation inscription 03/08"

MOTIF IDENTIFIÉ PAR OPUS : "mes investigations te sont rendues en 
conversation, tu me demandes d'implémenter, donc rien n'atterrit 
dans la spec [du dépôt] — et le prompt suivant la cite comme source."
```

##### ✅ SOLUTION ADOPTÉE (03/08) — Opus écrit sa propre spec après chaque investigation

```
Désormais : à la fin de CHAQUE investigation (même en lecture seule, 
même sans modification de code), Opus écrit une section de spec 
DIRECTEMENT DANS LE DÉPÔT. Coût : un commit de documentation par 
investigation. Bénéfice : élimine le décalage à la racine - le 
document qu'Opus lit devient le document qu'il vient d'écrire.

RÔLE DE CE DOCUMENT-CI (tenu par Sonnet) DÉSORMAIS CLARIFIÉ : mémoire 
de conversation et vue d'ensemble stratégique pour Jean-Charles, PAS 
la source que Opus doit citer dans ses prompts. Les prompts futurs 
rédigés par Sonnet ne devraient plus dire "lis PRODUCT_SPEC.md, 
section X" en référence à CE document - soit reformuler le contexte 
nécessaire directement dans le prompt, soit référencer la vraie spec 
du dépôt une fois qu'Opus l'aura mise à jour.
```

##### Ce que ça implique pour la suite

```
- Les deux documents (celui-ci et celui du dépôt) vont continuer de 
  diverger sur le contenu FUTUR sauf réconciliation périodique - à 
  faire de temps en temps si besoin (demander à Opus un export de sa 
  version pour comparaison), mais pas urgent vu la nouvelle règle 
  d'écriture d'Opus qui rend SA version fiable au jour le jour.
- Ce document-ci reste la référence pour tout ce qui a été DÉCIDÉ 
  dans cette conversation (arbitrages produit, décisions de Jean-
  Charles) - mais plus la référence technique pour Opus.
```

##### Statut

```
✅ Règle adoptée. Prompt/consigne à faire suivre à Opus : écrire 
systématiquement dans le dépôt, même en lecture seule.
```

##### ⚠️ COMPLÉMENT (06/08) — la règle ci-dessus ne suffit pas, mesuré deux fois

```
CONSTAT : « Opus écrit dans le dépôt » ne protège de rien si la
réécriture suivante de ce fichier repart d'une copie figée. Opus a
écrit dans le dépôt, DEUX FOIS, et les deux fois la régénération
suivante a écrasé son travail :

  1. commit 48033be (correction d'attribution) → écrasé par bf254cc
  2. commit 94bf35b (section scoring réécrite)  → écrasé le 06/08

La seconde régénération n'était pas un retour en arrière volontaire :
elle a produit « version d'avant + 117 lignes nouvelles, ZÉRO
suppression ». Signature d'un remplacement complet du fichier à
partir d'une base qui n'a jamais contenu les commits d'Opus.

CE QUI A ÉTÉ PERDU PUIS RÉTABLI DEUX FOIS : la correction établissant
que « Julien 78 / Jean-Charles 23 » ne démontre PAS le plafond à 80
(aucun des deux camps n'avait coché de critère ; l'écart vient d'une
annonce modifiée après le swipe). Réaffirmée comme preuve mesurée à
chaque régénération.

CE QU'IL FAUT À LA PLACE, pour qui régénère ce fichier :
  git pull, PUIS fusionner ses ajouts dans la version du dépôt.
  Jamais un remplacement complet à partir d'une copie locale.

Sans ça, chaque correction technique d'Opus a une durée de vie d'une
régénération, et les erreurs corrigées reviennent à l'identique.
```

---
