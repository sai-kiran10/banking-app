from sqlalchemy import Column, Integer, String, DECIMAL, Enum, ForeignKey, TIMESTAMP
from sqlalchemy.orm import relationship
from database import Base
import enum

class TransactionType(enum.Enum):
    deposit = "deposit"
    withdraw = "withdraw"
    transfer = "transfer"

class Account(Base):
    __tablename__ = "accounts"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(100), unique=True, nullable=False)
    balance = Column(DECIMAL(10, 2), default=0.00)
    created_at = Column(TIMESTAMP)

    outgoing_transactions = relationship("Transaction", foreign_keys="[Transaction.from_account_id]")
    incoming_transactions = relationship("Transaction", foreign_keys="[Transaction.to_account_id]")

class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    from_account_id = Column(Integer, ForeignKey("accounts.id"))
    to_account_id = Column(Integer, ForeignKey("accounts.id"))
    amount = Column(DECIMAL(10, 2), nullable=False)
    transaction_type = Column(Enum(TransactionType), nullable=False)
    timestamp = Column(TIMESTAMP)
