# 🚀 Guide de Configuration des Paiements AgroRente

## 📋 Résumé (2 minutes)

```
1. Créer compte CinetPay → https://client.cinetpay.com/
2. Récupérer clés API (Sandbox)
3. Copier dans .env
4. npm run dev
5. Tester un paiement
```

---

## 1️⃣ CINETPAY - Configuration

### Étape 1 : Créer un compte
- Aller sur : https://client.cinetpay.com/
- Cliquer "S'inscrire" (gratuit)
- Valider l'email

### Étape 2 : Accéder aux clés API
1. Se connecter au dashboard
2. Menu : **Intégration** → **Clés API**
3. Copier ces 2 valeurs :
   - **API Key** (longue chaîne)
   - **Site ID** (plus court, ex: 123456)

### Étape 3 : Remplir le fichier .env
```bash
# Ouvrir le fichier .env
VITE_CINETPAY_APIKEY= coller_votre_api_key_ici
VITE_CINETPAY_SITE_ID= coller_votre_site_id_ici
VITE_CINETPAY_MODE=SANDBOX
```

> ⚠️ **Important** : Mode `SANDBOX` = argent fictif (test). Mode `PRODUCTION` = argent réel.

---

## 2️⃣ FLUTTERWAVE (Optionnel - pour Togo, M-Pesa)

### Étape 1 : Créer compte
- Aller sur : https://dashboard.flutterwave.com/
- S'inscrire gratuitement

### Étape 2 : Activer le mode Test
1. Dans le dashboard, basculer "Test Mode" (en haut)
2. Menu : **Settings** → **API Keys**
3. Copier :
   - **Public Key** (commence par FLWPUBK_TEST-)
   - **Secret Key** (commence par FLWSECK_TEST-)
   - **Encryption Key**

### Étape 3 : Remplir .env
```bash
VITE_FLUTTERWAVE_PUBLIC_KEY=FLWPUBK_TEST-xxx
VITE_FLUTTERWAVE_SECRET_KEY=FLWSECK_TEST-xxx
VITE_FLUTTERWAVE_ENCRYPTION_KEY=xxx
VITE_FLUTTERWAVE_SANDBOX=true
```

---

## 3️⃣ Tester le Paiement

### Lancer l'application
```bash
npm run dev
```

### Tester un paiement
1. Aller sur : http://localhost:5173
2. Se connecter (créer un compte si besoin)
3. Aller dans "Abonnement" ou "Tarifs"
4. Choisir un plan (ex: Pass Campagne - 2000 FCFA)
5. Cliquer "Payer"

### Ce qui doit se passer
| Scénario | Résultat attendu |
|----------|------------------|
| En localhost | Popup CinetPay sandbox s'ouvre |
| Numéro test | Entrer `07 07 07 07 07` |
| Validation | Redirection vers `/payment-success` |
| Base de données | Nouvelle commande créée (status: completed) |

---

## 4️⃣ Numéros de Test par Pays

### CinetPay (UEMOA)
```
Bénin :     01 XX XX XX XX
Sénégal :   77 XX XX XX XX
Côte d'Ivoire: 07 XX XX XX XX
Burkina :   07 XX XX XX XX
Mali :      20 XX XX XX XX
```

### Flutterwave
```
Ghana :     054709929220 (succès)
Ghana :     054709929221 (échec)
Kenya :     254709929220
Nigeria :   08012345678
```

---

## 5️⃣ Dépannage

### Problème : "Le SDK CinetPay n'est pas chargé"
**Solution** : Le SDK doit être chargé dans le HTML. Vérifier que ce script est dans `index.html` :
```html
<script src="https://client.cinetpay.com/v1/sdk.js"></script>
```

### Problème : "API Key invalide"
**Solution** : 
1. Vérifier que c'est bien la clé **Sandbox** (pas Production)
2. Pas d'espaces dans la clé
3. Redémarrer `npm run dev` après modification du .env

### Problème : Redirection ne fonctionne pas
**Solution** : La page `/payment-success` doit exister dans le router

---

## 6️⃣ Passer en Production (quand tout est testé)

### CinetPay
1. Dans le dashboard, demander l'activation Production
2. Fournir documents KYC (identité, entreprise)
3. Obtenir les clés Production
4. Changer `.env` :
```bash
VITE_CINETPAY_MODE=PRODUCTION
VITE_CINETPAY_APIKEY= nouvelle_clé_production
```

### Flutterwave
1. Basculer dashboard en "Live Mode"
2. Utiliser les clés Live (sans "TEST")
3. Changer `.env` :
```bash
VITE_FLUTTERWAVE_SANDBOX=false
```

---

## 📞 Support

| Service | Support |
|---------|---------|
| CinetPay | support@cinetpay.com |
| Flutterwave | support@flutterwavego.com |

---

## ✅ Checklist de Validation

- [ ] Compte CinetPay créé
- [ ] Clés API copiées dans .env
- [ ] `npm run dev` lancé sans erreur
- [ ] Test paiement réussi (mode dev bypass)
- [ ] Test paiement réussi (vrai popup CinetPay)
- [ ] Commande visible dans PocketBase
- [ ] Abonnement activé sur le compte utilisateur

---

**Dernière mise à jour** : Avril 2024
