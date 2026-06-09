#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
migrate_comments.py
===================
Migrate MongoDB comments từ flat structure sang nested user object
mà comment-service expect.

Trước: { userId, userDisplayName, ... }
Sau:   { user: { userId, displayName, avatarUrl }, ... }
"""

import psycopg2
from pymongo import MongoClient, UpdateOne

PG_HOST, PG_PORT, PG_USER, PG_PASS = "localhost", 5432, "postgres", "postgres"
MONGO_URI = "mongodb://mongo_user:mongo_password@localhost:27017/?authSource=admin"

# ─── Lấy user info từ Postgres ────────────────────────────────────────────────
print("📊 Fetching user info from Postgres...")
conn = psycopg2.connect(host=PG_HOST, port=PG_PORT, user=PG_USER, password=PG_PASS, dbname="user_db")
cur = conn.cursor()
cur.execute("SELECT id::text, display_name, avatar_url FROM users")
user_map = {}  # userId -> { displayName, avatarUrl }
for uid, display_name, avatar_url in cur.fetchall():
    user_map[uid] = {
        "displayName": display_name or "Người dùng",
        "avatarUrl": avatar_url or None,
    }
cur.close(); conn.close()
print(f"   Found {len(user_map)} users")

# ─── Connect MongoDB ───────────────────────────────────────────────────────────
client = MongoClient(MONGO_URI)
db = client["comment_db"]
col = db["comments"]

total = col.count_documents({})
print(f"\n📝 Total comments in MongoDB: {total}")

# ─── Check một số doc để hiểu cấu trúc ────────────────────────────────────────
sample = col.find_one({})
print(f"\n🔍 Sample document keys: {list(sample.keys()) if sample else 'none'}")

# ─── Migrate: thêm nested user object ─────────────────────────────────────────
print("\n🔄 Migrating comments to nested user structure...")

# Tìm tất cả docs có userId nhưng không có user object đúng cấu trúc
needs_migration = col.count_documents({
    "userId": {"$exists": True},
    "user.displayName": {"$exists": False}
})
print(f"   Documents needing migration: {needs_migration}")

if needs_migration == 0:
    # Check xem có đang dùng userDisplayName không
    flat_docs = col.count_documents({"userDisplayName": {"$exists": True}})
    print(f"   Documents with flat userDisplayName: {flat_docs}")

# Bulk update
batch_size = 200
processed = 0
updated = 0

cursor = col.find({}, batch_size=batch_size)
operations = []

for doc in cursor:
    doc_id = doc["_id"]
    user_id = doc.get("userId") or doc.get("user", {}).get("userId") if isinstance(doc.get("user"), dict) else None
    
    # Lấy thông tin user từ map
    user_info = user_map.get(str(user_id)) if user_id else None
    
    # Lấy displayName: ưu tiên từ Postgres, fallback sang userDisplayName
    display_name = (user_info or {}).get("displayName") or doc.get("userDisplayName") or "Người dùng"
    avatar_url = (user_info or {}).get("avatarUrl")
    
    # Build nested user object
    user_obj = {
        "userId": str(user_id) if user_id else None,
        "displayName": display_name,
        "avatarUrl": avatar_url,
    }
    
    # Kiểm tra nếu đã có đúng cấu trúc rồi thì bỏ qua
    existing_user = doc.get("user")
    if isinstance(existing_user, dict) and existing_user.get("displayName") and existing_user.get("displayName") != "Người dùng":
        processed += 1
        continue
    
    operations.append(UpdateOne(
        {"_id": doc_id},
        {"$set": {"user": user_obj}}
    ))
    
    if len(operations) >= batch_size:
        result = col.bulk_write(operations)
        updated += result.modified_count
        operations = []
    
    processed += 1

# Flush remaining
if operations:
    result = col.bulk_write(operations)
    updated += result.modified_count

print(f"   ✅ Processed: {processed}, Updated: {updated}")

# ─── Verify ───────────────────────────────────────────────────────────────────
print("\n✅ Verification:")
sample_fixed = col.find_one({"user.displayName": {"$exists": True}})
if sample_fixed:
    print(f"   Sample migrated doc:")
    print(f"     _id:            {sample_fixed['_id']}")
    print(f"     userId:         {sample_fixed.get('userId')}")
    print(f"     user.userId:    {sample_fixed.get('user', {}).get('userId')}")
    print(f"     user.displayName: {sample_fixed.get('user', {}).get('displayName')}")
    print(f"     user.avatarUrl:  {str(sample_fixed.get('user', {}).get('avatarUrl') or 'null')[:60]}")
    print(f"     content:        {sample_fixed.get('content','')[:60]}")

# Count có user.displayName hợp lệ
valid = col.count_documents({"user.displayName": {"$exists": True, "$ne": "Người dùng"}})
total_now = col.count_documents({})
print(f"\n   Total docs: {total_now}")
print(f"   With valid user.displayName: {valid}")
print(f"   Still showing 'Người dùng': {total_now - valid}")

# Show distribution of displayNames
print("\n   Top commenters by comment count:")
pipeline = [
    {"$match": {"parentId": None}},
    {"$group": {"_id": "$user.displayName", "count": {"$sum": 1}}},
    {"$sort": {"count": -1}},
    {"$limit": 10}
]
for row in col.aggregate(pipeline):
    print(f"     {row['_id'] or 'null':20s}: {row['count']} comments")

client.close()
print("\n✅ Migration hoàn tất!")
