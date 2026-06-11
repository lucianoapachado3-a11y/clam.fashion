// ============================================================
// products.js — Lectura de catálogo desde Supabase (Fase 4).
// Renderiza: destacados (home), catálogo con filtros, ficha (PDP).
// ============================================================

import { supabase } from "./supabase-client.js?v=20260607";
import { cart } from "./cart.js?v=20260616";

const ARS = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
export const fmtPrice = (n) => ARS.format(n || 0);

// Medios de pago (sin prometer cuotas sin interés: MP cobra interés).
function cuotasLabel(price) {
  if (!price) return "";
  return `Pagás por transferencia`;
}

// Código corto y estable para identificar un producto (derivado de su id).
// Mismo algoritmo en toda la app: catálogo, ficha, carrito, WhatsApp y admin.
export const productCode = (id) => `#${String(id).replace(/-/g, "").slice(0, 6).toUpperCase()}`;

// Escapa texto antes de insertarlo en HTML (contenido y atributos).
export function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

// ---------- Consultas ----------
export async function getCategories() {
  const { data, error } = await supabase
    .from("categories").select("*").order("sort_order");
  if (error) { console.warn("[categories]", error.message); return []; }
  return data;
}

// Galería de Instagram curada desde el admin (tabla ig_posts).
export async function getInstagram(limit = 12) {
  const { data, error } = await supabase
    .from("ig_posts").select("url, link").eq("is_active", true).order("sort_order").limit(limit);
  if (error) { console.warn("[instagram]", error.message); return []; }
  return data || [];
}

// Reels / videos de Instagram curados desde el admin (tabla ig_reels).
export async function getReels(limit = 8) {
  const { data, error } = await supabase
    .from("ig_reels").select("url, link").eq("is_active", true).order("sort_order").limit(limit);
  if (error) { console.warn("[reels]", error.message); return []; }
  return data || [];
}

// Lookbook editorial curado desde el admin (tabla lookbook).
export async function getLookbook(limit = 12) {
  const { data, error } = await supabase
    .from("lookbook").select("url, caption, link").eq("is_active", true).order("sort_order").limit(limit);
  if (error) { console.warn("[lookbook]", error.message); return []; }
  return data || [];
}

// Todas las fotos del catálogo (para el fondo del hero). Se incorporan solas
// a medida que se cargan productos. Lectura pública vía policy images_public_read.
export async function getCatalogPhotos(limit = 60) {
  const { data, error } = await supabase
    .from("product_images").select("url").order("sort_order").limit(limit);
  if (error) { console.warn("[catalog photos]", error.message); return []; }
  return (data || []).map((r) => r.url).filter(Boolean);
}

const PRODUCT_SELECT =
  "id, name, slug, description, price, is_featured, category:categories(name, slug), " +
  "images:product_images(url, alt, sort_order), variants:product_variants(id, size, color, color_hex, stock)";

// Consulta principal. Filtra categoría en la DB (no en el cliente) y
// devuelve { products, error } para distinguir "vacío" de "falló la red".
export async function queryProducts({ categoryId, featured, limit } = {}) {
  let q = supabase.from("products").select(PRODUCT_SELECT).eq("is_active", true);
  if (featured) q = q.eq("is_featured", true);
  if (categoryId) q = q.eq("category_id", categoryId);
  if (limit) q = q.limit(limit);
  q = q.order("created_at", { ascending: false });
  const { data, error } = await q;
  if (error) { console.warn("[products]", error.message); return { products: [], error: true }; }
  return { products: (data || []).map(normalize), error: false };
}

// Compatibilidad (home/PDP): devuelve sólo el array.
export async function getProducts({ category, featured, limit } = {}) {
  const { products } = await queryProducts({ featured, limit });
  return category ? products.filter((p) => p.catSlug === category) : products;
}

export async function getProductBySlug(slug) {
  const { data, error } = await supabase
    .from("products").select(PRODUCT_SELECT).eq("slug", slug).eq("is_active", true).single();
  if (error) { console.warn("[product]", error.message); return null; }
  return normalize(data);
}

function normalize(p) {
  const images = (p.images || []).sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
  const variants = p.variants || [];
  const stock = variants.reduce((s, v) => s + (v.stock || 0), 0);
  return {
    ...p,
    images: images.length ? images : [{ url: "assets/img/placeholder.svg", alt: p.name }],
    variants,
    sizes: [...new Set(variants.map((v) => v.size).filter(Boolean))],
    colors: [...new Map(variants.filter((v) => v.color).map((v) => [v.color, v.color_hex])).entries()],
    totalStock: stock,
    catName: p.category?.name || "",
    catSlug: p.category?.slug || "",
  };
}

