# Installation

## English

Install from Homebridge UI by selecting `homebridge-sofabaton-x1s`, or install it from the terminal:

Command-line install:

```sh
npm install -g homebridge-sofabaton-x1s
```

## Requirements

- A SofaBaton X1S hub and remote.
- Activities already created and tested in the SofaBaton app.
- Check `engines` in [`package.json`](https://github.com/deadbone/homebridge-sofabaton-x1s/blob/main/package.json) for supported Homebridge and Node.js releases. Use a Node.js release supported by your Homebridge installation.
- A stable local IP address for the X1S hub.
- Local network traffic between Homebridge and the X1S hub.

## Before configuring Homebridge

1. Open the SofaBaton app.
2. Confirm each activity starts correctly from the app.
3. Confirm each activity starts correctly from the physical remote.
4. Reserve the X1S hub IP address in your router or DHCP server.
5. Keep the default activity switches for the first pairing, then decide whether you also want the optional Television accessory.

Do not start troubleshooting Homebridge until the SofaBaton app and remote are already reliable.

## Local development install

Use a separate Homebridge user directory for development so production HomeKit pairings are not disturbed.

Run these commands from the root of the cloned repository.

```sh
npm install
npm run build
npm link
homebridge -D -U ~/.homebridge-dev
```

## Francais

Installez depuis Homebridge UI en choisissant `homebridge-sofabaton-x1s`, ou depuis le terminal :

Installation en ligne de commande :

```sh
npm install -g homebridge-sofabaton-x1s
```

## Prerequis

- Un hub et une telecommande SofaBaton X1S.
- Des activites deja creees et testees dans l'app SofaBaton.
- Consultez `engines` dans [`package.json`](https://github.com/deadbone/homebridge-sofabaton-x1s/blob/main/package.json) pour connaître les versions de Homebridge et de Node.js prises en charge. Choisissez une version de Node.js compatible avec votre installation Homebridge.
- Une adresse IP locale stable pour le hub X1S.
- Un trafic reseau local possible entre Homebridge et le hub X1S.

## Avant de configurer Homebridge

1. Ouvrez l'app SofaBaton.
2. Verifiez que chaque activite demarre correctement depuis l'app.
3. Verifiez que chaque activite demarre correctement depuis la telecommande physique.
4. Reservez l'adresse IP du hub X1S dans votre routeur ou serveur DHCP.
5. Gardez les interrupteurs d'activites par defaut pour le premier appairage, puis choisissez si vous voulez aussi l'accessoire Television optionnel.

Ne depannez pas Homebridge tant que l'app SofaBaton et la telecommande ne sont pas deja fiables.

## Installation locale de developpement

Utilisez un repertoire utilisateur Homebridge separe pour le developpement afin de ne pas perturber les associations HomeKit de production.

Exécutez ces commandes à la racine du dépôt cloné.

```sh
npm install
npm run build
npm link
homebridge -D -U ~/.homebridge-dev
```
