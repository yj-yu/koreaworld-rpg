# KO-OP apps

Store builds of the game, and the Unreal project. Each store app is a thin shell that opens the web game at
https://yj-yu.github.io/koreaworld-rpg/, so a push to `main` updates the web, Android and desktop
players together. Rebuild an app only when its shell changes (icon, name, permissions, version).

| Folder | Platform | How it works |
|---|---|---|
| `android/` | Google Play | Trusted Web Activity (Chrome engine, full screen). Starts with `?app=android`. |
| `desktop/` | Mac, Windows, Linux | Electron. Adds `KOOPApp` to the user agent, which unlocks the Ultra quality tier, ignores the GPU blocklist, prefers the discrete GPU and keeps a 4 GB disk cache. |
| `unreal/` | High-end PC, in development | Unreal Engine 5 project. Not a shell: it draws the shared game data itself. See [its guide](unreal/README.md). |
| `store/` | Store listing | Listing text (Korean, English), Play icon and feature graphic. |

`.github/workflows/apps.yml` builds all of them when `apps/android/` or `apps/desktop/` changes and attaches the files to the run.
Pushing a tag `app-v1.0.0` also publishes a GitHub Release with the Mac, Windows and Android files.

## Signing secrets (repository Settings, Secrets and variables, Actions)

Without secrets the builds are unsigned, which is fine for testing.

- Android upload key: `ANDROID_KEYSTORE_B64` (base64 of the .jks), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`
- Mac signing and notarization: `MAC_CERT_P12_B64`, `MAC_CERT_PASSWORD`, `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID`

Create an Android upload key once and keep it safe:

```
keytool -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
base64 -w0 upload.jks   # paste into ANDROID_KEYSTORE_B64
```

## Full screen on Android (Digital Asset Links)

Chrome hides the address bar only when the site proves it owns the app. The file must be served at
`https://yj-yu.github.io/.well-known/assetlinks.json`, the root of the domain, so it lives in the
`yj-yu.github.io` repository, not here. Put the SHA-256 of the Play app signing key
(Play Console, Test and release, App integrity) into:

```json
[{"relation":["delegate_permission/common.handle_all_urls"],
  "target":{"namespace":"android_app","package_name":"io.github.yjyu.koop",
  "sha256_cert_fingerprints":["AA:BB:..."]}}]
```

## Local runs

```
cd apps/desktop && npm ci && npm start            # opens the live game
KOOP_URL=http://127.0.0.1:4173/ npm start          # opens a local build (npm run preview at the repo root)
```

Icons come from `node scripts/app/make-icons.mjs`.
