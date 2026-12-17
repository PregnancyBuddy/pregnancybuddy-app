#!/bin/sh
# Start command of the image on Azure (docker compose uses its own command with --reload).
# 1. Bring the database up to date, 2. start the API (no --reload in production).
# Keep LF line endings (see .gitattributes): a Windows CRLF breaks this script in Linux.
set -e
alembic upgrade head
exec uvicorn app.main:app --host 0.0.0.0 --port 8000 --proxy-headers --forwarded-allow-ips="*"
