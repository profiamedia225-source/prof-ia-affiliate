
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers":
        "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const BUCKET_NAME = "product-images";
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const allowedMimeTypes = [
    "image/jpeg",
    "image/png",
    "image/webp"
];

serve(async (req) => {

    if (req.method === "OPTIONS") {
        return new Response("ok", { headers: corsHeaders });
    }

    if (req.method !== "POST") {
        return jsonResponse(
            { success: false, error: "Méthode non autorisée." },
            405
        );
    }

    try {

        const supabase = createClient(
            Deno.env.get("SUPABASE_URL")!,
            Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
        );

        const body = await req.json();

        if (!body.product_name || !body.product_code) {
            throw new Error("Le nom et le code du produit sont obligatoires.");
        }

        /*
        ==========================================
        1. PRÉPARATION DE L'IMAGE
        ==========================================
        */

        let imageUrl = body.image_url || null;

        if (body.image_file) {

            const image = body.image_file;

            if (!allowedMimeTypes.includes(image.type)) {
                throw new Error("Format d'image non autorisé.");
            }

            const binaryString = atob(image.data);

            const imageBytes = new Uint8Array(binaryString.length);

            for (let i = 0; i < binaryString.length; i++) {
                imageBytes[i] = binaryString.charCodeAt(i);
            }

            if (imageBytes.length > MAX_IMAGE_SIZE) {
                throw new Error("L'image ne doit pas dépasser 5 Mo.");
            }

            /*
            ==========================================
            2. VÉRIFIER / CRÉER LE BUCKET
            ==========================================
            */

            const { data: bucket } =
                await supabase.storage.getBucket(BUCKET_NAME);

            if (!bucket) {

                const { error: bucketError } =
                    await supabase.storage.createBucket(
                        BUCKET_NAME,
                        {
                            public: true,
                            fileSizeLimit: MAX_IMAGE_SIZE,
                            allowedMimeTypes
                        }
                    );

                if (bucketError) {
                    throw bucketError;
                }
            }

            /*
            ==========================================
            3. ENVOYER L'IMAGE DANS STORAGE
            ==========================================
            */

            const extensionByMime: Record<string, string> = {
                "image/jpeg": "jpg",
                "image/png": "png",
                "image/webp": "webp"
            };

            const extension = extensionByMime[image.type];

            const productCode = String(body.product_code)
                .replace(/[^a-zA-Z0-9_-]/g, "_");

            const filePath =
                `${productCode}/${crypto.randomUUID()}.${extension}`;

            const { error: uploadError } =
                await supabase.storage
                    .from(BUCKET_NAME)
                    .upload(filePath, imageBytes, {
                        contentType: image.type,
                        cacheControl: "3600",
                        upsert: false
                    });

            if (uploadError) {
                throw uploadError;
            }

            /*
            ==========================================
            4. RÉCUPÉRER L'URL PUBLIQUE
            ==========================================
            */

            const { data: publicUrlData } =
                supabase.storage
                    .from(BUCKET_NAME)
                    .getPublicUrl(filePath);

            imageUrl = publicUrlData.publicUrl;
        }

        /*
        ==========================================
        5. CONSTRUIRE LE PRODUIT
        ==========================================
        */

        const product = {

            product_name: body.product_name,

            product_code: body.product_code,

            description: body.description || "",

            price: Number(body.price),

            currency: body.currency || "XOF",

            commission_rate: Number(body.commission_rate),

            systeme_course_url: body.systeme_course_url || null,

            status: body.status === true,

            image_url: imageUrl
        };

        /*
        ==========================================
        6. CRÉER OU MODIFIER LE PRODUIT
        ==========================================
        */

        let result;

        if (body.id) {

            result = await supabase
                .from("products")
                .update(product)
                .eq("id", body.id)
                .select()
                .single();

        } else {

            result = await supabase
                .from("products")
                .insert(product)
                .select()
                .single();

        }

        if (result.error) {
            throw result.error;
        }

        return jsonResponse({
            success: true,
            product: result.data
        });

    } catch (error) {

        console.error("ADMIN SAVE PRODUCT ERROR:", error);

        return jsonResponse(
            {
                success: false,
                error: error instanceof Error
                    ? error.message
                    : "Une erreur est survenue."
            },
            500
        );
    }

});

function jsonResponse(data: unknown, status = 200) {

    return new Response(
        JSON.stringify(data),
        {
            status,
            headers: {
                ...corsHeaders,
                "Content-Type": "application/json"
            }
        }
    );
}
