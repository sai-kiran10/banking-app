from fastapi import APIRouter, HTTPException, Depends, Body
from sqlalchemy.orm import Session
from sqlalchemy import func
from database import get_db
from models.account import Account
from models.transaction import Transaction
from schemas import AccountCreate, AccountInfo, TransactionRequest, TransferRequest
from pydantic import BaseModel

router = APIRouter()

# ------------------------
# Customer Login Model
# ------------------------
class LoginRequest(BaseModel):
    email: str

@router.post("/login/customer/")
def customer_login(data: LoginRequest, db: Session = Depends(get_db)):
    existing_account = db.query(Account).filter(Account.email == data.email, Account.status == "active").first()
    if not existing_account:
        raise HTTPException(status_code=404, detail="Customer not found")
    return {"message": "Login successful", "account_id": existing_account.id, "name": existing_account.name}

# ------------------------
# Create account
# ------------------------
@router.post("/create/", response_model=AccountInfo)
def create_account(account: AccountCreate, db: Session = Depends(get_db)):
    db_account = db.query(Account).filter(Account.email == account.email).first()
    if db_account:
        raise HTTPException(status_code=400, detail="Email already registered")
    new_acc = Account(name=account.name, email=account.email, balance=0.0, status="active")
    db.add(new_acc)
    db.commit()
    db.refresh(new_acc)
    return new_acc

# ------------------------
# Get account by ID
# ------------------------
@router.get("/{account_id}", response_model=AccountInfo)
def get_account(account_id: int, db: Session = Depends(get_db)):
    account = db.query(Account).filter(Account.id == account_id, Account.status == "active").first()
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    return account

# ------------------------
# Deposit money
# ------------------------
@router.post("/deposit/")
def deposit_money(req: TransactionRequest, db: Session = Depends(get_db)):
    account = db.query(Account).filter(Account.id == req.account_id, Account.status == "active").first()
    if not account:
        raise HTTPException(status_code=404, detail="Account not found or closed")
    account.balance += req.amount
    txn = Transaction(from_account_id=None, to_account_id=account.id, amount=req.amount, type="deposit")
    db.add(txn)
    db.commit()
    return {"message": "Deposit successful", "new_balance": account.balance}

# ------------------------
# Withdraw money
# ------------------------
@router.post("/withdraw/")
def withdraw_money(req: TransactionRequest, db: Session = Depends(get_db)):
    account = db.query(Account).filter(Account.id == req.account_id, Account.status == "active").first()
    if not account:
        raise HTTPException(status_code=404, detail="Account not found or closed")
    if account.balance < req.amount:
        raise HTTPException(status_code=400, detail="Insufficient funds")
    account.balance -= req.amount
    txn = Transaction(from_account_id=account.id, to_account_id=None, amount=req.amount, type="withdraw")
    db.add(txn)
    db.commit()
    return {"message": "Withdrawal successful", "new_balance": account.balance}

# ------------------------
# Get all transactions for an account
# ------------------------
@router.get("/{account_id}/transactions/")
def get_transactions(account_id: int, db: Session = Depends(get_db)):
    # allow viewing transactions for closed accounts as well
    txns = db.query(Transaction).filter(
        (Transaction.from_account_id == account_id) |
        (Transaction.to_account_id == account_id)
    ).order_by(Transaction.timestamp.desc()).all()
    return txns

# ------------------------
# Transfer money
# ------------------------
@router.post("/transfer/")
def transfer_money(req: TransferRequest, db: Session = Depends(get_db)):
    if req.from_account_id == req.to_account_id:
        raise HTTPException(status_code=400, detail="Cannot transfer to the same account")

    from_acc = db.query(Account).filter(Account.id == req.from_account_id, Account.status == "active").first()
    to_acc = db.query(Account).filter(Account.id == req.to_account_id, Account.status == "active").first()

    if not from_acc or not to_acc:
        raise HTTPException(status_code=404, detail="One or both accounts not found or closed")

    if from_acc.balance < req.amount:
        raise HTTPException(status_code=400, detail="Insufficient balance")

    from_acc.balance -= req.amount
    to_acc.balance += req.amount

    txn = Transaction(
        from_account_id=req.from_account_id,
        to_account_id=req.to_account_id,
        amount=req.amount,
        type="transfer"
    )
    db.add(txn)
    db.commit()
    return {"message": "Transfer successful", "from_balance": from_acc.balance, "to_balance": to_acc.balance}

# ------------------------
# List all accounts (only active)
# ------------------------
@router.get("/", response_model=list[AccountInfo])
def list_accounts(db: Session = Depends(get_db)):
    accounts = db.query(Account).filter(Account.status == "active").all()
    return accounts

# ------------------------
# Top spenders
# ------------------------
@router.get("/top-spenders/")
def top_spenders(limit: int = 5, db: Session = Depends(get_db)):
    results = (
        db.query(Account.name, func.sum(Transaction.amount).label("total_spent"))
        .join(Transaction, Account.id == Transaction.from_account_id)
        .filter(Transaction.type == "withdraw")
        .group_by(Account.id)
        .order_by(func.sum(Transaction.amount).desc())
        .limit(limit)
        .all()
    )
    return [{"name": r.name, "total_spent": r.total_spent} for r in results]

# ------------------------
# Merge accounts (source -> target)
# ------------------------
@router.post("/merge/")
def merge_accounts(
    source_account_id: int = Body(...),
    target_account_id: int = Body(...),
    db: Session = Depends(get_db)
):
    if source_account_id == target_account_id:
        raise HTTPException(status_code=400, detail="Cannot merge the same account.")

    source = db.query(Account).filter(Account.id == source_account_id, Account.status == "active").first()
    target = db.query(Account).filter(Account.id == target_account_id, Account.status == "active").first()

    if not source or not target:
        raise HTTPException(status_code=404, detail="One or both accounts not found or closed.")

    # Combine balances
    target.balance += source.balance

    # Transfer transactions
    txns = db.query(Transaction).filter(
        (Transaction.from_account_id == source_account_id) |
        (Transaction.to_account_id == source_account_id)
    ).all()

    for txn in txns:
        if txn.from_account_id == source_account_id:
            txn.from_account_id = target_account_id
        if txn.to_account_id == source_account_id:
            txn.to_account_id = target_account_id

    # Soft-delete the source account
    source.status = "closed"
    db.commit()

    return {"message": f"Account {source_account_id} merged into {target_account_id}."}

# ------------------------
# Close account (soft close)
# ------------------------
@router.post("/{account_id}/close/")
def close_account(account_id: int, db: Session = Depends(get_db)):
    account = db.query(Account).filter(Account.id == account_id, Account.status == "active").first()
    if not account:
        raise HTTPException(status_code=404, detail="Account not found or already closed")
    # optionally check balance == 0 or handle payout — here we'll allow closing only if balance is 0
    if account.balance != 0:
        raise HTTPException(status_code=400, detail="Account balance must be zero to close")
    account.status = "closed"
    db.commit()
    return {"message": f"Account {account_id} closed (soft-delete)."}
