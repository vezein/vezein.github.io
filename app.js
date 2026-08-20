/* ============================================
   VEZEIN STORE - Application Logic
   ============================================ */

// ==========================================
// DATA LAYER (localStorage)
// ==========================================

const STORE_KEY = "vezein_store_data";

function getStoreData() {
  const raw = localStorage.getItem(STORE_KEY);
  if (!raw) {
    return {
      products: [],
      incoming: [],
      outgoing: [],
      finance: [],
      nextProductId: 1,
      nextIncomingId: 1,
      nextOutgoingId: 1,
      nextFinanceId: 1,
    };
  }
  return JSON.parse(raw);
}

function saveStoreData(data) {
  localStorage.setItem(STORE_KEY, JSON.stringify(data));
}

function generateId(key) {
  const data = getStoreData();
  const id = data[key];
  data[key] = id + 1;
  saveStoreData(data);
  return id;
}

// ==========================================
// UTILITY FUNCTIONS
// ==========================================

function formatCurrency(amount) {
  return (
    "Rp " +
    Number(amount)
      .toLocaleString("id-ID", { minimumFractionDigits: 0, maximumFractionDigits: 0 })
  );
}

function formatDate(dateStr) {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function todayStr() {
  return new Date().toISOString().split("T")[0];
}

function getCurrentMonthYear() {
  const now = new Date();
  return { month: now.getMonth(), year: now.getFullYear() };
}

function getMonthYear(dateStr) {
  const d = new Date(dateStr);
  return { month: d.getMonth(), year: d.getFullYear() };
}

function showToast(message, type = "success") {
  const container = document.getElementById("toastContainer");
  const icons = {
    success: "bi-check-circle-fill",
    error: "bi-x-circle-fill",
    warning: "bi-exclamation-triangle-fill",
    info: "bi-info-circle-fill",
  };
  const toast = document.createElement("div");
  toast.className = `toast-msg toast-${type}`;
  toast.innerHTML = `<i class="bi ${icons[type] || icons.info}"></i> ${message}`;
  container.appendChild(toast);
  setTimeout(() => {
    if (toast.parentElement) toast.remove();
  }, 3000);
}

// ==========================================
// SIDEBAR & ROUTING
// ==========================================

let sidebarOpen = false;

function toggleSidebar() {
  const sidebar = document.getElementById("sidebar");
  const overlay = document.getElementById("sidebarOverlay");
  sidebarOpen = !sidebarOpen;
  sidebar.classList.toggle("open", sidebarOpen);
  overlay.classList.toggle("active", sidebarOpen);
}

function navigateTo(page) {
  // Hide all pages
  document.querySelectorAll(".page").forEach((p) => p.classList.remove("active"));
  // Show target page
  const target = document.getElementById("page-" + page);
  if (target) target.classList.add("active");

  // Update sidebar active
  document.querySelectorAll(".sidebar-nav .nav-link").forEach((link) => {
    link.classList.toggle("active", link.dataset.page === page);
  });

  // Close sidebar on mobile
  if (sidebarOpen) toggleSidebar();

  // Refresh page data
  switch (page) {
    case "dashboard":
      renderDashboard();
      break;
    case "kasir":
      renderKasirProducts();
      renderCart();
      break;
    case "produk":
      renderProducts();
      break;
    case "barang-masuk":
      renderIncoming();
      break;
    case "barang-keluar":
      renderOutgoing();
      break;
    case "keuangan":
      renderFinance();
      break;
    case "laporan":
      renderReports();
      break;
  }
}

function handleHashChange() {
  const hash = window.location.hash.replace("#", "") || "dashboard";
  navigateTo(hash);
}

// ==========================================
// MODAL MANAGEMENT
// ==========================================

function openModal(id) {
  document.getElementById(id).classList.add("active");
  // Set default date for date inputs
  const dateInputs = document.querySelectorAll(
    `#${id} input[type="date"]`
  );
  dateInputs.forEach((input) => {
    if (!input.value) input.value = todayStr();
  });
  // Populate product dropdowns
  if (id === "incomingModal" || id === "outgoingModal") {
    populateProductDropdown(id);
  }
}

function closeModal(id) {
  document.getElementById(id).classList.remove("active");
}

// Close modal on overlay click
document.addEventListener("click", function (e) {
  if (e.target.classList.contains("modal-overlay")) {
    e.target.classList.remove("active");
  }
});

// Close modal on Escape
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape") {
    document.querySelectorAll(".modal-overlay.active").forEach((m) => {
      m.classList.remove("active");
    });
  }
});

// ==========================================
// PRODUCT CRUD
// ==========================================

function openProductModal(id) {
  const data = getStoreData();
  const product = data.products.find((p) => p.id === id);
  if (!product) return;

  document.getElementById("productModalTitle").textContent = "Edit Produk";
  document.getElementById("productId").value = product.id;
  document.getElementById("productName").value = product.name;
  document.getElementById("productCategory").value = product.category;
  document.getElementById("productBuyPrice").value = product.buyPrice;
  document.getElementById("productSellPrice").value = product.sellPrice;
  document.getElementById("productStock").value = product.stock;
  document.getElementById("productMinStock").value = product.minStock;

  openModal("productModal");
}

function resetProductForm() {
  document.getElementById("productId").value = "";
  document.getElementById("productName").value = "";
  document.getElementById("productCategory").value = "";
  document.getElementById("productBuyPrice").value = "";
  document.getElementById("productSellPrice").value = "";
  document.getElementById("productStock").value = "";
  document.getElementById("productMinStock").value = "";
  document.getElementById("productModalTitle").textContent = "Tambah Produk";
}

