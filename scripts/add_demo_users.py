#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
add_demo_users.py
=================
Thêm ~80 users mới vào hệ thống với:
- Users trong user_db
- Reactions (LIKE/DISLIKE) trong reaction_db với tỉ lệ hợp lý
- Video views trong reaction_db
- Subscriptions trong channel_db
- Cập nhật lại like_count, view_count, comment_count tổng hợp
- Sync Redis keys
"""
import psycopg2, uuid, random, subprocess
from datetime import datetime, timedelta
import bcrypt

PG = dict(host="localhost", port=5432, user="postgres", password="postgres")
REDIS_PASS = "redis_password"

# Mật khẩu chung cho tất cả demo users
DEMO_PASSWORD = "HThang@0803"
PASSWORD_HASH = bcrypt.hashpw(DEMO_PASSWORD.encode(), bcrypt.gensalt(10)).decode()

# ── Dữ liệu users mới ─────────────────────────────────────────────────────────
FIRST_NAMES = [
    "Minh", "Tuấn", "Hưng", "Đức", "Khoa", "Long", "Nam", "Bình", "Dũng", "Hải",
    "Thành", "Phong", "Quang", "Trung", "Tùng", "Sơn", "Lâm", "Kiên", "Khánh", "Vũ",
    "Linh", "Lan", "Mai", "Thu", "Hoa", "Ngọc", "Hương", "Trang", "Yến", "Thảo",
    "Phương", "Vy", "Nhi", "Hiền", "Châu", "Loan", "Hạnh", "Diệu", "Bích", "Nhung",
    "Công", "Nhật", "Pháp", "Tân", "Thịnh", "Tài", "Lộc", "Phúc", "An", "Bảo",
    "Hoàng", "Hùng", "Quân", "Thái", "Việt", "Khải", "Cường", "Toàn", "Duy", "Hào",
    "Trinh", "Ngân", "Thùy", "Khanh", "Ly", "Nhàn", "Trúc", "Nguyên", "Thư", "Lê",
    "Gia", "Bảo", "Đan", "Nhã", "Khang", "Tâm", "Lý", "Hà", "Vân", "Thúy",
]

LAST_NAMES_VIET = [
    "Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Huỳnh", "Phan", "Vũ", "Võ", "Đặng",
    "Bùi", "Đỗ", "Hồ", "Ngô", "Dương", "Lý",
]

def redis_cmd(*args):
    r = subprocess.run(
        ["docker", "exec", "streaming-redis", "redis-cli",
         "-a", REDIS_PASS, "--no-auth-warning"] + list(args),
        capture_output=True, text=True, timeout=5
    )
    return r.stdout.strip()

def rand_date(days_back=365):
    return datetime.now() - timedelta(days=random.randint(1, days_back))

# ── 1. Lấy dữ liệu hiện có ────────────────────────────────────────────────────
conn_u = psycopg2.connect(**PG, dbname="user_db")
cur_u = conn_u.cursor()
cur_u.execute("SELECT id, username, email FROM users")
existing_users = {row[1]: row[0] for row in cur_u.fetchall()}
print(f"📋 Existing users: {len(existing_users)}")

conn_v = psycopg2.connect(**PG, dbname="video_db")
cur_v = conn_v.cursor()
cur_v.execute("SELECT id, channel_id, view_count FROM videos WHERE status='READY'")
videos = [(str(r[0]), str(r[1]), r[2]) for r in cur_v.fetchall()]
video_ids = [v[0] for v in videos]
print(f"📹 Videos: {len(videos)}")

conn_c = psycopg2.connect(**PG, dbname="channel_db")
cur_c = conn_c.cursor()
cur_c.execute("SELECT id FROM channels")
channel_ids = [str(r[0]) for r in cur_c.fetchall()]
print(f"📺 Channels: {len(channel_ids)}")

conn_r = psycopg2.connect(**PG, dbname="reaction_db")
cur_r = conn_r.cursor()
cur_r.execute("SELECT user_id, video_id FROM video_reactions")
existing_reactions = set((str(r[0]), str(r[1])) for r in cur_r.fetchall())
cur_c.execute("SELECT user_id, channel_id FROM subscriptions")
existing_subs = set((str(r[0]), str(r[1])) for r in cur_c.fetchall())

# ── 2. Tạo users mới ──────────────────────────────────────────────────────────
print(f"\n👤 Creating new users...")
new_users = []
used_names = set(existing_users.keys())
idx = 0
target = 80  # số users muốn thêm

random.shuffle(FIRST_NAMES)
for fn in FIRST_NAMES:
    if len(new_users) >= target:
        break
    ln = random.choice(LAST_NAMES_VIET)
    display = f"{ln} {fn}"
    # username: không dấu
    import unicodedata
    def remove_accent(s):
        s = unicodedata.normalize('NFD', s)
        s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
        return s.lower().replace(' ', '')
    uname_base = remove_accent(f"{ln}{fn}")
    uname = uname_base
    counter = 1
    while uname in used_names:
        uname = f"{uname_base}{counter}"
        counter += 1
    used_names.add(uname)
    email = f"{uname}@gmail.com"
    uid = str(uuid.uuid4())
    created = rand_date(365)
    new_users.append({
        "id": uid, "username": uname, "email": email, "display_name": display,
        "created_at": created, "gender": random.choice(["MALE","FEMALE","OTHER"]),
    })

print(f"   Creating {len(new_users)} new users...")
user_sql = """
    INSERT INTO users (id, created_at, updated_at, auth_provider, display_name,
                       email, email_verified, password_hash, status, username, is_deleted)
    VALUES (%s, %s, %s, 'LOCAL', %s, %s, true, %s, 'ACTIVE', %s, false)
    ON CONFLICT DO NOTHING
