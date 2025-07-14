# Accès aux comptes - Agents

## Compte Administrateur

**Email:** admin@agents.ca  
**Mot de passe:** admin123

- Accès complet à l'interface d'administration
- Gestion des comptes d'avocats
- Approbation des demandes de vérification
- Suppression des agents
- Accès aux analyses de feedback

## Comptes Avocats

**Mot de passe par défaut:** lawyer123

### Comptes actifs disponibles :

1. **Marie Tremblay**
   - Email: marie@avocat.ca
   - Cabinet: Tremblay & Associés
   - Spécialités: Droit criminel, Droit pénal

2. **Pierre Leblanc**
   - Email: pierre@avocat.ca
   - Cabinet: Cabinet Leblanc
   - Spécialités: Droit criminel

3. **Jean Tremblay**
   - Email: test.verification@avocat.ca
   - Cabinet: Cabinet Tremblay & Associés

## Fonctionnalités par type de compte

### Avocats
- Recherche et consultation des profils d'agents
- Ajout et modification de commentaires
- Gestion des dossiers
- Système de suivi des agents favoris
- Notifications en temps réel

### Administrateurs
- Toutes les fonctionnalités des avocats
- Gestion complète des comptes d'avocats
- Suppression et modification des profils d'agents
- Approbation des demandes d'inscription
- Accès aux analyses détaillées

## Note de sécurité

Le système utilise une authentification par tokens JWT avec sessions persistantes. L'accès administrateur est strictement limité au compte admin@agents.ca.

## Status du système

✅ **Système d'authentification fonctionnel**
- Connexion admin testée et validée  
- Connexion avocats testée et validée
- Sécurité renforcée : mots de passe non exposés dans les réponses API
- Sessions persistantes avec cookies HTTPOnly
- Restrictions d'accès administrateur appliquées

## Tests effectués

- ✅ Connexion admin (admin@agents.ca / admin123)
- ✅ Connexion avocat (marie@avocat.ca / lawyer123)  
- ✅ Accès aux données protégées
- ✅ Restrictions d'accès admin
- ✅ Gestion des cookies d'authentification