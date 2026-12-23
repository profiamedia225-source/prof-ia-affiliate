
console.log("app.js chargé avec succès");

// ==========================================
// PROF IA MEDIA PARTNERS
// ASSISTANCE ET SERVICE CLIENT WHATSAPP
// ==========================================

(function () {
    "use strict";

    function initWhatsAppSupport() {

        // Éviter les doublons
        if (document.getElementById("pim-whatsapp-support")) {
            return;
        }

        const phoneNumber = "2250503078086";

        const message =
            "Bonjour, je suis utilisateur de PROF IA MEDIA PARTNERS. Je souhaite contacter le service client pour obtenir de l'assistance.";

        const whatsappUrl =
            "https://wa.me/" + phoneNumber +
            "?text=" + encodeURIComponent(message);

        // Styles du bouton
        const style = document.createElement("style");

        style.id = "pim-whatsapp-support-style";

        style.textContent = `
            #pim-whatsapp-support {
                position: fixed;
                right: 22px;
                bottom: 22px;
                z-index: 99999;
                display: flex;
                align-items: center;
                gap: 10px;
                padding: 13px 18px;
                border-radius: 50px;
                background: #25D366;
                color: #ffffff;
                text-decoration: none;
                font-family: Arial, sans-serif;
                font-size: 14px;
                font-weight: 700;
                box-shadow: 0 5px 20px rgba(0,0,0,0.22);
                transition: transform 0.2s ease,
                            box-shadow 0.2s ease;
            }

            #pim-whatsapp-support:hover {
                transform: translateY(-3px);
                box-shadow: 0 8px 25px rgba(0,0,0,0.28);
                background: #1ebe5d;
                color: #ffffff;
            }

            #pim-whatsapp-support .pim-support-icon {
                width: 27px;
                height: 27px;
                flex-shrink: 0;
            }

            @media (max-width: 600px) {
                #pim-whatsapp-support {
                    right: 14px;
                    bottom: 16px;
                    padding: 12px 15px;
                    font-size: 12px;
                    gap: 8px;
                }

                #pim-whatsapp-support .pim-support-icon {
                    width: 24px;
                    height: 24px;
                }
            }
        `;

        document.head.appendChild(style);

        // Création du bouton
        const button = document.createElement("a");

        button.id = "pim-whatsapp-support";
        button.href = whatsappUrl;
        button.target = "_blank";
        button.rel = "noopener noreferrer";
        button.setAttribute(
            "aria-label",
            "Contacter le service client sur WhatsApp"
        );

        button.innerHTML = `
            <svg
                class="pim-support-icon"
                viewBox="0 0 32 32"
                fill="currentColor"
                aria-hidden="true"
            >
                <path d="M16.02 3C8.85 3 3.02 8.78 3.02 15.9c0 2.28.6 4.5 1.75 6.45L3 29l6.85-1.79a13.1 13.1 0 0 0 6.17 1.54h.01c7.16 0 12.99-5.78 12.99-12.9 0-3.45-1.35-6.69-3.8-9.13A12.9 12.9 0 0 0 16.02 3Zm0 23.57h-.01c-1.93 0-3.83-.52-5.48-1.51l-.39-.23-4.07 1.06 1.09-3.96-.25-.41a10.7 10.7 0 0 1-1.65-5.62c0-5.93 4.87-10.76 10.76-10.76 2.85 0 5.54 1.11 7.56 3.14a10.65 10.65 0 0 1 3.13 7.57c0 5.93-4.8 10.72-10.69 10.72Zm5.9-8.04c-.32-.16-1.91-.94-2.2-1.05-.3-.1-.51-.16-.73.16-.21.32-.83 1.05-1.02 1.27-.19.21-.38.24-.7.08-.32-.16-1.36-.5-2.59-1.6-.96-.85-1.61-1.9-1.8-2.22-.19-.32-.02-.49.14-.65.15-.14.32-.38.48-.57.16-.19.21-.32.32-.54.1-.21.05-.4-.03-.57-.08-.16-.73-1.75-1-2.4-.26-.63-.53-.54-.73-.55h-.62c-.22 0-.57.08-.87.4-.3.32-1.13 1.1-1.13 2.68s1.16 3.11 1.32 3.32c.16.22 2.27 3.46 5.5 4.85.77.33 1.37.52 1.84.67.77.24 1.47.21 2.02.13.62-.09 1.91-.78 2.18-1.54.27-.75.27-1.4.19-1.54-.08-.14-.3-.22-.62-.38Z"/>
            </svg>

            <span>ASSISTANCE / SERVICE CLIENT</span>
        `;

        document.body.appendChild(button);

    }

    // Attendre que la page soit prête
    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            initWhatsAppSupport
        );

    } else {

        initWhatsAppSupport();

    }

})();
