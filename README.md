# CampusFlow — agenda étudiant local

Prototype d'un agenda étudiant local, destiné aux étudiants qui souhaitent organiser leurs événements et échéances indépendamment de leur établissement. L'application est en français et fonctionne sans serveur, sans inscription et sans dépendances.

## Utilisation

Ouvrir `index.html` dans un navigateur moderne. Aucun compte, serveur ou service distant n'est nécessaire. Importer un fichier `.ics` exporté depuis son calendrier ou ajouter des événements manuellement. Pour essayer l'import, utiliser `examples/demo.ics`, un calendrier entièrement fictif. Les échéances peuvent être marquées comme terminées. Une sauvegarde JSON peut être téléchargée et fusionnée lors d'une restauration.

## Confidentialité

Les données sont enregistrées dans le stockage local du navigateur. Aucun appel réseau, aucune télémétrie et aucune clé API. La persistance des fichiers locaux peut varier selon le navigateur ; garder une sauvegarde. Ne jamais déposer publiquement son calendrier universitaire réel ou sa sauvegarde personnelle.

## Limites de la version 0.1.0

- Import de VEVENT simples, dates locales, UTC et fuseaux IANA reconnus par le navigateur.
- Les règles RRULE/RDATE/EXDATE et DURATION ne sont pas développées ; l'application affiche un avertissement. Cette version ne constitue pas un interpréteur RFC 5545 complet.
- Un nouvel import fusionne les occurrences de même UID et date de début ; il ne synchronise pas les suppressions ou modifications d'heure.
- Les dates ambiguës liées au changement d'heure peuvent nécessiter une vérification manuelle. Les événements journée entière ne signalent pas de conflits horaires.
- Le stockage est mono-appareil et non chiffré par l'application.

## Développement

JavaScript sans dépendances. Les règles métier sont dans `core.js`, l'interface dans `app.js`, `index.html` et `style.css`.

Avec Node.js 20 ou plus récent : `npm test` ou `node --test`.

## Prochaines étapes

1. Essais sur des calendriers fictifs et anonymisés de plusieurs établissements.
2. Gestion complète des récurrences et des réimportations.
3. Vérifications d'accessibilité et retours d'utilisateurs volontaires.
4. Améliorer la documentation de contribution et recueillir des retours sur le dépôt.

Ce projet est un prototype initial ; aucune adoption publique ou contribution externe n'est revendiquée. L'aide d'un assistant IA a été utilisée pour construire la première version. Les retours et contributions réels sont bienvenus.

## Licence

MIT : voir [LICENSE](LICENSE). Pour contribuer, consulter [CONTRIBUTING.md](CONTRIBUTING.md).
