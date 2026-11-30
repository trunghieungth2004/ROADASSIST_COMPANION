# RoadAssist Companion

Xiaomi Vela quick app for the REDMI Watch 6, built as the visual companion to
the RoadAssist Android app.

- Package: `com.roadassist.mobile` (must match the Android app)
- Target: REDMI Watch 6, 432x514
- Toolchain: `aiot-toolkit` 2.0.5 CLI, no AIoT-IDE required
- Languages: English / Vietnamese

## What it does

- Receives live navigation payloads over `system.interconnect`
- Turn-card-first layout with ETA and clock on the top bar
- Next maneuver, street, distance, next-next turn, ETA
- Icon-only control dock (Material Symbols) that stays hidden until revealed
- Phone-derived heading text (for example, `NW 315°`) with no rotating image
- Hazard and narrow-road line with a warning icon and one-shot vibration
- Turn-now vibration thresholds
- Repeat / mute / end / reroute commands back to the phone
- Detail page with ETA, remaining distance, speed, reroute and cue sheet
- Junction snapshot on the detail page, captured from the phone's MapLibre viewport
- Offline cache of the last payload and junction snapshot

## Controls

The glance screen has no buttons. Tap the top bar (ETA/clock area) to toggle the
control dock, or press the physical back/crown button if the device delivers it
as `onBackPress`. The dock auto-hides after five seconds.

- Repeat: replay icon
- Mute/Unmute: volume icon with a muted-state background
- End: close icon; the first tap arms confirmation, the second tap ends navigation
- Details: chevron icon

The Vela 2.0.5 toolkit does not expose `crownrotationchanged`, so physical knob
rotation is not wired to focus movement. If the device/framework exposes it
later, the dock is ready for rotate-to-select. The top-bar tap is the guaranteed
touch fallback (useful for the emulator and Waydroid).

## Requirements

- Node.js >= 20
- `npm`
- `openssl`
- `keytool` (JDK)
- Linux x86_64 for the Vela emulator (KVM recommended)

## Local build

```bash
npm install
npx aiot build
```

Output: `dist/com.roadassist.mobile.debug.<version>.rpk`

## Emulator

```bash
npx aiot initEmulatorEnv
npx aiot start --watch
```

The emulator uses the `redmi_watch` skin (432x514). The CLI supports the
emulator without the AIoT-IDE.

## Signing

The watch app must be signed with the same certificate as the installed
Android APK. Two identities are used:

| Build | Signing directory | Android APK |
|---|---|---|
| Debug | `sign/debug` | debug APK from `yarn android` |
| Release | `sign/release` | CI release APK from `_MOBILE` |

The PEMs are encrypted with git-crypt. Never commit them unencrypted.

### Debug PEM

```bash
keytool -importkeystore \
  -srckeystore ../ROADASSISTAPP_MOBILE/android/app/debug.keystore \
  -srcstoretype JKS -srcstorepass android -srcalias androiddebugkey \
  -destkeystore /tmp/roadassist-debug.p12 \
  -deststoretype PKCS12 -deststorepass android -destkeypass android

openssl pkcs12 -in /tmp/roadassist-debug.p12 -nodes -passin pass:android \
  -out /tmp/roadassist-debug.pem
```

Split the PEM into `sign/debug/private.pem` and
`sign/debug/certificate.pem`.

### Release PEM

Use the same upload keystore as `_MOBILE`:

```bash
ANDROID_STORE_PASSWORD='...' ANDROID_KEY_PASSWORD='...' \
  ./scripts/make-release-pem.sh
```

Verify the certificate matches the release APK:

```bash
apksigner verify --print-certs roadassist-v0.5.0.apk
openssl x509 -in sign/release/certificate.pem -noout -fingerprint -sha256
```

## Git-crypt

`.gitattributes` encrypts:

```text
sign/debug/**
sign/release/**
secrets/**
```

Unlock local:

```bash
git-crypt unlock
```

Export the CI key once, add it to the repository as `GIT_CRYPT_KEY`:

```bash
git-crypt export-key /tmp/roadassist-companion.key
base64 -w0 /tmp/roadassist-companion.key | gh secret set GIT_CRYPT_KEY -R <owner>/ROADASSIST_COMPANION
rm /tmp/roadassist-companion.key
```

## Release

```bash
# bump src/manifest.json versionName
git tag v0.1.0
git push origin v0.1.0
```

The release workflow decrypts the signing material, builds, and publishes
`roadassist-companion-v0.1.0.rpk` as a GitHub Release asset.

If `sign/release` is absent, the workflow can derive it from
`ANDROID_KEYSTORE_BASE64`, `ANDROID_STORE_PASSWORD`, `ANDROID_KEY_ALIAS` and
`ANDROID_KEY_PASSWORD` instead.

## Combined release with `_MOBILE`

The `_MOBILE` release workflow builds the Android APK and this watch RPK
together. The `build-watch-rpk` job checks out this public repository, derives
`sign/release` from the same release keystore used for the APK, builds the RPK,
and verifies that the APK and RPK certificates match.

