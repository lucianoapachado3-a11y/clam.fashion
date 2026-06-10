# Design System — Clam Fashion
> Fase 2. Base: docs/brand-brief.md + docs/copy.md. Tokens en `assets/css/tokens.css`.
> Dirección estética: **pop editorial + calidez artesanal**. Sin build step (CSS vanilla).

---

## 1. Concepto visual
- **Mood:** vibrante, cercano, hecho a mano. Como el local: paredes rosas, corazones, atrapasueños, mate. NO minimalista frío.
- **Principio rector (del brief):** el color vive en los acentos/contornos; el contenido es limpio. Base clara con tinte violeta + pop de fucsia/violeta/azul.
- **Lo unisex** se transmite con la paleta y las fotos, no con el texto.
- **Recursos de marca:** sellos/badges circulares (como el logo), bordes redondeados cálidos, blobs, gradiente fucsia→violeta→azul para momentos clave.

---

## 2. Color

### Núcleo
| Token | Hex | Rol |
|-------|-----|-----|
| `--clam-violeta` / `--color-primary` | `#8B2FC9` | Primario, color insignia (la unión) |
| `--clam-fucsia` / `--color-accent` | `#E0218A` | Acento / energía / CTAs destacados |
| `--clam-azul` / `--color-info` | `#2563EB` | Terciario, info |

### Escalas
Cada color tiene escala `50→900` en `tokens.css` (ej. `--violeta-200` pastel, `--violeta-700` oscuro). Regla: **no introducir colores fuera de la familia** (nada de naranja/verde/amarillo).

### Neutros
| Token | Hex | Uso |
|-------|-----|-----|
| `--tinta` | `#1A1430` | Texto principal (violeta casi negro) |
| `--gris-ui` | `#6B6480` | Texto secundario, placeholders |
| `--gris-line` | `#E4DCEC` | Bordes y divisores |
| `--fondo` | `#FBF7FD` | Fondo de página |
| `--superficie` | `#FFFFFF` | Tarjetas |
| `--superficie-2` | `#F4ECFA` | Fondos de sección pastel |

### Gradientes
- `--clam-gradient` — fucsia→violeta→azul (CTAs, líneas, hovers).
- `--clam-gradient-soft` — versión pastel (fondos de sección).
- `--clam-gradient-text` — para texto con `background-clip: text`.

### Reglas de uso
- ✅ Gradiente como acento/contorno; pasteles de fondo; oscuros para texto/profundidad.
- ❌ Gradiente como fondo de página completo. ❌ Más de 2 colores fuertes por componente.
- **Contraste:** texto sobre fucsia/violeta/azul base → siempre blanco. Texto principal `--tinta` sobre fondos claros (cumple AA).

---

## 3. Tipografía

| Rol | Fuente | Token | Uso |
|-----|--------|-------|-----|
| Display | **Unbounded** (800/600) | `--font-display` | Titulares, hero, precios destacados |
| Cuerpo / UI (principal) | **Mozilla Text** (200–700) | `--font-body` | Párrafos, botones, labels, todo el UI |
| Acento | **Caveat** (500/700) | `--font-script` | Toques manuscritos ("Ustedes", subtítulos de sección). Con cuentagotas, nunca en párrafos ni precios. |

### Escala (fluida, en `tokens.css`)
`--fs-display` (hero) · `--fs-h1` · `--fs-h2` · `--fs-h3` · `--fs-lg` · `--fs-base` · `--fs-sm` · `--fs-xs`.

```css
h1, .h1 { font-family: var(--font-display); font-weight: var(--fw-black);
          font-size: var(--fs-h1); line-height: var(--lh-tight);
          letter-spacing: var(--tracking-tight); color: var(--tinta); }
body    { font-family: var(--font-body); font-size: var(--fs-base);
          line-height: var(--lh-normal); color: var(--tinta);
          background: var(--fondo); }
.eyebrow { font-family: var(--font-body); font-size: var(--fs-xs);
           text-transform: uppercase; letter-spacing: var(--tracking-wide);
           color: var(--color-accent); font-weight: var(--fw-bold); }
.script  { font-family: var(--font-script); font-weight: 700; color: var(--color-accent); }
.text-gradient { background: var(--clam-gradient-text);
                 -webkit-background-clip: text; background-clip: text; color: transparent; }
```

