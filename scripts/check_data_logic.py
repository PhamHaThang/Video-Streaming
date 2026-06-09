#!/usr/bin/env python3
"""Full data logic check and fix: channel total_views + comment counts verification"""
import psycopg2, subprocess

PG = dict(host="localhost", port=5432, user="postgres", password="postgres")
REDIS_PASS = "redis_password"

def redis_get(key):
    r = subprocess.run(
        ["docker", "exec", "streaming-redis", "redis-cli",
         "-a", REDIS_PASS, "--no-auth-warning", "GET", key],
        capture_output=True, text=True, timeout=5)
    v = r.stdout.strip()
    return None if v in ("", "(nil)") else v

# ── 1. Fix channel total_views ─────────────────────────────────────────────
print("=" * 55)
print("1. CHANNEL total_views")
print("=" * 55)

conn_v = psycopg2.connect(**PG, dbname="video_db")
cur_v = conn_v.cursor()
cur_v.execute("SELECT channel_id, SUM(view_count) FROM videos WHERE status='READY' GROUP BY channel_id")
channel_views = {str(r[0]): int(r[1]) for r in cur_v.fetchall()}
cur_v.close(); conn_v.close()

conn_c = psycopg2.connect(**PG, dbname="channel_db")
cur_c = conn_c.cursor()
for cid, views in channel_views.items():
    cur_c.execute("UPDATE channels SET total_views=%s WHERE id=%s::uuid", (views, cid))
conn_c.commit()

cur_c.execute("""
    SELECT channel_name, total_views, subscriber_count, video_count
    FROM channels ORDER BY total_views DESC LIMIT 10
""")
print(f"  {'Channel':22s} {'Views':>7} {'Subs':>6} {'Videos':>7}")
print("  " + "-" * 45)
for row in cur_c.fetchall():
    flag = "✅" if row[1] and row[1] > 0 else "⚠️ "
    print(f"  {flag} {row[0]:20s} {row[1] or 0:>7} {row[2]:>6} {row[3]:>7}")
cur_c.close(); conn_c.close()

# ── 2. Comment count: Postgres vs MongoDB ──────────────────────────────────
print("\n" + "=" * 55)
print("2. COMMENT_COUNT consistency (Postgres)")
print("=" * 55)

conn_v2 = psycopg2.connect(**PG, dbname="video_db")
cur_v2 = conn_v2.cursor()
cur_v2.execute("""
    SELECT id, title, comment_count FROM videos
    WHERE status = 'READY' ORDER BY comment_count DESC LIMIT 10
""")
rows = cur_v2.fetchall()
print(f"  {'Title':45s} {'pg_comments':>12}")
print("  " + "-" * 60)
for vid_id, title, cc in rows:
    print(f"  {title[:45]:45s} {cc:>12}")
cur_v2.close(); conn_v2.close()

# ── 3. Like count: Postgres vs Redis ──────────────────────────────────────
print("\n" + "=" * 55)
print("3. LIKE_COUNT: Postgres vs Redis")
print("=" * 55)

conn_r = psycopg2.connect(**PG, dbname="reaction_db")
cur_r = conn_r.cursor()
cur_r.execute("""
    SELECT video_id,
           COUNT(*) FILTER (WHERE reaction='LIKE') as likes,
           COUNT(*) FILTER (WHERE reaction='DISLIKE') as dislikes
    FROM video_reactions GROUP BY video_id
""")
reaction_map = {str(r[0]): (r[1], r[2]) for r in cur_r.fetchall()}
cur_r.close(); conn_r.close()

conn_v3 = psycopg2.connect(**PG, dbname="video_db")
cur_v3 = conn_v3.cursor()
cur_v3.execute("SELECT id, like_count, dislike_count FROM videos WHERE status='READY'")
mismatches = 0
for vid_id, pg_likes, pg_dislikes in cur_v3.fetchall():
    actual_likes, actual_dislikes = reaction_map.get(str(vid_id), (0, 0))
    redis_likes = redis_get(f"video:like_count:{vid_id}")
    redis_dislikes = redis_get(f"video:dislike_count:{vid_id}")
    ok_pg = (pg_likes == actual_likes and pg_dislikes == actual_dislikes)
    ok_redis = (redis_likes == str(actual_likes) and redis_dislikes == str(actual_dislikes))
    if not (ok_pg and ok_redis):
        mismatches += 1
        print(f"  ⚠️  {vid_id}: pg_like={pg_likes} actual={actual_likes} redis={redis_likes}")
cur_v3.close(); conn_v3.close()
print(f"  Like/dislike mismatches: {mismatches} {'✅' if mismatches==0 else '⚠️ '}")

# ── 4. View count consistency ──────────────────────────────────────────────
print("\n" + "=" * 55)
print("4. VIEW_COUNT: Postgres vs video_views records")
print("=" * 55)

