// login.js
// - Employee: accept any input -> go to employee.html
// - Customer: check that email exists by calling GET /accounts/, then go to customer.html
// Backend base:
const API_BASE = "http://127.0.0.1:8000";

document.getElementById("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const role = document.getElementById("role").value;
  const email = document.getElementById("email").value.trim();
  const msg = document.getElementById("msg");
  msg.textContent = "";

  if (!email) {
    msg.textContent = "Please enter an email.";
    return;
  }

  if (role === "employee") {
    sessionStorage.setItem("role", "employee");
    sessionStorage.setItem("email", email);
    window.location.href = "employee.html";
    return;
  }

  // Customer: verify email exists
  try {
    const res = await fetch(`${API_BASE}/accounts/`);
    if (!res.ok) {
      msg.textContent = "Could not reach backend (check server).";
      return;
    }
    const accounts = await res.json();
    const account = accounts.find(a => a.email && a.email.toLowerCase() === email.toLowerCase());
    if (!account) {
      msg.textContent = "Account not found. Please ask an employee to create the account.";
      return;
    }

    sessionStorage.setItem("role", "customer");
    sessionStorage.setItem("accountId", account.id);
    sessionStorage.setItem("email", account.email);
    sessionStorage.setItem("name", account.name || "");
    window.location.href = "customer.html";
  } catch (err) {
    console.error(err);
    msg.textContent = "Network error while verifying account.";
  }
});
