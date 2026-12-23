
document.addEventListener("DOMContentLoaded", async () => {
    const container = document.getElementById("sidebar-container");
    if (!container) return;

    try {
        if (!window.sb) {
            throw new Error("Supabase n'est pas initialisé.");
        }

        const response = await fetch("admin-sidebar.html");

        if (!response.ok) {
            throw new Error("Impossible de charger le menu administrateur.");
        }

        container.innerHTML = await response.text();

        const sidebar = container.querySelector(".sidebar");

        if (!sidebar) {
            throw new Error("La barre latérale est introuvable.");
        }

        // Vérification du rôle
        const {
            data: { user },
            error: authError
        } = await window.sb.auth.getUser();

        let userRole = null;

        if (!authError && user) {
            const { data: profile, error } = await window.sb
                .from("profiles")
                .select("role")
                .eq("id", user.id)
                .single();

            if (!error && profile) {
                userRole = profile.role;
            }
        }

        // Réserver Produits et Paramètres au Super Admin
        if (userRole !== "super_admin") {
            sidebar.querySelectorAll("a").forEach(link => {
                const href = (link.getAttribute("href") || "").toLowerCase();
                const page = (link.dataset.page || "").toLowerCase();

                if (
                    href.includes("admin-products.html") ||
                    href.includes("admin-settings.html") ||
                    page === "admin-products" ||
                    page === "admin-settings"
                ) {
                    const item = link.closest("li") || link;
                    item.style.display = "none";
                }
            });
        }

        // Supprimer les anciens éléments éventuels
        document.querySelector(".sidebar-toggle")?.remove();
        document.querySelector(".sidebar-overlay")?.remove();

        // Bouton hamburger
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

        // Overlay
        const overlay = document.createElement("div");
        overlay.className = "sidebar-overlay";

        document.body.appendChild(overlay);
        document.body.appendChild(toggle);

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

        // Ouverture / fermeture
        toggle.addEventListener("click", event => {
            event.stopPropagation();

            if (sidebar.classList.contains("is-open")) {
                closeSidebar();
            } else {
                openSidebar();
            }
        });

        overlay.addEventListener("click", closeSidebar);

        document.addEventListener("keydown", event => {
            if (event.key === "Escape") {
                closeSidebar();
            }
        });

        sidebar.querySelectorAll("a").forEach(link => {
            link.addEventListener("click", () => {
                if (window.innerWidth <= 768) {
                    closeSidebar();
                }
            });
        });

        window.addEventListener("resize", () => {
            if (window.innerWidth > 768) {
                closeSidebar();
            }
        });

        // Identifier la page active
        const currentPage = window.location.pathname
            .split("/")
            .pop()
            .replace(".html", "")
            .toLowerCase();

        sidebar.querySelectorAll("a[data-page]").forEach(link => {
            if (link.dataset.page.toLowerCase() === currentPage) {
                link.classList.add("active");
            }
        });

        // Déconnexion
        const logoutBtn = document.getElementById("logoutBtn");

        if (logoutBtn) {
            logoutBtn.addEventListener("click", async event => {
                event.preventDefault();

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
            .select("*", { count: "exact", head: true })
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
