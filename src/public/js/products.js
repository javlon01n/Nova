console.log("Products frontend javascript file");

const ADULT_SIZE_OPTIONS = ["XS", "S", "M", "L", "XL", "XXL"];
const KIDS_SIZE_OPTIONS = ["2T", "3T", "4T", "5T", "6", "7", "8", "10", "12", "14"];
// EU shoe sizing — men's and women's scales differ for the same fit, so they're separate lists
const MEN_SHOE_SIZE_OPTIONS = ["EU 39", "EU 40", "EU 41", "EU 42", "EU 43", "EU 44", "EU 45", "EU 46", "EU 47"];
const WOMEN_SHOE_SIZE_OPTIONS = ["EU 35", "EU 36", "EU 37", "EU 38", "EU 39", "EU 40", "EU 41", "EU 42"];
const ONE_SIZE_OPTIONS = ["One Size"];

function sizeOptionsFor(category, collection) {
    if (category === "SHOES") return collection === "WOMAN" ? WOMEN_SHOE_SIZE_OPTIONS : MEN_SHOE_SIZE_OPTIONS;
    if (category === "BAGS" || category === "ACCESSORIES") return ONE_SIZE_OPTIONS;
    // CLOTHING (default)
    return collection === "KIDS" ? KIDS_SIZE_OPTIONS : ADULT_SIZE_OPTIONS;
}

function currentSizeOptions() {
    return sizeOptionsFor($(".product-category").val(), $(".product-collection").val());
}

function refreshVariantSizeOptions() {
    const options = currentSizeOptions();
    const optionsHtml = options.map((s) => `<option value="${s}">${s}</option>`).join("");
    document.querySelectorAll("#variant-rows .variant-size").forEach((select) => {
        const current = select.value;
        select.innerHTML = optionsHtml;
        select.value = options.includes(current) ? current : options[0];
    });
}

const HEX_COLOR_RE = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

function normalizeHex(raw) {
    const trimmed = raw.trim();
    if (!HEX_COLOR_RE.test(trimmed)) return null;
    const hex = trimmed.startsWith("#") ? trimmed : `#${trimmed}`;
    if (hex.length === 4) {
        // expand shorthand #abc -> #aabbcc
        return "#" + hex.slice(1).split("").map((c) => c + c).join("");
    }
    return hex.toLowerCase();
}

function currentQuickStock() {
    const qty = Number(document.getElementById("quickStockInput").value);
    return Number.isFinite(qty) && qty >= 0 ? qty : 0;
}

function addVariantRow(size, color, colorHex, stock) {
    const row = document.createElement("div");
    row.className = "variant-row";

    const sizeOptions = currentSizeOptions();
    const sizeOptionsHtml = sizeOptions.map((s) => `<option value="${s}">${s}</option>`).join("");
    row.innerHTML = `
      <select class="variant-size">${sizeOptionsHtml}</select>
      <input type="text" class="variant-color" placeholder="Color name (e.g. Black)" />
      <input type="color" class="variant-color-hex" />
      <input type="text" class="variant-color-hex-text" placeholder="#000000" maxlength="7" />
      <input type="number" class="variant-stock" placeholder="Stock" min="0" />
      <button type="button" class="variant-remove">&times;</button>
    `;

    const hexPicker = row.querySelector(".variant-color-hex");
    const hexText = row.querySelector(".variant-color-hex-text");

    row.querySelector(".variant-size").value = (size && sizeOptions.includes(size)) ? size : sizeOptions[0];
    row.querySelector(".variant-color").value = color || "";
    hexPicker.value = colorHex || "#1a1a1a";
    hexText.value = hexPicker.value;
    // new rows pick up whatever "Stock quantity" is already set to, so a row added
    // after typing a quantity doesn't silently default back to 0
    row.querySelector(".variant-stock").value = stock ?? currentQuickStock();
    row.querySelector(".variant-remove").addEventListener("click", () => row.remove());

    // picker -> text
    hexPicker.addEventListener("input", () => {
        hexText.value = hexPicker.value;
    });

    // typed/pasted text -> picker (accepts "#abc123", "abc123", or shorthand "#abc")
    hexText.addEventListener("input", () => {
        const normalized = normalizeHex(hexText.value);
        if (normalized) hexPicker.value = normalized;
    });
    hexText.addEventListener("blur", () => {
        const normalized = normalizeHex(hexText.value);
        hexText.value = normalized || hexPicker.value;
    });

    document.getElementById("variant-rows").appendChild(row);
}

