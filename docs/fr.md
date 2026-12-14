# Hozelock Cloud Controller

Pilotez vos programmateurs d'arrosage Hozelock Cloud Controller depuis Gladys : état, arrosage immédiat, arrêt, pause du programme.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **Hozelock Cloud Controller** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** :

- **Identifiant du hub** : l'identifiant à 6 caractères de votre hub Hozelock, imprimé dessus.
- **Numéro du programmateur** : `0` pour le premier programmateur du hub.
- **Durée d'arrosage** : minutes d'arrosage lancées depuis l'interrupteur ou le widget.
- **Intervalle de rafraîchissement** : fréquence de lecture du cloud (60 s minimum).

Cliquez sur **Tester la connexion**, puis ouvrez l'onglet **Découverte** et ajoutez l'appareil.

> L'intégration utilise l'API cloud non officielle de l'application Hozelock. Elle n'a pas de mot de passe : l'identifiant du hub est le seul secret, gardez-le privé. Hozelock a annoncé la fin du service Cloud Controller en avril 2027.

## Utilisation

L'appareil a deux interrupteurs : **Arrosage** (allumé = arroser pour la durée configurée, éteint = arrêter) et **Programme en pause**. L'état est lu depuis le cloud : un changement fait dans l'application Hozelock apparaît après le prochain rafraîchissement.

## Scènes et tableaux de bord

- Déclencheurs : **Arrosage démarré** et **Arrosage terminé** (aussi émis quand le programme ou l'application Hozelock lance ou arrête l'arrosage). Variable : `controller` (nom).
- Actions : **Arroser maintenant** (durée), **Arrêter l'arrosage**, **Mettre le programme en pause** (jours), **Reprendre le programme**.
- Widget **Programmateur d'arrosage** : état de l'arrosage, pause, prochain passage, boutons **Arroser maintenant** / **Arrêter l'arrosage**.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-hozelock-cloud-controller/issues).
