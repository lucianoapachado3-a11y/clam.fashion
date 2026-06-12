// ============================================================
// auth.js — Auth de cliente con Supabase (login / registro) +
// estado de sesión en la navbar. Fase 5.
// ============================================================

import { supabase } from "./supabase-client.js?v=20260607";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Refleja la sesión en la navbar (link "Cuenta" / "Hola, nombre")
// y, si el usuario es admin, muestra un botón "Panel admin".
export async function initNavAuth() {
  const el = document.querySelector("#account-link");
  if (!el) return;
  // En el rediseño la cuenta es un botón con ícono: no pisamos el SVG,
  // actualizamos aria-label/title. En las páginas viejas (link de texto) sí.
  const iconMode = el.classList.contains("nav__icon-btn");
  const setLabel = (t) => { if (iconMode) { el.setAttribute("aria-label", t); el.title = t; } else { el.textContent = t; } };
  const { data } = await supabase.auth.getUser();
  if (data?.user) {
    const fullName = (data.user.user_metadata?.full_name || "").trim();
    setLabel(fullName ? `Hola, ${fullName.split(" ")[0]}` : "Mi cuenta");
    el.href = "cuenta.html";
    el.classList.add("is-active");
    // ¿Es admin? Mostrar acceso al panel
    const { data: prof } = await supabase
      .from("profiles").select("role").eq("id", data.user.id).single();
    if (prof?.role === "admin") showAdminLink(el);
  } else {
    setLabel("Ingresar");
    el.href = "cuenta.html";
  }
}

function showAdminLink(accountEl) {
  if (document.querySelector("#admin-link")) return;
  const a = document.createElement("a");
  a.id = "admin-link";
  a.className = "btn btn--sm btn--outline";
  a.href = "admin/dashboard.html";
  a.textContent = "Panel admin";
  accountEl.insertAdjacentElement("beforebegin", a);
}

// Página de cuenta (login + registro + sesión iniciada)
export function initAccountPage() {
  const root = document.querySelector("#account-root");
  if (!root) return;
  renderState();

  async function renderState() {
    const { data } = await supabase.auth.getUser();
    if (data?.user) return renderLoggedIn(data.user);
    renderForms();
  }

  async function renderLoggedIn(user) {
    const fullName = (user.user_metadata?.full_name || "").trim();
    const firstName = fullName ? fullName.split(" ")[0] : "";
    const greeting = firstName ? `¡Hola, ${esc(firstName)}! 💜` : "¡Hola! 💜";
    let isAdmin = false;
    try {
      const { data: prof } = await supabase.from("profiles").select("role").eq("id", user.id).single();
      isAdmin = prof?.role === "admin";
    } catch {}
    root.innerHTML = `
      <div class="auth-card">
        <h2>${greeting}</h2>
        <p style="color:var(--color-text-muted);margin-block:var(--space-3)">${esc(user.email || "")}</p>
        <div style="display:flex;flex-direction:column;gap:var(--space-2);margin-top:var(--space-2)">
          ${isAdmin ? `<a class="btn btn--outline btn--block" href="admin/dashboard.html">Panel de administración</a>` : ""}
          <a class="btn btn--gradient btn--block" href="productos.html">Ir a la tienda</a>
          <button class="btn btn--ghost btn--block" id="logout">Cerrar sesión</button>
        </div>
      </div>`;
    root.querySelector("#logout").onclick = async () => { await supabase.auth.signOut(); renderState(); initNavAuth(); };
  }

  function renderForms() {
    root.innerHTML = `
      <div class="auth-card">
        <div class="auth-tabs">
          <button class="auth-tab is-active" data-tab="login">Ingresar</button>
          <button class="auth-tab" data-tab="register">Crear cuenta</button>
        </div>

        <form class="stack auth-pane" id="pane-login">
          <div class="field"><label class="label" for="lg-email">Email</label><input class="input" id="lg-email" type="email" required></div>
          <div class="field"><label class="label" for="lg-pass">Contraseña</label><input class="input" id="lg-pass" type="password" required></div>
          <button class="btn btn--primary btn--block" type="submit">Iniciar sesión</button>
          <p class="help-error" id="lg-msg" style="display:none"></p>
        </form>

        <form class="stack auth-pane" id="pane-register" style="display:none">
          <p style="color:var(--color-text-muted)">Guardá tus datos, seguí tus pedidos y comprá más rápido la próxima.</p>
          <div class="field"><label class="label" for="rg-name">Nombre</label><input class="input" id="rg-name" required></div>
          <div class="field"><label class="label" for="rg-email">Email</label><input class="input" id="rg-email" type="email" required></div>
          <div class="field"><label class="label" for="rg-pass">Contraseña</label><input class="input" id="rg-pass" type="password" minlength="6" required></div>
          <button class="btn btn--primary btn--block" type="submit">Crear cuenta</button>
          <p class="help-error" id="rg-msg" style="display:none"></p>
        </form>
      </div>`;

    root.querySelectorAll(".auth-tab").forEach((t) => t.onclick = () => {
      root.querySelectorAll(".auth-tab").forEach((x) => x.classList.toggle("is-active", x === t));
      root.querySelector("#pane-login").style.display = t.dataset.tab === "login" ? "flex" : "none";
      root.querySelector("#pane-register").style.display = t.dataset.tab === "register" ? "flex" : "none";
    });

    root.querySelector("#pane-login").addEventListener("submit", async (e) => {
      e.preventDefault();
      const msg = root.querySelector("#lg-msg");
      const { error } = await supabase.auth.signInWithPassword({
        email: root.querySelector("#lg-email").value.trim(),
        password: root.querySelector("#lg-pass").value,
      });
      if (error) return showMsg(msg, traducir(error.message));
      renderState(); initNavAuth();
    });

    root.querySelector("#pane-register").addEventListener("submit", async (e) => {
      e.preventDefault();
      const msg = root.querySelector("#rg-msg");
      const { error } = await supabase.auth.signUp({
        email: root.querySelector("#rg-email").value.trim(),
        password: root.querySelector("#rg-pass").value,
        options: { data: { full_name: root.querySelector("#rg-name").value.trim() } },
      });
      if (error) return showMsg(msg, traducir(error.message));
      msg.style.color = "var(--color-success)";
      showMsg(msg, "¡Listo! Revisá tu email para confirmar la cuenta.");
    });
  }

  function showMsg(el, text) { el.textContent = text; el.style.display = "block"; }
  function traducir(m) {
    if (/invalid login/i.test(m)) return "Email o contraseña incorrectos.";
    if (/already registered/i.test(m)) return "Ese email ya tiene cuenta. Probá iniciando sesión.";
    if (/password/i.test(m)) return "La contraseña debe tener al menos 6 caracteres.";
    return "Algo falló. Probá de nuevo.";
  }
}
