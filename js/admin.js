// ============================================================
// admin.js — Panel de administración. Fase 6.
// Auth con Supabase (rol admin vía RLS), CRUD de productos con
// imágenes en Storage, y vista de pedidos. Cargar como módulo.
// ============================================================

import { supabase } from "./supabase-client.js?v=20260607";
import { productCode } from "./products.js?v=20260607";

const ARS = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
const fmt = (n) => ARS.format(n || 0);
const BUCKET = "product-images";

function slugify(s) {
  return (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-").replace(/-+/g, "-");
}
async function currentIsAdmin() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;
  const { data } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  return data?.role === "admin";
}
async function guard() {
  if (!(await currentIsAdmin())) { location.href = "login.html"; return false; }
  const out = document.querySelector("#admin-logout");
  if (out) out.onclick = async () => { await supabase.auth.signOut(); location.href = "login.html"; };
  return true;
}

// ---------- Login ----------
export function initAdminLogin() {
  const form = document.querySelector("#admin-login-form");
  if (!form) return;
  // Si ya es admin, pasar al dashboard
  currentIsAdmin().then((ok) => { if (ok) location.href = "dashboard.html"; });
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = document.querySelector("#admin-login-msg");
    msg.style.display = "none";
    const { error } = await supabase.auth.signInWithPassword({
      email: form.querySelector("#al-email").value.trim(),
      password: form.querySelector("#al-pass").value,
    });
    if (error) { msg.textContent = "Email o contraseña incorrectos."; msg.style.display = "block"; return; }
    if (!(await currentIsAdmin())) {
      await supabase.auth.signOut();
      msg.textContent = "Esta cuenta no tiene permisos de administrador.";
      msg.style.display = "block";
      return;
    }
    location.href = "dashboard.html";
  });
}

// ---------- Dashboard ----------
export async function initAdminDashboard() {
  const root = document.querySelector("#admin-dashboard");
  if (!root) return;
  if (!(await guard())) return;
  root.innerHTML = `<p class="empty-state">Cargando…</p>`;
  const [{ count: prod }, { count: cats }, { count: active }] = await Promise.all([
    supabase.from("products").select("*", { count: "exact", head: true }),
    supabase.from("categories").select("*", { count: "exact", head: true }),
    supabase.from("products").select("*", { count: "exact", head: true }).eq("is_active", true),
  ]);
  root.innerHTML = `
    <div class="admin-stats">
      <div class="admin-stat"><span class="admin-stat__n">${prod || 0}</span><span>Productos</span></div>
      <div class="admin-stat"><span class="admin-stat__n">${active || 0}</span><span>Activos</span></div>
      <div class="admin-stat"><span class="admin-stat__n">${cats || 0}</span><span>Categorías</span></div>
    </div>
    <div class="admin-actions">
      <a class="btn btn--primary" href="productos.html">Gestionar productos</a>
      <a class="btn btn--outline" href="instagram.html">Galería Instagram</a>
      <a class="btn btn--outline" href="lookbook.html">Galería de clientes</a>
      <a class="btn btn--outline" href="contenido.html">Contenido del sitio</a>
    </div>`;
  document.dispatchEvent(new CustomEvent("admin:stats"));
}

