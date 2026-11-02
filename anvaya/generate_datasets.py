import pandas as pd
import numpy as np
import os

# Fixed path for your specific OneDrive Desktop
desktop_path = r"C:\Users\rinad\OneDrive\Desktop"

# 1. Bank Loan Default Dataset (13 features + 1 target)
np.random.seed(42)
n_samples = 1000
bank_data = pd.DataFrame({
    "credit_score": np.random.randint(300, 850, n_samples),
    "income": np.random.randint(30000, 150000, n_samples),
    "debt_to_income": np.random.uniform(0.1, 0.6, n_samples),
    "loan_amount": np.random.randint(5000, 50000, n_samples),
    "employment_length": np.random.randint(0, 40, n_samples),
    "credit_utilization": np.random.uniform(0.1, 0.9, n_samples),
    "missed_payments_12m": np.random.randint(0, 5, n_samples),
    "recent_inquiries": np.random.randint(0, 5, n_samples),
    "existing_accounts": np.random.randint(2, 15, n_samples),
    "savings_balance": np.random.randint(0, 50000, n_samples),
    "age": np.random.randint(18, 70, n_samples),
    "home_ownership": np.random.randint(0, 2, n_samples),
    "loan_term": np.random.choice([36, 60], n_samples),
    "target": np.random.choice([0, 1], n_samples, p=[0.75, 0.25]) # 1 = Default
})

bank_file = os.path.join(desktop_path, "bank_loan_default.csv")
bank_data.to_csv(bank_file, index=False)

# 2. University Student Dropout Dataset (13 features + 1 target)
uni_data = pd.DataFrame({
    "high_school_gpa": np.random.uniform(2.0, 4.0, n_samples),
    "first_sem_gpa": np.random.uniform(1.5, 4.0, n_samples),
    "attendance_rate": np.random.uniform(0.5, 1.0, n_samples),
    "library_swipes": np.random.randint(0, 100, n_samples),
    "late_assignments": np.random.randint(0, 15, n_samples),
    "financial_aid_pct": np.random.uniform(0.0, 1.0, n_samples),
    "commute_distance": np.random.randint(1, 50, n_samples),
    "extracurriculars": np.random.randint(0, 5, n_samples),
    "parent_education": np.random.randint(1, 4, n_samples),
    "credits_attempted": np.random.randint(12, 18, n_samples),
    "online_login_freq": np.random.randint(10, 100, n_samples),
    "tutor_sessions": np.random.randint(0, 10, n_samples),
    "age": np.random.randint(17, 30, n_samples),
    "target": np.random.choice([0, 1], n_samples, p=[0.8, 0.2]) # 1 = Dropout
})

uni_file = os.path.join(desktop_path, "university_student_dropout.csv")
uni_data.to_csv(uni_file, index=False)

print(f"Success! The datasets have been generated OUTSIDE the project folder here:\n1. {bank_file}\n2. {uni_file}")