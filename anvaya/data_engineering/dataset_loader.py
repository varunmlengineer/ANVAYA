import pandas as pd
import torch
from torch.utils.data import Dataset
from backend.database import get_db

class ClinicalDataset(Dataset):
    """
    Standard PyTorch Dataset that holds tensors in RAM, 
    populated dynamically from MongoDB instead of local disk files.
    """
    def __init__(self, X, y):
        self.X = X
        self.y = y

    def __len__(self):
        return len(self.X)

    def __getitem__(self, idx):
        return self.X[idx], self.y[idx]

def load_or_generate_clinical_dataset():
    """
    Pulls the clinical dataset dynamically from MongoDB.
    Fulfills the zero-disk server requirement (no local CSV files read on server).
    """
    db = get_db()
    collection = db["clinical_records"]
    
    # Query all records from MongoDB, excluding the internal MongoDB '_id' field
    cursor = collection.find({}, {"_id": 0})
    df = pd.DataFrame(list(cursor))
    
    if df.empty:
        raise ValueError(
            "MongoDB collection 'clinical_records' is empty! "
            "Ensure your database is seeded with initial records."
        )
    
    # Automatically identify target column (supports 'target' or the last column)
    target_col = "default payment next month" if "default payment next month" in df.columns else (
        "target" if "target" in df.columns else df.columns[-1]
    )
    
    # Convert DataFrame columns into PyTorch tensors
    y = torch.tensor(df[target_col].values, dtype=torch.long)
    X = torch.tensor(df.drop(target_col, axis=1).values, dtype=torch.float32)
    
    # Split into 80% train and 20% test datasets
    split_idx = int(len(X) * 0.8)
    train_ds = ClinicalDataset(X[:split_idx], y[:split_idx])
    test_ds = ClinicalDataset(X[split_idx:], y[split_idx:])
    
    return train_ds, test_ds, None