This means the companion repository does **not** need the release keystore
passwords or `sign/release` PEMs. The release signing material stays in the
`_MOBILE` repository secrets.

- Tag `v0.5.1` on `_MOBILE` -> signed APK + signed companion RPK attached to
  the `_MOBILE` GitHub Release.
- Manual `Release` dispatch -> `roadassist-<ref>.apk` and
  `roadassist-companion-<ref>.rpk` artifacts.

The companion's own `Release` workflow remains available for standalone builds
only if the keystore secrets are added here.

## Diagnostic RPK

`npm run build:diag` rebuilds the same package and signing identity with
`pages/diag` as the router entry. The diagnostic page uses lazy `require()`
calls, so opening it does not initialize the compass, interconnect, or storage
until a test button is tapped.

The page tests, in order:

1. baseline rendering with no native API calls;
2. the compass arrow transform with a fixed angle, without the sensor;
3. compass subscription only, with no UI updates for three seconds;
4. compass subscription plus the live arrow (the normal app behavior);
5. `interconnect.instance()` and `getReadyState()`;
6. storage read/write.

If the watch reboots during this build, the last tapped test identifies the
subsystem. The same diagnostic RPK is built and uploaded by the `_MOBILE`
release workflow with the release signing certificate. Do not install a
diagnostic RPK built locally with `sign/debug` over a release-signed watch app.

## Beta channel

Beta and test builds set `COMPANION_CHANNEL=beta` (or `alpha`/`testing`) when
building. `scripts/build-flags.mjs` then enables the beta-only **DIAG** button
in the detail screen, which opens the diagnostic page. Stable builds leave the
button hidden. The workflow sets this automatically from the branch/tag.

## Debugging

The watch sends small `{type:"log"}` messages over interconnect. The phone
prints them as `[Watch]` lines; watch bridge and snapshot logs use
`[WatchBridge]` and `[WatchSnapshot]`.

- Watch logs: interconnect state, nav seq/kind/snapKey, snapshot
  request/receive/write size, control actions, dock state.
- Phone logs: permission, node, launch, send/receive, command actions,
  snapshot capture size/duration.
- Phone logcat:
  ```bash
  adb logcat | grep -E 'WatchBridge|WatchSnapshot|\[Watch\]'
  ```
- The `DEBUG` flag in `src/pages/index/index.ux` and
  `src/screens/navigation/useWatchBridge.ts` controls the verbose logging.

## AstroBox CLI deployment

AstroBox 2.2.6 is required for the Local API v2 CLI. The AUR package may still
be 2.2.5; use the official 2.2.6 package from `abox.run`.

Enable **Settings -> Local API -> Allow local API control AstroBox**, then:

```bash
npx --yes astrobox-cli status
npx --yes astrobox-cli install ./dist/com.roadassist.mobile.release.<version>.rpk --wait
```

The first authenticated command creates an Ed25519 client identity and prints a
pairing request; approve it in AstroBox. The CLI avoids the desktop file picker,
which can crash under CEF/Wayland.

## Phone bridge

The bridge lives in `_MOBILE/modules/watch-bridge`:

- `xms-wearable-lib_1.4_release.aar`
- Kotlin `WatchBridgeModule`
- `useWatchBridge` sends real `useNavTracking` data and handles watch commands

Junction snapshots are captured on the phone from the live MapLibre map via
`MapRef.createStaticMapImage({output: "file"})`. `watchSnapshot.ts` crops a
16:9 frame around the projected next maneuver, resizes it to 400x225 and
compresses it to JPEG before sending a separate `snap` message. The watch
decodes the base64 payload in pure JS (the native `crypto.atob` truncates at
NUL bytes) and writes it to `internal://files/junction-<key>.jpg`. The main
screen keeps the snapshot off the glance card; the detail page shows it as a
compact junction preview.

The package name and signing certificate must match the Android app exactly.
If the watch app is debug-signed, it only connects to a debug APK; use the
release-signed `.rpk` with the CI release APK.

## Protocol

Phone to watch:

```json
{"v":1,"type":"nav","seq":42,"kind":"turn-right","street":"Oak Ave",
 "toGo":120,"etaSec":18,"nextKind":"turn-left","nextStreet":"5th St",
 "nextToGo":260,"speedKmh":34,"remainingMeters":900,"rerouting":false,
 "arrived":false,"snapKey":"3:turn-right:840",
 "hazardId":"h:abc123","hazardType":"hazard","hazardMeters":180,
 "steps":[{"kind":"turn-right","street":"Oak Ave","toGo":120}]}
```

Junction snapshot (sent once per `snapKey`):

```json
{"v":1,"type":"snap","key":"3:turn-right:840","width":400,"height":225,
 "data":"<base64 JPEG>"}
```

Watch to phone:

```json
{"v":1,"type":"cmd","action":"repeat|mute|unmute|end|reroute|snap",
 "key":"3:turn-right:840"}
```

The `key` is only required for `snap`. The watch asks for a missing snapshot
when the phone's `snapKey` changes, and the phone re-sends the cached image on
reconnect.