function saveProduct() {
  const id = document.getElementById("productId").value;
  const name = document.getElementById("productName").value.trim();
  const category = document.getElementById("productCategory").value.trim();
  const buyPrice = parseInt(document.getElementById("productBuyPrice").value) || 0;
  const sellPrice = parseInt(document.getElementById("productSellPrice").value) || 0;
  const stock = parseInt(document.getElementById("productStock").value) || 0;
  const minStock = parseInt(document.getElementById("productMinStock").value) || 5;

  if (!name) {
    showToast("Nama produk harus diisi!", "error");
    return;
  }

  const data = getStoreData();

  if (id) {
    // Edit existing
    const idx = data.products.findIndex((p) => p.id === parseInt(id));
    if (idx !== -1) {
      data.products[idx] = {
        ...data.products[idx],
        name,
        category,
        buyPrice,
        sellPrice,
        stock,
        minStock,
      };
      showToast("Produk berhasil diperbarui!");
    }
  } else {
    // Add new
    data.products.push({
      id: generateId("nextProductId"),
      name,
      category,
      buyPrice,
      sellPrice,
      stock,
      minStock,
      createdAt: new Date().toISOString(),
    });
    showToast("Produk berhasil ditambahkan!");
  }

  saveStoreData(data);
  closeModal("productModal");
  resetProductForm();
  renderProducts();
}

function deleteProduct(id) {
  const data = getStoreData();
  const product = data.products.find((p) => p.id === id);
  if (!product) return;

  showDeleteConfirm(
    `Hapus produk "${product.name}"?`,
    () => {
      data.products = data.products.filter((p) => p.id !== id);
      saveStoreData(data);
      showToast("Produk berhasil dihapus!");
      renderProducts();
    }
  );
}

