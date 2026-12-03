
/*
==========================================
PROF IA MEDIA PARTNERS
withdrawals.js
Source unique du solde :
dashboard-stats
Minimum de retrait :
settings-service.js -> get-settings
==========================================
*/

let minimumWithdrawalValue = null;

document.addEventListener("DOMContentLoaded", initWithdrawals);

async function initWithdrawals() {
    const {
        data: { session }
    } = await sb.auth.getSession();

    if (!session) {
        window.location.href = "login.html";
        return;
    }

    try {
        await applyMinimumWithdrawal();
    } catch (error) {
        console.error("Erreur minimum retrait :", error);
        alert("Impossible de charger le minimum de retrait configuré.");
        return;
    }

    await loadAvailableBalance(session);
}

async function applyMinimumWithdrawal() {
    const settings = await loadSettings();

    const minimum = Number(settings?.minimum_withdrawal);

    if (!Number.isFinite(minimum) || minimum < 0) {
        throw new Error("Montant minimum absent ou invalide.");
    }

    minimumWithdrawalValue = minimum;

    const amountInput = document.getElementById("amount");

    if (!amountInput) {
        throw new Error("Champ montant introuvable.");
    }

    // Application dynamique de la valeur configurée dans l'admin
    amountInput.min = String(minimum);
    amountInput.placeholder =
        `Minimum : ${minimum.toLocaleString("fr-FR")} FCFA`;

    amountInput.setAttribute("step", "1");

    console.log(
        "Minimum de retrait appliqué :",
        minimum,
        "FCFA"
    );
}

async function loadAvailableBalance(session) {
    const { data, error } = await sb.functions.invoke(
        "dashboard-stats",
        {
            headers: {
                Authorization: `Bearer ${session.access_token}`
            }
        }
    );

    if (error) {
        console.error("Erreur dashboard-stats :", error);
        alert("Impossible de charger votre solde disponible.");
        return;
    }

    const availableBalance = Number(data.availableBalance ?? 0);

    document.getElementById("availableBalance").textContent =
        `${availableBalance.toLocaleString("fr-FR")} FCFA`;

    await loadPaymentMethods();
}

const form = document.getElementById("withdrawForm");
const method = document.getElementById("method");
const paymentLabel = document.getElementById("paymentLabel");
const paymentDetails = document.getElementById("paymentDetails");

form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const button = form.querySelector('[type="submit"]');

    if (minimumWithdrawalValue === null) {
        alert("Le minimum de retrait n'a pas pu être chargé.");
        return;
    }

    const amount = Number(
        document.getElementById("amount").value
    );

    const availableBalance = Number(
        document
            .getElementById("availableBalance")
            .textContent
            .replace("FCFA", "")
            .replace(/\s/g, "")
            .replace(/,/g, ".")
    );

    if (!Number.isFinite(amount) || amount <= 0) {
        alert("Veuillez saisir un montant valide.");
        return;
    }

    if (amount < minimumWithdrawalValue) {
        alert(
            `Le montant minimum de retrait est de ${minimumWithdrawalValue.toLocaleString("fr-FR")} FCFA.`
        );
        return;
    }

    if (amount > availableBalance) {
        alert("Le montant demandé dépasse votre solde disponible.");
        return;
    }

    const {
        data: { session }
    } = await sb.auth.getSession();

    if (!session) {
        alert("Votre session a expiré.");
        window.location.href = "login.html";
        return;
    }

    button.disabled = true;
    button.textContent = "Envoi en cours...";

    try {
        const { error } = await sb.functions.invoke(
            "withdraw-request",
            {
                body: {
                    amount,
                    paymentMethod: method.value,
                    paymentDetails: paymentDetails.value
                },
                headers: {
                    Authorization: `Bearer ${session.access_token}`
                }
            }
        );

        if (error) {
            console.error(error);
            alert("Impossible d'envoyer la demande de retrait.");
            return;
        }

        alert(
            "Votre demande de retrait a été enregistrée avec succès."
        );

        form.reset();

        await applyMinimumWithdrawal();
        await loadAvailableBalance(session);

    } catch (error) {
        console.error("Erreur demande retrait :", error);
        alert("Une erreur est survenue lors de la demande.");

    } finally {
        button.disabled = false;
        button.textContent = "Envoyer la demande";
    }
});

method.addEventListener("change", () => {
    switch (method.value) {
        case "Wave":
            paymentLabel.textContent = "Numéro Wave";
            paymentDetails.placeholder = "Ex : 0701234567";
            break;

        case "Orange Money":
            paymentLabel.textContent = "Numéro Orange Money";
            paymentDetails.placeholder = "Ex : 0701234567";
            break;

        case "MTN Money":
            paymentLabel.textContent = "Numéro MTN Money";
            paymentDetails.placeholder = "Ex : 0501234567";
            break;

        case "Moov Money":
            paymentLabel.textContent = "Numéro Moov Money";
            paymentDetails.placeholder = "Ex : 0101234567";
            break;

        default:
            paymentLabel.textContent =
                "Numéro ou informations de paiement";

            paymentDetails.placeholder =
                "Ex : 0701234567";
    }
});

async function loadPaymentMethods() {
    const methods = [
        "Wave",
        "Orange Money",
        "MTN Money",
        "Moov Money"
    ];

    method.innerHTML = "";

    const placeholder = document.createElement("option");

    placeholder.value = "";
    placeholder.textContent = "Choisir un opérateur";
    placeholder.disabled = true;
    placeholder.selected = true;

    method.appendChild(placeholder);

    methods.forEach(paymentMethod => {
        const option = document.createElement("option");

        option.value = paymentMethod;
        option.textContent = paymentMethod;

        method.appendChild(option);
    });

    paymentLabel.textContent =
        "Numéro ou informations de paiement";

    paymentDetails.placeholder =
        "Sélectionnez un opérateur";
}
