# Admin Access Information

## Compte Administrateur

**Email:** admin@agents.app  
**Mot de passe:** admin123

## Accès à l'Administration

1. **Connexion**: Utilisez les identifiants ci-dessus sur la page de login
2. **Panel Admin**: Une fois connecté, cliquez sur "Administration" dans le menu
3. **Fonctionnalités disponibles**:
   - Gestion des avocats (activer/désactiver, modifier profils, supprimer)
   - Demandes de vérification (approuver/rejeter les nouvelles inscriptions)
   - Recherche d'avocats par nom, email, numéro de barreau
   - Réinitialisation de mots de passe
   - Surveillance des comptes

## Fonctionnalités de Sécurité

Le système inclut maintenant :

### ✅ Protection Anti-Partage de Comptes
- **Session unique** par avocat
- **Suivi IP** - déconnexion automatique si changement d'IP
- **Expiration 8h** au lieu de 30 jours
- **Limitation tentatives** - blocage après 5 échecs

### ✅ Surveillance Sécuritaire
- **Logs détaillés** de toutes les connexions
- **Détection activité suspecte** 
- **Contrôle sessions actives**
- **Audit trail complet**

## Notes Importantes

- Le mot de passe admin peut être changé dans le profil une fois connecté
- Toutes les actions admin sont loggées pour audit
- Le système empêche maintenant le partage de comptes entre avocats
- Les sessions sont limitées à 8 heures et une seule connexion active

## Support

Si vous avez des problèmes d'accès, vérifiez que :
1. Les tables de sécurité sont créées (active_sessions, login_attempts)
2. Le compte admin existe dans la base de données
3. L'application est redémarrée après les changements

Le système est maintenant prêt pour un usage professionnel avec sécurité renforcée.