function renderProducts() {
  const data = getStoreData();
  const search = (
    document.getElementById("searchProduct")?.value || ""
  ).toLowerCase();

  let products = data.products;
  if (search) {
    products = products.filter(
      (p) =>
        p.name.toLowerCase().includes(search) ||
        p.category.toLowerCase().includes(search)
    );
  }

  const tbody = document.getElementById("productTableBody");
  const empty = document.getElementById("productEmpty");

  if (products.length === 0) {
    tbody.innerHTML = "";
    empty.style.display = "block";
    return;
  }

  empty.style.display = "none";
  tbody.innerHTML = products
    .map((p, i) => {
      const stockStatus =
        p.stock <= 0
          ? '<span class="badge-custom badge-danger">Habis</span>'
          : p.stock <= p.minStock
            ? '<span class="badge-custom badge-warning">Menipis</span>'
            : '<span class="badge-custom badge-safe">Aman</span>';
      return `
        <tr>
          <td>${i + 1}</td>
          <td><strong>${escapeHtml(p.name)}</strong></td>
          <td>${escapeHtml(p.category || "-")}</td>
          <td>${formatCurrency(p.buyPrice)}</td>
          <td>${formatCurrency(p.sellPrice)}</td>
          <td>${p.stock} ${stockStatus}</td>
          <td>
            <div class="action-btns">
              <button class="btn-sm-custom btn-edit" onclick="openProductModal(${p.id})" title="Edit">
                <i class="bi bi-pencil"></i>
              </button>
              <button class="btn-sm-custom btn-delete" onclick="deleteProduct(${p.id})" title="Hapus">
                <i class="bi bi-trash"></i>
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

// ==========================================
// INCOMING GOODS (BARANG MASUK)
// ==========================================

function populateProductDropdown(modalId) {
  const data = getStoreData();
  const selectId =
    modalId === "incomingModal" ? "incomingProduct" : "outgoingProduct";
  const select = document.getElementById(selectId);
  if (!select) return;

  const placeholder = `<option value="">-- Pilih Produk --</option>`;
  const options = data.products
    .map((p) => `<option value="${p.id}">${escapeHtml(p.name)} (Stok: ${p.stock})</option>`)
    .join("");
  select.innerHTML = placeholder + options;

  // Auto-fill price on product select
  select.onchange = function () {
    const pid = parseInt(this.value);
    const product = data.products.find((p) => p.id === pid);
    if (product) {
      if (modalId === "incomingModal") {
        document.getElementById("incomingPrice").value = product.buyPrice;
      } else {
        document.getElementById("outgoingPrice").value = product.sellPrice;
      }
    }
  };
}

function saveIncoming() {
  const date = document.getElementById("incomingDate").value;
  const productId = parseInt(document.getElementById("incomingProduct").value);
  const qty = parseInt(document.getElementById("incomingQty").value) || 0;
  const price = parseInt(document.getElementById("incomingPrice").value) || 0;
  const note = document.getElementById("incomingNote").value.trim();

  if (!date) {
    showToast("Tanggal harus diisi!", "error");
    return;
  }
  if (!productId) {
    showToast("Pilih produk terlebih dahulu!", "error");
    return;
  }
  if (qty <= 0) {
    showToast("Jumlah harus lebih dari 0!", "error");
    return;
  }

  const data = getStoreData();
  const product = data.products.find((p) => p.id === productId);
  if (!product) {
    showToast("Produk tidak ditemukan!", "error");
    return;
  }

  // Save incoming record
  data.incoming.push({
    id: generateId("nextIncomingId"),
    date,
    productId,
    productName: product.name,
    qty,
    price,
    total: qty * price,
    note,
    createdAt: new Date().toISOString(),
  });

  // Update product stock
  const pidx = data.products.findIndex((p) => p.id === productId);
  data.products[pidx].stock += qty;

  // Auto-create finance record for expense
  data.finance.push({
    id: generateId("nextFinanceId"),
    date,
    type: "Pengeluaran",
    category: "Pembelian Stok",
    amount: qty * price,
    note: `Barang masuk: ${product.name} x${qty}`,
    createdAt: new Date().toISOString(),
  });

  saveStoreData(data);
  closeModal("incomingModal");
  document.getElementById("incomingQty").value = "";
  document.getElementById("incomingPrice").value = "";
  document.getElementById("incomingNote").value = "";
  showToast("Barang masuk berhasil dicatat!");
  renderIncoming();
}

function deleteIncoming(id) {
  const data = getStoreData();
  const record = data.incoming.find((t) => t.id === id);
  if (!record) return;

  showDeleteConfirm(
    `Hapus catatan barang masuk "${record.productName}"?`,
    () => {
      // Reverse stock update
      const pidx = data.products.findIndex((p) => p.id === record.productId);
      if (pidx !== -1) {
        data.products[pidx].stock = Math.max(
          0,
          data.products[pidx].stock - record.qty
        );
      }
      data.incoming = data.incoming.filter((t) => t.id !== id);
      saveStoreData(data);
      showToast("Catatan barang masuk dihapus!");
      renderIncoming();
    }
  );
}

function renderIncoming() {
  const data = getStoreData();
  const search = (
    document.getElementById("searchIncoming")?.value || ""
  ).toLowerCase();

  let items = [...data.incoming].sort(
    (a, b) => new Date(b.date) - new Date(a.date)
  );
  if (search) {
    items = items.filter(
      (t) =>
        t.productName.toLowerCase().includes(search) ||
        (t.note && t.note.toLowerCase().includes(search))
    );
  }

  const tbody = document.getElementById("incomingTableBody");
  const empty = document.getElementById("incomingEmpty");

  if (items.length === 0) {
    tbody.innerHTML = "";
    empty.style.display = "block";
    return;
  }

  empty.style.display = "none";
  tbody.innerHTML = items
    .map((t, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>${formatDate(t.date)}</td>
        <td><strong>${escapeHtml(t.productName)}</strong></td>
        <td>${t.qty}</td>
        <td>${formatCurrency(t.price)}</td>
        <td><strong>${formatCurrency(t.total)}</strong></td>
        <td>${escapeHtml(t.note || "-")}</td>
        <td>
          <div class="action-btns">
            <button class="btn-sm-custom btn-delete" onclick="deleteIncoming(${t.id})" title="Hapus">
              <i class="bi bi-trash"></i>
            </button>
          </div>
        </td>
      </tr>
    `)
    .join("");
}

// ==========================================
// OUTGOING GOODS (BARANG KELUAR)
// ==========================================

function saveOutgoing() {
  const date = document.getElementById("outgoingDate").value;
  const productId = parseInt(document.getElementById("outgoingProduct").value);
  const qty = parseInt(document.getElementById("outgoingQty").value) || 0;
  const price = parseInt(document.getElementById("outgoingPrice").value) || 0;
  const note = document.getElementById("outgoingNote").value.trim();

  if (!date) {
    showToast("Tanggal harus diisi!", "error");
    return;
  }
  if (!productId) {
    showToast("Pilih produk terlebih dahulu!", "error");
    return;
  }
  if (qty <= 0) {
    showToast("Jumlah harus lebih dari 0!", "error");
    return;
  }

  const data = getStoreData();
  const product = data.products.find((p) => p.id === productId);
  if (!product) {
    showToast("Produk tidak ditemukan!", "error");
    return;
  }

  // Check stock
  if (qty > product.stock) {
    showToast(`Stok ${product.name} tidak cukup! (Sisa: ${product.stock})`, "error");
    return;
  }

  // Save outgoing record
  data.outgoing.push({
    id: generateId("nextOutgoingId"),
    date,
    productId,
    productName: product.name,
    qty,
    price,
    total: qty * price,
    note,
    createdAt: new Date().toISOString(),
  });

  // Update product stock
  const pidx = data.products.findIndex((p) => p.id === productId);
  data.products[pidx].stock -= qty;

  // Auto-create finance record for income
  data.finance.push({
    id: generateId("nextFinanceId"),
    date,
    type: "Pemasukan",
    category: "Penjualan",
    amount: qty * price,
    note: `Barang keluar: ${product.name} x${qty}`,
    createdAt: new Date().toISOString(),
  });

  saveStoreData(data);
  closeModal("outgoingModal");
  document.getElementById("outgoingQty").value = "";
  document.getElementById("outgoingPrice").value = "";
  document.getElementById("outgoingNote").value = "";
  showToast("Barang keluar berhasil dicatat!");
  renderOutgoing();
}

function deleteOutgoing(id) {
  const data = getStoreData();
  const record = data.outgoing.find((t) => t.id === id);
  if (!record) return;

  showDeleteConfirm(
    `Hapus catatan barang keluar "${record.productName}"?`,
    () => {
      // Reverse stock update
      const pidx = data.products.findIndex((p) => p.id === record.productId);
      if (pidx !== -1) {
        data.products[pidx].stock += record.qty;
      }
      data.outgoing = data.outgoing.filter((t) => t.id !== id);
      saveStoreData(data);
      showToast("Catatan barang keluar dihapus!");
      renderOutgoing();
    }
  );
}

function renderOutgoing() {
  const data = getStoreData();
  const search = (
    document.getElementById("searchOutgoing")?.value || ""
  ).toLowerCase();

  let items = [...data.outgoing].sort(
    (a, b) => new Date(b.date) - new Date(a.date)
  );
  if (search) {
    items = items.filter(
      (t) =>
        t.productName.toLowerCase().includes(search) ||
        (t.note && t.note.toLowerCase().includes(search))
    );
  }

  const tbody = document.getElementById("outgoingTableBody");
  const empty = document.getElementById("outgoingEmpty");

  if (items.length === 0) {
    tbody.innerHTML = "";
    empty.style.display = "block";
    return;
  }

  empty.style.display = "none";
  tbody.innerHTML = items
    .map((t, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>${formatDate(t.date)}</td>
        <td><strong>${escapeHtml(t.productName)}</strong></td>
        <td>${t.qty}</td>
        <td>${formatCurrency(t.price)}</td>
        <td><strong>${formatCurrency(t.total)}</strong></td>
        <td>${escapeHtml(t.note || "-")}</td>
        <td>
          <div class="action-btns">
            <button class="btn-sm-custom btn-delete" onclick="deleteOutgoing(${t.id})" title="Hapus">
              <i class="bi bi-trash"></i>
            </button>
          </div>
        </td>
      </tr>
    `)
    .join("");
}

// ==========================================
// FINANCE
// ==========================================

function saveFinance() {
  const date = document.getElementById("financeDate").value;
  const type = document.getElementById("financeType").value;
  const category = document.getElementById("financeCategory").value.trim();
  const amount = parseInt(document.getElementById("financeAmount").value) || 0;
  const note = document.getElementById("financeNote").value.trim();

  if (!date) {
    showToast("Tanggal harus diisi!", "error");
    return;
  }
  if (amount <= 0) {
    showToast("Jumlah harus lebih dari 0!", "error");
    return;
  }

  const data = getStoreData();
  data.finance.push({
    id: generateId("nextFinanceId"),
    date,
    type,
    category: category || (type === "Pemasukan" ? "Pemasukan Umum" : "Pengeluaran Umum"),
    amount,
    note,
    createdAt: new Date().toISOString(),
  });

  saveStoreData(data);
  closeModal("financeModal");
  document.getElementById("financeCategory").value = "";
  document.getElementById("financeAmount").value = "";
  document.getElementById("financeNote").value = "";
  showToast("Transaksi keuangan berhasil dicatat!");
  renderFinance();
}

function deleteFinance(id) {
  const data = getStoreData();
  const record = data.finance.find((f) => f.id === id);
  if (!record) return;

  showDeleteConfirm(
    `Hapus transaksi "${record.category}" sebesar ${formatCurrency(record.amount)}?`,
    () => {
      data.finance = data.finance.filter((f) => f.id !== id);
      saveStoreData(data);
      showToast("Transaksi keuangan dihapus!");
      renderFinance();
    }
  );
}

function renderFinance() {
  const data = getStoreData();
  const search = (
    document.getElementById("searchFinance")?.value || ""
  ).toLowerCase();

  let items = [...data.finance].sort(
    (a, b) => new Date(b.date) - new Date(a.date)
  );
  if (search) {
    items = items.filter(
      (f) =>
        f.category.toLowerCase().includes(search) ||
        f.type.toLowerCase().includes(search) ||
        (f.note && f.note.toLowerCase().includes(search))
    );
  }

  // Calculate totals
  const totalIncome = data.finance
    .filter((f) => f.type === "Pemasukan")
    .reduce((sum, f) => sum + f.amount, 0);
  const totalExpense = data.finance
    .filter((f) => f.type === "Pengeluaran")
    .reduce((sum, f) => sum + f.amount, 0);

  document.getElementById("financeTotalIncome").textContent =
    formatCurrency(totalIncome);
  document.getElementById("financeTotalExpense").textContent =
    formatCurrency(totalExpense);
  document.getElementById("financeProfit").textContent = formatCurrency(
    totalIncome - totalExpense
  );

  const tbody = document.getElementById("financeTableBody");
  const empty = document.getElementById("financeEmpty");

  if (items.length === 0) {
    tbody.innerHTML = "";
    empty.style.display = "block";
    return;
  }

  empty.style.display = "none";
  tbody.innerHTML = items
    .map((f, i) => {
      const typeBadge =
        f.type === "Pemasukan"
          ? '<span class="badge-custom badge-income">Pemasukan</span>'
          : '<span class="badge-custom badge-expense">Pengeluaran</span>';
      return `
        <tr>
          <td>${i + 1}</td>
          <td>${formatDate(f.date)}</td>
          <td>${typeBadge}</td>
          <td>${escapeHtml(f.category)}</td>
          <td class="${f.type === "Pemasukan" ? "text-success" : "text-danger"}">
            <strong>${f.type === "Pemasukan" ? "+" : "-"}${formatCurrency(f.amount)}</strong>
          </td>
          <td>${escapeHtml(f.note || "-")}</td>
          <td>
            <div class="action-btns">
              <button class="btn-sm-custom btn-delete" onclick="deleteFinance(${f.id})" title="Hapus">
                <i class="bi bi-trash"></i>
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

// ==========================================
// DASHBOARD
// ==========================================

function renderDashboard() {
  const data = getStoreData();
  const { month, year } = getCurrentMonthYear();

  // Stats
  document.getElementById("statTotalProduk").textContent =
    data.products.length;

  const lowStockProducts = data.products.filter(
    (p) => p.stock <= p.minStock
  );
  document.getElementById("statStokRendah").textContent =
    lowStockProducts.length;

  const monthIncoming = data.incoming.filter((t) => {
    const my = getMonthYear(t.date);
    return my.month === month && my.year === year;
  });
  document.getElementById("statBarangMasuk").textContent =
    monthIncoming.reduce((sum, t) => sum + t.qty, 0);

  const monthOutgoing = data.outgoing.filter((t) => {
    const my = getMonthYear(t.date);
    return my.month === month && my.year === year;
  });
  document.getElementById("statBarangKeluar").textContent =
    monthOutgoing.reduce((sum, t) => sum + t.qty, 0);

  const monthFinance = data.finance.filter((f) => {
    const my = getMonthYear(f.date);
    return my.month === month && my.year === year;
  });

  const monthIncome = monthFinance
    .filter((f) => f.type === "Pemasukan")
    .reduce((sum, f) => sum + f.amount, 0);
  const monthExpense = monthFinance
    .filter((f) => f.type === "Pengeluaran")
    .reduce((sum, f) => sum + f.amount, 0);

  document.getElementById("statPemasukan").textContent =
    formatCurrency(monthIncome);
  document.getElementById("statPengeluaran").textContent =
    formatCurrency(monthExpense);

  // Low Stock Table
  const lowStockTbody = document.getElementById("lowStockTableBody");
  const lowStockEmpty = document.getElementById("lowStockEmpty");
  if (lowStockProducts.length === 0) {
    lowStockTbody.innerHTML = "";
    lowStockEmpty.style.display = "block";
  } else {
    lowStockEmpty.style.display = "none";
    lowStockTbody.innerHTML = lowStockProducts
      .map(
        (p) => `
        <tr>
          <td><strong>${escapeHtml(p.name)}</strong></td>
          <td>${p.stock}</td>
          <td>${p.minStock}</td>
          <td>${
            p.stock <= 0
              ? '<span class="badge-custom badge-danger">Habis</span>'
              : '<span class="badge-custom badge-warning">Menipis</span>'
          }</td>
        </tr>
      `
      )
      .join("");
  }

  // Recent Transactions
  const recentTrans = [
    ...data.incoming.map((t) => ({
      date: t.date,
      type: "masuk",
      product: t.productName,
      qty: t.qty,
      amount: t.total,
    })),
    ...data.outgoing.map((t) => ({
      date: t.date,
      type: "keluar",
      product: t.productName,
      qty: t.qty,
      amount: t.total,
    })),
  ]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 10);

  const recentTbody = document.getElementById("recentTransTableBody");
  const recentEmpty = document.getElementById("recentTransEmpty");
  if (recentTrans.length === 0) {
    recentTbody.innerHTML = "";
    recentEmpty.style.display = "block";
  } else {
    recentEmpty.style.display = "none";
    recentTbody.innerHTML = recentTrans
      .map(
        (t) => `
        <tr>
          <td>${formatDate(t.date)}</td>
          <td>${
            t.type === "masuk"
              ? '<span class="badge-custom badge-in">Masuk</span>'
              : '<span class="badge-custom badge-out">Keluar</span>'
          }</td>
          <td><strong>${escapeHtml(t.product)}</strong></td>
          <td>${t.qty}</td>
          <td>${formatCurrency(t.amount)}</td>
        </tr>
      `
      )
      .join("");
  }
}

// ==========================================
// REPORTS
// ==========================================

let currentReportPeriod = "hari";
let chartIncomeExpense = null;
let chartCategories = null;
let chartDailyTrend = null;

function setReportPeriod(period) {
  currentReportPeriod = period;
  // Update tabs
  document.querySelectorAll(".period-tab").forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.period === period);
  });
  renderReports();
}

