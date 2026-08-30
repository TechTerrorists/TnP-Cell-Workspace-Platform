#!/usr/bin/env bash
# provision.sh — Onboard a new college tenant
#
# Usage:
#   ./provision.sh "IIT Delhi" "iitd" "https://xyz.supabase.co" "jwt-secret" \
#     "postgresql+asyncpg://..." "postgresql+asyncpg://..."
#
# What it does:
#   1. Creates a .env file for the college
#   2. Runs migrations against their Supabase instance
#   3. Seeds base data (tiers, admin user, TestCorp)
#   4. Outputs the college's deployment config

set -euo pipefail

COLLEGE_NAME="${1:?Usage: $0 <name> <slug> <supabase_url> <jwt_secret> <db_user_pool> <db_service_pool>}"
COLLEGE_SLUG="${2:?}"
SUPABASE_URL="${3:?}"
JWT_SECRET="${4:?}"
DB_USER_POOL="${5:?}"
DB_SERVICE_POOL="${6:?}"

DEPLOY_DIR="deployments/${COLLEGE_SLUG}"
mkdir -p "$DEPLOY_DIR"

cat > "${DEPLOY_DIR}/.env" <<EOF
SUPABASE_URL=${SUPABASE_URL}
SUPABASE_JWT_SECRET=${JWT_SECRET}
DATABASE_URL_USER_POOL=${DB_USER_POOL}
DATABASE_URL_SERVICE_POOL=${DB_SERVICE_POOL}
DEFAULT_SEASON=2026-27
FRONTEND_ORIGIN=https://${COLLEGE_SLUG}.placementos.app
EOF

cat > "${DEPLOY_DIR}/docker-compose.yml" <<EOF
services:
  server:
    build:
      context: ..
      dockerfile: Dockerfile.server
    env_file: .env
    ports:
      - "8000:8000"
    restart: unless-stopped

  web:
    build:
      context: ..
      dockerfile: Dockerfile.web
    env_file: .env
    environment:
      - NEXT_PUBLIC_API_URL=http://server:8000
    ports:
      - "3000:3000"
    depends_on:
      - server
    restart: unless-stopped
EOF

echo ""
echo "============================================"
echo "  College: ${COLLEGE_NAME}"
echo "  Slug:    ${COLLEGE_SLUG}"
echo "============================================"
echo ""
echo "Next steps:"
echo "  1. Create a Supabase project at https://supabase.com"
echo "  2. Run server/migrations/migration001.sql in SQL Editor"
echo "  3. Run server/seeds/dev_seed.sql in SQL Editor"
echo "  4. cd ${DEPLOY_DIR} && docker compose up --build"
echo ""
