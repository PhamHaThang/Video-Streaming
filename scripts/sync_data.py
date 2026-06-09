#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
sync_data.py
============
Đồng bộ dữ liệu từ PostgreSQL → Elasticsearch và ClickHouse.

1. ES: Cập nhật viewCount, likeCount cho index 'videos'
2. ES: Cập nhật subscriberCount, videoCount, totalViews cho index 'channels'
3. ClickHouse: Seed video_events từ watch_history + video_reactions + subscriptions

Chạy: python scripts/sync_data.py
"""

import uuid, random, requests
import psycopg2
from datetime import datetime, timedelta

# ─── Config ───────────────────────────────────────────────────────────────────
PG_HOST, PG_PORT, PG_USER, PG_PASS = "localhost", 5432, "postgres", "postgres"
ES_URL = "http://localhost:9200"
CH_URL = "http://localhost:8123"  # ClickHouse HTTP interface
CH_USER = "default"
CH_PASS = "clickhouse_pass"

def pg(db): return psycopg2.connect(host=PG_HOST,port=PG_PORT,user=PG_USER,password=PG_PASS,dbname=db)
def uid(): return str(uuid.uuid4())
def rdt(d=30,e=0):
    return datetime.utcnow() - timedelta(
        days=random.randint(e,d), hours=random.randint(0,23), minutes=random.randint(0,59)
    )

# ─── 1. Sync videos: viewCount + likeCount → ES ───────────────────────────────
def sync_videos_to_es():
    print("\n🔄 [ES] Syncing video viewCount & likeCount...")
    conn = pg("video_db")
    cur = conn.cursor()
    cur.execute("""
        SELECT id, view_count, like_count, dislike_count
        FROM videos WHERE status='READY'
    """)
    rows = cur.fetchall()
    cur.close(); conn.close()

    ok = 0; fail = 0
    for vid_id, vc, lc, dc in rows:
        body = {"doc": {"viewCount": vc or 0, "likeCount": lc or 0}}
        r = requests.post(f"{ES_URL}/videos/_update/{vid_id}", json=body, timeout=5)
        if r.status_code in (200, 201): ok += 1
        else: fail += 1; print(f"   ⚠ {vid_id}: {r.status_code} {r.text[:80]}")

    print(f"   ✅ {ok} videos updated in ES, {fail} failed")

# ─── 2. Sync channels: subscriberCount + videoCount + totalViews → ES ─────────
def sync_channels_to_es():
    print("\n🔄 [ES] Syncing channel stats...")
    conn_c = pg("channel_db")
    conn_v = pg("video_db")
    cur_c = conn_c.cursor()
    cur_v = conn_v.cursor()

    cur_c.execute("SELECT id, subscriber_count FROM channels")
    channels = {str(r[0]): r[1] for r in cur_c.fetchall()}

    cur_v.execute("""
        SELECT channel_id, COUNT(*) as vc, COALESCE(SUM(view_count),0) as tv
        FROM videos WHERE status='READY' GROUP BY channel_id
    """)
    video_stats = {str(r[0]): (r[1], r[2]) for r in cur_v.fetchall()}

    cur_c.close(); conn_c.close(); cur_v.close(); conn_v.close()

    ok = 0; fail = 0
    for ch_id, sub_count in channels.items():
        vc, tv = video_stats.get(ch_id, (0, 0))
        body = {"doc": {
            "subscriberCount": int(sub_count or 0),
            "videoCount": int(vc or 0),
            "totalViews": int(tv or 0)
        }}
        r = requests.post(f"{ES_URL}/channels/_update/{ch_id}", json=body, timeout=5)
        if r.status_code in (200, 201): ok += 1
        elif r.status_code == 404: pass  # channel không có trong ES (viewers mới)
        else: fail += 1; print(f"   ⚠ {ch_id}: {r.status_code}")

    print(f"   ✅ {ok} channels updated in ES")

# ─── 3. Seed ClickHouse video_events ──────────────────────────────────────────
def seed_clickhouse_events():
    print("\n🔄 [ClickHouse] Seeding video_events...")

    # Lấy dữ liệu từ Postgres
    conn_r = pg("reaction_db")
    conn_v = pg("video_db")
    conn_c = pg("channel_db")
    cur_r = conn_r.cursor()
    cur_v = conn_v.cursor()
    cur_c = conn_c.cursor()

    # Videos info (id, channel_id, category)
    cur_v.execute("""
        SELECT v.id, v.channel_id, c.slug as category
        FROM videos v JOIN categories c ON v.category_id = c.id
        WHERE v.status = 'READY'
    """)
    videos = {str(r[0]): {"channel_id": str(r[1]), "category": r[2]} for r in cur_v.fetchall()}

    # Watch history → VIEW events
    cur_r.execute("""
        SELECT user_id, video_id, watch_percent, watch_duration, total_duration, watched_at
        FROM watch_history
    """)
    watch_rows = cur_r.fetchall()

    # Video reactions → LIKE/DISLIKE events
    cur_r.execute("SELECT user_id, video_id, reaction, created_at FROM video_reactions")
    reaction_rows = cur_r.fetchall()

    # Subscriptions → SUBSCRIBE events
    cur_c.execute("SELECT user_id, channel_id, created_at FROM subscriptions")
    sub_rows = cur_c.fetchall()

    cur_r.close(); cur_v.close(); cur_c.close()
    conn_r.close(); conn_v.close(); conn_c.close()

    # Build events batch
    events = []

    # VIEW events từ watch_history
    for user_id, video_id, watch_pct, watch_dur, total_dur, watched_at in watch_rows:
        vid_id_str = str(video_id)
        info = videos.get(vid_id_str, {})
        if not info: continue
        dt = watched_at if watched_at else rdt(28,0)
        events.append({
            "event_id": uid(),
            "event_type": "VIEW",
            "video_id": vid_id_str,
            "channel_id": info["channel_id"],
            "user_id": str(user_id),
            "category": info.get("category",""),
            "watch_duration": int(watch_dur or 0),
            "total_duration": int(total_dur or 0),
            "watch_percent": float(watch_pct or 0),
            "device_type": random.choice(["desktop","mobile","tablet","desktop","desktop"]),
            "country": random.choice(["VN","VN","VN","VN","US","JP","KR"]),
            "event_date": dt.strftime("%Y-%m-%d"),
            "event_time": dt.strftime("%Y-%m-%d %H:%M:%S"),
        })

    # PROGRESS events (mô phỏng real-time progress)
    for user_id, video_id, watch_pct, watch_dur, total_dur, watched_at in watch_rows:
        vid_id_str = str(video_id)
        info = videos.get(vid_id_str, {})
        if not info: continue
        dt = (watched_at if watched_at else rdt(28,0)) + timedelta(seconds=30)
        events.append({
            "event_id": uid(),
            "event_type": "PROGRESS",
            "video_id": vid_id_str,
            "channel_id": info["channel_id"],
            "user_id": str(user_id),
            "category": info.get("category",""),
            "watch_duration": int(watch_dur or 0),
            "total_duration": int(total_dur or 0),
            "watch_percent": float(watch_pct or 0),
            "device_type": random.choice(["desktop","mobile","tablet"]),
            "country": random.choice(["VN","VN","VN","US","JP"]),
            "event_date": dt.strftime("%Y-%m-%d"),
            "event_time": dt.strftime("%Y-%m-%d %H:%M:%S"),
        })

    # LIKE/DISLIKE events
    for user_id, video_id, reaction, created_at in reaction_rows:
        vid_id_str = str(video_id)
        info = videos.get(vid_id_str, {})
        if not info: continue
        if reaction not in ("LIKE", "DISLIKE"): continue
        dt = created_at if created_at else rdt(25,0)
        events.append({
            "event_id": uid(),
            "event_type": reaction,
            "video_id": vid_id_str,
            "channel_id": info["channel_id"],
            "user_id": str(user_id),
            "category": info.get("category",""),
            "watch_duration": 0,
            "total_duration": 0,
            "watch_percent": 0.0,
            "device_type": random.choice(["desktop","mobile"]),
            "country": random.choice(["VN","VN","VN","US"]),
            "event_date": dt.strftime("%Y-%m-%d"),
            "event_time": dt.strftime("%Y-%m-%d %H:%M:%S"),
        })

    # SUBSCRIBE events
    for user_id, channel_id, created_at in sub_rows:
        dt = created_at if created_at else rdt(20,0)
        # Cần video_id — dùng video đầu tiên của channel
        ch_id_str = str(channel_id)
        # Tìm một video của channel này
        sample_vid = next(
            (vid_id for vid_id, info in videos.items() if info["channel_id"] == ch_id_str), None
        )
        if not sample_vid: continue
        info = videos[sample_vid]
        events.append({
            "event_id": uid(),
            "event_type": "SUBSCRIBE",
            "video_id": sample_vid,
            "channel_id": ch_id_str,
            "user_id": str(user_id),
            "category": info.get("category",""),
            "watch_duration": 0,
            "total_duration": 0,
            "watch_percent": 0.0,
            "device_type": random.choice(["desktop","mobile"]),
            "country": random.choice(["VN","VN","VN","US"]),
            "event_date": dt.strftime("%Y-%m-%d"),
            "event_time": dt.strftime("%Y-%m-%d %H:%M:%S"),
        })

    # Thêm anonymous VIEW events giả lập (từ video_views)
    conn_rv = pg("reaction_db")
    cur_rv = conn_rv.cursor()
    cur_rv.execute("SELECT video_id, watched_at FROM video_views LIMIT 3000")
    anon_views = cur_rv.fetchall()
    cur_rv.close(); conn_rv.close()

    for video_id, watched_at in anon_views:
        vid_id_str = str(video_id)
        info = videos.get(vid_id_str, {})
        if not info: continue
        dt = watched_at if watched_at else rdt(30,0)
        events.append({
            "event_id": uid(),
            "event_type": "VIEW",
            "video_id": vid_id_str,
            "channel_id": info["channel_id"],
            "user_id": "",  # anonymous
            "category": info.get("category",""),
            "watch_duration": random.randint(30,300),
            "total_duration": random.randint(120,600),
            "watch_percent": random.uniform(20,100),
            "device_type": random.choice(["desktop","mobile","desktop","tablet"]),
            "country": random.choice(["VN","VN","VN","VN","US","JP","SG","KR"]),
            "event_date": dt.strftime("%Y-%m-%d"),
            "event_time": dt.strftime("%Y-%m-%d %H:%M:%S"),
        })

    print(f"   📦 Prepared {len(events)} events for ClickHouse")

    # Insert vào ClickHouse theo batch
    batch_size = 500
    inserted = 0
    for i in range(0, len(events), batch_size):
        batch = events[i:i+batch_size]
        # Tạo VALUES rows theo ClickHouse format
        rows = []
        for e in batch:
            user_id_val = f"'{e['user_id']}'" if e['user_id'] else "NULL"
            rows.append(
                f"(generateUUIDv4(), '{e['event_type']}', "
                f"toUUID('{e['video_id']}'), toUUID('{e['channel_id']}'), "
                f"{user_id_val}, "
                f"'{e['category']}', {e['watch_duration']}, {e['total_duration']}, "
                f"{e['watch_percent']:.2f}, '{e['device_type']}', '{e['country']}', "
                f"'{e['event_date']}', '{e['event_time']}')"
            )
        sql = (
            "INSERT INTO analytics_db.video_events "
            "(event_id, event_type, video_id, channel_id, user_id, category, "
            "watch_duration, total_duration, watch_percent, device_type, country, "
            "event_date, event_time) VALUES " + ",".join(rows)
        )
        r = requests.post(CH_URL, data=sql.encode("utf-8"), timeout=30,
                          auth=(CH_USER, CH_PASS))
        if r.status_code == 200:
            inserted += len(batch)
        else:
            print(f"   ⚠ Batch error: {r.status_code} {r.text[:200]}")

    print(f"   ✅ {inserted} events inserted into ClickHouse")

# ─── 4. Verify sync ───────────────────────────────────────────────────────────
def verify_sync():
    print("\n📊 Verification:")

    # ES videos
    r = requests.get(f"{ES_URL}/videos/_search?size=5&sort=viewCount:desc&_source=title,viewCount,likeCount", timeout=5)
    d = r.json()
    print("\n  [Elasticsearch] Top 5 videos by viewCount:")
    for h in d["hits"]["hits"]:
        src = h["_source"]
        print(f"    {src.get('title','?')[:45]:47s} views={src.get('viewCount',0):>5} likes={src.get('likeCount',0):>4}")

    # ES channels
    r2 = requests.get(f"{ES_URL}/channels/_search?size=9&sort=subscriberCount:desc&_source=channelName,subscriberCount,videoCount,totalViews", timeout=5)
    d2 = r2.json()
    print("\n  [Elasticsearch] Channels by subscriberCount:")
    for h in d2["hits"]["hits"]:
        src = h["_source"]
        if src.get("subscriberCount", 0) > 0:
            print(f"    {src.get('channelName','?'):20s} subs={src.get('subscriberCount',0):>3} videos={src.get('videoCount',0):>2} totalViews={src.get('totalViews',0):>6}")

    # ClickHouse
    r3 = requests.post(CH_URL, auth=(CH_USER, CH_PASS), timeout=10,
                       data=b"SELECT event_type, count() as cnt FROM analytics_db.video_events GROUP BY event_type ORDER BY cnt DESC FORMAT TSV")
    print("\n  [ClickHouse] video_events by type:")
    if r3.status_code == 200:
        for line in r3.text.strip().split("\n"):
            if line: print(f"    {line}")

    # ClickHouse trending
    r4 = requests.post(CH_URL, auth=(CH_USER, CH_PASS), timeout=10,
                       data=b"SELECT count() FROM analytics_db.mv_hourly_trending FORMAT TSV")
    print(f"\n  [ClickHouse] mv_hourly_trending rows: {r4.text.strip()}")

    r5 = requests.post(CH_URL, auth=(CH_USER, CH_PASS), timeout=10,
                       data=b"SELECT count() FROM analytics_db.mv_daily_video_stats FORMAT TSV")
    print(f"  [ClickHouse] mv_daily_video_stats rows: {r5.text.strip()}")

# ─── 5. Check Redis cache ─────────────────────────────────────────────────────
def check_redis():
    print("\n🔍 [Redis] Checking cache...")
    import subprocess
    result = subprocess.run(
        ["docker", "exec", "streaming-redis", "redis-cli", "-a", "redis_password",
         "--no-auth-warning", "INFO", "keyspace"],
        capture_output=True, text=True, timeout=5
    )
    output = result.stdout.strip()
    print(f"   {output if output else '(no keyspace info — cache is cold)'}")

    # Count keys
    result2 = subprocess.run(
        ["docker", "exec", "streaming-redis", "redis-cli", "-a", "redis_password",
         "--no-auth-warning", "DBSIZE"],
        capture_output=True, text=True, timeout=5
    )
    print(f"   Total keys: {result2.stdout.strip()}")

# ─── Main ─────────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    print("="*60)
    print("🔄 Xemi Data Sync Tool")
    print("="*60)

    try:
        sync_videos_to_es()
    except Exception as e:
        print(f"   ❌ ES videos sync error: {e}")

    try:
        sync_channels_to_es()
    except Exception as e:
        print(f"   ❌ ES channels sync error: {e}")

    try:
        seed_clickhouse_events()
    except Exception as e:
        print(f"   ❌ ClickHouse error: {e}")

    try:
        check_redis()
    except Exception as e:
        print(f"   ❌ Redis error: {e}")

    try:
        verify_sync()
    except Exception as e:
        print(f"   ❌ Verify error: {e}")

    print("\n" + "="*60)
    print("✅ Sync hoàn tất!")
    print("="*60)