---

## 4. Espaciado, radios, sombras
- **Espaciado:** escala 4px (`--space-1`…`--space-10`). Secciones con `padding-block: var(--space-9)`.
- **Radios:** `--radius-md` (14px) tarjetas, `--radius-lg`/`--radius-xl` bloques grandes, `--radius-pill` botones/chips, `--radius-blob` para sellos artesanales.
- **Sombras:** `--shadow-sm/md/lg` suaves con tinte violeta; `--shadow-color` (fucsia) para CTAs; `--shadow-focus` para foco accesible.

---

## 5. Componentes

### 5.1 Botones
```css
.btn { font-family: var(--font-body); font-weight: var(--fw-bold);
       font-size: var(--fs-base); padding: 0.85em 1.6em; border-radius: var(--radius-pill);
       border: none; cursor: pointer; display: inline-flex; align-items: center; gap: .5em;
       transition: transform var(--dur-fast) var(--ease-spring),
                   box-shadow var(--dur-base) var(--ease-out), background var(--dur-base); }
.btn:active { transform: scale(0.97); }
.btn:focus-visible { outline: none; box-shadow: var(--shadow-focus); }

/* Primario: fucsia sólido (máxima conversión) */
.btn--primary { background: var(--color-accent); color: #fff; box-shadow: var(--shadow-color); }
.btn--primary:hover { background: var(--color-accent-hover); transform: translateY(-2px); }

/* Gradiente: para el CTA estrella (hero) */
.btn--gradient { background: var(--clam-gradient); color: #fff; background-size: 160% 160%; }
.btn--gradient:hover { background-position: 100% 0; transform: translateY(-2px); }

/* Secundario / contorno */
.btn--outline { background: transparent; color: var(--color-primary);
                box-shadow: inset 0 0 0 2px var(--color-primary); }
.btn--outline:hover { background: var(--violeta-50); }

/* WhatsApp */
.btn--whatsapp { background: #25D366; color: #06351c; }

/* Tamaños */
.btn--sm { padding: 0.6em 1.1em; font-size: var(--fs-sm); }
.btn--lg { padding: 1em 2em; font-size: var(--fs-lg); }
```

### 5.2 Card de producto
- Imagen 4:5 (foto real), nombre, precio, selector rápido de talle al hover, badge si corresponde.
```css
.product-card { background: var(--superficie); border-radius: var(--radius-md);
  overflow: hidden; box-shadow: var(--shadow-sm); position: relative;
  transition: transform var(--dur-base) var(--ease-out), box-shadow var(--dur-base); }
.product-card:hover { transform: translateY(-6px); box-shadow: var(--shadow-md); }
.product-card__media { aspect-ratio: 4/5; width: 100%; object-fit: cover; display: block; background: var(--superficie-2); }
.product-card__body { padding: var(--space-4); }
.product-card__name { font-family: var(--font-body); font-weight: var(--fw-semibold); font-size: var(--fs-base); }
.product-card__price { font-family: var(--font-display); font-weight: var(--fw-bold);
  color: var(--color-primary); font-size: var(--fs-lg); margin-top: var(--space-1); }
```

### 5.3 Badges (sellos)
```css
.badge { font-family: var(--font-body); font-weight: var(--fw-bold); font-size: var(--fs-xs);
  text-transform: uppercase; letter-spacing: var(--tracking-wide);
  padding: 0.35em 0.7em; border-radius: var(--radius-pill); color: #fff; }
.badge--new   { background: var(--color-info); }      /* Nuevo */
.badge--sale  { background: var(--color-accent); }     /* Oferta */
.badge--last  { background: var(--color-warning); }    /* Última unidad */
.badge--out   { background: var(--gris-ui); }          /* Sin stock */
/* Sello circular artesanal opcional: usar --radius-blob + rotación leve */
```

