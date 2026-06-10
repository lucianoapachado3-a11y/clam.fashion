// ============================================================
// animations.js — Motion con anime.js v4 (local). Fase 7.
// Progressive enhancement: el contenido es visible por defecto;
// este módulo lo oculta por JS y lo anima. Si falla o el usuario
// prefiere menos movimiento, todo queda visible igual.
// Se carga como <script type="module"> aparte de main.js, para
// que un fallo acá nunca rompa la tienda.
// ============================================================

import { animate, stagger } from "../assets/js/anime.esm.min.js";

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const CARD_SEL = ".product-card, .cat-card, .value-card, .testi-card";

function run() {
  if (reduce) return; // dejamos todo visible, sin animar
  heroIntro();
  scrollReveals();
  floatIn();
}

// Entrada del hero al cargar
function heroIntro() {
  const els = document.querySelectorAll("[data-hero]");
  if (!els.length) return;
  els.forEach((el) => (el.style.opacity = 0));
  animate(els, {
    opacity: [0, 1],
    translateY: [26, 0],
    duration: 850,
    delay: stagger(110),
    ease: "out(3)",
  });
}

// Reveal de secciones al hacer scroll (IntersectionObserver dispara, anime anima)
function scrollReveals() {
  const els = document.querySelectorAll(".reveal");
  if (!els.length) return;
  els.forEach((el) => (el.style.opacity = 0));

  if (!("IntersectionObserver" in window)) {
    els.forEach((el) => (el.style.opacity = 1));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      reveal(e.target);
      io.unobserve(e.target);
    });
  }, { threshold: 0.08, rootMargin: "0px 0px -40px 0px" });
  els.forEach((el) => io.observe(el));

  // Red de seguridad: mostrar todo a los 6s pase lo que pase
  setTimeout(() => els.forEach((el) => (el.style.opacity = 1)), 6000);
}

function reveal(el) {
  const cards = el.matches(CARD_SEL) ? [el] : el.querySelectorAll(CARD_SEL);
  if (cards.length > 1) {
    el.style.opacity = 1; // el contenedor visible; animamos las tarjetas
    animate(cards, { opacity: [0, 1], translateY: [22, 0], duration: 600, delay: stagger(70), ease: "out(3)" });
  } else {
    animate(el, { opacity: [0, 1], translateY: [28, 0], duration: 700, ease: "out(3)" });
  }
}

// Pop-in del botón flotante de WhatsApp
function floatIn() {
  const wa = document.querySelector(".wa-float");
  if (!wa) return;
  wa.style.opacity = 0;
  animate(wa, { opacity: [0, 1], scale: [0.6, 1], duration: 600, delay: 900, ease: "out(4)" });
}

// ============================================================
// Animaciones para contenido dinámico (catálogo, ficha, admin).
// products.js y admin.js disparan eventos al terminar de renderizar.
// Los listeners se registran siempre; si el usuario prefiere menos
// movimiento, no tocamos nada y el contenido queda 100% visible.
// ============================================================

function staggerIn(container, sel, opts = {}) {
  if (reduce || !container) return;
  const items = container.querySelectorAll(sel);
  if (!items.length) return;
  items.forEach((el) => (el.style.opacity = 0));
  animate(items, {
    opacity: [0, 1],
    translateY: [opts.y ?? 18, 0],
    duration: opts.duration ?? 500,
    delay: stagger(opts.gap ?? 45),
    ease: "out(3)",
  });
}

// Catálogo: stagger de las cards cada vez que cambia el listado/filtro
document.addEventListener("catalog:rendered", (e) => {
  staggerIn(e.detail?.grid || document.querySelector("#catalog-grid"), ".product-card", { gap: 40, y: 16 });
});

// Ficha de producto: entrada de galería + info
document.addEventListener("pdp:rendered", () => {
  if (reduce) return;
  const gallery = document.querySelector(".pdp__gallery");
  const info = document.querySelector(".pdp__info");
  [gallery, info].forEach((el) => el && (el.style.opacity = 0));
  if (gallery) animate(gallery, { opacity: [0, 1], translateX: [-18, 0], duration: 600, ease: "out(3)" });
  if (info) animate(info, { opacity: [0, 1], translateY: [18, 0], duration: 600, delay: 90, ease: "out(3)" });
});

// Admin: stagger de filas de tablas
document.addEventListener("admin:rows", (e) => {
  staggerIn(e.detail?.container, ".admin-tr:not(.admin-th)", { gap: 35, y: 12, duration: 420 });
});

// Admin: count-up de los números del dashboard
document.addEventListener("admin:stats", () => {
  if (reduce) return;
  document.querySelectorAll(".admin-stat__n").forEach((el) => {
    const target = Number(el.textContent) || 0;
    if (!target) return;
    const obj = { v: 0 };
    animate(obj, {
      v: target, duration: 900, ease: "out(3)",
      onUpdate: () => { el.textContent = Math.round(obj.v); },
    });
  });
});

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", run);
} else {
  run();
}