// ---------- Render: card ----------
export function productCardHTML(p) {
  const href = `producto.html?slug=${encodeURIComponent(p.slug)}`;
  const img1 = p.images[0];
  const img2 = p.images[1];
  const badge = p.totalStock === 0
    ? '<span class="badge badge--out">Sin stock</span>'
    : p.totalStock <= 1 ? '<span class="badge badge--last">Última unidad</span>'
    : p.is_featured ? '<span class="badge badge--new">Nuevo</span>' : "";
  const swatches = (p.colors || []).slice(0, 4)
    .map(([name, hex]) => `<span class="swatch" style="background:${esc(hex || "#ccc")}" title="${esc(name)}"></span>`).join("");
  const v = (p.variants || []).find((x) => (x.stock || 0) > 0) || (p.variants || [])[0];
  const variantId = v?.id || p.id;
  const canAdd = p.totalStock > 0;
  return `
    <article class="product-card" data-pid="${esc(p.id)}">
      <div class="product-card__media">
        <a class="product-card__nav" href="${href}" aria-label="Ver ${esc(p.name)}"></a>
        <img class="img-1" src="${esc(img1.url)}" alt="${esc(img1.alt || p.name)}" loading="lazy" width="400" height="500">
        ${img2 ? `<img class="img-2" src="${esc(img2.url)}" alt="" loading="lazy" width="400" height="500">` : ""}
        <div class="product-card__badges">${badge}</div>
        <button class="wish-btn" type="button" data-wish="${esc(p.id)}" aria-pressed="false" aria-label="Agregar a favoritos">
          <svg viewBox="0 0 24 24"><path d="M12 21s-8.5-5.5-8.5-11.6A4.9 4.9 0 0 1 12 6.6a4.9 4.9 0 0 1 8.5 2.8C20.5 15.5 12 21 12 21z"/></svg>
        </button>
        ${canAdd ? `<div class="product-card__quick">
          <button class="btn btn--primary btn--block" type="button"
            data-add="${variantId}" data-pid="${esc(p.id)}" data-name="${esc(p.name)}"
            data-price="${p.price}" data-image="${esc(img1.url)}" data-slug="${esc(p.slug)}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 8h12l-1 12H7zM9 8a3 3 0 0 1 6 0"/></svg> Agregar
          </button>
        </div>` : ""}
      </div>
      <a class="product-card__body" href="${href}">
        <span class="product-card__cat">${esc(p.catName)} · <span class="product-card__code">${productCode(p.id)}</span></span>
        <div class="product-card__name">${esc(p.name)}</div>
        ${swatches ? `<div class="product-card__swatches">${swatches}</div>` : ""}
        <div class="product-card__pricing"><span class="product-card__price">${fmtPrice(p.price)}</span></div>
        ${p.price ? `<div class="product-card__cuotas">${cuotasLabel(p.price)}</div>` : ""}
      </a>
    </article>`;
}

// ---------- Estados del grid ----------
function skeletonsHTML(n) {
  return Array.from({ length: n }, () => `<div class="skeleton" style="aspect-ratio:4/5"></div>`).join("");
}
function emptyState() {
  return `<div class="empty-state" style="grid-column:1/-1">
    <h3>Todavía no cargamos productos por acá.</h3>
    <p>Estamos subiendo la colección. Mientras tanto, escribinos por WhatsApp.</p></div>`;
}
function noMatchState() {
  return `<div class="empty-state" style="grid-column:1/-1">
    <h3>Uy, no encontramos nada con esos filtros.</h3>
    <p>Probá sacando alguno, o escribinos por WhatsApp y lo buscamos por vos.</p></div>`;
}
function errorState() {
  return `<div class="empty-state" style="grid-column:1/-1">
    <h3>No pudimos cargar la tienda.</h3>
    <p>Puede ser un problema de conexión. Recargá la página o probá de nuevo en un rato.</p></div>`;
}

function renderGrid(el, products) {
  if (!products.length) { el.innerHTML = emptyState(); return; }
  el.innerHTML = products.map(productCardHTML).join("");
  document.dispatchEvent(new CustomEvent("cards:rendered"));
}

// ---------- Home: destacados ----------
export async function initFeatured(selector = "#featured-grid") {
  const el = document.querySelector(selector);
  if (!el) return;
  let products = await getProducts({ featured: true, limit: 8 });
  if (!products.length) products = await getProducts({ limit: 8 }); // fallback: lo más nuevo
  renderGrid(el, products);
}

