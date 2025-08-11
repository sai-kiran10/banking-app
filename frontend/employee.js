// employee.js (updated with Close Account)
const API_BASE = "http://127.0.0.1:8000";

(function init() {
  const role = sessionStorage.getItem("role");
  if (role !== "employee") {
    window.location.href = "index.html";
    return;
  }
  document.getElementById("empEmail").textContent = sessionStorage.getItem("email") || "";

  const createForm = document.getElementById("createForm");
  const createMsg = document.getElementById("createMsg");
  const searchInput = document.getElementById("searchInput");
  const accountsList = document.getElementById("accountsList");
  const accountsMsg = document.getElementById("accountsMsg");
  const selectedContainer = document.getElementById("selectedContainer");
  const actionArea = document.getElementById("actionArea");
  const actionForm = document.getElementById("actionForm");
  const actionMsg = document.getElementById("actionMsg");
  const logoutBtn = document.getElementById("logoutBtn");

  let accountsCache = [];
  let selectedAccount = null;

  createForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    createMsg.textContent = "";
    const name = document.getElementById("c_name").value.trim();
    const email = document.getElementById("c_email").value.trim();
    if (!name || !email) {
      createMsg.style.color = "red";
      createMsg.textContent = "Name and email required.";
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/accounts/create/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email }),
      });
      const data = await res.json();
      if (!res.ok) {
        createMsg.style.color = "red";
        createMsg.textContent = data.detail || "Error creating account";
        return;
      }
      createMsg.style.color = "green";
      createMsg.textContent = `Account created. ID: ${data.id}`;
      createForm.reset();
      await loadAccounts();
    } catch (err) {
      console.error(err);
      createMsg.style.color = "red";
      createMsg.textContent = "Network error";
    }
  });

  async function loadAccounts() {
    accountsMsg.textContent = "";
    try {
      const res = await fetch(`${API_BASE}/accounts/`);
      if (!res.ok) throw new Error("Failed to load accounts");
      accountsCache = await res.json();
      renderAccounts(accountsCache);
    } catch (err) {
      console.error(err);
      accountsMsg.textContent = "Could not load accounts.";
      accountsList.innerHTML = "";
    }
  }

  function renderAccounts(list) {
    if (!Array.isArray(list) || list.length === 0) {
      accountsList.innerHTML = "<div class='text-sm text-gray-600'>No accounts found.</div>";
      return;
    }
    accountsList.innerHTML = "";
    list.forEach(acc => {
      const row = document.createElement("div");
      row.className = "p-2 border rounded flex justify-between items-center";
      row.innerHTML = `
        <div>
          <div class="font-medium">#${acc.id} — ${escapeHtml(acc.name || "(no name)")}</div>
          <div class="text-sm text-gray-600">${escapeHtml(acc.email || "")} · Balance: $${Number(acc.balance).toFixed(2)}</div>
        </div>
        <div>
          <button class="selectBtn px-3 py-1 bg-blue-600 text-white rounded mr-2" data-id="${acc.id}">Select</button>
        </div>
      `;
      accountsList.appendChild(row);
    });

    accountsList.querySelectorAll(".selectBtn").forEach(btn => {
      btn.addEventListener("click", async (e) => {
        const id = parseInt(e.currentTarget.dataset.id);
        await selectAccount(id);
      });
    });
  }

  searchInput.addEventListener("input", () => {
    const q = searchInput.value.trim().toLowerCase();
    if (!q) return renderAccounts(accountsCache);
    const filtered = accountsCache.filter(a =>
      (a.name || "").toLowerCase().includes(q) || (a.email || "").toLowerCase().includes(q) || String(a.id) === q
    );
    renderAccounts(filtered);
  });

  async function selectAccount(id) {
    actionMsg.textContent = "";
    try {
      const res = await fetch(`${API_BASE}/accounts/${id}`);
      if (!res.ok) throw new Error("Account not found");
      selectedAccount = await res.json();
      sessionStorage.setItem("selectedAccountId", selectedAccount.id);
      renderSelected();
    } catch (err) {
      console.error(err);
      actionMsg.style.color = "red";
      actionMsg.textContent = "Failed to load selected account.";
    }
  }

  function renderSelected() {
    if (!selectedAccount) {
      selectedContainer.innerHTML = `<p class="text-sm text-gray-600">No account selected</p>`;
      actionArea.classList.add("hidden");
      return;
    }
    selectedContainer.innerHTML = `
      <div class="text-sm text-gray-700"><strong>#${selectedAccount.id}</strong> — ${escapeHtml(selectedAccount.name || "(no name)")}</div>
      <div class="text-sm text-gray-600">${escapeHtml(selectedAccount.email || "")}</div>
      <div class="mt-2 text-lg font-semibold">Balance: $<span id="selectedBalance">${Number(selectedAccount.balance).toFixed(2)}</span></div>
      <div class="text-xs text-gray-500">Status: <strong>${escapeHtml(selectedAccount.status || "active")}</strong></div>
    `;
    actionArea.classList.remove("hidden");
    actionForm.innerHTML = "";
    actionMsg.textContent = "";
  }

