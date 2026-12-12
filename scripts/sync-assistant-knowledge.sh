#!/usr/bin/env bash
# Ingatkan maintainer: setelah mengubah web/src/lib/guide.ts atau alur domain,
# perbarui juga backend/internal/assistant/knowledge.md (basis prompt AI).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
GUIDE="$ROOT/web/src/lib/guide.ts"
KNOW="$ROOT/backend/internal/assistant/knowledge.md"
if [ ! -f "$GUIDE" ]; then
  echo "Tidak menemukan $GUIDE"
  exit 1
fi
echo "Cek sinkronisasi pengetahuan asisten AI:"
echo "  Sumber UI:  $GUIDE"
echo "  Embed API: $KNOW"
echo ""
echo "Jika Panduan berubah, salin ringkasan ke knowledge.md lalu deploy ulang API."