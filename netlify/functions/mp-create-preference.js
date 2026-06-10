// ============================================================
// mp-create-preference — crea el pedido (pending) y la preferencia
// de Mercado Pago. Valida precios/stock contra la DB con service_role.
// ============================================================
const { createClient } = require("@supabase/supabase-js");

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return resp(405, { error: "Método no permitido" });
  try {
    const { items, customer, shipping } = JSON.parse(event.body || "{}");
    if (!items || !items.length) return resp(400, { error: "El carrito está vacío" });
    if (!customer || !customer.name || !customer.email) return resp(400, { error: "Faltan tus datos" });

    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

    const variantIds = items.map((i) => i.variantId);
    const { data: variants, error } = await supabase
      .from("product_variants")
      .select("id, stock, size, color, product:products(id, name, price, is_active)")
      .in("id", variantIds);
    if (error) throw error;

    const lineItems = [];
    const orderItems = [];
    let subtotal = 0;
    for (const it of items) {
      const v = (variants || []).find((x) => x.id === it.variantId);
      if (!v || !v.product || !v.product.is_active) return resp(400, { error: "Hay un producto que ya no está disponible" });
      if (v.stock < it.quantity) return resp(400, { error: `Sin stock suficiente de ${v.product.name}` });
      const price = Number(v.product.price);
      subtotal += price * it.quantity;
      lineItems.push({ title: v.product.name, quantity: it.quantity, unit_price: price, currency_id: "ARS" });
      orderItems.push({ variant_id: v.id, product_name: v.product.name, size: v.size, color: v.color, unit_price: price, quantity: it.quantity });
    }

    const shippingCost = 0; // a coordinar luego
    const total = subtotal + shippingCost;

    const { data: order, error: oErr } = await supabase.from("orders").insert({
      status: "pending",
      customer_name: customer.name,
      customer_email: customer.email,
      customer_phone: customer.phone || null,
      shipping_method: (shipping && shipping.method) || "envio",
      shipping_address: (shipping && shipping.address) || null,
      subtotal, shipping_cost: shippingCost, total,
      user_id: customer.userId || null,
    }).select().single();
    if (oErr) throw oErr;

    await supabase.from("order_items").insert(orderItems.map((oi) => ({ ...oi, order_id: order.id })));

    const site = process.env.SITE_URL || `https://${event.headers.host}`;
    const prefBody = {
      items: lineItems,
      payer: { name: customer.name, email: customer.email },
      external_reference: order.id,
      back_urls: {
        success: `${site}/gracias.html?status=approved&order=${order.id}`,
        pending: `${site}/gracias.html?status=pending&order=${order.id}`,
        failure: `${site}/gracias.html?status=failure&order=${order.id}`,
      },
      auto_return: "approved",
      notification_url: `${site}/.netlify/functions/mp-webhook`,
    };

    const mpRes = await fetch("https://api.mercadopago.com/checkout/preferences", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}` },
      body: JSON.stringify(prefBody),
    });
    const pref = await mpRes.json();
    if (!mpRes.ok) { console.error("MP preference error", pref); return resp(502, { error: "No se pudo iniciar el pago" }); }

    await supabase.from("orders").update({ mp_preference_id: pref.id }).eq("id", order.id);
    return resp(200, { init_point: pref.init_point, order_id: order.id });
  } catch (e) {
    console.error(e);
    return resp(500, { error: "Error del servidor" });
  }
};

function resp(statusCode, body) {
  return {
    statusCode,
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
    body: JSON.stringify(body),
  };
}
