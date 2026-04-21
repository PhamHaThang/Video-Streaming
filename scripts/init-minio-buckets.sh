#!/bin/bash
# scripts/init-minio-buckets.sh

MINIO_ENDPOINT="http://localhost:9000"
MINIO_USER="${MINIO_ROOT_USER:-minioadmin}"
MINIO_PASS="${MINIO_ROOT_PASSWORD:-minioadmin}"
ALIAS="local"

echo "=== Setting up MinIO ==="

if ! command -v mc &> /dev/null; then
    echo "Installing MinIO Client..."
    curl -sL https://dl.min.io/client/mc/release/linux-amd64/mc \
        -o /usr/local/bin/mc
    chmod +x /usr/local/bin/mc
fi

# Cấu hình alias
mc alias set $ALIAS $MINIO_ENDPOINT $MINIO_USER $MINIO_PASS

# Tạo buckets
BUCKETS=("video-raw" "video-hls" "video-thumbnails" "user-avatars" "channel-banners")

for BUCKET in "${BUCKETS[@]}"; do
    mc mb $ALIAS/$BUCKET --ignore-existing
    echo "  ✓ Created bucket: $BUCKET"
done

echo "=== MinIO setup complete ==="
echo ""
echo "Buckets:"
mc ls $ALIAS