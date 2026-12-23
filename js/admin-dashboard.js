
/*
==========================================
PROF IA MEDIA PARTNERS
ADMIN DASHBOARD
STATISTIQUES + GESTION DES ROLES
==========================================
*/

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

    const {
        data,
        error
    } = await sb.functions.invoke("admin-dashboard-stats");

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
   INITIALISATION GESTION DES ROLES
===================================== */

async function initializeRoleManagement() {

    const section = document.getElementById(
        "roleManagementSection"
    );

    if (!section) return;

    try {

        const {
            data: {
                user
            },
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

        await loadUsersForRoleManagement();

    } catch (error) {

        console.error(
            "Erreur initialisation gestion des rôles :",
            error
        );

    }

}

/* =====================================
   CHARGEMENT DES UTILISATEURS
===================================== */

async function loadUsersForRoleManagement() {

    const tbody = document.getElementById(
        "rolesTableBody"
    );

    const status = document.getElementById(
        "roleManagementStatus"
    );

    tbody.innerHTML = "";

    status.textContent = "Chargement des utilisateurs...";

    const {
        data: users,
        error
    } = await sb
        .from("profiles")
        .select("id, fullname, email, role")
        .order("created_at", {
            ascending: false
        });

    if (error) {

        console.error(error);

        status.textContent =
            "Erreur lors du chargement des utilisateurs.";

        return;

    }

    if (!users || users.length === 0) {

        status.textContent =
            "Aucun utilisateur trouvé.";

        return;

    }

    tbody.innerHTML = "";

    users.forEach(user => {

        const tr = document.createElement("tr");

        const nameCell = document.createElement("td");
        nameCell.textContent =
            user.fullname || "Nom non renseigné";

        const emailCell = document.createElement("td");
        emailCell.textContent =
            user.email || "Email non renseigné";

        const currentRoleCell = document.createElement("td");

        const badge = document.createElement("span");
        badge.className = "role-badge";
        badge.textContent = getRoleLabel(user.role);

        currentRoleCell.appendChild(badge);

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

        // Le rôle Super Admin n'est jamais modifiable
        // depuis cette interface.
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
                    } vers ${
                        getRoleLabel(newRole)
                    } ?`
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

                alert(
                    "Le rôle a été modifié avec succès."
                );

                await loadUsersForRoleManagement();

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
        `${users.length} utilisateur(s) chargé(s).`;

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
