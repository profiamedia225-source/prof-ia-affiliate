
/*
==========================================================
PROF IA MEDIA PARTNERS
payment.js - Paiement JEKO sécurisé
==========================================================
*/

const client = window.sb;
const API_URL = window.SUPABASE_URL;

let currentUser = null;
let currentProduct = null;

const ALLOWED_PAYMENT_METHODS = [
    "wave",
    "orange",
    "mtn",
    "moov"
];

function fail(message) {
    throw new Error(message);
}

// ======================================================
// 1. CHARGER L'UTILISATEUR
// ======================================================

async function loadUser() {
    const {
        data: { user },
        error
    } = await client.auth.getUser();

    if (error || !user) {
        fail("Votre session a expiré. Veuillez vous reconnecter.");
    }

    currentUser = user;
    return user;
}

// ======================================================
// 2. CHARGER LE PRODUIT POUR AFFICHAGE
// Le prix affiché n'est jamais utilisé pour créer
// la commande. Le serveur relit le prix dans Supabase.
// ======================================================

async function loadProduct() {
    const params = new URLSearchParams(
        window.location.search
    );

    const productCode = params.get("product");

    if (!productCode) {
        fail("Produit non spécifié.");
    }

    const { data, error } = await client
        .from("products")
        .select(
            "product_code, product_name, price, currency, status"
        )
        .eq("product_code", productCode)
        .eq("status", true)
        .maybeSingle();

    if (error || !data) {
        console.error("Erreur produit :", error);
        fail("Produit introuvable ou inactif.");
    }

    if (
        String(data.currency || "XOF").toUpperCase() !== "XOF"
    ) {
        fail("Ce produit ne peut pas être payé en XOF.");
    }

    currentProduct = data;

    const nameElement =
        document.getElementById("productName");

    const priceElement =
        document.getElementById("productPrice");

    if (nameElement) {
        nameElement.textContent = data.product_name;
    }

    if (priceElement) {
        priceElement.textContent =
            Number(data.price).toLocaleString("fr-FR") +
            " " +
            (data.currency || "XOF");
    }

    return data;
}

// ======================================================
// 3. APPELER LA FONCTION SERVEUR DE CRÉATION
// ======================================================

async function createOrder(paymentMethod, session) {
    const response = await fetch(
        `${API_URL}/functions/v1/create-jeko-order`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${session.access_token}`,
                "apikey": window.SUPABASE_ANON_KEY
            },
            body: JSON.stringify({
                productCode: currentProduct.product_code,
                paymentMethod
            })
        }
    );

    const responseText = await response.text();

    let result = {};

    try {
        result = responseText
            ? JSON.parse(responseText)
            : {};
    } catch {
        console.error(
            "Réponse création commande non JSON :",
            responseText
        );

        fail("Réponse invalide du serveur de commande.");
    }

    if (!response.ok || !result.success || !result.order?.id) {
        console.error(
            "Erreur création commande :",
            response.status,
            result
        );

        fail(
            result.message ||
            "Impossible de créer votre commande."
        );
    }

    return result.order;
}

// ======================================================
// 4. INITIALISER LE PAIEMENT JEKO
// ======================================================

async function initializeJekoPayment(
    orderId,
    paymentMethod,
    session
) {
    const response = await fetch(
        `${API_URL}/functions/v1/create-jeko-payment`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${session.access_token}`,
                "apikey": window.SUPABASE_ANON_KEY
            },
            body: JSON.stringify({
                orderId,
                paymentMethod
            })
        }
    );

    const responseText = await response.text();

    let result = {};

    try {
        result = responseText
            ? JSON.parse(responseText)
            : {};
    } catch {
        console.error(
            "Réponse initialisation JEKO non JSON :",
            responseText
        );

        fail("Réponse invalide du serveur de paiement.");
    }

    if (!response.ok || !result.success) {
        console.error(
            "Erreur initialisation JEKO :",
            response.status,
            result
        );

        fail(
            result.message ||
            "JEKO n'a pas pu initialiser le paiement."
        );
    }

    const redirectUrl =
        result.redirectUrl ||
        result.redirect_url ||
        result.data?.redirectUrl ||
        result.data?.redirect_url;

    if (
        typeof redirectUrl !== "string" ||
        !redirectUrl.startsWith("https://")
    ) {
        console.error("Lien JEKO invalide :", result);
        fail("Lien de paiement JEKO introuvable.");
    }

    return redirectUrl;
}

// ======================================================
// 5. PROCESSUS COMPLET DE PAIEMENT
// ======================================================

async function preparePayment() {
    const button =
        document.getElementById("payButton");

    const methodSelect =
        document.getElementById("paymentMethod");

    if (!button || !methodSelect) {
        alert(
            "Éléments de paiement introuvables sur cette page."
        );
        return;
    }

    const paymentMethod =
        methodSelect.value.trim().toLowerCase();

    if (!ALLOWED_PAYMENT_METHODS.includes(paymentMethod)) {
        alert(
            "Veuillez sélectionner Wave, Orange Money, MTN Money ou Moov Money."
        );

        methodSelect.focus();
        return;
    }

    try {
        button.disabled = true;
        button.textContent = "Préparation de la commande...";

        if (
            !client ||
            !API_URL ||
            !window.SUPABASE_ANON_KEY
        ) {
            fail("Configuration Supabase introuvable.");
        }

        // Vérifier la session.
        await loadUser();

        const {
            data: { session },
            error: sessionError
        } = await client.auth.getSession();

        if (sessionError || !session) {
            fail(
                "Session utilisateur introuvable. Veuillez vous reconnecter."
            );
        }

        // Charger le produit pour l'affichage.
        await loadProduct();

        // Créer la commande côté serveur.
        button.textContent = "Création de la commande...";

        const order = await createOrder(
            paymentMethod,
            session
        );

        // Initialiser le paiement JEKO.
        button.textContent = "Initialisation du paiement JEKO...";

        const redirectUrl = await initializeJekoPayment(
            order.id,
            paymentMethod,
            session
        );

        // Redirection vers JEKO.
        button.textContent = "Redirection vers JEKO...";

        window.location.assign(redirectUrl);

    } catch (error) {
        console.error("Erreur paiement :", error);

        alert(
            error instanceof Error
                ? error.message
                : "Une erreur est survenue pendant le paiement."
        );

        button.disabled = false;
        button.textContent = "PAYER MAINTENANT";
    }
}

// ======================================================
// 6. INITIALISATION DE LA PAGE
// ======================================================

window.addEventListener("DOMContentLoaded", () => {
    const button =
        document.getElementById("payButton");

    if (!button) {
        console.error("Bouton payButton introuvable.");
        return;
    }

    console.log("payment.js JEKO sécurisé chargé.");
});
