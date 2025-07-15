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

1. **Marie Boucher**
   - Email: marie@avocat.ca
   - Cabinet: Cabinet Boucher Corrigé
   - Numéro Barreau: 67890

2. **Jean Tremblay**
   - Email: test.verification@avocat.ca
   - Cabinet: Cabinet Tremblay & Associés
   - Numéro Barreau: 123456

3. **Pierre Leblanc**
   - Email: pierre@avocat.ca
   - Cabinet: Cabinet Leblanc
   - Spécialités: Droit criminel
   - Numéro Barreau: 67890-QC

4. **Sophie Bélanger**
   - Email: sophie@avocat.ca
   - Cabinet: Bélanger & Associés
   - Spécialités: Droit criminel, Droit civil
   - Numéro Barreau: 34567-QC

5. **Marc Dubois**
   - Email: marc@avocat.ca
   - Cabinet: Dubois Law Firm
   - Spécialités: Droit pénal
   - Numéro Barreau: 45678-QC

6. **Julie Lavoie**
   - Email: julie@avocat.ca
   - Cabinet: Lavoie & Partners
   - Spécialités: Droit criminel, Droit constitutionnel
   - Numéro Barreau: 56789-QC

7. **Martin Bergeron**
   - Email: martin@avocat.ca
   - Cabinet: Bergeron Cabinet
   - Spécialités: Droit criminel
   - Numéro Barreau: 78901-QC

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

Le système utilise une authentification par tokens JWT avec sessions persistantes et mots de passe hachés avec bcrypt. L'accès administrateur est strictement limité au compte admin@agents.ca.

## Statut des comptes

✅ **Tous les comptes sont maintenant stockés dans la base de données PostgreSQL avec des mots de passe hachés**
✅ **Système d'authentification utilise la base de données au lieu du stockage en mémoire**
✅ **Sécurité renforcée avec restriction d'accès administrateur**
✅ **Sessions persistantes avec cookies HTTP sécurisés**