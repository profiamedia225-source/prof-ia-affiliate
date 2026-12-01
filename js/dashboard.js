
/*
==========================================
PROF IA MEDIA PARTNERS
Version : 1.2
Fichier : dashboard.js
Rôle : Tableau de bord
==========================================
*/

document.addEventListener("DOMContentLoaded", initDashboard);


// ==========================================
// AFFICHAGE DES COMMISSIONS SUR LES CARTES
// ==========================================

function getCommissionPercent(value) {
    const rate = Number(value);

    if (!Number.isFinite(rate) || rate < 0) {
        return 0;
    }

    // Accepte les deux formats possibles :
    // 30 pour 30 % ou 0.30 pour 30 %.
    return rate > 0 && rate <= 1
        ? rate * 100
        : rate;
}


function getCommissionCardHtml(product) {

    const percent = getCommissionPercent(
        product.commission_rate
    );

    const price = Number(product.price || 0);

    const commissionAmount =
        price * percent / 100;

    const currency = product.currency || "XOF";

    const formattedAmount =
        commissionAmount.toLocaleString("fr-FR", {
            maximumFractionDigits: 2
        });

    return `
        <div class="product-commission-info" style="
            display:flex;
            flex-direction:column;
            align-items:flex-start;
            gap:4px;
            margin:10px 0;
        ">

            <span style="
                display:inline-block;
                padding:6px 10px;
                border-radius:20px;
                background:#e8f8ef;
                color:#12834e;
                font-size:12px;
                font-weight:700;
            ">
                Commission affilié :
                ${percent.toLocaleString("fr-FR", {
                    maximumFractionDigits: 2
                })} %
            </span>

            <small style="
                color:#64748b;
                font-size:12px;
            ">
                Gain potentiel par vente :
                ${formattedAmount} ${currency}
            </small>

        </div>
    `;
}


// ==========================================
// STYLES DES CARTES DE FORMATIONS
// ==========================================

function injectDashboardCourseStyles() {

    if (document.getElementById("dashboard-course-image-styles")) {
        return;
    }

    const style = document.createElement("style");

    style.id = "dashboard-course-image-styles";

    style.textContent = `

        .dashboard-course-image {
            width: 100%;
            height: 175px;
            overflow: hidden;
            background: linear-gradient(135deg, #123c3a, #17304c);
        }

        .dashboard-course-image img {
            display: block;
            width: 100%;
            height: 100%;
            object-fit: cover;
        }

        .dashboard-course-image-fallback {
            display: grid;
            place-items: center;
            color: #ffffff;
            font-size: 30px;
            text-align: center;
        }

        .dashboard-course-body {
            padding: 16px;
        }

        .dashboard-course-details {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 14px;
            flex-wrap: wrap;
        }

        .dashboard-course-details > button {
            flex-shrink: 0;
        }

        @media (max-width: 600px) {

            .dashboard-course-image {
                height: 155px;
            }

            .dashboard-course-body {
                padding: 14px;
            }

            .dashboard-course-details > button {
                width: 100%;
            }

        }

    `;

    document.head.appendChild(style);
}


// ==========================================
// IMAGES DES FORMATIONS
// Les chemins correspondent aux images de index.html.
// ==========================================

function getProductImage(product) {

    const images = {

        formation_complete:
            "images/formation-creation-ia.jpg",

        PIMF02:
            "images/formation-montage-video.jpg",

        PIMF03:
            "images/formation-developpement-ia.jpg"

    };

    return images[product.product_code] || "";
}


