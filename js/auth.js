
/*
==========================================
PROF IA MEDIA PARTNERS
Version : 1.0
Fichier : auth.js
Rôle : Authentification
==========================================
*/

// ==========================================
// INITIALISATION
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

    initRegister();
    initLogin();
    initForgotPassword();
    initResetPassword();

});


// ==========================================
// INSCRIPTION
// ==========================================

function initRegister() {

    const form = document.getElementById("registerForm");

    if (!form) return;

    form.addEventListener("submit", registerUser);

}


async function registerUser(e) {

    e.preventDefault();

    // Récupérer le code de parrainage au moment de l'inscription
    const referralCode = localStorage.getItem("affiliate_ref");

    console.log("Code de parrainage utilisé :", referralCode);

    const fullname = document.getElementById("fullname").value.trim();
    const email = document.getElementById("email").value.trim().toLowerCase();
    const phone = document.getElementById("phone").value.trim();
    const country = document.getElementById("country").value.trim();
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    if (password !== confirmPassword) {

        alert("Les mots de passe ne correspondent pas.");
        return;

    }

    const affiliateCode =
        "PIM-" +
        crypto.randomUUID()
        .replaceAll("-", "")
        .substring(0, 8)
        .toUpperCase();

    const affiliateLink =
        APP_URL +
        "/?ref=" +
        affiliateCode;

    // Création Auth
    const { data, error } = await sb.auth.signUp({

        email,
        password,

        options: {

            data: {

                fullname,
                phone,
                country

            }

        }

    });

    if (error) {

        alert(error.message);
        return;

    }

    const user = data.user;

    if (!user) {

        alert("Impossible de créer le compte.");
        return;

    }


    // ==========================================
    // IDENTIFICATION DU PARRAIN
    // ==========================================

    let referredBy = null;

    if (referralCode) {

        const { data: sponsorId, error: sponsorError } =
            await sb.rpc("get_sponsor_id", {
                p_affiliate_code: referralCode.trim()
            });

        if (sponsorError) {

            console.error("Erreur recherche parrain :", sponsorError);

            alert("Impossible de vérifier le code de parrainage.");

            return;

        }

        if (sponsorId) {

            referredBy = sponsorId;

            console.log("Parrain identifié :", referredBy);

        } else {

            console.warn("Code affilié introuvable :", referralCode);

        }

    }


    // ==========================================
    // CRÉATION DU PROFIL
    // ==========================================

    const { error: profileError } = await sb
        .from("profiles")
        .insert({

            id: user.id,
            fullname,
            email,
            phone,
            country,
            affiliate_code: affiliateCode,
            affiliate_link: affiliateLink,
            status: "active",
            role: "affiliate",
            referred_by: referredBy,
            pending_referral_code: null

        });

    if (profileError) {

        console.error("Erreur création profil :", profileError);

        alert(JSON.stringify(profileError, null, 2));

        return;

    }


    // ==========================================
    // CONNEXION APRÈS INSCRIPTION
    // ==========================================

    const { error: loginError } =
        await sb.auth.signInWithPassword({

            email,
            password

        });

    if (loginError) {

        alert(loginError.message);

        return;

    }

    // Redirection directe vers le tableau de bord après inscription
    window.location.href = "dashboard.html";

}


// ==========================================
// CONNEXION
// ==========================================

function initLogin() {

    const form = document.getElementById("loginForm");

    if (!form) return;

    form.addEventListener("submit", loginUser);

}


async function loginUser(e) {

    e.preventDefault();

    const email =
        document.getElementById("email").value.trim().toLowerCase();

    const password =
        document.getElementById("password").value;

    // Connexion
    const { data, error } = await sb.auth.signInWithPassword({

        email,
        password

    });

    if (error) {

        alert(error.message);

        return;

    }

    const user = data.user;

    // Tous les membres accèdent directement au tableau de bord
    window.location.href = "dashboard.html";

}


// ==========================================
// MOT DE PASSE OUBLIÉ
// ==========================================

function initForgotPassword() {

    const link = document.getElementById("forgotPasswordLink");

    if (!link) return;

    link.addEventListener("click", sendPasswordResetEmail);

}


