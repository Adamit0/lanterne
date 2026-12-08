# Lanterne — site vitrine et tarifs

Site vitrine statique (HTML5, CSS3, JavaScript vanilla, sans build) pour un service
d'hébergement Jellyfin personnel. Thème sombre cinéma/tech, mobile-first, WCAG AA,
navigation clavier.

## Carte du site

```
.
├── index.html          Accueil : hero, démo de bibliothèque, comparatif qualité,
│                       spec sheet, appareils, étapes, tarifs, FAQ, CTA
├── pricing.html        Tarifs : sélecteur de durée, récapitulatif, tableau comparatif,
│                       FAQ, checkout simulé en <dialog>
├── lecture.html        Livres, BD et audio : formats, débits, tableaux, arborescence
├── faq.html            ~17 questions techniques groupées par thème
├── legal.html          Mentions légales, CGU, remboursement, confidentialité
├── contact.html        Formulaire de contact validé + adresses support@ / abuse@
├── styles.css          Design system unique (tokens, composants, responsive)
├── app.js              JS partagé (nav, onglets, graphiques, filtres, checkout, contact)
├── README.md           Ce fichier
├── PRODUCT.md          Contexte produit
├── docs/
│   ├── build-brief.md  Contrat de design et de contenu
│   └── plan.md         Découpage des étapes
└── assets/
    └── fonts/
        ├── archivo-latin.woff2
        ├── archivo-latin-ext.woff2
        ├── ibm-plex-mono-400-latin.woff2
        ├── ibm-plex-mono-400-latin-ext.woff2
        ├── ibm-plex-mono-700-latin.woff2
        └── ibm-plex-mono-700-latin-ext.woff2
```

## Ouvrir le site en local

Aucune dépendance à installer. Servez le dossier avec n'importe quel serveur
statique (l'ouverture directe en `file://` fonctionne aussi, mais un serveur est
préférable pour les polices et le comportement du `<dialog>`) :

```
python3 -m http.server 8000
```

Puis ouvrez <http://localhost:8000/>.

## Où modifier les éléments de marque

- **Nom de marque « Lanterne »** : dans le logo (`<span class="logo-word">`), les
  `<title>`, les métadonnées et le pied de page de chaque page HTML. Le nom
  apparaît aussi dans les adresses e-mail et le domaine.
- **Domaine `lanterne.example`** : recherchez `lanterne.example` dans les fichiers
  HTML et dans `app.js` (aperçu du sous-domaine, URL d'instance, adresses e-mail).
- **Stockage `[X To]`** : présent dans `index.html` (spec sheet), `pricing.html`
  (récapitulatif et description) et `faq.html`. Remplacez la valeur et ajustez la
  mention « usage raisonnable, à définir ».
- **Prix** : les tarifs vivent à deux endroits à garder synchronisés :
  - l'objet `PLANS` au début de `app.js` (calcul du récapitulatif et du paiement) ;
  - le tableau comparatif, les sélecteurs et les libellés de `pricing.html`, ainsi
    que les cartes de tarifs de `index.html`.

## Point d'intégration Stripe

Le checkout est **simulé** par défaut. Dans `app.js` :

1. `var SIMULATION = true;` en haut du fichier : passez-le à `false` pour utiliser
   la vraie intégration.
2. `function startStripeCheckout(order)` : envoie `POST /api/checkout-sessions`
   avec l'identifiant de plan et le sous-domaine, reçoit `{ url }` puis redirige
   via `window.location.assign(url)`.

Les prix doivent être définis côté serveur sous forme d'**identifiants de prix
Stripe** (Price IDs). Ne faites jamais confiance à un montant envoyé par le
client : le serveur crée la session à partir du Price ID correspondant au plan.

## Placeholders à remplacer

- `[X To]` — stockage par instance (dans plusieurs pages).
- `[raison sociale]`, `[forme]`, `[capital]`, `[siège]`, `[RCS/SIREN]`, `[TVA]`,
  `[directeur de publication]`, `[hébergeur]` (+ adresse et contact) — mentions
  légales.
- `[à définir]` — droit applicable et juridiction compétente (CGU).
- `[X h]` — seuil d'indisponibilité ouvrant droit à un remboursement au prorata.
- `[contact DPO]` — contact du délégué à la protection des données.
- Durées de conservation RGPD et politique de sauvegarde — encore à définir.

Les textes juridiques sont des **modèles à faire valider par un juriste**. La
maquette affiche un rappel explicite en pied de page.

## Note technique

Bonnes pratiques (sécurité, chiffrement, RGPD, webhooks Stripe) : [docs/NOTES-TECHNIQUES.md](docs/NOTES-TECHNIQUES.md).
