
/*
====================================================
PROF IA MEDIA PARTNERS
Gestion des Produits avec images
====================================================
*/

let products = [];
let productToDelete = null;

const PRODUCT_IMAGE_MAX_SIZE = 5 * 1024 * 1024;
const PRODUCT_IMAGE_BUCKET = "product-images";

const modal = document.getElementById("productModal");
const productForm = document.getElementById("productForm");

const imageInput = document.getElementById("productImage");
const imagePreview = document.getElementById("productImagePreview");
const imagePreviewMessage = document.getElementById("imagePreviewMessage");

let selectedImageFile = null;
let temporaryPreviewUrl = null;

/* ====================================================
   INITIALISATION
==================================================== */

document.addEventListener("DOMContentLoaded", async () => {
    try {
        await initPage();
        initImagePreview();
    } catch (error) {
        console.error(error);
        showToast("Impossible de charger les produits.", "error");
    }
});

async function initPage() {
    await loadProducts();
}

/* ====================================================
   CHARGEMENT DES PRODUITS
==================================================== */

async function loadProducts() {

    const {
        data: { session }
    } = await sb.auth.getSession();

    if (!session) {
        window.location.href = "login.html";
        return;
    }

    const { data, error } = await sb.functions.invoke(
        "admin-products",
        { body: {} }
    );

    if (error) throw error;

    products = data.products || [];

    renderStats(data.stats);
    applyFilters();
}

function renderStats(stats) {

    document.getElementById("totalProducts").textContent =
        stats.total ?? 0;

    document.getElementById("activeProducts").textContent =
        stats.active ?? 0;

    document.getElementById("inactiveProducts").textContent =
        stats.inactive ?? 0;

    document.getElementById("totalValue").textContent =
        Number(stats.totalValue || 0).toLocaleString("fr-FR") + " FCFA";
}

/* ====================================================
   AFFICHAGE DU TABLEAU
==================================================== */

function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function renderProducts(list) {

    const tbody = document.getElementById("productsTableBody");

    tbody.innerHTML = "";

    if (!list.length) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align:center;padding:40px;">
                    Aucun produit disponible.
                </td>
            </tr>
        `;
        return;
    }

    list.forEach(product => {

        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${escapeHtml(product.product_name)}</td>

            <td>${Number(product.price || 0).toLocaleString("fr-FR")}</td>

            <td>${escapeHtml(product.commission_rate ?? "-")} %</td>

            <td>${escapeHtml(product.currency || "XOF")}</td>

            <td>${product.status ? "🟢 Actif" : "🔴 Inactif"}</td>

            <td>
                ${product.created_at
                    ? new Date(product.created_at).toLocaleDateString("fr-FR")
                    : "-"}
            </td>

            <td>
                <div class="action-buttons">

                    <button
                        class="btn-primary btn-edit-product"
                        data-id="${escapeHtml(product.id)}">
                        Modifier
                    </button>

                    <button
                        class="btn-danger btn-delete-product"
                        data-id="${escapeHtml(product.id)}"
                        data-name="${escapeHtml(product.product_name)}">
                        Supprimer
                    </button>

                </div>
            </td>
        `;

        tbody.appendChild(row);
    });
}

/* ====================================================
   APERÇU DE L'IMAGE
==================================================== */

function initImagePreview() {

    imageInput.addEventListener("change", () => {

        const file = imageInput.files[0];

        selectedImageFile = null;

        if (temporaryPreviewUrl) {
            URL.revokeObjectURL(temporaryPreviewUrl);
            temporaryPreviewUrl = null;
        }

        if (!file) {
            return;
        }

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {
            imageInput.value = "";
            showToast("Format non autorisé. Choisissez JPG, PNG ou WEBP.", "error");
            return;
        }

        if (file.size > PRODUCT_IMAGE_MAX_SIZE) {
            imageInput.value = "";
            showToast("L'image ne doit pas dépasser 5 Mo.", "error");
            return;
        }

        selectedImageFile = file;

        temporaryPreviewUrl = URL.createObjectURL(file);

        imagePreview.src = temporaryPreviewUrl;
        imagePreview.style.display = "block";

        imagePreviewMessage.textContent =
            "Nouvelle image sélectionnée : " + file.name;
    });
}