function collectVariants() {
    const rows = document.querySelectorAll("#variant-rows .variant-row");
    const variants = [];
    rows.forEach((row) => {
        variants.push({
            size: row.querySelector(".variant-size").value,
            color: row.querySelector(".variant-color").value.trim(),
            colorHex: row.querySelector(".variant-color-hex").value,
            stock: Number(row.querySelector(".variant-stock").value) || 0,
        });
    });
    return variants;
}

$(function () {
    addVariantRow("M", "Black", "#1a1a1a", 0);

    $("#add-variant-btn").on("click", () => {
        addVariantRow(null, "", "#1a1a1a", null);
    });

    $(".product-collection").on("change", refreshVariantSizeOptions);
    $(".product-category").on("change", refreshVariantSizeOptions);

    function applyQuickStockToAllRows() {
        // an empty/cleared field means "leave the rows alone", not "reset them to 0" —
        // clearing this helper field after using it must never wipe out real per-row values
        const raw = document.getElementById("quickStockInput").value;
        if (raw.trim() === "") return;
        const qty = currentQuickStock();
        document.querySelectorAll("#variant-rows .variant-stock").forEach((input) => { input.value = qty; });
    }

    $("#applyStockBtn").on("click", () => {
        if (!document.querySelectorAll("#variant-rows .variant-stock").length) {
            alert("Add at least one size/color first.");
            return;
        }
        if (document.getElementById("quickStockInput").value.trim() === "") {
            alert("Enter a stock number first.");
            return;
        }
        applyQuickStockToAllRows();
    });

    // typing a quantity applies it live too, so it can't be "entered" without taking effect
    $("#quickStockInput").on("input", applyQuickStockToAllRows);

    $("#process-btn").on("click", () => {
        $(".dish-container").slideToggle(500, function () {
            document.querySelector(".dish-container").scrollIntoView({ behavior: "smooth", block: "start" });
        });
        $("#process-btn").css("display", "none");
    });

    $("#cancel-btn").on("click", () => {
        $(".dish-container").slideToggle(100);
        $("#process-btn").css("display", "flex");
    });

    initCatalogTable();
});

const STATUS_LABEL = { PROCESS: "Active", PAUSE: "Paused", DELETE: "Deleted" };
const STATUS_PILL_CLASS = { PROCESS: "ok", PAUSE: "warn", DELETE: "danger" };

