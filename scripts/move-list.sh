#!/usr/bin/env bash
# Moves the channel list the code held until 2.20.0 into the Worker's storage. Used once, by
# the move-list job in deploy.yml; safe to run again. Usage: move-list.sh --remote|--local
set -euo pipefail

where=$1
kv() { npx wrangler kv key "$@" --binding KV --config worker/wrangler.jsonc "$where"; }

# Read first, tested after: a failure to read must stop here, not pass for "moved".
marks=$(kv list --prefix channels:version)
if ! grep -q '"channels:version"' <<< "$marks"; then
  echo "The list has already moved."
  exit 0
fi

# Up to 2.19.0 viewers get the code's list. A list saved on 2.19.1 or later is what they get
# now, with changes the code's list does not have: it must not be replaced.
version=$(kv get channels:version --text)
newest=$(printf '%s\n' "$version" 2.19.1 | sort -V | tail -n 1)
if [ "$newest" = "$version" ]; then
  echo "::error::A list was saved in the admin area on version $version. Merge it by hand first."
  exit 1
fi

work=$(mktemp -d)
git show "$LIST_COMMIT:src/channels/channels.json" > "$work/new.json"
kv get channels --text > "$work/old.json"
kv put channels:previous --path "$work/old.json"
kv put channels --path "$work/new.json" --metadata "{\"savedAt\":\"$(date -u +%Y-%m-%dT%H:%M:%S.000Z)\"}"
kv delete channels:version
echo "Moved the list. Waiting for every location to see it."
# Cloudflare keeps a read value for up to a minute, and the next job reads the list back.
[ "$where" = --local ] || sleep 75
