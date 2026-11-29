
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(
  body: Record<string, unknown>,
  status = 200,
) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

function generateOrderReference(): string {
  const date = new Date();
  const stamp =
    date.getFullYear().toString() +
    String(date.getMonth() + 1).padStart(2, "0") +
    String(date.getDate()).padStart(2, "0");

  const random = crypto.randomUUID()
    .replaceAll("-", "")
    .substring(0, 12)
    .toUpperCase();

  return `PIM-ORD-${stamp}-${random}`;
}

const ALLOWED_PAYMENT_METHODS = [
  "wave",
  "orange",
  "mtn",
  "moov",
];

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({
      success: false,
      message: "Méthode POST obligatoire.",
    }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get(
      "SUPABASE_SERVICE_ROLE_KEY",
    );

    if (!supabaseUrl || !serviceRoleKey) {
      console.error("Configuration Supabase incomplète.");

      return jsonResponse({
        success: false,
        message: "Configuration serveur incomplète.",
      }, 500);
    }

    const authorization = req.headers.get("Authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return jsonResponse({
        success: false,
        message: "Authentification requise.",
      }, 401);
    }

    const supabase = createClient(
      supabaseUrl,
      serviceRoleKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      },
    );

    const token = authorization.substring(7);

    const { data: authData, error: authError } =
      await supabase.auth.getUser(token);

    if (authError || !authData.user) {
      return jsonResponse({
        success: false,
        message: "Session utilisateur invalide.",
      }, 401);
    }

    const user = authData.user;

    let body: Record<string, unknown>;

    try {
      body = await req.json();
    } catch {
      return jsonResponse({
        success: false,
        message: "Corps JSON invalide.",
      }, 400);
    }

    const productCode = String(
      body.productCode ?? "",
    ).trim();

    const paymentMethod = String(
      body.paymentMethod ?? "",
    ).trim().toLowerCase();

    if (!productCode) {
      return jsonResponse({
        success: false,
        message: "Code produit manquant.",
      }, 400);
    }

    if (!ALLOWED_PAYMENT_METHODS.includes(paymentMethod)) {
      return jsonResponse({
        success: false,
        message: "Moyen de paiement non autorisé.",
      }, 400);
    }

    // 1. Vérifier le profil de l'acheteur.
    const { data: profile, error: profileError } =
      await supabase
        .from("profiles")
        .select(
          "id, referred_by, pending_referral_code",
        )
        .eq("id", user.id)
        .maybeSingle();

    if (profileError || !profile) {
      console.error(
        "Erreur chargement profil :",
        profileError?.message,
      );

      return jsonResponse({
        success: false,
        message: "Profil utilisateur introuvable.",
      }, 404);
    }

    // 2. Récupérer le produit depuis la base.
    const { data: product, error: productError } =
      await supabase
        .from("products")
        .select(
          "id, product_code, product_name, price, currency, status",
        )
        .eq("product_code", productCode)
        .maybeSingle();

    if (productError || !product) {
      return jsonResponse({
        success: false,
        message: "Produit introuvable.",
      }, 404);
    }

    if (product.status !== true) {
      return jsonResponse({
        success: false,
        message: "Ce produit n'est pas disponible.",
      }, 400);
    }

    // 3. Vérifier le prix et la devise.
    const amount = Number(product.price);
    const currency = String(
      product.currency || "XOF",
    ).toUpperCase();

    if (!Number.isFinite(amount) || amount <= 0) {
      return jsonResponse({
        success: false,
        message: "Prix du produit invalide.",
      }, 400);
    }

    if (currency !== "XOF") {
      return jsonResponse({
        success: false,
        message: "Seuls les paiements en XOF sont autorisés.",
      }, 400);
    }

    // 4. Identifier le parrain.
    let affiliateId: string | null = null;

    if (
      profile.referred_by &&
      profile.referred_by !== user.id
    ) {
      affiliateId = profile.referred_by;
    }

    // Si aucun parrain n'est enregistré, vérifier
    // le code de parrainage en attente.
    if (
      !affiliateId &&
      profile.pending_referral_code
    ) {
      const { data: sponsor, error: sponsorError } =
        await supabase
          .from("profiles")
          .select("id")
          .eq(
            "affiliate_code",
            profile.pending_referral_code,
          )
          .maybeSingle();

      if (sponsorError) {
        console.error(
          "Erreur recherche parrain :",
          sponsorError.message,
        );

        return jsonResponse({
          success: false,
          message: "Impossible de vérifier le parrainage.",
        }, 500);
      }

      if (sponsor && sponsor.id !== user.id) {
        affiliateId = sponsor.id;

        const { error: referralUpdateError } =
          await supabase
            .from("profiles")
            .update({
              referred_by: affiliateId,
              pending_referral_code: null,
              updated_at: new Date().toISOString(),
            })
            .eq("id", user.id);

        if (referralUpdateError) {
          console.error(
            "Erreur attribution parrain :",
            referralUpdateError.message,
          );

          return jsonResponse({
            success: false,
            message: "Impossible d'enregistrer le parrainage.",
          }, 500);
        }
      }
    }

    // 5. Créer la commande côté serveur.
    const orderReference = generateOrderReference();

    const orderToInsert = {
      user_id: user.id,
      affiliate_id: affiliateId,
      order_reference: orderReference,
      product_id: product.product_code,
      product_name: product.product_name,
      amount,
      currency,
      payment_provider: "jeko",
      status: "pending",
      customer_email: user.email ?? null,
    };

    const { data: order, error: orderError } =
      await supabase
        .from("orders")
        .insert(orderToInsert)
        .select(
          "id, order_reference, product_id, product_name, amount, currency, status",
        )
        .single();

    if (orderError || !order) {
      console.error(
        "Erreur création commande :",
        orderError?.message,
      );

      return jsonResponse({
        success: false,
        message: "Impossible de créer la commande.",
      }, 500);
    }

    console.log("Commande JEKO créée :", {
      orderId: order.id,
      userId: user.id,
      productCode: product.product_code,
      affiliateId,
    });

    return jsonResponse({
      success: true,
      message: "Commande créée avec succès.",
      order,
      paymentMethod,
    });

  } catch (error) {
    console.error(
      "Erreur create-jeko-order :",
      error instanceof Error
        ? error.message
        : "Erreur inconnue",
    );

    return jsonResponse({
      success: false,
      message: "Erreur interne lors de la création de la commande.",
    }, 500);
  }
});
