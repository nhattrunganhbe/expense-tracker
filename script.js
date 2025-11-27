let expenses = [];
let chart = null;

// Set today's date as default
document.getElementById("date").valueAsDate = new Date();

// Load expenses from localStorage on page load
window.addEventListener("load", () => {
  const saved = localStorage.getItem("expenses");
  if (saved) {
    expenses = JSON.parse(saved);
    renderExpenses();
    updateTotal();
    updateChart();
  }
});

// Add expense
document.getElementById("expenseForm").addEventListener("submit", (e) => {
  e.preventDefault();

  const expense = {
    id: Date.now().toString(),
    description: document.getElementById("description").value,
    amount: parseFloat(document.getElementById("amount").value),
    category: document.getElementById("category").value,
    date: document.getElementById("date").value,
  };
  // đẩy data vào và sau này đẩy vào array

  expenses.push(expense);
  saveToLocalStorage();
  renderExpenses();
  updateTotal();
  updateChart();

  e.target.reset();
  document.getElementById("date").valueAsDate = new Date();
});

// Delete expense
function deleteExpense(id) {
  expenses = expenses.filter((e) => e.id !== id);
  saveToLocalStorage();
  renderExpenses();
  updateTotal();
  updateChart();
}

function filterByCategory(expenses, category) {
  if (category === "All") return expenses;
  return expenses.filter((e) => e.category === category);
}

function filterByDateRange(expenses, startDate, endDate) {
  if (startDate && endDate) {
    return expenses.filter((e) => e.date >= startDate && e.date <= endDate);
  }
  return expenses;
}

// Filter expenses
function getFilteredExpenses() {
  let filtered = expenses;

  const category = document.getElementById("filterCategory").value;
  filtered = filterByCategory(filtered, category);
  //   category là mấy cái như kiểu là food thì nó sẽ lọc ra những cái filtered.food

  const startDate = document.getElementById("startDate").value;
  const endDate = document.getElementById("endDate").value;
  filtered = filterByDateRange(filtered, startDate, endDate);
  //   filter.date >= startDate, filter.date <= endDate

  return filtered;

  //   trả về cái filter để dùng cho render
}

// Render expenses
function renderExpenses() {
  const list = document.getElementById("expenseList");
  const filtered = getFilteredExpenses();

  if (filtered.length === 0) {
    list.innerHTML = '<div class="empty-state">No expenses found</div>';
    return;
  }

  list.innerHTML = filtered
    .map(
      (expense) => `
                <div class="expense-item">
                    <div class="expense-info">
                        <div class="expense-description">
                            ${expense.description}
                            <span class="category-badge category-${expense.category.toLowerCase()}">${
        expense.category
      }</span>
                        </div>
                        <div class="expense-meta">${expense.date}</div>
                    </div>
                    <div class="expense-amount">₫${expense.amount.toLocaleString()}</div>
                    <button class="btn-danger" onclick="deleteExpense('${
                      expense.id
                    }')">Delete</button>
                </div>
            `
    )
    .join("");
}
// thêm vào innerHTML của list, duyệt từng phần tử trong filtered gán nó với expense, thêm expense description, thêm expense category thì phải điều chỉnh class để thay đổi css cho từng cái. Thêm date, thêm amount
// Update total

function getTotalAmount(expenses) {
  return expenses.reduce((sum, expense) => {
    return sum + expense.amount;
  }, 0);
}

function updateTotal() {
  const filtered = getFilteredExpenses();
  const total = getTotalAmount(filtered);
  document.getElementById(
    "totalAmount"
  ).textContent = `₫${total.toLocaleString()}`;
}
// reduce là loop qua cái array filtered.amount

// Update chart
function updateChart() {
  const filtered = getFilteredExpenses();
  const grouped = getChartData(filtered);

  const ctx = document.getElementById("expenseChart");

  if (chart) {
    chart.destroy();
  }

  if (grouped.labels.length === 0) {
    return;
  }

  chart = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: grouped.labels,
      datasets: [
        {
          data: grouped.data,
          backgroundColor: [
            "#667eea",
            "#764ba2",
            "#f093fb",
            "#4facfe",
            "#43e97b",
          ],
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          position: "bottom",
        },
      },
    },
  });
}

// Save to localStorage
function saveToLocalStorage() {
  localStorage.setItem("expenses", JSON.stringify(expenses));
}

// string hoá cái array để lưu vào local storage

// Export to JSON
function exportToJSON() {
  const json = JSON.stringify(expenses, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `expenses-${new Date().toISOString().split("T")[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

// Import from JSON
function handleFileUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function (e) {
    try {
      const imported = JSON.parse(e.target.result);

      if (!Array.isArray(imported)) {
        alert("Invalid format: must be an array");
        return;
      }

      imported.forEach((expense, index) => {
        if (
          !expense.id ||
          !expense.amount ||
          !expense.category ||
          !expense.date
        ) {
          throw new Error(`Expense ${index + 1}: missing required fields`);
        }
      });

      const proceed = confirm(
        `Import ${imported.length} expenses? This will replace current data.`
      );
      if (proceed) {
        expenses = imported;
        saveToLocalStorage();
        renderExpenses();
        updateTotal();
        updateChart();
        alert("Import successful!");
      }
    } catch (error) {
      alert("Import failed: " + error.message);
    }
  };
  reader.readAsText(file);
  event.target.value = "";
}

// Update on filter change
document.getElementById("filterCategory").addEventListener("change", () => {
  renderExpenses();
  updateTotal();
  updateChart();
});

document.getElementById("startDate").addEventListener("change", () => {
  renderExpenses();
  updateTotal();
  updateChart();
});

document.getElementById("endDate").addEventListener("change", () => {
  renderExpenses();
  updateTotal();
  updateChart();
});

function groupByCategory(expenses) {
  return expenses.reduce((groups, expense) => {
    // 1. Get category from current expense
    const cat = expense.category;

    // 2. Check if this category exists in groups object yet
    if (!groups[cat]) {
      groups[cat] = 0;
    }

    // 3. Add current expense's amount to this category
    groups[cat] += expense.amount;

    // 4. Return the groups object for next iteration
    return groups;
  }, {}); // 5. Initial value = empty object
}

function getChartData(expenses) {
  const grouped = groupByCategory(expenses);

  return {
    labels: Object.keys(grouped),
    data: Object.values(grouped),
  };
}

function groupByMonth(expenses) {
  return expenses.reduce((groups, expense) => {
    // 1. Extract month from expense.date (YYYY-MM format)
    const month = expense.date.slice(0, 7);

    // 2. Check if this month exists in groups yet
    if (!groups[month]) {
      groups[month] = 0;
    }

    // 3. Add current expense's amount to this month
    groups[month] += expense.amount;

    // 4. Return groups for next iteration
    return groups;
  }, {}); // Initial value?
}