function resetImageSelection() {

    selectedImageFile = null;
    imageInput.value = "";

    if (temporaryPreviewUrl) {
        URL.revokeObjectURL(temporaryPreviewUrl);
        temporaryPreviewUrl = null;
    }

    imagePreview.removeAttribute("src");
    imagePreview.style.display = "none";

    imagePreviewMessage.textContent =
        "Sélectionnez une image JPG, PNG ou WEBP. Taille maximale : 5 Mo.";
}

function showExistingImage(url) {

    resetImageSelection();

    if (!url) return;

    imagePreview.src = url;
    imagePreview.style.display = "block";

    imagePreviewMessage.textContent =
        "Image actuelle du produit. Choisissez une nouvelle image pour la remplacer.";
}

/* ====================================================
   MODALE DE CRÉATION
==================================================== */

const btnNewProduct = document.getElementById("btnNewProduct");
const closeBtn = document.getElementById("closeProductModal");
const cancelBtn = document.getElementById("cancelProduct");

btnNewProduct.addEventListener("click", () => {

    document.getElementById("modalTitle").textContent = "Nouveau produit";

    productForm.reset();

    document.getElementById("productId").value = "";
    document.getElementById("currentImageUrl").value = "";
    document.getElementById("productStatus").checked = true;

    resetImageSelection();

    modal.style.display = "flex";
});

closeBtn.addEventListener("click", closeProductModal);
cancelBtn.addEventListener("click", closeProductModal);

function closeProductModal() {
    modal.style.display = "none";
}

modal.addEventListener("click", event => {
    if (event.target === modal) {
        closeProductModal();
    }
});

/* ====================================================
   SAUVEGARDE PRODUIT ET IMAGE
==================================================== */

productForm.addEventListener("submit", async event => {

    event.preventDefault();

    const saveButton = document.getElementById("saveProduct");

    saveButton.disabled = true;
    saveButton.textContent = "⏳ Enregistrement...";

    try {

        const body = {

            id: document.getElementById("productId").value || null,

            product_name:
                document.getElementById("productName").value.trim(),

            product_code:
                document.getElementById("productCode").value.trim(),

            description:
                document.getElementById("description").value.trim(),

            price: Number(
                document.getElementById("productPrice").value
            ),

            currency:
                document.getElementById("currency").value,

            commission_rate: Number(
                document.getElementById("commissionRate").value
            ),

            systeme_course_url:
                document.getElementById("courseUrl").value.trim(),

            status:
                document.getElementById("productStatus").checked,

            image_url:
                document.getElementById("currentImageUrl").value || null,

            image_file: null
        };

        // Conversion de l'image en Base64 pour la transmettre
        // à la fonction Supabase Edge Function.
        if (selectedImageFile) {

            const base64 = await fileToBase64(selectedImageFile);

            body.image_file = {
                name: selectedImageFile.name,
                type: selectedImageFile.type,
                data: base64
            };
        }

        const { data, error } = await sb.functions.invoke(
            "admin-save-product",
            { body }
        );

        if (error) throw error;

        if (!data || !data.success) {
            throw new Error(data?.error || "Enregistrement impossible.");
        }

        closeProductModal();

        productForm.reset();

        document.getElementById("productStatus").checked = true;
        document.getElementById("currentImageUrl").value = "";

        resetImageSelection();

        await loadProducts();

        showToast("Produit enregistré avec succès.", "success");

    } catch (error) {

        console.error("ERREUR ENREGISTREMENT PRODUIT :", error);

        showToast(
            error.message || "Erreur lors de l'enregistrement.",
            "error"
        );

    } finally {

        saveButton.disabled = false;
        saveButton.textContent = "💾 Enregistrer";
    }
});

