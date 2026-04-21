#!/bin/bash
# scripts/init-kafka-topics.sh

KAFKA_BROKER="kafka:9092"
echo "Waiting for Kafka to be ready..."
sleep 10

echo "Creating Kafka topics..."

TOPICS=(
    "user.registered:3"
    "user.profile.updated:3"
    "user.deleted:3"
    "video.uploaded:6"
    "video.metadata.updated:3"
    "video.deleted:3"
    "transcode.completed:6"
    "transcode.failed:3"
    "channel.created:3"
    "channel.subscribed:3"
    "channel.unsubscribed:3"
    "comment.created:3"
    "comment.replied:3"
    "comment.mention:3"
    "comment.deleted:3"
    "reaction.changed:6"
    "view.recorded:6"
    "watch.progress:6"
)

for TOPIC_PAIR in "${TOPICS[@]}"; do
    IFS=':' read -r TOPIC PARTITIONS <<< "$TOPIC_PAIR"
    kafka-topics --create \
        --bootstrap-server $KAFKA_BROKER \
        --topic "$TOPIC" \
        --partitions "$PARTITIONS" \
        --replication-factor 1 \
        --if-not-exists
    echo "  ✓ $TOPIC ($PARTITIONS partitions)"
done

echo "All topics created!"
kafka-topics --list --bootstrap-server $KAFKA_BROKER