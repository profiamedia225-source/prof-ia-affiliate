
document.addEventListener("DOMContentLoaded", async () => {
    try {
        // Vérifier que Supabase est initialisé
        if (!window.sb) {
            window.location.replace("login.html");
            return;
        }

        // Récupérer l'utilisateur connecté
        const {
            data: { user },
            error: authError
        } = await window.sb.auth.getUser();

        if (authError || !user) {
            window.location.replace("login.html");
            return;
        }

        // Récupérer son rôle
        const { data: profile, error: profileError } = await window.sb
            .from("profiles")
            .select("role")
            .eq("id", user.id)
            .single();

        if (profileError || !profile) {
            console.error("Impossible de vérifier le rôle :", profileError);
            window.location.replace("dashboard.html");
            return;
        }

        const role = profile.role;

        // Seuls admin et super_admin peuvent accéder à l'administration
        if (role !== "admin" && role !== "super_admin") {
            window.location.replace("dashboard.html");
            return;
        }

        // Identifier la page actuelle
        const currentPage = window.location.pathname
            .split("/")
            .pop()
            .toLowerCase();

        // Pages réservées exclusivement au Super Admin
        const superAdminPages = [
            "admin-products.html",
            "admin-settings.html"
        ];

        // Bloquer l'accès direct des administrateurs ordinaires
        if (
            superAdminPages.includes(currentPage) &&
            role !== "super_admin"
        ) {
            alert("Accès refusé. Cette page est réservée au Super Administrateur.");
            window.location.replace("admin-dashboard.html");
            return;
        }

    } catch (error) {
        console.error("Erreur de vérification des droits :", error);
        window.location.replace("login.html");
    }
});
