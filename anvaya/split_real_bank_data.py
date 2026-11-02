import pandas as pd
import urllib.request
import ssl

print("Downloading the actual UCI Credit Card dataset...")

# Bypass SSL verification globally for this script
ssl._create_default_https_context = ssl._create_unverified_context
url = "https://huggingface.co/datasets/scikit-learn/credit-card-clients/resolve/main/UCI_Credit_Card.csv"
urllib.request.urlretrieve(url, "real_uci_data.csv")

# Load the real dataset
df = pd.read_csv("real_uci_data.csv")

# Shuffle the 30,000 real records randomly to ensure diverse data distributions
df = df.sample(frac=1, random_state=42).reset_index(drop=True)

# Split the 30,000 rows into 3 distinct, realistic portions for the 3 banks
hdfc_df = df.iloc[:10000]          # 10,000 records for HDFC
sbi_df = df.iloc[10000:22000]      # 12,000 records for SBI (highest volume)
axis_df = df.iloc[22000:]          # 8,000 records for Axis

# Save to the CSV files you will distribute to the 3 laptops
hdfc_df.to_csv("hdfc_real_data.csv", index=False)
sbi_df.to_csv("sbi_real_data.csv", index=False)
axis_df.to_csv("axis_real_data.csv", index=False)

print("Success! Created hdfc_real_data.csv, sbi_real_data.csv, and axis_real_data.csv using actual data.")