// ---------- Catálogo / PLP con filtros laterales ----------
const PAGE_SIZE = 12;

export async function initCatalog() {
  const grid = document.querySelector("#catalog-grid");
  if (!grid) return;
  const params = new URLSearchParams(location.search);
  const state = {
    category: params.get("cat") || "",
    sizes: (params.get("size") || "").split(",").filter(Boolean),
    colors: (params.get("color") || "").split(",").filter(Boolean),
    sort: params.get("sort") || "new",
    query: (params.get("q") || "").trim(),
    priceMin: null, priceMax: null,
    page: 1,
  };
  document.querySelectorAll('.nav__search input[name="q"]').forEach((i) => { if (state.query) i.value = state.query; });

  const categories = await getCategories();
  let loaded = [];
  let failed = false;
  let bounds = [0, 0];

  await load();

  async function load() {
    grid.innerHTML = skeletonsHTML(6);
    const catId = categories.find((c) => c.slug === state.category)?.id;
    const res = await queryProducts({ categoryId: catId });
    failed = res.error;
    loaded = res.products;
    const prices = loaded.map((p) => p.price).filter((n) => n > 0);
    bounds = prices.length ? [Math.min(...prices), Math.max(...prices)] : [0, 0];
    state.priceMin = bounds[0];
    state.priceMax = bounds[1];
    setHeader();
    buildFilters();
    apply();
  }

  function setHeader() {
    const cat = categories.find((c) => c.slug === state.category);
    const labelEl = document.querySelector("#plp-cat-label");
    if (labelEl) labelEl.textContent = cat ? cat.name : (state.query ? `“${state.query}”` : "Todo");
    const titleEl = document.querySelector("#plp-title");
    if (titleEl) titleEl.textContent = cat ? cat.name : (state.query ? `Resultados: ${state.query}` : "Toda la colección");
  }

  function buildFilters() {
    // Categoría (single-select: recarga desde la DB)
    const catWrap = document.querySelector("#filter-cat");
    if (catWrap) {
      const mk = (slug, name) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "filter-pill" + (slug === state.category ? " is-active" : "");
        b.textContent = name;
        b.onclick = () => {
          state.category = (slug === state.category) ? "" : slug;
          state.sizes = []; state.colors = []; state.page = 1;
          syncUrl(); load();
        };
        return b;
      };
      catWrap.innerHTML = "";
      catWrap.appendChild(mk("", "Todo"));
      categories.forEach((c) => catWrap.appendChild(mk(c.slug, c.name)));
    }

    const sizes = [...new Set(loaded.flatMap((p) => p.sizes))];
    fillPills("#filter-size", sizes, state.sizes, (vals) => { state.sizes = vals; refresh(); });
    toggleClear("#clear-size", state.sizes.length, () => { state.sizes = []; refresh(); });

    const colors = [...new Map(loaded.flatMap((p) => p.colors)).entries()];
    fillSwatches("#filter-color", colors, state.colors, (vals) => { state.colors = vals; refresh(); });
    toggleClear("#clear-color", state.colors.length, () => { state.colors = []; refresh(); });

    const pmin = document.querySelector("#price-min"), pmax = document.querySelector("#price-max");
    const grp = document.querySelector("#price-group");
    if (grp) grp.style.display = bounds[1] > 0 ? "" : "none";
    if (pmin && pmax) {
      pmin.min = bounds[0]; pmin.max = bounds[1]; pmin.value = state.priceMin;
      pmax.min = bounds[0]; pmax.max = bounds[1]; pmax.value = state.priceMax;
      pmin.oninput = () => { state.priceMin = Number(pmin.value) || bounds[0]; state.page = 1; updateRange(); renderChips(); apply(); };
      pmax.oninput = () => { state.priceMax = Number(pmax.value) || bounds[1]; state.page = 1; updateRange(); renderChips(); apply(); };
      updateRange();
    }

    const sortSel = document.querySelector("#catalog-sort");
    if (sortSel) { sortSel.value = state.sort; sortSel.onchange = () => { state.sort = sortSel.value; state.page = 1; syncUrl(); apply(); }; }

    renderChips();
  }

  // Toggle de talle/color: refresca pills activas + chips + grilla
  function refresh() { state.page = 1; syncUrl(); buildFilters(); apply(); }

  function updateRange() {
    const fill = document.querySelector("#range-fill");
    if (!fill || bounds[1] <= bounds[0]) return;
    const span = bounds[1] - bounds[0];
    const lo = Math.max(0, Math.min(100, ((state.priceMin - bounds[0]) / span) * 100));
    const hi = Math.max(0, Math.min(100, ((state.priceMax - bounds[0]) / span) * 100));
    fill.style.left = lo + "%"; fill.style.right = (100 - hi) + "%";
  }

  function filtered() {
    const q = state.query.toLowerCase();
    const noPrice = bounds[1] === 0;
    let list = loaded.filter((p) =>
      (!state.sizes.length || p.sizes.some((s) => state.sizes.includes(s))) &&
      (!state.colors.length || p.colors.some(([name]) => state.colors.includes(name))) &&
      (noPrice || (p.price >= state.priceMin && p.price <= state.priceMax)) &&
      (!q || p.name.toLowerCase().includes(q) || (p.catName || "").toLowerCase().includes(q) || productCode(p.id).toLowerCase().includes(q))
    );
    if (state.sort === "price-asc") list = [...list].sort((a, b) => a.price - b.price);
    if (state.sort === "price-desc") list = [...list].sort((a, b) => b.price - a.price);
    return list;
  }

  function apply() {
    if (failed) { grid.innerHTML = errorState(); updateCount(null); return; }
    const list = filtered();
    if (!list.length) { grid.innerHTML = loaded.length ? plpEmpty() : emptyState(); updateCount(0); wireEmpty(); return; }
    const shown = list.slice(0, state.page * PAGE_SIZE);
    grid.innerHTML = shown.map(productCardHTML).join("");
    document.dispatchEvent(new CustomEvent("cards:rendered"));
    grid.dispatchEvent(new CustomEvent("catalog:rendered", { bubbles: true, detail: { grid } }));
    if (shown.length < list.length) {
      const more = document.createElement("button");
      more.className = "btn btn--outline btn--block";
      more.style.cssText = "grid-column:1/-1;margin-top:var(--space-5)";
      more.textContent = `Ver más (${list.length - shown.length})`;
      more.onclick = () => { state.page++; apply(); };
      grid.appendChild(more);
    }
    updateCount(list.length);
  }

  function wireEmpty() {
    const b = grid.querySelector("#plp-clear");
    if (b) b.onclick = clearAll;
  }
  function clearAll() {
    state.sizes = []; state.colors = []; state.priceMin = bounds[0]; state.priceMax = bounds[1]; state.page = 1;
    syncUrl(); buildFilters(); apply();
  }

  function renderChips() {
    const wrap = document.querySelector("#plp-chips");
    if (!wrap) return;
    const after = () => { state.page = 1; syncUrl(); buildFilters(); apply(); };
    const chips = [
      ...state.sizes.map((s) => ({ label: "Talle " + s, clear: () => { state.sizes = state.sizes.filter((x) => x !== s); after(); } })),
      ...state.colors.map((c) => ({ label: c, clear: () => { state.colors = state.colors.filter((x) => x !== c); after(); } })),
    ];
    if (bounds[1] > 0 && (state.priceMin > bounds[0] || state.priceMax < bounds[1])) {
      chips.push({ label: `${fmtPrice(state.priceMin)}–${fmtPrice(state.priceMax)}`, clear: () => { state.priceMin = bounds[0]; state.priceMax = bounds[1]; after(); } });
    }
    if (!chips.length) { wrap.innerHTML = `<span>Filtros · ninguno aplicado</span>`; return; }
    wrap.innerHTML = "";
    chips.forEach((c) => {
      const el = document.createElement("span");
      el.className = "chip";
      el.innerHTML = `${esc(c.label)} <button type="button" aria-label="Quitar">×</button>`;
      el.querySelector("button").onclick = c.clear;
      wrap.appendChild(el);
    });
    const clr = document.createElement("button");
    clr.type = "button"; clr.className = "chip chip--clear"; clr.textContent = "Limpiar todo ×";
    clr.onclick = clearAll;
    wrap.appendChild(clr);
  }

  function updateCount(n) {
    const count = document.querySelector("#catalog-count");
    if (!count) return;
    count.textContent = n === null ? "" : `${n} prenda${n === 1 ? "" : "s"} · envío gratis sin compra mínima`;
  }

  function syncUrl() {
    const p = new URLSearchParams();
    if (state.category) p.set("cat", state.category);
    if (state.sizes.length) p.set("size", state.sizes.join(","));
    if (state.colors.length) p.set("color", state.colors.join(","));
    if (state.query) p.set("q", state.query);
    if (state.sort && state.sort !== "new") p.set("sort", state.sort);
    const qs = p.toString();
    history.replaceState(null, "", qs ? `?${qs}` : location.pathname);
  }
}

