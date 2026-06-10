// ============================================================
// cart.js — Carrito persistente (localStorage) + render de la
// página del carrito. Fase 5.
// ============================================================

const KEY = "clam_cart";
const ARS = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
export const fmt = (n) => ARS.format(n || 0);

function read() {
  try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
}
function write(items) {
  localStorage.setItem(KEY, JSON.stringify(items));
  updateBubble();
  document.dispatchEvent(new CustomEvent("cart:changed"));
}

function esc(s) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export const cart = {
  getItems: read,
  getCount() { return read().reduce((n, it) => n + it.quantity, 0); },
  getSubtotal() { return read().reduce((s, it) => s + it.price * it.quantity, 0); },

  // item: { variantId, productId, name, size, color, price, image }
  addItem(item, quantity = 1) {
    const items = read();
    const found = items.find((i) => i.variantId === item.variantId);
    if (found) found.quantity += quantity;
    else items.push({ ...item, quantity });
    write(items);
    toast(`${item.name} agregado al carrito 💜`);
    document.dispatchEvent(new CustomEvent("cart:added"));
  },
  setQty(variantId, qty) {
    const items = read();
    const it = items.find((i) => i.variantId === variantId);
    if (!it) return;
    it.quantity = Math.max(1, qty);
    write(items);
  },
  removeItem(variantId) { write(read().filter((i) => i.variantId !== variantId)); },
  clear() { write([]); },
};

export function updateBubble() {
  const count = cart.getCount();
  document.querySelectorAll(".cart-bubble").forEach((el) => {
    el.textContent = count;
    el.style.display = count > 0 ? "flex" : "none";
  });
}

// ---------- Página del carrito ----------
export function initCartPage() {
  const root = document.querySelector("#cart-root");
  if (!root) return;
  render();

  function render() {
    const items = cart.getItems();
    if (!items.length) {
      root.innerHTML = `
        <div class="empty-state">
          <h3>Tu carrito está vacío (por ahora).</h3>
          <p>Date una vuelta por la colección, seguro algo te gusta.</p>
          <a class="btn btn--primary" href="productos.html" style="margin-top:var(--space-4)">Ver productos</a>
        </div>`;
      return;
    }
    root.innerHTML = `
      <div class="cart-layout">
        <div class="cart-items">
          ${items.map(itemRow).join("")}
        </div>
        <aside class="cart-summary">
          <h3>Resumen</h3>
          <div class="cart-summary__row"><span>Subtotal</span><strong>${fmt(cart.getSubtotal())}</strong></div>
          <div class="cart-summary__row" style="color:var(--gris-ui)"><span>Envío</span><span>Se calcula en el checkout</span></div>
          <a class="btn btn--gradient btn--block btn--lg" href="checkout.html" style="margin-top:var(--space-4)">Finalizar compra</a>
          <a class="btn btn--ghost btn--block" href="productos.html">Seguir comprando</a>
        </aside>
      </div>`;
    bind();
  }

  function itemRow(it) {
    return `
      <div class="cart-item" data-id="${it.variantId}">
        <img src="${it.image || "assets/img/placeholder.svg"}" alt="${it.name}">
        <div class="cart-item__info">
          <div class="cart-item__name">${it.name}</div>
          <div class="cart-item__meta">${[it.size, it.color].filter(Boolean).join(" · ")}</div>
          <button class="cart-item__remove" data-remove="${it.variantId}">Quitar</button>
        </div>
        <div class="qty">
          <button data-dec="${it.variantId}" aria-label="Restar">−</button>
          <span>${it.quantity}</span>
          <button data-inc="${it.variantId}" aria-label="Sumar">+</button>
        </div>
        <div class="cart-item__price">${fmt(it.price * it.quantity)}</div>
      </div>`;
  }

  function bind() {
    root.querySelectorAll("[data-inc]").forEach((b) => b.onclick = () => { const id = b.dataset.inc; cart.setQty(id, qty(id) + 1); render(); });
    root.querySelectorAll("[data-dec]").forEach((b) => b.onclick = () => { const id = b.dataset.dec; cart.setQty(id, qty(id) - 1); render(); });
    root.querySelectorAll("[data-remove]").forEach((b) => b.onclick = () => { cart.removeItem(b.dataset.remove); render(); });
  }
  function qty(id) { return cart.getItems().find((i) => i.variantId === id)?.quantity || 1; }
}

// ---------- Toast ----------
let toastTimer;
function toast(msg) {
  let el = document.querySelector(".clam-toast");
  if (!el) {
    el = document.createElement("div");
    el.className = "clam-toast";
    el.style.cssText =
      "position:fixed;left:50%;bottom:24px;transform:translateX(-50%) translateY(20px);" +
      "background:var(--tinta);color:#fff;padding:.8em 1.4em;border-radius:var(--radius-pill);" +
      "box-shadow:var(--shadow-lg);z-index:600;opacity:0;transition:.3s var(--ease-out);font-weight:600;";
    document.body.appendChild(el);
  }
  el.textContent = msg;
  requestAnimationFrame(() => { el.style.opacity = "1"; el.style.transform = "translateX(-50%) translateY(0)"; });
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.style.opacity = "0"; el.style.transform = "translateX(-50%) translateY(20px)"; }, 2600);
}