async function sendPasswordResetEmail(e) {

    e.preventDefault();

    const emailInput = document.getElementById("email");

    const message = document.getElementById("authMessage");

    const link = document.getElementById("forgotPasswordLink");

    const email = emailInput
        ? emailInput.value.trim().toLowerCase()
        : "";

    if (!email) {

        showAuthMessage(
            message,
            "Veuillez d'abord saisir votre adresse e-mail.",
            "error"
        );

        if (emailInput) emailInput.focus();

        return;

    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {

        showAuthMessage(
            message,
            "Veuillez saisir une adresse e-mail valide.",
            "error"
        );

        if (emailInput) emailInput.focus();

        return;

    }

    if (!window.sb) {

        showAuthMessage(
            message,
            "Le service de connexion n'est pas disponible. Veuillez réessayer.",
            "error"
        );

        return;

    }

    const originalText = link.textContent;

    link.textContent = "Envoi en cours...";

    link.style.pointerEvents = "none";

    try {

        const baseUrl =
            (typeof APP_URL !== "undefined" && APP_URL)
                ? APP_URL.replace(/\/+$/, "")
                : window.location.origin;

        const { error } = await sb.auth.resetPasswordForEmail(email, {

            redirectTo: baseUrl + "/reset-password.html"

        });

        if (error) throw error;

       
showAuthMessage(
    message,
    "✅ DEMANDE ENVOYÉE AVEC SUCCÈS !\n\nNous venons de vous envoyer un e-mail contenant un lien sécurisé pour modifier votre mot de passe.\n\n📩 ÉTAPE 1 : Ouvrez votre boîte e-mail.\n\n📩 ÉTAPE 2 : Recherchez le message de PROF IA MEDIA (vérifiez aussi les courriers indésirables).\n\n📩 ÉTAPE 3 : Cliquez sur le bouton « Reset password ».\n\n📩 ÉTAPE 4 : Choisissez et confirmez votre nouveau mot de passe.",
    "success"
);


    } catch (error) {

        console.error(
            "Erreur d'envoi du lien de réinitialisation :",
            error
        );

        showAuthMessage(
            message,
            "Impossible d'envoyer le lien pour le moment. Vérifiez votre connexion et réessayez.",
            "error"
        );

    } finally {

        link.textContent = originalText;

        link.style.pointerEvents = "";

    }

}


// ==========================================
// RÉINITIALISATION DU MOT DE PASSE
// ==========================================

function initResetPassword() {

    const form = document.getElementById("resetPasswordForm");

    if (!form) return;

    const message = document.getElementById("resetMessage");

    const submitButton = form.querySelector('button[type="submit"]');

    // Supabase récupère la session à partir du lien sécurisé reçu par e-mail.
    sb.auth.getSession().then(({ data, error }) => {

        if (error || !data.session) {

            showAuthMessage(
                message,
                "Ce lien est invalide ou a expiré. Retournez à la connexion et demandez un nouveau lien.",
                "error"
            );

            form.style.display = "none";

            return;

        }

        form.style.display = "flex";

    }).catch(error => {

        console.error(
            "Vérification du lien de réinitialisation :",
            error
        );

        showAuthMessage(
            message,
            "Impossible de vérifier ce lien. Demandez un nouveau lien de réinitialisation.",
            "error"
        );

        form.style.display = "none";

    });


    form.addEventListener("submit", async (e) => {

        e.preventDefault();

        const password =
            document.getElementById("newPassword").value;

        const confirmation =
            document.getElementById("confirmNewPassword").value;

        if (password.length < 8) {

            showAuthMessage(
                message,
                "Le nouveau mot de passe doit contenir au moins 8 caractères.",
                "error"
            );

            return;

        }

        if (password !== confirmation) {

            showAuthMessage(
                message,
                "Les deux mots de passe ne correspondent pas.",
                "error"
            );

            return;

        }

        submitButton.disabled = true;

        submitButton.textContent = "Enregistrement...";

        try {

            const { error } = await sb.auth.updateUser({

                password: password

            });

            if (error) throw error;

            
showAuthMessage(
    message,
    "Votre mot de passe a été modifié avec succès ! Vous allez accéder à votre espace personnel.",
    "success"
);

// Conserver la session Supabase.
// L'utilisateur reste connecté après la modification.
setTimeout(() => {
    window.location.href = "dashboard.html";
}, 2000);


        } catch (error) {

            console.error(
                "Erreur de modification du mot de passe :",
                error
            );

            showAuthMessage(
                message,
                "La modification a échoué. Le lien est peut-être expiré. Demandez-en un nouveau.",
                "error"
            );

            submitButton.disabled = false;

            submitButton.textContent =
                "Enregistrer le nouveau mot de passe";

        }

    });

}


// ==========================================
// MESSAGE DE RETOUR AUTHENTIFICATION
// ==========================================



function initResetPassword() {

    const form = document.getElementById("resetPasswordForm");

    if (!form) return;

    const message = document.getElementById("resetMessage");
    const submitButton = form.querySelector('button[type="submit"]');

    let recoverySessionReady = false;

    form.style.display = "none";

    function displayRecoveryError(text) {
        showAuthMessage(message, text, "error");
        form.style.display = "none";
    }

    // Vérifier si Supabase signale un problème dans le lien
    const urlParams = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(
        window.location.hash.replace(/^#/, "")
    );

    const urlError =
        urlParams.get("error_description") ||
        hashParams.get("error_description");

    if (urlError) {
        displayRecoveryError(
            "Le lien de réinitialisation est invalide ou expiré. Demandez un nouveau lien."
        );
        return;
    }

    // Surveiller la récupération du mot de passe
    const { data: authListener } = sb.auth.onAuthStateChange(
        async (event, session) => {

            if (event === "PASSWORD_RECOVERY" && session) {
                recoverySessionReady = true;
                form.style.display = "flex";
                showAuthMessage(
                    message,
                    "Vous pouvez maintenant choisir votre nouveau mot de passe.",
                    "success"
                );
            }

            if (event === "SIGNED_OUT") {
                recoverySessionReady = false;
            }
        }
    );

    // Vérifier également si la session est déjà disponible
    sb.auth.getSession().then(({ data, error }) => {

        if (error) {
            console.error("Erreur de session :", error);
            displayRecoveryError(
                "Impossible de vérifier votre lien. Demandez un nouveau lien."
            );
            return;
        }

        if (data.session) {
            recoverySessionReady = true;
            form.style.display = "flex";

            showAuthMessage(
                message,
                "Vous pouvez maintenant choisir votre nouveau mot de passe.",
                "success"
            );
        } else {
            displayRecoveryError(
                "Votre lien de réinitialisation est invalide ou expiré. Demandez-en un nouveau."
            );
        }

    }).catch(error => {

        console.error("Erreur de vérification :", error);

        displayRecoveryError(
            "Une erreur est survenue lors de la vérification du lien."
        );

    });

    // Enregistrement du nouveau mot de passe
    form.addEventListener("submit", async (e) => {

        e.preventDefault();

        if (!recoverySessionReady) {
            showAuthMessage(
                message,
                "Votre session de récupération n'est pas valide. Demandez un nouveau lien.",
                "error"
            );
            return;
        }

        const password =
            document.getElementById("newPassword").value;

        const confirmation =
            document.getElementById("confirmNewPassword").value;

        if (password.length < 8) {
            showAuthMessage(
                message,
                "Le mot de passe doit contenir au moins 8 caractères.",
                "error"
            );
            return;
        }

        if (password !== confirmation) {
            showAuthMessage(
                message,
                "Les deux mots de passe ne correspondent pas.",
                "error"
            );
            return;
        }

        submitButton.disabled = true;
        submitButton.textContent = "Enregistrement...";

        try {

            const { data, error } = await sb.auth.updateUser({
                password: password
            });

            if (error) {
                throw error;
            }

            showAuthMessage(
                message,
                "Votre mot de passe a été modifié avec succès ! Redirection vers votre espace personnel...",
                "success"
            );

            // L'utilisateur conserve sa session
            setTimeout(() => {
                window.location.href = "dashboard.html";
            }, 2000);

        } catch (error) {

            console.error(
                "Erreur détaillée de modification du mot de passe :",
                error
            );

            showAuthMessage(
                message,
                "Échec de la modification : " +
                (error.message || "Erreur inconnue. Consultez la console."),
                "error"
            );

            submitButton.disabled = false;
            submitButton.textContent =
                "Enregistrer le nouveau mot de passe";
        }

    });

}



// ==========================================
// DÉCONNEXION
// ==========================================

async function logout() {

    await sb.auth.signOut();

    window.location.href = "login.html";

}

window.logout = logout;
