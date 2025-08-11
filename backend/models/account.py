from sqlalchemy import Column, Integer, String, Float
from database import Base
from sqlalchemy.sql import func
from sqlalchemy import DateTime

class Account(Base):
    __tablename__ = "accounts"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(100), unique=True, index=True, nullable=False)
    balance = Column(Float, default=0.0)
    status = Column(String, default="active")
    created_at = Column(DateTime, server_default=func.now())