
/*
====================================================
PROF IA MEDIA PARTNERS
STATISTIQUES ADMINISTRATEUR
====================================================
*/

let salesChartInstance = null;
let commissionChartInstance = null;

document.addEventListener("DOMContentLoaded", async () => {

    const refreshButton = document.getElementById("refreshStatistics");

    if (refreshButton) {
        refreshButton.addEventListener("click", loadAllStatistics);
    }

    await loadAllStatistics();

});


// ==================================================
// CHARGEMENT GLOBAL
// ==================================================

async function loadAllStatistics() {

    const button = document.getElementById("refreshStatistics");

    if (button) {
        button.disabled = true;
        button.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Chargement...';
    }

    try {

        await Promise.all([
            loadGeneralStatistics(),
            loadStatisticsCharts(),
            loadStatisticsTopAffiliates(),
            loadStatisticsTopProducts()
        ]);

        const updated = document.getElementById("statisticsUpdated");

        if (updated) {
            updated.textContent =
                "Dernière actualisation : " +
                new Date().toLocaleString("fr-FR");
        }

    } catch (error) {

        console.error("Erreur statistiques :", error);

        alert("Certaines statistiques n'ont pas pu être chargées.");

    } finally {

        if (button) {
            button.disabled = false;
            button.innerHTML =
                '<i class="fas fa-rotate"></i> Actualiser les statistiques';
        }

    }

}


// ==================================================
// INDICATEURS GENERAUX
// ==================================================

async function loadGeneralStatistics() {

    const { data, error } = await sb.functions.invoke(
        "admin-dashboard-stats"
    );

    if (error) throw error;

    if (!data) return;

    setText("totalProfiles", data.totalProfiles ?? 0);
    setText("totalOrders", data.totalOrders ?? 0);

    setText("totalRevenue", formatMoney(data.totalRevenue));
    setText("totalCommissions", formatMoney(data.totalCommissions));

    setText("pendingWithdrawals", data.pendingWithdrawals ?? 0);
    setText("paidWithdrawals", data.paidWithdrawals ?? 0);
    setText("rejectedWithdrawals", data.rejectedWithdrawals ?? 0);

    setText("totalClicks", data.totalClicks ?? 0);
    setText("totalProducts", data.totalProducts ?? 0);

    setText("unreadNotifications", data.unreadNotifications ?? 0);

}


// ==================================================
// GRAPHIQUES
// ==================================================

async function loadStatisticsCharts() {

    const { data, error } = await sb.functions.invoke(
        "admin-dashboard-charts"
    );

    if (error) throw error;

    if (!data) return;

    createStatisticsChart(
        "salesChart",
        "Ventes",
        data.salesByMonth || [],
        salesChartInstance,
        "sales"
    );

    createStatisticsChart(
        "commissionChart",
        "Commissions",
        data.commissionsByMonth || [],
        commissionChartInstance,
        "commissions"
    );

}


function createStatisticsChart(canvasId, label, dataset, oldChart, type) {

    const canvas = document.getElementById(canvasId);

    if (!canvas) return;

    if (oldChart) {
        oldChart.destroy();
    }

    const ctx = canvas.getContext("2d");

    const gradient = ctx.createLinearGradient(0, 0, 0, 280);

    gradient.addColorStop(0, "rgba(59,130,246,.35)");
    gradient.addColorStop(1, "rgba(59,130,246,.02)");

    const chart = new Chart(ctx, {

        type: "line",

        data: {

            labels: dataset.map(item => item.month),

            datasets: [{

                label: label,

                data: dataset.map(item => Number(item.total || 0)),

                fill: true,

                backgroundColor: gradient,

                borderColor: "#3b82f6",

                borderWidth: 3,

                tension: 0.35,

                pointRadius: 4,

                pointHoverRadius: 6

            }]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            plugins: {
                legend: {
                    display: true
                }
            },

            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return Number(value).toLocaleString("fr-FR");
                        }
                    }
                }
            }

        }

    });

    if (type === "sales") {
        salesChartInstance = chart;
    } else {
        commissionChartInstance = chart;
    }

}


// ==================================================
// MEILLEURS AFFILIES
// ==================================================

async function loadStatisticsTopAffiliates() {

    const { data, error } = await sb.functions.invoke(
        "admin-top-affiliates"
    );

    if (error) throw error;

    const tbody = document.querySelector(
        "#topAffiliatesTable tbody"
    );

    if (!tbody) return;

    tbody.innerHTML = "";

    const medals = ["🥇", "🥈", "🥉"];

    if (!data || data.length === 0) {

        tbody.innerHTML = `
            <tr>
                <td colspan="4">Aucun affilié disponible.</td>
            </tr>
        `;

        return;
    }

    data.forEach((affiliate, index) => {

        const tr = document.createElement("tr");

        const values = [
            medals[index] || index + 1,
            affiliate.name || "Affilié",
            affiliate.sales ?? 0,
            formatMoney(affiliate.commissions)
        ];

        values.forEach(value => {

            const td = document.createElement("td");
            td.textContent = value;
            tr.appendChild(td);

        });

        tbody.appendChild(tr);

    });

}


// ==================================================
// MEILLEURS PRODUITS
// ==================================================

async function loadStatisticsTopProducts() {

    const { data, error } = await sb.functions.invoke(
        "admin-top-products"
    );

    if (error) throw error;

    const tbody = document.querySelector(
        "#topProductsTable tbody"
    );

    if (!tbody) return;

    tbody.innerHTML = "";

    const medals = ["🥇", "🥈", "🥉"];

    if (!data || data.length === 0) {

        tbody.innerHTML = `
            <tr>
                <td colspan="4">Aucun produit disponible.</td>
            </tr>
        `;

        return;
    }

    data.forEach((product, index) => {

        const tr = document.createElement("tr");

        const values = [
            medals[index] || index + 1,
            product.product_name || "Produit",
            product.sales ?? 0,
            formatMoney(product.revenue)
        ];

        values.forEach(value => {

            const td = document.createElement("td");
            td.textContent = value;
            tr.appendChild(td);

        });

        tbody.appendChild(tr);

    });

}


// ==================================================
// UTILITAIRES
// ==================================================

function setText(id, value) {

    const element = document.getElementById(id);

    if (element) {
        element.textContent = value;
    }

}


function formatMoney(value) {

    return Number(value || 0).toLocaleString("fr-FR") + " FCFA";

}