function initReportFilters() {
  const data = getStoreData();
  const allDates = [
    ...data.incoming.map((t) => t.date),
    ...data.outgoing.map((t) => t.date),
    ...data.finance.map((f) => f.date),
  ];

  const years = [...new Set(allDates.map((d) => new Date(d).getFullYear()))].sort(
    (a, b) => b - a
  );
  const months = [
    "Januari","Februari","Maret","April","Mei","Juni",
    "Juli","Agustus","September","Oktober","November","Desember",
  ];

  const monthSelect = document.getElementById("reportMonth");
  const yearSelect = document.getElementById("reportYear");

  monthSelect.innerHTML =
    '<option value="">Semua Bulan</option>' +
    months.map((m, i) => `<option value="${i}">${m}</option>`).join("");

  yearSelect.innerHTML =
    '<option value="">Semua Tahun</option>' +
    years.map((y) => `<option value="${y}">${y}</option>`).join("");
}

function renderReports() {
  const data = getStoreData();
  const today = todayStr();
  const { month, year } = getCurrentMonthYear();
  const filterMonth = document.getElementById("reportMonth").value;
  const filterYear = document.getElementById("reportYear").value;

  // Determine which dates to show based on quick period tab
  function matchesPeriod(dateStr) {
    const d = new Date(dateStr);
    const my = getMonthYear(dateStr);

    if (currentReportPeriod === "hari") return dateStr === today;
    if (currentReportPeriod === "bulan") return my.month === month && my.year === year;
    if (currentReportPeriod === "tahun") return my.year === year;

    // Fallback: apply month/year dropdown filters
    if (filterMonth !== "" && my.month !== parseInt(filterMonth)) return false;
    if (filterYear !== "" && my.year !== parseInt(filterYear)) return false;
    return true;
  }

  const filteredFinance = data.finance.filter((f) => matchesPeriod(f.date));
  const filteredOutgoing = data.outgoing.filter((o) => matchesPeriod(o.date));

  const totalIncome = filteredFinance
    .filter((f) => f.type === "Pemasukan")
    .reduce((sum, f) => sum + f.amount, 0);
  const totalExpense = filteredFinance
    .filter((f) => f.type === "Pengeluaran")
    .reduce((sum, f) => sum + f.amount, 0);

  document.getElementById("reportIncome").textContent = formatCurrency(totalIncome);
  document.getElementById("reportExpense").textContent = formatCurrency(totalExpense);
  document.getElementById("reportProfit").textContent = formatCurrency(totalIncome - totalExpense);
  document.getElementById("reportTransactions").textContent = filteredFinance.length;

  // === CHARTS ===
  renderIncomeExpenseChart(filteredFinance);
  renderCategoryChart(filteredFinance);
  renderDailyTrendChart(filteredFinance, filteredOutgoing);

  // Best selling products
  const salesMap = {};
  filteredOutgoing.forEach((o) => {
    if (!salesMap[o.productId]) {
      salesMap[o.productId] = { name: o.productName, totalQty: 0, totalRevenue: 0 };
    }
    salesMap[o.productId].totalQty += o.qty;
    salesMap[o.productId].totalRevenue += o.total;
  });

  const bestSelling = Object.values(salesMap).sort((a, b) => b.totalQty - a.totalQty);

  const tbody = document.getElementById("bestSellingBody");
  const emptyEl = document.getElementById("bestSellingEmpty");
  if (bestSelling.length === 0) {
    tbody.innerHTML = "";
    emptyEl.style.display = "block";
  } else {
    emptyEl.style.display = "none";
    tbody.innerHTML = bestSelling
      .map((p, i) => `
        <tr>
          <td>${i + 1}</td>
          <td><strong>${escapeHtml(p.name)}</strong></td>
          <td>${p.totalQty}</td>
          <td><strong>${formatCurrency(p.totalRevenue)}</strong></td>
        </tr>
      `)
      .join("");
  }
}

