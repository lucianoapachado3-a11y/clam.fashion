// ============================================================
// mp-webhook — recibe la notificación de Mercado Pago, confirma el
// pago, marca el pedido como pagado y descuenta stock. Idempotente.
// ============================================================
const { createClient } = require("@supabase/supabase-js");

exports.handler = async (event) => {
  try {
    const q = event.queryStringParameters || {};
    let topic = q.type || q.topic;
    let paymentId = q["data.id"] || q.id;
    if (event.body) {
      try { const b = JSON.parse(event.body); topic = b.type || topic; paymentId = (b.data && b.data.id) || paymentId; } catch (_) {}
    }
    if (topic !== "payment" || !paymentId) return ok("ignored");

    // Traer el pago real desde MP (no confiar en el body)
    const mpRes = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
      headers: { Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}` },
    });
    const payment = await mpRes.json();
    if (!mpRes.ok) { console.error("MP get payment error", payment); return ok("mp-error"); }

    const orderId = payment.external_reference;
    if (!orderId) return ok("no-ref");

    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
    const { data: order } = await supabase.from("orders").select("id, status").eq("id", orderId).single();
    if (!order) return ok("no-order");

    if (payment.status === "approved" && order.status !== "paid") {
      await supabase.from("orders").update({ status: "paid", mp_payment_id: String(paymentId) }).eq("id", orderId);
      const { data: lineItems } = await supabase.from("order_items").select("variant_id, quantity").eq("order_id", orderId);
      for (const it of lineItems || []) {
        if (!it.variant_id) continue;
        const { data: v } = await supabase.from("product_variants").select("stock").eq("id", it.variant_id).single();
        if (v) await supabase.from("product_variants").update({ stock: Math.max((v.stock || 0) - it.quantity, 0) }).eq("id", it.variant_id);
      }
    } else if (["rejected", "cancelled"].includes(payment.status) && order.status === "pending") {
      await supabase.from("orders").update({ status: "cancelled", mp_payment_id: String(paymentId) }).eq("id", orderId);
    }
    return ok("ok");
  } catch (e) {
    console.error(e);
    return ok("error"); // 200 siempre para que MP no reintente por errores nuestros
  }
};

function ok(msg) { return { statusCode: 200, body: msg }; }