function plpEmpty() {
  return `<div class="plp__empty" style="grid-column:1/-1">
    <h3>No encontramos prendas con esos filtros</h3>
    <p>Probá quitando alguno o limpialos todos.</p>
    <button class="btn btn--gradient" id="plp-clear" style="margin-top:var(--space-4)">Limpiar filtros</button></div>`;
}

function fillPills(sel, values, active, cb) {
  const wrap = document.querySelector(sel);
  if (!wrap) return;
  wrap.innerHTML = "";
  values.forEach((v) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "filter-pill" + (active.includes(v) ? " is-active" : "");
    b.textContent = v;
    b.setAttribute("aria-pressed", active.includes(v) ? "true" : "false");
    b.onclick = () => cb(active.includes(v) ? active.filter((x) => x !== v) : [...active, v]);
    wrap.appendChild(b);
  });
}

function fillSwatches(sel, entries, active, cb) {
  const wrap = document.querySelector(sel);
  if (!wrap) return;
  wrap.innerHTML = "";
  entries.forEach(([name, hex]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "color-sw" + (active.includes(name) ? " is-active" : "");
    b.style.background = hex || "#ccc";
    b.title = name; b.setAttribute("aria-label", "Color " + name);
    b.setAttribute("aria-pressed", active.includes(name) ? "true" : "false");
    b.onclick = () => cb(active.includes(name) ? active.filter((x) => x !== name) : [...active, name]);
    wrap.appendChild(b);
  });
}