conn_r2 = psycopg2.connect(**PG, dbname="reaction_db")
cur_r2 = conn_r2.cursor()
cur_r2.execute("SELECT video_id, COUNT(*) FROM video_views GROUP BY video_id")
view_map = {str(r[0]): r[1] for r in cur_r2.fetchall()}
cur_r2.close(); conn_r2.close()

conn_v4 = psycopg2.connect(**PG, dbname="video_db")
cur_v4 = conn_v4.cursor()
cur_v4.execute("SELECT id, view_count FROM videos WHERE status='READY'")
view_mismatches = 0
for vid_id, pg_views in cur_v4.fetchall():
    actual = view_map.get(str(vid_id), 0)
    if pg_views != actual:
        view_mismatches += 1
        print(f"  ⚠️  {vid_id}: pg={pg_views} actual={actual}")
cur_v4.close(); conn_v4.close()
print(f"  View count mismatches: {view_mismatches} {'✅' if view_mismatches==0 else '⚠️ '}")

# ── 5. Subscriber count consistency ───────────────────────────────────────
print("\n" + "=" * 55)
print("5. SUBSCRIBER_COUNT: Postgres vs subscriptions table")
print("=" * 55)

conn_c2 = psycopg2.connect(**PG, dbname="channel_db")
cur_c2 = conn_c2.cursor()
cur_c2.execute("SELECT channel_id, COUNT(*) FROM subscriptions GROUP BY channel_id")
sub_map = {str(r[0]): r[1] for r in cur_c2.fetchall()}
cur_c2.execute("SELECT id, subscriber_count FROM channels")
sub_mismatches = 0
for cid, pg_subs in cur_c2.fetchall():
    actual = sub_map.get(str(cid), 0)
    if pg_subs != actual:
        sub_mismatches += 1
        print(f"  ⚠️  {cid}: pg={pg_subs} actual={actual}")
cur_c2.close(); conn_c2.close()
print(f"  Subscriber count mismatches: {sub_mismatches} {'✅' if sub_mismatches==0 else '⚠️ '}")

# ── 6. Summary ─────────────────────────────────────────────────────────────
print("\n" + "=" * 55)
print("SUMMARY")
print("=" * 55)
conn_u = psycopg2.connect(**PG, dbname="user_db")
cur_u = conn_u.cursor()
cur_u.execute("SELECT COUNT(*) FROM users WHERE status='ACTIVE'")
active_users = cur_u.fetchone()[0]
cur_u.close(); conn_u.close()

conn_r3 = psycopg2.connect(**PG, dbname="reaction_db")
cur_r3 = conn_r3.cursor()
cur_r3.execute("SELECT COUNT(*) FROM video_reactions WHERE reaction='LIKE'")
total_likes = cur_r3.fetchone()[0]
cur_r3.execute("SELECT COUNT(*) FROM video_reactions WHERE reaction='DISLIKE'")
total_dislikes = cur_r3.fetchone()[0]
cur_r3.execute("SELECT COUNT(*) FROM video_views")
total_views = cur_r3.fetchone()[0]
cur_r3.close(); conn_r3.close()

conn_c3 = psycopg2.connect(**PG, dbname="channel_db")
cur_c3 = conn_c3.cursor()
cur_c3.execute("SELECT COUNT(*) FROM subscriptions")
total_subs = cur_c3.fetchone()[0]
cur_c3.execute("SELECT COUNT(*) FROM channels")
total_channels = cur_c3.fetchone()[0]
cur_c3.close(); conn_c3.close()

conn_v5 = psycopg2.connect(**PG, dbname="video_db")
cur_v5 = conn_v5.cursor()
cur_v5.execute("SELECT COUNT(*), SUM(comment_count), MAX(like_count), MIN(like_count) FROM videos WHERE status='READY'")
total_vids, total_cmts, max_like, min_like = cur_v5.fetchone()
cur_v5.close(); conn_v5.close()

like_rate = round(total_likes / total_views * 100, 1) if total_views else 0
dislike_rate = round(total_dislikes / total_views * 100, 1) if total_views else 0

print(f"  Active users     : {active_users}")
print(f"  Channels         : {total_channels}")
print(f"  Videos (READY)   : {total_vids}")
print(f"  Total view records: {total_views:,}")
print(f"  Total likes      : {total_likes:,}  ({like_rate}% of views)")
print(f"  Total dislikes   : {total_dislikes:,}  ({dislike_rate}% of views)")
print(f"  Like:Dislike ratio: {round(total_likes/total_dislikes,1) if total_dislikes else 'N/A'}:1")
print(f"  Total comments   : {total_cmts:,}")
print(f"  Total subscriptions: {total_subs:,}")
print(f"  Like range/video : {min_like} - {max_like}")
