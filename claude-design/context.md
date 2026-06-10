# Context pack — Clam Fashion (pegar en Claude Design antes de promptear)

> Pegá este documento como contexto, adjuntá la maqueta `home-mockup.html` y/o capturas de
> `http://localhost:8765/`, y recién después escribí tus prompts de mejora.

## La marca
- **Clam Fashion** — tienda de **indumentaria unisex y para toda la familia** en **Marcos Paz, Buenos Aires (AR)**. Local físico (Suipacha 1927) + venta online. IG @c.l.a.m_fashion.
- **Esencia visual:** *pop editorial + calidez artesanal*. Como el local: paredes rosas, corazones glitter, atrapasueños de macramé, mate. **Cercano y hecho a mano, NO e-commerce minimalista frío.**
- **Posicionamiento:** moda accesible de barrio con estética actual (no premium/lujo). El gancho es **buena onda + calidad + precio visible**.
- **Tono de voz:** rioplatense, fresco, con humor, en "vos". Sin sonar corporativo. **Sin lenguaje inclusivo** (nada de "todes/@/x"): español correcto, masculino genérico.

## Público (buyer personas)
1. **Sofía, 24** — sigue la moda; tops, bodys, prendas de salir; compra por IG/WhatsApp + Mercado Pago; valora fotos reales y stock de talles.
2. **Carla, 38** — mamá que viste a toda la familia; le importa precio, calidad y practicidad (envío o retiro); confía en testimonios de otras clientas.
3. **Lucas, 21** — fan de remeras con identidad (Maradona, Argentina); estética urbana/pop; decide rápido por precio + diseño.

## Paleta (familia unisex fucsia · violeta · azul — NO salir de esta familia)
- **Violeta `#8B2FC9`** = primario / color insignia (la unión = lo unisex).
- **Fucsia `#E0218A`** = acento / energía / CTAs.
- **Azul `#2563EB`** = terciario / info.
- Pasteles: fucsia `#F7B8DC`, violeta `#D9B8F0`, azul `#A9C7FB`. Oscuros: `#9D1361`, `#5A1A86`, `#1A3FA0`.
- **Neutros:** texto `--tinta #1A1430` (violeta casi negro), fondo `#FBF7FD` (blanco con tinte violeta), superficie `#FFFFFF`, pastel de sección `#F4ECFA`, gris UI `#6B6480`, líneas `#E4DCEC`.
- **Gradiente firma:** `linear-gradient(135deg,#E0218A,#8B2FC9,#2563EB)` (violeta al centro a propósito). Usar como **acento/contorno/CTA**, nunca como fondo de página completo.
- ❌ No usar colores fuera de la tríada (nada de naranja/amarillo/verde).

## Tipografía
- **Display / titulares:** **Unbounded** (800/600) — geométrica, pesada, con presencia.
- **Cuerpo / UI:** **Mozilla Text** (200–700) — legible, moderna.
- **Acento manuscrito:** **Caveat** (700) — con cuentagotas (subtítulos de sección, "Fashion"). **Nunca** en párrafos ni precios.

## Lenguaje visual
- Radios cálidos (12–20px, pill en botones/chips), sombras sutiles con tinte violeta, badges/sellos tipo estampa (guiño al logo circular).
- **Fondo de marca (ya aplicado):** *aurora* de blobs pastel difuminados + **grano sutil** (~4%) → atmósfera, que nada quede vacío.
- **Espacio bien administrado, SIN huecos en blanco.** Premium = composición densa y ordenada (secciones full-bleed, ritmo de fondos claro→pastel→gradiente, imágenes edge-to-edge), no aire vacío.
- Fotos reales de producto (ratio **4:5**) y del local como recurso principal. Soporta reels/video.

## Componentes (sistema actual)
- **Botones:** `--primary` (fucsia sólido), `--gradient` (CTA estrella), `--outline`, `--whatsapp` (verde). Pill, hover translateY.
- **Product card** 4:5 con badge, categoría, nombre, **precio** y **cuotas sin interés**; 2da imagen al hover.
- **Cat-cards**, **chips** de filtro (talle/color), **badges** (Nuevo/Oferta/Última unidad/Sin stock).
- **Nav** sticky translúcida con **buscador** + carrito con burbuja. **Barra de anuncio** superior (envío gratis + cuotas). **Mini-cart drawer** lateral con barra de envío gratis. **Footer** oscuro.

## Páginas y estado actual
- **Home:** hero, categorías, destacados, testimonios, Nosotros/Local, cierre. ✅ + fondo aurora, anuncio.
- **Catálogo:** filtros (categoría/talle/color), orden, **búsqueda**, paginación "Ver más", breadcrumbs. ✅
- **Ficha (PDP):** galería + miniaturas, cuotas, talles/colores, agregar al carrito + WhatsApp, **relacionados**, JSON-LD. ✅
- **Carrito / Checkout (Mercado Pago) / Cuenta / Admin (CRUD + pedidos).** ✅
- Stack: HTML/CSS/JS vanilla (sin build), Supabase (datos), Netlify Functions (pago).

## Objetivos de mejora (qué quiero que Claude Design eleve)
Mantener la identidad pop con **espacio bien administrado**. Pendientes priorizados:
- **Footer profesional** + páginas de Envíos, Cambios/Devoluciones, FAQ, Términos, Privacidad + logos de medios de pago.
- **Guía de talles** (modal), **zoom/lightbox** en la ficha.
- **Categorías con imagen** + mega-menú en el header.
- **Sección de reseñas reales** con estrellas (la clienta es protagonista = mayor activo de confianza) + feed de Instagram (UGC).
- **Newsletter** (con incentivo de 1ra compra).
- **Wishlist** (favoritos).
- Refinar product card (swatches de color, precio tachado en oferta) y el ritmo visual de la home.

## Restricciones
Mobile-first · español rioplatense · moneda ARS · sin lenguaje inclusivo · sin build step (HTML/CSS/JS) · accesible (contraste AA, foco visible, `alt`, teclado) · respetar `prefers-reduced-motion`.

## Prompts sugeridos para arrancar en Claude Design
1. "Rediseñá la home de Clam Fashion manteniendo la paleta fucsia/violeta/azul, las tipografías Unbounded/Mozilla Text/Caveat y el fondo aurora. Mejorá el ritmo visual y la jerarquía **sin dejar huecos en blanco**; sumá una sección de reseñas de clientas con estrellas y un bloque de Instagram."
2. "Diseñá las **tarjetas de categoría con imagen** y un **mega-menú** por categoría coherentes con el sistema."
3. "Proponé una **ficha de producto** premium con zoom de imagen, guía de talles, cuotas y productos relacionados, fiel a la marca."
4. "Diseñá un **footer profesional** con políticas (envíos, cambios, FAQ) y logos de medios de pago, en el estilo cálido/artesanal de la marca."

## Capturas a adjuntar (referencia visual)
Desde `http://localhost:8765/`: **home** (`/`), **catálogo** (`/productos.html`) y **ficha** (`/producto.html?slug=...`). Adjuntá también `home-mockup.html` de esta carpeta.
