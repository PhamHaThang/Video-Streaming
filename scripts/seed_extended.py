#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
seed_extended.py
================
Mở rộng dữ liệu demo Xemi:
  1. Thêm 8 viewers mới (trực tiếp vào DB, dùng bcrypt hash sẵn)
  2. Tạo Playlists cho các kênh
  3. Tăng view_count lên mức thực tế (100 - 3000)
  4. Thêm video_views records (IP anonymous + user views)
  5. Thêm reactions (like/dislike) phong phú hơn
  6. Thêm watch_history phong phú hơn
  7. Thêm watch_later phong phú hơn
  8. Thêm comments & replies phong phú hơn
  9. Cập nhật subscriber_count

Chạy: python scripts/seed_extended.py
"""

import uuid, random
import psycopg2
from pymongo import MongoClient
from datetime import datetime, timedelta, timezone

# ─── Config ────────────────────────────────────────────────────────────────────
PG_HOST, PG_PORT, PG_USER, PG_PASS = "localhost", 5432, "postgres", "postgres"
MONGO_URI = "mongodb://mongo_user:mongo_password@localhost:27017/?authSource=admin"
# Bcrypt hash của "HThang@0803" — lấy từ DB hiện tại
PWD_HASH = "$2a$12$rlTYKV6F3rJW8X/m.LpStOeQYDWEYq789fW1cfn5Jm6.RwvJwOa7u"

# ─── Dữ liệu hiện có ───────────────────────────────────────────────────────────
EXISTING_USERS = {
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

CHANNELS = {
    "TechViet":       "f291f8b6-c1b2-4fc0-bd38-9f50085bee36",
    "Bếp Việt":       "78234975-2d02-4cad-85e7-2bef95bcef64",
    "Xemi Music":     "ce7ff8fc-5f65-4a3d-b6b6-2ec9da203edc",
    "Thể Thao 247":   "08a2853e-3cbb-43bc-b134-9daca3d7b56f",
    "Việt Nam Du Ký": "83595de6-8136-4ebe-aaa5-dc8c5b219ba3",
    "Game On":        "c8257bb7-e527-48ce-a548-9ba08d5bac5b",
    "Xemi Giải Trí":  "1d4ae89c-10c2-4102-a585-3cca57c3877b",
    "Mỗi ngày 1%":    "5f6cea50-a148-4dbe-af31-0c48d464fda7",
    "Jason Zhao":     "0b8412ed-4e6b-4a47-8b89-94fda593901c",
    "Việt Anh":       "6e0a78ed-0753-4a4d-97b9-79b32d82b2a7",
    "Quỳnh Chi":      "830e84f7-44b0-4e39-bf01-04e4483bb47e",
    "Minh Quân":      "6db3c55d-fe06-42da-bf55-045fdf5233cc",
    "Phương Thảo":    "f64f2d2c-5297-4281-82c4-3602dca84e1b",
    "Nam Khánh":      "df2386ef-e6ed-4a5b-b9ca-e161c43a836f",
    "Hà Thắng":       "bcb2d797-2209-458c-93fb-ef8cfe077225",
    "Admin Xemi":     "07d029f6-99b0-4d1a-a5a0-a4afced1695a",
}

VIDEOS = [
    # TechViet
    {"id":"511dd59e-fb2b-486f-945b-8fad11d45387","title":"MacBook Pro M3","ch":"TechViet","hot":0.9},
    {"id":"e360b69b-a6ad-4505-886e-5072231c60d7","title":"iPhone 15 Pro Max","ch":"TechViet","hot":0.85},
    {"id":"cc84d536-13f3-4c09-98f3-bee043f7d395","title":"Setup Góc Làm Việc","ch":"TechViet","hot":0.7},
    {"id":"831aff80-8ce0-49e1-a9e6-24e3d08ee2cf","title":"Build PC Người Mới","ch":"TechViet","hot":0.8},
    # Bếp Việt
    {"id":"39a352ea-5c54-42b3-8d6f-d43f444f336f","title":"Phở Bò Hà Nội","ch":"Bếp Việt","hot":0.88},
    {"id":"a1b6f3a2-f8b2-4e62-9f26-a24d2b12acf2","title":"Bánh Mì Việt Nam","ch":"Bếp Việt","hot":0.75},
    {"id":"60b69c81-de58-4a56-b934-e09c01c71b26","title":"Cà Phê Trứng Hà Nội","ch":"Bếp Việt","hot":0.70},
    {"id":"83f2582c-1eb1-4410-b1ad-99a388662126","title":"Bún Chả Hà Nội","ch":"Bếp Việt","hot":0.72},
    # Xemi Music
    {"id":"02ca2d83-b2ca-4de3-ae97-0fba895bca08","title":"Lofi Chill Học Tập","ch":"Xemi Music","hot":0.95},
    {"id":"ad17368a-a547-4539-bfef-0789c412c686","title":"Deep Lofi Neo-Soul","ch":"Xemi Music","hot":0.80},
    {"id":"0b550297-7c11-4731-a775-2fb1cb599194","title":"Lo-fi Rain Beat","ch":"Xemi Music","hot":0.85},
    {"id":"84347236-567c-45a0-ac06-368f6f9ca9e3","title":"Lofi Hopeless Romantic","ch":"Xemi Music","hot":0.82},
    # Thể Thao 247
    {"id":"01e820d3-67b5-4917-9de6-27df796ecfa5","title":"Bournemouth vs Man City","ch":"Thể Thao 247","hot":0.90},
    {"id":"3d2ded4e-81ef-4cee-90b4-5dc7526e324c","title":"VBA 2025 Highlights","ch":"Thể Thao 247","hot":0.78},
    {"id":"01dbebbd-f18c-4df1-b151-6bc6a0a00958","title":"Crystal Palace Conference","ch":"Thể Thao 247","hot":0.92},
    {"id":"a0bfebb7-d6b4-48a7-90a3-8ea221808430","title":"Điểm Tin Bóng Đá","ch":"Thể Thao 247","hot":0.65},
    # Việt Nam Du Ký
    {"id":"185c9749-b90c-4f9d-a420-3b0016954c59","title":"Hà Giang Tam Giác Mạch","ch":"Việt Nam Du Ký","hot":0.93},
    {"id":"1b45b837-f674-445a-9e25-e0eaf4eb12b0","title":"Chợ Đêm Đà Lạt","ch":"Việt Nam Du Ký","hot":0.85},
    {"id":"c76e4540-82ac-4db5-b2e6-b066078d0030","title":"Bản Cát Cát Sapa","ch":"Việt Nam Du Ký","hot":0.80},
    # Game On
    {"id":"6f2dcf41-7b4d-456e-b8e0-23a80e5920df","title":"Game Thần Trùng","ch":"Game On","hot":0.87},
    {"id":"38b73dc2-c3f0-4b06-8b28-c2007022013f","title":"Infinity Kingdom","ch":"Game On","hot":0.75},
    {"id":"f6bf3c0f-3b0f-483a-90d8-5a2dec587ae0","title":"Ngày Đầu Minecraft","ch":"Game On","hot":0.80},
    {"id":"b38e269f-ad44-439a-9dc5-70a811923f26","title":"Liên Minh Huyền Thoại","ch":"Game On","hot":0.85},
    # Xemi Giải Trí
    {"id":"47889267-7e75-4ae7-97b8-9c4ff1389340","title":"Chó Hài Hước","ch":"Xemi Giải Trí","hot":0.92},
    {"id":"cbca632c-5fbb-417e-9610-8d7af09c997b","title":"Mukbang Mì Cay","ch":"Xemi Giải Trí","hot":0.88},
    {"id":"6fda55b1-4587-41d6-b1e8-e38bf1f0867e","title":"Larva Family","ch":"Xemi Giải Trí","hot":0.85},
    {"id":"a0b513b5-a3e5-4ffd-8fe5-d46d236960b1","title":"Red & Yellow","ch":"Xemi Giải Trí","hot":0.80},
    # Mỗi ngày 1%
    {"id":"18d49241-7090-425f-963a-c9c9d15f2216","title":"Học Từ Vựng","ch":"Mỗi ngày 1%","hot":0.88},
    {"id":"7fc9fa0f-e739-4d01-a1c8-6e7819afee83","title":"7 Thói Quen Học Sinh Giỏi","ch":"Mỗi ngày 1%","hot":0.90},
    {"id":"7bfedd18-5c65-4a87-8421-ad89e0ee7374","title":"Tại Sao Bỏ Cuộc","ch":"Mỗi ngày 1%","hot":0.92},
    {"id":"07d32144-0a92-4d9d-9097-7b8711915726","title":"Học Giỏi Toán","ch":"Mỗi ngày 1%","hot":0.85},
    # Jason Zhao
    {"id":"d08e0165-0559-4394-8184-8f36b05f3df5","title":"Cách Làm Vlog","ch":"Jason Zhao","hot":0.78},
    {"id":"aeeb6e2d-4e09-4364-a4da-41b90f605790","title":"Day in Toronto","ch":"Jason Zhao","hot":0.72},
    {"id":"1f971df8-31c4-4546-9d84-1bee005a65e4","title":"Behind Camera Chinatown","ch":"Jason Zhao","hot":0.70},
    {"id":"44f80bda-0d71-4ac8-97cd-b8cbf3293f25","title":"Vì Sao Làm YouTube","ch":"Jason Zhao","hot":0.80},
]

# ─── 8 Viewers mới ─────────────────────────────────────────────────────────────
NEW_VIEWERS = [
    {"username":"tuananh99","email":"tuananh99@gmail.com","display_name":"Tuấn Anh","gender":"MALE"},
    {"username":"linhchi","email":"linhchi@gmail.com","display_name":"Linh Chi","gender":"FEMALE"},
    {"username":"minh_tuyen","email":"minhtuyen@gmail.com","display_name":"Minh Tuyền","gender":"FEMALE"},
    {"username":"bachviet","email":"bachviet@gmail.com","display_name":"Bách Việt","gender":"MALE"},
    {"username":"tramy","email":"tramy@gmail.com","display_name":"Trà My","gender":"FEMALE"},
    {"username":"hoanglong","email":"hoanglong@gmail.com","display_name":"Hoàng Long","gender":"MALE"},
    {"username":"ngocbao","email":"ngocbao@gmail.com","display_name":"Ngọc Bảo","gender":"FEMALE"},
    {"username":"khoitran","email":"khoitran@gmail.com","display_name":"Khôi Trần","gender":"MALE"},
]

# Playlists để tạo cho các kênh
PLAYLISTS_DEF = [
    # TechViet
    {"title":"Review Laptop & MacBook 2024","desc":"Tổng hợp các video review laptop, MacBook mới nhất","ch":"TechViet",
     "videos":["511dd59e-fb2b-486f-945b-8fad11d45387","e360b69b-a6ad-4505-886e-5072231c60d7"],"visibility":"PUBLIC"},
    {"title":"Hướng Dẫn Setup Máy Tính","desc":"Từ linh kiện đến bàn làm việc hoàn hảo","ch":"TechViet",
     "videos":["831aff80-8ce0-49e1-a9e6-24e3d08ee2cf","cc84d536-13f3-4c09-98f3-bee043f7d395"],"visibility":"PUBLIC"},
    # Bếp Việt
    {"title":"Món Ăn Hà Nội Chuẩn Vị","desc":"Những món ăn đặc trưng của đất Hà Thành","ch":"Bếp Việt",
     "videos":["39a352ea-5c54-42b3-8d6f-d43f444f336f","83f2582c-1eb1-4410-b1ad-99a388662126","60b69c81-de58-4a56-b934-e09c01c71b26"],"visibility":"PUBLIC"},
    {"title":"Bánh & Đồ Uống Việt","desc":"Bánh mì và thức uống đặc trưng Việt Nam","ch":"Bếp Việt",
     "videos":["a1b6f3a2-f8b2-4e62-9f26-a24d2b12acf2","60b69c81-de58-4a56-b934-e09c01c71b26"],"visibility":"PUBLIC"},
    # Xemi Music
    {"title":"Lofi Chill 24/7 - Học Tập & Làm Việc","desc":"Nhạc lofi nhẹ nhàng để học tập hiệu quả","ch":"Xemi Music",
     "videos":["02ca2d83-b2ca-4de3-ae97-0fba895bca08","0b550297-7c11-4731-a775-2fb1cb599194","84347236-567c-45a0-ac06-368f6f9ca9e3","ad17368a-a547-4539-bfef-0789c412c686"],"visibility":"PUBLIC"},
    # Thể Thao 247
    {"title":"Highlight Bóng Đá Châu Âu","desc":"Các pha bóng đẹp nhất châu Âu","ch":"Thể Thao 247",
     "videos":["01e820d3-67b5-4917-9de6-27df796ecfa5","01dbebbd-f18c-4df1-b151-6bc6a0a00958"],"visibility":"PUBLIC"},
    {"title":"Tin Tức Thể Thao Việt Nam","desc":"Bóng đá nội địa và các môn thể thao Việt Nam","ch":"Thể Thao 247",
     "videos":["3d2ded4e-81ef-4cee-90b4-5dc7526e324c","a0bfebb7-d6b4-48a7-90a3-8ea221808430"],"visibility":"PUBLIC"},
    # Việt Nam Du Ký
    {"title":"Hành Trình Tây Bắc","desc":"Khám phá vẻ đẹp vùng núi Tây Bắc","ch":"Việt Nam Du Ký",
     "videos":["185c9749-b90c-4f9d-a420-3b0016954c59","c76e4540-82ac-4db5-b2e6-b066078d0030"],"visibility":"PUBLIC"},
    {"title":"Đà Lạt & Những Điểm Đến Miền Nam","desc":"Du lịch Đà Lạt và các tỉnh miền Nam","ch":"Việt Nam Du Ký",
     "videos":["1b45b837-f674-445a-9e25-e0eaf4eb12b0"],"visibility":"PUBLIC"},
    # Game On
    {"title":"Game Việt Nam Hay Nhất 2024","desc":"Khám phá các tựa game Việt Nam đáng chú ý","ch":"Game On",
     "videos":["6f2dcf41-7b4d-456e-b8e0-23a80e5920df"],"visibility":"PUBLIC"},
    {"title":"Minecraft & Sandbox Games","desc":"Sáng tạo không giới hạn với Minecraft","ch":"Game On",
     "videos":["f6bf3c0f-3b0f-483a-90d8-5a2dec587ae0","38b73dc2-c3f0-4b06-8b28-c2007022013f"],"visibility":"PUBLIC"},
    {"title":"MOBA & Competitive Gaming","desc":"Liên Minh Huyền Thoại và các game đấu trí","ch":"Game On",
     "videos":["b38e269f-ad44-439a-9dc5-70a811923f26"],"visibility":"PUBLIC"},
    # Xemi Giải Trí
    {"title":"Video Hài Hước Động Vật","desc":"Những khoảnh khắc siêu hài của thú cưng","ch":"Xemi Giải Trí",
     "videos":["47889267-7e75-4ae7-97b8-9c4ff1389340"],"visibility":"PUBLIC"},
    {"title":"Hoạt Hình Vui Nhộn","desc":"Larva, Red & Yellow và các hoạt hình hài hước","ch":"Xemi Giải Trí",
     "videos":["6fda55b1-4587-41d6-b1e8-e38bf1f0867e","a0b513b5-a3e5-4ffd-8fe5-d46d236960b1"],"visibility":"PUBLIC"},
    {"title":"Mukbang & Food Challenge","desc":"Những thử thách ăn uống thú vị nhất","ch":"Xemi Giải Trí",
     "videos":["cbca632c-5fbb-417e-9610-8d7af09c997b"],"visibility":"PUBLIC"},
    # Mỗi ngày 1%
    {"title":"Phương Pháp Học Tập Hiệu Quả","desc":"Các kỹ thuật học tập được khoa học chứng minh","ch":"Mỗi ngày 1%",
     "videos":["18d49241-7090-425f-963a-c9c9d15f2216","7fc9fa0f-e739-4d01-a1c8-6e7819afee83","07d32144-0a92-4d9d-9097-7b8711915726"],"visibility":"PUBLIC"},
    {"title":"Tâm Lý Học Thành Công","desc":"Hiểu về tâm lý để phát triển bản thân","ch":"Mỗi ngày 1%",
     "videos":["7bfedd18-5c65-4a87-8421-ad89e0ee7374"],"visibility":"PUBLIC"},
    # Jason Zhao
    {"title":"Cuộc Sống Tại Canada","desc":"Vlog hàng ngày về cuộc sống tại Canada","ch":"Jason Zhao",
     "videos":["aeeb6e2d-4e09-4364-a4da-41b90f605790","1f971df8-31c4-4546-9d84-1bee005a65e4"],"visibility":"PUBLIC"},
    {"title":"Làm YouTube & Sáng Tạo Nội Dung","desc":"Hành trình làm YouTube và chia sẻ kinh nghiệm","ch":"Jason Zhao",
     "videos":["d08e0165-0559-4394-8184-8f36b05f3df5","44f80bda-0d71-4ac8-97cd-b8cbf3293f25"],"visibility":"PUBLIC"},
]

# Comments mở rộng
EXTRA_COMMENTS = {
    "TechViet": [
        "Kênh tech hay nhất tiếng Việt, không có đối thủ!",
        "Cảm ơn bạn đã review chi tiết, đang cân nhắc mua đây",
        "MacBook M3 pin trâu thật, dùng cả ngày không hết",
        "Bao giờ review gaming laptop mid-range vậy?",
        "Setup của bạn chill quá, inspire mình làm theo luôn",
        "Giải thích rõ ràng, dễ hiểu hơn nhiều kênh khác",
        "Mình đang xài M1 Air, có nên lên M3 không nhỉ?",
    ],
    "Bếp Việt": [
        "Nấu thử phở rồi, gia đình khen hết lời! ❤️",
        "Cà phê trứng mà pha đúng cách thì ngon thật",
        "Bún chả Hà Nội ăn lần đầu là ghiền luôn",
        "Công thức nước dùng phở này chuẩn quá, bookmark lại",
        "Xem video xong đói bụng không ngăn được 😋",
        "Bánh mì tự làm mà giòn vậy là tuyệt vời rồi",
    ],
    "Xemi Music": [
        "Playlist này mình nghe cả tháng không chán",
        "Lofi + mưa = combo học bài hoàn hảo 🌧️",
        "Âm thanh mix đỉnh quá, tai nghe gì mà hay vậy?",
        "Neo-soul lofi lần đầu nghe mà nghiện luôn rồi",
        "Loop playlist này cả ngày đi làm mà không biết chán",
    ],
    "Thể Thao 247": [
        "Man City bị cầm hòa bởi Bournemouth, sốc thật!",
        "VBA đang lên tầm quá, xem hấp dẫn không kém NBA",
        "Crystal Palace vào chung kết, ai ngờ đâu 🔥",
        "Bình luận viên hôm nay căng thẳng cả trận",
        "Điểm tin bóng đá update nhanh, mình follow ngay",
    ],
    "Việt Nam Du Ký": [
        "Hà Giang mùa tam giác mạch đẹp mê hồn",
        "Chợ đêm Đà Lạt ăn xong muốn quay lại ngay",
        "Sapa nhìn đẹp vậy, sang năm nhất định đi",
        "Quay film đẹp quá, màu sắc tự nhiên hoàn toàn",
        "Video du lịch thực tế, không sáo rỗng như nhiều kênh khác",
    ],
    "Game On": [
        "Thần Trùng Việt Nam xứng đáng được chú ý hơn!",
        "Infinity Kingdom này mình chơi rồi, nghiền thật",
        "Ngày đầu chơi Minecraft ai cũng bị gà như vậy 😂",
        "LMHT vẫn đỉnh, hater là do không biết chơi thôi",
        "Mong kênh review thêm indie game Việt Nam",
    ],
    "Xemi Giải Trí": [
        "Chó đen kia cute quá xíu, muốn ôm vào ngực 🐶",
        "Mukbang mà nhìn thôi đã muốn gọi mì cay ăn rồi",
        "Larva không bao giờ lỗi thời, xem từ nhỏ đến giờ vẫn cười",
        "Red Yellow mà gặp nhau tình huống nào cũng hài",
        "Giải trí nhẹ nhàng sau giờ làm, thích lắm",
    ],
    "Mỗi ngày 1%": [
        "Áp dụng Pomodoro theo video này, năng suất tăng rõ rệt",
        "7 thói quen này ai biết từ sớm thì đỡ hối hận sau",
        "Tại sao bỏ cuộc video giải thích hay quá, share cho bạn bè ngay",
        "Học Toán theo cách này không còn sợ nữa rồi!",
        "Kênh này đáng subscribe nhất, nội dung chất lượng cao",
    ],
    "Jason Zhao": [
        "Cuộc sống Canada tuyết nhiều vậy mà vẫn thấy thích",
        "Chinatown quay đẹp, cảm giác đang được đi cùng",
        "Vlog tự nhiên, không cố tình, mình thích style này",
        "Cảm ơn bạn chia sẻ hành trình làm YouTube, inspire lắm!",
        "Bắt đầu làm YouTube cũng muốn thử sau xem video này",
    ],
}

# ─── Helpers ───────────────────────────────────────────────────────────────────
def pg(db): return psycopg2.connect(host=PG_HOST,port=PG_PORT,user=PG_USER,password=PG_PASS,dbname=db)
def now(): return datetime.utcnow()
def rdt(d=30,e=0): return now()-timedelta(days=random.randint(e,d),hours=random.randint(0,23),minutes=random.randint(0,59))
def uid(): return str(uuid.uuid4())

# ─── 1. Tạo Users mới ──────────────────────────────────────────────────────────
def add_new_users():
    print("\n👥 Adding new viewer users...")
    conn_u = pg("user_db")
    conn_c = pg("channel_db")
    cu = conn_u.cursor()
    cc = conn_c.cursor()
    new_user_map = {}

    for u in NEW_VIEWERS:
        cu.execute("SELECT id FROM users WHERE username=%s OR email=%s",(u["username"],u["email"]))
        row = cu.fetchone()
        if row:
            new_user_map[u["username"]] = str(row[0])
            print(f"   ⏭ {u['username']} đã tồn tại")
            continue

        user_id = uid()
        created = rdt(60,30)
        cu.execute("""
            INSERT INTO users (id,created_at,updated_at,auth_provider,display_name,email,
                               email_verified,is_deleted,status,username,password_hash,gender)
            VALUES (%s,%s,%s,'LOCAL',%s,%s,true,false,'ACTIVE',%s,%s,%s)
        """,(user_id,created,created,u["display_name"],u["email"],u["username"],PWD_HASH,u["gender"]))
        # user_roles
        cu.execute("INSERT INTO user_roles (user_id,role) VALUES (%s,'USER')",(user_id,))
        new_user_map[u["username"]] = user_id

        # Tạo channel tương ứng
        ch_id = uid()
        cc.execute("""
            INSERT INTO channels (id,created_at,updated_at,channel_name,handle,subscriber_count,
                                  user_id,description,is_verified,total_views,video_count)
            VALUES (%s,%s,%s,%s,%s,0,%s,%s,false,0,0)
        """,(ch_id,created,created,u["display_name"],"@"+u["username"],user_id,
             "Kênh cá nhân của "+u["display_name"]))
        CHANNELS[u["display_name"]] = ch_id
        print(f"   ✅ Tạo user + channel: {u['username']}")

    conn_u.commit(); conn_c.commit()
    cu.close(); cc.close(); conn_u.close(); conn_c.close()
    return new_user_map

# ─── 2. Subscriptions mới cho viewers mới ──────────────────────────────────────
def add_new_subscriptions(new_users):
    print("\n📺 Adding subscriptions for new users...")
    conn = pg("channel_db")
    cur = conn.cursor()

    # Sở thích của từng viewer mới
    prefs = {
        "tuananh99":  ["TechViet","Game On","Thể Thao 247","Mỗi ngày 1%"],
        "linhchi":    ["Xemi Music","Bếp Việt","Xemi Giải Trí","Jason Zhao"],
        "minh_tuyen": ["Mỗi ngày 1%","Xemi Music","Bếp Việt","Việt Nam Du Ký"],
        "bachviet":   ["TechViet","Game On","Thể Thao 247"],
        "tramy":      ["Bếp Việt","Xemi Giải Trí","Việt Nam Du Ký","Xemi Music"],
        "hoanglong":  ["Thể Thao 247","Game On","TechViet","Jason Zhao"],
        "ngocbao":    ["Xemi Music","Bếp Việt","Mỗi ngày 1%","Jason Zhao"],
        "khoitran":   ["Game On","Thể Thao 247","TechViet","Xemi Giải Trí"],
    }
    inserted = 0
    for username, user_id in new_users.items():
        for ch_name in prefs.get(username, []):
            ch_id = CHANNELS.get(ch_name)
            if not ch_id: continue
            cur.execute("SELECT 1 FROM subscriptions WHERE user_id=%s AND channel_id=%s",(user_id,ch_id))
            if cur.fetchone(): continue
            cur.execute("""
                INSERT INTO subscriptions (id,created_at,updated_at,bell_enabled,user_id,channel_id)
                VALUES (%s,%s,%s,true,%s,%s)
            """,(uid(),rdt(20,1),rdt(20,1),user_id,ch_id))
            inserted += 1

    conn.commit(); cur.close(); conn.close()
    print(f"   ✅ {inserted} new subscriptions added")

# ─── 3. Playlists ──────────────────────────────────────────────────────────────
def add_playlists():
    print("\n📋 Creating playlists...")
    conn = pg("channel_db")
    cur = conn.cursor()
    pl_count = 0
    pv_count = 0

    for pl in PLAYLISTS_DEF:
        ch_id = CHANNELS.get(pl["ch"])
        if not ch_id: continue

        # Check tồn tại
        cur.execute("SELECT id FROM playlists WHERE channel_id=%s AND title=%s",(ch_id,pl["title"]))
        row = cur.fetchone()
        if row:
            pl_id = str(row[0])
        else:
            pl_id = uid()
            created = rdt(25,3)
            cur.execute("""
                INSERT INTO playlists (id,created_at,updated_at,description,title,video_count,visibility,channel_id)
                VALUES (%s,%s,%s,%s,%s,%s,%s,%s)
            """,(pl_id,created,created,pl.get("desc",""),pl["title"],len(pl["videos"]),pl["visibility"],ch_id))
            pl_count += 1

        # Playlist videos
        for pos, vid_id in enumerate(pl["videos"]):
            cur.execute("SELECT 1 FROM playlist_videos WHERE playlist_id=%s AND video_id=%s",(pl_id,vid_id))
            if not cur.fetchone():
                added = rdt(20,1)
                added_tz = added.replace(tzinfo=timezone.utc)
                cur.execute("""
                    INSERT INTO playlist_videos (playlist_id,video_id,added_at,position)
                    VALUES (%s,%s,%s,%s)
                """,(pl_id,vid_id,added_tz,pos+1))
                pv_count += 1

    conn.commit(); cur.close(); conn.close()
    print(f"   ✅ {pl_count} playlists, {pv_count} video-playlist links created")

# ─── 4. Boost view counts & video_views ────────────────────────────────────────
def boost_views():
    print("\n👁 Boosting view counts and adding video_views...")
    conn_r = pg("reaction_db")
    conn_v = pg("video_db")
    cur_r = conn_r.cursor()
    cur_v = conn_v.cursor()

    # Sinh IP ngẫu nhiên (giả lập anonymous views)
    def rand_ip():
        return f"{random.randint(1,254)}.{random.randint(0,255)}.{random.randint(0,255)}.{random.randint(1,254)}"

    total_views = 0
    for vid in VIDEOS:
        vid_id = vid["id"]
        hot = vid["hot"]
        # View count thực tế: 200 - 3000 tuỳ độ hot
        target_views = int(random.uniform(200, 3000) * hot)

        # Lấy view_count hiện tại
        cur_v.execute("SELECT view_count FROM videos WHERE id=%s",(vid_id,))
        row = cur_v.fetchone()
        current = row[0] if row and row[0] else 0

        # Thêm video_views records (anonymous + user)
        n_new = max(0, target_views - current)
        n_records = min(n_new, 200)  # tối đa 200 records / video để không quá nặng

        for _ in range(n_records):
            watched = rdt(30,0)
            cur_r.execute("""
                INSERT INTO video_views (id,created_at,updated_at,ip_address,user_id,video_id,watched_at)
                VALUES (%s,%s,%s,%s,NULL,%s,%s)
            """,(uid(),watched,watched,rand_ip(),vid_id,watched))
            total_views += 1

        # Update view_count trực tiếp
        cur_v.execute("UPDATE videos SET view_count=%s WHERE id=%s",(target_views,vid_id))

    conn_r.commit(); conn_v.commit()
    cur_r.close(); conn_r.close(); cur_v.close(); conn_v.close()
    print(f"   ✅ {total_views} video_views records added, view_counts updated to 200-3000 range")

# ─── 5. Thêm reactions phong phú ───────────────────────────────────────────────
def add_more_reactions(new_users):
    print("\n👍 Adding more reactions from new users...")
    conn_r = pg("reaction_db")
    conn_v = pg("video_db")
    cur_r = conn_r.cursor()
    cur_v = conn_v.cursor()

    all_users = {**EXISTING_USERS, **new_users}
    prefs_new = {
        "tuananh99":  ["TechViet","Game On","Thể Thao 247"],
        "linhchi":    ["Xemi Music","Bếp Việt","Xemi Giải Trí"],
        "minh_tuyen": ["Mỗi ngày 1%","Xemi Music"],
        "bachviet":   ["TechViet","Game On"],
        "tramy":      ["Bếp Việt","Xemi Giải Trí","Việt Nam Du Ký"],
        "hoanglong":  ["Thể Thao 247","Game On"],
        "ngocbao":    ["Xemi Music","Bếp Việt","Mỗi ngày 1%"],
        "khoitran":   ["Game On","Thể Thao 247","TechViet"],
    }

    inserted = 0
    like_delta = {v["id"]: 0 for v in VIDEOS}
    dislike_delta = {v["id"]: 0 for v in VIDEOS}

    # New users react
    for username, user_id in new_users.items():
        preferred = prefs_new.get(username, [])
        n = int(len(VIDEOS) * random.uniform(0.6, 0.85))
        sampled = random.sample(VIDEOS, n)
        for vid in sampled:
            vid_id = vid["id"]
            cur_r.execute("SELECT 1 FROM video_reactions WHERE user_id=%s AND video_id=%s",(user_id,vid_id))
            if cur_r.fetchone(): continue
            reaction = "LIKE" if random.random() < (0.88 if vid["ch"] in preferred else 0.65) else "DISLIKE"
            cur_r.execute("""
                INSERT INTO video_reactions (id,created_at,updated_at,reaction,user_id,video_id)
                VALUES (%s,%s,%s,%s,%s,%s)
            """,(uid(),rdt(25,0),rdt(25,0),reaction,user_id,vid_id))
            if reaction=="LIKE": like_delta[vid_id]+=1
            else: dislike_delta[vid_id]+=1
            inserted+=1

    conn_r.commit()

    # Boost like/dislike counts (thêm số ảo từ anonymous viewers)
    for vid in VIDEOS:
        vid_id = vid["id"]
        hot = vid["hot"]
        cur_v.execute("SELECT like_count, dislike_count FROM videos WHERE id=%s",(vid_id,))
        row = cur_v.fetchone()
        cur_lc = (row[0] or 0) + like_delta[vid_id]
        cur_dc = (row[1] or 0) + dislike_delta[vid_id]
        # Thêm số anonymous likes (tỷ lệ hot)
        anon_likes = int(random.uniform(50, 500) * hot)
        anon_dislikes = int(anon_likes * random.uniform(0.02, 0.08))
        cur_v.execute("UPDATE videos SET like_count=%s, dislike_count=%s WHERE id=%s",
                      (cur_lc+anon_likes, cur_dc+anon_dislikes, vid_id))

    conn_v.commit()
    cur_r.close(); conn_r.close(); cur_v.close(); conn_v.close()
    print(f"   ✅ {inserted} new user reactions + anonymous like counts boosted")

# ─── 6. Thêm watch_history phong phú ───────────────────────────────────────────
def add_more_watch_history(new_users):
    print("\n📜 Adding watch history for new users...")
    conn_r = pg("reaction_db")
    cur_r = conn_r.cursor()
    inserted = 0

    for username, user_id in new_users.items():
        n = int(len(VIDEOS) * random.uniform(0.6, 0.85))
        sampled = random.sample(VIDEOS, n)
        for vid in sampled:
            vid_id = vid["id"]
            cur_r.execute("SELECT 1 FROM watch_history WHERE user_id=%s AND video_id=%s",(user_id,vid_id))
            if cur_r.fetchone(): continue
            pct = random.randint(20,100)
            total_dur = random.randint(60,600)
            watch_dur = int(total_dur*pct/100)
            watched = rdt(25,0)
            cur_r.execute("""
                INSERT INTO watch_history (id,created_at,updated_at,last_position,total_duration,
                    user_id,video_id,watch_duration,watch_percent,watched_at)
                VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
                ON CONFLICT (user_id,video_id) DO UPDATE
                SET watch_percent=GREATEST(watch_history.watch_percent,EXCLUDED.watch_percent),
                    updated_at=EXCLUDED.updated_at,watched_at=EXCLUDED.watched_at
            """,(uid(),watched,watched,watch_dur,total_dur,user_id,vid_id,watch_dur,pct,watched))
            inserted+=1

    conn_r.commit(); cur_r.close(); conn_r.close()
    print(f"   ✅ {inserted} watch history records added")

# ─── 7. Thêm watch_later ────────────────────────────────────────────────────────
def add_more_watch_later(new_users):
    print("\n🔖 Adding watch later for new users...")
    conn = pg("reaction_db")
    cur = conn.cursor()
    inserted = 0
    for username, user_id in new_users.items():
        n = random.randint(4,9)
        sampled = random.sample(VIDEOS, n)
        for vid in sampled:
            vid_id = vid["id"]
            cur.execute("SELECT 1 FROM watch_later WHERE user_id=%s AND video_id=%s",(user_id,vid_id))
            if cur.fetchone(): continue
            created = rdt(15,0)
            cur.execute("""
                INSERT INTO watch_later (id,created_at,updated_at,added_at,user_id,video_id)
                VALUES (%s,%s,%s,%s,%s,%s) ON CONFLICT (user_id,video_id) DO NOTHING
            """,(uid(),created,created,created,user_id,vid_id))
            inserted+=1
    conn.commit(); cur.close(); conn.close()
    print(f"   ✅ {inserted} watch later records added")

# ─── 8. Thêm comments phong phú ────────────────────────────────────────────────
def add_more_comments(new_users):
    print("\n💬 Adding more comments...")
    client = MongoClient(MONGO_URI)
    db = client["comment_db"]
    col = db["comments"]

    all_users = {**EXISTING_USERS, **new_users}
    viewer_list = [
        "vietanh","quynhchi","minhquan","phuongthao","namkhanh","hathang",
        "jasonzhao","tuananh99","linhchi","minh_tuyen","bachviet","tramy","hoanglong","ngocbao","khoitran"
    ]
    inserted = 0

    for vid in VIDEOS:
        vid_id = vid["id"]
        ch = vid["ch"]
        pool = EXTRA_COMMENTS.get(ch, ["Video hay quá!","Cảm ơn!","Subscribe rồi nha 👍"])
        hot = vid["hot"]

        # Thêm 3-7 comments mới mỗi video (tuỳ hot)
        n_new = int(random.uniform(3, 7) * hot)
        users_to_comment = random.sample(viewer_list, min(n_new, len(viewer_list)))

        new_parent_ids = []
        for username in users_to_comment:
            user_id = all_users.get(username)
            if not user_id: continue
            text = random.choice(pool)
            created = rdt(20,0)
            cid = uid()
            if col.find_one({"_id": cid}): continue
            col.insert_one({
                "_id": cid,
                "videoId": vid_id,
                "channelId": vid_id,
                "userId": user_id,
                "userDisplayName": username,
                "content": text,
                "likeCount": random.randint(0,40),
                "replyCount": 0,
                "parentId": None,
                "isEdited": False,
                "isDeleted": False,
                "createdAt": created,
                "updatedAt": created,
            })
            new_parent_ids.append(cid)
            inserted += 1

        # Thêm replies vào 1-2 comments mới
        reply_texts = [
            "Mình cũng nghĩ vậy! 😄",
            "Chuẩn luôn bạn ơi!",
            "Haha mình cũng y chang 😂",
            "Đồng ý 100%!",
            "Bạn nói đúng quá đi thôi 👏",
            "Cảm ơn bạn đã chia sẻ!",
        ]
        if new_parent_ids:
            for pid in random.sample(new_parent_ids, min(2, len(new_parent_ids))):
                n_replies = random.randint(1,3)
                reply_users = random.sample(viewer_list, min(n_replies, len(viewer_list)))
                for ru in reply_users:
                    ru_id = all_users.get(ru)
                    if not ru_id: continue
                    created = rdt(18,0)
                    rid = uid()
                    col.insert_one({
                        "_id": rid,
                        "videoId": vid_id,
                        "channelId": vid_id,
                        "userId": ru_id,
                        "userDisplayName": ru,
                        "content": random.choice(reply_texts),
                        "likeCount": random.randint(0,10),
                        "replyCount": 0,
                        "parentId": pid,
                        "isEdited": False,
                        "isDeleted": False,
                        "createdAt": created,
                        "updatedAt": created,
                    })
                    col.update_one({"_id": pid}, {"$inc": {"replyCount": 1}})
                    inserted += 1

    client.close()
    print(f"   ✅ {inserted} new comments/replies added")

# ─── 9. Cập nhật subscriber_count ──────────────────────────────────────────────
def update_subscriber_counts():
    print("\n🔢 Updating subscriber counts...")
    conn = pg("channel_db")
    cur = conn.cursor()
    cur.execute("""
        UPDATE channels SET subscriber_count = (
            SELECT COUNT(*) FROM subscriptions WHERE subscriptions.channel_id = channels.id
        )
    """)
    conn.commit()
    cur.execute("SELECT channel_name, subscriber_count FROM channels WHERE subscriber_count > 0 ORDER BY subscriber_count DESC")
    for name, count in cur.fetchall():
        bar = "█" * min(count, 25)
        print(f"   {name:18s}: {count:3d} {bar}")
    cur.close(); conn.close()

# ─── 10. Tổng kết số liệu ───────────────────────────────────────────────────────
def print_summary():
    print("\n📊 Tổng kết dữ liệu sau khi seed:")
    conn_u = pg("user_db")
    conn_c = pg("channel_db")
    conn_v = pg("video_db")
    conn_r = pg("reaction_db")

    cu = conn_u.cursor()
    cc = conn_c.cursor()
    cv = conn_v.cursor()
    cr = conn_r.cursor()

    cu.execute("SELECT COUNT(*) FROM users"); print(f"   👥 Users:          {cu.fetchone()[0]}")
    cc.execute("SELECT COUNT(*) FROM channels"); print(f"   📺 Channels:       {cc.fetchone()[0]}")
    cv.execute("SELECT COUNT(*) FROM videos WHERE status='READY'"); print(f"   🎬 Videos (READY): {cv.fetchone()[0]}")
    cc.execute("SELECT COUNT(*) FROM subscriptions"); print(f"   🔔 Subscriptions:  {cc.fetchone()[0]}")
    cc.execute("SELECT COUNT(*) FROM playlists"); print(f"   📋 Playlists:      {cc.fetchone()[0]}")
    cr.execute("SELECT COUNT(*) FROM video_reactions"); print(f"   👍 Reactions:      {cr.fetchone()[0]}")
    cr.execute("SELECT COUNT(*) FROM video_views"); print(f"   👁 Video Views:    {cr.fetchone()[0]}")
    cr.execute("SELECT COUNT(*) FROM watch_history"); print(f"   📜 Watch History:  {cr.fetchone()[0]}")
    cr.execute("SELECT COUNT(*) FROM watch_later"); print(f"   🔖 Watch Later:    {cr.fetchone()[0]}")
    cv.execute("SELECT SUM(view_count) FROM videos WHERE status='READY'"); print(f"   📈 Total Views:    {cv.fetchone()[0]}")

    for c in [cu,cc,cv,cr]: c.close()
    for c in [conn_u,conn_c,conn_v,conn_r]: c.close()

# ─── Main ───────────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    print("="*60)
    print("🚀 Xemi Extended Data Seeder")
    print("="*60)

    new_users = {}
    try:
        new_users = add_new_users()
    except Exception as e:
        print(f"   ❌ Users error: {e}")

    try:
        add_new_subscriptions(new_users)
    except Exception as e:
        print(f"   ❌ Subscriptions error: {e}")

    try:
        add_playlists()
    except Exception as e:
        print(f"   ❌ Playlists error: {e}")

    try:
        boost_views()
    except Exception as e:
        print(f"   ❌ Views error: {e}")

    try:
        add_more_reactions(new_users)
    except Exception as e:
        print(f"   ❌ Reactions error: {e}")

    try:
        add_more_watch_history(new_users)
    except Exception as e:
        print(f"   ❌ Watch history error: {e}")

    try:
        add_more_watch_later(new_users)
    except Exception as e:
        print(f"   ❌ Watch later error: {e}")

    try:
        add_more_comments(new_users)
    except Exception as e:
        print(f"   ❌ Comments error: {e}")

    try:
        update_subscriber_counts()
    except Exception as e:
        print(f"   ❌ Subscriber count error: {e}")

    try:
        print_summary()
    except Exception as e:
        print(f"   ❌ Summary error: {e}")

    print("\n" + "="*60)
    print("✅ Extended seeding hoàn tất!")
    print("="*60)
