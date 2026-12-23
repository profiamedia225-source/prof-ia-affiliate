
/*
==========================================
PROF IA MEDIA PARTNERS
ADMIN DASHBOARD
STATISTIQUES + GESTION DES ROLES
RECHERCHE DES UTILISATEURS
==========================================
*/

let roleSearchTerm = "";
let roleSearchTimer = null;

document.addEventListener("DOMContentLoaded", async () => {
    try {
        await loadDashboardStats();
        await initializeRoleManagement();
    } catch (err) {
        console.error(err);
        alert("Impossible de charger le Dashboard.");
    }
});

/* =====================================
   STATISTIQUES DU DASHBOARD
===================================== */

async function loadDashboardStats() {
    const { data, error } = await sb.functions.invoke(
        "admin-dashboard-stats"
    );

    if (error) {
        console.error(error);
        return;
    }

    updateDashboard(data);
}

/* =====================================
   AFFICHAGE DES STATISTIQUES
===================================== */

function updateDashboard(stats) {
    document.getElementById("totalProfiles").textContent =
        stats.totalProfiles ?? 0;

    document.getElementById("totalOrders").textContent =
        stats.totalOrders ?? 0;

    document.getElementById("totalRevenue").textContent =
        formatMoney(stats.totalRevenue);

    document.getElementById("totalCommissions").textContent =
        formatMoney(stats.totalCommissions);

    document.getElementById("pendingWithdrawals").textContent =
        stats.pendingWithdrawals ?? 0;

    document.getElementById("paidWithdrawals").textContent =
        stats.paidWithdrawals ?? 0;

    document.getElementById("rejectedWithdrawals").textContent =
        stats.rejectedWithdrawals ?? 0;

    document.getElementById("totalClicks").textContent =
        stats.totalClicks ?? 0;

    document.getElementById("totalProducts").textContent =
        stats.totalProducts ?? 0;

    document.getElementById("unreadNotifications").textContent =
        stats.unreadNotifications ?? 0;
}

/* =====================================
   FORMAT MONÉTAIRE
===================================== */

function formatMoney(value) {
    return Number(value || 0)
        .toLocaleString("fr-FR") + " FCFA";
}

/* =====================================
   INITIALISATION GESTION DES RÔLES
===================================== */

async function initializeRoleManagement() {
    const section = document.getElementById(
        "roleManagementSection"
    );

    if (!section) return;

    try {
        const {
            data: { user },
            error: authError
        } = await sb.auth.getUser();

        if (authError || !user) {
            console.error(
                "Utilisateur non authentifié",
                authError
            );
            return;
        }

        const {
            data: profile,
            error: profileError
        } = await sb
            .from("profiles")
            .select("id, role")
            .eq("id", user.id)
            .single();

        if (profileError || !profile) {
            console.error(
                "Impossible de vérifier le rôle",
                profileError
            );
            return;
        }

        // Seul le Super Admin voit cette rubrique.
        if (profile.role !== "super_admin") {
            section.hidden = true;
            return;
        }

        section.hidden = false;

        initializeRoleSearch();

    } catch (error) {
        console.error(
            "Erreur initialisation gestion des rôles :",
            error
        );
    }
}

/* =====================================
   INSTALLATION DE LA BARRE DE RECHERCHE
===================================== */

function initializeRoleSearch() {
    const tbody = document.getElementById("rolesTableBody");
    const status = document.getElementById("roleManagementStatus");

    if (!tbody || !status) {
        console.error(
            "Éléments de gestion des rôles introuvables."
        );
        return;
    }

    // Évite de créer plusieurs barres de recherche.
    if (document.getElementById("roleUserSearch")) return;

    const table = tbody.closest("table");

    const searchContainer = document.createElement("div");
    searchContainer.className = "role-search-container";
    searchContainer.style.margin = "20px 0";
    searchContainer.style.width = "100%";

    const label = document.createElement("label");
    label.htmlFor = "roleUserSearch";
    label.textContent = "Rechercher un utilisateur";
    label.style.display = "block";
    label.style.marginBottom = "8px";
    label.style.fontWeight = "600";

    const input = document.createElement("input");
    input.type = "search";
    input.id = "roleUserSearch";
    input.placeholder = "Saisir un nom ou une adresse e-mail...";
    input.autocomplete = "off";
    input.style.width = "100%";
    input.style.maxWidth = "500px";
    input.style.padding = "12px";
    input.style.border = "1px solid #ccc";
    input.style.borderRadius = "8px";
    input.style.boxSizing = "border-box";

    const information = document.createElement("small");
    information.textContent =
        "Saisissez au moins 2 caractères. Maximum 20 résultats par recherche.";
    information.style.display = "block";
    information.style.marginTop = "7px";
    information.style.color = "#777";

    searchContainer.appendChild(label);
    searchContainer.appendChild(input);
    searchContainer.appendChild(information);

    if (table && table.parentElement) {
        table.parentElement.insertBefore(
            searchContainer,
            table
        );
    } else {
        status.parentElement.insertBefore(
            searchContainer,
            status
        );
    }

    // Aucune liste n'est chargée au démarrage.
    tbody.innerHTML = "";

    status.textContent =
        "Effectuez une recherche pour afficher un utilisateur.";

    input.addEventListener("input", () => {
        clearTimeout(roleSearchTimer);

        roleSearchTerm = input.value.trim();

        if (roleSearchTerm.length < 2) {
            tbody.innerHTML = "";

            status.textContent =
                "Saisissez au moins 2 caractères pour lancer la recherche.";

            return;
        }

        status.textContent = "Recherche en cours...";

        roleSearchTimer = setTimeout(() => {
            loadUsersForRoleManagement(roleSearchTerm);
        }, 400);
    });
}

