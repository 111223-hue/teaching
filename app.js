const materials = [
  { id: 1, name: "成人 CPR 訓練模型", category: "臨床技能", stock: 3, symbol: "CPR", color: "#cfe5d9", tags: ["急救", "BLS", "實作"], description: "具胸部回彈與按壓深度回饋，適合基礎救命術訓練。" },
  { id: 2, name: "靜脈注射練習手臂", category: "護理技術", stock: 2, symbol: "IV", color: "#f0d4c9", tags: ["注射", "護理", "OSCE"], description: "模擬靜脈注射、採血與點滴固定，可重複練習。" },
  { id: 3, name: "人體解剖軀幹模型", category: "基礎醫學", stock: 1, symbol: "A+", color: "#d8ddec", tags: ["解剖", "器官", "展示"], description: "可拆式人體器官模型，適合解剖學課堂示範。" },
  { id: 4, name: "傷口照護模擬套組", category: "護理技術", stock: 0, symbol: "W", color: "#eadfc7", tags: ["換藥", "傷口", "實作"], description: "包含多種傷口類型，支援評估、清潔與敷料練習。" },
  { id: 5, name: "耳眼檢查訓練器", category: "臨床技能", stock: 4, symbol: "E", color: "#cbdedf", tags: ["理學檢查", "耳鏡", "眼底"], description: "提供多種病灶影像，練習耳鏡與眼底鏡判讀。" },
  { id: 6, name: "醫病溝通情境卡", category: "溝通教學", stock: 8, symbol: "話", color: "#e5d2df", tags: ["溝通", "角色扮演", "同理"], description: "涵蓋告知壞消息、共享決策與跨團隊溝通情境。" }
];

const storageKey = "teaching-library-loans";
let loans = JSON.parse(localStorage.getItem(storageKey) || "[]");
let activeCategory = "全部";
let searchTerm = "";

const catalogGrid = document.querySelector("#catalog-grid");
const filterRow = document.querySelector("#category-filters");
const searchInput = document.querySelector("#search-input");
const emptyState = document.querySelector("#empty-state");
const loanList = document.querySelector("#loan-list");
const dialog = document.querySelector("#borrow-dialog");
const form = document.querySelector("#borrow-form");

function saveLoans() {
  localStorage.setItem(storageKey, JSON.stringify(loans));
}

function formatDate(value) {
  return new Intl.DateTimeFormat("zh-TW", { month: "short", day: "numeric" }).format(new Date(`${value}T00:00:00`));
}

function effectiveStock(material) {
  return material.stock - loans.filter((loan) => loan.materialId === material.id).length;
}

function renderFilters() {
  const categories = ["全部", ...new Set(materials.map((item) => item.category))];
  filterRow.innerHTML = categories.map((category) => `
    <button class="filter-button ${category === activeCategory ? "active" : ""}" type="button" data-category="${category}">${category}</button>
  `).join("");
}

function renderCatalog() {
  const normalized = searchTerm.trim().toLowerCase();
  const filtered = materials.filter((item) => {
    const categoryMatch = activeCategory === "全部" || item.category === activeCategory;
    const text = [item.name, item.category, ...item.tags].join(" ").toLowerCase();
    return categoryMatch && text.includes(normalized);
  });

  catalogGrid.innerHTML = filtered.map((item) => {
    const stock = effectiveStock(item);
    return `
      <article class="material-card">
        <div class="material-art" style="--card-color:${item.color}" data-symbol="${item.symbol}">
          <span class="category-chip">${item.category}</span>
          <span class="stock-chip ${stock <= 0 ? "unavailable" : ""}">${stock > 0 ? `可借 ${stock}` : "借用中"}</span>
        </div>
        <div class="material-body">
          <h3>${item.name}</h3>
          <p>${item.description}</p>
          <div class="material-meta">${item.tags.map((tag) => `<span>#${tag}</span>`).join("")}</div>
          <button class="card-action" type="button" data-borrow="${item.id}" ${stock <= 0 ? "disabled" : ""}>${stock > 0 ? "申請借用" : "目前無庫存"}</button>
        </div>
      </article>
    `;
  }).join("");
  emptyState.hidden = filtered.length > 0;
}

function renderLoans() {
  if (!loans.length) {
    loanList.innerHTML = `<div class="empty-loans"><strong>目前沒有借用中的教材</strong><p>從教材總覽選擇需要的教材開始借用。</p></div>`;
  } else {
    loanList.innerHTML = loans.map((loan) => {
      const item = materials.find((material) => material.id === loan.materialId);
      return `
        <article class="loan-item">
          <div><h3>${item.name}</h3><p>${loan.department} · ${loan.purpose}</p></div>
          <div class="loan-date"><small>借用期間</small><strong>${formatDate(loan.startDate)} – ${formatDate(loan.endDate)}</strong></div>
          <button class="return-button" type="button" data-return="${loan.id}">歸還</button>
        </article>
      `;
    }).join("");
  }
  updateStats();
}

function updateStats() {
  const available = materials.filter((item) => effectiveStock(item) > 0).length;
  const today = new Date();
  const soon = new Date(today); soon.setDate(today.getDate() + 3);
  const due = loans.filter((loan) => new Date(`${loan.endDate}T23:59:59`) <= soon).length;
  document.querySelector("#total-count").textContent = materials.length;
  document.querySelector("#available-count").textContent = available;
  document.querySelector("#loan-count").textContent = loans.length;
  document.querySelector("#due-count").textContent = due;
}

function openBorrowDialog(materialId) {
  const material = materials.find((item) => item.id === materialId);
  if (!material || effectiveStock(material) <= 0) return;
  const start = new Date();
  const end = new Date(); end.setDate(start.getDate() + 7);
  document.querySelector("#material-id").value = material.id;
  document.querySelector("#dialog-title").textContent = material.name;
  document.querySelector("#start-date").value = start.toISOString().slice(0, 10);
  document.querySelector("#end-date").value = end.toISOString().slice(0, 10);
  document.querySelector("#purpose").value = "";
  dialog.showModal();
}

function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  window.setTimeout(() => toast.classList.remove("show"), 2600);
}

filterRow.addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  activeCategory = button.dataset.category;
  renderFilters();
  renderCatalog();
});

searchInput.addEventListener("input", (event) => {
  searchTerm = event.target.value;
  renderCatalog();
});

catalogGrid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-borrow]");
  if (button) openBorrowDialog(Number(button.dataset.borrow));
});

loanList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-return]");
  if (!button) return;
  const loan = loans.find((item) => item.id === button.dataset.return);
  const material = materials.find((item) => item.id === loan.materialId);
  loans = loans.filter((item) => item.id !== button.dataset.return);
  saveLoans(); renderCatalog(); renderLoans(); showToast(`已歸還「${material.name}」`);
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const materialId = Number(document.querySelector("#material-id").value);
  const startDate = document.querySelector("#start-date").value;
  const endDate = document.querySelector("#end-date").value;
  if (new Date(endDate) < new Date(startDate)) {
    showToast("歸還日期不能早於借用日期");
    return;
  }
  loans.unshift({
    id: crypto.randomUUID(), materialId,
    borrower: document.querySelector("#borrower").value.trim(),
    department: document.querySelector("#department").value.trim(),
    purpose: document.querySelector("#purpose").value.trim(), startDate, endDate
  });
  saveLoans(); dialog.close(); renderCatalog(); renderLoans(); showToast("借用申請已完成");
});

["#close-dialog", "#cancel-dialog"].forEach((selector) => document.querySelector(selector).addEventListener("click", () => dialog.close()));
dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });

renderFilters();
renderCatalog();
renderLoans();