function toggleClear(sel, active, cb) {
  const b = document.querySelector(sel);
  if (!b) return;
  b.hidden = !active;
  b.onclick = cb;
}

function fillChips(sel, entries, active, cb) {
  const wrap = document.querySelector(sel);
  if (!wrap) return;
  const mk = (label, value) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip" + (value === active ? " is-active" : "");
    b.textContent = label; b.dataset.value = value;
    b.setAttribute("aria-pressed", value === active ? "true" : "false");
    b.addEventListener("click", () => {
      const isActive = b.classList.contains("is-active");
      wrap.querySelectorAll(".chip").forEach((c) => { c.classList.remove("is-active"); c.setAttribute("aria-pressed", "false"); });
      if (!isActive) { b.classList.add("is-active"); b.setAttribute("aria-pressed", "true"); }
      cb(isActive ? "" : value);
    });
    return b;
  };
  wrap.innerHTML = "";
  entries.forEach(([value, label]) => wrap.appendChild(mk(label, value)));
}

function fillColorChips(sel, entries, active, cb) {
  const wrap = document.querySelector(sel);
  if (!wrap) return;
  wrap.innerHTML = "";
  entries.forEach(([name, hex]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip chip--color" + (name === active ? " is-active" : "");
    b.title = name; b.style.background = hex || "#ccc"; b.dataset.value = name;
    b.setAttribute("aria-label", `Color ${name}`);
    b.setAttribute("aria-pressed", name === active ? "true" : "false");
    b.addEventListener("click", () => {
      const isActive = b.classList.contains("is-active");
      wrap.querySelectorAll(".chip").forEach((c) => { c.classList.remove("is-active"); c.setAttribute("aria-pressed", "false"); });
      if (!isActive) { b.classList.add("is-active"); b.setAttribute("aria-pressed", "true"); }
      cb(isActive ? "" : name);
    });
    wrap.appendChild(b);
  });
}

// ---------- Ficha de producto ----------
const WA_NUMBER = "5491122340964";

