// ============================================================
// checkout.js — Checkout en 3 pasos (Datos → Envío → Pago).
// El pago real lo procesa Mercado Pago: el paso final crea la
// preferencia vía Netlify Function y redirige. El carrito NO se
// vacía acá; se vacía en gracias.html sólo si el pago se aprueba.
// ============================================================

import { cart, fmt } from "./cart.js?v=20260616";
import { supabase } from "./supabase-client.js?v=20260607";
import { productCode } from "./products.js?v=20260607";

const API = "/.netlify/functions/mp-create-preference";
const WA = "5491122340964";
// ⚠️ Reemplazar por los datos reales de la cuenta de la empresa
const TRANSFER = { alias: "clam.fashion", holder: "Cintia Yamila Guiral", bank: "Mercado Pago" };
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Código corto para identificar cada ítem (mismo que en catálogo/ficha/admin)
const itemCode = (it) => productCode(it.productId || it.variantId);

// Mensaje de WhatsApp con el detalle del pedido (sin montos)
function buildWaText() {
  const lines = cart.getItems().map((it, n) => {
    const opts = [it.size, it.color].filter(Boolean).join(" / ");
    return `${n + 1}. ${it.name}${opts ? ` (${opts})` : ""} — x${it.quantity}  [${itemCode(it)}]`;
  });
  return `Hola Clam! Quiero coordinar mi pedido 🛍️\n\n${lines.join("\n")}\n\n¿Me confirmás stock y coordinamos la entrega? 🙌`;
}

