# CLAUDE.md — Clam Fashion 🛍️

> Archivo orquestador. Define **qué es el proyecto** y **cómo Claude Code debe
> construirlo fase por fase usando agentes**. Leer esto al inicio de cada sesión.

---

## 1. El proyecto

- **Nombre:** Clam Fashion
- **Qué es:** Tienda online de **ropa unisex**.
- **Alcance:** E-commerce **completo + panel admin** (catálogo, carrito, checkout
  con pago online, gestión de stock y pedidos).
- **Público:** Argentina. **Idioma:** español rioplatense. **Moneda:** ARS.
- **Envíos:** nacionales. **Pago:** Mercado Pago.

### Principios de diseño y código
- **Mobile-first** siempre. Diseñar el mobile y escalar a desktop.
- **Accesible** (HTML semántico, contraste AA, navegación por teclado, `alt`).
- **Animaciones con propósito** (nunca decorativas que distraigan). 60fps.
- **SEO desde el día 1** (meta, Open Graph, JSON-LD de productos).
- **Sin framework pesado / sin build step.** HTML + CSS + JS vanilla.

---

## 2. Stack

| Capa | Tecnología | Nota |
|------|-----------|------|
| Hosting | **Netlify** | sitio estático + Netlify Functions (webhooks de pago) |
| DB / Auth / Storage | **Supabase** | Postgres + Row Level Security + Storage de imágenes |
| Frontend | **HTML/CSS/JS vanilla** | sin bundler; Supabase JS por CDN (ESM) |
| Animaciones | **anime.js v4.4.1** | ya instalado en `node_modules/animejs` |
| Pago | **Mercado Pago** | preference + webhook vía Netlify Function |
| Editor / Agente | VS Code + Claude Code | |

### ⚠️ anime.js v4 — API nueva (no es la de v3)
v4 **no** expone el global `anime()`. Usa **imports nombrados**:
```html
<script type="module">
  import { animate, stagger, onScroll, createScope } from './assets/js/anime.esm.min.js';
  animate('.card', { translateY: [20, 0], opacity: [0, 1], delay: stagger(80) });
</script>
```
Copiar el bundle local a `assets/js/anime.esm.min.js` desde
`node_modules/animejs/dist/bundles/anime.esm.min.js`. Siempre respetar
`prefers-reduced-motion`.

---

## 3. Estructura de carpetas

Todo vive dentro de esta carpeta (`proyecto mama/`).

```
proyecto mama/
├── index.html              # home
├── productos.html          # catálogo + filtros
├── producto.html           # ficha de producto (?id=)
├── carrito.html
├── checkout.html
├── contacto.html
├── admin/
│   ├── login.html
│   ├── dashboard.html
│   ├── productos.html      # CRUD productos
│   └── pedidos.html
├── assets/
│   ├── css/                # tokens.css, base.css, components.css
│   ├── js/                 # anime.esm.min.js (copiado del node_modules)
│   ├── img/
│   └── fonts/
├── js/
│   ├── supabase-client.js  # init cliente Supabase (anon key)
│   ├── products.js         # listar/filtrar/leer productos
│   ├── cart.js             # carrito persistente (localStorage)
│   ├── auth.js             # login/registro cliente y admin
│   ├── checkout.js         # crea preferencia MP
│   └── animations.js       # anime.js v4
├── netlify/functions/
│   ├── mp-create-preference.js   # crea preferencia de pago (service_role)
│   └── mp-webhook.js             # confirma pedido + descuenta stock
├── docs/
│   ├── brand-brief.md      # output Fase 0
│   └── design-system.md    # output Fase 2
├── schema.sql              # esquema Supabase + RLS
├── netlify.toml
├── .env.example
└── package.json            # ya existe (animejs ^4.4.1)
```

---

## 4. Pipeline de agentes (ejecutar EN ORDEN)

Regla de oro: **no avanzar a la fase siguiente sin cumplir el criterio "Hecho ✅"
de la fase actual.** Cada fase deja un output que la siguiente consume.

### Fase 0 — Brand Analyst 🔍
- **Rol:** Investigar la marca en redes para fundamentar diseño y copy.
- **Input:** links de Instagram y Facebook (los pega el usuario al iniciar la fase).
- **Pasos:** visitar las cuentas (WebFetch / Chrome MCP / computer-use), extraer:
  tono de voz, paleta de colores observada, tipo de prendas, rango de precios,
  buyer persona, hashtags, diferenciador frente a competencia.
