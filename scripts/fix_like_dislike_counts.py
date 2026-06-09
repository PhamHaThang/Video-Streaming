#!/usr/bin/env python3
"""
fix_like_dislike_counts.py
==========================
Sync lại like_count và dislike_count trong video_db.videos
từ reaction_db.video_reactions (source of truth).

Đồng thời cập nhật Redis keys:
  video:like_count:{videoId}
  video:dislike_count:{videoId}
"""
import psycopg2, subprocess

PG_HOST, PG_PORT, PG_USER, PG_PASS = "localhost", 5432, "postgres", "postgres"
REDIS_PASS = "redis_password"

def redis_set(key, value):
    r = subprocess.run(
        ["docker", "exec", "streaming-redis", "redis-cli",
         "-a", REDIS_PASS, "--no-auth-warning", "SET", key, str(value)],
        capture_output=True, text=True, timeout=5
    )
    return r.stdout.strip()

# ── 1. Tính like/dislike từ reaction_db ───────────────────────────────────────
print("📊 Counting likes/dislikes from reaction_db...")
conn_r = psycopg2.connect(host=PG_HOST, port=PG_PORT, user=PG_USER, password=PG_PASS, dbname="reaction_db")
cur_r = conn_r.cursor()
cur_r.execute("""
    SELECT video_id,
           COUNT(*) FILTER (WHERE reaction = 'LIKE')    AS likes,
           COUNT(*) FILTER (WHERE reaction = 'DISLIKE') AS dislikes
    FROM video_reactions
    GROUP BY video_id
""")
counts = {str(row[0]): (row[1], row[2]) for row in cur_r.fetchall()}
cur_r.close(); conn_r.close()

print(f"   Found reaction data for {len(counts)} videos")

# ── 2. Lấy tất cả video IDs từ video_db ──────────────────────────────────────
conn_v = psycopg2.connect(host=PG_HOST, port=PG_PORT, user=PG_USER, password=PG_PASS, dbname="video_db")
cur_v = conn_v.cursor()
cur_v.execute("SELECT id FROM videos WHERE status='READY'")
all_video_ids = [str(row[0]) for row in cur_v.fetchall()]
print(f"   Total READY videos: {len(all_video_ids)}")

# ── 3. Update video_db + Redis ────────────────────────────────────────────────
print("\n🔄 Syncing like_count and dislike_count...")
updated = 0
for vid_id in all_video_ids:
    likes, dislikes = counts.get(vid_id, (0, 0))
    cur_v.execute(
        "UPDATE videos SET like_count=%s, dislike_count=%s WHERE id=%s::uuid",
        (likes, dislikes, vid_id)
    )
    # Redis
    redis_set(f"video:like_count:{vid_id}", likes)
    redis_set(f"video:dislike_count:{vid_id}", dislikes)
    updated += 1

conn_v.commit()
cur_v.close(); conn_v.close()
print(f"   ✅ {updated} videos updated in Postgres + Redis")

# ── 4. Verification ───────────────────────────────────────────────────────────
print("\n✅ Top 10 videos by like_count after fix:")
conn_v2 = psycopg2.connect(host=PG_HOST, port=PG_PORT, user=PG_USER, password=PG_PASS, dbname="video_db")
cur_v2 = conn_v2.cursor()
cur_v2.execute("""
    SELECT title, view_count, like_count, dislike_count, comment_count
    FROM videos WHERE status='READY'
    ORDER BY like_count DESC LIMIT 10
""")
print(f"  {'Title':50s} views  likes  dislikes  comments")
print(f"  {'-'*50} -----  -----  --------  --------")
for title, vc, lc, dc, cc in cur_v2.fetchall():
    print(f"  {title[:50]:50s} {vc:5d}  {lc:5d}  {dc:8d}  {cc:8d}")

# Tổng
cur_v2.execute("SELECT SUM(like_count), SUM(dislike_count) FROM videos WHERE status='READY'")
total_l, total_d = cur_v2.fetchone()
print(f"\n  Tổng: likes={total_l}, dislikes={total_d} (thực tế từ 24 users)")
cur_v2.close(); conn_v2.close()

# Kiểm tra tỉ lệ hợp lý
conn_r2 = psycopg2.connect(host=PG_HOST, port=PG_PORT, user=PG_USER, password=PG_PASS, dbname="reaction_db")
cur_r2 = conn_r2.cursor()
cur_r2.execute("SELECT COUNT(*) FROM video_reactions WHERE reaction='LIKE'")
actual_likes = cur_r2.fetchone()[0]
cur_r2.close(); conn_r2.close()

print(f"\n  [reaction_db] Actual LIKE records: {actual_likes}")
print(f"  [video_db]    Total like_count:     {total_l}")
if total_l == actual_likes:
    print("  ✅ Hai nguồn khớp nhau hoàn toàn!")
else:
    print(f"  ⚠️  Lệch: {total_l - actual_likes} (có thể do seed data hoặc deleted reactions)")

print("\n✅ Sync hoàn tất!")
