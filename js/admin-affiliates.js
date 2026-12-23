
document.addEventListener("DOMContentLoaded", async () => {
    const searchInput = document.getElementById("searchAffiliate");
    const statusFilter = document.getElementById("statusFilter");

    let searchTimer = null;
    let requestNumber = 0;
    let affiliates = [];

    const modal = document.getElementById("affiliateModal");
    const details = document.getElementById("affiliateDetails");

    const editAffiliateModal = document.getElementById("editAffiliateModal");
    const editAffiliateForm = document.getElementById("editAffiliateForm");

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]);
    }

    function formatMoney(value) {
        return Number(value || 0).toLocaleString("fr-FR") + " FCFA";
    }

    function updateResultsCount(count) {
        const element = document.getElementById("affiliateResultsCount");

        if (element) {
            element.textContent = `${count} ${count > 1 ? "affiliés" : "affilié"} affiché${count > 1 ? "s" : ""} (maximum 20)`;
        }
    }

    function renderAffiliateStats(statistics = {}) {
        document.getElementById("totalAffiliates").textContent =
            statistics.total ?? 0;

        document.getElementById("activeAffiliates").textContent =
            statistics.active ?? 0;

        document.getElementById("pendingAffiliates").textContent =
            statistics.pending ?? 0;

        document.getElementById("inactiveAffiliates").textContent =
            statistics.inactive ?? 0;
    }

    function renderAffiliates(list) {
        const tbody = document.querySelector("#affiliatesTable tbody");

        if (!tbody) return;

        tbody.innerHTML = "";

        if (!list.length) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align:center;padding:25px;">
                        Aucun affilié trouvé.
                    </td>
                </tr>
            `;
            return;
        }

        list.forEach(affiliate => {
            const statusClass =
                affiliate.status === "active"
                    ? "status-active"
                    : affiliate.status === "pending"
                    ? "status-pending"
                    : "status-inactive";

            const statusLabel =
                affiliate.status === "active"
                    ? "🟢 Actif"
                    : affiliate.status === "pending"
                    ? "🟡 En attente"
                    : "🔴 Inactif";

            tbody.innerHTML += `
                <tr>
                    <td>${escapeHTML(affiliate.fullname)}</td>
                    <td>${escapeHTML(affiliate.email)}</td>
                    <td>${escapeHTML(affiliate.country || "-")}</td>

                    <td>${formatMoney(affiliate.availableBalance)}</td>

                    <td>${formatMoney(affiliate.totalCommissions)}</td>

                    <td>
                        <span class="status-badge ${statusClass}">
                            ${statusLabel}
                        </span>
                    </td>

                    <td>
                        <button
                            class="view-btn"
                            type="button"
                            data-id="${escapeHTML(affiliate.id)}">
                            👁️ Voir
                        </button>
                    </td>
                </tr>
            `;
        });
    }

    async function loadAffiliates() {
        const currentRequest = ++requestNumber;

        const search = searchInput.value.trim();
        const status = statusFilter.value;

        const tbody = document.querySelector("#affiliatesTable tbody");

        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align:center;padding:25px;">
                    Chargement des affiliés...
                </td>
            </tr>
        `;

        try {
            const { data, error } = await sb.functions.invoke(
                "admin-affiliates",
                {
                    body: {
                        search,
                        status
                    }
                }
            );

            if (currentRequest !== requestNumber) return;

            if (error) throw error;

            if (!data || !data.success) {
                throw new Error(
                    data?.error || "Impossible de charger les affiliés."
                );
            }

            affiliates = data.affiliates || [];

            renderAffiliateStats(data.statistics || {});
            renderAffiliates(affiliates);
            updateResultsCount(data.resultsCount ?? affiliates.length);

        } catch (error) {
            console.error("Erreur chargement affiliés :", error);

            if (currentRequest !== requestNumber) return;

            tbody.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align:center;padding:25px;color:red;">
                        Erreur lors du chargement des affiliés.
                    </td>
                </tr>
            `;

            showToast(
                error.message || "Erreur lors du chargement.",
                "error"
            );
        }
    }

    // Recherche avec temporisation
    searchInput.addEventListener("input", () => {
        clearTimeout(searchTimer);

        searchTimer = setTimeout(() => {
            loadAffiliates();
        }, 350);
    });

    // Filtre de statut
    statusFilter.addEventListener("change", () => {
        loadAffiliates();
    });

    // Chargement initial : 20 affiliés maximum
    await loadAffiliates();

    // ==========================================
    // CONSULTATION DE LA FICHE AFFILIÉ
    // ==========================================

    document.addEventListener("click", async (event) => {
        const button = event.target.closest(".view-btn");

        if (!button) return;

        const affiliateId = button.dataset.id;

        modal.style.display = "flex";
        details.innerHTML = "<p>Chargement...</p>";

        try {
            const { data, error } = await sb.functions.invoke(
                "admin-affiliate-details",
                {
                    body: {
                        affiliate_id: affiliateId
                    }
                }
            );

            if (error) throw error;

            if (!data || !data.profile) {
                throw new Error("Données de l'affilié introuvables.");
            }

            renderAffiliateDetails(data);

        } catch (error) {
            console.error(error);

            details.innerHTML = `
                <p>Erreur lors du chargement des informations.</p>
            `;

            showToast(
                error.message || "Erreur de consultation.",
                "error"
            );
        }
    });

    function renderAffiliateDetails(data) {
        const p = data.profile;

        details.innerHTML = `
            <div class="profile-grid">

                <div class="profile-card">
                    <h3>👤 Informations</h3>

                    <p><strong>Nom :</strong>
                        ${escapeHTML(p.fullname)}</p>

                    <p><strong>Email :</strong>
                        ${escapeHTML(p.email)}</p>

                    <p><strong>Téléphone :</strong>
                        ${escapeHTML(p.phone || "-")}</p>

                    <p><strong>Pays :</strong>
                        ${escapeHTML(p.country || "-")}</p>

                    <p><strong>Code :</strong>
                        ${escapeHTML(p.affiliate_code || "-")}</p>
                </div>

                <div class="profile-card">
                    <h3>💰 Finances</h3>

                    <p><strong>Solde :</strong>
                        ${formatMoney(data.stats?.availableBalance)}</p>

                    <p><strong>Commissions :</strong>
                        ${formatMoney(data.stats?.totalCommissions)}</p>

                    <p><strong>Retraits :</strong>
                        ${formatMoney(data.stats?.totalWithdrawals)}</p>

                    <p><strong>Ventes :</strong>
                        ${escapeHTML(data.stats?.sales ?? 0)}</p>
                </div>

            </div>

            <div class="affiliate-actions">
                <button
                    type="button"
                    id="editAffiliateBtn"
                    class="btn-primary"
                    data-id="${escapeHTML(p.id)}">
                    ✏️ Modifier
                </button>
            </div>
        `;
    }

    // ==========================================
    // FERMETURE MODALE AFFILIÉ
    // ==========================================

    document.getElementById("closeModal").addEventListener("click", () => {
        modal.style.display = "none";
    });

    window.addEventListener("click", event => {
        if (event.target === modal) {
            modal.style.display = "none";
        }
    });

    // ==========================================
    // OUVERTURE MODALE MODIFICATION
    // ==========================================

    document.addEventListener("click", event => {
        const button = event.target.closest("#editAffiliateBtn");

        if (!button) return;

        const affiliate = affiliates.find(
            item => item.id === button.dataset.id
        );

        if (!affiliate) {
            showToast(
                "Impossible de retrouver cet affilié dans les résultats.",
                "error"
            );
            return;
        }

        document.getElementById("editAffiliateId").value = affiliate.id;
        document.getElementById("editFullname").value = affiliate.fullname || "";
        document.getElementById("editPhone").value = affiliate.phone || "";
        document.getElementById("editCountry").value = affiliate.country || "";
        document.getElementById("editStatus").value = affiliate.status || "pending";

        editAffiliateModal.style.display = "flex";
    });

    // ==========================================
    // FERMETURE MODALE MODIFICATION
    // ==========================================

    document.getElementById("closeEditAffiliateModal")
        .addEventListener("click", () => {
            editAffiliateModal.style.display = "none";
        });

    document.getElementById("cancelEditAffiliate")
        .addEventListener("click", () => {
            editAffiliateModal.style.display = "none";
        });

    editAffiliateModal.addEventListener("click", event => {
        if (event.target === editAffiliateModal) {
            editAffiliateModal.style.display = "none";
        }
    });

    // ==========================================
    // ENREGISTREMENT MODIFICATION AFFILIÉ
    // ==========================================

    editAffiliateForm.addEventListener("submit", async event => {
        event.preventDefault();

        const saveButton = document.getElementById("saveAffiliate");

        saveButton.disabled = true;
        saveButton.textContent = "⏳ Enregistrement...";

        try {
            const body = {
                id: document.getElementById("editAffiliateId").value,

                fullname: document.getElementById("editFullname")
                    .value.trim(),

                phone: document.getElementById("editPhone")
                    .value.trim(),

                country: document.getElementById("editCountry")
                    .value.trim(),

                status: document.getElementById("editStatus").value
            };

            const { data, error } = await sb.functions.invoke(
                "admin-update-affiliate",
                {
                    body
                }
            );

            if (error) throw error;

            if (!data || data.success === false) {
                throw new Error(
                    data?.error || "La modification a échoué."
                );
            }

            editAffiliateModal.style.display = "none";

            showToast(
                "Affilié modifié avec succès.",
                "success"
            );

            // Recharger les résultats avec les filtres actifs
            await loadAffiliates();

            // Actualiser la fiche affichée si elle est encore ouverte
            modal.style.display = "flex";

            const { data: refreshedData, error: detailsError } =
                await sb.functions.invoke(
                    "admin-affiliate-details",
                    {
                        body: {
                            affiliate_id: body.id
                        }
                    }
                );

            if (!detailsError && refreshedData?.profile) {
                renderAffiliateDetails(refreshedData);
            }

        } catch (error) {
            console.error("Erreur modification affilié :", error);

            showToast(
                error.message || "Erreur lors de la modification.",
                "error"
            );

        } finally {
            saveButton.disabled = false;
            saveButton.textContent = "💾 Enregistrer";
        }
    });
});
