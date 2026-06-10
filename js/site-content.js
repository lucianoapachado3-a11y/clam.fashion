// ============================================================
// site-content.js — Aplica contenido editable (portadas y textos
// de secciones) desde Supabase. Los valores por defecto viven en
// el HTML; sólo se sobreescriben si el admin cargó algo.
//   [data-cms-text="clave"]  → reemplaza el texto
//   [data-cms-img="clave"]   → reemplaza el src de la imagen
//   [data-cms-bg="clave"]    → pone la imagen como fondo (cards)
// ============================================================

import { supabase } from "./supabase-client.js?v=20260607";

export async function applySiteContent() {
  const hasCms = document.querySelector("[data-cms-text],[data-cms-img],[data-cms-bg]");
  if (!hasCms) return;

  const { data, error } = await supabase.from("site_content").select("key,value,image_url");
  if (error || !data) return;

  const map = {};
  data.forEach((r) => { map[r.key] = r; });

  document.querySelectorAll("[data-cms-text]").forEach((el) => {
    const r = map[el.dataset.cmsText];
    if (r && r.value != null && String(r.value).trim() !== "") el.textContent = r.value;
  });

  document.querySelectorAll("[data-cms-img]").forEach((el) => {
    const r = map[el.dataset.cmsImg];
    if (r && r.image_url) { el.src = r.image_url; el.removeAttribute("srcset"); }
  });

  document.querySelectorAll("[data-cms-bg]").forEach((el) => {
    const r = map[el.dataset.cmsBg];
    if (r && r.image_url) {
      el.style.backgroundImage = `url("${r.image_url}")`;
      el.style.backgroundSize = "cover";
      el.style.backgroundPosition = "center";
    }
  });
}
