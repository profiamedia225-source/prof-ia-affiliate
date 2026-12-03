
document.addEventListener("DOMContentLoaded", async () => {
    const container = document.getElementById("sidebar-container");
    if (!container) return;

    try {
        const response = await fetch("admin-sidebar.html");

        if (!response.ok) {
            throw new Error("Impossible de charger le menu administrateur.");
        }

        container.innerHTML = await response.text();

        const sidebar = container.querySelector(".sidebar");

        if (!sidebar) {
            throw new Error("La barre latérale est introuvable.");
        }

        // ======================================
        // CRÉATION DU BOUTON HAMBURGER
        // ======================================

        const toggle = document.createElement("button");
        toggle.type = "button";
        toggle.className = "sidebar-toggle";
        toggle.setAttribute("aria-label", "Ouvrir le menu");
        toggle.setAttribute("aria-expanded", "false");
        toggle.innerHTML = `
            <span></span>
            <span></span>
            <span></span>
        `;

        document.body.appendChild(toggle);

        // ======================================
        // CRÉATION DE L'OVERLAY
        // ======================================

        const overlay = document.createElement("div");
        overlay.className = "sidebar-overlay";
        document.body.appendChild(overlay);

        // ======================================
        // OUVERTURE ET FERMETURE DU MENU
        // ======================================

        function openSidebar() {
            sidebar.classList.add("is-open");
            toggle.classList.add("is-open");
            overlay.classList.add("is-visible");
            document.body.classList.add("sidebar-open");

            toggle.setAttribute("aria-expanded", "true");
            toggle.setAttribute("aria-label", "Fermer le menu");
        }

        function closeSidebar() {
            sidebar.classList.remove("is-open");
            toggle.classList.remove("is-open");
            overlay.classList.remove("is-visible");
            document.body.classList.remove("sidebar-open");

            toggle.setAttribute("aria-expanded", "false");
            toggle.setAttribute("aria-label", "Ouvrir le menu");
        }

        toggle.addEventListener("click", () => {
            if (sidebar.classList.contains("is-open")) {
                closeSidebar();
            } else {
                openSidebar();
            }
        });

        overlay.addEventListener("click", closeSidebar);

        // Fermer avec la touche Échap
        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape") {
                closeSidebar();
            }
        });

        // Fermer le menu après avoir sélectionné une page
        sidebar.querySelectorAll("a").forEach(link => {
            link.addEventListener("click", () => {
                if (window.innerWidth <= 768) {
                    closeSidebar();
                }
            });
        });

        // Réinitialiser le menu lors du passage sur ordinateur
        window.addEventListener("resize", () => {
            if (window.innerWidth > 768) {
                closeSidebar();
            }
        });

        // ======================================
        // PAGE ACTIVE
        // ======================================

        const currentPage = window.location.pathname
            .split("/")
            .pop()
            .replace(".html", "");

        sidebar.querySelectorAll("a[data-page]").forEach(link => {
            if (link.dataset.page === currentPage) {
                link.classList.add("active");
            }
        });

        // ======================================
        // DÉCONNEXION
        // ======================================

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

        // ======================================
        // COMPTEUR DES NOTIFICATIONS
        // ======================================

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
