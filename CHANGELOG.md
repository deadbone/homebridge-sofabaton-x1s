# Changelog

## 2027-01-01 — Beta · HomeKit identity and TV controls

### English

- Preserve cached switch and TV UUIDs across IP changes when `hubId` is omitted or empty. Keep the existing Homebridge cache when upgrading.
- Keep cached accessories and reject commands when discovery is disabled with no manual activities. A nonempty manual list still removes omitted activities.
- Accept TCP callbacks only from the configured hub IP in both connection modes.
- Reject TV power-off unless All Off is enabled with an activity ID. Leave the previous state intact when rejected.
- Remove obsolete TV inputs and their links when restoring a complete catalog or a nonempty manual list.
- Display the dynamic Certified by Homebridge badge in the README.

### Français

- Conserver les UUID des interrupteurs et de la TV après un changement d’IP lorsque `hubId` est absent ou vide. Gardez le cache Homebridge lors de la mise à jour.
- Conserver les accessoires en cache et refuser les commandes si la découverte est désactivée sans activité manuelle. Une liste manuelle non vide retire toujours les activités omises.
- Accepter les connexions TCP de retour uniquement depuis l’IP configurée du hub dans les deux modes.
- Refuser l’extinction de la TV sans option All Off activée et identifiant d’activité renseigné. Conserver l’état précédent en cas de refus.
- Retirer les entrées TV obsolètes et leurs liens à la restauration d’un catalogue complet ou d’une liste manuelle non vide.
- Afficher le badge dynamique Certified by Homebridge dans le README.

## 2027-01-01 — Stable · Discovery and HomeKit recovery

### English

- Keep cached HomeKit accessories when the X1S returns an empty catalog or fewer activities than it announced at startup.
- Preserve accessories when configuration validation fails, including duplicate manual activity IDs. A valid manual-only configuration still removes activities you delete.
- Report a communication error to HomeKit if the hub address is missing or invalid, or while startup discovery is pending. Rejected commands are never replayed.
- Retry automatically after the first failed connection, using `retryIntervalSeconds` and increasing the delay up to five minutes.
- Restore the TV accessory without sending power or input selection commands to the hub.

### Français

- Conserver les accessoires HomeKit en cache si le X1S renvoie un catalogue vide ou moins d’activités qu’annoncé au démarrage.
- Préserver les accessoires en cas de configuration invalide, notamment si deux activités manuelles ont le même identifiant. En mode manuel, une configuration valide continue de retirer les activités que vous supprimez.
- Signaler une erreur de communication à HomeKit si l’adresse du hub est absente ou invalide, ou tant que la découverte initiale reste en attente. Les commandes refusées ne sont jamais rejouées.
- Réessayer automatiquement dès le premier échec de connexion. Le délai initial défini par `retryIntervalSeconds` augmente progressivement jusqu’à cinq minutes.
- Restaurer l’accessoire TV sans envoyer de commande d’alimentation ni de changement de source au hub.

## 2027-01-01 — Beta · Discovery and HomeKit recovery

- Preserve cached accessories on invalid settings and incomplete startup catalogs. Retry failed connections from the first attempt. Report unavailable commands to HomeKit and restore controls without sending TV commands.
- Conserver les accessoires en cache si les réglages sont invalides ou le catalogue initial incomplet. Relancer la connexion dès le premier échec. Signaler les commandes impossibles à HomeKit et rétablir les contrôles sans envoyer de commande TV.

## 2026-12-17 — Package metadata and documentation

- Use the public alias for package authorship and copyright. Refer to the manifest for compatibility and to npm for releases. Run development commands from the project directory.
- Utiliser le pseudonyme public pour le paquet et la licence. Renvoyer au manifeste pour la compatibilité et à npm pour les publications. Exécuter les commandes de développement depuis le dossier du projet.

## 2026-12-17 — Development tools

- Update ESLint, typescript-eslint, @types/node and rimraf.
- Mettre à jour ESLint, typescript-eslint, @types/node et rimraf.

