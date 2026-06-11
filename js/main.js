// ============================================================
// main.js — UI común: nav, mega-menú, anuncio, mini-cart, wishlist,
// newsletter, y arranque de la lógica de catálogo según la página.
// ============================================================

import { initFeatured, initCatalog, initProductPage, getCategories, getInstagram, getReels, getLookbook, getCatalogPhotos, esc } from "./products.js?v=20260617";
import { cart, initCartPage, initMiniCart } from "./cart.js?v=20260616";
import { initWishlist } from "./wishlist.js?v=20260611";
import { initCheckout } from "./checkout.js?v=20260616";
import { initAccountPage, initNavAuth } from "./auth.js?v=20260611";
import { applySiteContent } from "./site-content.js?v=20260616";

function safe(fn, name) {
  try { fn(); } catch (e) { console.warn(`[init ${name}]`, e); }
}

// Navbar móvil (toggle de links)
function initNav() {
  const toggle = document.querySelector(".nav__toggle");
  const links = document.querySelector(".nav__links");
  if (!toggle || !links) return;
  toggle.addEventListener("click", () => links.classList.toggle("is-open"));
  links.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => links.classList.remove("is-open")));
}

// Mega-menú (hover/click en "Tienda")
function initMegaMenu() {
  const shop = document.querySelector("#nav-shop");
  const mega = document.querySelector("#mega");
  if (!shop || !mega) return;
  const toggle = shop.querySelector("[data-shop]");
  let t;
  const open = () => { clearTimeout(t); shop.dataset.open = "true"; mega.classList.add("is-open"); toggle.setAttribute("aria-expanded", "true"); };
  const close = () => { shop.dataset.open = "false"; mega.classList.remove("is-open"); toggle.setAttribute("aria-expanded", "false"); };
  shop.addEventListener("mouseenter", open);
  shop.addEventListener("mouseleave", () => { t = setTimeout(close, 180); });
  toggle.addEventListener("click", (e) => {
    if (window.innerWidth <= 980) return; // en mobile, "Tienda" navega a productos.html
    e.preventDefault();
    mega.classList.contains("is-open") ? close() : open();
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
}

// Barra de anuncio superior (dismissable, recordada en localStorage)
function initAnnounce() {
  const bar = document.querySelector("#announce");
  if (!bar) return;
  if (localStorage.getItem("clam_announce_closed") === "1") { bar.hidden = true; return; }
  const close = bar.querySelector("#announce-close");
  if (close) close.onclick = () => { bar.hidden = true; localStorage.setItem("clam_announce_closed", "1"); };
}

// Lookbook editorial — banda de fotos de campaña curada desde el admin.
// Si no hay imágenes cargadas, la sección queda oculta.
async function initLookbook() {
  const track = document.querySelector("#lookbook-track");
  if (!track) return;
  const items = await getLookbook(12);
  const section = document.querySelector("#lookbook");
  if (!items.length) { if (section) section.hidden = true; return; }
  track.innerHTML = items.map((it) => {
    const cap = it.caption ? `<span class="look__cap">${esc(it.caption)}</span>` : "";
    const inner = `<img src="${esc(it.url)}" alt="${esc(it.caption || "")}" loading="lazy">${cap}`;
    return it.link
      ? `<a class="look" role="listitem" href="${esc(it.link)}">${inner}</a>`
      : `<div class="look" role="listitem">${inner}</div>`;
  }).join("");
  if (section) section.hidden = false;
}

// Reels de Instagram — videos curados desde el admin. Autoplay (muteado)
// al entrar en viewport, pausa al salir. Oculto si no hay videos.
async function initIgReels() {
  const track = document.querySelector("#ig-reels-track");
  if (!track) return;
  const reels = await getReels(8);
  const box = document.querySelector("#ig-reels");
  if (!reels.length) { if (box) box.hidden = true; return; }
  track.innerHTML = reels.map((r) => {
    const v = `<video src="${esc(r.url)}" muted loop playsinline preload="metadata"></video>`;
    return r.link
      ? `<a class="ig-reel" role="listitem" href="${esc(r.link)}" target="_blank" rel="noopener">${v}<span class="ig-reel__play" aria-hidden="true">▶</span></a>`
      : `<div class="ig-reel" role="listitem">${v}</div>`;
  }).join("");
  if (box) box.hidden = false;
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) en.target.play().catch(() => {});
        else en.target.pause();
      });
    }, { threshold: 0.5 });
    track.querySelectorAll("video").forEach((v) => io.observe(v));
  }
}

// Muro de Instagram — galería curada desde el admin (Supabase).
// Si todavía no hay imágenes cargadas, deja placeholders con el ícono.
const IG_PROFILE = "https://www.instagram.com/c.l.a.m_fashion/";
const IG_IC = `<span class="ig-cell__ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg></span>`;
async function initIgGrid() {
  const el = document.querySelector("#ig-grid");
  if (!el) return;
  const placeholders = () => Array.from({ length: 12 }, () =>
    `<a class="ig-cell" href="${IG_PROFILE}" target="_blank" rel="noopener" aria-label="Ver en Instagram">${IG_IC}</a>`).join("");
  el.innerHTML = placeholders();
  const posts = await getInstagram(12);
  if (!posts.length) return;
  el.innerHTML = posts.map((p) => {
    const href = p.link ? esc(p.link) : IG_PROFILE;
    return `<a class="ig-cell" href="${href}" target="_blank" rel="noopener" aria-label="Ver en Instagram"><img src="${esc(p.url)}" alt="" loading="lazy">${IG_IC}</a>`;
  }).join("");
}