// ---------- Productos (CRUD) ----------
export async function initAdminProducts() {
  const root = document.querySelector("#admin-products");
  if (!root) return;
  if (!(await guard())) return;

  const categories = (await supabase.from("categories").select("*").order("sort_order")).data || [];
  let allProducts = [];
  await list();

  async function list() {
    root.innerHTML = `<p class="empty-state">Cargando productos…</p>`;
    const { data: products, error } = await supabase
      .from("products")
      .select("id, name, price, is_active, is_featured, category:categories(name), variants:product_variants(stock)")
      .order("created_at", { ascending: false });
    if (error) { root.innerHTML = `<p class="empty-state">No se pudieron cargar los productos: ${esc(error.message)}</p>`; return; }
    allProducts = products || [];

    root.innerHTML = `
      <div class="admin-toolbar">
        <h2>Productos</h2>
        <button class="btn btn--primary" id="new-product">+ Nuevo producto</button>
      </div>
      <div class="field" style="margin-bottom:var(--space-4)">
        <input class="input" id="prod-search" type="search" placeholder="Buscar por código, nombre o categoría…" aria-label="Buscar productos">
      </div>
      <div class="admin-table">
        <div class="admin-tr admin-th">
          <span>Código</span><span>Nombre</span><span>Categoría</span><span>Precio</span><span>Stock</span><span>Estado</span><span></span>
        </div>
        <div id="prod-rows"></div>
      </div>`;
    document.querySelector("#new-product").onclick = () => openEditor(null);
    const search = document.querySelector("#prod-search");
    search.oninput = () => renderRows(search.value.trim().toLowerCase());
    renderRows("");
  }

  function renderRows(term) {
    const rows = document.querySelector("#prod-rows");
    if (!rows) return;
    const matched = !term ? allProducts : allProducts.filter((p) =>
      (p.name || "").toLowerCase().includes(term) || (p.category?.name || "").toLowerCase().includes(term) ||
      productCode(p.id).toLowerCase().includes(term));
    rows.innerHTML = matched.map(rowHTML).join("") ||
      `<p class="empty-state">${allProducts.length ? "Nada coincide con tu búsqueda." : "Todavía no hay productos. Creá el primero."}</p>`;
    rows.querySelectorAll("[data-edit]").forEach((b) => b.onclick = () => openEditor(b.dataset.edit));
    rows.querySelectorAll("[data-del]").forEach((b) => b.onclick = () => del(b.dataset.del, b.dataset.name));
    document.dispatchEvent(new CustomEvent("admin:rows", { detail: { container: rows } }));
  }

  function rowHTML(p) {
    const stock = (p.variants || []).reduce((s, v) => s + (v.stock || 0), 0);
    return `
      <div class="admin-tr">
        <span data-label="Código"><code>${productCode(p.id)}</code></span>
        <span data-label="Nombre"><strong>${esc(p.name)}</strong></span>
        <span data-label="Categoría">${esc(p.category?.name || "—")}</span>
        <span data-label="Precio">${fmt(p.price)}</span>
        <span data-label="Stock">${stock}</span>
        <span data-label="Estado">${p.is_active ? "✅ Activo" : "⏸️ Oculto"}${p.is_featured ? " ⭐" : ""}</span>
        <span class="admin-rowact">
          <button class="btn btn--sm btn--outline" data-edit="${esc(p.id)}">Editar</button>
          <button class="btn btn--sm btn--ghost" data-del="${esc(p.id)}" data-name="${esc(p.name)}" style="color:var(--color-danger)">Borrar</button>
        </span>
      </div>`;
  }

  async function del(id, name) {
    if (!confirm(`¿Borrar "${name}"? Esta acción no se puede deshacer.`)) return;
    // Recuperar las imágenes antes de borrar el producto (el cascade borra las filas).
    const { data: imgs } = await supabase.from("product_images").select("url").eq("product_id", id);
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) return alert("No se pudo borrar: " + error.message);
    const paths = (imgs || []).map((im) => storagePathFromUrl(im.url)).filter(Boolean);
    if (paths.length) await supabase.storage.from(BUCKET).remove(paths);
    list();
  }

  async function openEditor(id) {
    const state = {
      id,
      prod: { name: "", description: "", price: "", category_id: "", is_active: true, is_featured: false },
      variants: [],            // { id?, size, color, color_hex, stock }
      images: [],              // { id?, url, file?, preview?, _new? }
      removedVariantIds: [],
      removedImageIds: [],
      removedImagePaths: [],
    };
    if (id) {
      const product = (await supabase.from("products").select("*").eq("id", id).single()).data;
      if (product) state.prod = {
        name: product.name, description: product.description || "", price: product.price,
        category_id: product.category_id || "", is_active: product.is_active, is_featured: product.is_featured,
      };
      state.variants = (await supabase.from("product_variants").select("*").eq("product_id", id)).data || [];
      state.images = (await supabase.from("product_images").select("*").eq("product_id", id).order("sort_order")).data || [];
    }
    render();

    function render() {
      const p = state.prod;
      root.innerHTML = `
        <div class="admin-toolbar">
          <h2>${id ? "Editar producto" : "Nuevo producto"}</h2>
          <button type="button" class="btn btn--ghost" id="back">← Volver</button>
        </div>
        <form class="admin-form stack" id="prod-form">
          <section class="admin-block admin-block--first">
            <h3>Datos del producto</h3>
            <div class="field"><label class="label">Nombre</label><input class="input" id="f-name" value="${esc(p.name)}" placeholder="Ej: Buzo oversize de frisa" required></div>
            <div class="field"><label class="label">Descripción</label><textarea class="textarea" id="f-desc" rows="3" placeholder="Calce, tela, con qué combina…">${esc(p.description || "")}</textarea></div>
            <div class="admin-grid2">
              <div class="field"><label class="label">Precio (ARS)</label><input class="input" id="f-price" type="number" min="0" step="1" value="${p.price}" placeholder="0" required></div>
              <div class="field"><label class="label">Categoría</label>
                <select class="select" id="f-cat">
                  <option value="">— Sin categoría —</option>
                  ${categories.map((c) => `<option value="${c.id}" ${c.id === p.category_id ? "selected" : ""}>${c.name}</option>`).join("")}
                </select>
              </div>
            </div>
            <div class="admin-checks">
              <label class="radio"><input type="checkbox" id="f-active" ${p.is_active ? "checked" : ""}> Activo (visible en la tienda)</label>
              <label class="radio"><input type="checkbox" id="f-featured" ${p.is_featured ? "checked" : ""}> Destacado en la home</label>
            </div>
          </section>

          <section class="admin-block">
            <h3>Talles, colores y stock</h3>
            <div class="admin-variant admin-variant--head"><span>Talle</span><span>Color</span><span></span><span>Stock</span><span></span></div>
            <div id="variants-list">
              ${state.variants.length ? state.variants.map(variantRow).join("")
                : `<p style="color:var(--gris-ui)">Todavía no agregaste variantes. Cargá al menos un talle/color con su stock.</p>`}
            </div>
            <div class="admin-grid4" style="margin-top:var(--space-4)">
              <input class="input" id="v-size" placeholder="Talle (M, 40, Único)">
              <input class="input" id="v-color" placeholder="Color (Violeta)">
              <input class="input" id="v-hex" type="color" value="#8B2FC9" title="Color del chip">
              <input class="input" id="v-stock" type="number" min="0" placeholder="Stock" value="0">
            </div>
            <button type="button" class="btn btn--outline btn--sm" id="add-variant" style="margin-top:var(--space-3)">+ Agregar variante</button>
          </section>

          <section class="admin-block">
            <h3>Imágenes</h3>
            <div class="admin-images">${state.images.map(imageCard).join("") || ""}</div>
            <label class="label" style="margin-top:var(--space-3)">Agregar imágenes</label>
            <input type="file" id="img-file" accept="image/*" multiple>
          </section>

          <div class="admin-save-bar">
            <p class="help-error" id="f-msg" style="display:none;margin:0"></p>
            <button class="btn btn--primary btn--lg" type="submit" id="save-btn">${id ? "Guardar cambios" : "Crear producto"}</button>
          </div>
        </form>`;
      bind();
    }

    function variantRow(v, i) {
      return `<div class="admin-variant" data-i="${i}">
        <input class="input input--sm" data-vf="size" data-i="${i}" value="${esc(v.size || "")}" placeholder="Talle">
        <input class="input input--sm" data-vf="color" data-i="${i}" value="${esc(v.color || "")}" placeholder="Color">
        <input class="input input--sm" type="color" data-vf="color_hex" data-i="${i}" value="${v.color_hex || "#8B2FC9"}">
        <input class="input input--sm" type="number" min="0" data-vf="stock" data-i="${i}" value="${v.stock ?? 0}">
        <button type="button" class="btn btn--sm btn--ghost" data-delvar="${i}" style="color:var(--color-danger)">Quitar</button>
      </div>`;
    }
    function imageCard(im, i) {
      return `<div class="admin-img">
        <img src="${im.preview || im.url}" alt="">
        ${im._new ? '<span class="admin-img__tag">Nueva</span>' : ""}
        <button type="button" class="btn btn--sm btn--ghost" data-delimg="${i}" style="color:var(--color-danger)">Quitar</button>
      </div>`;
    }

    function readBasics() {
      state.prod.name = qs("#f-name").value;
      state.prod.description = qs("#f-desc").value;
      state.prod.price = qs("#f-price").value;
      state.prod.category_id = qs("#f-cat").value;
      state.prod.is_active = qs("#f-active").checked;
      state.prod.is_featured = qs("#f-featured").checked;
    }
    function readVariantInputs() {
      root.querySelectorAll(".admin-variant[data-i]").forEach((row) => {
        const i = +row.dataset.i;
        if (!state.variants[i]) return;
        row.querySelectorAll("[data-vf]").forEach((inp) => {
          const f = inp.dataset.vf;
          state.variants[i][f] = f === "stock" ? Number(inp.value) || 0 : inp.value;
        });
      });
    }

    function bind() {
      qs("#back").onclick = list;
      root.querySelectorAll("[data-vf]").forEach((inp) => inp.oninput = () => {
        const i = +inp.dataset.i, f = inp.dataset.vf;
        if (state.variants[i]) state.variants[i][f] = f === "stock" ? Number(inp.value) || 0 : inp.value;
      });
      root.querySelectorAll("[data-delvar]").forEach((b) => b.onclick = () => {
        readBasics(); readVariantInputs();
        const i = +b.dataset.delvar, v = state.variants[i];
        if (v && v.id) state.removedVariantIds.push(v.id);
        state.variants.splice(i, 1); render();
      });
      qs("#add-variant").onclick = () => {
        readBasics(); readVariantInputs();
        const size = qs("#v-size").value.trim(), color = qs("#v-color").value.trim();
        if (!size && !color) { return alert("Poné al menos un talle o un color."); }
        state.variants.push({ size, color, color_hex: qs("#v-hex").value, stock: Number(qs("#v-stock").value) || 0 });
        render();
      };
      const file = qs("#img-file");
      if (file) file.onchange = () => {
        readBasics(); readVariantInputs();
        const MAX = 5 * 1024 * 1024;
        for (const f of file.files) {
          if (!f.type.startsWith("image/")) { alert(`"${f.name}" no es una imagen.`); continue; }
          if (f.size > MAX) { alert(`"${f.name}" pesa más de 5 MB. Comprimila o achicala antes de subir.`); continue; }
          state.images.push({ file: f, preview: URL.createObjectURL(f), _new: true });
        }
        render();
      };
      root.querySelectorAll("[data-delimg]").forEach((b) => b.onclick = () => {
        readBasics(); readVariantInputs();
        const i = +b.dataset.delimg, im = state.images[i];
        if (im && im.id) {
          state.removedImageIds.push(im.id);
          const path = storagePathFromUrl(im.url);
          if (path) state.removedImagePaths.push(path);
        }
        state.images.splice(i, 1); render();
      });
      qs("#prod-form").addEventListener("submit", save);
    }

    async function save(e) {
      e.preventDefault();
      readBasics(); readVariantInputs();
      const msg = qs("#f-msg"); msg.style.display = "none";
      const btn = qs("#save-btn");
      const name = (state.prod.name || "").trim();
      if (!name) return showMsg(msg, "Poné un nombre al producto.");
      if (state.prod.price === "" || state.prod.price === null) return showMsg(msg, "Poné un precio.");
      btn.disabled = true; btn.textContent = "Guardando…";
      try {
        const payload = {
          name,
          description: (state.prod.description || "").trim(),
          price: Number(state.prod.price),
          category_id: state.prod.category_id || null,
          is_active: state.prod.is_active,
          is_featured: state.prod.is_featured,
        };
        let pid = state.id;
        if (pid) {
          const r = await supabase.from("products").update(payload).eq("id", pid).select().single();
          if (r.error) throw r.error;
        } else {
          payload.slug = slugify(name) + "-" + Date.now().toString(36);
          const r = await supabase.from("products").insert(payload).select().single();
          if (r.error) throw r.error;
          pid = r.data.id;
        }
        if (state.removedVariantIds.length)
          await supabase.from("product_variants").delete().in("id", state.removedVariantIds);
        for (const v of state.variants) {
          const row = { product_id: pid, size: v.size || null, color: v.color || null, color_hex: v.color_hex || null, stock: Number(v.stock) || 0 };
          const r = v.id
            ? await supabase.from("product_variants").update(row).eq("id", v.id)
            : await supabase.from("product_variants").insert(row);
          if (r.error) throw r.error;
        }
        if (state.removedImageIds.length) {
          await supabase.from("product_images").delete().in("id", state.removedImageIds);
          if (state.removedImagePaths.length) await supabase.storage.from(BUCKET).remove(state.removedImagePaths);
        }
        let order = 0;
        for (const im of state.images) {
          if (im._new && im.file) {
            const path = `${pid}/${Date.now()}-${slugify(im.file.name)}`;
            const up = await supabase.storage.from(BUCKET).upload(path, im.file);
            if (up.error) throw up.error;
            const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
            const r = await supabase.from("product_images").insert({ product_id: pid, url: data.publicUrl, sort_order: order });
            if (r.error) throw r.error;
          }
          order++;
        }
        list();
      } catch (err) {
        showMsg(msg, "Error: " + (err.message || err));
        btn.disabled = false; btn.textContent = state.id ? "Guardar cambios" : "Crear producto";
      }
    }

    function showMsg(el, t) { el.textContent = t; el.style.display = "block"; }
    function qs(s) { return root.querySelector(s); }
  }
}

