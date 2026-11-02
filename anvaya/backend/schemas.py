from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional

class ExperimentConfig(BaseModel):
    alpha: float = Field(default=0.5, ge=0.01, le=50.0)
    rounds: int = Field(default=5, ge=1, le=50)
    aggregation: str = Field(default="fedavg")
    mu: float = Field(default=0.01)
    dp_enabled: bool = Field(default=False)
    noise_scale: float = Field(default=0.8)
    clip_norm: float = Field(default=1.0)
    poisoning_enabled: bool = Field(default=False)
    poisoned_client: int = Field(default=2, ge=0, le=4)
    poison_ratio: float = Field(default=0.8, ge=0.0, le=1.0)
    participation_rate: float = Field(default=1.0, ge=0.2, le=1.0)
    dropout_rate: float = Field(default=0.0, ge=0.0, le=0.8)
    target_accuracy: float = Field(default=0.75, ge=0.50, le=0.99)
    run_baselines: bool = Field(default=True)

class ForensicsResponse(BaseModel):
    clients: List[Dict[str, Any]]

class PartnerInquiryRequest(BaseModel):
    institution_name: str
    email: str
    phone: str
    
class DataReadinessReport(BaseModel):
    institution_id: str
    records_count: int
    missing_values: int
    schema_aligned: bool
    features_present: List[str]
    compatibility_score: float
    data_readiness: str
    warnings: List[str]

class BankTrainRequest(BaseModel):
    bank_id: str
    bank_name: str
    csv_data: str

class BankStatusResponse(BaseModel):
    trained_banks: List[str]
    pending_banks: List[str]
    global_accuracy: float
    global_f1: float
    global_precision: float
    global_recall: float
    total_samples: int
    last_updated: Optional[str]

class ContactForm(BaseModel):
    institution_name: str
    institution_type: str
    contact_email: str
    message: str