function getProductImageHtml(product) {

    const image = getProductImage(product);

    const alt = (product.product_name || "Formation PROF IA MEDIA")
        .replace(/"/g, "&quot;");

    if (!image) {

        return `
            <div class="dashboard-course-image dashboard-course-image-fallback">
                <span>🎓</span>
            </div>
        `;

    }

    return `
        <div class="dashboard-course-image">

            <img
                src="${image}"
                alt="${alt}"
                loading="lazy"
                onerror="
                    this.style.display='none';
                    this.parentElement.classList.add('dashboard-course-image-fallback');
                    this.parentElement.insertAdjacentHTML(
                        'beforeend',
                        '<span>🎓 Image indisponible</span>'
                    );
                "
            >

        </div>
    `;
}


// ==========================================
// INITIALISATION DU DASHBOARD
// ==========================================

async function initDashboard() {

    injectDashboardCourseStyles();

    // Vérifier la session
    const {
        data: { session }
    } = await sb.auth.getSession();

    if (!session) {

        window.location.href = "login.html";
        return;

    }

    const user = session.user;


    // ==========================================
    // VÉRIFICATION DES DROITS D'ACCÈS
    // ==========================================

    const {
        data: accesses,
        error: accessError
    } = await sb
        .from("product_access")
        .select("id, product_id, status")
        .eq("user_id", user.id)
        .eq("status", "active");


    if (accessError) {

        console.error(
            "Erreur vérification des accès :",
            accessError
        );

        alert(
            "Impossible de vérifier vos accès aux produits."
        );

        return;

    }


    if (!accesses || accesses.length === 0) {

        console.log(
            "Aucune formation achetée pour le moment."
        );

    }


    console.log(
        "✅ Accès produits :",
        accesses
    );


    // ==========================================
    // CHARGEMENT DES PRODUITS ACCESSIBLES
    // ==========================================

    const productCodes = (accesses || []).map(
        access => access.product_id
    );

    let accessibleProducts = [];


    if (productCodes.length > 0) {

        const {
            data,
            error: productsError
        } = await sb
            .from("products")
            .select(`
                id,
                product_name,
                product_code,
                description,
                price,
                currency,
                commission_rate,
                systeme_course_url,
                status
            `)
            .in("product_code", productCodes)
            .eq("status", true);


        if (productsError) {

            console.error(
                "Erreur chargement produits :",
                productsError
            );

            alert(
                "Impossible de charger vos produits."
            );

            return;

        }


        accessibleProducts = data || [];

    }


    console.log(
        "✅ Produits accessibles :",
        accessibleProducts
    );


    // ==========================================
    // AFFICHAGE DES PRODUITS ACCESSIBLES
    // ==========================================

    const trainingContainer =
        document.getElementById(
            "trainingAccessContainer"
        );


    if (!trainingContainer) {

        console.error(
            "Conteneur des formations introuvable."
        );

        return;

    }


    trainingContainer.innerHTML = "";


    accessibleProducts.forEach(product => {

        const card =
            document.createElement("div");

        card.className = "quick-card";

        card.style.padding = "0";
        card.style.overflow = "hidden";

        card.innerHTML = `

            ${getProductImageHtml(product)}

            <div class="dashboard-course-body">

                <h3>
                    ${product.product_name}
                </h3>

                <p>
                    🟢 Accès actif
                </p>

                ${getCommissionCardHtml(product)}

                <button
                    class="btn-primary training-access-btn"
                    data-product-code="${product.product_code}"
                >
                    Accéder à la formation
                </button>

            </div>

        `;


        trainingContainer.appendChild(card);

    });


    // ==========================================
    // ACCÈS AUX FORMATIONS PROF IA MEDIA
    // ==========================================

    document
        .querySelectorAll(".training-access-btn")
        .forEach(button => {

            button.addEventListener("click", () => {

                const productCode =
                    button.dataset.productCode;


                if (!productCode) {

                    alert(
                        "Formation non identifiée."
                    );

                    return;

                }


                const product =
                    accessibleProducts.find(
                        item =>
                            item.product_code === productCode
                    );


                if (!product) {

                    alert(
                        "Vous ne possédez pas cette formation."
                    );

                    return;

                }


                // Ouverture de notre espace de formation
                window.location.href =
                    "formation.html?product=" +
                    encodeURIComponent(
                        product.product_code
                    );

            });

        });


    // ==========================================
    // CHARGEMENT DU PROFIL
    // ==========================================

    const {
        data: profile,
        error
    } = await sb
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();


    if (error) {

        console.error(error);

        alert(
            JSON.stringify(error, null, 2)
        );

        return;

    }


    displayProfile(profile);

}


// ==========================================
// AFFICHAGE DU PROFIL
// ==========================================

function displayProfile(profile) {

    // Nom en MAJUSCULES
    const fullName =
        (profile.fullname || "").toUpperCase();


    // En-tête
    document.getElementById("welcome").textContent =
        fullName;


    // Informations du profil
    document.getElementById("fullname").textContent =
        fullName;


    document.getElementById("email").textContent =
        profile.email || "-";


    document.getElementById("phone").textContent =
        profile.phone || "-";


    document.getElementById("country").textContent =
        profile.country || "-";


    document.getElementById("affiliateCode").textContent =
        profile.affiliate_code || "-";


    // Lien d'affiliation
    document.getElementById("affiliateLink").value =
        APP_URL + "/?ref=" + profile.affiliate_code;


    document.getElementById("greeting").textContent =
        "Bonjour 👋";


    // QR Code
    document.getElementById("qrcode").innerHTML = "";


    new QRCode(
        document.getElementById("qrcode"),
        {
            text: APP_URL + "/?ref=" + profile.affiliate_code,
            width: 170,
            height: 170
        }
    );


    // Date du jour
    const options = {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    };


    document.getElementById("todayDate").textContent =
        new Date().toLocaleDateString(
            "fr-FR",
            options
        );


    loadDashboardStats();

    loadOtherProducts();

}


// ==========================================
// STATISTIQUES DU DASHBOARD
// ==========================================

async function loadDashboardStats() {

    const {
        data: { session }
    } = await sb.auth.getSession();


    if (!session) return;


    const {
        data,
        error
    } = await sb.functions.invoke(
        "dashboard-stats",
        {
            headers: {
                Authorization:
                    `Bearer ${session.access_token}`
            }
        }
    );


    if (error) {

        console.error(error);

        return;

    }


    document.getElementById("referralCount").textContent =
        data.referrals;


    document.getElementById("commissionAmount").textContent =
        Number(data.availableBalance)
            .toLocaleString("fr-FR") + " FCFA";


    document.getElementById("pendingWithdrawalAmount").textContent =
        Number(data.pendingWithdrawals)
            .toLocaleString("fr-FR") + " FCFA";


    document.getElementById("salesCount").textContent =
        data.sales;


    document.getElementById("withdrawAmount").textContent =
        Number(data.totalWithdrawals)
            .toLocaleString("fr-FR") + " FCFA";

}


// ==========================================
// AUTRES FORMATIONS
// ==========================================

async function loadOtherProducts() {

    const container =
        document.getElementById(
            "otherProductsContainer"
        );


    if (!container) {

        console.error(
            "Conteneur Autres formations introuvable."
        );

        return;

    }


    container.innerHTML = `
        <p>Chargement des formations...</p>
    `;


    try {

        // ======================================
        // 1. SESSION UTILISATEUR
        // ======================================

        const {
            data: { session },
            error: sessionError
        } = await sb.auth.getSession();


        if (sessionError || !session) {

            console.error(
                "Session introuvable :",
                sessionError
            );

            return;

        }


        const user = session.user;


        // ======================================
        // 2. RÉCUPÉRER LES ACCÈS DU CLIENT
        // ======================================

        const {
            data: accesses,
            error: accessError
        } = await sb
            .from("product_access")
            .select("product_id, status")
            .eq("user_id", user.id)
            .eq("status", "active");


        if (accessError) {

            console.error(
                "Erreur récupération des accès :",
                accessError
            );


            container.innerHTML = `
                <p>
                    Impossible de charger les formations.
                </p>
            `;

            return;

        }


        // Codes des produits déjà achetés
        const ownedProducts =
            (accesses || []).map(
                access => access.product_id
            );


        console.log(
            "✅ Produits déjà possédés :",
            ownedProducts
        );


        // ======================================
        // 3. RÉCUPÉRER TOUS LES PRODUITS ACTIFS
        // ======================================

        const {
            data: products,
            error: productsError
        } = await sb
            .from("products")
            .select(`
                id,
                product_name,
                product_code,
                description,
                price,
                currency,
                commission_rate,
                status
            `)
            .eq("status", true)
            .order("id", {
                ascending: true
            });


        if (productsError) {

            console.error(
                "Erreur récupération des produits :",
                productsError
            );


            container.innerHTML = `
                <p>
                    Impossible de charger les formations.
                </p>
            `;

            return;

        }


        console.log(
            "✅ Produits actifs :",
            products
        );


        // ======================================
        // 4. RETIRER LES PRODUITS DÉJÀ ACHETÉS
        // ======================================

        const otherProducts =
            (products || []).filter(
                product =>
                    !ownedProducts.includes(
                        product.product_code
                    )
            );


        console.log(
            "🛒 Autres formations :",
            otherProducts
        );


        // ======================================
        // 5. AUCUNE AUTRE FORMATION
        // ======================================

        if (otherProducts.length === 0) {

            container.innerHTML = `
                <div style="
                    padding:20px;
                    text-align:center;
                    border-radius:12px;
                    background:#f5f5f5;
                ">

                    <p>
                        🎉 Vous avez accès à toutes nos formations disponibles.
                    </p>

                </div>
            `;

            return;

        }


        // ======================================
        // 6. AFFICHER LES AUTRES FORMATIONS
        // ======================================

        container.innerHTML = "";


        otherProducts.forEach(product => {

            const card =
                document.createElement("div");


            card.style.marginBottom = "15px";
            card.style.padding = "0";
            card.style.borderRadius = "12px";
            card.style.overflow = "hidden";
            card.style.background = "#f8f8f8";
            card.style.border = "1px solid #e5e5e5";


            const price =
                Number(product.price || 0)
                    .toLocaleString("fr-FR");


            const currency =
                product.currency || "XOF";


            card.innerHTML = `

                ${getProductImageHtml(product)}

                <div class="dashboard-course-body">

                    <div class="dashboard-course-details">

                        <div style="flex:1; min-width:0;">

                            <h3 style="margin:0 0 8px 0;">
                                ${product.product_name}
                            </h3>

                            <p style="margin:0 0 8px 0;">
                                ${
                                    product.description ||
                                    "Formation professionnelle disponible."
                                }
                            </p>

                            <strong>
                                ${price} ${currency}
                            </strong>

                            ${getCommissionCardHtml(product)}

                        </div>

                        <button
                            class="btn-primary other-product-buy-btn"
                            data-product-code="${product.product_code}"
                        >
                            Acheter
                        </button>

                    </div>

                </div>

            `;


            container.appendChild(card);

        });


        // ======================================
        // 7. BOUTONS ACHETER
        // ======================================

        document
            .querySelectorAll(".other-product-buy-btn")
            .forEach(button => {

                button.addEventListener(
                    "click",
                    () => {

                        const productCode =
                            button.dataset.productCode;


                        if (!productCode) {

                            alert(
                                "Produit non spécifié."
                            );

                            return;

                        }


                        console.log(
                            "🛒 Achat du produit :",
                            productCode
                        );


                        window.location.href =
                            "payment.html?product=" +
                            encodeURIComponent(
                                productCode
                            );

                    }
                );

            });


    } catch (error) {

        console.error(
            "Erreur Autres formations :",
            error
        );


        container.innerHTML = `
            <p>
                Impossible de charger les formations.
            </p>
        `;

    }

}