function renderIncomeExpenseChart(financeData) {
  const canvas = document.getElementById("chartIncomeExpense");
  const emptyEl = document.getElementById("chartIncomeEmpty");
  if (!canvas) return;

  if (financeData.length === 0) {
    canvas.style.display = "none";
    emptyEl.style.display = "block";
    if (chartIncomeExpense) { chartIncomeExpense.destroy(); chartIncomeExpense = null; }
    return;
  }
  canvas.style.display = "block";
  emptyEl.style.display = "none";

  const totalIncome = financeData.filter((f) => f.type === "Pemasukan").reduce((s, f) => s + f.amount, 0);
  const totalExpense = financeData.filter((f) => f.type === "Pengeluaran").reduce((s, f) => s + f.amount, 0);

  if (chartIncomeExpense) chartIncomeExpense.destroy();
  chartIncomeExpense = new Chart(canvas, {
    type: "bar",
    data: {
      labels: ["Pemasukan", "Pengeluaran"],
      datasets: [
        {
          label: "Jumlah (Rp)",
          data: [totalIncome, totalExpense],
          backgroundColor: ["rgba(5, 150, 105, 0.8)", "rgba(220, 38, 38, 0.8)"],
          borderColor: ["rgba(5, 150, 105, 1)", "rgba(220, 38, 38, 1)"],
          borderWidth: 2,
          borderRadius: 8,
          barPercentage: 0.5,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => formatCurrency(ctx.raw),
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: (val) => {
              if (val >= 1000000) return (val / 1000000).toFixed(1) + "jt";
              if (val >= 1000) return (val / 1000).toFixed(0) + "rb";
              return val;
            },
          },
        },
      },
    },
  });
}