function fileToBase64(file) {

    return new Promise((resolve, reject) => {

        const reader = new FileReader();

        reader.onload = () => {

            const result = String(reader.result);

            const base64 = result.split(",")[1];

            if (!base64) {
                reject(new Error("Impossible de lire l'image."));
                return;
            }

            resolve(base64);
        };

        reader.onerror = () => {
            reject(new Error("Erreur pendant la lecture de l'image."));
        };

        reader.readAsDataURL(file);
    });
}

/* ====================================================
   MODIFICATION PRODUIT
==================================================== */

function editProduct(productId) {

    const product = products.find(p => String(p.id) === String(productId));

    if (!product) return;

    document.getElementById("modalTitle").textContent =
        "Modifier un produit";

    document.getElementById("productId").value =
        product.id;

    document.getElementById("productName").value =
        product.product_name || "";

    document.getElementById("productCode").value =
        product.product_code || "";

    document.getElementById("description").value =
        product.description || "";

    document.getElementById("productPrice").value =
        product.price ?? "";

    document.getElementById("currency").value =
        product.currency || "XOF";

    document.getElementById("commissionRate").value =
        product.commission_rate ?? "";

    document.getElementById("courseUrl").value =
        product.systeme_course_url || "";

    document.getElementById("productStatus").checked =
        !!product.status;

    document.getElementById("currentImageUrl").value =
        product.image_url || "";

    showExistingImage(product.image_url);

    modal.style.display = "flex";
}

document.addEventListener("click", event => {

    const button = event.target.closest(".btn-edit-product");

    if (!button) return;

    editProduct(button.dataset.id);
});

/* ====================================================
   SUPPRESSION PRODUIT
==================================================== */

const deleteModal = document.getElementById("deleteProductModal");

document.addEventListener("click", event => {

    const button = event.target.closest(".btn-delete-product");

    if (!button) return;

    productToDelete = button.dataset.id;

    document.getElementById("deleteProductMessage").textContent =
        `Voulez-vous vraiment supprimer le produit "${button.dataset.name}" ?`;

    deleteModal.style.display = "flex";
});

document.getElementById("closeDeleteModal").addEventListener("click", () => {
    deleteModal.style.display = "none";
});

document.getElementById("cancelDelete").addEventListener("click", () => {
    deleteModal.style.display = "none";
});

deleteModal.addEventListener("click", event => {
    if (event.target === deleteModal) {
        deleteModal.style.display = "none";
    }
});

/* ====================================================
   SUPPRESSION DÉFINITIVE
==================================================== */

document.getElementById("confirmDelete").addEventListener("click", async () => {

    if (!productToDelete) return;

    const button = document.getElementById("confirmDelete");

    button.disabled = true;
    button.textContent = "⏳ Suppression...";

    try {

        const { error } = await sb.functions.invoke(
            "admin-delete-product",
            {
                body: {
                    id: productToDelete
                }
            }
        );

        if (error) throw error;

        deleteModal.style.display = "none";
        productToDelete = null;

        await loadProducts();

        showToast("Produit supprimé avec succès.", "success");

    } catch (error) {

        console.error(error);

        showToast(
            error.message || "Erreur lors de la suppression.",
            "error"
        );

    } finally {

        button.disabled = false;
        button.textContent = "🗑 Supprimer";
    }
});

/* ====================================================
   RECHERCHE ET FILTRES
==================================================== */

const searchInput = document.getElementById("searchProduct");
const statusFilter = document.getElementById("statusFilter");

searchInput.addEventListener("input", applyFilters);
statusFilter.addEventListener("change", applyFilters);

function applyFilters() {

    const keyword = searchInput.value.trim().toLowerCase();
    const status = statusFilter.value;

    const filtered = products.filter(product => {

        const matchSearch =
            (product.product_name || "").toLowerCase().includes(keyword) ||
            (product.product_code || "").toLowerCase().includes(keyword) ||
            (product.description || "").toLowerCase().includes(keyword);

        let matchStatus = true;

        if (status === "true") {
            matchStatus = product.status === true;
        } else if (status === "false") {
            matchStatus = product.status === false;
        }

        return matchSearch && matchStatus;
    });

    renderProducts(filtered);

}
