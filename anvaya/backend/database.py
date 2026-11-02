import os
from pymongo import MongoClient

# Use your MongoDB connection string (from MongoDB Atlas or localhost)
# You can also set this as an environment variable: MONGO_URI
MONGO_URI = os.getenv("MONGO_URI", "mongodb+srv://Aryan_Student:Aryans183120c@studentprofile.uqb589o.mongodb.net/")

client = MongoClient(MONGO_URI)
db = client["anvaya_core"]

def init_db():
    """
    Ensures the clinical records collection exists and seeds it 
    with initial data if empty, eliminating the need for a local CSV file on the server.
    """
    collection = db["clinical_records"]
    
    if collection.count_documents({}) == 0:
        print("[INFO] MongoDB 'clinical_records' collection is empty. Seeding initial data...")
        # If you have a one-time migration script or default dummy tabular rows, insert them here:
        # Example structure: 
        # sample_docs = [{"feature_1": 0.1, "feature_2": 0.5, ..., "target": 0}, ...]
        # collection.insert_many(sample_docs)
    else:
        print(f"[INFO] Connected to MongoDB. Found {collection.count_documents({})} records in clinical_records.")

def get_db():
    return db