// ---------- Pedidos ----------
export async function initAdminOrders() {
  const root = document.querySelector("#admin-orders");
  if (!root) return;
  if (!(await guard())) return;

  const STATES = ["pending", "paid", "shipped", "delivered", "cancelled"];
  const LABEL = { pending: "Pendiente", paid: "Pagado", shipped: "Enviado", delivered: "Entregado", cancelled: "Cancelado" };
  let allOrders = [];

  await list();
  async function list() {
    root.innerHTML = `<p class="empty-state">Cargando pedidos…</p>`;
    const { data: orders, error } = await supabase
      .from("orders")
      .select("id, created_at, customer_name, customer_email, total, status, shipping_method")
      .order("created_at", { ascending: false });
    if (error) { root.innerHTML = `<p class="empty-state">No se pudieron cargar los pedidos: ${esc(error.message)}</p>`; return; }
    allOrders = orders || [];

    root.innerHTML = `
      <h2>Pedidos</h2>
      <div class="field" style="margin-bottom:var(--space-4)">
        <input class="input" id="order-search" type="search" placeholder="Buscar por cliente, email o estado…" aria-label="Buscar pedidos">
      </div>
      <div class="admin-table">
        <div class="admin-tr admin-th"><span>Fecha</span><span>Cliente</span><span>Entrega</span><span>Total</span><span>Estado</span></div>
        <div id="order-rows"></div>
      </div>`;
    const search = document.querySelector("#order-search");
    search.oninput = () => renderRows(search.value.trim().toLowerCase());
    renderRows("");
  }

  function renderRows(term) {
    const rows = document.querySelector("#order-rows");
    if (!rows) return;
    const matched = !term ? allOrders : allOrders.filter((o) =>
      (o.customer_name || "").toLowerCase().includes(term) ||
      (o.customer_email || "").toLowerCase().includes(term) ||
      (LABEL[o.status] || "").toLowerCase().includes(term));
    rows.innerHTML = matched.map(orderRow).join("") ||
      `<p class="empty-state">${allOrders.length ? "Nada coincide con tu búsqueda." : "Todavía no hay pedidos."}</p>`;
    rows.querySelectorAll("[data-status]").forEach((sel) => {
      sel.dataset.prev = sel.value;
      sel.onchange = async () => {
        const { error } = await supabase.from("orders").update({ status: sel.value }).eq("id", sel.dataset.status);
        if (error) { alert("No se pudo actualizar el estado: " + error.message); sel.value = sel.dataset.prev; return; }
        sel.dataset.prev = sel.value;
        const order = allOrders.find((o) => o.id === sel.dataset.status);
        if (order) order.status = sel.value;
        sel.style.outline = "2px solid var(--color-primary)";
        setTimeout(() => { sel.style.outline = ""; }, 800);
      };
    });
    rows.querySelectorAll("[data-detail]").forEach((b) => b.onclick = () => toggleDetail(b));
    document.dispatchEvent(new CustomEvent("admin:rows", { detail: { container: rows } }));
  }

  async function toggleDetail(btn) {
    const id = btn.dataset.detail;
    const row = btn.closest(".admin-tr");
    const existing = row.nextElementSibling;
    if (existing && existing.classList.contains("admin-order-detail")) { existing.remove(); btn.textContent = "Ver detalle"; return; }
    btn.textContent = "Cargando…";
    const { data: items, error } = await supabase
      .from("order_items")
      .select("product_name, size, color, unit_price, quantity")
      .eq("order_id", id);
    btn.textContent = "Ocultar";
    const det = document.createElement("div");
    det.className = "admin-tr admin-order-detail";
    det.style.cssText = "grid-column:1/-1;display:block;background:rgba(0,0,0,.03)";
    if (error) { det.innerHTML = `<p style="margin:0">No se pudo cargar el detalle: ${esc(error.message)}</p>`; }
    else if (!(items || []).length) { det.innerHTML = `<p style="margin:0">Este pedido no tiene ítems registrados.</p>`; }
    else {
      det.innerHTML = items.map((it) => {
        const meta = [it.size, it.color].filter(Boolean).map(esc).join(" · ");
        return `<div style="display:flex;justify-content:space-between;gap:var(--space-3);padding:var(--space-1) 0">
          <span>${it.quantity}× ${esc(it.product_name)}${meta ? ` <small style="color:var(--color-text-muted)">(${meta})</small>` : ""}</span>
          <span>${fmt(it.unit_price * it.quantity)}</span>
        </div>`;
      }).join("");
    }
    row.after(det);
  }

  function orderRow(o) {
    const d = new Date(o.created_at).toLocaleDateString("es-AR");
    return `
      <div class="admin-tr">
        <span data-label="Fecha">${d}</span>
        <span data-label="Cliente"><strong>${esc(o.customer_name)}</strong><br>
          <small style="color:var(--color-text-muted)">${esc(o.customer_email)}</small><br>
          <button class="btn btn--sm btn--ghost" data-detail="${esc(o.id)}" style="padding:0;text-decoration:underline">Ver detalle</button></span>
        <span data-label="Entrega">${o.shipping_method === "retiro" ? "Retiro" : "Envío"}</span>
        <span data-label="Total">${fmt(o.total)}</span>
        <span data-label="Estado">
          <select class="select" data-status="${esc(o.id)}">
            ${STATES.map((s) => `<option value="${s}" ${s === o.status ? "selected" : ""}>${LABEL[s]}</option>`).join("")}
          </select>
        </span>
      </div>`;
  }
}

