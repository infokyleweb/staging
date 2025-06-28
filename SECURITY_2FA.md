# Système d'Authentification à Deux Facteurs (2FA)

## Vue d'ensemble

Le système Agents intègre maintenant un système d'authentification à deux facteurs (2FA) obligatoire pour renforcer la sécurité et empêcher le partage de comptes entre avocats.

## Fonctionnalités de Sécurité 2FA

### 1. Authentification en Deux Étapes
- **Étape 1** : Vérification des identifiants (email + mot de passe)
- **Étape 2** : Vérification du code 2FA (SMS ou Email)
- Connexion complétée uniquement après les deux étapes

### 2. Méthodes de Livraison
- **Email** : Code envoyé à l'adresse email de l'avocat (par défaut)
- **SMS** : Code envoyé au numéro de téléphone (si disponible)
- Sélection automatique basée sur la disponibilité du numéro de téléphone

### 3. Codes de Sécurité
- **Format** : Codes à 6 chiffres numériques
- **Durée de vie** : 10 minutes d'expiration
- **Utilisation unique** : Chaque code ne peut être utilisé qu'une seule fois
- **Limitation des tentatives** : Maximum 3 tentatives par code

### 4. Interface Utilisateur
- **Écran de vérification dédié** avec design professionnel
- **Compteur temps réel** affichant l'expiration
- **Fonctionnalité de renvoi** avec protection contre le spam
- **Masquage partiel** des destinations pour la confidentialité

## Architecture Technique

### Base de Données
```sql
-- Table des codes 2FA
CREATE TABLE two_factor_codes (
  id SERIAL PRIMARY KEY,
  lawyer_id INTEGER NOT NULL REFERENCES lawyers(id),
  code TEXT NOT NULL,
  method TEXT NOT NULL, -- 'email' ou 'sms'
  destination TEXT NOT NULL,
  is_used BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW(),
  expires_at TIMESTAMP NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0
);
```

### Endpoints API
- `POST /api/auth/login` - Login initial (retourne données 2FA)
- `POST /api/auth/verify-2fa` - Vérification du code 2FA
- `POST /api/auth/resend-2fa` - Renvoi d'un nouveau code

### Services Backend
- `generate2FACode()` - Génération de codes sécurisés
- `create2FACode()` - Stockage et gestion des codes
- `verify2FACode()` - Vérification avec limitation des tentatives
- `sendEmailCode()` / `sendSMSCode()` - Envoi des codes

## Mesures de Sécurité

### 1. Protection contre les Attaques
- **Limitation des tentatives** : 3 tentatives maximum par code
- **Expiration courte** : Codes valides 10 minutes seulement
- **Invalidation automatique** : Codes précédents invalidés lors de nouveaux envois
- **Protection contre le spam** : Limitation des renvois de codes

### 2. Audit et Journalisation
- **Tentatives de connexion** enregistrées avec détails
- **Codes 2FA** traçables par utilisateur et timestamp
- **Échecs de vérification** documentés pour détection d'intrusions
- **Nettoyage automatique** des codes expirés

### 3. Intégration avec Sécurité Existante
- **Sessions uniques** : Un seul appareil connecté par compte
- **Validation IP** : Déconnexion automatique lors de changement d'IP
- **Verrouillage temporaire** : Protection contre les attaques par force brute

## Expérience Utilisateur

### 1. Processus de Connexion
1. Avocat saisit email/mot de passe
2. Système envoie code 2FA automatiquement
3. Interface 2FA s'affiche avec destination masquée
4. Avocat saisit le code reçu
5. Connexion sécurisée établie

### 2. Gestion des Erreurs
- **Messages clairs** pour codes invalides/expirés
- **Instructions de récupération** en cas de problème
- **Support visuel** avec icônes et codes couleur
- **Retour facile** vers l'écran de connexion

### 3. Notifications de Sécurité
- Confirmation de méthode d'envoi (Email/SMS)
- Masquage des numéros de téléphone pour confidentialité
- Alertes de sécurité lors de connexion réussie

## Configuration pour Production

### Variables d'Environnement
```bash
# Pour SendGrid (Email)
SENDGRID_API_KEY=your_sendgrid_key

# Pour Twilio (SMS)
TWILIO_ACCOUNT_SID=your_twilio_sid
TWILIO_AUTH_TOKEN=your_twilio_token
TWILIO_PHONE_NUMBER=your_twilio_number
```

### Services Recommandés
- **Email** : SendGrid pour fiabilité et conformité légale
- **SMS** : Twilio pour couverture internationale
- **Surveillance** : Logs centralisés pour audit de sécurité

## Conformité Légale

### 1. Protection des Données
- **Chiffrement** des codes en transit et au repos
- **Suppression automatique** des codes expirés
- **Anonymisation** des logs après période de rétention

### 2. Barreau du Québec
- **Empêche le partage de comptes** entre avocats
- **Assure la traçabilité** des accès individuels
- **Maintient l'intégrité** des données juridiques

### 3. Audit de Sécurité
- **Journalisation complète** de tous les événements 2FA
- **Rapports de sécurité** disponibles pour audit
- **Détection d'anomalies** automatisée

## Maintenance et Monitoring

### 1. Nettoyage Automatique
- Suppression des codes expirés toutes les heures
- Archivage des tentatives d'accès après 90 jours
- Surveillance des performances d'envoi

### 2. Métriques de Sécurité
- Taux de succès 2FA par méthode
- Temps moyen de vérification
- Détection de tentatives suspectes

### 3. Support Utilisateur
- Documentation claire pour les avocats
- Procédures de récupération d'accès
- Assistance technique dédiée

---

*Documentation mise à jour : 28 juin 2025*
*Version : 1.0 - Déploiement initial 2FA*