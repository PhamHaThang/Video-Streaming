#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
fix_comments_user.py
====================
Fix lại user object trong MongoDB comments:
- userId: lấy đúng từ field userId của document
- displayName: lấy từ Postgres (display_name đúng) theo userId
- avatarUrl: lấy từ Postgres
"""

import psycopg2
from pymongo import MongoClient, UpdateOne

PG_HOST, PG_PORT, PG_USER, PG_PASS = "localhost", 5432, "postgres", "postgres"
MONGO_URI = "mongodb://mongo_user:mongo_password@localhost:27017/?authSource=admin"

# Lấy user info từ Postgres
print("📊 Fetching user info from Postgres...")
conn = psycopg2.connect(host=PG_HOST, port=PG_PORT, user=PG_USER, password=PG_PASS, dbname="user_db")
cur = conn.cursor()
cur.execute("SELECT id::text, display_name, avatar_url FROM users")
user_map = {}
for uid, display_name, avatar_url in cur.fetchall():
    user_map[uid] = {"displayName": display_name or "Người dùng", "avatarUrl": avatar_url}
cur.close(); conn.close()
print(f"   {len(user_map)} users loaded")
for uid, info in list(user_map.items())[:3]:
    print(f"   {uid[:8]}... → {info['displayName']}")

# Connect MongoDB
client = MongoClient(MONGO_URI)
col = client["comment_db"]["comments"]

print("\n🔄 Fixing user objects in all comments...")
operations = []
fixed = 0
not_found = 0

for doc in col.find({}):
    doc_id = doc["_id"]
    user_id_str = str(doc.get("userId", "") or "")
    
    if user_id_str and user_id_str in user_map:
        info = user_map[user_id_str]
        user_obj = {
            "userId": user_id_str,
            "displayName": info["displayName"],
            "avatarUrl": info.get("avatarUrl"),
        }
        fixed += 1
    else:
        # Fallback: dùng userDisplayName nếu có
        fallback_name = doc.get("userDisplayName") or doc.get("user", {}).get("displayName") or "Người dùng"
        user_obj = {
            "userId": user_id_str or None,
            "displayName": fallback_name,
            "avatarUrl": None,
        }
        not_found += 1
    
    operations.append(UpdateOne(
        {"_id": doc_id},
        {"$set": {"user": user_obj}}
    ))
    
    if len(operations) >= 200:
        col.bulk_write(operations)
        operations = []

if operations:
    col.bulk_write(operations)

print(f"   ✅ Fixed with Postgres data: {fixed}")
print(f"   ⚠ Using fallback (userId not found): {not_found}")

# Verify
print("\n✅ Verification - Top commenters:")
pipeline = [
    {"$match": {"parentId": None, "isDeleted": False}},
    {"$group": {"_id": "$user.displayName", "count": {"$sum": 1}}},
    {"$sort": {"count": -1}},
    {"$limit": 12}
]
for row in col.aggregate(pipeline):
    name = row['_id'] or '?'
    print(f"   {name:20s}: {row['count']:3d} comments")

print("\n   Sample document after fix:")
sample = col.find_one({"parentId": None, "isDeleted": False})
if sample:
    u = sample.get("user", {})
    print(f"   userId: {sample.get('userId')}")
    print(f"   user.userId: {u.get('userId')}")
    print(f"   user.displayName: {u.get('displayName')}")
    print(f"   user.avatarUrl: {str(u.get('avatarUrl') or 'null')[:60]}")

client.close()
print("\n✅ Fix hoàn tất!")
