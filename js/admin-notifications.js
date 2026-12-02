
/*
====================================================
PROF IA MEDIA PARTNERS
NOTIFICATIONS ADMINISTRATEUR
====================================================
*/

let adminNotificationChannel = null;

document.addEventListener("DOMContentLoaded", async () => {

    try {

        const {
            data: { user },
            error
        } = await sb.auth.getUser();

        if (error || !user) {
            window.location.href = "login.html";
            return;
        }

        await loadAdminNotifications(user.id);

        startAdminNotificationRealtime(user.id);

    } catch (error) {

        console.error("Erreur notifications administrateur :", error);

    }

});


// ==================================================
// CHARGEMENT
// ==================================================

async function loadAdminNotifications(userId) {

    const container = document.getElementById(
        "adminNotificationsContainer"
    );

    if (!container) return;

    container.innerHTML = "<p>Chargement...</p>";

    const { data, error } = await sb
        .from("notifications")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

    if (error) {

        console.error(error);

        container.textContent =
            "Impossible de charger les notifications.";

        return;

    }

    container.innerHTML = "";

    if (!data || data.length === 0) {

        container.textContent =
            "🔔 Vous n'avez aucune notification.";

        await loadNotificationBadge();

        return;

    }

    data.forEach(notification => {

        const card = document.createElement("div");

        card.className = "notification-card";

        if (!notification.is_read) {
            card.classList.add("notification-unread");
        }

        const title = document.createElement("div");
        title.className = "notification-title";
        title.textContent = notification.title || "Notification";

        const message = document.createElement("div");
        message.className = "notification-message";
        message.textContent = notification.message || "";

        const date = document.createElement("div");
        date.className = "notification-date";
        date.textContent = new Date(
            notification.created_at
        ).toLocaleString("fr-FR");

        card.appendChild(title);
        card.appendChild(message);
        card.appendChild(date);

        if (!notification.is_read) {

            const button = document.createElement("button");

            button.className = "mark-read-btn";
            button.textContent = "✓ Marquer comme lu";

            button.addEventListener("click", async () => {

                await markAdminNotificationAsRead(
                    notification.id,
                    userId
                );

            });

            card.appendChild(button);

        }

        container.appendChild(card);

    });

    await loadNotificationBadge();

}


// ==================================================
// MARQUER COMME LU
// ==================================================

async function markAdminNotificationAsRead(notificationId, userId) {

    const { error } = await sb
        .from("notifications")
        .update({
            is_read: true
        })
        .eq("id", notificationId)
        .eq("user_id", userId);

    if (error) {

        console.error(error);

        alert("Impossible de mettre à jour la notification.");

        return;

    }

    await loadAdminNotifications(userId);

}


// ==================================================
// REALTIME
// ==================================================

function startAdminNotificationRealtime(userId) {

    if (adminNotificationChannel) {
        sb.removeChannel(adminNotificationChannel);
    }

    adminNotificationChannel = sb
        .channel(`admin-notifications-${userId}`)
        .on(
            "postgres_changes",
            {
                event: "*",
                schema: "public",
                table: "notifications",
                filter: `user_id=eq.${userId}`
            },
            async () => {

                await loadAdminNotifications(userId);

            }
        )
        .subscribe();

}


window.addEventListener("beforeunload", () => {

    if (adminNotificationChannel) {
        sb.removeChannel(adminNotificationChannel);
    }

});
