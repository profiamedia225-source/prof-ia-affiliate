
document.addEventListener("DOMContentLoaded", async () => {

    const container = document.getElementById("sidebar-container");

    if (!container) return;

    try {

        const response = await fetch("admin-sidebar.html");

        if (!response.ok) {
            throw new Error("Impossible de charger le menu administrateur.");
        }

        container.innerHTML = await response.text();

        // Page active
        const currentPage = window.location.pathname
            .split("/")
            .pop()
            .replace(".html", "");

        document.querySelectorAll(".sidebar a[data-page]").forEach(link => {

            if (link.dataset.page === currentPage) {
                link.classList.add("active");
            }

        });

        // Déconnexion
        const logoutBtn = document.getElementById("logoutBtn");

        if (logoutBtn) {

            logoutBtn.addEventListener("click", async (e) => {

                e.preventDefault();

                if (!confirm("Voulez-vous vraiment vous déconnecter ?")) {
                    return;
                }

                const { error } = await window.sb.auth.signOut();

                if (error) {
                    console.error(error);
                    alert("Erreur lors de la déconnexion.");
                    return;
                }

                window.location.replace("login.html");

            });

        }

        await loadNotificationBadge();

    } catch (error) {

        console.error("Erreur sidebar administrateur :", error);

    }

});


// ======================================
// COMPTEUR DES NOTIFICATIONS ADMIN
// ======================================

async function loadNotificationBadge() {

    const badge = document.getElementById("notificationBadge");

    if (!badge || !window.sb) return;

    try {

        const {
            data: { user },
            error: authError
        } = await window.sb.auth.getUser();

        if (authError || !user) return;

        const { count, error } = await window.sb
            .from("notifications")
            .select("*", {
                count: "exact",
                head: true
            })
            .eq("user_id", user.id)
            .eq("is_read", false);

        if (error) {
            console.error("Erreur compteur notifications :", error);
            return;
        }

        badge.textContent = count || 0;
        badge.style.display = count > 0 ? "flex" : "none";

    } catch (error) {

        console.error(error);

    }

}
