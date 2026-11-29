#!/usr/bin/env bash
set -euo pipefail

: "${MULTICA_TASK_ID:?Run this script through multica test run so the disposable PostgreSQL resource is task-scoped}"
mkdir -p output
container_name="mka196-rkat-pg16-${MULTICA_TASK_ID//[^a-zA-Z0-9]/}"
log_file="output/rkat-coa-postgres16.log"
rm -f "$log_file"

cleanup() {
  if docker inspect "$container_name" >/dev/null 2>&1; then
    docker logs "$container_name" >>"$log_file" 2>&1 || true
    docker rm -f "$container_name" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT

docker run --detach --name "$container_name" \
  --label "multica.task_id=$MULTICA_TASK_ID" \
  --label 'multica.lifecycle=temporary-test' \
  --env POSTGRES_USER=postgres \
  --env POSTGRES_PASSWORD=temporary-test \
  --env POSTGRES_DB=rkat_coa_test \
  --publish 127.0.0.1::5432 \
  postgres:16-alpine | tee "$log_file"
container_id=$(docker inspect --format '{{.Id}}' "$container_name")
multica test-resource register --type docker_container --id "$container_id" \
  --name "$container_name" --task-id "$MULTICA_TASK_ID" --lifecycle temporary-test
port=$(docker port "$container_name" 5432/tcp | awk -F: '{print $NF}')

for attempt in $(seq 1 60); do
  if docker exec "$container_name" pg_isready -U postgres -d rkat_coa_test >/dev/null 2>&1; then
    break
  fi
  if [ "$attempt" -eq 60 ]; then
    echo 'PostgreSQL 16 did not become ready within 60 seconds.' | tee -a "$log_file"
    exit 1
  fi
  sleep 1
done

RKAT_COA_TEST_DATABASE_URL="postgresql://postgres:temporary-test@127.0.0.1:${port}/rkat_coa_test" \
  node --test server/rkat-coa.postgres16.test.js 2>&1 | tee -a "$log_file"