// ---------- Instagram (galería curada para la home) ----------
export async function initAdminInstagram() {
  const root = document.querySelector("#admin-instagram");
  if (!root) return;
  if (!(await guard())) return;
  await list();

  async function list() {
    root.innerHTML = `<p class="empty-state">Cargando…</p>`;
    const { data: posts, error } = await supabase.from("ig_posts").select("*").order("sort_order");
    if (error) { root.innerHTML = `<p class="empty-state">No se pudo cargar: ${esc(error.message)}</p>`; return; }
    root.innerHTML = `
      <div class="admin-toolbar">
        <h2>Instagram</h2>
        <label class="btn btn--primary" style="cursor:pointer">+ Subir imágenes<input type="file" id="ig-file" accept="image/*" multiple hidden></label>
      </div>
      <p style="color:var(--color-text-muted);margin-bottom:var(--space-5)">Estas imágenes aparecen en la sección “Seguinos en Instagram” de la home. Subí tus fotos, ordenalas y, si querés, pegá el link al post.</p>
      <div class="admin-images">
        ${(posts || []).map(card).join("") || `<p class="empty-state">Todavía no subiste imágenes.</p>`}
      </div>`;
    const file = qs("#ig-file");
    if (file) file.onchange = (e) => upload(e.target.files);
    root.querySelectorAll("[data-del]").forEach((b) => b.onclick = () => del(b.dataset.del, b.dataset.path));
    root.querySelectorAll("[data-link]").forEach((inp) => inp.onchange = () => saveLink(inp.dataset.link, inp.value));
    root.querySelectorAll("[data-up]").forEach((b) => b.onclick = () => move(b.dataset.up, -1));
    root.querySelectorAll("[data-down]").forEach((b) => b.onclick = () => move(b.dataset.down, 1));
  }

  function card(p) {
    return `<div class="admin-img" style="width:170px">
      <img src="${esc(p.url)}" alt="">
      <input class="input input--sm" data-link="${esc(p.id)}" value="${esc(p.link || "")}" placeholder="Link al post (opcional)" style="margin-top:var(--space-2)">
      <div style="display:flex;gap:4px;margin-top:var(--space-2)">
        <button class="btn btn--sm btn--outline" data-up="${esc(p.id)}" aria-label="Subir">↑</button>
        <button class="btn btn--sm btn--outline" data-down="${esc(p.id)}" aria-label="Bajar">↓</button>
        <button class="btn btn--sm btn--ghost" data-del="${esc(p.id)}" data-path="${esc(storagePathFromUrl(p.url) || "")}" style="color:var(--color-danger);margin-left:auto">Quitar</button>
      </div>
    </div>`;
  }

  async function upload(files) {
    const { count } = await supabase.from("ig_posts").select("*", { count: "exact", head: true });
    let order = count || 0;
    const MAX = 5 * 1024 * 1024;
    for (const f of files) {
      if (!f.type.startsWith("image/")) { alert(`"${f.name}" no es una imagen.`); continue; }
      if (f.size > MAX) { alert(`"${f.name}" pesa más de 5 MB. Comprimila antes de subir.`); continue; }
      const path = `instagram/${Date.now()}-${slugify(f.name)}`;
      const up = await supabase.storage.from(BUCKET).upload(path, f);
      if (up.error) { alert("Error al subir: " + up.error.message); continue; }
      const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
      const r = await supabase.from("ig_posts").insert({ url: data.publicUrl, sort_order: order++ });
      if (r.error) { alert("Error al guardar: " + r.error.message); }
    }
    list();
  }

  async function del(id, path) {
    if (!confirm("¿Quitar esta imagen del feed?")) return;
    const { error } = await supabase.from("ig_posts").delete().eq("id", id);
    if (error) return alert("No se pudo quitar: " + error.message);
    if (path) await supabase.storage.from(BUCKET).remove([path]);
    list();
  }

  async function saveLink(id, link) {
    const { error } = await supabase.from("ig_posts").update({ link: link.trim() || null }).eq("id", id);
    if (error) alert("No se pudo guardar el link: " + error.message);
  }

  async function move(id, dir) {
    const { data: posts } = await supabase.from("ig_posts").select("id, sort_order").order("sort_order");
    if (!posts) return;
    const i = posts.findIndex((p) => p.id === id);
    const j = i + dir;
    if (j < 0 || j >= posts.length) return;
    const a = posts[i], b = posts[j];
    await supabase.from("ig_posts").update({ sort_order: b.sort_order }).eq("id", a.id);
    await supabase.from("ig_posts").update({ sort_order: a.sort_order }).eq("id", b.id);
    list();
  }

  function qs(s) { return root.querySelector(s); }
}

