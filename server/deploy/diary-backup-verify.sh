#!/usr/bin/env bash
# Run inside the PostgreSQL service with its local administrative socket.
# Writes an encrypted archive and verifies it in a separate local cluster.
set -euo pipefail
umask 077

[[ ( $# == 2 || $# == 3 ) && $1 =~ ^[a-f0-9]{32}$ && -r $2 && $(id -u) == 0 ]]
cluster_id=$1
public_key=$2
plan=${3:-}
[[ -z $plan || -r $plan ]]
db_user=${POSTGRES_USER:-postgres}
data=$(realpath -e -- "$PGDATA")
socket=/var/run/postgresql
port=5432
export PGCONNECT_TIMEOUT=5 LC_ALL=C
unset PGHOST PGHOSTADDR PGPORT PGSERVICE PGSERVICEFILE PGOPTIONS PGPASSWORD PGDATABASE PGUSER
source_psql() {
    PGOPTIONS='-c default_transaction_read_only=on -c lock_timeout=3000 -c statement_timeout=60000' \
        psql -X -w -qAt -v ON_ERROR_STOP=1 -h "$socket" -p "$port" -U "$db_user" -d demo "$@"
}

identity=$(source_psql -c "SELECT md5(system_identifier::text||':'||oid::text)||'|'||(current_setting('server_version_num')::int/10000)||'|'||current_setting('data_directory') FROM pg_control_system(),pg_database WHERE datname=current_database()")
[[ $identity == "$cluster_id|17|$data" ]]
bytes=$(source_psql -c 'SELECT pg_database_size(current_database())')
for disk in "$data" /tmp; do
    available=$(df -Pk -- "$disk" | awk 'NR==2 {print $4}')
    [[ $available =~ ^[0-9]+$ && $bytes =~ ^[0-9]+$ ]]
    (( available * 1024 > bytes * 4 + 268435456 ))
done

work=$(mktemp -d /tmp/nexlift-diary-backup.XXXXXXXX)
scratch=$(mktemp -d /tmp/nexlift-diary-restore.XXXXXXXX)
started=false
snapshot_pid=''
stage=backup
finish() {
    local status=$?
    trap - EXIT
    if [[ -n $snapshot_pid ]]; then
        printf '\\q\n' >&8 || true
        wait "$snapshot_pid" || true
    fi
    if $started; then
        if ! runuser -u postgres -- pg_ctl -D "$scratch/data" -m fast -w stop >> "$work/private.log" 2>&1; then
            printf 'NEXLIFT_BACKUP_FAILED stage=stop\n' >&2
            exit 1
        fi
    fi
    if (( status != 0 )) && [[ $stage == upgrade_rehearsal ]]; then
        grep -oE 'Diario target identity or role rejected|Diario migration already active|Diario migration history rejected|Operation journal schema incompatible|Pre-Diario catalog mismatch|Phase 3 catalog mismatch|Pre-existing records changed' "$work/private.log" | tail -n 1 || true
    fi
    [[ $work == /tmp/nexlift-diary-backup.* && $scratch == /tmp/nexlift-diary-restore.* ]]
    rm -rf -- "$work" "$scratch"
    if (( status != 0 )); then printf 'NEXLIFT_BACKUP_FAILED stage=%s\n' "$stage" >&2; fi
    exit "$status"
}
trap finish EXIT
trap 'exit 1' HUP INT TERM

cat > "$work/fingerprint.sql" <<'SQL'
SET LOCAL TIME ZONE 'UTC';
SELECT format('SELECT jsonb_build_array(%L, %L, count(*), coalesce(md5(string_agg(hash, '''' ORDER BY hash)), md5(''''))) FROM (SELECT md5(row_to_json(t)::text) AS hash FROM %I.%I AS t) AS rows', schemaname, tablename, schemaname, tablename)
FROM pg_tables WHERE schemaname NOT IN ('pg_catalog','information_schema') AND schemaname !~ '^pg_toast' ORDER BY schemaname,tablename
\gexec
SQL
mkfifo -m 600 "$work/snapshot.in"
exec 8<> "$work/snapshot.in"
source_psql <&8 > "$work/snapshot.out" 2> "$work/private.log" &
snapshot_pid=$!
printf '%s\n' 'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;' 'SELECT pg_export_snapshot();' >&8
for (( i=0; i<100; i++ )); do
    [[ -s "$work/snapshot.out" ]] && break
    kill -0 "$snapshot_pid"
    sleep 0.1
done
snapshot=$(cat "$work/snapshot.out")
[[ $snapshot =~ ^[a-fA-F0-9]{8}-[a-fA-F0-9]{8}-[0-9]+$ ]]
{
    printf "BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;\nSET TRANSACTION SNAPSHOT '%s';\n" "$snapshot"
    cat "$work/fingerprint.sql"
    printf 'COMMIT;\n'
} | source_psql > "$work/source.rows" 2>> "$work/private.log"
[[ -s "$work/source.rows" ]]
dump() {
    PGOPTIONS='-c default_transaction_read_only=on -c statement_timeout=60000' \
        pg_dump -w -h "$socket" -p "$port" -U "$db_user" -d demo --lock-wait-timeout=3000 \
        --snapshot="$snapshot" "$@"
}
normalize() { sed -E '/^\\(un)?restrict /d'; }
dump -Fc -f "$work/source.dump" 2>> "$work/private.log"
dump --schema-only --no-owner --no-privileges 2>> "$work/private.log" | normalize > "$work/source.schema"
printf 'COMMIT;\n\\q\n' >&8
wait "$snapshot_pid"
snapshot_pid=''

stage=encryption
openssl rand -hex 32 > "$work/key" 2>> "$work/private.log"
openssl enc -aes-256-cbc -pbkdf2 -iter 600000 -salt -pass file:"$work/key" \
    -in "$work/source.dump" -out "$work/source.dump.enc" 2>> "$work/private.log"
openssl pkeyutl -encrypt -pubin -inkey "$public_key" -pkeyopt rsa_padding_mode:oaep \
    -pkeyopt rsa_oaep_md:sha256 -in "$work/key" -out "$work/key.enc" 2>> "$work/private.log"
openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -pass file:"$work/key" \
    -in "$work/source.dump.enc" -out "$work/recovered.dump" 2>> "$work/private.log"
cmp -s "$work/source.dump" "$work/recovered.dump"

stage=restore
chown postgres:postgres "$scratch"
runuser -u postgres -- initdb -D "$scratch/data" -U postgres --auth-local=trust --auth-host=reject \
    --no-locale --encoding=UTF8 >> "$work/private.log" 2>&1
runuser -u postgres -- pg_ctl -D "$scratch/data" -l "$scratch/postgres.log" \
    -o "-c listen_addresses='' -k $scratch -p 64329" -w start >> "$work/private.log" 2>&1
started=true
scratch_connection=(-w -h "$scratch" -p 64329 -U postgres)
createdb "${scratch_connection[@]}" demo 2>> "$work/private.log"
restored=$(psql -X -qAt "${scratch_connection[@]}" -d demo \
    -c "SELECT current_setting('data_directory')||'|'||(inet_server_addr() IS NULL)::text")
[[ $restored == "$scratch/data|true" ]]
pg_restore "${scratch_connection[@]}" --dbname=demo --exit-on-error --single-transaction \
    --no-owner --no-privileges "$work/recovered.dump" 2>> "$work/private.log"
{ printf 'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;\n'; cat "$work/fingerprint.sql"; printf 'COMMIT;\n'; } |
    psql -X -qAt -v ON_ERROR_STOP=1 "${scratch_connection[@]}" -d demo > "$work/restored.rows" 2>> "$work/private.log"
pg_dump "${scratch_connection[@]}" -d demo --schema-only --no-owner --no-privileges 2>> "$work/private.log" |
    normalize > "$work/restored.schema"
stage=compare_rows
cmp -s "$work/source.rows" "$work/restored.rows"
stage=compare_schema
cmp -s "$work/source.schema" "$work/restored.schema"

plan_sha=none
if [[ -n $plan ]]; then
    stage=upgrade_rehearsal
    probe_psql=(psql -X -qAt -v ON_ERROR_STOP=1 "${scratch_connection[@]}" -d demo)
    scratch_id=$("${probe_psql[@]}" -c "SELECT md5(system_identifier::text||':'||oid::text) FROM pg_control_system(),pg_database WHERE datname=current_database()")
    [[ $scratch_id =~ ^[a-f0-9]{32}$ && $scratch_id != "$cluster_id" ]]
    result=$("${probe_psql[@]}" -v target_identity="$scratch_id" -v target_major=17 -f "$plan" 2>> "$work/private.log")
    [[ $result == 'NEXLIFT_DIARY_UPGRADE_READY pending_before=t' ]]
    result=$("${probe_psql[@]}" -v target_identity="$scratch_id" -v target_major=17 -f "$plan" 2>> "$work/private.log")
    [[ $result == 'NEXLIFT_DIARY_UPGRADE_READY pending_before=f' ]]
    plan_sha=$(sha256sum "$plan" | cut -d ' ' -f 1)
fi

stage=retain
out=$(mktemp -d "$data/nexlift-recovery-diary.XXXXXXXX")
install -m 600 -o postgres -g postgres "$work/source.dump.enc" "$work/key.enc" "$out/"
sha256sum "$work/source.dump" | cut -d ' ' -f 1 > "$out/archive.sha256"
(cd "$out" && sha256sum source.dump.enc key.enc > archive-files.sha256 && sha256sum -c archive-files.sha256 >/dev/null)
table_count=$(wc -l < "$work/restored.rows")
printf 'cluster=%s\ndatabase=demo\nverified_utc=%s\ntables=%s\nplan_sha256=%s\n' "$cluster_id" "$(date -u +%FT%TZ)" "$table_count" "$plan_sha" > "$out/verified-restore.txt"
chown postgres:postgres "$out" "$out"/*.sha256 "$out/verified-restore.txt"
printf 'NEXLIFT_BACKUP_VERIFIED tables=%s archive=%s plan_sha256=%s\n' "$table_count" "${out##*/}" "$plan_sha"
