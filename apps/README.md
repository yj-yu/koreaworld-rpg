# KO-OP apps

The game to download and install, and the Unreal project. The Android and desktop apps open the same address as the web game,
https://yj-yu.github.io/koreaworld-rpg/, so they use the same server and get every update, but they keep the game files on the device.

| Folder | Platform | How it works |
|---|---|---|
| `android/` | Android 7 and newer | A full screen WebView in plain Java, no libraries. User agent `KOOPApp/x (android; WebView)`. |
| `desktop/` | Mac, Windows, Linux | Electron. User agent `KOOPApp/x (desktop; ...)`, which unlocks the Ultra quality tier. Ignores the GPU blocklist and prefers the discrete GPU. |
| `unreal/` | High-end PC, in development | Unreal Engine 5 project. Not a shell: it draws the shared game data itself. See [its guide](unreal/README.md). |
| `store/` | Store listing | Listing text (Korean, English), Play icon and feature graphic. |

## Game files on the device

- The build writes `app-files.txt` (`scripts/app-files.mjs`): every file of the game with its hash, sorted into packs. The base game and Seoul are
  ticked at first, palaces, seven regions and North Korea are a choice. A place that was left out loads when the player goes there and is kept.
- `desktop/files.js` and `android/.../Files.java` follow the same rules. A file is stored under its hash, so an update brings only what changed.
  An address with the key of another version is never answered from the device. Without a network the last version opens.
  `tests/app-files.mjs` runs the same cases through both: change them together.
- `desktop/ui/packs.html` is the files screen of both apps. It comes at the first start, later from the menu (desktop) or the back button (Android).
- Saves belong to the app: progress made in a browser does not appear in it by itself. Use the save code in the game menu to carry it over.
- An app needs a new release only when something in `android/` or `desktop/` changes. Installed files stay.

`.github/workflows/apps.yml` builds all of them when `apps/android/` or `apps/desktop/` changes and attaches the files to the run.
Pushing a tag `app-v1.0.0` also publishes a GitHub Release with the Mac, Windows and Android files.

## Signing secrets (repository Settings, Secrets and variables, Actions)

Without secrets the builds are unsigned, which is fine for testing. For players the Android key matters: without it every build has another
throwaway key, and Android refuses to install a new version over the old one.

- Android upload key: `ANDROID_KEYSTORE_B64` (base64 of the .jks), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`
- Mac signing and notarization: `MAC_CERT_P12_B64`, `MAC_CERT_PASSWORD`, `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID`

Create an Android upload key once and keep it safe:

```
keytool -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
base64 -w0 upload.jks   # paste into ANDROID_KEYSTORE_B64
```

## Local runs

```
cd apps/desktop && npm ci && npm start            # opens the live game
KOOP_URL=http://127.0.0.1:4173/ npm start          # opens a local build (npm run preview at the repo root)
KOOP_FILES=0 npm start                             # everything from the address, to compare with the web

cd apps/android && gradle assembleDebug            # needs the Android SDK (ANDROID_HOME)
adb shell am start -n io.github.yjyu.koop/.MainActivity -e url http://10.0.2.2:4173/   # a local build, test builds only
```

Icons come from `node scripts/app/make-icons.mjs`.
