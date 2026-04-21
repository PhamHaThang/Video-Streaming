#!/bin/bash
# scripts/init-elasticsearch.sh

ES_HOST="http://elasticsearch:9200"
echo "Waiting for Elasticsearch..."
sleep 15

# Videos index
curl -X PUT "$ES_HOST/videos" -H 'Content-Type: application/json' -d '{
  "settings": {
    "number_of_shards": 2,
    "number_of_replicas": 0,
    "analysis": {
      "analyzer": {
        "vietnamese_analyzer": {
          "type": "custom",
          "tokenizer": "icu_tokenizer",
          "filter": ["icu_folding", "lowercase"]
        }
      }
    }
  },
  "mappings": {
    "properties": {
      "videoId":      { "type": "keyword" },
      "title":        { "type": "text", "analyzer": "vietnamese_analyzer", "fields": { "keyword": { "type": "keyword" }}},
      "description":  { "type": "text", "analyzer": "vietnamese_analyzer" },
      "tags":         { "type": "keyword" },
      "category":     { "type": "keyword" },
      "channelId":    { "type": "keyword" },
      "channelName":  { "type": "text", "fields": { "keyword": { "type": "keyword" }}},
      "userId":       { "type": "keyword" },
      "viewCount":    { "type": "long" },
      "likeCount":    { "type": "integer" },
      "duration":     { "type": "integer" },
      "publishedAt":  { "type": "date" }
    }
  }
}'
echo ""

# Channels index
curl -X PUT "$ES_HOST/channels" -H 'Content-Type: application/json' -d '{
  "settings": {
    "number_of_shards": 1,
    "number_of_replicas": 0
  },
  "mappings": {
    "properties": {
      "channelId":       { "type": "keyword" },
      "channelName":     { "type": "text", "fields": { "keyword": { "type": "keyword" }}},
      "handle":          { "type": "keyword" },
      "description":     { "type": "text" },
      "subscriberCount": { "type": "long" },
      "isVerified":      { "type": "boolean" }
    }
  }
}'
echo ""

echo "Elasticsearch indexes created!"