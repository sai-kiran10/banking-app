# backend/main.py
from fastapi import FastAPI
from database import Base,engine
from models import account, transaction
from routers import account as account_router
from fastapi.middleware.cors import CORSMiddleware

# Create tables on startup
account.Base.metadata.create_all(bind=engine)
transaction.Base.metadata.create_all(bind=engine)

app = FastAPI()

#app.include_router(account_router.router)
app.include_router(account_router.router, prefix="/accounts", tags=["accounts"])

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {"message": "Welcome to Online Banking System"}
