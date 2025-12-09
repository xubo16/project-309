#!/bin/bash
set -e

echo "=========================================="
echo "[START] Backend startup script"
echo "=========================================="

# Wait a bit for database to be ready
echo "[DB] Waiting for database connection..."
sleep 2

# Run migrations
echo "[DB] Running Prisma migrations..."
npx prisma migrate deploy || {
    echo "[DB] Migration failed, trying migrate dev..."
    npx prisma migrate dev --name init || true
}

# Seed database
echo "[DB] Seeding database..."
npx prisma db seed || {
    echo "[DB] Seed failed or already seeded, continuing..."
}

# Start server
echo "[START] Starting Node.js server..."
exec node index.js

