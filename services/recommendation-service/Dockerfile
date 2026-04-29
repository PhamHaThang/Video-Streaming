FROM python:3.11-slim

WORKDIR /app

# Install build deps for scipy/numpy/implicit (C extensions)
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential curl && rm -rf /var/lib/apt/lists/*

# Install Python dependencies (cached layer)
COPY services/recommendation-service/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY services/recommendation-service/app ./app
COPY services/recommendation-service/scripts ./scripts

# Create models directory
RUN mkdir -p /app/models

EXPOSE 8089

HEALTHCHECK --interval=30s --timeout=10s --retries=5 --start-period=30s \
    CMD curl -sf http://localhost:8089/health || exit 1

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8089"]