function initCatalogTable() {
    const tbody = document.getElementById("productsTableBody");
    const pageButtons = document.getElementById("pageButtons");
    // the pagination bar (and its range/count spans) only renders server-side when
    // there's at least one product — bail out on an empty catalog rather than
    // crashing on the missing elements
    if (!tbody || !pageButtons) return;

    const searchInput = document.getElementById("productSearchInput");
    const collectionSelect = document.getElementById("filterCollection");
    const categorySelect = document.getElementById("filterCategory");
    const statusSelect = document.getElementById("filterStatus");
    const sortSelect = document.getElementById("sortSelect");
    const perPageSelect = document.getElementById("perPageSelect");
    const moreFiltersBtn = document.getElementById("moreFiltersBtn");
    const moreFiltersRow = document.getElementById("moreFiltersRow");
    const selectAllCheckbox = document.getElementById("selectAllCheckbox");

    let currentPage = 1;
    let lastFiltered = [];

    function allRows() {
        return Array.from(tbody.querySelectorAll(".product-row"));
    }

    // each product row is followed by its (hidden) size x color detail row
    function detailRowOf(row) {
        const next = row.nextElementSibling;
        return next && next.classList.contains("variant-detail-row") ? next : null;
    }

    function syncDetailRows() {
        allRows().forEach((row) => {
            const detail = detailRowOf(row);
            if (detail) detail.style.display = row.style.display !== "none" && row.classList.contains("expanded") ? "" : "none";
        });
    }

    tbody.addEventListener("click", (e) => {
        const toggle = e.target.closest(".variant-toggle");
        if (!toggle) return;
        const row = toggle.closest(".product-row");
        const expanded = row.classList.toggle("expanded");
        toggle.setAttribute("aria-expanded", String(expanded));
        syncDetailRows();
    });

    function applyTableState() {
        const search = searchInput.value.trim().toLowerCase();
        const collection = collectionSelect.value;
        const category = categorySelect.value;
        const status = statusSelect.value;
        const sort = sortSelect.value;
        const perPage = Number(perPageSelect.value) || 10;

        const rows = allRows();
        const filtered = rows.filter((row) => {
            const matchesSearch =
                !search ||
                row.dataset.name.includes(search) ||
                row.dataset.desc.includes(search);
            const matchesCollection = !collection || row.dataset.collection === collection;
            const matchesCategory = !category || row.dataset.category === category;
            const matchesStatus = !status || row.dataset.status === status;
            return matchesSearch && matchesCollection && matchesCategory && matchesStatus;
        });

        if (sort) {
            const [field, dir] = sort.split("-");
            filtered.sort((a, b) => {
                const av = Number(a.dataset[field]);
                const bv = Number(b.dataset[field]);
                return dir === "asc" ? av - bv : bv - av;
            });
            filtered.forEach((row) => {
                const detail = detailRowOf(row);
                tbody.appendChild(row);
                if (detail) tbody.appendChild(detail);
            });
        }

        // remembered so "Select all N products" can reach rows beyond the current page
        lastFiltered = filtered;

        const total = filtered.length;
        const totalPages = Math.max(1, Math.ceil(total / perPage));
        if (currentPage > totalPages) currentPage = totalPages;
        const startIdx = (currentPage - 1) * perPage;
        const pageRows = filtered.slice(startIdx, startIdx + perPage);

        rows.forEach((row) => { row.style.display = "none"; });
        pageRows.forEach((row) => { row.style.display = ""; });
        syncDetailRows();

        document.getElementById("pageRangeStart").textContent = total === 0 ? 0 : startIdx + 1;
        document.getElementById("pageRangeEnd").textContent = Math.min(startIdx + perPage, total);
        document.getElementById("pageTotalCount").textContent = total;

        renderPageButtons(totalPages);
        updateBulkBar();
    }

    function renderPageButtons(totalPages) {
        pageButtons.innerHTML = "";

        const makeBtn = (label, page, opts) => {
            opts = opts || {};
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "page-btn" + (opts.active ? " active" : "") + (opts.nav ? " nav" : "");
            btn.textContent = label;
            if (opts.disabled) btn.disabled = true;
            btn.addEventListener("click", () => {
                currentPage = page;
                applyTableState();
            });
            return btn;
        };

        pageButtons.appendChild(makeBtn("‹", currentPage - 1, { nav: true, disabled: currentPage === 1 }));
        for (let i = 1; i <= totalPages; i++) {
            pageButtons.appendChild(makeBtn(String(i), i, { active: i === currentPage }));
        }
        pageButtons.appendChild(makeBtn("›", currentPage + 1, { nav: true, disabled: currentPage === totalPages }));
    }

    function resetToFirstPage() {
        currentPage = 1;
        applyTableState();
    }

    searchInput.addEventListener("input", resetToFirstPage);
    collectionSelect.addEventListener("change", resetToFirstPage);
    categorySelect.addEventListener("change", resetToFirstPage);
    statusSelect.addEventListener("change", resetToFirstPage);
    sortSelect.addEventListener("change", resetToFirstPage);
    perPageSelect.addEventListener("change", resetToFirstPage);

    moreFiltersBtn.addEventListener("click", () => {
        moreFiltersRow.hidden = !moreFiltersRow.hidden;
    });

    // ---- bulk selection ----
    const bulkActionBar = document.getElementById("bulkActionBar");
    const bulkSelectedCount = document.getElementById("bulkSelectedCount");
    const bulkSelectAllAcrossBtn = document.getElementById("bulkSelectAllAcrossBtn");
    const bulkTotalCount = document.getElementById("bulkTotalCount");
    const bulkActivateBtn = document.getElementById("bulkActivateBtn");
    const bulkPauseBtn = document.getElementById("bulkPauseBtn");
    const bulkDeleteBtn = document.getElementById("bulkDeleteBtn");

    function visibleRows() {
        return allRows().filter((row) => row.style.display !== "none");
    }

    function selectedRows() {
        return allRows().filter((row) => {
            const cb = row.querySelector(".row-check");
            return cb && cb.checked;
        });
    }

    function updateBulkBar() {
        const selected = selectedRows();
        bulkActionBar.hidden = selected.length === 0;
        bulkSelectedCount.textContent = selected.length;

        const visible = visibleRows();
        const visibleChecks = visible.map((row) => row.querySelector(".row-check")).filter(Boolean);
        const allVisibleChecked = visibleChecks.length > 0 && visibleChecks.every((cb) => cb.checked);

        if (selectAllCheckbox) selectAllCheckbox.checked = allVisibleChecked;

        // once every row on the current page is checked and more rows exist beyond it
        // (other pages of the same filtered result), offer to extend the selection to all of them
        const moreToSelect = allVisibleChecked && lastFiltered.length > selected.length;
        bulkSelectAllAcrossBtn.hidden = !moreToSelect;
        if (moreToSelect) bulkTotalCount.textContent = lastFiltered.length;
    }

    // updates status on the server for every row given, then reflects it in the UI;
    // shared by the per-row kebab menu and the bulk action bar so both stay in sync
    async function updateRowsStatus(rows, status) {
        try {
            await Promise.all(
                rows.map((row) => axios.post(`/admin/product/${row.dataset.id}`, { productStatus: status }))
            );
            rows.forEach((row) => {
                const pill = row.querySelector(".status-pill");
                pill.className = "status-pill " + (STATUS_PILL_CLASS[status] || "warn");
                pill.textContent = STATUS_LABEL[status] || status;
                row.dataset.status = status;
                const cb = row.querySelector(".row-check");
                if (cb) cb.checked = false;
            });
            return true;
        } catch (err) {
            console.log(err);
            return false;
        }
    }

    if (selectAllCheckbox) {
        selectAllCheckbox.addEventListener("change", function () {
            // only the currently visible (filtered/paginated) rows — matches what the admin can see
            visibleRows().forEach((row) => {
                const cb = row.querySelector(".row-check");
                if (cb) cb.checked = this.checked;
            });
            updateBulkBar();
        });
    }

    tbody.addEventListener("change", (e) => {
        if (e.target.classList.contains("row-check")) updateBulkBar();
    });

    bulkSelectAllAcrossBtn.addEventListener("click", () => {
        lastFiltered.forEach((row) => {
            const cb = row.querySelector(".row-check");
            if (cb) cb.checked = true;
        });
        updateBulkBar();
    });

    async function handleBulkStatus(status) {
        const rows = selectedRows();
        if (!rows.length) return;
        const ok = await updateRowsStatus(rows, status);
        if (ok) {
            updateBulkBar();
            applyTableState();
        } else {
            alert("Some products failed to update. Please try again.");
        }
    }

    bulkActivateBtn.addEventListener("click", () => handleBulkStatus("PROCESS"));
    bulkPauseBtn.addEventListener("click", () => handleBulkStatus("PAUSE"));
    bulkDeleteBtn.addEventListener("click", () => {
        const count = selectedRows().length;
        if (!count) return;
        if (!confirm(`Delete ${count} selected product${count === 1 ? "" : "s"}? This can't be undone from here.`)) return;
        handleBulkStatus("DELETE");
    });

    // action kebab menus: one open at a time, closes on outside click
    document.querySelectorAll(".kebab-btn").forEach((btn) => {
        btn.addEventListener("click", (e) => {
            e.stopPropagation();
            const menu = btn.closest(".action-menu");
            const wasOpen = menu.classList.contains("open");
            document.querySelectorAll(".action-menu.open").forEach((m) => m.classList.remove("open"));
            if (!wasOpen) menu.classList.add("open");
        });
    });
    document.addEventListener("click", () => {
        document.querySelectorAll(".action-menu.open").forEach((m) => m.classList.remove("open"));
    });

    document.querySelectorAll(".action-item.status-action").forEach((item) => {
        item.addEventListener("click", async (e) => {
            e.stopPropagation();
            const row = item.closest("tr");
            const status = item.dataset.status;
            const ok = await updateRowsStatus([row], status);
            if (ok) {
                item.closest(".action-menu").classList.remove("open");
                updateBulkBar();
            } else {
                alert("Product update failed!");
            }
        });
    });

    applyTableState();
}