## 2026-12-04 — License and dependencies

- Include the full Apache License in the npm package.
- Update development dependencies, including Homebridge, TypeScript and Vitest.
- Inclure le texte complet de la licence Apache dans le paquet npm.
- Mettre à jour les dépendances de développement, dont Homebridge, TypeScript et Vitest.

## 2026-11-21 — Node.js compatibility

- Validate the expanded Node.js support range with Homebridge.
- Valider la prise en charge de nouvelles versions de Node.js avec Homebridge.

## 2026-11-20 — Activity control tests

- Add tests for HomeKit activity switches, TV input selection and the All Off option.
- Ajoute des tests pour les interrupteurs d’activité HomeKit, la sélection d’une entrée TV et l’option All Off.

## iOS app support

- Promotes the iOS beta to stable with the integrated opt-in iOS proxy, exclusive session arbitration, automatic activity synchronization and preservation of cached accessories after incomplete startup discovery. No runtime changes from the beta.
- Documents the successful user test on a real iPhone/X1S with Docker host networking, including app termination/reopening and automatic Homebridge restoration. Broader hardware/network scenarios remain unverified; the iOS option remains experimental and disabled by default.
- La version stable inclut le proxy iOS facultatif, l’arbitrage exclusif, la synchronisation automatique et la conservation des accessoires après une découverte initiale incomplète. Aucun changement du fonctionnement par rapport à la bêta.
- Documente l’essai utilisateur réussi sur iPhone/X1S réel sous Docker host et ses limites. L’option iOS reste expérimentale et désactivée par défaut.

## Cached accessories on startup

- Preserves cached HomeKit accessories when initial hub discovery fails or returns an empty list. A later successful synchronization reconciles accessories and restores their activity states automatically. Commands are rejected while discovery is incomplete and are never replayed.
- Conserve les accessoires HomeKit en cache après un échec ou un résultat vide de découverte. Une synchronisation réussie les réconcilie automatiquement et restaure leurs états. Les commandes sont refusées pendant cette attente et ne sont jamais rejouées.
- Adds platform regression tests covering cache preservation, recovery, state synchronization and intentional accessory removal.

## Experimental iOS proxy

- Adds an opt-in experimental integrated iOS app proxy (`appCompatibility`, default `false`) and optional LAN interface selection. Uses the real X1S banner identity for UDP discovery; no extra dependency, service or HomeKit UUID change.
- Adds exclusive session ownership, explicit HomeKit command rejection during app sessions, framed bidirectional relay, bounded buffering, shutdown cleanup and automatic activity-state restoration after TCP closure.
- Adds local socket/configuration/protocol tests and bilingual analysis, network requirements and hardware acceptance steps. Simulations are not real iOS/X1S validation; cached direct hub connections and broadcast/container behavior remain important limitations.
- Ajoute un proxy iOS intégré expérimental, facultatif et désactivé par défaut, avec arbitrage des sessions et restauration automatique des états HomeKit. L’identité X1S réelle est conservée.
- Documente les limites de découverte, Docker et connexions directes mémorisées, ainsi que les essais nécessaires sur un véritable iPhone/X1S. Aucune compatibilité matérielle complète n’est annoncée.

## 2026-11-07 — State update documentation

- Clarifies in the README and wiki that HomeKit activity state updates are triggered by X1S hub events. Documentation only.

## 2026-10-18 — Cached accessory names

- Promotes the cached accessory name correction from the alpha to stable.
- Uses Homebridge `updateDisplayName()` when restoring cached activity switches and the optional Television accessory.
- Keeps the external Television accessory migration planned in `ROADMAP.md`.

## 2026-10-18 — Beta display name fix

- Uses Homebridge `updateDisplayName()` when restoring cached activity switches and the optional Television accessory to keep platform and HAP accessory names synchronized.
- Records the planned external Television accessory migration in `ROADMAP.md`; Television publishing is unchanged in this alpha.

