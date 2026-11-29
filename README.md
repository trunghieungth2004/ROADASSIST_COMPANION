# RoadAssist Companion

Xiaomi Vela quick app for the REDMI Watch 6, built as the visual companion to
the RoadAssist Android app.

- Package: `com.roadassist.mobile` (must match the Android app)
- Target: REDMI Watch 6, 432x514
- Toolchain: `aiot-toolkit` 2.0.5 CLI, no AIoT-IDE required
- Languages: English / Vietnamese

## What it does

- Receives live navigation payloads over `system.interconnect`
- Shows the next maneuver, street, distance, next-next turn, ETA
- Compass-relative heading
- Turn-now vibration thresholds
- Repeat / mute / end commands back to the phone
- Detail page with ETA, remaining distance, speed and upcoming steps
- Offline cache of the last payload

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

## Phone bridge

The bridge lives in `_MOBILE/modules/watch-bridge`:

- `xms-wearable-lib_1.4_release.aar`
- Kotlin `WatchBridgeModule`
- `useWatchBridge` sends real `useNavTracking` data and handles watch commands

The package name and signing certificate must match the Android app exactly.
If the watch app is debug-signed, it only connects to a debug APK; use the
release-signed `.rpk` with the CI release APK.

## Protocol

Phone to watch:

```json
{"v":1,"type":"nav","seq":42,"kind":"turn-right","street":"Oak Ave",
 "toGo":120,"etaSec":18,"nextKind":"turn-left","nextStreet":"5th St",
 "nextToGo":260,"speedKmh":34,"remainingMeters":900,"rerouting":false,
 "arrived":false,"steps":[{"kind":"turn-right","street":"Oak Ave","toGo":120}]}
```

Watch to phone:

```json
{"v":1,"type":"cmd","action":"repeat|mute|unmute|end|reroute"}
```
