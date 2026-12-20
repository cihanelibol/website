#!/bin/sh
set -eu
secret=$(sed -n 's/^CRON_SECRET=//p' /etc/griakvaryum/production.env)
test "${#secret}" -ge 32
printf 'Authorization: Bearer %s\n' "$secret" |
    curl -fsS --max-time 75 -o /dev/null -H @- -H 'Host: griakvaryum.com' \
      -X POST "http://127.0.0.1:3000/api/internal/market?source=${1:-teleskop}"