/* =====================================
   RECHERCHE DES UTILISATEURS
   MAXIMUM 20 RÉSULTATS
===================================== */

async function loadUsersForRoleManagement(searchTerm) {
    const tbody = document.getElementById("rolesTableBody");
    const status = document.getElementById("roleManagementStatus");

    if (!tbody || !status) return;

    const term = String(searchTerm || "").trim();

    if (term.length < 2) {
        tbody.innerHTML = "";
        status.textContent = "Saisissez au moins 2 caractères.";
        return;
    }

    tbody.innerHTML = "";
    status.textContent = "Recherche en cours...";

    // Évite les caractères pouvant perturber la syntaxe OR de PostgREST.
    const safeTerm = term.replace(/[(),%_]/g, " ").trim();

    if (safeTerm.length < 2) {
        status.textContent = "Terme de recherche invalide.";
        return;
    }

    const {
        data: users,
        error
    } = await sb
        .from("profiles")
        .select("id, fullname, email, role")
        .or(
            `fullname.ilike.%${safeTerm}%,email.ilike.%${safeTerm}%`
        )
        .order("created_at", {
            ascending: false
        })
        .limit(20);

    if (error) {
        console.error("Erreur recherche utilisateurs :", error);

        status.textContent =
            "Erreur lors de la recherche. Réessayez.";

        return;
    }

    // Ignore une réponse ancienne si une autre recherche a été lancée.
    const currentInput = document.getElementById("roleUserSearch");

    if (
        currentInput &&
        currentInput.value.trim() !== term
    ) {
        return;
    }

    if (!users || users.length === 0) {
        tbody.innerHTML = "";

        status.textContent =
            "Aucun utilisateur trouvé pour cette recherche.";

        return;
    }

    users.forEach(user => {
        const tr = document.createElement("tr");

        // Nom
        const nameCell = document.createElement("td");
        nameCell.textContent =
            user.fullname || "Nom non renseigné";

        // Email
        const emailCell = document.createElement("td");
        emailCell.textContent =
            user.email || "Email non renseigné";

        // Rôle actuel
        const currentRoleCell = document.createElement("td");

        const badge = document.createElement("span");
        badge.className = "role-badge";
        badge.textContent = getRoleLabel(user.role);

        currentRoleCell.appendChild(badge);

        // Nouveau rôle
        const selectCell = document.createElement("td");

        const select = document.createElement("select");
        select.className = "role-select";

        const affiliateOption = document.createElement("option");
        affiliateOption.value = "affiliate";
        affiliateOption.textContent = "Affilié";

        const adminOption = document.createElement("option");
        adminOption.value = "admin";
        adminOption.textContent = "Admin";

        select.appendChild(affiliateOption);
        select.appendChild(adminOption);

        // Le Super Admin est protégé.
        if (user.role === "super_admin") {
            select.disabled = true;

            const protectedOption =
                document.createElement("option");

            protectedOption.value = "super_admin";
            protectedOption.textContent = "Super Admin";

            select.appendChild(protectedOption);
            select.value = "super_admin";
        } else {
            select.value =
                user.role === "admin" ? "admin" : "affiliate";
        }

        selectCell.appendChild(select);

        // Action
        const actionCell = document.createElement("td");

        const button = document.createElement("button");
        button.type = "button";
        button.className = "role-save-button";
        button.textContent = "Enregistrer";

        if (user.role === "super_admin") {
            button.disabled = true;
            button.textContent = "Protégé";
        } else {
            button.addEventListener("click", async () => {
                const newRole = select.value;

                if (
                    newRole !== "admin" &&
                    newRole !== "affiliate"
                ) {
                    alert("Rôle non autorisé.");
                    return;
                }

                if (newRole === user.role) {
                    alert("Aucune modification nécessaire.");
                    return;
                }

                const confirmation = confirm(
                    `Confirmer le changement du rôle de ${
                        user.fullname || user.email
                    } vers ${getRoleLabel(newRole)} ?`
                );

                if (!confirmation) return;

                button.disabled = true;
                button.textContent = "Enregistrement...";

                const {
                    error: updateError
                } = await sb
                    .from("profiles")
                    .update({
                        role: newRole,
                        updated_at: new Date().toISOString()
                    })
                    .eq("id", user.id);

                if (updateError) {
                    console.error(updateError);

                    alert(
                        "Impossible de modifier ce rôle. Vérifie les autorisations Supabase."
                    );

                    button.disabled = false;
                    button.textContent = "Enregistrer";
                    return;
                }

                alert("Le rôle a été modifié avec succès.");

                // Recharge uniquement la recherche en cours.
                await loadUsersForRoleManagement(roleSearchTerm);
            });
        }

        actionCell.appendChild(button);

        tr.appendChild(nameCell);
        tr.appendChild(emailCell);
        tr.appendChild(currentRoleCell);
        tr.appendChild(selectCell);
        tr.appendChild(actionCell);

        tbody.appendChild(tr);
    });

    status.textContent =
        `${users.length} résultat(s) affiché(s). Maximum : 20.`;
}

/* =====================================
   LIBELLÉS DES RÔLES
===================================== */

function getRoleLabel(role) {
    const labels = {
        super_admin: "Super Admin",
        admin: "Admin",
        affiliate: "Affilié",
        student: "Apprenant"
    };

    return labels[role] || role || "Non défini";
}