export async function initProductPage() {
  const root = document.querySelector("#pdp");
  if (!root) return;
  const slug = new URLSearchParams(location.search).get("slug");
  if (!slug) { root.innerHTML = notFound(); return; }

  const p = await getProductBySlug(slug);
  if (!p) { root.innerHTML = notFound(); return; }
  document.title = `${p.name} · Clam Fashion`;
  setProductSEO(p, slug);

  const crumb = document.querySelector("#pdp-crumb");
  if (crumb) crumb.innerHTML =
    `<a href="index.html">Inicio</a> <span>›</span> <a href="productos.html">Tienda</a>` +
    (p.catSlug ? ` <span>›</span> <a href="productos.html?cat=${encodeURIComponent(p.catSlug)}">${esc(p.catName)}</a>` : "") +
    ` <span>›</span> <span aria-current="page">${esc(p.name)}</span>`;

  const sel = { size: p.sizes[0] || "", color: (p.colors[0] || [])[0] || "" };
  const waText = encodeURIComponent(`Hola Clam! Me interesa "${p.name}". ¿Está disponible?`);
  const stockNote = p.totalStock === 0 ? "❌ Sin stock — escribinos y te avisamos cuando vuelva."
    : p.totalStock <= 1 ? "⚠️ Última unidad disponible." : "✅ Disponible — listo para enviar";

  root.innerHTML = `
    <div class="pdp__gallery">
      <div class="pdp__main" id="pdp-main-wrap">
        <img id="pdp-main" src="${esc(p.images[0].url)}" alt="${esc(p.images[0].alt || p.name)}" fetchpriority="high" decoding="async">
        <span class="pdp__zoom-hint"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3M11 8v6M8 11h6"/></svg> Ampliar</span>
      </div>
      ${p.images.length > 1 ? `<div class="pdp__thumbs">
        ${p.images.map((im, i) => `<img class="pdp__thumb ${i === 0 ? "is-active" : ""}" src="${esc(im.url)}" alt="${esc(im.alt || p.name)}" data-i="${i}" loading="lazy" decoding="async">`).join("")}
      </div>` : ""}
    </div>
    <div class="pdp__info">
      <span class="eyebrow">${esc(p.catName)}</span>
      <h1>${esc(p.name)}</h1>
      <p class="pdp__code">Código <button type="button" id="pdp-code" title="Copiar código">${productCode(p.id)}</button></p>
      <p class="pdp__price">${fmtPrice(p.price)}</p>
      ${p.price ? `<p class="pdp__cuotas">💳 ${cuotasLabel(p.price)}</p>` : ""}
      ${p.sizes.length ? `<div class="pdp__row"><h4>Talle <button type="button" class="pdp__guide" id="pdp-guide">📏 Guía de talles</button></h4><div class="filter-pills" id="pdp-sizes"></div></div>` : ""}
      ${p.colors.length ? `<div class="pdp__row"><h4>Color</h4><div class="color-swatches" id="pdp-colors"></div></div>` : ""}
      <div class="stack" style="margin-top:var(--space-6)">
        <button class="btn btn--gradient btn--lg btn--block" id="pdp-add" ${p.totalStock === 0 ? "disabled" : ""}>
          ${p.totalStock === 0 ? "Sin stock" : "Agregar al carrito"}
        </button>
        <a class="btn btn--whatsapp btn--block" href="https://wa.me/${WA_NUMBER}?text=${waText}" target="_blank" rel="noopener">Consultar por WhatsApp</a>
      </div>
      <p class="pdp__stock">${stockNote}</p>
      <div class="pdp__perks">
        <span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 5h13v10H1zM14 8h4l3 3v4h-7"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/></svg> Envío gratis sin compra mínima</span>
        <span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg> Cambios 30 días</span>
        <span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l1.5-5h15L21 9M4 9v11h16V9M4 9h16"/><path d="M9 20v-6h6v6"/></svg> Retiro en el local</span>
      </div>
      <div style="margin-top:var(--space-6)">
        <details class="accordion" open><summary>Descripción</summary><p>${p.description ? esc(p.description) : "Pronto sumamos más detalles de esta prenda."}</p></details>
        <details class="accordion"><summary>Envíos y retiro</summary>
          <p>🚚 Envíos a todo el país. 🏪 Retiro sin cargo en Suipacha 1927, Marcos Paz. 🔁 Cambios con el ticket dentro de los 30 días.</p>
        </details>
      </div>
    </div>`;

  // Galería: cambio de imagen (crossfade) + zoom/lightbox
  const main = root.querySelector("#pdp-main");
  root.querySelectorAll(".pdp__thumb").forEach((t) => t.addEventListener("click", () => {
    main.style.opacity = 0;
    main.onload = () => { main.style.opacity = 1; };
    main.src = p.images[t.dataset.i].url;
    root.querySelectorAll(".pdp__thumb").forEach((x) => x.classList.remove("is-active"));
    t.classList.add("is-active");
  }));
  const wrap = root.querySelector("#pdp-main-wrap");
  if (wrap) wrap.addEventListener("click", () => openLightbox(main.src, p.name));
  const guide = root.querySelector("#pdp-guide");
  if (guide) guide.addEventListener("click", openSizeGuide);
  const codeBtn = root.querySelector("#pdp-code");
  if (codeBtn) codeBtn.addEventListener("click", async () => {
    const code = productCode(p.id);
    try { await navigator.clipboard.writeText(code); const t = codeBtn.textContent; codeBtn.textContent = "¡Copiado!"; setTimeout(() => (codeBtn.textContent = t), 1200); } catch {}
  });

  // Selectores (single-select, estilo del rediseño)
  singleSelectPills("#pdp-sizes", p.sizes, sel.size, (v) => (sel.size = v));
  singleSelectSwatches("#pdp-colors", p.colors, sel.color, (v) => (sel.color = v));

  // Agregar al carrito
  const addBtn = root.querySelector("#pdp-add");
  if (addBtn && p.totalStock > 0) addBtn.addEventListener("click", () => {
    const variant = p.variants.find((v) => (!sel.size || v.size === sel.size) && (!sel.color || v.color === sel.color)) || p.variants[0];
    cart.addItem({
      variantId: variant?.id || p.id, productId: p.id, name: p.name,
      size: sel.size, color: sel.color, price: p.price, image: p.images[0].url,
    });
  });

  // Barra fija de compra (mobile): reusa el botón real disparando su click
  initStickyBuyBar(p, addBtn);

  document.dispatchEvent(new CustomEvent("pdp:rendered"));
  renderRelated(p);
}

