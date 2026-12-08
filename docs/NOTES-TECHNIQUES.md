# Note technique : bonnes pratiques pour la mise en production

Note courte pour la future version réelle. Les points juridiques (RGPD, LCEN, DSA) sont à valider par un juriste.

## 1. Sécurité des instances

- **Isolation :** un conteneur par client (Jellyfin lancé sous un utilisateur non privilégié, sans `--privileged`), un volume de stockage dédié par client, aucun montage partagé entre instances. Réseau : chaque instance n'expose que son reverse proxy, et le trafic entre instances est interdit (politique réseau par défaut « deny »).
- **GPU partagé :** passer le périphérique en lecture seule via le runtime du conteneur (`/dev/dri` ou NVIDIA Container Toolkit), plafonner les transcodages à 2 par instance côté orchestrateur, pas seulement dans Jellyfin.
- **Accès :** le compte administrateur Jellyfin est créé par le client au premier lancement, avec un mot de passe robuste imposé. Espace client protégé par 2FA. SFTP en chroot sur le seul volume du client, authentification par clé recommandée, mot de passe désactivable. Limitation de débit et `fail2ban` sur la connexion web et le SFTP.
- **Mises à jour :** images Jellyfin reconstruites et redéployées à chaque version de sécurité, avec une fenêtre de maintenance annoncée. Scan des images (Trivy ou équivalent) dans la CI.
- **Sauvegardes :** sauvegarder la configuration et les métadonnées de chaque instance (base Jellyfin, comptes, profils). Les fichiers médias restent sous la responsabilité du client, à écrire noir sur blanc dans les CGU.

## 2. Chiffrement

- **En transit :** TLS 1.2 minimum (1.3 de préférence) sur tous les sous-domaines, avec un certificat wildcard `*.lanterne.example` obtenu par challenge DNS-01 (Let's Encrypt) et renouvelé automatiquement. HSTS activé. SFTP uniquement, pas de FTP en clair. WebDAV seulement en HTTPS.
- **Au repos :** disques chiffrés (LUKS ou chiffrement natif du stockage objet). Clés gérées hors des serveurs de données (KMS / Vault).
- **Secrets :** clés Stripe, secret de webhook et identifiants d'infrastructure dans un gestionnaire de secrets, jamais dans le dépôt ni dans le front. Le front ne voit au plus que la clé publiable `pk_...`.

## 3. RGPD

- **Registre des traitements :** comptes clients, facturation, journaux techniques et support, avec pour chacun sa finalité, sa base légale (contrat, obligation légale) et sa durée de conservation.
- **Minimisation :** l'e-mail et le sous-domaine suffisent pour créer une instance. Les données de carte restent chez Stripe et ne transitent jamais par vos serveurs.
- **Sous-traitants :** signer un DPA avec Stripe et avec l'hébergeur de l'infrastructure. En cas de transfert hors UE, documenter l'encadrement (clauses contractuelles types, Data Privacy Framework).
- **Contenus des bibliothèques :** ne pas les inspecter, sauf sur réquisition légale ou signalement précis (procédure de notification et retrait via `abuse@`).
- **Obligations d'hébergeur (France) :** conserver les données d'identification des clients pendant la durée légale (décret 2021-1362 : à confirmer avec le juriste) et désigner un point de contact pour les signalements (DSA).
- **Fin de contrat :** supprimer l'instance et ses volumes à l'issue d'un délai annoncé (par exemple 7 jours pour récupérer ses fichiers), puis purger les sauvegardes de configuration selon le registre.
- **Droits des personnes :** accès, rectification, effacement et portabilité depuis l'espace client ou par e-mail au DPO. Mentionner le droit de réclamation auprès de la CNIL.

## 4. Intégration Stripe Checkout et webhooks

Le front (`app.js`, `startStripeCheckout`) appelle `POST /api/checkout-sessions` avec `{ plan, subdomain }`, puis redirige vers l'`url` renvoyée. Passer `SIMULATION = false` pour l'activer.

Côté serveur (exemple Node / Express) :

```js
// Les prix vivent côté serveur : le client n'envoie qu'un identifiant de plan.
const PRICES = { trial: 'price_xxx_trial', '1m': 'price_xxx_1m', '3m': 'price_xxx_3m', '12m': 'price_xxx_12m' };

app.post('/api/checkout-sessions', express.json(), async (req, res) => {
  const { plan, subdomain } = req.body;
  if (!PRICES[plan] || !/^[a-z0-9](?:[a-z0-9-]{1,28})[a-z0-9]$/.test(subdomain)) {
    return res.status(400).json({ error: 'Plan ou sous-domaine invalide' });
  }
  // Réserver le sous-domaine (statut "pending") avant de créer la session.
  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    line_items: [{ price: PRICES[plan], quantity: 1 }],
    client_reference_id: subdomain,
    metadata: { plan, subdomain },
    success_url: 'https://lanterne.example/merci?session_id={CHECKOUT_SESSION_ID}',
    cancel_url: 'https://lanterne.example/pricing.html?plan=' + plan,
  });
  res.json({ url: session.url });
});

// Webhook : corps BRUT obligatoire, sinon la vérification de signature échoue.
app.post('/api/stripe/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, req.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    return res.status(400).send('Signature invalide');
  }
  // Idempotence : Stripe peut renvoyer le même événement plusieurs fois.
  if (await alreadyProcessed(event.id)) return res.json({ received: true });

  if (event.type === 'checkout.session.completed' && event.data.object.payment_status === 'paid') {
    await queueProvisioning(event.data.object.metadata); // file de travail, pas de provisionnement synchrone
  }
  // Moyens de paiement différés :
  // checkout.session.async_payment_succeeded → provisionner
  // checkout.session.async_payment_failed    → libérer le sous-domaine
  await markProcessed(event.id);
  res.json({ received: true }); // répondre 2xx vite ; le travail long se fait dans la file
});
```

Points clés :
- Ne jamais provisionner sur le retour navigateur (`success_url`) : seul le webhook signé fait foi.
- Les montants sont fixés par les Price IDs côté serveur, jamais par le client.
- Tester en local avec `stripe listen --forward-to localhost:3000/api/stripe/webhook`.
- Pour les remboursements, écouter `charge.refunded` afin de suspendre l'instance selon la politique affichée.
- Les formules sont en paiement unique (`mode: 'payment'`). Un renouvellement automatique demanderait des Prices récurrents (`mode: 'subscription'`) et une mise à jour des CGU.