function renderCategoryChart(financeData) {
  const canvas = document.getElementById("chartCategories");
  const emptyEl = document.getElementById("chartCategoryEmpty");
  if (!canvas) return;

  if (financeData.length === 0) {
    canvas.style.display = "none";
    emptyEl.style.display = "block";
    if (chartCategories) { chartCategories.destroy(); chartCategories = null; }
    return;
  }
  canvas.style.display = "block";
  emptyEl.style.display = "none";

  // Aggregate by category
  const catMap = {};
  financeData.forEach((f) => {
    const key = f.category || "Lainnya";
    catMap[key] = (catMap[key] || 0) + f.amount;
  });

  const labels = Object.keys(catMap);
  const values = Object.values(catMap);
  const colors = [
    "#2563eb", "#059669", "#d97706", "#dc2626", "#7c3aed",
    "#0891b2", "#f0a500", "#ec4899", "#84cc16", "#6366f1",
  ];

  if (chartCategories) chartCategories.destroy();
  chartCategories = new Chart(canvas, {
    type: "doughnut",
    data: {
      labels: labels,
      datasets: [
        {
          data: values,
          backgroundColor: colors.slice(0, labels.length),
          borderWidth: 2,
          borderColor: "#fff",
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: "bottom", labels: { padding: 12, usePointStyle: true, pointStyleWidth: 10 } },
        tooltip: {
          callbacks: {
            label: (ctx) => ` ${ctx.label}: ${formatCurrency(ctx.raw)}`,
          },
        },
      },
    },
  });
}

