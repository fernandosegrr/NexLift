#!/usr/bin/env bash
# Run manually from the PostgreSQL service during the NexLift cutover.
set -euo pipefail
umask 077
[[ $# == 3 && $1 =~ ^[a-f0-9]{32}$ && $2 =~ ^nexlift-recovery-diary\.[a-zA-Z0-9]+$ && -r $3 && $(id -u) == 0 ]]
cluster_id=$1
archive="$PGDATA/$2"
plan=$(realpath -e -- "$3")
manifest="$archive/verified-restore.txt"
[[ -d $archive && ! -L $archive && -f $manifest ]]
grep -Fxq "cluster=$cluster_id" "$manifest"
grep -Fxq 'database=demo' "$manifest"
plan_sha=$(sha256sum "$plan" | cut -d ' ' -f 1)
grep -Fxq "plan_sha256=$plan_sha" "$manifest"
created_at=$(date -u -d "$(sed -n 's/^verified_utc=//p' "$manifest")" +%s)
age=$(( $(date -u +%s) - created_at ))
(( age >= 0 && age < 86400 ))
(cd "$archive" && sha256sum --check --status archive-files.sha256)

db_user=${POSTGRES_USER:-postgres}
unset PGHOST PGHOSTADDR PGPORT PGSERVICE PGSERVICEFILE PGOPTIONS PGPASSWORD PGDATABASE PGUSER
export PGCONNECT_TIMEOUT=5
result=$(psql -X -w -qAt -v ON_ERROR_STOP=1 -v target_identity="$cluster_id" -v target_major=17 \
    -h /var/run/postgresql -p 5432 -U "$db_user" -d demo -f "$plan" 2> "$archive/upgrade.private.log") || {
    printf 'NEXLIFT_DIARY_UPGRADE_FAILED; check private log before retrying\n' >&2
    exit 1
}
printf '%s\n' "$result"
