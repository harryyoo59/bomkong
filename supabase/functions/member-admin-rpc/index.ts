import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

/**
 * 결제·회원 잠금 함수 전용 통로.
 * 손님 REST 로는 막혀 있고, 앱 서버만 비밀글과 함께 여기를 부름.
 */
const ALLOWED = new Set([
  "apply_member_billing",
  "apply_emoticon_billing",
  "apply_emoticon_gift_billing",
  "apply_emoticon_gift_billing_by_subscription",
  "claim_emoticon_gift_recipient",
  "create_emoticon_gift",
  "find_member_id_by_email",
  "get_emoticon_gift_by_id",
  "get_emoticon_gift_by_token",
  "get_emoticon_gift_for_member",
  "parent_signup_counts",
  "parent_active_counts",
  "parent_login_visit_counts",
  "parent_guest_visit_counts",
  "parent_logged_in_users",
  "parent_realtime_activity_2h",
  "record_realtime_activity",
  "record_guest_site_visit",
  "record_room_visit",
  "room_visit_counts",
  "record_shop_button_visit",
  "shop_button_visit_counts",
  "record_coupang_category_visit",
  "coupang_category_visit_counts",
  "record_coupang_product_click",
  "coupang_product_yesterday_clicks",
  "coupang_product_total_clicks",
  "record_emoticon_purchase",
  "emoticon_purchase_counts",
  "record_lobby_button_click",
  "parent_lobby_button_click_counts",
]);

const NEEDS_SECRET_ARG = new Set([
  "apply_member_billing",
  "apply_emoticon_billing",
  "apply_emoticon_gift_billing",
  "apply_emoticon_gift_billing_by_subscription",
  "claim_emoticon_gift_recipient",
  "create_emoticon_gift",
  "find_member_id_by_email",
  "get_emoticon_gift_by_id",
  "get_emoticon_gift_by_token",
  "get_emoticon_gift_for_member",
  "parent_logged_in_users",
  "parent_realtime_activity_2h",
  "record_realtime_activity",
  "record_guest_site_visit",
  "record_room_visit",
  "room_visit_counts",
  "record_shop_button_visit",
  "shop_button_visit_counts",
  "record_coupang_category_visit",
  "coupang_category_visit_counts",
  "record_coupang_product_click",
  "coupang_product_yesterday_clicks",
  "coupang_product_total_clicks",
  "record_emoticon_purchase",
  "emoticon_purchase_counts",
  "record_lobby_button_click",
]);

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers":
          "authorization, x-client-info, apikey, content-type",
      },
    });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "method_not_allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  let body: { name?: string; args?: Record<string, unknown>; secret?: string };
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "bad_json" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!ALLOWED.has(name)) {
    return new Response(JSON.stringify({ error: "bad_op" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const args = body.args && typeof body.args === "object" ? body.args : {};
  const secretFromArgs =
    typeof args.p_secret === "string" ? args.p_secret : "";
  const secretFromBody = typeof body.secret === "string" ? body.secret : "";
  const secret = (secretFromArgs || secretFromBody).trim();

  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!supabaseUrl || !serviceKey) {
    return new Response(JSON.stringify({ error: "misconfigured" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: secretOk, error: secretError } = await supabase.rpc(
    "billing_secret_ok",
    { p_secret: secret },
  );
  if (secretError || secretOk !== true) {
    return new Response(JSON.stringify({ error: "forbidden" }), {
      status: 403,
      headers: { "Content-Type": "application/json" },
    });
  }

  const rpcArgs = NEEDS_SECRET_ARG.has(name)
    ? { ...args, p_secret: secret }
    : {};

  const { data, error } = await supabase.rpc(name, rpcArgs);
  if (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  return new Response(JSON.stringify({ data }), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
    },
  });
});
