import pandas as pd
from pymongo import MongoClient

# 1. Connect to your MongoDB
client = MongoClient("mongodb+srv://Aryan_Student:Aryans183120c@studentprofile.uqb589o.mongodb.net/") # use your actual URI
db = client["anvaya_core"]
collection = db["clinical_records"]

# 2. Read your local CSV file one last time
df = pd.read_csv("datasets/clinical_heart_disease.csv")

# 3. Insert rows into MongoDB
collection.delete_many({}) # clears old docs if any
collection.insert_many(df.to_dict(orient="records"))

print(f"[SUCCESS] Uploaded {len(df)} rows to MongoDB 'clinical_records'!")