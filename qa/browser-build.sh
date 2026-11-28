#!/bin/bash
# Invoke via local-stack.sh. QA_PLAYWRIGHT may point to an existing local installation.
set -eu
cd "$(dirname "$0")/.."
root=$PWD
scratch=$(mktemp -d "${TMPDIR:-/tmp}/ocupatib-qa.XXXXXXXX")
server=
cleanup() {
  if [[ -n $server ]]; then kill "$server" 2>/dev/null || true; wait "$server" || true; fi
  rm -rf "$scratch"
}
trap cleanup EXIT
cp -R app lib package.json tsconfig.json "$scratch/"
for input in public next.config.*; do
  if [[ -e "$input" ]]; then cp -R "$input" "$scratch/"; fi
done
ln -s "$root/node_modules" "$scratch/node_modules"
cd "$scratch"
export NEXT_TELEMETRY_DISABLED=1
if [[ ${1:-} == --cloud-one-report ]]; then
  unset NEXT_PUBLIC_SUPABASE_URL NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  ln -s "$root/.env.local" .env.local
  proof=cloud.cjs
else
  export NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:19478
  export NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_qa_fixture
  proof=browser.cjs
  if [[ ${1:-} == --pwa ]]; then proof=pwa.cjs; fi
fi
node node_modules/next/dist/bin/next build --webpack
node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 19479 >server.log 2>&1 &
server=$!
for ((i=0; i<50; i++)); do
  kill -0 "$server" || { cat server.log; exit 1; }
  if grep -qi 'ready' server.log; then break; fi
  sleep .2
done
kill -0 "$server"
node "$root/qa/$proof"
