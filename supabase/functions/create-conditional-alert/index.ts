import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { resolveVerifiedUserId } from "../_shared/auth.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function response(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return response({ error: "Method not allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return response({ error: "Service unavailable" }, 503);
  }

  const userClient = createClient(supabaseUrl, anonKey);
  const userId = await resolveVerifiedUserId(req.headers.get("Authorization"), async (token) => {
    const { data, error } = await userClient.auth.getUser(token);
    return error ? null : data.user?.id ?? null;
  });
  if (!userId) return response({ error: "Please sign in to create an alert." }, 401);

  const body = await req.json().catch(() => null);
  if (!body || typeof body.name !== "string" || typeof body.naturalLanguage !== "string"
    || !Array.isArray(body.conditions) || typeof body.logic !== "string") {
    return response({ error: "Invalid alert request" }, 400);
  }

  const admin = createClient(supabaseUrl, serviceRoleKey);
  const { data, error } = await admin.rpc("create_conditional_alert", {
    _user_id: userId,
    _name: body.name,
    _natural_language: body.naturalLanguage,
    _conditions: body.conditions,
    _logic: body.logic,
  });

  if (error) {
    const message = error.message.toLowerCase();
    if (message.includes("insufficient_credits")) {
      return response({ error: "Insufficient credits", required: 2 }, 402);
    }
    if (message.includes("invalid_") || message.includes("identity_required")) {
      return response({ error: "Invalid alert request" }, 400);
    }
    console.error("create-conditional-alert failed");
    return response({ error: "Could not create the alert" }, 500);
  }

  return response({ alert: data });
});