// ---------- Reels / videos de Instagram ----------
export async function initAdminReels() {
  const root = document.querySelector("#admin-reels");
  if (!root) return;
  if (!(await guard())) return;
  await list();

  async function list() {
    root.innerHTML = `<p class="empty-state">Cargando…</p>`;
    const { data: reels, error } = await supabase.from("ig_reels").select("*").order("sort_order");
    if (error) { root.innerHTML = `<p class="empty-state">No se pudo cargar: ${esc(error.message)}</p>`; return; }
    root.innerHTML = `
      <div class="admin-toolbar">
        <h2>Reels / videos</h2>
        <label class="btn btn--primary" style="cursor:pointer">+ Subir videos<input type="file" id="rl-file" accept="video/*" multiple hidden></label>
      </div>
      <p style="color:var(--color-text-muted);margin-bottom:var(--space-5)">Videos cortos que aparecen como “Reels” en la sección Instagram de la home. Ideal vertical (9:16), máx 50 MB cada uno. Si querés, pegá el link al reel de Instagram.</p>
      <div class="admin-images">
        ${(reels || []).map(card).join("") || `<p class="empty-state">Todavía no subiste videos.</p>`}
      </div>`;
    const file = qs("#rl-file");
    if (file) file.onchange = (e) => upload(e.target.files);
    root.querySelectorAll("[data-del]").forEach((b) => b.onclick = () => del(b.dataset.del, b.dataset.path));
    root.querySelectorAll("[data-link]").forEach((inp) => inp.onchange = () => saveLink(inp.dataset.link, inp.value));
    root.querySelectorAll("[data-up]").forEach((b) => b.onclick = () => move(b.dataset.up, -1));
    root.querySelectorAll("[data-down]").forEach((b) => b.onclick = () => move(b.dataset.down, 1));
  }

  function card(p) {
    return `<div class="admin-img" style="width:170px">
      <video src="${esc(p.url)}" muted playsinline preload="metadata" controls style="width:120px;height:170px;object-fit:cover;border-radius:var(--radius-md);background:#000;border:1px solid var(--gris-line)"></video>
      <input class="input input--sm" data-link="${esc(p.id)}" value="${esc(p.link || "")}" placeholder="Link al reel (opcional)" style="margin-top:var(--space-2)">
      <div style="display:flex;gap:4px;margin-top:var(--space-2)">
        <button class="btn btn--sm btn--outline" data-up="${esc(p.id)}" aria-label="Subir">↑</button>
        <button class="btn btn--sm btn--outline" data-down="${esc(p.id)}" aria-label="Bajar">↓</button>
        <button class="btn btn--sm btn--ghost" data-del="${esc(p.id)}" data-path="${esc(storagePathFromUrl(p.url) || "")}" style="color:var(--color-danger);margin-left:auto">Quitar</button>
      </div>
    </div>`;
  }

  async function upload(files) {
    const { count } = await supabase.from("ig_reels").select("*", { count: "exact", head: true });
    let order = count || 0;
    const MAX = 50 * 1024 * 1024;
    for (const f of files) {
      if (!f.type.startsWith("video/")) { alert(`"${f.name}" no es un video.`); continue; }
      if (f.size > MAX) { alert(`"${f.name}" pesa más de 50 MB. Comprimilo antes de subir.`); continue; }
      const path = `reels/${Date.now()}-${slugify(f.name)}.mp4`;
      const up = await supabase.storage.from(BUCKET).upload(path, f, { contentType: f.type || "video/mp4" });
      if (up.error) { alert("Error al subir: " + up.error.message); continue; }
      const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
      const r = await supabase.from("ig_reels").insert({ url: data.publicUrl, sort_order: order++ });
      if (r.error) { alert("Error al guardar: " + r.error.message); }
    }
    list();
  }

  async function del(id, path) {
    if (!confirm("¿Quitar este video?")) return;
    const { error } = await supabase.from("ig_reels").delete().eq("id", id);
    if (error) return alert("No se pudo quitar: " + error.message);
    if (path) await supabase.storage.from(BUCKET).remove([path]);
    list();
  }

  async function saveLink(id, link) {
    const { error } = await supabase.from("ig_reels").update({ link: link.trim() || null }).eq("id", id);
    if (error) alert("No se pudo guardar el link: " + error.message);
  }

  async function move(id, dir) {
    const { data: reels } = await supabase.from("ig_reels").select("id, sort_order").order("sort_order");
    if (!reels) return;
    const i = reels.findIndex((p) => p.id === id);
    const j = i + dir;
    if (j < 0 || j >= reels.length) return;
    const a = reels[i], b = reels[j];
    await supabase.from("ig_reels").update({ sort_order: b.sort_order }).eq("id", a.id);
    await supabase.from("ig_reels").update({ sort_order: a.sort_order }).eq("id", b.id);
    list();
  }

  function qs(s) { return root.querySelector(s); }
}