function validateForm() {
    const productName = $(".product-name").val(),
     productPrice = $(".product-price").val(),
     productCollection = $(".product-collection").val(),
     productDesc = $(".product-desc").val(),
     productStatus = $(".product-status").val();

    const variants = collectVariants();

    if (
        productName === "" ||
        productPrice === "" ||
        productCollection === "" ||
        productDesc === "" ||
        productStatus === "" ||
        variants.length === 0 ||
        variants.some((v) => !v.color)
    ) {
        alert("Please insert all details, including at least one size/color variant!");
        return false;
    }

    // bir xil o'lcham + rang ikki marta kiritilmasin (aks holda stock noto'g'ri ko'rinadi)
    const seenVariants = {};
    const duplicate = variants.find((v) => {
        const key = `${v.size}|${v.color.trim().toLowerCase()}|${String(v.colorHex).toLowerCase()}`;
        if (seenVariants[key]) return true;
        seenVariants[key] = true;
        return false;
    });
    if (duplicate) {
        alert(`"${duplicate.size} / ${duplicate.color}" is added twice. Merge them into one row and put the total stock there.`);
        return false;
    }

    // hard-blocked, not just a dismissible warning: every product that ended up stuck at
    // 0 stock in the database got there because an admin clicked through a "save anyway?"
    // confirm dialog here — removing the bypass removes the entire failure mode
    const zeroStockCount = variants.filter((v) => !v.stock).length;
    if (zeroStockCount === variants.length) {
        alert(
            "Every size/color still has 0 stock. Enter a stock quantity for at least one row " +
            "(or use \"Apply to all\") before saving — a product can't be created with 0 stock everywhere."
        );
        return false;
    }

    document.getElementById("productVariants").value = JSON.stringify(variants);
    return true;
}