## 2026-10-01 — Event-driven state

- Promotes the event-driven SofaBaton X1S state architecture from alpha to stable.
- Replaces periodic activity polling with a persistent X1S TCP connection.
- Refreshes activity state from hub `ACK_READY` events instead of `REQ_ACTIVITIES` every minute.
- Adds reconnect backoff, shutdown cleanup, and deterministic socket tests for the event-driven flow.
- Removes the `pollIntervalSeconds` configuration option.

## 2026-09-29 — Persistent hub connection

- Replaces periodic activity polling with a persistent X1S TCP connection.
- Refreshes activity state from hub `ACK_READY` events instead of `REQ_ACTIVITIES` every minute.
- Adds reconnect backoff, shutdown cleanup, and deterministic socket tests for the event-driven flow.
- Removes the `pollIntervalSeconds` configuration option.

## 2026-09-20 — Television characteristics

- Stops setting the Television-only `ConfiguredName` characteristic on activity Switch services to avoid Homebridge warnings.

## 2026-09-20 — Blank activity rows

- Ignores blank Homebridge UI manual activity rows even when the UI sends the default activation key code.

## 2026-09-19 — Hub address validation

- Handles invalid `hubIp` values gracefully by ignoring them with a warning instead of attempting X1S network discovery during Homebridge startup.
- Prevents orphaned callback wait promises when X1S discovery fails before the hub opens a TCP session.

## 2026-09-19 — HAP support

- Declares the `supports-hap` package keyword required by the Homebridge plugin registry for HAP/HomeKit accessories.

## 2026-09-19 — First stable release

- First stable release.
- Refreshes HomeKit activity state from the X1S hub so physical remote or SofaBaton app changes update activity switches and the optional Television accessory.
- Parses the X1S active-activity flag from activity catalog rows.
- Serializes X1S local sessions to avoid callback-port conflicts between commands and polling.
- Aligns README and wiki documentation with the current activity switch behavior, stable installation path, and X1S discovery notes.
- Allows an incomplete Homebridge UI configuration to start without publishing accessories until `hubIp` or `manualActivities` are configured.

## 2026-09-13 — Catalog frame parsing

- Parses multiple X1S activity catalog frames from a single TCP packet so activity IDs stay matched to the correct names.

## 2026-09-13 — Activity switch state

- Exposes activity switches by default and keeps the active activity switch on until it is turned off.
- Treats manual activity key code 0 as the X1S POWER_ON command to avoid inert manually entered activities.

## 2026-09-12 — Power command

- Uses the X1S POWER_ON command code when starting activities from HomeKit.

## 2026-09-12 — Empty manual entries

- Ignores blank manual activity rows emitted by Homebridge UI during discovery-only setup.

## 2026-09-12 — Discovery-only setup

- Allows saving a discovery-only Homebridge UI configuration without manual activities.

## 2026-09-12 — Pairing stability

- Completes required HomeKit Television and InputSource characteristics for pairing stability.

## 2026-09-12 — Empty catalogs

- Avoids publishing an empty Television accessory when no X1S activities are available.
- Initializes the Television active state and active input identifier from the first discovered or manual activity.

## 2026-09-12 — Automatic discovery

- Adds automatic local X1S activity catalog discovery.
- Keeps `manualActivities` as fallback and override entries when discovery is enabled.
- Adds protocol parsing tests based on real X1S activity catalog frames.

## Initial platform

- Initial alpha implementation for SofaBaton X1S activity control.
- Adds Homebridge dynamic platform registration.
- Adds manual activity configuration, Television exposure, optional momentary switches, and local X1S command framing.
- Adds plugin icon packaging requirement and archive verification.
- Adds CI and npm Trusted Publishing workflow scaffolding for alpha pull-request builds and tagged releases.
- Adds bilingual README and GitHub Wiki setup, configuration, troubleshooting, and npm publishing documentation.
- Ensures prerelease tag publishes use the npm `alpha` dist-tag instead of `latest`.
