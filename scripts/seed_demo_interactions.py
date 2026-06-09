#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
seed_demo_interactions.py
=========================
Script tự động seed dữ liệu tương tác demo cho hệ thống Xemi.
Thêm: đăng ký kênh, lượt thích/ghét, lịch sử xem, xem sau, bình luận.

Cách chạy:
    pip install psycopg2-binary pymongo requests
    python scripts/seed_demo_interactions.py
"""

import uuid
import random
import psycopg2
from pymongo import MongoClient
from datetime import datetime, timedelta

# ─── Cấu hình kết nối ──────────────────────────────────────────────────────────
PG_HOST = "localhost"
PG_PORT = 5432
PG_USER = "postgres"
PG_PASS = "postgres"

MONGO_URI = "mongodb://mongo_user:mongo_password@localhost:27017/comment_db?authSource=admin"

# ─── Dữ liệu từ CSDL (đã đọc) ──────────────────────────────────────────────────
# User IDs (16 users)
USERS = {
    "admin":       "35b4b995-a5fc-4b12-b81a-320d1590b310",
    "hathang":     "410a1465-6366-469d-85d6-c3f3bdcaa256",
    "techviet":    "dbc1b073-3cdf-4d0d-b1f3-b981ad762367",
    "bepviet":     "1dae855c-dc61-479c-a67d-fd8d35684336",
    "xemimusic":   "90a80b88-8f60-471e-9f0c-ea36db143a86",
    "thethao247":  "9f96b477-ed80-49d3-a9c8-81a031895416",
    "vietnamduky": "0d26bca2-e304-4bae-996a-1d83fa744bff",
    "gameon":      "8457ce7e-a173-49f0-913e-00bff262fe09",
    "xemigiaitri": "99be222c-8d26-401f-9f31-31055f07a2d5",
    "moingay1":    "40365714-1b5c-45b8-ad1e-0613578ec962",
    "jasonzhao":   "79ec9ba4-ef41-4e4c-84cc-718e5700af40",
    "vietanh":     "11f3b345-e5bb-4d90-bed2-07e0c36398bb",
    "quynhchi":    "62ba06ee-3783-46eb-991f-d86b465e0d28",
    "minhquan":    "9f25509a-a8b5-42e9-8966-55a9f2020b8a",
    "phuongthao":  "9eda08f0-c82e-47be-a8d7-7bf955a4ac62",
    "namkhanh":    "e2cdbc7e-3a8a-47bb-aca2-09e1ac5483ea",
}

# Channel IDs
CHANNELS = {
    "Admin Xemi":     "07d029f6-99b0-4d1a-a5a0-a4afced1695a",  # admin
    "Hà Thắng":       "bcb2d797-2209-458c-93fb-ef8cfe077225",  # hathang
    "TechViet":       "f291f8b6-c1b2-4fc0-bd38-9f50085bee36",  # techviet
    "Bếp Việt":       "78234975-2d02-4cad-85e7-2bef95bcef64",  # bepviet
    "Xemi Music":     "ce7ff8fc-5f65-4a3d-b6b6-2ec9da203edc",  # xemimusic
    "Thể Thao 247":   "08a2853e-3cbb-43bc-b134-9daca3d7b56f",  # thethao247
    "Việt Nam Du Ký": "83595de6-8136-4ebe-aaa5-dc8c5b219ba3",  # vietnamduky
    "Game On":        "c8257bb7-e527-48ce-a548-9ba08d5bac5b",  # gameon
    "Xemi Giải Trí":  "1d4ae89c-10c2-4102-a585-3cca57c3877b",  # xemigiaitri
    "Mỗi ngày 1%":    "5f6cea50-a148-4dbe-af31-0c48d464fda7",  # moingay1
    "Jason Zhao":     "0b8412ed-4e6b-4a47-8b89-94fda593901c",  # jasonzhao
    "Việt Anh":       "6e0a78ed-0753-4a4d-97b9-79b32d82b2a7",  # vietanh
    "Quỳnh Chi":      "830e84f7-44b0-4e39-bf01-04e4483bb47e",  # quynhchi
    "Minh Quân":      "6db3c55d-fe06-42da-bf55-045fdf5233cc",  # minhquan
    "Phương Thảo":    "f64f2d2c-5297-4281-82c4-3602dca84e1b",  # phuongthao
    "Nam Khánh":      "df2386ef-e6ed-4a5b-b9ca-e161c43a836f",  # namkhanh
}

# Video IDs (35 READY videos)
VIDEOS = [
    # TechViet (Công Nghệ)
    {"id": "511dd59e-fb2b-486f-945b-8fad11d45387", "title": "MacBook Pro M3", "channel": "TechViet"},
    {"id": "e360b69b-a6ad-4505-886e-5072231c60d7", "title": "iPhone 15 Pro Max", "channel": "TechViet"},
    {"id": "cc84d536-13f3-4c09-98f3-bee043f7d395", "title": "Setup Góc Làm Việc", "channel": "TechViet"},
    {"id": "831aff80-8ce0-49e1-a9e6-24e3d08ee2cf", "title": "Build PC Cho Người Mới", "channel": "TechViet"},
    # Bếp Việt (Ẩm Thực)
    {"id": "39a352ea-5c54-42b3-8d6f-d43f444f336f", "title": "Phở Bò Hà Nội", "channel": "Bếp Việt"},
    {"id": "a1b6f3a2-f8b2-4e62-9f26-a24d2b12acf2", "title": "Bánh Mì Việt Nam", "channel": "Bếp Việt"},
    {"id": "60b69c81-de58-4a56-b934-e09c01c71b26", "title": "Cà Phê Trứng Hà Nội", "channel": "Bếp Việt"},
    {"id": "83f2582c-1eb1-4410-b1ad-99a388662126", "title": "Bún Chả Hà Nội", "channel": "Bếp Việt"},
    # Xemi Music (Âm Nhạc)
    {"id": "02ca2d83-b2ca-4de3-ae97-0fba895bca08", "title": "Lofi Chill Học Tập", "channel": "Xemi Music"},
    {"id": "ad17368a-a547-4539-bfef-0789c412c686", "title": "Deep Lofi Neo-Soul", "channel": "Xemi Music"},
    {"id": "0b550297-7c11-4731-a775-2fb1cb599194", "title": "Lo-fi Rain Beat", "channel": "Xemi Music"},
    {"id": "84347236-567c-45a0-ac06-368f6f9ca9e3", "title": "Lofi Hopeless Romantic", "channel": "Xemi Music"},
    # Thể Thao 247 (Thể Thao)
    {"id": "01e820d3-67b5-4917-9de6-27df796ecfa5", "title": "Bournemouth vs Man City", "channel": "Thể Thao 247"},
    {"id": "3d2ded4e-81ef-4cee-90b4-5dc7526e324c", "title": "VBA 2025 Highlights", "channel": "Thể Thao 247"},
    {"id": "01dbebbd-f18c-4df1-b151-6bc6a0a00958", "title": "Crystal Palace Conference League", "channel": "Thể Thao 247"},
    {"id": "a0bfebb7-d6b4-48a7-90a3-8ea221808430", "title": "Điểm Tin Bóng Đá 26/5", "channel": "Thể Thao 247"},
    # Việt Nam Du Ký (Du Lịch)
    {"id": "185c9749-b90c-4f9d-a420-3b0016954c59", "title": "Hà Giang Hoa Tam Giác Mạch", "channel": "Việt Nam Du Ký"},
    {"id": "1b45b837-f674-445a-9e25-e0eaf4eb12b0", "title": "Chợ Đêm Đà Lạt", "channel": "Việt Nam Du Ký"},
    {"id": "c76e4540-82ac-4db5-b2e6-b066078d0030", "title": "Bản Cát Cát Sapa", "channel": "Việt Nam Du Ký"},
    # Game On (Gaming)
    {"id": "6f2dcf41-7b4d-456e-b8e0-23a80e5920df", "title": "Game Kinh Dị Thần Trùng", "channel": "Game On"},
    {"id": "38b73dc2-c3f0-4b06-8b28-c2007022013f", "title": "Infinity Kingdom", "channel": "Game On"},
    {"id": "f6bf3c0f-3b0f-483a-90d8-5a2dec587ae0", "title": "Ngày Đầu Chơi Minecraft", "channel": "Game On"},
    {"id": "b38e269f-ad44-439a-9dc5-70a811923f26", "title": "Liên Minh Huyền Thoại", "channel": "Game On"},
    # Xemi Giải Trí (Giải Trí)
    {"id": "47889267-7e75-4ae7-97b8-9c4ff1389340", "title": "Chó Hài Hước", "channel": "Xemi Giải Trí"},
    {"id": "cbca632c-5fbb-417e-9610-8d7af09c997b", "title": "Mukbang Mì Cay", "channel": "Xemi Giải Trí"},
    {"id": "6fda55b1-4587-41d6-b1e8-e38bf1f0867e", "title": "Larva Family Adventure", "channel": "Xemi Giải Trí"},
    {"id": "a0b513b5-a3e5-4ffd-8fe5-d46d236960b1", "title": "Red & Yellow Tình Huống", "channel": "Xemi Giải Trí"},
    # Mỗi ngày 1% (Giáo Dục)
    {"id": "18d49241-7090-425f-963a-c9c9d15f2216", "title": "Học Từ Vựng Hiệu Quả", "channel": "Mỗi ngày 1%"},
    {"id": "7fc9fa0f-e739-4d01-a1c8-6e7819afee83", "title": "7 Thói Quen Học Sinh Giỏi", "channel": "Mỗi ngày 1%"},
    {"id": "7bfedd18-5c65-4a87-8421-ad89e0ee7374", "title": "Tại Sao Càng Quyết Tâm Càng Bỏ Cuộc", "channel": "Mỗi ngày 1%"},
    {"id": "07d32144-0a92-4d9d-9097-7b8711915726", "title": "Học Giỏi Toán", "channel": "Mỗi ngày 1%"},
    # Jason Zhao (Khác - Vlog)
    {"id": "d08e0165-0559-4394-8184-8f36b05f3df5", "title": "Cách Làm Vlog Hay", "channel": "Jason Zhao"},
    {"id": "aeeb6e2d-4e09-4364-a4da-41b90f605790", "title": "Day in My Life Toronto", "channel": "Jason Zhao"},
    {"id": "1f971df8-31c4-4546-9d84-1bee005a65e4", "title": "Behind Camera Chinatown", "channel": "Jason Zhao"},
    {"id": "44f80bda-0d71-4ac8-97cd-b8cbf3293f25", "title": "Vì Sao Làm YouTube", "channel": "Jason Zhao"},
]

# Viewers (users không phải creator chính - dùng tất cả user để tạo tương tác phong phú)
# Người xem chủ yếu: vietanh, quynhchi, minhquan, phuongthao, namkhanh, hathang, admin
VIEWERS = [
    "vietanh", "quynhchi", "minhquan", "phuongthao", "namkhanh",
    "hathang", "admin", "jasonzhao", "xemigiaitri", "moingay1",
]

# Ma trận đăng ký kênh: {user -> [channel_names]}
SUBSCRIPTION_MATRIX = {
    "vietanh":    ["TechViet", "Game On", "Thể Thao 247", "Xemi Music", "Mỗi ngày 1%"],
    "quynhchi":   ["Xemi Music", "Bếp Việt", "Xemi Giải Trí", "Việt Nam Du Ký", "Mỗi ngày 1%"],
    "minhquan":   ["Thể Thao 247", "Game On", "TechViet", "Jason Zhao"],
    "phuongthao": ["Bếp Việt", "Xemi Music", "Xemi Giải Trí", "Việt Nam Du Ký"],
    "namkhanh":   ["TechViet", "Mỗi ngày 1%", "Jason Zhao", "Thể Thao 247"],
    "hathang":    ["TechViet", "Bếp Việt", "Xemi Music", "Game On", "Mỗi ngày 1%", "Việt Nam Du Ký"],
    "admin":      ["TechViet", "Bếp Việt", "Xemi Music", "Thể Thao 247", "Việt Nam Du Ký", "Game On", "Xemi Giải Trí", "Mỗi ngày 1%", "Jason Zhao"],
    "jasonzhao":  ["TechViet", "Xemi Music", "Việt Nam Du Ký", "Mỗi ngày 1%"],
    "xemigiaitri": ["Xemi Music", "Thể Thao 247", "Game On"],
    "moingay1":   ["TechViet", "Jason Zhao", "Xemi Giải Trí"],
    # Cross-subscribe giữa các creator
    "techviet":   ["Bếp Việt", "Xemi Giải Trí", "Jason Zhao"],
    "bepviet":    ["TechViet", "Việt Nam Du Ký", "Xemi Giải Trí"],
    "xemimusic":  ["Xemi Giải Trí", "Việt Nam Du Ký", "Jason Zhao"],
    "thethao247": ["Game On", "TechViet", "Xemi Giải Trí"],
    "vietnamduky":["Bếp Việt", "Xemi Music", "Mỗi ngày 1%"],
    "gameon":     ["Thể Thao 247", "TechViet", "Xemi Giải Trí"],
}

# Bình luận theo kênh/video
COMMENTS_BY_CHANNEL = {
    "TechViet": [
        "Video rất hữu ích, cảm ơn bạn đã chia sẻ!",
        "Mình đang phân vân giữa MacBook và laptop Windows, video này giúp mình quyết định rồi 😄",
        "Setup đẹp quá, cho mình hỏi màn hình dùng loại nào vậy?",
        "Hướng dẫn rõ ràng lắm, subscribe ngay!",
        "Bao giờ ra video review điện thoại Xiaomi 14 vậy bạn?",
        "Thông tin đầy đủ, dễ hiểu. Kênh chất lượng 👍",
        "Mình mới build PC xong nhờ tutorial này, cảm ơn rất nhiều!",
    ],
    "Bếp Việt": [
        "Nấu thử rồi, ngon xuất sắc! Cả nhà khen hết lời 😋",
        "Phở Bò Hà Nội mà làm đúng kiểu này thì quá chuẩn vị rồi",
        "Cho mình hỏi nước dùng có thể thay xương lợn không ạ?",
        "Video quay đẹp, màu sắc món ăn trông ngon mắt lắm",
        "Bếp Việt dạy nấu ăn dễ hiểu nhất YouTube 🙏",
        "Cà phê trứng đúng kiểu Hà Nội mà, thơm lắm!",
    ],
    "Xemi Music": [
        "Nhạc này nghe vừa học vừa làm việc cực kỳ tập trung",
        "Playlist lofi hay nhất mình từng nghe, nghe cả ngày không chán",
        "Âm thanh mix đẹp, bao giờ ra nhạc mới vậy?",
        "Mưa + lofi = combo hoàn hảo 🌧️",
        "Nhạc nhẹ nhàng, phù hợp để thư giãn sau giờ làm 🎵",
    ],
    "Thể Thao 247": [
        "Trận này căng thẳng quá, hồi hộp từ đầu đến cuối!",
        "Man City bị cầm hòa, khó tin thật",
        "VBA 2025 bắt đầu nóng lên rồi, theo dõi từng trận 🏀",
        "Phân tích chiến thuật sâu sắc, subscribe liền",
        "Crystal Palace năm nay chơi hay thật, ủng hộ!",
    ],
    "Việt Nam Du Ký": [
        "Hà Giang mùa tam giác mạch đẹp không chịu được 😍",
        "Nhìn video xong muốn nghỉ việc đi du lịch ngay",
        "Bạn quay phim đẹp quá, màu sắc tự nhiên lắm",
        "Sapa mà đẹp thế này thì phải đặt vé đi thôi!",
        "Cảnh ở Đà Lạt đúng là mơ màng như tranh vẽ 🌸",
    ],
    "Game On": [
        "Game Thần Trùng đáng sợ thật, không dám chơi 1 mình 😱",
        "Minecraft vẫn là tựa game bất hủ, ngày nào mình cũng chơi",
        "LMHT vẫn vui mà, tùy server và rank thôi",
        "Infinity Kingdom đồ họa đẹp, gameplay sâu",
        "Review game chi tiết, cảm ơn bạn nhiều!",
    ],
    "Xemi Giải Trí": [
        "Chó hài quá, xem mà cười không ngừng được 😂",
        "Mukbang mì cay mà nhìn thôi đã muốn ăn theo rồi",
        "Larva luôn là tuổi thơ, xem hoài không chán",
        "Video giải trí nhẹ nhàng sau 1 ngày làm mệt, thích lắm!",
    ],
    "Mỗi ngày 1%": [
        "Cách học từ vựng này hay thật, mình áp dụng rồi thấy hiệu quả",
        "7 thói quen này mình biết rồi nhưng xem lại vẫn thấy có ích",
        "Video này giúp mình hiểu tại sao mình hay bỏ cuộc 😅",
        "Học Toán bây giờ mình thấy không còn sợ nữa, cảm ơn!",
        "Kênh này giúp mình tiến bộ nhiều lắm, subscribe từ lâu rồi 👍",
    ],
    "Jason Zhao": [
        "Video quay đẹp và chân thực, thích style vlog của bạn",
        "Toronto mùa đông trông thơ mộng thật dù lạnh",
        "Chinatown nào vậy bạn? Vancouver hay Toronto?",
        "Kể chuyện bắt đầu YouTube rất truyền cảm hứng!",
        "Mình cũng muốn làm Vlog nhưng không biết bắt đầu từ đâu",
    ],
}

def get_pg_conn(db_name):
    return psycopg2.connect(
        host=PG_HOST, port=PG_PORT, user=PG_USER, password=PG_PASS, dbname=db_name
    )

def now_offset(days_ago=0, hours_ago=0):
    return datetime.utcnow() - timedelta(days=days_ago, hours=hours_ago)

def rand_dt(start_days=30, end_days=0):
    return now_offset(days_ago=random.randint(end_days, start_days),
                      hours_ago=random.randint(0, 23))

# ─── 1. Seed Subscriptions ──────────────────────────────────────────────────────
def seed_subscriptions():
    print("\n📺 Seeding subscriptions...")
    conn = get_pg_conn("channel_db")
    cur = conn.cursor()

    inserted = 0
    skipped = 0

    for username, channel_names in SUBSCRIPTION_MATRIX.items():
        user_id = USERS.get(username)
        if not user_id:
            continue
        for ch_name in channel_names:
            ch_id = CHANNELS.get(ch_name)
            if not ch_id:
                continue
            # Không tự subscribe kênh của mình
            owner = next((u for u, uid in USERS.items() if uid == user_id), None)
            if ch_name.lower().replace(" ", "").replace("ệ", "e") in (owner or ""):
                continue

            # Kiểm tra đã tồn tại chưa
            cur.execute("SELECT 1 FROM subscriptions WHERE user_id=%s AND channel_id=%s", (user_id, ch_id))
            if cur.fetchone():
                skipped += 1
                continue

            sub_id = str(uuid.uuid4())
            created = rand_dt(30, 1)
            cur.execute(
                "INSERT INTO subscriptions (id, created_at, updated_at, bell_enabled, user_id, channel_id) VALUES (%s,%s,%s,%s,%s,%s)",
                (sub_id, created, created, True, user_id, ch_id)
            )
            inserted += 1

    # Cập nhật subscriber_count
    cur.execute("""
        UPDATE channels SET subscriber_count = (
            SELECT COUNT(*) FROM subscriptions WHERE subscriptions.channel_id = channels.id
        )
    """)
    conn.commit()
    cur.close()
    conn.close()
    print(f"   ✅ {inserted} subscriptions added, {skipped} already existed")

# ─── 2. Seed Video Reactions (LIKE/DISLIKE) ─────────────────────────────────────
def seed_reactions():
    print("\n👍 Seeding video reactions...")
    conn_reaction = get_pg_conn("reaction_db")
    conn_video = get_pg_conn("video_db")
    cur_r = conn_reaction.cursor()
    cur_v = conn_video.cursor()

    # Preference map: user -> preferred channels (higher like rate)
    preferences = {
        "vietanh":    ["TechViet", "Game On", "Thể Thao 247"],
        "quynhchi":   ["Xemi Music", "Bếp Việt", "Xemi Giải Trí"],
        "minhquan":   ["Thể Thao 247", "Game On"],
        "phuongthao": ["Bếp Việt", "Việt Nam Du Ký", "Xemi Music"],
        "namkhanh":   ["Mỗi ngày 1%", "TechViet"],
        "hathang":    ["TechViet", "Game On", "Mỗi ngày 1%"],
        "admin":      ["TechViet", "Bếp Việt"],
        "jasonzhao":  ["Việt Nam Du Ký", "Xemi Music"],
        "xemigiaitri": ["Xemi Music", "Game On"],
        "moingay1":   ["Mỗi ngày 1%", "TechViet"],
        # Creators cũng react video
        "techviet":   ["Bếp Việt", "Mỗi ngày 1%"],
        "bepviet":    ["Việt Nam Du Ký", "Xemi Giải Trí"],
        "xemimusic":  ["Xemi Giải Trí", "Bếp Việt"],
        "thethao247": ["Game On", "TechViet"],
        "vietnamduky": ["Bếp Việt", "Xemi Music"],
        "gameon":     ["Thể Thao 247", "Xemi Giải Trí"],
    }

    inserted = 0
    skipped = 0
    like_counts = {v["id"]: 0 for v in VIDEOS}
    dislike_counts = {v["id"]: 0 for v in VIDEOS}

    # Mỗi user react ~60-80% số video
    all_users = list(USERS.keys())
    for username in all_users:
        user_id = USERS[username]
        preferred = preferences.get(username, [])
        sample_size = int(len(VIDEOS) * random.uniform(0.55, 0.80))
        sampled_videos = random.sample(VIDEOS, sample_size)

        for vid in sampled_videos:
            vid_id = vid["id"]
            # Tỷ lệ like cao hơn nếu đây là kênh ưa thích
            if vid["channel"] in preferred:
                reaction = "LIKE" if random.random() < 0.88 else "DISLIKE"
            else:
                reaction = "LIKE" if random.random() < 0.65 else "DISLIKE"

            cur_r.execute("SELECT 1 FROM video_reactions WHERE user_id=%s AND video_id=%s", (user_id, vid_id))
            if cur_r.fetchone():
                skipped += 1
                continue

            rid = str(uuid.uuid4())
            created = rand_dt(25, 0)
            cur_r.execute(
                "INSERT INTO video_reactions (id, created_at, updated_at, reaction, user_id, video_id) VALUES (%s,%s,%s,%s,%s,%s)",
                (rid, created, created, reaction, user_id, vid_id)
            )
            if reaction == "LIKE":
                like_counts[vid_id] += 1
            else:
                dislike_counts[vid_id] += 1
            inserted += 1

    conn_reaction.commit()

    # Cập nhật like_count / dislike_count trong video_db
    for vid in VIDEOS:
        vid_id = vid["id"]
        cur_v.execute(
            "UPDATE videos SET like_count=%s, dislike_count=%s WHERE id=%s",
            (like_counts[vid_id], dislike_counts[vid_id], vid_id)
        )
    conn_video.commit()

    cur_r.close()
    conn_reaction.close()
    cur_v.close()
    conn_video.close()
    print(f"   ✅ {inserted} reactions added, {skipped} already existed")

# ─── 3. Seed Watch History & View Count ─────────────────────────────────────────
def seed_watch_history():
    print("\n📜 Seeding watch history & view counts...")
    conn_r = get_pg_conn("reaction_db")
    conn_v = get_pg_conn("video_db")
    cur_r = conn_r.cursor()
    cur_v = conn_v.cursor()

    view_counts = {v["id"]: 0 for v in VIDEOS}
    inserted = 0
    skipped = 0

    # Mỗi user xem ~70-90% số video, nhiều video xem nhiều lần
    for username, user_id in USERS.items():
        sample_size = int(len(VIDEOS) * random.uniform(0.65, 0.90))
        sampled = random.sample(VIDEOS, sample_size)

        for vid in sampled:
            vid_id = vid["id"]
            # Số lần xem (1-3 lần)
            times = random.choices([1, 2, 3], weights=[0.6, 0.3, 0.1])[0]
            for _ in range(times):
                cur_r.execute(
                    "SELECT 1 FROM watch_history WHERE user_id=%s AND video_id=%s",
                    (user_id, vid_id)
                )
                if cur_r.fetchone():
                    skipped += 1
                    break

                # watch_progress 30-100%
                watch_pct = random.randint(30, 100)
                total_dur = random.randint(60, 600)  # giả sử video 1-10 phút
                watch_dur = int(total_dur * watch_pct / 100)
                wh_id = str(uuid.uuid4())
                created = rand_dt(28, 0)

                cur_r.execute("""
                    INSERT INTO watch_history
                        (id, created_at, updated_at, last_position, total_duration,
                         user_id, video_id, watch_duration, watch_percent, watched_at)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                    ON CONFLICT (user_id, video_id) DO UPDATE
                    SET watch_percent = GREATEST(watch_history.watch_percent, EXCLUDED.watch_percent),
                        updated_at = EXCLUDED.updated_at,
                        watched_at = EXCLUDED.watched_at
                """, (wh_id, created, created, watch_dur, total_dur,
                      user_id, vid_id, watch_dur, watch_pct, created))
                view_counts[vid_id] += 1
                inserted += 1

    conn_r.commit()

    # Cập nhật view_count
    for vid in VIDEOS:
        vid_id = vid["id"]
        cur_v.execute("UPDATE videos SET view_count=%s WHERE id=%s", (view_counts[vid_id], vid_id))
    conn_v.commit()

    cur_r.close()
    conn_r.close()
    cur_v.close()
    conn_v.close()
    print(f"   ✅ {inserted} watch history records added")

# ─── 4. Seed Watch Later ────────────────────────────────────────────────────────
def seed_watch_later():
    print("\n🔖 Seeding watch later...")
    conn = get_pg_conn("reaction_db")
    cur = conn.cursor()

    inserted = 0

    # Mỗi viewer lưu 3-8 video để xem sau
    for username in VIEWERS:
        user_id = USERS.get(username)
        if not user_id:
            continue
        n = random.randint(3, 8)
        sampled = random.sample(VIDEOS, n)
        for vid in sampled:
            vid_id = vid["id"]
            cur.execute("SELECT 1 FROM watch_later WHERE user_id=%s AND video_id=%s", (user_id, vid_id))
            if cur.fetchone():
                continue
            wl_id = str(uuid.uuid4())
            created = rand_dt(15, 0)
            cur.execute(
                "INSERT INTO watch_later (id, created_at, updated_at, added_at, user_id, video_id) VALUES (%s,%s,%s,%s,%s,%s) ON CONFLICT (user_id, video_id) DO NOTHING",
                (wl_id, created, created, created, user_id, vid_id)
            )
            inserted += 1

    conn.commit()
    cur.close()
    conn.close()
    print(f"   ✅ {inserted} watch later records added")

# ─── 5. Seed Comments (MongoDB) ─────────────────────────────────────────────────
def seed_comments():
    print("\n💬 Seeding comments...")
    client = MongoClient(MONGO_URI)
    db = client["comment_db"]
    col = db["comments"]

    inserted = 0

    for vid in VIDEOS:
        vid_id = vid["id"]
        channel_name = vid["channel"]
        comment_pool = COMMENTS_BY_CHANNEL.get(channel_name, [
            "Video hay quá!", "Cảm ơn bạn đã chia sẻ!", "Subscribe rồi nha 👍"
        ])

        # 3-6 comments mỗi video
        n_comments = random.randint(3, 6)
        comment_users = random.sample(VIEWERS, min(n_comments, len(VIEWERS)))

        parent_ids = []
        for i, username in enumerate(comment_users):
            user_id = USERS[username]
            user_display = username.capitalize()
            comment_text = random.choice(comment_pool)
            created = rand_dt(20, 0)
            comment_id = str(uuid.uuid4())

            # Check if exists
            if col.find_one({"_id": comment_id}):
                continue

            doc = {
                "_id": comment_id,
                "videoId": vid_id,
                "channelId": vid_id,  # placeholder
                "userId": user_id,
                "userDisplayName": user_display,
                "content": comment_text,
                "likeCount": random.randint(0, 25),
                "replyCount": 0,
                "parentId": None,
                "isEdited": False,
                "isDeleted": False,
                "createdAt": created,
                "updatedAt": created,
            }
            col.insert_one(doc)
            parent_ids.append(comment_id)
            inserted += 1

        # 1-2 replies cho comment đầu tiên
        if parent_ids:
            parent_id = parent_ids[0]
            n_replies = random.randint(1, 2)
            reply_users = random.sample(VIEWERS, min(n_replies, len(VIEWERS)))
            replies = [
                "Đồng ý với bạn luôn! 👍",
                "Mình cũng nghĩ vậy 😄",
                "Haha đúng rồi, mình cũng trải qua y chang!",
                "Bạn giải thích rõ hơn được không?",
                "Thú vị thật, mình chưa nghĩ đến điều này",
            ]
            for ru in reply_users:
                ru_id = USERS[ru]
                reply_text = random.choice(replies)
                created = rand_dt(18, 0)
                reply_id = str(uuid.uuid4())
                doc = {
                    "_id": reply_id,
                    "videoId": vid_id,
                    "channelId": vid_id,
                    "userId": ru_id,
                    "userDisplayName": ru.capitalize(),
                    "content": reply_text,
                    "likeCount": random.randint(0, 8),
                    "replyCount": 0,
                    "parentId": parent_id,
                    "isEdited": False,
                    "isDeleted": False,
                    "createdAt": created,
                    "updatedAt": created,
                }
                col.insert_one(doc)
                # Update replyCount on parent
                col.update_one({"_id": parent_id}, {"$inc": {"replyCount": 1}})
                inserted += 1

    client.close()
    print(f"   ✅ {inserted} comments/replies added")

# ─── 6. Cập nhật subscriber_count cuối cùng ─────────────────────────────────────
def update_subscriber_counts():
    print("\n🔢 Updating subscriber counts...")
    conn = get_pg_conn("channel_db")
    cur = conn.cursor()
    cur.execute("""
        UPDATE channels SET subscriber_count = (
            SELECT COUNT(*) FROM subscriptions WHERE subscriptions.channel_id = channels.id
        )
    """)
    conn.commit()
    cur.execute("SELECT channel_name, subscriber_count FROM channels ORDER BY subscriber_count DESC")
    rows = cur.fetchall()
    for name, count in rows:
        print(f"   {name}: {count} subscribers")
    cur.close()
    conn.close()

# ─── Main ────────────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    print("=" * 60)
    print("🚀 Xemi Demo Data Seeder")
    print("=" * 60)
    print(f"  Users:    {len(USERS)}")
    print(f"  Channels: {len(CHANNELS)}")
    print(f"  Videos:   {len(VIDEOS)}")

    try:
        seed_subscriptions()
    except Exception as e:
        print(f"   ❌ Subscriptions error: {e}")

    try:
        seed_reactions()
    except Exception as e:
        print(f"   ❌ Reactions error: {e}")

    try:
        seed_watch_history()
    except Exception as e:
        print(f"   ❌ Watch history error: {e}")

    try:
        seed_watch_later()
    except Exception as e:
        print(f"   ❌ Watch later error: {e}")

    try:
        seed_comments()
    except Exception as e:
        print(f"   ❌ Comments error: {e}")

    try:
        update_subscriber_counts()
    except Exception as e:
        print(f"   ❌ Subscriber count error: {e}")

    print("\n" + "=" * 60)
    print("✅ Seeding hoàn tất!")
    print("=" * 60)
