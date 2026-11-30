/*
==========================================
PROF IA MEDIA PARTNERS
Version : 1.0
Fichier : auth.js
Rôle : Authentification
==========================================
*/
// ==========================================
// CODE D'AFFILIATION
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

    initRegister();
    initLogin();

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
        const { data: sponsorId, error: sponsorError } = await sb
    .rpc("get_sponsor_id", {
        p_affiliate_code: referralCode
    });

if (sponsorError) {
    console.error("Erreur recherche parrain :", sponsorError);
    alert("Impossible de vérifier le code de parrainage.");
    return;
}

if (sponsorId) {
    referredBy = sponsorId;
} else {
    console.warn("Aucun parrain trouvé pour :", referralCode);
}

        if (sponsorError) {
            console.error("Erreur recherche parrain :", sponsorError);
            alert("Impossible de vérifier le code de parrainage.");
            return;
        }

        if (sponsor) {
            referredBy = sponsor.id;
        } else {
            console.warn("Code de parrainage introuvable :", referralCode);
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
        console.error(profileError);
        alert(JSON.stringify(profileError, null, 2));
        return;
    }


    // Connexion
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
// DECONNEXION
// ==========================================

async function logout() {

    await sb.auth.signOut();

    window.location.href = "login.html";

}

window.logout = logout;