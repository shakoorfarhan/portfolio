#!/usr/bin/env sh
set -e

echo "Waiting for Postgres at $DATABASE_URL ..."
# naive wait; you can swap with 'wait-for-it' if you prefer
until nc -z db 5432; do
  echo "  -> DB not ready, sleeping 1s"
  sleep 1
done

echo "Running Prisma migrations..."
npx prisma migrate deploy || npx prisma db push

echo "Starting app..."
# Next.js production start
npm run start -- -p 3000