"""
for u in new_users:
    cur_u.execute(user_sql, (
        u["id"], u["created_at"], u["created_at"],
        u["display_name"], u["email"], PASSWORD_HASH, u["username"]
    ))
    cur_u.execute("""
        INSERT INTO user_roles (user_id, role) VALUES (%s, 'USER')
        ON CONFLICT DO NOTHING
    """, (u["id"],))

conn_u.commit()
print(f"   ✅ {len(new_users)} users inserted")

# ── 3. Tạo Reactions ──────────────────────────────────────────────────────────
print(f"\n👍 Creating reactions...")
all_user_ids = [u["id"] for u in new_users]
reaction_rows = []

for vid_id, chan_id, view_cnt in videos:
    # Mỗi video: ~25-45% users like, ~5-10% dislike (realistic YouTube ratio)
    like_pct   = random.uniform(0.25, 0.45)
    dislike_pct = random.uniform(0.05, 0.12)

    users_sample = random.sample(all_user_ids, min(len(all_user_ids), random.randint(30, len(all_user_ids))))
    for uid in users_sample:
        if (uid, vid_id) in existing_reactions:
            continue
        r = random.random()
        if r < like_pct:
            reaction = "LIKE"
        elif r < like_pct + dislike_pct:
            reaction = "DISLIKE"
        else:
            continue  # no reaction
        existing_reactions.add((uid, vid_id))
        reaction_rows.append((str(uuid.uuid4()), uid, vid_id, reaction, rand_date(180)))

print(f"   Inserting {len(reaction_rows)} reactions...")
cur_r.executemany("""
    INSERT INTO video_reactions (id, created_at, updated_at, user_id, video_id, reaction)
    VALUES (%s, %s, %s, %s, %s, %s)
    ON CONFLICT DO NOTHING
""", [(r[0], r[4], r[4], r[1], r[2], r[3]) for r in reaction_rows])
conn_r.commit()
print(f"   ✅ {len(reaction_rows)} reactions inserted")

# ── 4. Tạo Video Views ────────────────────────────────────────────────────────
print(f"\n👁 Creating video views...")
view_rows = []
for vid_id, chan_id, _ in videos:
    # ~50-80% of new users viewed each video
    viewers = random.sample(all_user_ids, random.randint(int(len(all_user_ids)*0.5), int(len(all_user_ids)*0.8)))
    for uid in viewers:
        view_rows.append((str(uuid.uuid4()), uid, vid_id, rand_date(180)))

print(f"   Inserting {len(view_rows)} views...")
cur_r.executemany("""
    INSERT INTO video_views (id, created_at, updated_at, user_id, video_id, watched_at)
    VALUES (%s, %s, %s, %s, %s, %s)
    ON CONFLICT DO NOTHING