// Hero: 3 filas-carrusel de fondo con todas las fotos del catálogo.
// Se incorporan solas a medida que se cargan productos. Si no hay fotos,
// oculta el fondo y queda el gradiente del hero.
async function initHeroCarousels() {
  const bg = document.querySelector("#hero-bg");
  if (!bg) return;
  const tracks = [...bg.querySelectorAll(".hero__track")];
  const photos = await getCatalogPhotos(60);
  if (!photos.length) { bg.style.display = "none"; return; }

  // Reparto round-robin en 3 grupos
  const groups = [[], [], []];
  photos.forEach((url, i) => groups[i % 3].push(url));

  const MIN = 8; // mínimo de tiles por fila para llenar el ancho
  groups.forEach((g, i) => {
    let list = g.length ? g.slice() : photos.slice();
    while (list.length < MIN) list = list.concat(list);
    const tilesHTML = list.map((url) =>
      `<div class="hero__tile"><img src="${esc(url)}" alt="" loading="lazy" decoding="async"></div>`).join("");
    const track = tracks[i];
    if (track) track.innerHTML = tilesHTML + tilesHTML; // x2 → loop sin costura
  });
}

// Newsletter (estático: guarda el email localmente y confirma)
function initNewsletter() {
  const form = document.querySelector("#news-form");
  if (!form) return;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = form.querySelector("input");
    const btn = form.querySelector("button");
    try {
      const subs = JSON.parse(localStorage.getItem("clam_news") || "[]");
      if (input.value) { subs.push(input.value); localStorage.setItem("clam_news", JSON.stringify(subs)); }
    } catch {}
    btn.textContent = "¡Listo! ✓"; input.disabled = true;
  });
}

// "Agregar" rápido desde las cards (delegado: sirve para cards dinámicas)
function initQuickAdd() {
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-add]");
    if (!b) return;
    e.preventDefault();
    cart.addItem({
      variantId: b.dataset.add, productId: b.dataset.pid, name: b.dataset.name,
      size: "", color: "", price: Number(b.dataset.price) || 0, image: b.dataset.image,
    });
  });
}

// Año del footer
function initYear() {
  document.querySelectorAll("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
}

// Columna "Categorías" del mega-menú — dinámica desde Supabase. Si falla o
// está vacío, deja la lista fija del HTML como fallback.
async function initMegaCategories() {
  const mega = document.querySelector("#mega");
  if (!mega) return;
  const col = [...mega.querySelectorAll(".mega__col")]
    .find((c) => c.querySelector("h4")?.textContent.trim() === "Categorías");
  const list = col?.querySelector(".mega__list");
  if (!list) return;
  const cats = await getCategories();
  if (!cats.length) return;
  list.innerHTML = cats.map((c) =>
    `<a href="productos.html?cat=${encodeURIComponent(c.slug)}">${esc(c.name)}</a>`).join("");
}

// Grilla de categorías de la home — dinámica desde Supabase (se refleja
// lo que crees/borres en el admin). La 1ª card va destacada (grande).
async function initCategoryGrid() {
  const el = document.querySelector("#cat-grid");
  if (!el) return;
  const cats = await getCategories();
  if (!cats.length) { const s = el.closest("section"); if (s) s.hidden = true; return; }
  el.innerHTML = cats.map((c, i) => {
    const bg = c.image_url
      ? ` style="background-image:url('${esc(c.image_url)}');background-size:cover;background-position:center"` : "";
    const feat = i === 0 ? " cat-card--feature" : "";
    return `<a class="cat-card${feat}" href="productos.html?cat=${encodeURIComponent(c.slug)}"${bg}>
      <span class="cat-card__name">${esc(c.name)}</span>
      <span class="cat-card__link">Ver todo →</span>
    </a>`;
  }).join("");
}

// Menú de categorías dinámico (legacy: si existe el contenedor)
async function initCategoryNav() {
  const el = document.querySelector("#category-cards");
  if (!el) return;
  const cats = await getCategories();
  if (!cats.length) return;
  el.innerHTML = cats.map((c) => `
    <a class="cat-card" href="productos.html?cat=${c.slug}">
      <span class="cat-card__name">${c.name}</span>
      <span class="cat-card__link">Ver todo →</span>
    </a>`).join("");
}

document.addEventListener("DOMContentLoaded", () => {
  document.body.classList.remove("no-js");
  safe(initNav, "nav");
  safe(initMegaMenu, "megaMenu");
  safe(initAnnounce, "announce");
  safe(initMiniCart, "miniCart");
  safe(initWishlist, "wishlist");
  safe(initQuickAdd, "quickAdd");
  safe(initIgGrid, "igGrid");
  safe(initIgReels, "igReels");
  safe(initLookbook, "lookbook");
  initHeroCarousels().catch((e) => console.warn("[init heroCarousels]", e));
  safe(initNewsletter, "newsletter");
  safe(initYear, "year");
  safe(initCategoryNav, "categoryNav");
  initCategoryGrid().catch((e) => console.warn("[init categoryGrid]", e));
  initMegaCategories().catch((e) => console.warn("[init megaCategories]", e));
  safe(initFeatured, "featured");
  safe(initCatalog, "catalog");
  safe(initProductPage, "productPage");
  safe(initCartPage, "cartPage");
  safe(initCheckout, "checkout");
  safe(initAccountPage, "accountPage");
  safe(initNavAuth, "navAuth");
  applySiteContent().catch((e) => console.warn("[init siteContent]", e));
});