// Barra inferior fija con precio + Agregar, visible en mobile cuando el
// botón principal sale de pantalla. Reusa la lógica de #pdp-add.
function initStickyBuyBar(p, addBtn) {
  if (!addBtn) return;
  document.querySelector(".pdp-sticky")?.remove();
  const bar = document.createElement("div");
  bar.className = "pdp-sticky";
  bar.innerHTML = `
    <div class="pdp-sticky__info">
      <span class="pdp-sticky__name">${esc(p.name)}</span>
      <span class="pdp-sticky__price">${fmtPrice(p.price)}</span>
    </div>
    <button class="btn btn--gradient" ${p.totalStock === 0 ? "disabled" : ""}>${p.totalStock === 0 ? "Sin stock" : "Agregar"}</button>`;
  document.body.appendChild(bar);
  const btn = bar.querySelector("button");
  if (btn && p.totalStock > 0) btn.addEventListener("click", () => addBtn.click());
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(([e]) => {
      bar.classList.toggle("is-visible", !e.isIntersecting);
    }, { threshold: 0 });
    io.observe(addBtn);
  }
}

// Selectores single-select de la ficha (talle = pills, color = swatches)
function singleSelectPills(sel, values, active, cb) {
  const wrap = document.querySelector(sel);
  if (!wrap) return;
  wrap.innerHTML = "";
  values.forEach((v) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "filter-pill" + (v === active ? " is-active" : "");
    b.textContent = v;
    b.onclick = () => { wrap.querySelectorAll(".filter-pill").forEach((x) => x.classList.remove("is-active")); b.classList.add("is-active"); cb(v); };
    wrap.appendChild(b);
  });
}
function singleSelectSwatches(sel, entries, active, cb) {
  const wrap = document.querySelector(sel);
  if (!wrap) return;
  wrap.innerHTML = "";
  entries.forEach(([name, hex]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "color-sw" + (name === active ? " is-active" : "");
    b.style.background = hex || "#ccc";
    b.title = name; b.setAttribute("aria-label", "Color " + name);
    b.onclick = () => { wrap.querySelectorAll(".color-sw").forEach((x) => x.classList.remove("is-active")); b.classList.add("is-active"); cb(name); };
    wrap.appendChild(b);
  });
}

// Lightbox de imagen
function openLightbox(src, alt) {
  const ov = document.createElement("div");
  ov.className = "lightbox";
  ov.innerHTML = `<button class="lightbox__close" aria-label="Cerrar">×</button><img src="${esc(src)}" alt="${esc(alt || "")}">`;
  const close = () => { ov.remove(); document.removeEventListener("keydown", onKey); };
  function onKey(e) { if (e.key === "Escape") close(); }
  ov.addEventListener("click", close);
  document.addEventListener("keydown", onKey);
  document.body.appendChild(ov);
}

