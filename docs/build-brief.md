# Build brief — Lanterne (contrat de design + contenu)

> **Mise à jour 2026-12-08 :** la section « Visual world » (« chaîne du signal ») est remplacée par l'univers « Soirée de première » (nuit prune, or de marquise, couleurs bonbon, animations à ressort) défini dans `styles.css`. Les données produit et les tableaux restent valables.

Read PRODUCT.md first. All copy in French. Static site: HTML5, one `styles.css`, one `app.js`, no framework, no build, no external CDN (fonts are self-hosted in `assets/fonts/`). Mobile-first, WCAG AA, keyboard-complete.

## Product truth (never contradict)

- Lanterne rents a **private, isolated Jellyfin instance**. It ships **empty**: the customer uploads their own files (home videos, personal disc backups, DRM-free purchases, public-domain / free-licensed works). Lanterne sells hosting, storage, GPU transcoding, delivery. Never imply a provided catalog, never show catalog sizes, never name streaming brands (say "streaming compressé (SVOD) typique").
- Specs: 5 simultaneous streams; 2 concurrent HD transcodes, GPU-accelerated (shared high-performance GPU pool); 5 configurable user profiles; native 4K Direct Play incl. Dolby Vision and HDR10; lossless audio passthrough (Dolby TrueHD Atmos); offline sync (downloads in the apps); built-in request manager (household profiles suggest additions, the owner manages the list); libraries: video (films, séries), audio (musique, livres audio), reading (ebooks, mangas, comics).
- Apps: Jellyfin web interface, mobile apps, native Jellyfin clients. TV: Android TV, Google TV, Fire TV, Apple TV, Roku, LG webOS; Samsung Tizen via an external HDMI stick.
- Import: upload in the browser, SFTP, rclone / WebDAV.
- Deployment: dedicated subdomain `<nom>.lanterne.example`, automatic provisioning in about 1 minute after payment, CDN included.
- Storage per instance: placeholder text `[X To]` followed by "— usage raisonnable, à définir" wherever storage is mentioned. Do not invent a number.
- Prices (USD): Essai 24 h = 1 ; 1 mois = 20 ; 3 mois = 50 (badge "Remise progressive", ≈ 16,67 $/mois, −17 % vs mensuel) ; 12 mois = 150 (badge "Meilleure valeur", 12,50 $/mois, −37,5 %). French number format (comma decimals, narrow space before %/$ is fine).
- No testimonials, customer counts, uptime %, press logos, ratings. None exist.

## Visual world: "chaîne du signal"

A mastering-room spec sheet. The page reads like a calibrated signal path from the file to the screen. The signature element is **bitrate drawn to scale**: horizontal bars whose lengths are proportional to real Mb/s values, so the difference between a compressed stream and an original file is seen, not claimed.

Palette (CSS custom properties, OKLCH, defined once in `:root`):
- `--ink-0: oklch(0.16 0.008 60)` page ground (warm near-black)
- `--ink-1: oklch(0.20 0.009 60)` panels
- `--ink-2: oklch(0.25 0.010 60)` raised / hover
- `--line: oklch(0.36 0.010 60)` hairlines (1px)
- `--text: oklch(0.95 0.010 80)` primary text
- `--text-2: oklch(0.80 0.012 75)` secondary text (never darker than this on --ink-1)
- `--lamp: oklch(0.82 0.15 78)` the one accent: amber projector lamp. Used for primary CTA background (with `--ink-0` text), active/selected states, focus rings, and the "original file" bars.
- `--lamp-dim: oklch(0.82 0.15 78 / 0.14)` tints for selected backgrounds.
- `--cool: oklch(0.70 0.06 240)` steel blue, ONLY to encode "compressed stream" in bars, table headers of that column and legends. Never decorative.
- `--danger: oklch(0.72 0.16 28)` form errors only.

