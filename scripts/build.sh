#!/usr/bin/env bash
# Erstellt ein ZIP der Erweiterung in dist/
set -euo pipefail
cd "$(dirname "$0")/.."
version=$(node -p "require('./extension/manifest.json').version")
mkdir -p dist
out="dist/kleinanzeigen-gratis-verlaengerer-v${version}.zip"
rm -f "$out"
(cd extension && zip -q -r -X "../$out" . -x '.*')
echo "Erstellt: $out"