// ---------- Mini-cart (drawer lateral) ----------
const WA_NUMBER = "5491122340964";

export function initMiniCart() {
  if (document.querySelector("#cart-drawer")) return; // idempotente

  const overlay = document.createElement("div");
  overlay.className = "drawer-overlay"; overlay.id = "cart-overlay"; overlay.hidden = true;

  const drawer = document.createElement("aside");
  drawer.className = "drawer"; drawer.id = "cart-drawer";
  drawer.setAttribute("role", "dialog"); drawer.setAttribute("aria-label", "Tu carrito"); drawer.setAttribute("aria-hidden", "true");
  document.body.append(overlay, drawer);

  const open = () => { render(); overlay.hidden = false; requestAnimationFrame(() => { overlay.classList.add("is-open"); drawer.classList.add("is-open"); }); drawer.setAttribute("aria-hidden", "false"); };
  const close = () => { overlay.classList.remove("is-open"); drawer.classList.remove("is-open"); drawer.setAttribute("aria-hidden", "true"); setTimeout(() => { overlay.hidden = true; }, 320); };

  overlay.onclick = close;
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  document.querySelectorAll(".cart-link").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); open(); }));
  document.addEventListener("cart:changed", () => { if (drawer.classList.contains("is-open")) render(); });
  document.addEventListener("cart:added", open);

  function render() {
    const items = cart.getItems();
    const sub = cart.getSubtotal();
    const count = cart.getCount();
    const waText = encodeURIComponent("Hola Clam! Quiero hacer un pedido 🛍️");

    drawer.innerHTML = `
      <div class="drawer__head">
        <h3>Tu carrito${count ? ` <span style="color:var(--gris-ui);font-family:var(--font-body);font-size:var(--fs-base)">· ${count}</span>` : ""}</h3>
        <button class="drawer__close" aria-label="Cerrar">×</button>
      </div>
      ${items.length ? `<div class="drawer__ship">
        <div class="drawer__ship-txt">🎉 <b>Envío gratis sin compra mínima</b></div>
        <div class="ship-bar"><span class="ship-bar__fill" style="width:100%"></span></div>
      </div>` : ""}
      <div class="drawer__body">
        ${items.length ? items.map((it) => `
          <div class="cart-item" data-id="${esc(it.variantId)}">
            <div class="cart-item__media"><img src="${esc(it.image || "assets/img/placeholder.svg")}" alt="${esc(it.name)}"></div>
            <div class="cart-item__info">
              <div class="cart-item__name">${esc(it.name)}</div>
              <div class="cart-item__meta">${[it.size, it.color].filter(Boolean).map(esc).join(" · ") || "Único"}</div>
              <div class="cart-item__price">${fmt(it.price * it.quantity)}</div>
              <div class="qty"><button data-dec aria-label="Restar">−</button><span>${it.quantity}</span><button data-inc aria-label="Sumar">+</button></div>
              <br><a class="cart-item__remove" data-remove>Quitar</a>
            </div>
          </div>`).join("") : `
          <div class="drawer__empty">
            <svg viewBox="0 0 24 24" width="56" height="56" style="color:var(--violeta-200)" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 8h12l-1 12H7zM9 8a3 3 0 0 1 6 0"/></svg>
            <div><strong style="color:var(--tinta)">Tu carrito está vacío</strong><p style="font-size:var(--fs-sm);margin-top:4px">Sumá prendas y volvé acá para finalizar.</p></div>
            <a class="btn btn--gradient" href="productos.html">Ver la colección</a>
          </div>`}
      </div>
      ${items.length ? `<div class="drawer__foot">
        <div class="drawer__total"><span>Total</span><b>${fmt(sub)}</b></div>
        <div class="drawer__sub">Coordinás el pago por transferencia</div>
        <a class="btn btn--gradient btn--block btn--lg" href="checkout.html" style="margin-bottom:var(--space-3)">Finalizar compra</a>
        <a class="btn btn--whatsapp btn--block" href="https://wa.me/${WA_NUMBER}?text=${waText}" target="_blank" rel="noopener">Comprar por WhatsApp</a>
      </div>` : ""}`;

    drawer.querySelector(".drawer__close").onclick = close;
    drawer.querySelectorAll(".cart-item").forEach((row) => {
      const id = row.dataset.id;
      const q = () => cart.getItems().find((i) => i.variantId === id)?.quantity || 1;
      row.querySelector("[data-inc]").onclick = () => { cart.setQty(id, q() + 1); render(); };
      row.querySelector("[data-dec]").onclick = () => { cart.setQty(id, q() - 1); render(); };
      row.querySelector("[data-remove]").onclick = () => { cart.removeItem(id); render(); };
    });
  }
}

document.addEventListener("DOMContentLoaded", updateBubble);