Type:
- `Archivo` (variable, self-hosted, `assets/fonts/archivo-latin*.woff2`) for everything textual. Display headings weight 800, `letter-spacing: -0.03em`, `text-wrap: balance`, h1 `clamp(2.5rem, 6.2vw, 5.25rem)` line-height 1.02; h2 `clamp(1.9rem, 3.6vw, 3rem)`; body 1.0625rem / 1.6, measure max 68ch.
- `IBM Plex Mono` 400/700 (self-hosted) ONLY for measurements and technical values: bitrates, codecs, file names, folder trees, spec values, subdomain preview. Not for headings or labels-as-costume.
- `font-variant-numeric: tabular-nums` on prices, tables and bar values.
- @font-face (paths relative to styles.css at project root): Archivo `font-weight: 100 900`, `src: url("assets/fonts/archivo-latin.woff2")` plus `archivo-latin-ext.woff2` with a latin-ext unicode-range; IBM Plex Mono 400 and 700 from `assets/fonts/ibm-plex-mono-{400,700}-latin.woff2` (+ `-latin-ext`). `font-display: swap`.

Layout and components:
- Container max 1200px, side padding `clamp(1.25rem, 4vw, 3rem)`. Section spacing `clamp(5rem, 10vw, 8rem)`. More space above headings than below.
- Asymmetric compositions (e.g. 5/7 column splits on desktop), single column on mobile.
- Features are presented as a **spec sheet**: a `<dl>` in two columns with 1px `--line` rules between rows (term left in Archivo 600, value right, technical values in mono). NOT a grid of icon+title+text cards.
- Panels: `--ink-1` background, 1px `--line` border, radius 6px max. Shadows only on the dialog and on the floating header: offset + soft blur (`0 18px 40px -12px oklch(0 0 0 / 0.6)`).
- Icons: authored inline SVG, 24px viewBox, `stroke: currentColor`, `stroke-width: 1.5`, round caps, `aria-hidden="true"`. No emoji, no unicode glyphs as icons.
- Logo: inline SVG mark (simple projector lens: a circle with an inner ring and a short light-beam line) + wordmark "Lanterne" in Archivo 800.
- Buttons: primary = `--lamp` bg, `--ink-0` text, weight 700, radius 4px, min height 44px; secondary = 1px `--text-2` border, transparent. Hover: primary lightens slightly + translateY(-1px); active returns. Disabled: 50% opacity, `cursor: not-allowed`. Loading: label swaps to "Traitement…" with `aria-busy="true"`.

BANS (do not do any of these): eyebrow/kicker labels above headings; gradient text; glassmorphism/backdrop-blur decoration; colored side-stripe borders on boxes; hard offset shadows; emoji icons; same-size icon cards as page structure; big-number "hero metrics" row; section numbers 01/02/03 (the 3-step setup sequence is the one exception); monospace headings.

Browser surfaces (required): `::selection { background: var(--lamp); color: var(--ink-0) }`, `caret-color: var(--lamp)`, `:focus-visible { outline: 2px solid var(--lamp); outline-offset: 3px }`, `scrollbar-color: var(--line) var(--ink-0)`, links `text-underline-offset: 0.22em`, `color-scheme: dark`, skip link "Aller au contenu" visible on focus.

Motion: ONE authored moment — bitrate bars grow from their left edge (`transform: scaleX()` from 0 to 1, `transform-origin: left`, 1100ms `cubic-bezier(0.16, 1, 0.3, 1)`, staggered 90ms) when their chart enters the viewport (IntersectionObserver). Default state (no JS, or `prefers-reduced-motion: reduce`) = bars fully drawn: JS adds a class to arm the animation only when motion is allowed. Everything else: 150–200ms color/background transitions only.

## Shared shell (every page)

