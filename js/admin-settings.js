
console.log("admin-settings.js chargé");

document.addEventListener("DOMContentLoaded", async () => {
    const saveButton = document.getElementById("saveSettings");

    if (!saveButton) {
        console.error("Bouton saveSettings introuvable.");
        return;
    }

    saveButton.addEventListener("click", saveSettings);

    await loadSettings();
});

// ==========================================
// CHARGEMENT DES PARAMÈTRES
// ==========================================

async function loadSettings() {
    try {
        const {
            data: { session },
            error: sessionError
        } = await sb.auth.getSession();

        if (sessionError || !session) {
            alert("Session expirée. Veuillez vous reconnecter.");
            return;
        }

        const { data, error } = await sb.functions.invoke(
            "admin-settings",
            {
                headers: {
                    Authorization: `Bearer ${session.access_token}`
                }
            }
        );

        if (error) {
            console.error("Erreur admin-settings :", error);
            alert("Impossible de charger les paramètres.");
            return;
        }

        if (!Array.isArray(data)) {
            console.error("Format des paramètres invalide :", data);
            alert("Les paramètres reçus sont invalides.");
            return;
        }

        fillSettings(data);

        const minimum = data.find(
            setting => setting.setting_key === "minimum_withdrawal"
        );

        if (minimum) {
            console.log(
                "Retrait minimum chargé :",
                minimum.setting_value,
                "FCFA"
            );
        } else {
            console.warn(
                "Le paramètre minimum_withdrawal est absent de Supabase."
            );
        }

    } catch (err) {
        console.error("Erreur chargement paramètres :", err);
        alert("Une erreur est survenue pendant le chargement.");
    }
}

// ==========================================
// REMPLISSAGE DES CHAMPS
// ==========================================

function fillSettings(settings) {
    settings.forEach(setting => {
        const field = document.getElementById(setting.setting_key);

        if (!field) return;

        field.value = setting.setting_value ?? "";
    });
}

// ==========================================
// ENREGISTREMENT DES PARAMÈTRES
// ==========================================

async function saveSettings() {
    const button = document.getElementById("saveSettings");

    const minimumField = document.getElementById("minimum_withdrawal");

    if (!button) return;

    // Vérification du champ retrait minimum
    if (minimumField) {
        const minimum = Number(minimumField.value);

        if (
            minimumField.value.trim() === "" ||
            !Number.isFinite(minimum) ||
            minimum < 0
        ) {
            alert("Veuillez saisir un montant minimum valide.");
            minimumField.focus();
            return;
        }
    }

    const settings = [];

    document.querySelectorAll(".settings-input").forEach(field => {
        settings.push({
            setting_key: field.id,
            setting_value: field.value
        });
    });

    if (settings.length === 0) {
        alert("Aucun paramètre à enregistrer.");
        return;
    }

    button.disabled = true;
    button.innerHTML = "⏳ Enregistrement...";

    try {
        const {
            data: { session },
            error: sessionError
        } = await sb.auth.getSession();

        if (sessionError || !session) {
            alert("Session expirée. Veuillez vous reconnecter.");
            return;
        }

        const { data, error } = await sb.functions.invoke(
            "admin-update-settings",
            {
                body: settings,
                headers: {
                    Authorization: `Bearer ${session.access_token}`
                }
            }
        );

        if (error) {
            console.error("Erreur admin-update-settings :", error);
            alert("Erreur lors de l'enregistrement des paramètres.");
            return;
        }

        if (data?.success !== true) {
            console.error("Enregistrement non confirmé :", data);
            alert(
                data?.error ||
                "Supabase n'a pas confirmé l'enregistrement."
            );
            return;
        }

        button.innerHTML = "✅ Paramètres enregistrés";

        console.log("Paramètres enregistrés :", settings);

        // Recharger les valeurs depuis Supabase
        await loadSettings();

    } catch (err) {
        console.error("Erreur interne :", err);
        alert("Une erreur interne est survenue.");
    } finally {
        button.disabled = false;

        setTimeout(() => {
            button.innerHTML = "💾 Enregistrer les modifications";
        }, 2000);
    }
}
