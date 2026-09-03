console.log("Products frontend javascript file");

const SIZE_OPTIONS = ["XS", "S", "M", "L", "XL", "XXL"];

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

    const sizeOptionsHtml = SIZE_OPTIONS.map((s) => `<option value="${s}">${s}</option>`).join("");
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

    row.querySelector(".variant-size").value = size || "M";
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
        addVariantRow("M", "", "#1a1a1a", 0);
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

    document.getElementById("productVariants").value = JSON.stringify(variants);
    return true;
}

function previewFileHandler(input, order) {
    const imgClassName = input.className,
     file = $(`.${imgClassName}`).get(0).files[0],
     fileType = file ["type"],
     validImageType = ["image/jpg", "image/jpeg", "image/png"];
     if (!validImageType.includes(fileType)) {
                alert("Please inseart only jpeg, jpg and png!");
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