function renderDailyTrendChart(financeData, outgoingData) {
  const canvas = document.getElementById("chartDailyTrend");
  const emptyEl = document.getElementById("chartTrendEmpty");
  if (!canvas) return;

  const hasData = financeData.length > 0 || outgoingData.length > 0;
  if (!hasData) {
    canvas.style.display = "none";
    emptyEl.style.display = "block";
    if (chartDailyTrend) { chartDailyTrend.destroy(); chartDailyTrend = null; }
    return;
  }
  canvas.style.display = "block";
  emptyEl.style.display = "none";

  // Build daily income map
  const dailyIncome = {};
  financeData.filter((f) => f.type === "Pemasukan").forEach((f) => {
    dailyIncome[f.date] = (dailyIncome[f.date] || 0) + f.amount;
  });

  // Build daily expense map
  const dailyExpense = {};
  financeData.filter((f) => f.type === "Pengeluaran").forEach((f) => {
    dailyExpense[f.date] = (dailyExpense[f.date] || 0) + f.amount;
  });

  // Get all unique dates and sort
  const allDates = [...new Set([...Object.keys(dailyIncome), ...Object.keys(dailyExpense)])].sort();

  const labels = allDates.map((d) => {
    const dt = new Date(d);
    return dt.toLocaleDateString("id-ID", { day: "2-digit", month: "short" });
  });

  if (chartDailyTrend) chartDailyTrend.destroy();
  chartDailyTrend = new Chart(canvas, {
    type: "line",
    data: {
      labels: labels,
      datasets: [
        {
          label: "Pemasukan",
          data: allDates.map((d) => dailyIncome[d] || 0),
          borderColor: "rgba(5, 150, 105, 1)",
          backgroundColor: "rgba(5, 150, 105, 0.15)",
          fill: true,
          tension: 0.4,
          pointRadius: 4,
          pointBackgroundColor: "rgba(5, 150, 105, 1)",
        },
        {
          label: "Pengeluaran",
          data: allDates.map((d) => dailyExpense[d] || 0),
          borderColor: "rgba(220, 38, 38, 1)",
          backgroundColor: "rgba(220, 38, 38, 0.1)",
          fill: true,
          tension: 0.4,
          pointRadius: 4,
          pointBackgroundColor: "rgba(220, 38, 38, 1)",
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { position: "top", labels: { usePointStyle: true, pointStyleWidth: 10 } },
        tooltip: {
          callbacks: {
            label: (ctx) => ` ${ctx.dataset.label}: ${formatCurrency(ctx.raw)}`,
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: (val) => {
              if (val >= 1000000) return (val / 1000000).toFixed(1) + "jt";
              if (val >= 1000) return (val / 1000).toFixed(0) + "rb";
              return val;
            },
          },
        },
      },
    },
  });
}

// ==========================================
// KASIR / POS - Cart State
// ==========================================

let cart = [];
let kasirCategoryFilter = "Semua";
let receiptCounter = 0;

function generateReceiptNo() {
  receiptCounter++;
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `VS${y}${m}${d}-${String(receiptCounter).padStart(3, "0")}`;
}

function renderKasirProducts() {
  const data = getStoreData();
  const search = (document.getElementById("kasirSearch")?.value || "").toLowerCase();

  let products = data.products.filter((p) => p.stock > 0);
  if (search) {
    products = products.filter(
      (p) => p.name.toLowerCase().includes(search) || p.category.toLowerCase().includes(search)
    );
  }
  if (kasirCategoryFilter !== "Semua") {
    products = products.filter((p) => p.category === kasirCategoryFilter);
  }

  // Build category filter pills
  const categories = [...new Set(data.products.filter((p) => p.stock > 0).map((p) => p.category))].filter(Boolean);
  const filterEl = document.getElementById("kasirCategoryFilter");
  filterEl.innerHTML =
    `<button class="category-pill ${kasirCategoryFilter === "Semua" ? "active" : ""}" onclick="setKasirCategory('Semua')">Semua</button>` +
    categories.map((c) => `<button class="category-pill ${kasirCategoryFilter === c ? "active" : ""}" onclick="setKasirCategory('${escapeHtml(c)}')">${escapeHtml(c)}</button>`).join("");

  // Render product grid
  const grid = document.getElementById("kasirProductGrid");
  const empty = document.getElementById("kasirProductEmpty");

  if (products.length === 0) {
    grid.innerHTML = "";
    empty.style.display = "block";
    return;
  }

  empty.style.display = "none";
  grid.innerHTML = products
    .map((p) => {
      const stockClass = p.stock <= p.minStock ? "low" : "";
      const stockLabel = p.stock <= p.minStock ? `(Stok rendah!)` : `(Stok: ${p.stock})`;
      return `
        <div class="kasir-product-card" onclick="addToCart(${p.id})" title="Klik untuk menambah ke keranjang">
          <div class="kasir-product-icon"><i class="bi bi-box-seam"></i></div>
          <div class="product-name" title="${escapeHtml(p.name)}">${escapeHtml(p.name)}</div>
          <div class="product-price">${formatCurrency(p.sellPrice)}</div>
          <div class="product-stock ${stockClass}">${stockLabel}</div>
        </div>
      `;
    })
    .join("");

  // Update today's transaction count
  const today = todayStr();
  const todayCount = data.outgoing.filter((o) => o.date === today).length + cart.length;
  document.getElementById("kasirTransCount").textContent = `${todayCount} transaksi hari ini`;
}

function setKasirCategory(cat) {
  kasirCategoryFilter = cat;
  renderKasirProducts();
}

function addToCart(productId) {
  const data = getStoreData();
  const product = data.products.find((p) => p.id === productId);
  if (!product || product.stock <= 0) return;

  const existing = cart.find((item) => item.productId === productId);
  if (existing) {
    if (existing.qty >= product.stock) {
      showToast(`Stok ${product.name} tidak cukup!`, "error");
      return;
    }
    existing.qty++;
  } else {
    cart.push({ productId, name: product.name, price: product.sellPrice, qty: 1 });
  }

  renderCart();
  renderKasirProducts();
}

function updateCartQty(productId, delta) {
  const data = getStoreData();
  const product = data.products.find((p) => p.id === productId);
  const item = cart.find((i) => i.productId === productId);
  if (!item || !product) return;

  const newQty = item.qty + delta;
  if (newQty <= 0) {
    cart = cart.filter((i) => i.productId !== productId);
  } else if (newQty > product.stock) {
    showToast(`Stok ${product.name} tidak cukup! (Maks: ${product.stock})`, "error");
    return;
  } else {
    item.qty = newQty;
  }

  renderCart();
}

function clearCart() {
  if (cart.length === 0) return;
  cart = [];
  document.getElementById("kasirPayment").value = "";
  renderCart();
  renderKasirProducts();
  showToast("Keranjang dikosongkan", "info");
}

function renderCart() {
  const container = document.getElementById("kasirCartItems");
  const totalItemsEl = document.getElementById("cartTotalItems");
  const totalPriceEl = document.getElementById("cartTotalPrice");
  const paymentEl = document.getElementById("kasirPayment");
  const checkoutBtn = document.getElementById("kasirCheckoutBtn");
  const changeRow = document.getElementById("kasirChangeRow");
  const changeEl = document.getElementById("cartChange");

  if (cart.length === 0) {
    container.innerHTML = '<p class="empty-state" style="padding:2rem 1rem;font-size:0.85rem;">Keranjang kosong. Klik produk untuk menambah.</p>';
    totalItemsEl.textContent = "0";
    totalPriceEl.textContent = formatCurrency(0);
    checkoutBtn.disabled = true;
    changeRow.style.display = "none";
    return;
  }

  container.innerHTML = cart
    .map((item) => {
      const lineTotal = item.price * item.qty;
      return `
        <div class="cart-item">
          <div class="cart-item-info">
            <div class="cart-item-name" title="${escapeHtml(item.name)}">${escapeHtml(item.name)}</div>
            <div class="cart-item-price">${formatCurrency(item.price)} / pcs</div>
          </div>
          <div class="cart-item-qty">
            <button onclick="updateCartQty(${item.productId}, -1)">-</button>
            <span>${item.qty}</span>
            <button onclick="updateCartQty(${item.productId}, 1)">+</button>
          </div>
          <div class="cart-item-total">${formatCurrency(lineTotal)}</div>
        </div>
      `;
    })
    .join("");

  const totalItems = cart.reduce((s, i) => s + i.qty, 0);
  const totalPrice = cart.reduce((s, i) => s + i.price * i.qty, 0);
  totalItemsEl.textContent = totalItems;
  totalPriceEl.textContent = formatCurrency(totalPrice);

  // Check payment and change
  const payment = parseInt(paymentEl.value) || 0;
  if (payment >= totalPrice && payment > 0) {
    changeRow.style.display = "flex";
    changeEl.textContent = formatCurrency(payment - totalPrice);
    checkoutBtn.disabled = false;
  } else {
    changeRow.style.display = "none";
    checkoutBtn.disabled = cart.length === 0;
  }
}

function updateCartSummary() {
  renderCart();
}

function checkoutKasir() {
  if (cart.length === 0) return;

  const totalPrice = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const payment = parseInt(document.getElementById("kasirPayment").value) || 0;

  if (payment < totalPrice) {
    showToast("Jumlah bayar kurang!", "error");
    return;
  }

  const data = getStoreData();
  const today = todayStr();

  // Process each cart item
  cart.forEach((item) => {
    const product = data.products.find((p) => p.id === item.productId);
    if (!product) return;

    // Check stock again
    if (item.qty > product.stock) {
      showToast(`Stok ${product.name} tidak cukup!`, "error");
      return;
    }

    // Save outgoing record
    data.outgoing.push({
      id: generateId("nextOutgoingId"),
      date: today,
      productId: item.productId,
      productName: item.name,
      qty: item.qty,
      price: item.price,
      total: item.price * item.qty,
      note: "Penjualan kasir",
      createdAt: new Date().toISOString(),
    });

    // Update product stock
    const pidx = data.products.findIndex((p) => p.id === item.productId);
    data.products[pidx].stock -= item.qty;

    // Auto-create finance record for income
    data.finance.push({
      id: generateId("nextFinanceId"),
      date: today,
      type: "Pemasukan",
      category: "Penjualan Kasir",
      amount: item.price * item.qty,
      note: `${item.name} x${item.qty} (kasir)`,
      createdAt: new Date().toISOString(),
    });
  });

  saveStoreData(data);

  // Generate receipt
  const receiptNo = generateReceiptNo();
  const change = payment - totalPrice;
  showReceipt(receiptNo, cart, totalPrice, payment, change);

  // Clear cart
  cart = [];
  document.getElementById("kasirPayment").value = "";
  renderCart();
  renderKasirProducts();
  showToast("Transaksi berhasil! Struk telah dibuat.", "success");
}

// ==========================================
// RECEIPT
// ==========================================

function showReceipt(receiptNo, items, total, payment, change) {
  document.getElementById("receiptNo").textContent = receiptNo;
  const now = new Date();
  document.getElementById("receiptDate").textContent = now.toLocaleString("id-ID", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });

  document.getElementById("receiptItems").innerHTML = items
    .map((item) => {
      const lineTotal = item.price * item.qty;
      return `
        <div class="receipt-item">
          <div class="receipt-item-line1">
            <span>${escapeHtml(item.name)}</span>
            <span>${formatCurrency(lineTotal)}</span>
          </div>
          <div class="receipt-item-line2">  ${item.qty} x ${formatCurrency(item.price)}</div>
        </div>
      `;
    })
    .join("");

  document.getElementById("receiptTotal").textContent = formatCurrency(total);
  document.getElementById("receiptPay").textContent = formatCurrency(payment);
  document.getElementById("receiptChange").textContent = formatCurrency(change);

  openModal("receiptModal");
}

