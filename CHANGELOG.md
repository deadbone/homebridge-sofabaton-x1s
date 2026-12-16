# Changelog

## 0.3.4-beta.0

- Update ESLint to 10.17.0, typescript-eslint to 8.76.0, @types/node to 24.19.5 and rimraf to 6.1.5.
- Mettre à jour ESLint en 10.17.0, typescript-eslint en 8.76.0, @types/node en 24.19.5 et rimraf en 6.1.5.

## 0.3.3

- Include the full Apache-2.0 license in the npm package.
- Update development dependencies, including Homebridge 2.5.1, TypeScript 6, and Vitest 5.
- Inclure le texte complet de la licence Apache-2.0 dans le paquet npm.
- Mettre à jour les dépendances de développement, dont Homebridge 2.5.1, TypeScript 6 et Vitest 5.

## 0.3.2

- Validate the plugin on Node.js 26 with Homebridge 2.5.0.
- Valider le plugin sous Node.js 26 avec Homebridge 2.5.0.

## 0.3.1

- Add tests for HomeKit activity switches, TV input selection and the All Off option.
- Ajoute des tests pour les interrupteurs d’activité HomeKit, la sélection d’une entrée TV et l’option All Off.

## 0.3.0

- Promotes `0.3.0-beta.1` to stable: integrated opt-in iOS proxy, exclusive session arbitration, automatic activity synchronization and preservation of cached accessories after incomplete startup discovery. No runtime changes from beta.1.
- Documents the successful user test on a real iPhone/X1S with Docker host networking, including app termination/reopening and automatic Homebridge restoration. Broader hardware/network scenarios remain unverified; the iOS option remains experimental and disabled by default.
- Publie `0.3.0-beta.1` en version stable : proxy iOS intégré facultatif, arbitrage exclusif, synchronisation automatique et conservation des accessoires après une découverte initiale incomplète. Aucun changement du fonctionnement par rapport à beta.1.
- Documente l’essai utilisateur réussi sur iPhone/X1S réel sous Docker host et ses limites. L’option iOS reste expérimentale et désactivée par défaut.

## 0.3.0-beta.1

- Preserves cached HomeKit accessories when initial hub discovery fails or returns an empty list. A later successful synchronization reconciles accessories and restores their activity states automatically. Commands are rejected while discovery is incomplete and are never replayed.
- Conserve les accessoires HomeKit en cache après un échec ou un résultat vide de découverte. Une synchronisation réussie les réconcilie automatiquement et restaure leurs états. Les commandes sont refusées pendant cette attente et ne sont jamais rejouées.
- Adds platform regression tests covering cache preservation, recovery, state synchronization and intentional accessory removal.

## 0.3.0-beta.0

- Adds an opt-in experimental integrated iOS app proxy (`appCompatibility`, default `false`) and optional LAN interface selection. Uses the real X1S banner identity for UDP discovery; no extra dependency, service or HomeKit UUID change.
- Adds exclusive session ownership, explicit HomeKit command rejection during app sessions, framed bidirectional relay, bounded buffering, shutdown cleanup and automatic activity-state restoration after TCP closure.
- Adds local socket/configuration/protocol tests and bilingual analysis, network requirements and hardware acceptance steps. Simulations are not real iOS/X1S validation; cached direct hub connections and broadcast/container behavior remain important limitations.
- Ajoute un proxy iOS intégré expérimental, facultatif et désactivé par défaut, avec arbitrage des sessions et restauration automatique des états HomeKit. L’identité X1S réelle est conservée.
- Documente les limites de découverte, Docker et connexions directes mémorisées, ainsi que les essais nécessaires sur un véritable iPhone/X1S. Aucune compatibilité matérielle complète n’est annoncée.

## 0.2.2

- Clarifies in the README and wiki that HomeKit activity state updates are triggered by X1S hub events. Documentation only.

## 0.2.1

- Promotes the cached accessory name correction from `0.2.1-alpha.0` to stable.
- Uses Homebridge `updateDisplayName()` when restoring cached activity switches and the optional Television accessory.
- Keeps the external Television accessory migration planned in `ROADMAP.md`.

