FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY alembic.ini .
COPY alembic ./alembic
COPY app ./app
COPY start.sh .
# Safety: remove Windows line endings from the start script, then make it runnable.
RUN sed -i 's/\r$//' start.sh && chmod +x start.sh
# Run as a normal user, not root (safer on Azure). The code stays read-only for this user;
# only /app itself is writable (pytest cache when docker compose runs the tests).
RUN useradd --create-home --uid 1000 appuser && chown appuser /app
USER appuser
EXPOSE 8000
# On Azure: migrations + uvicorn (start.sh). docker compose overrides this with --reload.
CMD ["./start.sh"]