""", [(r[0], r[3], r[3], r[1], r[2], r[3]) for r in view_rows])
conn_r.commit()
print(f"   ✅ {len(view_rows)} views inserted")

# ── 5. Tạo Subscriptions ──────────────────────────────────────────────────────
print(f"\n📺 Creating subscriptions...")
sub_rows = []
for uid in all_user_ids:
    # Mỗi user subscribe 1-5 channels ngẫu nhiên
    n_subs = random.randint(1, min(5, len(channel_ids)))
    for cid in random.sample(channel_ids, n_subs):
        if (uid, cid) in existing_subs:
            continue
        existing_subs.add((uid, cid))
        sub_rows.append((str(uuid.uuid4()), uid, cid, rand_date(180)))

print(f"   Inserting {len(sub_rows)} subscriptions...")
cur_c.executemany("""
    INSERT INTO subscriptions (id, created_at, updated_at, bell_enabled, user_id, channel_id)
    VALUES (%s, %s, %s, true, %s, %s)
    ON CONFLICT DO NOTHING
""", [(r[0], r[3], r[3], r[1], r[2]) for r in sub_rows])
conn_c.commit()
print(f"   ✅ {len(sub_rows)} subscriptions inserted")

# ── 6. Re-sync like_count, view_count, dislike_count về video_db + Redis ──────
print(f"\n🔄 Re-syncing counts to video_db and Redis...")

# Like/dislike counts
cur_r.execute("""
    SELECT video_id,
           COUNT(*) FILTER (WHERE reaction = 'LIKE')    AS likes,
           COUNT(*) FILTER (WHERE reaction = 'DISLIKE') AS dislikes
    FROM video_reactions GROUP BY video_id
""")
like_counts = {str(r[0]): (r[1], r[2]) for r in cur_r.fetchall()}

# View counts
cur_r.execute("SELECT video_id, COUNT(*) FROM video_views GROUP BY video_id")
view_counts = {str(r[0]): r[1] for r in cur_r.fetchall()}

for vid_id, chan_id, _ in videos:
    likes, dislikes = like_counts.get(vid_id, (0, 0))
    views = view_counts.get(vid_id, 0)
    cur_v.execute(
        "UPDATE videos SET like_count=%s, dislike_count=%s, view_count=%s WHERE id=%s::uuid",
        (likes, dislikes, views, vid_id)
    )
    redis_cmd("SET", f"video:like_count:{vid_id}", str(likes))
    redis_cmd("SET", f"video:dislike_count:{vid_id}", str(dislikes))
    redis_cmd("SET", f"video:view_count:{vid_id}", str(views))

conn_v.commit()

# Subscriber counts
cur_c.execute("SELECT channel_id, COUNT(*) FROM subscriptions GROUP BY channel_id")
sub_counts = {str(r[0]): r[1] for r in cur_c.fetchall()}
for cid in channel_ids:
    count = sub_counts.get(cid, 0)
    cur_c.execute("UPDATE channels SET subscriber_count=%s WHERE id=%s::uuid", (count, cid))
    redis_cmd("SET", f"channel:subscriber_count:{cid}", str(count))

conn_c.commit()
print("   ✅ All counts synced")

# ── 7. Final report ───────────────────────────────────────────────────────────
print(f"\n📊 Final Report:")
cur_v.execute("SELECT COUNT(*) FROM users", )
# user_db
cur_u.execute("SELECT COUNT(*) FROM users")
print(f"   Total users:          {cur_u.fetchone()[0]}")
cur_r.execute("SELECT COUNT(*) FROM video_reactions WHERE reaction='LIKE'")
print(f"   Total LIKE reactions: {cur_r.fetchone()[0]}")
cur_r.execute("SELECT COUNT(*) FROM video_reactions WHERE reaction='DISLIKE'")
print(f"   Total DISLIKE:        {cur_r.fetchone()[0]}")
cur_c.execute("SELECT COUNT(*) FROM subscriptions")
print(f"   Total subscriptions:  {cur_c.fetchone()[0]}")
cur_v.execute("SELECT MAX(like_count), MIN(like_count), AVG(like_count)::int, MAX(view_count) FROM videos WHERE status='READY'")
mx, mn, avg, mvw = cur_v.fetchone()
print(f"   like_count: max={mx}, min={mn}, avg={avg}")
print(f"   view_count: max={mvw}")

for c in [cur_u, cur_v, cur_r, cur_c]:
    c.close()
for cn in [conn_u, conn_v, conn_r, conn_c]:
    cn.close()

print("\n✅ Hoàn tất! Reload trang Studio để thấy số liệu mới.")
