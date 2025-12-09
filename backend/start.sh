#!/bin/bash
set -e

echo "=========================================="
echo "[START] Backend startup script"
echo "=========================================="

# Wait a bit for database to be ready
echo "[DB] Waiting for database connection..."
sleep 3

# Check if migrations exist, if not use db push
if [ -d "prisma/migrations" ] && [ "$(ls -A prisma/migrations)" ]; then
    echo "[DB] Migrations found, running migrate deploy..."
    npx prisma migrate deploy || {
        echo "[DB] migrate deploy failed, trying db push..."
        npx prisma db push --accept-data-loss || true
    }
else
    echo "[DB] No migrations found, using db push to sync schema..."
    npx prisma db push --accept-data-loss || {
        echo "[DB] db push failed, trying migrate dev..."
        npx prisma migrate dev --name init || true
    }
fi

# Seed database
echo "[DB] Seeding database..."
npx prisma db seed || {
    echo "[DB] Seed failed or already seeded, continuing..."
}

# Start server
echo "[START] Starting Node.js server..."
exec node index.js