function previewFileHandler(input, order) {
    const imgClassName = input.className,
     file = $(`.${imgClassName}`).get(0).files[0],
     fileType = file ["type"],
     validImageType = ["image/jpg", "image/jpeg", "image/png", "image/webp"];
     if (!validImageType.includes(fileType)) {
                alert("Please inseart only jpeg, jpg, png or webp!");
            } else {
                if (file) {
                    const reader = new FileReader();
                    reader.onload = function () {
                        $(`#image-section-${order}`).attr("src", reader.result);
                    };
                    reader.readAsDataURL(file);
                }
    }
}

/** INLINE STOCK EDITING (▾ size x color panel) **/
// yangi partiya kelganda: mavjud katakdagi sonni oshirish, yangi rang yoki o'lcham qo'shish
$(function () {
    const tbody = document.getElementById("productsTableBody");
    if (!tbody) return;
    const snapshots = new WeakMap(); // panel -> matrix HTML before editing (for Cancel)

    const panelOf = (el) => el.closest(".variant-panel");
    const productRowOf = (panel) => panel.closest(".variant-detail-row").previousElementSibling;
    const matrixOf = (panel) => panel.querySelector(".variant-matrix");

    function toInput(td, value) {
        td.innerHTML = "";
        const input = document.createElement("input");
        input.type = "number";
        input.min = "0";
        input.step = "1";
        input.className = "vm-input";
        input.value = value;
        const diff = document.createElement("span");
        diff.className = "vm-diff";
        td.append(input, diff);
        input.focus();
    }

    function toAddButton(td) {
        td.innerHTML = '<button type="button" class="vm-plus" title="Add this size for this color">+</button>';
    }

    function refresh(panel) {
        const matrix = matrixOf(panel);
        const columnTotals = {};
        let grand = 0;
        let changed = 0;
        matrix.querySelectorAll("tr.vm-row").forEach((row) => {
            let rowTotal = 0;
            row.querySelectorAll("td.vm-td").forEach((td) => {
                const input = td.querySelector(".vm-input");
                if (!input) return;
                const value = Math.max(0, Math.floor(Number(input.value) || 0));
                const original = td.dataset.stock === undefined ? 0 : Number(td.dataset.stock);
                const delta = value - original;
                const isNew = td.dataset.stock === undefined;
                td.querySelector(".vm-diff").textContent = isNew ? "new" : delta ? (delta > 0 ? `+${delta}` : `${delta}`) : "";
                input.classList.toggle("changed", isNew || delta !== 0);
                input.classList.toggle("zero", value === 0);
                if (isNew || delta !== 0) changed += 1;
                rowTotal += value;
                columnTotals[td.dataset.size] = (columnTotals[td.dataset.size] || 0) + value;
            });
            row.querySelector(".vm-total").textContent = rowTotal;
            grand += rowTotal;
        });
        matrix.querySelectorAll("td.vm-sum-td").forEach((td) => {
            td.textContent = columnTotals[td.dataset.size] || 0;
        });
        matrix.querySelector(".vm-grand").textContent = grand;
        const before = Number(productRowOf(panel).dataset.stock) || 0;
        panel.querySelector(".vm-change-note").textContent =
            changed ? `${changed} change${changed === 1 ? "" : "s"} · total ${before} → ${grand}` : "No changes yet";
    }

    function fillSizeSelect(panel) {
        const row = productRowOf(panel);
        const existing = Array.from(matrixOf(panel).querySelectorAll("th.vm-size-th")).map((th) => th.dataset.size);
        const options = sizeOptionsFor(row.dataset.category, row.dataset.collection).filter((s) => !existing.includes(s));
        const select = panel.querySelector(".vm-new-size");
        select.innerHTML = options.map((s) => `<option value="${s}">${s}</option>`).join("");
        panel.querySelector(".vm-add-size").disabled = options.length === 0;
        select.disabled = options.length === 0;
    }

    function enterEdit(panel) {
        snapshots.set(panel, matrixOf(panel).innerHTML);
        panel.classList.add("editing");
        matrixOf(panel).querySelectorAll("td.vm-td").forEach((td) => {
            if (td.dataset.stock !== undefined) toInput(td, td.dataset.stock);
            else toAddButton(td);
        });
        fillSizeSelect(panel);
        refresh(panel);
    }

    function exitEdit(panel) {
        matrixOf(panel).innerHTML = snapshots.get(panel);
        panel.classList.remove("editing");
    }

    function addSize(panel) {
        const size = panel.querySelector(".vm-new-size").value;
        if (!size) return;
        const matrix = matrixOf(panel);
        const totalTh = matrix.querySelector("thead th.total");
        const th = document.createElement("th");
        th.className = "vm-size-th";
        th.dataset.size = size;
        th.textContent = size;
        totalTh.before(th);
        matrix.querySelectorAll("tr.vm-row").forEach((row) => {
            const td = document.createElement("td");
            td.className = "vm-td";
            td.dataset.size = size;
            toAddButton(td);
            row.querySelector(".vm-total").before(td);
        });
        const sumTd = document.createElement("td");
        sumTd.className = "vm-sum-td";
        sumTd.dataset.size = size;
        matrix.querySelector("tr.vm-sum .vm-grand").before(sumTd);
        fillSizeSelect(panel);
        refresh(panel);
    }

    function addColor(panel) {
        const nameInput = panel.querySelector(".vm-new-color");
        const name = nameInput.value.trim();
        const hex = panel.querySelector(".vm-new-hex").value.toLowerCase();
        if (!name) {
            nameInput.focus();
            return;
        }
        const matrix = matrixOf(panel);
        const exists = Array.from(matrix.querySelectorAll("tr.vm-row")).some(
            (r) => r.dataset.color.trim().toLowerCase() === name.toLowerCase() && r.dataset.hex.toLowerCase() === hex
        );
        if (exists) {
            alert(`"${name}" is already in the table — change its numbers instead.`);
            return;
        }
        const row = document.createElement("tr");
        row.className = "vm-row";
        row.dataset.color = name;
        row.dataset.hex = hex;
        const colorTd = document.createElement("td");
        colorTd.className = "vm-color";
        const dot = document.createElement("i");
        dot.className = "color-dot";
        dot.style.background = hex;
        colorTd.append(dot, document.createTextNode(name)); // textContent: no HTML injection
        row.appendChild(colorTd);
        matrix.querySelectorAll("thead th.vm-size-th").forEach((th) => {
            const td = document.createElement("td");
            td.className = "vm-td";
            td.dataset.size = th.dataset.size;
            toAddButton(td);
            row.appendChild(td);
        });
        const totalTd = document.createElement("td");
        totalTd.className = "vm-total";
        row.appendChild(totalTd);
        matrix.querySelector("tr.vm-sum").before(row);
        nameInput.value = "";
        refresh(panel);
    }

    function collect(panel) {
        const variants = [];
        matrixOf(panel).querySelectorAll("tr.vm-row").forEach((row) => {
            row.querySelectorAll("td.vm-td").forEach((td) => {
                const input = td.querySelector(".vm-input");
                if (!input) return;
                variants.push({
                    size: td.dataset.size,
                    color: row.dataset.color,
                    colorHex: row.dataset.hex,
                    stock: Math.max(0, Math.floor(Number(input.value) || 0)),
                });
            });
        });
        return variants;
    }

    async function save(panel, button) {
        const variants = collect(panel);
        if (!variants.length) {
            alert("A product needs at least one size/color.");
            return;
        }
        button.disabled = true;
        button.textContent = "Saving…";
        try {
            await axios.post(`/admin/product/${productRowOf(panel).dataset.id}`, { productVariants: variants });
            window.location.reload();
        } catch (err) {
            const message = err?.response?.data?.message || "Could not save stock, please try again.";
            alert(message);
            button.disabled = false;
            button.textContent = "Save stock";
        }
    }

    tbody.addEventListener("click", (e) => {
        const panel = panelOf(e.target);
        if (!panel) return;
        if (e.target.closest(".vm-edit-btn")) enterEdit(panel);
        else if (e.target.closest(".vm-cancel")) exitEdit(panel);
        else if (e.target.closest(".vm-save")) save(panel, e.target.closest(".vm-save"));
        else if (e.target.closest(".vm-add-size")) addSize(panel);
        else if (e.target.closest(".vm-add-color")) addColor(panel);
        else if (e.target.closest(".vm-plus")) {
            toInput(e.target.closest("td.vm-td"), 0);
            refresh(panel);
        }
    });

    tbody.addEventListener("input", (e) => {
        if (e.target.classList.contains("vm-input")) refresh(panelOf(e.target));
    });
});