// Guía de talles (modal)
function openSizeGuide() {
  const ov = document.createElement("div");
  ov.className = "modal-overlay";
  ov.innerHTML = `<div class="modal" role="dialog" aria-label="Guía de talles">
    <div class="modal__head"><h3>Guía de talles</h3><button class="modal__close" aria-label="Cerrar">×</button></div>
    <p style="color:var(--color-text-muted);font-size:var(--fs-sm)">Medidas en centímetros. Si estás entre dos talles, te recomendamos el más grande.</p>
    <table class="size-table">
      <thead><tr><th>Talle</th><th>Busto</th><th>Cintura</th><th>Cadera</th></tr></thead>
      <tbody>
        <tr><td>XS</td><td>80–84</td><td>60–64</td><td>86–90</td></tr>
        <tr><td>S</td><td>84–88</td><td>64–68</td><td>90–94</td></tr>
        <tr><td>M</td><td>88–92</td><td>68–72</td><td>94–98</td></tr>
        <tr><td>L</td><td>92–96</td><td>72–76</td><td>98–102</td></tr>
        <tr><td>XL</td><td>96–100</td><td>76–80</td><td>102–106</td></tr>
      </tbody>
    </table>
    <p style="margin-top:var(--space-4);font-size:var(--fs-sm);color:var(--color-text-muted)">¿Dudas con un talle? <a href="https://wa.me/5491122340964" target="_blank" rel="noopener" style="color:var(--color-primary);font-weight:600">Escribinos por WhatsApp</a> y te ayudamos.</p>
  </div>`;
  const close = () => { ov.remove(); document.removeEventListener("keydown", onKey); };
  function onKey(e) { if (e.key === "Escape") close(); }
  ov.addEventListener("click", (e) => { if (e.target === ov || e.target.closest(".modal__close")) close(); });
  document.addEventListener("keydown", onKey);
  document.body.appendChild(ov);
}

// "Te puede gustar": productos de la misma categoría (con relleno si faltan).
async function renderRelated(current) {
  const host = document.querySelector("#related");
  if (!host) return;
  let rel = (await getProducts({ category: current.catSlug })).filter((x) => x.id !== current.id);
  if (rel.length < 2) {
    const more = (await getProducts({ limit: 6 })).filter((x) => x.id !== current.id);
    more.forEach((m) => { if (!rel.some((r) => r.id === m.id)) rel.push(m); });
  }
  rel = rel.slice(0, 4);
  if (!rel.length) return;
  host.innerHTML = `
    <div class="container">
      <div class="section-head" style="text-align:left;margin-inline:0"><h2>Te puede gustar</h2></div>
      <div class="grid product-grid" id="related-grid">${rel.map(productCardHTML).join("")}</div>
    </div>`;
  host.hidden = false;
  const grid = host.querySelector("#related-grid");
  if (grid) grid.dispatchEvent(new CustomEvent("catalog:rendered", { bubbles: true, detail: { grid } }));
}

// ---------- SEO dinámico de la ficha (meta + canonical + Product JSON-LD) ----------
const SITE = "https://clamfashion.netlify.app";

function setMetaTag(attr, key, val) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) { el = document.createElement("meta"); el.setAttribute(attr, key); document.head.appendChild(el); }
  el.setAttribute("content", val);
}
function setCanonical(url) {
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!el) { el = document.createElement("link"); el.rel = "canonical"; document.head.appendChild(el); }
  el.setAttribute("href", url);
}

function setProductSEO(p, slug) {
  const url = `${SITE}/producto.html?slug=${encodeURIComponent(slug)}`;
  const img = p.images[0] ? new URL(p.images[0].url, location.href).href : `${SITE}/assets/img/local-vidriera.jpeg`;
  const desc = (p.description || `${p.name} — Clam Fashion. Calidad al mejor precio, con envíos a todo el país.`)
    .replace(/\s+/g, " ").trim().slice(0, 160);
  const title = `${p.name} · Clam Fashion`;

  setMetaTag("name", "description", desc);
  setMetaTag("property", "og:title", title);
  setMetaTag("property", "og:description", desc);
  setMetaTag("property", "og:image", img);
  setMetaTag("property", "og:url", url);
  setMetaTag("name", "twitter:title", title);
  setMetaTag("name", "twitter:description", desc);
  setMetaTag("name", "twitter:image", img);
  setCanonical(url);

  const ld = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.description || p.name,
    image: [img],
    ...(p.catName ? { category: p.catName } : {}),
    brand: { "@type": "Brand", name: "Clam Fashion" },
    offers: {
      "@type": "Offer",
      price: p.price,
      priceCurrency: "ARS",
      availability: p.totalStock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      url,
    },
  };
  let s = document.getElementById("pdp-jsonld");
  if (!s) { s = document.createElement("script"); s.type = "application/ld+json"; s.id = "pdp-jsonld"; document.head.appendChild(s); }
  s.textContent = JSON.stringify(ld);
}

function notFound() {
  return `<div class="empty-state" style="grid-column:1/-1">
    <h3>No encontramos esa prenda.</h3>
    <p>Puede que ya no esté disponible. Volvé al catálogo y mirá el resto.</p>
    <a class="btn btn--primary" href="productos.html" style="margin-top:var(--space-4)">Ver catálogo</a>
  </div>`;
}
