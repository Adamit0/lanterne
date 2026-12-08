# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static HTML5 / CSS3 / vanilla JS, no build step (user brief). Files: index.html, pricing.html, styles.css, app.js, plus secondary pages.

## Users

Private individuals who own a personal media collection (home videos, disc backups, purchased DRM-free music/ebooks/audiobooks, public-domain and free-licensed works) and want it playable everywhere without running a home server.

## Product Purpose

"Lanterne" (name chosen by Claude on user's delegation) rents a private, isolated Jellyfin instance: storage, GPU transcoding and delivery. Customer uploads and owns their files; service sells hosting only. Success: visitor understands the value of high-bitrate Direct Play of their own files, starts the 24 h / 1 USD trial.

## Positioning

Turnkey self-hosting: the control and fidelity of a home server (original files, lossless audio, no re-encode) without hardware, ports, or maintenance.

## Operating Context

Upload via web browser, SFTP, rclone/WebDAV. Playback via Jellyfin web, mobile apps, native Jellyfin clients, TV apps (Android TV, Google TV, Fire TV, Apple TV, Roku, LG webOS; Samsung Tizen via external HDMI stick). Dedicated subdomain, auto-provisioned ~1 min after payment.

## Capabilities and Constraints

- 5 simultaneous streams; 2 concurrent GPU-accelerated HD transcodes (shared GPU pool); 5 user profiles.
- 4K Direct Play incl. Dolby Vision / HDR10; lossless audio passthrough (TrueHD Atmos).
- Offline sync (downloads), request manager, video/audio/reading libraries (EPUB, CBZ/CBR, M4B, FLAC).
- Pricing: 24 h trial 1 USD; 1 month 20 USD; 3 months 50 USD; 12 months 150 USD.
- OPEN: storage per instance. User answered "la totalité" (entire cluster); not displayable as a per-customer figure. Shown as placeholder [X To] with fair-use note until defined.
- Not shown: any pre-loaded catalog or catalog-size figures. Instances ship empty; library = customer's own files.
- Payment: simulated checkout; Stripe Checkout integration point.

## Brand Commitments

Dark, elegant, cinema/tech (user brief). French copy. WCAG AA, keyboard nav, mobile-first.

## Evidence on Hand

None: no customers, testimonials, uptime stats or press. Do not fabricate. Legal texts are templates for lawyer review.

## Product Principles

Honest numbers only; the customer's files stay theirs and private.