// ---------- Lookbook (banda editorial de la home) ----------
export async function initAdminLookbook() {
  const root = document.querySelector("#admin-lookbook");
  if (!root) return;
  if (!(await guard())) return;
  await list();

  async function list() {
    root.innerHTML = `<p class="empty-state">Cargando…</p>`;
    const { data: items, error } = await supabase.from("lookbook").select("*").order("sort_order");
    if (error) { root.innerHTML = `<p class="empty-state">No se pudo cargar: ${esc(error.message)}</p>`; return; }
    root.innerHTML = `
      <div class="admin-toolbar">
        <h2>Galería de clientes</h2>
        <label class="btn btn--primary" style="cursor:pointer">+ Subir fotos<input type="file" id="lb-file" accept="image/*" multiple hidden></label>
      </div>
      <p style="color:var(--color-text-muted);margin-bottom:var(--space-5)">Fotos de clientes con sus compras (la sección “Así lo llevan puesto” de la home). Subí fotos verticales (3:4 se ve mejor), ordenalas, poné el nombre o @ del cliente y, si querés, el link al producto que compró. Si no hay ninguna, la sección no aparece.</p>
      <div class="admin-images">
        ${(items || []).map(card).join("") || `<p class="empty-state">Todavía no subiste imágenes.</p>`}
      </div>`;
    const file = qs("#lb-file");
    if (file) file.onchange = (e) => upload(e.target.files);
    root.querySelectorAll("[data-del]").forEach((b) => b.onclick = () => del(b.dataset.del, b.dataset.path));
    root.querySelectorAll("[data-cap]").forEach((inp) => inp.onchange = () => saveField(inp.dataset.cap, "caption", inp.value));
    root.querySelectorAll("[data-link]").forEach((inp) => inp.onchange = () => saveField(inp.dataset.link, "link", inp.value));
    root.querySelectorAll("[data-up]").forEach((b) => b.onclick = () => move(b.dataset.up, -1));
    root.querySelectorAll("[data-down]").forEach((b) => b.onclick = () => move(b.dataset.down, 1));
  }

  function card(p) {
    return `<div class="admin-img" style="width:190px">
      <img src="${esc(p.url)}" alt="">
      <input class="input input--sm" data-cap="${esc(p.id)}" value="${esc(p.caption || "")}" placeholder="Nombre o @ del cliente" style="margin-top:var(--space-2)">
      <input class="input input--sm" data-link="${esc(p.id)}" value="${esc(p.link || "")}" placeholder="Link al producto (opcional)" style="margin-top:var(--space-2)">
      <div style="display:flex;gap:4px;margin-top:var(--space-2)">
        <button class="btn btn--sm btn--outline" data-up="${esc(p.id)}" aria-label="Subir">↑</button>
        <button class="btn btn--sm btn--outline" data-down="${esc(p.id)}" aria-label="Bajar">↓</button>
        <button class="btn btn--sm btn--ghost" data-del="${esc(p.id)}" data-path="${esc(storagePathFromUrl(p.url) || "")}" style="color:var(--color-danger);margin-left:auto">Quitar</button>
      </div>
    </div>`;
  }

  async function upload(files) {
    const { count } = await supabase.from("lookbook").select("*", { count: "exact", head: true });
    let order = count || 0;
    const MAX = 5 * 1024 * 1024;
    for (const f of files) {
      if (!f.type.startsWith("image/")) { alert(`"${f.name}" no es una imagen.`); continue; }
      if (f.size > MAX) { alert(`"${f.name}" pesa más de 5 MB. Comprimila antes de subir.`); continue; }
      const path = `lookbook/${Date.now()}-${slugify(f.name)}`;
      const up = await supabase.storage.from(BUCKET).upload(path, f);
      if (up.error) { alert("Error al subir: " + up.error.message); continue; }
      const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
      const r = await supabase.from("lookbook").insert({ url: data.publicUrl, sort_order: order++ });
      if (r.error) { alert("Error al guardar: " + r.error.message); }
    }
    list();
  }

  async function del(id, path) {
    if (!confirm("¿Quitar esta imagen del lookbook?")) return;
    const { error } = await supabase.from("lookbook").delete().eq("id", id);
    if (error) return alert("No se pudo quitar: " + error.message);
    if (path) await supabase.storage.from(BUCKET).remove([path]);
    list();
  }

  async function saveField(id, field, value) {
    const { error } = await supabase.from("lookbook").update({ [field]: value.trim() || null }).eq("id", id);
    if (error) alert("No se pudo guardar: " + error.message);
  }

  async function move(id, dir) {
    const { data: items } = await supabase.from("lookbook").select("id, sort_order").order("sort_order");
    if (!items) return;
    const i = items.findIndex((p) => p.id === id);
    const j = i + dir;
    if (j < 0 || j >= items.length) return;
    const a = items[i], b = items[j];
    await supabase.from("lookbook").update({ sort_order: b.sort_order }).eq("id", a.id);
    await supabase.from("lookbook").update({ sort_order: a.sort_order }).eq("id", b.id);
    list();
  }

  function qs(s) { return root.querySelector(s); }
}

