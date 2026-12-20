#!/bin/sh
set -eu
secret=$(sed -n 's/^CRON_SECRET=//p' /etc/griakvaryum/production.env)
test "${#secret}" -ge 32
status=0
for job in payments notifications; do
    printf 'Authorization: Bearer %s\n' "$secret" |
        curl -fsS --max-time 240 -o /dev/null -H @- -H 'Host: griakvaryum.com' \
            -X POST "http://127.0.0.1:3000/api/internal/$job" || status=1
done
exit "$status"
