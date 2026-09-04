console.log("Products frontend javascript file");

const ADULT_SIZE_OPTIONS = ["XS", "S", "M", "L", "XL", "XXL"];
const KIDS_SIZE_OPTIONS = ["2T", "3T", "4T", "5T", "6", "7", "8", "10", "12", "14"];
// EU shoe sizing — men's and women's scales differ for the same fit, so they're separate lists
const MEN_SHOE_SIZE_OPTIONS = ["EU 39", "EU 40", "EU 41", "EU 42", "EU 43", "EU 44", "EU 45", "EU 46", "EU 47"];
const WOMEN_SHOE_SIZE_OPTIONS = ["EU 35", "EU 36", "EU 37", "EU 38", "EU 39", "EU 40", "EU 41", "EU 42"];
const ONE_SIZE_OPTIONS = ["One Size"];

function currentSizeOptions() {
    const category = $(".product-category").val();
    const collection = $(".product-collection").val();
    if (category === "SHOES") return collection === "WOMAN" ? WOMEN_SHOE_SIZE_OPTIONS : MEN_SHOE_SIZE_OPTIONS;
    if (category === "BAGS" || category === "ACCESSORIES") return ONE_SIZE_OPTIONS;
    // CLOTHING (default)
    return collection === "KIDS" ? KIDS_SIZE_OPTIONS : ADULT_SIZE_OPTIONS;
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
    row.querySelector(".variant-stock").value = stock ?? 0;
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
        addVariantRow(null, "", "#1a1a1a", 0);
    });

    $(".product-collection").on("change", refreshVariantSizeOptions);
    $(".product-category").on("change", refreshVariantSizeOptions);

    $("#applyStockBtn").on("click", () => {
        const qty = Number($("#quickStockInput").val());
        if (!Number.isFinite(qty) || qty < 0) {
            alert("Please enter a valid stock number (0 or more).");
            return;
        }
        const rows = document.querySelectorAll("#variant-rows .variant-stock");
        if (!rows.length) {
            alert("Add at least one size/color first.");
            return;
        }
        rows.forEach((input) => { input.value = qty; });
    });

    $("#process-btn").on("click", () => {
        $(".dish-container").slideToggle(500);
        $("#process-btn").css("display", "none");
    });

    $("#cancel-btn").on("click", () => {
        $(".dish-container").slideToggle(100);
        $("#process-btn").css("display", "flex");
    });

    $(".new-product-status").on("change", async function (e) {
       const id = e.target.id;
       const productStatus = $(`#${id}.new-product-status`).val();
       console.log("productStatus", productStatus);

       try {
        const response = await axios.post(`/admin/product/${id}`, {
           productStatus: productStatus,
        });
        console.log("response:", response);
        const result = response.data;
        if (result.data) {
            console.log("product updated!");
            $(".new-product-status").blur();
        } else alert("product update failed!");
       } catch (err) {
        console.log(err);
        alert("product update failed!")
       }
    });
});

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

    const zeroStockCount = variants.filter((v) => !v.stock).length;
    if (zeroStockCount === variants.length) {
        const proceed = confirm(
            "Every size/color has 0 stock, so this product will show as \"Out of stock\" everywhere. " +
            "Fill in the stock quantity per row (or use \"Apply to all\") before saving, unless that's intentional. Save anyway?"
        );
        if (!proceed) return false;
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
