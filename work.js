const API_BASE = "http://localhost:6789/api";

// -------------------- MOCK DATA --------------------
const MOCK_DATA = {
  dashboard: {
    balance: 0,
    totalExpense: 0,
    healthStatus: "🟢",
  },
  categories: [
    { name: "Food" },
    { name: "Rent" },
    { name: "Transport" },
    { name: "Entertainment" },
    { name: "Health" },
  ],
  transactions: [],
  expenses: []
};

// Helper: Fetch with Mock Fallback
async function fetchWithMock(url, mockKey) {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error("API Error");
    return await res.json();
  } catch (e) {
    console.warn(`API failed for ${url}, using mock data.`);
    return MOCK_DATA[mockKey] || [];
  }
}


// -------------------- VIEW SWITCHING --------------------
function switchView(viewName) {
  document.getElementById("view-dashboard").classList.add("hidden-view");
  document.getElementById("view-transactions").classList.add("hidden-view");
  document.getElementById("view-analytics").classList.add("hidden-view");

  document.getElementById("view-" + viewName).classList.remove("hidden-view");

  document
    .querySelectorAll(".nav-link")
    .forEach((el) => el.classList.remove("active"));
  document.getElementById("nav-" + viewName).classList.add("active");

  if (viewName === 'analytics') {
    loadCategoryChart();
  }
}

// -------------------- MODAL --------------------
function openModal() {
  document.getElementById("expense-modal").style.display = "flex";
}

function closeModal() {
  document.getElementById("expense-modal").style.display = "none";
  document.getElementById("input-amt").value = "";
  document.getElementById("input-note").value = "";
}
function openIncomeModal() {
  document.getElementById("income-modal").style.display = "flex";
}

function closeIncomeModal() {
  document.getElementById("income-modal").style.display = "none";
  document.getElementById("income-amt").value = "";
  document.getElementById("income-cat").value = "";
}

async function saveIncome() {
  const amount = parseFloat(document.getElementById("income-amt").value);
  const source = document.getElementById("income-cat").value;

  if (!amount || !source) {
    return alert("Enter valid income details");
  }

  try {
    const response = await fetch(`${API_BASE}/income`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: amount,
        source: source,
        date: new Date().toISOString().split('T')[0] // YYYY-MM-DD
      })
    });

    if (response.ok) {
      closeIncomeModal();
      loadDashboard();
      loadExpenses();
    } else {
      const errorText = await response.text();
      console.error("Save Income failed:", errorText);
      alert("Failed to save income: " + errorText);
    }
  } catch (error) {
    console.error("Network error while saving income:", error);
    alert("Connection error: Could not reach the backend server. Make sure it's running on port 6789.");
  }
}

// -------------------- DASHBOARD --------------------
function loadDashboard() {
  fetchWithMock(`${API_BASE}/dashboard/summary`, 'dashboard')
    .then((d) => {
      // Use logical default values if backend returns null/undefined
      const balance = d.balance || 0;
      const income = d.totalIncome || 0;
      const expense = d.totalExpense || 0;
      const allowance = d.dailyAllowance || 0;
      const health = d.healthStatus || "--";
      const savings = d.savingsRate || 0;

      document.getElementById("val-balance").innerText = `₹${balance.toFixed(0)}`;
      document.getElementById("val-income").innerText = `₹${income.toFixed(0)}`;
      document.getElementById("val-expense").innerText = `₹${expense.toFixed(0)}`;
      document.getElementById("val-allowance").innerText = `₹${allowance.toFixed(0)}`;
      document.getElementById("val-health").innerText = health;
      document.getElementById("val-savings").innerText = `${savings}% Saved`;
    });
}

// -------------------- CATEGORIES --------------------
function loadCategories() {
  fetchWithMock(`${API_BASE}/categories`, 'categories')
    .then((categories) => {
      const select = document.getElementById("input-cat");
      select.innerHTML = "";

      categories.forEach((c) => {
        const opt = document.createElement("option");
        opt.value = c.name; // IMPORTANT: categoryName
        opt.textContent = c.name;
        select.appendChild(opt);
      });
    });
}

// -------------------- ADD EXPENSE --------------------
async function saveExpense() {
  const amount = parseFloat(document.getElementById("input-amt").value);
  const categoryId = document.getElementById("input-cat").value;

  if (!amount || amount <= 0) {
    return alert("Enter a valid amount");
  }

  try {
    const note = document.getElementById("input-note").value;
    const response = await fetch(`${API_BASE}/expense`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: amount,
        categoryId: categoryId,
        note: note || "Expense added via UI",
        date: new Date().toISOString().split('T')[0]
      })
    });

    if (response.ok) {
      closeModal();
      loadDashboard();
      loadExpenses();
      loadCategoryChart();
    } else {
      const errorText = await response.text();
      console.error("Save Expense failed:", errorText);
      alert("Failed to save expense: " + errorText);
    }
  } catch (error) {
    console.error("Network error while saving expense:", error);
    alert("Connection error: Could not reach the backend server. Make sure it's running on port 6789.");
  }
}

// -------------------- TRANSACTIONS --------------------
function loadExpenses() {
  fetchWithMock(`${API_BASE}/transactions`, 'transactions')
    .then((expenses) => {
      const log = document.getElementById("transaction-log");

      if (!expenses.length) {
        log.innerHTML = "No transactions yet.";
        return;
      }

      log.innerHTML = expenses
        .map((e) => {
          const dateObj = new Date(e.date);
          const formattedDate = dateObj.toLocaleDateString(); // Only date, no time

          // Determine label: source for income, categoryName for expense
          const label = e.type === "INCOME" ? e.source : e.categoryName;
          // All categories green as requested
          const labelClass = "bg-green-100 text-green-700";
          const amountClass = e.type === "INCOME" ? "text-green-600" : "text-red-500";
          const prefix = e.type === "INCOME" ? "+" : "-";

          return `
          <div class="flex justify-between items-center border-b py-2">
            <div>
              <div class="flex items-center">
                <span class="px-2 py-1 text-xs rounded ${labelClass} mr-2">
                  ${label || "Other"}
                </span>
                ${e.note ? `<span class="text-xs text-gray-500 italic truncate max-w-[150px]">${e.note}</span>` : ""}
              </div>
              <div class="text-xs text-gray-400">${formattedDate}</div>
            </div>
            <span class="font-semibold ${amountClass}">${prefix}₹${e.amount}</span>
          </div>
        `;
        })
        .join("");
    });
}
let chart;

function loadCategoryChart() {
  fetchWithMock(`${API_BASE}/expenses/by-category`, 'categoryData')
    .then((data) => {
      const labels = Object.keys(data);
      const values = Object.values(data);

      if (chart) chart.destroy();

      const ctx = document.getElementById("categoryChart");
      if (!ctx) return;

      chart = new Chart(ctx, {
        type: "doughnut",
        data: {
          labels: labels,
          datasets: [
            {
              data: values,
              backgroundColor: [
                "#4f46e5", "#10b981", "#f59e0b", "#ef4444", "#3b82f6", "#8b5cf6"
              ]
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'bottom'
            }
          }
        }
      });
    });
}

// -------------------- INIT --------------------
document.addEventListener("DOMContentLoaded", () => {
  loadDashboard();
  loadCategories();
  loadExpenses();
});