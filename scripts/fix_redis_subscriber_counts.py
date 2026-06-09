#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
fix_redis_subscriber_counts.py
==============================
Set subscriber counts vào Redis (source of truth cho channel-service).
Sau đó sync lại vào Postgres và ES.
"""

import subprocess, requests
import psycopg2

PG_HOST, PG_PORT, PG_USER, PG_PASS = "localhost", 5432, "postgres", "postgres"
ES_URL = "http://localhost:9200"
REDIS_KEY_PREFIX = "channel:subscriber_count:"
REDIS_PASSWORD = "redis_password"

def pg(db): return psycopg2.connect(host=PG_HOST,port=PG_PORT,user=PG_USER,password=PG_PASS,dbname=db)

def redis_set(key, value):
    result = subprocess.run(
        ["docker", "exec", "streaming-redis", "redis-cli",
         "-a", REDIS_PASSWORD, "--no-auth-warning",
         "SET", key, str(value)],
        capture_output=True, text=True, timeout=5
    )
    return result.stdout.strip()

def redis_get(key):
    result = subprocess.run(
        ["docker", "exec", "streaming-redis", "redis-cli",
         "-a", REDIS_PASSWORD, "--no-auth-warning",
         "GET", key],
        capture_output=True, text=True, timeout=5
    )
    return result.stdout.strip()

def redis_keys(pattern):
    result = subprocess.run(
        ["docker", "exec", "streaming-redis", "redis-cli",
         "-a", REDIS_PASSWORD, "--no-auth-warning",
         "KEYS", pattern],
        capture_output=True, text=True, timeout=5
    )
    return [k.strip() for k in result.stdout.strip().split("\n") if k.strip()]

# ─── 1. Lấy subscription counts từ Postgres ────────────────────────────────────
print("\n📊 Getting subscription counts from Postgres...")
conn = pg("channel_db")
cur = conn.cursor()
cur.execute("""
    SELECT ch.id, ch.channel_name, COUNT(s.id) as sub_count
    FROM channels ch
    LEFT JOIN subscriptions s ON s.channel_id = ch.id
    GROUP BY ch.id, ch.channel_name
    ORDER BY sub_count DESC
""")
channel_subs = cur.fetchall()
cur.close(); conn.close()

print(f"{'Channel':20s} {'DB Count':>8} {'Redis Key'}")
print("-"*60)

# ─── 2. Set vào Redis ──────────────────────────────────────────────────────────
print("\n🔴 Setting subscriber counts into Redis...")
for ch_id, ch_name, count in channel_subs:
    key = REDIS_KEY_PREFIX + str(ch_id)
    result = redis_set(key, count)
    current = redis_get(key)
    if count > 0:
        print(f"  {ch_name:20s} → Redis[{current:>3}] ({result})")

# ─── 3. Cập nhật lại Postgres subscriber_count ────────────────────────────────
print("\n🐘 Updating Postgres subscriber_count from Redis...")
conn2 = pg("channel_db")
cur2 = conn2.cursor()
for ch_id, ch_name, count in channel_subs:
    cur2.execute(
        "UPDATE channels SET subscriber_count=%s WHERE id=%s",
        (count, ch_id)
    )
conn2.commit()
cur2.close(); conn2.close()
print("   ✅ Postgres subscriber_count updated")

# ─── 4. Cập nhật ES: subscriberCount ──────────────────────────────────────────
print("\n🔍 Updating Elasticsearch subscriberCount...")
ok = 0
for ch_id, ch_name, count in channel_subs:
    body = {"doc": {"subscriberCount": count}}
    r = requests.post(f"{ES_URL}/channels/_update/{ch_id}", json=body, timeout=5)
    if r.status_code in (200, 201):
        ok += 1
    elif r.status_code != 404:
        print(f"   ⚠ {ch_name}: {r.status_code}")

# Refresh index
requests.post(f"{ES_URL}/channels/_refresh", timeout=5)
print(f"   ✅ {ok} channels updated in Elasticsearch")

# ─── 5. Cập nhật ES: video stats ──────────────────────────────────────────────
print("\n🎬 Updating Elasticsearch video view/like counts...")
conn3 = pg("video_db")
cur3 = conn3.cursor()
cur3.execute("SELECT id, view_count, like_count, dislike_count FROM videos WHERE status='READY'")
videos = cur3.fetchall()
cur3.close(); conn3.close()

ok_v = 0
for vid_id, vc, lc, dc in videos:
    body = {"doc": {"viewCount": int(vc or 0), "likeCount": int(lc or 0)}}
    r = requests.post(f"{ES_URL}/videos/_update/{vid_id}", json=body, timeout=5)
    if r.status_code in (200, 201): ok_v += 1

requests.post(f"{ES_URL}/videos/_refresh", timeout=5)
print(f"   ✅ {ok_v} videos updated in Elasticsearch")

# ─── 6. Verify ────────────────────────────────────────────────────────────────
print("\n✅ Final verification:")
print("\n  [Redis] Subscriber counts:")
keys = redis_keys(REDIS_KEY_PREFIX + "*")
for key in sorted(keys):
    val = redis_get(key)
    if int(val or 0) > 0:
        ch_id = key.replace(REDIS_KEY_PREFIX, "")
        name = next((n for i,n,c in channel_subs if str(i)==ch_id), ch_id[:8])
        bar = "█" * int(val or 0)
        print(f"    {name:20s}: {val:3s} {bar}")

print("\n  [Elasticsearch] Top channels by subscriberCount:")
r = requests.get(f"{ES_URL}/channels/_search?size=10&sort=subscriberCount:desc&_source=channelName,subscriberCount,videoCount,totalViews", timeout=5)
d = r.json()
for h in d["hits"]["hits"]:
    s = h["_source"]
    if s.get("subscriberCount", 0) > 0:
        print(f"    {s.get('channelName','?'):20s} subs={s.get('subscriberCount',0):3d} videos={s.get('videoCount',0):2d} views={s.get('totalViews',0):6d}")

print("\n  [Elasticsearch] Top videos by viewCount:")
r2 = requests.get(f"{ES_URL}/videos/_search?size=5&sort=viewCount:desc&_source=title,viewCount,likeCount", timeout=5)
d2 = r2.json()
for h in d2["hits"]["hits"]:
    s = h["_source"]
    title = s.get("title", "?")[:45]
    print(f"    {title:47s} views={s.get('viewCount',0):5d} likes={s.get('likeCount',0):5d}")

print("\n  [Postgres] channel subscriber_count:")
conn4 = pg("channel_db")
cur4 = conn4.cursor()
cur4.execute("SELECT channel_name, subscriber_count FROM channels WHERE subscriber_count > 0 ORDER BY subscriber_count DESC")
for name, cnt in cur4.fetchall():
    bar = "█" * cnt
    print(f"    {name:20s}: {cnt:3d} {bar}")
cur4.close(); conn4.close()

print("\n" + "="*50)
print("✅ Tất cả đã đồng bộ!")
