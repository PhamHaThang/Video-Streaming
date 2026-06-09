#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
sync_comment_counts.py
======================
Đồng bộ comment count từ MongoDB → Redis + Postgres (video_db.videos.comment_count)

Redis key: video:comment_count:{videoId}
Postgres:  video_db.videos.comment_count
"""

import subprocess, psycopg2
from pymongo import MongoClient

PG_HOST, PG_PORT, PG_USER, PG_PASS = "localhost", 5432, "postgres", "postgres"
MONGO_URI = "mongodb://mongo_user:mongo_password@localhost:27017/?authSource=admin"
REDIS_KEY_PREFIX = "video:comment_count:"
REDIS_PASSWORD = "redis_password"

def redis_set(key, value):
    result = subprocess.run(
        ["docker", "exec", "streaming-redis", "redis-cli",
         "-a", REDIS_PASSWORD, "--no-auth-warning",
         "SET", key, str(value)],
        capture_output=True, text=True, timeout=5
    )
    return result.stdout.strip()

# ─── 1. Đếm comments theo videoId từ MongoDB ──────────────────────────────────
print("📊 Counting comments from MongoDB per video...")
client = MongoClient(MONGO_URI)
col = client["comment_db"]["comments"]

# Aggregate: count non-deleted comments per video
pipeline = [
    {"$match": {"isDeleted": False, "parentId": None}},  # chỉ top-level
    {"$group": {"_id": "$videoId", "count": {"$sum": 1}}}
]
video_comment_counts = {row["_id"]: row["count"] for row in col.aggregate(pipeline)}

# Cũng count replies
reply_pipeline = [
    {"$match": {"isDeleted": False, "parentId": {"$ne": None}}},
    {"$group": {"_id": "$videoId", "count": {"$sum": 1}}}
]
reply_counts = {row["_id"]: row["count"] for row in col.aggregate(reply_pipeline)}

# Tổng = top-level + replies
all_video_ids = set(video_comment_counts.keys()) | set(reply_counts.keys())
total_counts = {}
for vid in all_video_ids:
    total_counts[vid] = video_comment_counts.get(vid, 0) + reply_counts.get(vid, 0)

client.close()

print(f"   Found comment counts for {len(total_counts)} videos")
for vid, cnt in sorted(total_counts.items(), key=lambda x: -x[1])[:10]:
    print(f"   {vid[:8]}...: {cnt} comments")

# ─── 2. Set vào Redis ──────────────────────────────────────────────────────────
print(f"\n🔴 Setting comment counts into Redis...")
redis_ok = 0
for vid_id, count in total_counts.items():
    key = REDIS_KEY_PREFIX + vid_id
    res = redis_set(key, count)
    if res == "OK":
        redis_ok += 1
print(f"   ✅ {redis_ok} Redis keys set")

# ─── 3. Update Postgres video_db.videos.comment_count ─────────────────────────
print(f"\n🐘 Updating Postgres video comment_count...")
conn = psycopg2.connect(host=PG_HOST, port=PG_PORT, user=PG_USER, password=PG_PASS, dbname="video_db")
cur = conn.cursor()
pg_updated = 0
for vid_id, count in total_counts.items():
    cur.execute("UPDATE videos SET comment_count=%s WHERE id=%s::uuid", (count, vid_id))
    if cur.rowcount > 0:
        pg_updated += 1
conn.commit()
cur.close(); conn.close()
print(f"   ✅ {pg_updated} videos updated in Postgres")

# ─── 4. Verify ────────────────────────────────────────────────────────────────
print(f"\n✅ Verification:")
print(f"\n  [Postgres] Top videos by comment_count:")
conn2 = psycopg2.connect(host=PG_HOST, port=PG_PORT, user=PG_USER, password=PG_PASS, dbname="video_db")
cur2 = conn2.cursor()
cur2.execute("""
    SELECT title, comment_count, view_count, like_count
    FROM videos WHERE status='READY' AND comment_count > 0
    ORDER BY comment_count DESC LIMIT 10
""")
for title, cc, vc, lc in cur2.fetchall():
    print(f"    {title[:45]:47s} comments={cc:3d} views={vc:5d}")
cur2.close(); conn2.close()

print(f"\n  [Redis] Sample comment count keys:")
result = subprocess.run(
    ["docker", "exec", "streaming-redis", "redis-cli",
     "-a", REDIS_PASSWORD, "--no-auth-warning",
     "KEYS", REDIS_KEY_PREFIX + "*"],
    capture_output=True, text=True, timeout=5
)
keys = [k.strip() for k in result.stdout.strip().split("\n") if k.strip()]
print(f"    Total keys: {len(keys)}")
for key in keys[:5]:
    val = subprocess.run(
        ["docker", "exec", "streaming-redis", "redis-cli",
         "-a", REDIS_PASSWORD, "--no-auth-warning", "GET", key],
        capture_output=True, text=True, timeout=3
    ).stdout.strip()
    vid_short = key.replace(REDIS_KEY_PREFIX, "")[:8]
    print(f"    {vid_short}...: {val}")

print("\n✅ Comment count sync hoàn tất!")