// ---------- Contenido del sitio (portadas y textos de secciones) ----------
const CONTENT_MANIFEST = [
  { group: "Encabezado de la sección Categorías", fields: [
    { key: "categorias.eyebrow", type: "text", label: "Texto manuscrito" },
    { key: "categorias.title", type: "text", label: "Título" },
    { key: "categorias.text", type: "text", label: "Descripción" },
  ]},
  { group: "Encabezado de la galería de clientes", fields: [
    { key: "lookbook.eyebrow", type: "text", label: "Texto chico (eyebrow)" },
    { key: "lookbook.title", type: "text", label: "Título" },
    { key: "lookbook.text", type: "text", label: "Descripción" },
  ]},
  { group: "Horario de atención", fields: [
    { key: "local.horarios", type: "textarea", label: "Horarios (se ven en la home y en Contacto). Ej: Lun a Sáb de 9 a 18 hs" },
  ]},
];

const idFor = (key) => "ct-" + key.replace(/[^a-z0-9]+/gi, "-");

export async function initAdminContent() {
  const root = document.querySelector("#admin-content");
  if (!root) return;
  if (!(await guard())) return;
  await render();

  async function render() {
    root.innerHTML = `<p class="empty-state">Cargando…</p>`;
    const { data, error } = await supabase.from("site_content").select("*");
    if (error) { root.innerHTML = `<p class="empty-state">No se pudo cargar: ${esc(error.message)}</p>`; return; }
    const map = {};
    (data || []).forEach((r) => { map[r.key] = r; });

    root.innerHTML = `
      <div class="admin-toolbar"><h2>Contenido del sitio</h2></div>
      <p style="color:var(--color-text-muted);margin-bottom:var(--space-5)">Gestioná las categorías de la tienda (crear, renombrar, foto, borrar) y los textos del encabezado de esa sección. Los cambios se ven al recargar la tienda.</p>
      <section class="admin-card" style="margin-bottom:var(--space-5)">
        <h3 style="margin-bottom:var(--space-2)">Categorías</h3>
        <p style="color:var(--color-text-muted);margin-bottom:var(--space-4)">Arman la grilla de la home y los filtros de la tienda. Borrá, renombrá, cambiá la foto o creá nuevas.</p>
        <div id="cat-manager"></div>
      </section>
      ${CONTENT_MANIFEST.map(groupHTML).join("")}`;

    root.querySelectorAll("[data-save-text]").forEach((b) => b.onclick = () => saveText(b.dataset.saveText));
    renderCategories();

    function groupHTML(g) {
      return `<section class="admin-card" style="margin-bottom:var(--space-5)">
        <h3 style="margin-bottom:var(--space-4)">${esc(g.group)}</h3>
        <div class="content-fields">${g.fields.map((f) => fieldHTML(f, map[f.key])).join("")}</div>
      </section>`;
    }

    function fieldHTML(f, row) {
      if (f.type === "image") {
        const url = row && row.image_url;
        return `<div class="content-field content-field--img">
          <label>${esc(f.label)}</label>
          <div class="content-img">${url ? `<img src="${esc(url)}" alt="">` : `<span class="content-img__empty">Sin foto</span>`}</div>
          <div style="display:flex;gap:6px;margin-top:6px">
            <label class="btn btn--sm btn--primary" style="cursor:pointer">${url ? "Cambiar" : "Subir"}<input type="file" accept="image/*" data-img-file="${esc(f.key)}" hidden></label>
            ${url ? `<button class="btn btn--sm btn--ghost" data-img-clear="${esc(f.key)}" style="color:var(--color-danger)">Quitar</button>` : ""}
          </div>
        </div>`;
      }
      const val = row && row.value ? row.value : "";
      const id = idFor(f.key);
      const input = f.type === "textarea"
        ? `<textarea class="input" rows="2" id="${id}">${esc(val)}</textarea>`
        : `<input class="input" id="${id}" value="${esc(val)}">`;
      return `<div class="content-field">
        <label for="${id}">${esc(f.label)}</label>
        ${input}
        <button class="btn btn--sm btn--outline" data-save-text="${esc(f.key)}" style="margin-top:6px">Guardar</button>
      </div>`;
    }
  }

  async function saveText(key) {
    const el = root.querySelector("#" + idFor(key));
    if (!el) return;
    const { error } = await supabase.from("site_content")
      .upsert({ key, value: el.value, updated_at: new Date().toISOString() }, { onConflict: "key" });
    if (error) return alert("No se pudo guardar: " + error.message);
    el.style.transition = "background .2s"; el.style.background = "#E8F8EE";
    setTimeout(() => { el.style.background = ""; }, 700);
  }

  async function saveImage(key, file) {
    if (!file) return;
    if (!file.type.startsWith("image/")) return alert("Tiene que ser una imagen.");
    if (file.size > 5 * 1024 * 1024) return alert("La imagen pesa más de 5 MB. Comprimila antes de subir.");
    const path = `site/${key.replace(/[^a-z0-9]+/gi, "-")}-${Date.now()}-${slugify(file.name)}`;
    const up = await supabase.storage.from(BUCKET).upload(path, file);
    if (up.error) return alert("Error al subir: " + up.error.message);
    const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
    const { error } = await supabase.from("site_content")
      .upsert({ key, image_url: data.publicUrl, updated_at: new Date().toISOString() }, { onConflict: "key" });
    if (error) return alert("Error al guardar: " + error.message);
    render();
  }

  async function clearImage(key) {
    if (!confirm("¿Quitar esta foto y volver a la de por defecto?")) return;
    const { data: row } = await supabase.from("site_content").select("image_url").eq("key", key).maybeSingle();
    const { error } = await supabase.from("site_content").update({ image_url: null }).eq("key", key);
    if (error) return alert("No se pudo quitar: " + error.message);
    const p = row && storagePathFromUrl(row.image_url);
    if (p) await supabase.storage.from(BUCKET).remove([p]);
    render();
  }

  // ----- Gestor de categorías (CRUD sobre public.categories) -----
  async function renderCategories() {
    const box = root.querySelector("#cat-manager");
    if (!box) return;
    box.innerHTML = `<p class="empty-state">Cargando…</p>`;
    const { data: cats, error } = await supabase.from("categories").select("*").order("sort_order");
    if (error) { box.innerHTML = `<p class="empty-state">No se pudo cargar: ${esc(error.message)}</p>`; return; }
    box.innerHTML = `<div class="cat-admin-grid">
      ${(cats || []).map(catCardHTML).join("")}
      <div class="cat-admin-card cat-admin-card--new">
        <label style="font-weight:var(--fw-semibold)">Nueva categoría</label>
        <input class="input" id="cat-new-name" placeholder="Ej: Camperas" style="margin-top:6px">
        <button class="btn btn--sm btn--primary" id="cat-new-btn" style="margin-top:6px">+ Crear</button>
      </div>
    </div>`;
    box.querySelector("#cat-new-btn").onclick = catCreate;
    box.querySelectorAll("[data-cat-rename]").forEach((b) => b.onclick = () => catRename(b.dataset.catRename));
    box.querySelectorAll("[data-cat-del]").forEach((b) => b.onclick = () => catDelete(b.dataset.catDel, b.dataset.path));
    box.querySelectorAll("[data-cat-cover]").forEach((inp) => inp.onchange = (e) => catCover(inp.dataset.catCover, inp.dataset.slug, e.target.files[0]));
    box.querySelectorAll("[data-cat-cover-clear]").forEach((b) => b.onclick = () => catCoverClear(b.dataset.catCoverClear, b.dataset.path));
  }

  function catCardHTML(c) {
    const url = c.image_url;
    const path = url ? (storagePathFromUrl(url) || "") : "";
    return `<div class="cat-admin-card">
      <div class="content-img">${url ? `<img src="${esc(url)}" alt="">` : `<span class="content-img__empty">Sin foto</span>`}</div>
      <input class="input input--sm" id="catname-${esc(c.id)}" value="${esc(c.name)}" style="margin-top:6px">
      <small style="color:var(--gris-ui)">/${esc(c.slug)}</small>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">
        <button class="btn btn--sm btn--outline" data-cat-rename="${esc(c.id)}">Guardar</button>
        <label class="btn btn--sm btn--primary" style="cursor:pointer">${url ? "Cambiar foto" : "Foto"}<input type="file" accept="image/*" data-cat-cover="${esc(c.id)}" data-slug="${esc(c.slug)}" hidden></label>
        ${url ? `<button class="btn btn--sm btn--ghost" data-cat-cover-clear="${esc(c.id)}" data-path="${esc(path)}" style="color:var(--color-danger)">Quitar foto</button>` : ""}
        <button class="btn btn--sm btn--ghost" data-cat-del="${esc(c.id)}" data-path="${esc(path)}" style="color:var(--color-danger);margin-left:auto">Borrar</button>
      </div>
    </div>`;
  }

  async function catCreate() {
    const inp = root.querySelector("#cat-new-name");
    const name = (inp.value || "").trim();
    if (!name) return alert("Poné un nombre.");
    const slug = slugify(name);
    if (!slug) return alert("Nombre inválido.");
    const { data: max } = await supabase.from("categories").select("sort_order").order("sort_order", { ascending: false }).limit(1).maybeSingle();
    const sort_order = (max?.sort_order || 0) + 1;
    const { error } = await supabase.from("categories").insert({ name, slug, sort_order });
    if (error) return alert(error.code === "23505" ? "Ya existe una categoría con ese nombre." : "No se pudo crear: " + error.message);
    renderCategories();
  }

  async function catRename(id) {
    const el = root.querySelector("#catname-" + id);
    if (!el) return;
    const name = (el.value || "").trim();
    if (!name) return alert("El nombre no puede quedar vacío.");
    const { error } = await supabase.from("categories").update({ name }).eq("id", id);
    if (error) return alert("No se pudo guardar: " + error.message);
    el.style.transition = "background .2s"; el.style.background = "#E8F8EE";
    setTimeout(() => { el.style.background = ""; }, 700);
  }

  async function catDelete(id, path) {
    if (!confirm("¿Borrar esta categoría? Los productos que la tengan quedan sin categoría (no se borran).")) return;
    const { error } = await supabase.from("categories").delete().eq("id", id);
    if (error) return alert("No se pudo borrar: " + error.message);
    if (path) await supabase.storage.from(BUCKET).remove([path]);
    renderCategories();
  }

  async function catCover(id, slug, file) {
    if (!file) return;
    if (!file.type.startsWith("image/")) return alert("Tiene que ser una imagen.");
    if (file.size > 5 * 1024 * 1024) return alert("La imagen pesa más de 5 MB. Comprimila antes de subir.");
    const path = `categories/${slug || id}-${Date.now()}-${slugify(file.name)}`;
    const up = await supabase.storage.from(BUCKET).upload(path, file);
    if (up.error) return alert("Error al subir: " + up.error.message);
    const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
    const { error } = await supabase.from("categories").update({ image_url: data.publicUrl }).eq("id", id);
    if (error) return alert("Error al guardar: " + error.message);
    renderCategories();
  }

  async function catCoverClear(id, path) {
    if (!confirm("¿Quitar la foto de esta categoría?")) return;
    const { error } = await supabase.from("categories").update({ image_url: null }).eq("id", id);
    if (error) return alert("No se pudo quitar: " + error.message);
    if (path) await supabase.storage.from(BUCKET).remove([path]);
    renderCategories();
  }
}

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

// Deriva el path dentro del bucket a partir de la URL pública de Storage.
function storagePathFromUrl(url) {
  const marker = `/${BUCKET}/`;
  const i = String(url || "").indexOf(marker);
  return i === -1 ? null : decodeURIComponent(url.slice(i + marker.length));
}

// Arranque según la página
document.addEventListener("DOMContentLoaded", () => {
  document.body.classList.remove("no-js");
  initAdminLogin();
  initAdminDashboard();
  initAdminProducts();
  initAdminOrders();
  initAdminInstagram();
  initAdminReels();
  initAdminLookbook();
  initAdminContent();
  const y = document.querySelector("[data-year]");
  if (y) y.textContent = new Date().getFullYear();
});