function printReceipt() {
  const receiptContent = document.getElementById("receiptContent").innerHTML;
  const printWindow = window.open("", "_blank", "width=400,height=600");
  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Struk VEZEIN STORE</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Courier New', Courier, monospace; font-size: 13px; padding: 12px; color: #1a1a1a; }
        .receipt-paper { max-width: 340px; margin: 0 auto; }
        .receipt-header { text-align: center; margin-bottom: 8px; }
        .receipt-store-name { font-size: 18px; font-weight: 800; letter-spacing: 2px; }
        .receipt-store-info { font-size: 11px; color: #666; margin-top: 2px; }
        .receipt-divider { text-align: center; color: #999; margin: 8px 0; letter-spacing: 1px; }
        .receipt-row { display: flex; justify-content: space-between; padding: 2px 0; }
        .receipt-items { margin: 8px 0; }
        .receipt-item { margin-bottom: 6px; }
        .receipt-item-line1 { display: flex; justify-content: space-between; }
        .receipt-item-line2 { font-size: 11px; color: #888; }
        .receipt-totals { margin-top: 8px; }
        .receipt-total-row { font-weight: 800; font-size: 14px; border-top: 1px dashed #333; padding-top: 5px; }
        .receipt-change-row { font-weight: 700; }
        .receipt-footer { text-align: center; font-size: 11px; color: #888; margin-top: 12px; }
      </style>
    </head>
    <body>
      <div class="receipt-paper">${receiptContent}</div>
      <script>window.onload = function() { window.print(); window.close(); }</script>
    </body>
    </html>
  `);
  printWindow.document.close();
}

// ==========================================
// DELETE CONFIRMATION
// ==========================================

let deleteCallback = null;

function showDeleteConfirm(message, callback) {
  document.getElementById("deleteMessage").textContent = message;
  deleteCallback = callback;
  openModal("deleteModal");
}

function confirmDelete() {
  if (deleteCallback) {
    deleteCallback();
    deleteCallback = null;
  }
  closeModal("deleteModal");
}

// ==========================================
// HELPERS
// ==========================================

function escapeHtml(str) {
  if (!str) return "";
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

// ==========================================
// INIT
// ==========================================

function init() {
  // Set current date in topbar
  const now = new Date();
  document.getElementById("currentDate").textContent =
    now.toLocaleDateString("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  // Initialize report filters
  initReportFilters();

  // Set date defaults for modals
  document.querySelectorAll('input[type="date"]').forEach((input) => {
    input.value = todayStr();
  });

  // Handle routing
  window.addEventListener("hashchange", handleHashChange);
  handleHashChange();
}

// Run on DOM ready
document.addEventListener("DOMContentLoaded", init);
