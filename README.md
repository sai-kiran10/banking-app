# Banking App

A simple banking system web application with frontend and backend components.  
Allows employees to create and manage accounts (deposit, withdraw, transfer funds, view transaction history, merge accounts, and close accounts).  
Allows customers to deposit, withdraw, transfer funds and view transaction history.

---

## Features

- Account creation and listing  
- Deposit, Withdraw, and Transfer money  
- Merge accounts  
- Soft-close accounts  
- View transaction history  
- Employee login and role-based access  

---

## Tech Stack

- Frontend: HTML, CSS, JavaScript  
- Backend: FastAPI, SQLAlchemy  
- Database: MySQL

---

## Getting Started

### Prerequisites

- Python 3.9+  
- Node.js and npm  
- Git  

---

### Backend Setup

1. Navigate to backend folder:  
```bash
cd backend
```
2. Create and activate a virtual environment (optional but recommended):
```bash
python -m venv venv
```
3. Run the below command based on OS:
```bash
venv\Scripts\activate # Windows 
source venv/bin/activate # macOS/Linux
```
4. Run the backend server:
```bash
uvicorn main:app --reload
```
---

### Frontend Setup
1. In another terminal, navigate to frontend folder:
```bash
cd ../frontend
```
2. Install dependencies:
```bash
npm install
```
3. Start the frontend development server:
```bash
npm start
```
Alternatively, open "**index.html**" directly in your browser.

---
### Usage
- Login as employee using your email to access employee dashboard
- Create new accounts, search and select accounts
- Perform deposits, withdrawals, and transfers on selected accounts
- Merge accounts by transferring all data from one to another
- Close accounts only when their balance is zero (soft close)
- View transaction history for any selected account
