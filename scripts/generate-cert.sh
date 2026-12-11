#!/usr/bin/env bash
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CERT_DIR="$PROJECT_ROOT/certs"
CONFIG="$CERT_DIR/localhost.cnf"
CONFIG_INPUT="$CONFIG"
KEY="$CERT_DIR/localhost-key.pem"
CERT="$CERT_DIR/localhost-cert.pem"

if ! command -v openssl >/dev/null 2>&1; then
  echo "OpenSSL was not found in PATH. Install OpenSSL and run this script again." >&2
  exit 1
fi

mkdir -p "$CERT_DIR"

if [[ -n "${EDUSHIELD_CERT_IP:-}" ]]; then
  if [[ ! "$EDUSHIELD_CERT_IP" =~ ^([0-9]{1,3}\.){3}[0-9]{1,3}$ ]] || \
    ! awk -F. '{ for (i = 1; i <= 4; i++) if ($i > 255) exit 1 }' <<< "$EDUSHIELD_CERT_IP"; then
    echo "EDUSHIELD_CERT_IP must be a valid IPv4 address." >&2
    exit 1
  fi
  CONFIG="$(mktemp)"
  trap 'rm -f "$CONFIG"' EXIT
  sed "s/IP\.3 = 127\.0\.0\.1/IP.3 = $EDUSHIELD_CERT_IP/" "$CONFIG_INPUT" > "$CONFIG"
else
  CONFIG="$(mktemp)"
  trap 'rm -f "$CONFIG"' EXIT
  cp "$CONFIG_INPUT" "$CONFIG"
fi

if ! openssl req -x509 -newkey rsa:2048 -sha256 -nodes \
  -keyout "$KEY" -out "$CERT" -days 365 \
  -config "$CONFIG"; then
  echo "Certificate generation failed. Check the OpenSSL installation and $CONFIG." >&2
  exit 1
fi

chmod 600 "$KEY" 2>/dev/null || true
echo "Generated a local test certificate:"
echo "  $CERT"
echo "  $KEY"
echo "This certificate is self-signed and may trigger a browser warning."