## 0.2.1-alpha.0

- Uses Homebridge `updateDisplayName()` when restoring cached activity switches and the optional Television accessory to keep platform and HAP accessory names synchronized.
- Records the planned external Television accessory migration in `ROADMAP.md`; Television publishing is unchanged in this alpha.

## 0.2.0

- Promotes the event-driven SofaBaton X1S state architecture from alpha to stable.
- Replaces periodic activity polling with a persistent X1S TCP connection.
- Refreshes activity state from hub `ACK_READY` events instead of `REQ_ACTIVITIES` every minute.
- Adds reconnect backoff, shutdown cleanup, and deterministic socket tests for the event-driven flow.
- Removes the `pollIntervalSeconds` configuration option.

## 0.2.0-alpha.0

- Replaces periodic activity polling with a persistent X1S TCP connection.
- Refreshes activity state from hub `ACK_READY` events instead of `REQ_ACTIVITIES` every minute.
- Adds reconnect backoff, shutdown cleanup, and deterministic socket tests for the event-driven flow.
- Removes the `pollIntervalSeconds` configuration option.

## 0.1.4

- Stops setting the Television-only `ConfiguredName` characteristic on activity Switch services to avoid Homebridge warnings.

## 0.1.3

- Ignores blank Homebridge UI manual activity rows even when the UI sends the default activation key code.

## 0.1.2

- Handles invalid `hubIp` values gracefully by ignoring them with a warning instead of attempting X1S network discovery during Homebridge startup.
- Prevents orphaned callback wait promises when X1S discovery fails before the hub opens a TCP session.

## 0.1.1

- Declares the `supports-hap` package keyword required by the Homebridge plugin registry for HAP/HomeKit accessories.

## 0.1.0

- First stable release.
- Refreshes HomeKit activity state from the X1S hub so physical remote or SofaBaton app changes update activity switches and the optional Television accessory.
- Parses the X1S active-activity flag from activity catalog rows.
- Serializes X1S local sessions to avoid callback-port conflicts between commands and polling.
- Aligns README and wiki documentation with the current activity switch behavior, stable installation path, and X1S discovery notes.
- Allows an incomplete Homebridge UI configuration to start without publishing accessories until `hubIp` or `manualActivities` are configured.

## 0.1.0-alpha.8

- Parses multiple X1S activity catalog frames from a single TCP packet so activity IDs stay matched to the correct names.

## 0.1.0-alpha.7

- Exposes activity switches by default and keeps the active activity switch on until it is turned off.
- Treats manual activity key code 0 as the X1S POWER_ON command to avoid inert manually entered activities.

## 0.1.0-alpha.6

- Uses the X1S POWER_ON command code when starting activities from HomeKit.

## 0.1.0-alpha.5

- Ignores blank manual activity rows emitted by Homebridge UI during discovery-only setup.

## 0.1.0-alpha.4

- Allows saving a discovery-only Homebridge UI configuration without manual activities.

## 0.1.0-alpha.3

- Completes required HomeKit Television and InputSource characteristics for pairing stability.

## 0.1.0-alpha.2

- Avoids publishing an empty Television accessory when no X1S activities are available.
- Initializes the Television active state and active input identifier from the first discovered or manual activity.

## 0.1.0-alpha.1

- Adds automatic local X1S activity catalog discovery.
- Keeps `manualActivities` as fallback and override entries when discovery is enabled.
- Adds protocol parsing tests based on real X1S activity catalog frames.

## 0.1.0-alpha.0

- Initial alpha implementation for SofaBaton X1S activity control.
- Adds Homebridge dynamic platform registration.
- Adds manual activity configuration, Television exposure, optional momentary switches, and local X1S command framing.
- Adds plugin icon packaging requirement and archive verification.
- Adds CI and npm Trusted Publishing workflow scaffolding for alpha pull-request builds and tagged releases.
- Adds bilingual README and GitHub Wiki setup, configuration, troubleshooting, and npm publishing documentation.
- Ensures prerelease tag publishes use the npm `alpha` dist-tag instead of `latest`.