### 5.4 Navbar
- Sticky, fondo `--fondo` translúcido con blur, logo a la izquierda, links centro, íconos (buscar, cuenta, carrito con contador) a la derecha. Carrito con burbuja fucsia.
```css
.nav { position: sticky; top: 0; z-index: var(--z-sticky);
  background: color-mix(in srgb, var(--fondo) 86%, transparent);
  backdrop-filter: blur(12px); border-bottom: var(--border-base); }
.nav__link { color: var(--tinta); font-weight: var(--fw-medium); position: relative; }
.nav__link::after { content:""; position:absolute; left:0; bottom:-4px; height:2px; width:0;
  background: var(--clam-gradient); transition: width var(--dur-base) var(--ease-out); }
.nav__link:hover::after { width:100%; }
.cart-bubble { background: var(--color-accent); color:#fff; border-radius: var(--radius-pill);
  font-size: var(--fs-xs); min-width: 1.2em; text-align:center; }
```

### 5.5 Inputs / formularios
```css
.field { display: flex; flex-direction: column; gap: var(--space-2); }
.label { font-size: var(--fs-sm); font-weight: var(--fw-semibold); color: var(--tinta-soft); }
.input { font-family: var(--font-body); font-size: var(--fs-base); padding: 0.8em 1em;
  border-radius: var(--radius-md); border: var(--border-base); background: var(--superficie);
  color: var(--tinta); transition: border-color var(--dur-base), box-shadow var(--dur-base); }
.input::placeholder { color: var(--gris-ui); }
.input:focus { outline: none; border-color: var(--color-primary); box-shadow: var(--shadow-focus); }
.input--error { border-color: var(--color-danger); }
.help-error { color: var(--color-danger); font-size: var(--fs-sm); }
```

### 5.6 Selector de talle/color (chips)
```css
.chip { border-radius: var(--radius-pill); padding: 0.45em 0.9em; cursor: pointer;
  border: 2px solid var(--gris-line); background: var(--superficie); font-weight: var(--fw-medium);
  transition: all var(--dur-fast) var(--ease-out); }
.chip:hover { border-color: var(--violeta-300); }
.chip[aria-pressed="true"] { border-color: var(--color-primary); background: var(--violeta-50); color: var(--color-primary); }
.chip--color { width: 2rem; height: 2rem; padding: 0; border-radius: var(--radius-pill); }
```

### 5.7 Sección / contenedor
```css
.container { max-width: var(--container); margin-inline: auto; padding-inline: var(--gutter); }
.section { padding-block: var(--space-9); }
.section--soft { background: var(--superficie-2); }
.section--gradient { background: var(--clam-gradient); color: #fff; }
```

---

## 6. Iconografía e imágenes
- **Íconos:** línea, trazo medio-grueso, redondeado (coherente con lo cálido). Sugerencia: Lucide (SVG inline, sin dependencia pesada).
- **Imágenes:** fotos reales del producto y del local. Ratio producto 4:5. Lazy-load. Permitir embebido de reels/video en home.
- **Texturas opcionales:** grano sutil y blobs pastel de fondo para dar atmósfera (sin sobrecargar).

---

## 7. Accesibilidad
- Contraste AA mínimo; foco visible con `--shadow-focus` en todo interactivo.
- Targets táctiles ≥ 44px. `prefers-reduced-motion` ya contemplado en tokens.
- Labels en todos los inputs; `alt` descriptivo en imágenes de producto.

---

## 8. Cómo se usa
1. Cargar fuentes (link del `<head>` documentado en `tokens.css`).
2. Importar en orden: `tokens.css` → `base.css` → `components.css`.
3. Usar siempre variables (`var(--…)`), nunca hex hardcodeados.
