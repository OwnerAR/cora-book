#!/usr/bin/env bash
# Salin ulang source TailAdmin Free (MIT) ke web/. Jalankan dari root repo.
set -euo pipefail
TAG="${TAILADMIN_TAG:-v2.5.2}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
WEB="$ROOT/web"
TMP="${TMPDIR:-/tmp}/qora-tailadmin-vendor"
rm -rf "$TMP"
git clone --depth 1 --branch "$TAG" https://github.com/TailAdmin/free-nextjs-admin-dashboard.git "$TMP" \
  || git clone --depth 1 https://github.com/TailAdmin/free-nextjs-admin-dashboard.git "$TMP"
SRC="$TMP/src"
echo "Vendor TailAdmin $TAG -> $WEB"
cp -r "$SRC/layout" "$WEB/src/"
cp -r "$SRC/components/common" "$WEB/src/components/"
cp -r "$SRC/components/main" "$WEB/src/components/"
cp -r "$SRC/components/others" "$WEB/src/components/"
cp -r "$SRC/components/ui/"*.tsx "$WEB/src/components/ui/"
cp -r "$SRC/context" "$WEB/src/"
cp -r "$SRC/icons" "$WEB/src/"
cp -r "$SRC/utils" "$WEB/src/"
cp -r "$SRC/hooks/"*.ts "$WEB/src/hooks/" 2>/dev/null || true
cp "$TMP/LICENSE" "$WEB/vendor/tailadmin/LICENSE"
echo "$TAG" > "$WEB/vendor/tailadmin/VERSION"
cp "$SRC/app/globals.css" "$WEB/src/app/globals.tailadmin.css"
cp "$SRC/messages/en.json" "$WEB/src/messages/en.json"
echo "Selesai. Gabungkan globals.tailadmin.css ke globals.css dan sesuaikan shim Qora."