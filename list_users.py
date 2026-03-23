from pymongo import MongoClient
import os

client = MongoClient("mongodb://localhost:27017")
db = client["faceid_app"]
users_col = db["users"]

print("Listing all user IDs matching 'Nilay' or all users if few:")
users = list(users_col.find())
for u in users:
    print(f"- '{u.get('name')}' ID: '{u.get('user_id')}'")

user_id_to_check = "9fed2cfd-467d-acd1-646797f1ccaf"
exists = users_col.find_one({"user_id": user_id_to_check})
print(f"Direct check for '{user_id_to_check}': {'Found' if exists else 'Not Found'}")