- **Output:** `docs/brand-brief.md`.
- **Hecho ✅:** brief con paleta, tono, **3 buyer personas** y **5 insights** accionables.
- *Si las cuentas son privadas, el usuario pega el contenido (bio, posts) a mano.*

### Fase 1 — Copywriter ✍️  → skill `web-copywriter`
- **Input:** `brand-brief.md`.
- **Output:** textos de hero, secciones, CTAs, fichas tipo, página "nosotros",
  en español rioplatense, sin clichés de IA.
- **Hecho ✅:** copy de home + catálogo + about listo para insertar.

### Fase 2 — Design System 🎨  → skill `frontend-design`
- **Input:** `brand-brief.md`.
- **Output:** `docs/design-system.md` + `assets/css/tokens.css` (paleta final,
  tipografías, escala de espaciado, componentes: botones, cards, nav, inputs).
- **Hecho ✅:** tokens CSS aplicables y guía de componentes documentada.

### Fase 3 — Arquitecto Supabase 🗄️
- **Output:** `schema.sql` con tablas `categories`, `products`, `product_variants`
  (talle/color/stock), `orders`, `order_items`, `profiles` (con rol `admin`).
  Políticas **RLS** (lectura pública de productos; escritura solo admin; pedidos
  del propio usuario). Bucket de Storage para imágenes. `js/supabase-client.js`
  y `.env.example`.
- **Hecho ✅:** schema aplicable en Supabase y RLS definidas.

### Fase 4 — Frontend Builder 🏗️  → skill `desarrollo-web`
- **Input:** design-system + copy + cliente Supabase.
- **Output:** páginas públicas (home, catálogo con filtros por categoría/talle/precio,
  ficha de producto, contacto) en HTML/CSS responsive consumiendo Supabase.
- **Hecho ✅:** navegación completa renderiza **productos reales** desde la DB.

### Fase 5 — Funcionalidad e-commerce 🛒
- **Output:** `cart.js` (carrito persistente en localStorage), `auth.js` (registro/login
  cliente), `checkout.js` + `netlify/functions/mp-create-preference.js` (crea
  preferencia Mercado Pago) y `mp-webhook.js` (confirma pago, crea pedido, descuenta
  stock).
- **Hecho ✅:** flujo de compra **end-to-end en sandbox de Mercado Pago**.

### Fase 6 — Panel Admin 🔐
- **Output:** login admin (Supabase Auth + rol vía RLS), CRUD de productos con subida
  de imágenes a Storage, listado de pedidos con estado.
- **Hecho ✅:** un admin crea un producto y aparece en la tienda pública.

### Fase 7 — Animaciones ✨  → skill `animate` (anime.js v4 local)
- **Output:** `js/animations.js`. Scroll reveal (`onScroll`), `stagger` en grillas de
  productos, hover en cards, transiciones de página, estados de carga.
- **Hecho ✅:** animaciones fluidas (60fps) y `prefers-reduced-motion` respetado.

### Fase 8 — QA / SEO / Performance 🚀  → skills `seo-audit`, `web-performance-audit`
- **Output:** meta tags + Open Graph + JSON-LD de productos, `sitemap.xml`, `robots.txt`,
  imágenes optimizadas (lazy, formatos modernos), Core Web Vitals.
- **Hecho ✅:** Lighthouse **> 90** en Performance y SEO.

### Fase 9 — Deploy 🌐
- **Output:** `netlify.toml`, variables de entorno en Netlify (Supabase URL/keys,
  MP access token), conexión del repo.
- **Hecho ✅:** sitio en producción con Functions y pago funcionando.

---

## 5. Reglas de trabajo

1. **Una fase a la vez.** Cumplir el "Hecho ✅" antes de seguir.
2. **Verificar siempre** antes de declarar listo: preview local, consulta a Supabase,
   o sandbox de Mercado Pago. Nunca decir "listo" sin evidencia.
3. **Secretos:** nunca en el repo. La `anon key` de Supabase puede ir en el cliente;
   la `service_role` y el token de MP **solo** en variables de entorno de Netlify
   (usadas dentro de Functions). `.env` va en `.gitignore`.
4. **Antes de tocar UI**, todo agente lee `docs/brand-brief.md` y `docs/design-system.md`.
5. **Mobile-first, español AR, ARS** en todo.
   - **Sin lenguaje inclusivo** ("todes", "elles", "@", "x"). Español correcto, masculino genérico estándar.
6. Cambios mínimos y específicos; no reescribir archivos completos sin necesidad.

---

## 6. Cómo arrancar
Decile a Claude Code: **"Ejecutá la Fase 0"** y pegá los links de Instagram y Facebook.
Al terminar cada fase, pedí la siguiente.
