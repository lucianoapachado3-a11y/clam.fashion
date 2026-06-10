// ============================================================
// wishlist.js — Favoritos persistentes (localStorage).
// Toggle del corazón en las cards, contador en la burbuja del nav
// y un drawer lateral con los guardados. Fase rediseño (Claude Design).
// ============================================================

import { cart, fmt } from "./cart.js?v=20260616";

const KEY = "clam_wishlist";

function read() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } }
function write(items) {
  localStorage.setItem(KEY, JSON.stringify(items));
  updateBubble(); syncHearts();
  document.dispatchEvent(new CustomEvent("wishlist:changed"));
}
function esc(s) { return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }

export const wishlist = {
  items: read,
  has(id) { return read().some((i) => i.id === id); },
  toggle(item) {
    const items = read();
    const i = items.findIndex((x) => x.id === item.id);
    if (i >= 0) items.splice(i, 1); else items.push(item);
    write(items);
    return i < 0; // true si quedó agregado
  },
  remove(id) { write(read().filter((i) => i.id !== id)); },
};

function updateBubble() {
  const n = read().length;
  document.querySelectorAll(".wish-bubble").forEach((el) => {
    el.textContent = n; el.style.display = n > 0 ? "flex" : "none";
  });
  document.querySelectorAll(".wish-link").forEach((b) => b.classList.toggle("is-active", n > 0));
}

function syncHearts() {
  const ids = read().map((i) => i.id);
  document.querySelectorAll(".wish-btn[data-wish]").forEach((b) => {
    const on = ids.includes(b.dataset.wish);
    b.classList.toggle("is-active", on);
    b.setAttribute("aria-pressed", on ? "true" : "false");
  });
}

// Construye el item desde el contexto de la card
function itemFromCard(btn) {
  const card = btn.closest(".product-card");
  const add = card && card.querySelector("[data-add]");
  return {
    id: btn.dataset.wish,
    name: (add && add.dataset.name) || (card && card.querySelector(".product-card__name")?.textContent) || "Producto",
    price: Number(add && add.dataset.price) || 0,
    image: (add && add.dataset.image) || (card && card.querySelector("img")?.getAttribute("src")) || "assets/img/placeholder.svg",
    slug: (add && add.dataset.slug) || "",
    variantId: (add && add.dataset.add) || btn.dataset.wish,
  };
}

export function initWishlist() {
  updateBubble(); syncHearts();
  // Re-sincronizar corazones cuando se (re)renderizan cards
  ["cards:rendered", "catalog:rendered"].forEach((ev) => document.addEventListener(ev, syncHearts));

  // Toggle del corazón (delegado: sirve para cards renderizadas por JS)
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".wish-btn[data-wish]");
    if (!btn) return;
    e.preventDefault();
    wishlist.toggle(itemFromCard(btn));
  });

  buildDrawer();
}

// ---------- Drawer ----------
function buildDrawer() {
  if (document.querySelector("#wish-drawer")) return;
  const overlay = document.createElement("div");
  overlay.className = "drawer-overlay"; overlay.id = "wish-overlay"; overlay.hidden = true;
  const drawer = document.createElement("aside");
  drawer.className = "drawer"; drawer.id = "wish-drawer"; drawer.setAttribute("aria-label", "Tus favoritos"); drawer.setAttribute("aria-hidden", "true");
  drawer.innerHTML = `
    <div class="drawer__head"><h3>Tus favoritos</h3><button class="drawer__close" aria-label="Cerrar">×</button></div>
    <div class="drawer__body"></div>`;
  document.body.append(overlay, drawer);

  const open = () => { render(); overlay.hidden = false; requestAnimationFrame(() => { overlay.classList.add("is-open"); drawer.classList.add("is-open"); }); drawer.setAttribute("aria-hidden", "false"); };
  const close = () => { overlay.classList.remove("is-open"); drawer.classList.remove("is-open"); drawer.setAttribute("aria-hidden", "true"); setTimeout(() => { overlay.hidden = true; }, 320); };

  overlay.onclick = close;
  drawer.querySelector(".drawer__close").onclick = close;
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  document.querySelectorAll(".wish-link").forEach((b) => b.addEventListener("click", (e) => { e.preventDefault(); open(); }));
  document.addEventListener("wishlist:changed", () => { if (drawer.classList.contains("is-open")) render(); });

  function render() {
    const items = wishlist.items();
    const body = drawer.querySelector(".drawer__body");
    if (!items.length) {
      body.innerHTML = `<div class="drawer__empty">
        <svg viewBox="0 0 24 24" width="56" height="56" style="color:var(--violeta-200)"><path d="M12 21s-8.5-5.5-8.5-11.6A4.9 4.9 0 0 1 12 6.6a4.9 4.9 0 0 1 8.5 2.8C20.5 15.5 12 21 12 21z"/></svg>
        <div><strong style="color:var(--tinta)">Todavía no guardaste nada</strong><p style="font-size:var(--fs-sm);margin-top:4px">Tocá el ♥ en las prendas que te gusten.</p></div>
        <a class="btn btn--gradient" href="productos.html">Explorar prendas</a></div>`;
      return;
    }
    body.innerHTML = items.map((it) => `
      <div class="cart-item" data-id="${esc(it.id)}">
        <div class="cart-item__media"><img src="${esc(it.image)}" alt="${esc(it.name)}"></div>
        <div class="cart-item__info">
          <div class="cart-item__name">${esc(it.name)}</div>
          <div class="cart-item__price">${fmt(it.price)}</div>
          <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;align-items:center">
            <button class="btn btn--primary" style="padding:.5em 1em;font-size:var(--fs-sm)" data-wadd>Agregar</button>
            <a class="cart-item__remove" data-wremove>Quitar</a>
          </div>
        </div>
      </div>`).join("");
    body.querySelectorAll(".cart-item").forEach((row) => {
      const it = items.find((x) => x.id === row.dataset.id);
      row.querySelector("[data-wadd]").onclick = () => cart.addItem({
        variantId: it.variantId, productId: it.id, name: it.name, size: "", color: "", price: it.price, image: it.image,
      });
      row.querySelector("[data-wremove]").onclick = () => wishlist.remove(it.id);
    });
  }
}