export function initCheckout() {
  const root = document.querySelector("#checkout-root");
  if (!root) return;

  if (!cart.getItems().length) {
    root.innerHTML = `
      <div class="empty-state">
        <h3>No hay nada para pagar.</h3>
        <p>Agregá productos al carrito y volvé.</p>
        <a class="btn btn--gradient" href="productos.html" style="margin-top:var(--space-4)">Ver productos</a>
      </div>`;
    return;
  }

  const state = { step: 1, name: "", email: "", phone: "", method: "retiro", address: "" };

  // Prefill si hay sesión
  supabase.auth.getUser().then(({ data }) => {
    if (!data?.user) return;
    state.email = state.email || data.user.email || "";
    const m = data.user.user_metadata || {};
    if (!state.name && m.full_name) state.name = m.full_name;
    if (state.step === 1) render();
  });

  render();

  function render() {
    root.innerHTML = `
      <div class="checkout">
        <div class="checkout__main">
          ${stepsHTML()}
          ${state.step === 1 ? stepDatos() : state.step === 2 ? stepEnvio() : stepPago()}
          <p class="help-error" id="ck-error" style="display:none;margin-top:var(--space-4)"></p>
          <div class="checkout__nav">
            ${state.step > 1
              ? `<button type="button" class="btn btn--ghost" id="ck-back">← Atrás</button>`
              : `<a class="btn btn--ghost" href="carrito.html">← Volver al carrito</a>`}
            ${state.step < 3
              ? `<button type="button" class="btn btn--gradient" id="ck-next">Continuar →</button>`
              : `<button type="button" class="btn btn--gradient btn--lg" id="ck-pay">Pagar con Mercado Pago</button>`}
          </div>
        </div>
        ${summaryHTML()}
      </div>`;
    bind();
  }

  function stepsHTML() {
    const steps = ["Tus datos", "Envío", "Pago"];
    return `<div class="steps">${steps.map((lbl, i) => {
      const n = i + 1;
      const cls = n === state.step ? "is-active" : n < state.step ? "is-done" : "";
      const inner = n < state.step
        ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M5 12l5 5 9-10"/></svg>`
        : n;
      return `<div class="step ${cls}"><span class="step__num">${inner}</span><span class="step__lbl">${lbl}</span></div>` +
        (n < 3 ? `<span class="step__bar ${n < state.step ? "is-done" : ""}"></span>` : "");
    }).join("")}</div>`;
  }

  function stepDatos() {
    return `
      <h2 style="margin-bottom:var(--space-5)">Tus datos</h2>
      <div class="field-grid">
        <div class="field field--full"><label for="ck-name">Nombre y apellido</label><input id="ck-name" value="${esc(state.name)}" placeholder="Ej: Sofía Rodríguez" required></div>
        <div class="field field--full"><label for="ck-email">Email</label><input id="ck-email" type="email" value="${esc(state.email)}" placeholder="tucorreo@email.com" required></div>
        <div class="field field--full"><label for="ck-phone">Teléfono / WhatsApp</label><input id="ck-phone" type="tel" value="${esc(state.phone)}" placeholder="11 2234 0964"></div>
      </div>`;
  }

  function stepEnvio() {
    const opt = (val, ic, title, desc, price, free) => `
      <label class="ship-opt ${state.method === val ? "is-active" : ""}">
        <input type="radio" name="ship" value="${val}" ${state.method === val ? "checked" : ""}>
        <span class="ship-opt__ic">${ic}</span>
        <span class="ship-opt__body"><b>${title}</b><span>${desc}</span></span>
        <span class="ship-opt__price ${free ? "free" : ""}">${price}</span>
      </label>`;
    return `
      <h2 style="margin-bottom:var(--space-5)">¿Cómo lo recibís?</h2>
      <div class="ship-options">
        ${opt("retiro",
          `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l1.5-5h15L21 9M4 9v11h16V9M4 9h16"/><path d="M9 20v-6h6v6"/></svg>`,
          "Retiro en el local", "Suipacha 1927, Marcos Paz", "Gratis", true)}
        ${opt("envio",
          `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 5h13v10H1zM14 8h4l3 3v4h-7"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/></svg>`,
          "Envío a domicilio", "A todo el país · costo a coordinar", "A coordinar", false)}
      </div>
      <div class="field field--full" id="ck-address-wrap" style="margin-top:var(--space-5);${state.method === "envio" ? "" : "display:none"}">
        <label for="ck-address">Dirección de envío</label>
        <input id="ck-address" value="${esc(state.address)}" placeholder="Calle, número, localidad, CP">
      </div>`;
  }

  function stepPago() {
    return `
      <h2 style="margin-bottom:var(--space-5)">Pago</h2>
      <div class="pay-options">
        <label class="pay-opt is-active">
          <input type="radio" name="pay" value="mp" checked>
          <span class="pay-opt__logo" style="color:#00B1EA">MP</span>
          <span class="pay-opt__body"><b>Mercado Pago</b><span>Tarjeta, débito o dinero en cuenta</span></span>
        </label>
      </div>
      <p style="margin-top:var(--space-5);color:var(--color-text-muted);font-size:var(--fs-sm)">Al continuar te llevamos a Mercado Pago para completar el pago de forma segura. No guardamos los datos de tu tarjeta.</p>
      <button type="button" class="btn btn--outline btn--block" id="ck-transfer" style="margin-top:var(--space-4)">Pagar con transferencia</button>
      <a class="btn btn--whatsapp btn--block" style="margin-top:var(--space-3)" href="https://wa.me/${WA}?text=${encodeURIComponent(buildWaText())}" target="_blank" rel="noopener">O coordiná por WhatsApp</a>`;
  }

  function summaryHTML() {
    const items = cart.getItems();
    const sub = cart.getSubtotal();
    const shipTxt = state.method === "retiro" ? `<span style="color:var(--color-success);font-weight:600">Gratis</span>` : "A coordinar";
    return `
      <aside class="order-summary">
        <h3>Tu pedido <span>${cart.getCount()} ${cart.getCount() === 1 ? "ítem" : "ítems"}</span></h3>
        <div class="order-list">
          ${items.map((it) => `
            <div class="order-item">
              <div class="order-item__media"><img src="${esc(it.image || "assets/img/placeholder.svg")}" alt="${esc(it.name)}"><span class="qty-dot">${it.quantity}</span></div>
              <div class="order-item__info">
                <div class="order-item__name">${esc(it.name)}</div>
                <div class="order-item__meta">${[it.size, it.color].filter(Boolean).map(esc).join(" · ") || "Único"}</div>
                <div class="order-item__price">${fmt(it.price * it.quantity)}</div>
              </div>
            </div>`).join("")}
        </div>
        <div class="totals">
          <div class="totals__row"><span>Subtotal</span><b>${fmt(sub)}</b></div>
          <div class="totals__row"><span>Envío</span><span>${shipTxt}</span></div>
        </div>
        <div class="totals__grand"><span>Total</span><b>${fmt(sub)}</b></div>
        <div class="totals__cuotas">Pagás con Mercado Pago</div>
        <p class="secure"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg> Pago protegido con Mercado Pago</p>
      </aside>`;
  }

  // Lee los inputs del paso actual al state (para no perder lo tipeado)
  function readStep() {
    if (state.step === 1) {
      state.name = val("#ck-name"); state.email = val("#ck-email"); state.phone = val("#ck-phone");
    } else if (state.step === 2) {
      const m = root.querySelector('input[name="ship"]:checked');
      if (m) state.method = m.value;
      state.address = val("#ck-address");
    }
  }
  function val(s) { const el = root.querySelector(s); return el ? el.value.trim() : ""; }
  function showErr(msg) { const e = root.querySelector("#ck-error"); if (e) { e.textContent = msg; e.style.display = "block"; } }

  function validStep() {
    if (state.step === 1) {
      if (!state.name) return "Poné tu nombre y apellido.";
      if (!state.email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(state.email)) return "Poné un email válido.";
    }
    if (state.step === 2 && state.method === "envio" && !state.address) return "Ingresá la dirección de envío.";
    return "";
  }

  function bind() {
    const back = root.querySelector("#ck-back");
    if (back) back.onclick = () => { readStep(); state.step--; render(); };
    const next = root.querySelector("#ck-next");
    if (next) next.onclick = () => { readStep(); const err = validStep(); if (err) return showErr(err); state.step++; render(); };

    // Envío: marcar opción + mostrar/ocultar dirección
    root.querySelectorAll('input[name="ship"]').forEach((r) => r.onchange = () => {
      state.method = r.value;
      root.querySelectorAll(".ship-opt").forEach((o) => o.classList.toggle("is-active", o.querySelector("input").checked));
      const wrap = root.querySelector("#ck-address-wrap");
      if (wrap) wrap.style.display = state.method === "envio" ? "" : "none";
      // actualizar resumen (envío gratis/coordinar)
      const sum = root.querySelector(".order-summary");
      if (sum) sum.outerHTML = summaryHTML();
    });

    const pay = root.querySelector("#ck-pay");
    if (pay) pay.onclick = onPay;
    const transfer = root.querySelector("#ck-transfer");
    if (transfer) transfer.onclick = openTransferModal;
  }

  function openTransferModal() {
    const total = fmt(cart.getSubtotal());
    const wa = `https://wa.me/${WA}?text=${encodeURIComponent(buildWaText())}`;
    const overlay = document.createElement("div");
    overlay.className = "modal-overlay";
    overlay.innerHTML = `
      <div class="modal" role="dialog" aria-modal="true" aria-label="Pago por transferencia" style="background:linear-gradient(165deg,#0a1733,#05060f);color:#eaf4ff;border:1px solid rgba(0,158,227,.4);box-shadow:0 20px 60px rgba(0,158,227,.25),var(--shadow-lg)">
        <div class="modal__head">
          <h3 style="margin:0;display:flex;align-items:center;gap:.5em;color:#fff"><span style="background:#009EE3;color:#001a33;font-weight:800;font-size:.8rem;border-radius:6px;padding:.25em .5em;letter-spacing:.03em">MP</span> Transferencia a Mercado Pago</h3>
          <button type="button" class="modal__close" id="tr-close" aria-label="Cerrar" style="color:#9cc7e8">×</button>
        </div>
        <div class="transfer-warn" style="display:flex;gap:.6em;align-items:flex-start;background:rgba(0,158,227,.12);border:1px solid rgba(0,158,227,.5);border-radius:var(--radius-md);padding:var(--space-4);margin-bottom:var(--space-5);color:#dbeeff">
          <span style="font-size:1.2rem;line-height:1">⚠️</span>
          <p style="margin:0;font-size:var(--fs-sm)"><b style="color:#fff">Importante:</b> antes de transferir, escribinos por WhatsApp para consultar stock y coordinar la venta. Recién después hacé la transferencia.</p>
        </div>
        <dl class="transfer-data" style="display:grid;grid-template-columns:auto 1fr;gap:var(--space-3) var(--space-4);margin:0 0 var(--space-5)">
          <dt style="color:#7fb3d8;font-size:var(--fs-sm)">Alias</dt>
          <dd style="margin:0;font-weight:var(--fw-bold);color:#fff;display:flex;gap:.6em;align-items:center">${esc(TRANSFER.alias)}<button type="button" id="tr-copy" style="padding:.2em .7em;font-size:var(--fs-xs);font-weight:700;border-radius:var(--radius-pill);background:#009EE3;color:#001a33;border:0;cursor:pointer">Copiar</button></dd>
          <dt style="color:#7fb3d8;font-size:var(--fs-sm)">Titular</dt>
          <dd style="margin:0;font-weight:var(--fw-semibold);color:#eaf4ff">${esc(TRANSFER.holder)}</dd>
          <dt style="color:#7fb3d8;font-size:var(--fs-sm)">Banco / billetera</dt>
          <dd style="margin:0;font-weight:var(--fw-semibold);color:#eaf4ff">${esc(TRANSFER.bank)}</dd>
          <dt style="color:#7fb3d8;font-size:var(--fs-sm)">Monto total</dt>
          <dd style="margin:0;font-weight:var(--fw-bold);color:#34d6ff;font-size:var(--fs-lg)">${total}</dd>
        </dl>
        <a class="btn btn--whatsapp btn--block" href="${wa}" target="_blank" rel="noopener">Consultar stock por WhatsApp</a>
      </div>`;
    document.body.appendChild(overlay);
    const close = () => overlay.remove();
    overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
    overlay.querySelector("#tr-close").onclick = close;
    const copyBtn = overlay.querySelector("#tr-copy");
    copyBtn.onclick = async () => {
      try { await navigator.clipboard.writeText(TRANSFER.alias); copyBtn.textContent = "¡Copiado!"; setTimeout(() => (copyBtn.textContent = "Copiar"), 1500); } catch {}
    };
  }

  async function onPay() {
    const err = validStep();
    if (err) return showErr(err);
    const btn = root.querySelector("#ck-pay");
    btn.disabled = true; btn.textContent = "Redirigiendo a Mercado Pago…";
    try {
      const { data: sess } = await supabase.auth.getUser();
      const res = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.getItems().map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
          customer: { name: state.name, email: state.email, phone: state.phone, userId: sess?.user?.id || null },
          shipping: { method: state.method, address: state.method === "envio" ? state.address : null },
        }),
      });
      const raw = await res.text();
      let data = {};
      try { data = raw ? JSON.parse(raw) : {}; } catch { data = {}; }
      if (!res.ok) throw new Error(data.error || `El pago no está disponible ahora (error ${res.status})`);
      if (!data.init_point) throw new Error(data.error || "No se pudo iniciar el pago");
      // No vaciamos el carrito acá: se limpia en gracias.html si el pago se aprueba.
      window.location.href = data.init_point;
    } catch (e) {
      showErr(e.message + ". Probá de nuevo o escribinos por WhatsApp.");
      btn.disabled = false; btn.textContent = "Pagar con Mercado Pago";
    }
  }
}
