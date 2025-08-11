const API_BASE = "http://127.0.0.1:8000";

(function init() {
  const role = sessionStorage.getItem("role");
  if (role !== "customer") {
    window.location.href = "index.html";
    return;
  }
  const accountId = sessionStorage.getItem("accountId");
  const email = sessionStorage.getItem("email");
  const name = sessionStorage.getItem("name") || "Customer";

  document.getElementById("customerName").textContent = name;
  document.getElementById("accId").textContent = accountId || "-";
  document.getElementById("accEmail").textContent = email || "-";

  const balanceSpan = document.getElementById("accBalance");
  const formContainer = document.getElementById("formContainer");
  const messageDiv = document.getElementById("message");

  async function loadBalance() {
    try {
      const res = await fetch(`${API_BASE}/accounts/${accountId}`);
      if (!res.ok) throw new Error("Failed to load account");
      const acc = await res.json();
      balanceSpan.textContent = Number(acc.balance).toFixed(2);
    } catch (err) {
      console.error(err);
      balanceSpan.textContent = "error";
      messageDiv.textContent = err.message;
    }
  }

  loadBalance();

  function clearUI() {
    formContainer.innerHTML = "";
    messageDiv.textContent = "";
  }

  // Deposit form and logic
  function showDepositForm() {
    clearUI();
    formContainer.innerHTML = `
      <h3 class="text-lg font-semibold mb-2">Deposit Money</h3>
      <input id="depositAmount" type="number" step="0.01" min="0.01" placeholder="Amount" class="border p-2 rounded w-40" />
      <button id="depositSubmit" class="ml-2 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">Deposit</button>
    `;

    document.getElementById("depositSubmit").onclick = async () => {
      const amount = parseFloat(document.getElementById("depositAmount").value);
      if (isNaN(amount) || amount <= 0) {
        messageDiv.textContent = "Enter a valid amount";
        return;
      }
      try {
        const res = await fetch(`${API_BASE}/accounts/deposit/`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ account_id: parseInt(accountId), amount }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Deposit failed");
        messageDiv.textContent = data.message;
        await loadBalance();
        clearUI();
      } catch (err) {
        messageDiv.textContent = err.message;
      }
    };
  }

  // Withdraw form and logic
  function showWithdrawForm() {
    clearUI();
    formContainer.innerHTML = `
      <h3 class="text-lg font-semibold mb-2">Withdraw Money</h3>
      <input id="withdrawAmount" type="number" step="0.01" min="0.01" placeholder="Amount" class="border p-2 rounded w-40" />
      <button id="withdrawSubmit" class="ml-2 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700">Withdraw</button>
    `;

    document.getElementById("withdrawSubmit").onclick = async () => {
      const amount = parseFloat(document.getElementById("withdrawAmount").value);
      if (isNaN(amount) || amount <= 0) {
        messageDiv.textContent = "Enter a valid amount";
        return;
      }
      try {
        const res = await fetch(`${API_BASE}/accounts/withdraw/`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ account_id: parseInt(accountId), amount }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Withdrawal failed");
        messageDiv.textContent = data.message;
        await loadBalance();
        clearUI();
      } catch (err) {
        messageDiv.textContent = err.message;
      }
    };
  }

  // Transfer form and logic
  function showTransferForm() {
    clearUI();
    formContainer.innerHTML = `
      <h3 class="text-lg font-semibold mb-2">Transfer Money</h3>
      <input id="transferToId" type="number" min="1" placeholder="Recipient Account ID" class="border p-2 rounded w-48" />
      <input id="transferAmount" type="number" step="0.01" min="0.01" placeholder="Amount" class="border p-2 rounded w-40 ml-2" />
      <button id="transferSubmit" class="ml-2 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700">Transfer</button>
    `;

    document.getElementById("transferSubmit").onclick = async () => {
      const toId = parseInt(document.getElementById("transferToId").value);
      const amount = parseFloat(document.getElementById("transferAmount").value);

      if (isNaN(toId) || toId <= 0) {
        messageDiv.textContent = "Enter valid recipient account ID";
        return;
      }
      if (isNaN(amount) || amount <= 0) {
        messageDiv.textContent = "Enter valid amount";
        return;
      }
      if (toId === parseInt(accountId)) {
        messageDiv.textContent = "Cannot transfer to your own account";
        return;
      }

      try {
        const res = await fetch(`${API_BASE}/accounts/transfer/`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ from_account_id: parseInt(accountId), to_account_id: toId, amount }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Transfer failed");
        messageDiv.textContent = data.message;
        await loadBalance();
        clearUI();
      } catch (err) {
        messageDiv.textContent = err.message;
      }
    };
  }

  // Transfer history display
  function showTransferHistory() {
    clearUI();
    formContainer.innerHTML = `<h3 class="text-lg font-semibold mb-2">Transfer History</h3><ul id="historyList" class="list-disc pl-5 max-h-48 overflow-y-auto"></ul>`;
    const historyList = document.getElementById("historyList");

    fetch(`${API_BASE}/accounts/${accountId}/transactions/`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load transactions");
        return res.json();
      })
      .then((txns) => {
        if (!Array.isArray(txns) || txns.length === 0) {
          historyList.innerHTML = "<li>No transactions found.</li>";
          return;
        }
        txns.forEach((txn) => {
          let text = `[${new Date(txn.timestamp).toLocaleString()}] `;
          text += txn.type.charAt(0).toUpperCase() + txn.type.slice(1) + ": ";
          if (txn.type === "transfer") {
            if (txn.from_account_id === parseInt(accountId)) {
              text += `Sent $${txn.amount.toFixed(2)} to Account #${txn.to_account_id}`;
            } else {
              text += `Received $${txn.amount.toFixed(2)} from Account #${txn.from_account_id}`;
            }
          } else if (txn.type === "deposit") {
            text += `Deposited $${txn.amount.toFixed(2)}`;
          } else if (txn.type === "withdraw") {
            text += `Withdrew $${txn.amount.toFixed(2)}`;
          }
          const li = document.createElement("li");
          li.textContent = text;
          historyList.appendChild(li);
        });
      })
      .catch((err) => {
        console.error(err);
        historyList.innerHTML = "<li>Error loading transactions.</li>";
      });
    if (tx.type === "merge") {
    row.innerHTML = `<td colspan="3">${tx.description}</td>`;
    } else {
      row.innerHTML = `
        <td>${tx.type}</td>
        <td>${tx.amount}</td>
        <td>${tx.description || "-"}</td>
      `;
    }
  }

  // Button event listeners for actions
  document.getElementById("depositBtn").addEventListener("click", showDepositForm);
  document.getElementById("withdrawBtn").addEventListener("click", showWithdrawForm);
  document.getElementById("transferBtn").addEventListener("click", showTransferForm);
  document.getElementById("historyBtn").addEventListener("click", showTransferHistory);

  // Logout button
  document.getElementById("logoutBtn").addEventListener("click", () => {
    sessionStorage.clear();
    window.location.href = "index.html";
  });
})();