- `<header>` sticky: logo link to index.html; nav: Accueil (index.html), Tarifs (pricing.html), Qualité (index.html#qualite), Livres & audio (lecture.html), FAQ (faq.html), Contact (contact.html); CTA button "Essai 24 h — 1 $" → `pricing.html?plan=trial`. `aria-current="page"` on the active link. Under 900px: menu button (`aria-expanded`, `aria-controls`), nav panel toggles, Escape closes and returns focus to the button.
- `<footer>`: nav repeat, legal links (legal.html#mentions, #cgu, #remboursement, #confidentialite), abuse contact `abuse@lanterne.example`, line "Maquette fonctionnelle — textes juridiques et données d'infrastructure à personnaliser et faire valider."
- `<html lang="fr">`, meta description, viewport, `<main id="contenu">`, one h1 per page, logical heading order, meaningful SVG graphics get `role="img"` + `<title>`.

## Bitrate chart component (reused on index and lecture)

Markup: `<figure class="bitrate">` with rows; each row = label (Archivo), bar track (`--ink-2`), bar fill (`--cool` compressed, `--lamp` original) with `style="--v: <value>; --max: <scale>"`, width = value/max, value printed in mono (e.g. `68 Mb/s`). `<figcaption>`: "Valeurs indicatives ; le débit réel varie selon le titre, l'encodage et la plateforme." Each figure has a visually hidden sentence summarising the comparison; the same data also lives in a real `<table>` next to it.

## Tables

Real `<table>` with `<caption>`, `<th scope>`; compressed-column headers tinted `--cool`, original-file column header tinted `--lamp`. Narrow screens: wrapper `overflow-x: auto`, `tabindex="0"`, `role="region"`, `aria-labelledby` the caption. Tabular numerals.

### Données comparatives (use these values)

Vidéo — columns "Streaming 1080p compressé (typ.)", "Streaming 4K compressé (typ.)", "Remux 4K — votre fichier en Direct Play":
- Résolution: 1920×1080 | 3840×2160 | 3840×2160
- Débit vidéo: 5–8 Mb/s | 15–25 Mb/s | 40–100 Mb/s (souvent 50–70)
- Codec vidéo: H.264/AVC ou HEVC | HEVC / AV1 | HEVC Main 10 (tel que sur le disque)
- Couleur: 8 bits SDR | 10 bits HDR10 / Dolby Vision (profil 5/8) | 10 bits HDR10 / Dolby Vision (profil 7/8)
- Audio: Dolby Digital Plus 5.1 | Dolby Digital Plus Atmos (avec perte) | Dolby TrueHD Atmos (sans perte)
- Débit audio: 384–640 kb/s | 768 kb/s | 3–8 Mb/s
- Recompression: oui, par la plateforme | oui, par la plateforme | aucune
Bars (max 80): 1080p 6.5, 4K compressé 18, Remux 4K 68 (unit Mb/s).

Musique — "Streaming AAC/Ogg (typ.)", "CD en FLAC 16 bits / 44,1 kHz", "FLAC 24 bits / 96 kHz": débit 256–320 kb/s | ≈ 700–1 000 kb/s (PCM 1 411 kb/s) | ≈ 2 500–3 500 kb/s ; compression avec perte | sans perte | sans perte ; plage dynamique ≈ 96 dB (selon source) | 96 dB | 144 dB théoriques. Bars (max 3500, unit kb/s): 320, 900, 3000.

Livres audio — "MP3 64 kb/s mono (typ.)", "M4B AAC 128 kb/s", "M4B ALAC (sans perte)": chapitres non | oui | oui ; reprise de lecture: selon le lecteur | oui | oui ; taille pour 10 h ≈ 280 Mo | ≈ 560 Mo | ≈ 2–3 Go.

Lecture — rows: EPUB (texte recomposable, police et taille réglables, 1–5 Mo, lecteur web Jellyfin) ; PDF (mise en page figée, beaux-livres et documents) ; CBZ/CBR (archive des images d'origine PNG/JPEG sans recompression, 50–300 Mo par volume, lecture page à page ou double page) ; versus "images web recompressées" (JPEG/WebP qualité réduite, 10–40 Mo, artefacts sur trames et aplats).

## Copy tone

Precise, calm, technical but readable by a beginner. Short sentences. Explain jargon once (Direct Play, transcodage, remux, sans perte). No hype words ("révolutionnaire", "ultime", "illimité"). Controls name their action ("Démarrer l'essai", "Payer 50 $"). Errors name the problem and the fix.
