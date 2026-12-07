#!/bin/sh
# Builds the guide and publishes it to the server (Caddy). Needs key-based SSH access as root.
# Run from anywhere: sh deploy/deploy.sh
set -e
HOST=root@141.105.70.171
cd "$(dirname "$0")/.."
PYTHONIOENCODING=utf-8 python tools/build.py >/dev/null
TMP="${TMPDIR:-/tmp}/guide-site.tar.gz"
tar -czf "$TMP" *.html css js
scp -q "$TMP" "$HOST:/tmp/guide-site.tar.gz"
scp -q deploy/guide.caddy deploy/server-setup.sh "$HOST:/tmp/"
ssh "$HOST" "sh /tmp/server-setup.sh"
rm -f "$TMP"
echo "Open http://141.105.70.171/"
