#!/bin/sh
# Publishes the guide from /tmp/guide-site.tar.gz into /var/www/guide and serves it with the existing Caddy.
# The MCP panel's own file (/etc/caddy/mcomplex-panel.caddy) is never touched.
set -e
SITE=/var/www/guide

# unpack the new version next to the old one, then swap
rm -rf "$SITE.new" && mkdir -p "$SITE.new"
tar -xzf /tmp/guide-site.tar.gz -C "$SITE.new"
rm -rf "$SITE.old"
if [ -d "$SITE" ]; then mv "$SITE" "$SITE.old"; fi
mv "$SITE.new" "$SITE"
chmod -R a+rX "$SITE"

# site config + import line (re-added if the panel installer rewrote the Caddyfile)
cp /etc/caddy/Caddyfile /tmp/Caddyfile.before-guide
[ -f /etc/caddy/guide.caddy ] && cp /etc/caddy/guide.caddy /tmp/guide.caddy.before
cp /tmp/guide.caddy /etc/caddy/guide.caddy
grep -q 'import /etc/caddy/guide.caddy' /etc/caddy/Caddyfile || echo 'import /etc/caddy/guide.caddy' >> /etc/caddy/Caddyfile

if ! caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/tmp/caddy-validate.log 2>&1; then
  # put the previous config back so the panel keeps working after any restart
  cp /tmp/Caddyfile.before-guide /etc/caddy/Caddyfile
  if [ -f /tmp/guide.caddy.before ]; then cp /tmp/guide.caddy.before /etc/caddy/guide.caddy; else rm -f /etc/caddy/guide.caddy; fi
  cat /tmp/caddy-validate.log >&2
  echo "Caddy config invalid — restored previous config, site files are in $SITE" >&2
  exit 1
fi
systemctl reload caddy

rm -f /tmp/guide-site.tar.gz /tmp/guide.caddy
echo "DEPLOYED $(date)"
