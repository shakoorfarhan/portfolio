#!/usr/bin/env sh
set -e

if [ "${ENABLE_WARM_JOB_CRON:-true}" = "true" ]; then
  echo "Starting warm job scheduler..."
  mkdir -p /var/log
  touch /var/log/warm-jobs.log
  supercronic /etc/cron.d/warm-jobs &
fi

echo "Waiting for Redis..."
until nc -z redis 6379; do
  echo "  -> Redis not ready, sleeping 2s"
  sleep 2
done
echo "Redis is ready!"

echo "⏳ Waiting for Postgres at $DATABASE_URL ..."
until nc -z db 5432; do
  echo "  -> DB not ready, sleeping 2s"
  sleep 2
done
echo "Postgres is ready!"

echo "Running Prisma migrations..."
npx prisma migrate deploy || npx prisma db push

echo "Starting app..."
npm run start -- -p 3000
