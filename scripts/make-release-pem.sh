#!/usr/bin/env bash
set -euo pipefail

KEYSTORE="${ROADASSIST_RELEASE_KEYSTORE:-$HOME/roadassist-release.keystore}"
ALIAS="${ANDROID_KEY_ALIAS:-roadassist}"
OUT_DIR="$(cd "$(dirname "$0")/.." && pwd)/sign/release"

if [ ! -f "$KEYSTORE" ]; then
  echo "Keystore not found: $KEYSTORE" >&2
  exit 1
fi

if [ -z "${ANDROID_STORE_PASSWORD:-}" ]; then
  read -r -s -p "Keystore password: " ANDROID_STORE_PASSWORD
  echo
fi
if [ -z "${ANDROID_KEY_PASSWORD:-}" ]; then
  read -r -s -p "Key password: " ANDROID_KEY_PASSWORD
  echo
fi

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

keytool -importkeystore \
  -srckeystore "$KEYSTORE" \
  -srcstoretype PKCS12 \
  -srcstorepass "$ANDROID_STORE_PASSWORD" \
  -srcalias "$ALIAS" \
  -destkeystore "$TMP_DIR/release.p12" \
  -deststoretype PKCS12 \
  -deststorepass "$ANDROID_KEY_PASSWORD" \
  -destkeypass "$ANDROID_KEY_PASSWORD"

openssl pkcs12 -in "$TMP_DIR/release.p12" -nodes -passin pass:"$ANDROID_KEY_PASSWORD" -out "$TMP_DIR/release.pem"

mkdir -p "$OUT_DIR"
awk '/BEGIN PRIVATE KEY/{f=1} f{print} /END PRIVATE KEY/{f=0}' "$TMP_DIR/release.pem" > "$OUT_DIR/private.pem"
awk '/BEGIN CERTIFICATE/{f=1} f{print} /END CERTIFICATE/{f=0}' "$TMP_DIR/release.pem" > "$OUT_DIR/certificate.pem"

openssl x509 -in "$OUT_DIR/certificate.pem" -noout -fingerprint -sha256
echo "Wrote $OUT_DIR/private.pem and $OUT_DIR/certificate.pem"
