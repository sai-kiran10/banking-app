from pydantic import BaseModel, EmailStr
from typing import Optional

class AccountCreate(BaseModel):
    name: str
    email: EmailStr

class AccountInfo(BaseModel):
    id: int
    name: str
    email: EmailStr
    balance: float

    class Config:
        from_attributes = True  # For Pydantic v2 compatibility warning you saw earlier


class TransactionRequest(BaseModel):
    account_id: int
    amount: float

class TransferRequest(BaseModel):
    from_account_id: int
    to_account_id: int
    amount: float