function renderSelected() {
  if (!selectedAccount) {
    selectedContainer.innerHTML = `<p class="text-sm text-gray-600">No account selected</p>`;
    actionArea.classList.add("hidden");
    const oldBtn = document.getElementById("empCloseBtnVisible");
    if (oldBtn) oldBtn.remove();
    return;
  }
  selectedContainer.innerHTML = `
    <div class="text-sm text-gray-700"><strong>#${selectedAccount.id}</strong> — ${escapeHtml(selectedAccount.name || "(no name)")}</div>
    <div class="text-sm text-gray-600">${escapeHtml(selectedAccount.email || "")}</div>
    <div class="mt-2 text-lg font-semibold">Balance: $<span id="selectedBalance">${Number(selectedAccount.balance).toFixed(2)}</span></div>
    <div class="text-xs text-gray-500">Status: <strong>${escapeHtml(selectedAccount.status || "active")}</strong></div>
  `;
  actionArea.classList.remove("hidden");

  // Clear previous action form and message
  actionForm.innerHTML = "";
  actionMsg.textContent = "";

  // Append or show Close Account button inside actionArea (or create it if not present)
  let closeBtn = document.getElementById("empCloseBtnVisible");
  if (!closeBtn) {
    closeBtn = document.createElement("button");
    closeBtn.id = "empCloseBtnVisible";
    closeBtn.className = "px-3 py-1 ml-2 bg-red-700 text-white rounded";
    closeBtn.textContent = "Close Account";
    closeBtn.onclick = () => showCloseUI();
    // Append inside actionArea
    actionArea.appendChild(closeBtn);
  }
}

  function showDepositUI() {
    actionForm.innerHTML = `
      <div class="space-y-2">
        <input id="empDepositAmount" type="number" step="0.01" min="0.01" placeholder="Amount" class="w-full p-2 border rounded" />
        <div class="flex gap-2">
          <button id="empDepositSubmit" class="px-3 py-1 bg-blue-600 text-white rounded">Deposit</button>
          <button id="empCancel" class="px-3 py-1 bg-gray-300 rounded">Cancel</button>
        </div>
      </div>
    `;
    document.getElementById("empCancel").onclick = () => { actionForm.innerHTML = ""; actionMsg.textContent = ""; };
    document.getElementById("empDepositSubmit").onclick = async () => {
      const amt = parseFloat(document.getElementById("empDepositAmount").value);
      if (isNaN(amt) || amt <= 0) { actionMsg.style.color = "red"; actionMsg.textContent = "Enter valid amount"; return; }
      try {
        const res = await fetch(`${API_BASE}/accounts/deposit/`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ account_id: selectedAccount.id, amount: amt }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Deposit failed");
        actionMsg.style.color = "green";
        actionMsg.textContent = data.message;
        await refreshAfterAction();
        actionForm.innerHTML = "";
      } catch (err) {
        actionMsg.style.color = "red";
        actionMsg.textContent = err.message;
      }
    };
  }

  function showWithdrawUI() {
    actionForm.innerHTML = `
      <div class="space-y-2">
        <input id="empWithdrawAmount" type="number" step="0.01" min="0.01" placeholder="Amount" class="w-full p-2 border rounded" />
        <div class="flex gap-2">
          <button id="empWithdrawSubmit" class="px-3 py-1 bg-red-600 text-white rounded">Withdraw</button>
          <button id="empCancel2" class="px-3 py-1 bg-gray-300 rounded">Cancel</button>
        </div>
      </div>
    `;
    document.getElementById("empCancel2").onclick = () => { actionForm.innerHTML = ""; actionMsg.textContent = ""; };
    document.getElementById("empWithdrawSubmit").onclick = async () => {
      const amt = parseFloat(document.getElementById("empWithdrawAmount").value);
      if (isNaN(amt) || amt <= 0) { actionMsg.style.color = "red"; actionMsg.textContent = "Enter valid amount"; return; }
      try {
        const res = await fetch(`${API_BASE}/accounts/withdraw/`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ account_id: selectedAccount.id, amount: amt }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Withdrawal failed");
        actionMsg.style.color = "green";
        actionMsg.textContent = data.message;
        await refreshAfterAction();
        actionForm.innerHTML = "";
      } catch (err) {
        actionMsg.style.color = "red";
        actionMsg.textContent = err.message;
      }
    };
  }

  function showTransferUI() {
    actionForm.innerHTML = `
      <div class="space-y-2">
        <input id="empTransferTo" type="number" min="1" placeholder="Recipient Account ID" class="w-full p-2 border rounded" />
        <input id="empTransferAmount" type="number" step="0.01" min="0.01" placeholder="Amount" class="w-full p-2 border rounded" />
        <div class="flex gap-2">
          <button id="empTransferSubmit" class="px-3 py-1 bg-green-600 text-white rounded">Transfer</button>
          <button id="empCancel3" class="px-3 py-1 bg-gray-300 rounded">Cancel</button>
        </div>
      </div>
    `;
    document.getElementById("empCancel3").onclick = () => { actionForm.innerHTML = ""; actionMsg.textContent = ""; };
    document.getElementById("empTransferSubmit").onclick = async () => {
      const toId = parseInt(document.getElementById("empTransferTo").value);
      const amt = parseFloat(document.getElementById("empTransferAmount").value);
      if (isNaN(toId) || toId <= 0) { actionMsg.style.color = "red"; actionMsg.textContent = "Enter valid recipient ID"; return; }
      if (toId === selectedAccount.id) { actionMsg.style.color = "red"; actionMsg.textContent = "Cannot transfer to same account"; return; }
      if (isNaN(amt) || amt <= 0) { actionMsg.style.color = "red"; actionMsg.textContent = "Enter valid amount"; return; }
      try {
        const res = await fetch(`${API_BASE}/accounts/transfer/`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ from_account_id: selectedAccount.id, to_account_id: toId, amount: amt }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Transfer failed");
        actionMsg.style.color = "green";
        actionMsg.textContent = data.message;
        await refreshAfterAction();
        actionForm.innerHTML = "";
      } catch (err) {
        actionMsg.style.color = "red";
        actionMsg.textContent = err.message;
      }
    };
  }

  function showMergeUI() {
    actionForm.innerHTML = `
      <div class="space-y-2">
        <div class="text-sm text-gray-700">Merge THIS account into another:</div>
        <input id="empMergeTarget" type="number" min="1" placeholder="Target Account ID" class="w-full p-2 border rounded" />
        <div class="flex gap-2">
          <button id="empMergeSubmit" class="px-3 py-1 bg-yellow-600 text-white rounded">Merge</button>
          <button id="empCancel4" class="px-3 py-1 bg-gray-300 rounded">Cancel</button>
        </div>
      </div>
    `;
    document.getElementById("empCancel4").onclick = () => { actionForm.innerHTML = ""; actionMsg.textContent = ""; };
    document.getElementById("empMergeSubmit").onclick = async () => {
      const targetId = parseInt(document.getElementById("empMergeTarget").value);
      if (isNaN(targetId) || targetId <= 0) { actionMsg.style.color = "red"; actionMsg.textContent = "Enter valid target ID"; return; }
      if (targetId === selectedAccount.id) { actionMsg.style.color = "red"; actionMsg.textContent = "Cannot merge same account"; return; }
      try {
        const res = await fetch(`${API_BASE}/accounts/merge/`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ source_account_id: selectedAccount.id, target_account_id: targetId }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Merge failed");
        actionMsg.style.color = "green";
        actionMsg.textContent = data.message;
        selectedAccount = null;
        sessionStorage.removeItem("selectedAccountId");
        await refreshAfterAction();
        actionForm.innerHTML = "";
        renderSelected();
      } catch (err) {
        actionMsg.style.color = "red";
        actionMsg.textContent = err.message;
      }
    };
  }

  async function refreshAfterAction() {
  await loadAccounts();
  if (selectedAccount) {
    try {
      const res = await fetch(`${API_BASE}/accounts/${selectedAccount.id}`);
      if (res.ok) {
        selectedAccount = await res.json();
        const balanceEl = document.getElementById("selectedBalance");
        if (balanceEl) balanceEl.textContent = Number(selectedAccount.balance).toFixed(2);
      } else {
        selectedAccount = null;
        sessionStorage.removeItem("selectedAccountId");
        renderSelected();
      }
    } catch (err) {
      console.error(err);
    }
  }
}


  // NEW: Close account UI & handler
  function showCloseUI() {
    actionForm.innerHTML = `
      <div class="space-y-2">
        <div class="text-sm text-red-700">Closing an account permanently marks it closed (soft). Balance must be zero.</div>
        <div class="flex gap-2">
          <button id="empCloseSubmit" class="px-3 py-1 bg-red-700 text-white rounded">Close Account</button>
          <button id="empCloseCancel" class="px-3 py-1 bg-gray-300 rounded">Cancel</button>
        </div>
      </div>
    `;
    document.getElementById("empCloseCancel").onclick = () => { actionForm.innerHTML = ""; actionMsg.textContent = ""; };
    document.getElementById("empCloseSubmit").onclick = async () => {
      if (!selectedAccount) { actionMsg.style.color = "red"; actionMsg.textContent = "No account selected"; return; }
      // confirmation
      const ok = confirm(`Close account #${selectedAccount.id}? Balance must be zero. This will mark the account as closed.`);
      if (!ok) return;
      try {
        const res = await fetch(`${API_BASE}/accounts/${selectedAccount.id}/close/`, {
          method: "POST",
          headers: { "Content-Type": "application/json" }
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Close failed");
        actionMsg.style.color = "green";
        actionMsg.textContent = data.message;
        // account is closed -> refresh and deselect
        selectedAccount = null;
        sessionStorage.removeItem("selectedAccountId");
        await refreshAfterAction();
        actionForm.innerHTML = "";
        renderSelected();
      } catch (err) {
        actionMsg.style.color = "red";
        actionMsg.textContent = err.message;
      }
    };
  }

  function showHistoryUI() {
    actionForm.innerHTML = `<div><h4 class="font-semibold mb-2">Transactions</h4><ul id="empHistoryList" class="list-disc pl-5 max-h-48 overflow-y-auto"></ul><div class="mt-2"><button id="empHistoryClose" class="px-3 py-1 bg-gray-300 rounded">Close</button></div></div>`;
    const list = document.getElementById("empHistoryList");
    document.getElementById("empHistoryClose").onclick = () => { actionForm.innerHTML = ""; };

    fetch(`${API_BASE}/accounts/${selectedAccount.id}/transactions/`)
      .then(res => {
        if (!res.ok) throw new Error("Failed to load transactions");
        return res.json();
      })
      .then(txns => {
        if (!Array.isArray(txns) || txns.length === 0) {
          list.innerHTML = "<li>No transactions found.</li>";
          return;
        }
        txns.forEach(txn => {
          const text = formatTxn(txn, selectedAccount.id);
          const li = document.createElement("li");
          li.textContent = text;
          list.appendChild(li);
        });
      })
      .catch(err => {
        console.error(err);
        list.innerHTML = "<li>Error loading transactions.</li>";
      });
  }

  document.getElementById("empDepositBtn").addEventListener("click", showDepositUI);
  document.getElementById("empWithdrawBtn").addEventListener("click", showWithdrawUI);
  document.getElementById("empTransferBtn").addEventListener("click", showTransferUI);
  document.getElementById("empMergeBtn").addEventListener("click", showMergeUI);
  document.getElementById("empHistoryBtn").addEventListener("click", showHistoryUI);

  // add Close Account control: you can wire to an existing UI area or reuse a button.
  // We'll add a small Close button to the action area by inserting it on renderSelected
  // But for simplicity, let's create a keyboard shortcut: when account selected, SHIFT+C opens close UI
  document.addEventListener("keydown", (e) => {
    if (e.shiftKey && e.key.toLowerCase() === "c" && selectedAccount) {
      showCloseUI();
    }
  });

  logoutBtn.addEventListener("click", () => {
    sessionStorage.clear();
    window.location.href = "index.html";
  });

  function escapeHtml(s) {
    if (!s) return "";
    return String(s).replace(/[&<>"']/g, (m) => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));
  }

  function formatTxn(txn, myId) {
    let text = `[${new Date(txn.timestamp).toLocaleString()}] `;
    text += txn.type.charAt(0).toUpperCase() + txn.type.slice(1) + ": ";
    if (txn.type === "transfer") {
      if (txn.from_account_id === myId) {
        text += `Sent $${txn.amount.toFixed(2)} to #${txn.to_account_id}`;
      } else {
        text += `Received $${txn.amount.toFixed(2)} from #${txn.from_account_id}`;
      }
    } else if (txn.type === "deposit") {
      text += `Deposited $${txn.amount.toFixed(2)}`;
    } else if (txn.type === "withdraw") {
      text += `Withdrew $${txn.amount.toFixed(2)}`;
    }
    return text;
  }

  (async () => {
    await loadAccounts();
    const prev = sessionStorage.getItem("selectedAccountId");
    if (prev) {
      try { await selectAccount(parseInt(prev)); } catch (e) { /* ignore */ }
    }
  })();

})();
