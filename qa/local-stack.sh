#!/bin/bash
# Run with bash. An optional child command gets QA_REST_URL until it exits.
set -eu
cd "$(dirname "$0")/.."
prefix="ocupatib-qa-$(uuidgen | tr '[:upper:]' '[:lower:]')"
db="$prefix-db"
api="$prefix-api"
docker_local() { docker --host "unix://$HOME/.colima/default/docker.sock" "$@"; }
cleanup() {
  docker_local rm -fv "$api" "$db" >/dev/null 2>&1 || true
  docker_local network rm "$prefix" >/dev/null 2>&1 || true
}
docker_local network create "$prefix" >/dev/null
trap cleanup EXIT
docker_local run -d --pull never --network "$prefix" --name "$db" \
  -e POSTGRES_PASSWORD=local-fixture postgres:17-alpine -c wal_level=logical >/dev/null
sql() { docker_local exec -i "$db" psql -Xq -v ON_ERROR_STOP=1 -U postgres "$@"; }
for ((i=0; i<60; i++)); do
  if docker_local exec "$db" pg_isready -h 127.0.0.1 -q; then break; fi
  sleep 1
done
sql <<'SQL'
create role anon;
create role authenticated;
create role qa_api login password 'local-fixture';
grant anon to qa_api;
create publication supabase_realtime;
SQL
for migration in supabase/migrations/*.sql; do sql < "$migration"; done
sql <<'SQL'
do $$ begin
  if not exists (select from pg_publication_tables where pubname='supabase_realtime'
    and schemaname='public' and tablename='reports') then
    raise exception 'reports missing from publication';
  end if;
end $$;
SQL
docker_local run -d --pull never --network "$prefix" --name "$api" -p 127.0.0.1::3000 \
  -e "PGRST_DB_URI=postgres://qa_api:local-fixture@$db/postgres" \
  -e PGRST_DB_ANON_ROLE=anon postgrest/postgrest:v16.5 >/dev/null
address=$(docker_local port "$api" 3000/tcp) || { docker_local logs "$api"; exit 1; }
export QA_REST_URL="http://$address"
python3 qa/rest.py
if (($#)); then "$@"; fi
