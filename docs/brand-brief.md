# Brand Brief — Clam Fashion
> Fase 0 (Brand Analyst). Fuente: Instagram @c.l.a.m_fashion + Google Maps + WhatsApp Business.
> Fecha: 2026-06-06. Estado: basado en datos públicos del perfil; refinar con catálogo real.

## 1. Identidad básica (confirmada)
- **Nombre:** C L A M Fashion (logo: "CLAM" en mayúsculas bold + "Fashion" en script).
- **Handle:** [@c.l.a.m_fashion](https://www.instagram.com/c.l.a.m_fashion/) — 77 publicaciones · 1.669 seguidores · 401 seguidos.
- **Bio textual:**
  - ✨ Indumentaria en Marcos Paz
  - ✨ Prendas con onda y calidad al mejor precio para toda la familia
  - 📍 Suipacha 1927. Marcos Paz, Buenos Aires, Argentina.
- **Local físico:** Suipacha 1927, Marcos Paz (PBA). Es tienda con local + venta online.
- **Canales:** Instagram (principal), WhatsApp Business con catálogo (+54 9 11 2234-0964), Google Maps.
- **Facebook:** no tiene.

## 2. Producto / rubro
Indumentaria unisex y para toda la familia, con un catálogo amplio (confirmado por fotos del local):
- **Indumentaria:** remeras estampadas (identidad local/pop: "Diego Maradona", "Argentina" retro a rayas, "To the Moon and back"), vestidos, tops, bodys, camisas, polleras, jeans, pantalones de vestir/sastre, buzos/hoodies, sweaters tejidos (animal print, rayas), camperas inflables.
- **Ropa de salir / "Nocturnos"** (línea para la noche).
- **Calzado:** botitas/zapatillas, crocs.
- **Accesorios y marroquinería:** carteras, billeteras, mochilas y bolsos (deportivos: Adidas, Jordan, Nike).
- **Blanco / hogar:** mantas y frazadas de polar.
- **Fajas / ropa moldeadora** e íntima.
- **Medias.**
- Posicionamiento: **buena onda + calidad + precio accesible**. No es premium/lujo: es moda accesible de barrio con estética actual.
- _Para el catálogo web, agrupar en categorías madre: Mujer · Hombre · Unisex · Calzado · Accesorios · Hogar · Fajas/Íntima. (Validar con el catálogo de WhatsApp.)_

## 3. Tono de voz
- **Cercano, divertido, informal rioplatense.** Usa humor en los reels (ej. caption "Clienta: 'Retira mi marido pero vos'").
- **Comunidad primero:** varias historias destacadas tituladas "Ustedes" = repost de clientas/testimonios. La clienta es protagonista.
- **Inclusivo y cálido:** emojis 💜🌈 recurrentes (aro multicolor en el logo) → diversidad, "para toda la familia".
- Aplicar en la web: textos en vos (Argentina), frescos, con guiños de humor, sin sonar corporativo.

## 4. Identidad visual (analizada del logo real)

### 4.1 El logo — construcción
Es un **logo circular tipo sello/badge** con tres capas concéntricas:
1. **Aro exterior:** anillo grueso con **degradado tipo atardecer/neón** que recorre amarillo → naranja → fucsia → violeta, con un **tramo negro** en la base izquierda. No es un arcoíris completo (no hay verde/azul): es un gradiente cálido-a-frío vibrante.
2. **Círculo interior blanco** con un **doble borde dibujado a mano** (trazo negro irregular, estilo estampa/sketch) que le da carácter artesanal y cercano (coherente con el tono de marca).
3. **Wordmark centrado:**
   - **"CLAM"** en sans-serif **bold, pesado y casi condensado**, mayúsculas, negro.
   - **"Fashion"** debajo en **script/manuscrita itálica** (tipo firma con pincel), negro.

Lectura de marca: lo vibrante y juvenil (el aro de color) conviven con lo simple y legible (centro blanco + tipografía negra). **El color vive en el contorno; el contenido es limpio.** Ese principio debe regir toda la web.

### 4.2 Paleta — eje UNISEX: fucsia · violeta · azul (definida por la marca)
**Concepto:** la identidad gira alrededor de **3 colores que representan lo unisex**: fucsia (femenino), azul (masculino) y violeta (la unión de ambos / lo neutro-inclusivo). Toda la web debe moverse **solo dentro de esta familia**, jugando con tonalidades más pastel, más claras o más oscuras, pero sin salirse de fucsia–violeta–azul.

**Color core:**
| Rol | Color | Hex |
|-----|-------|-----|
| Primario (unión / marca) | Violeta | `#8B2FC9` |
| Secundario | Fucsia | `#E0218A` |
| Terciario | Azul | `#2563EB` |

**Escalas (tonalidades dentro de la familia):**
| Tono | Fucsia | Violeta | Azul |
|------|--------|---------|------|
| Pastel (claro) | `#F7B8DC` | `#D9B8F0` | `#A9C7FB` |
| Base | `#E0218A` | `#8B2FC9` | `#2563EB` |
| Oscuro (profundo) | `#9D1361` | `#5A1A86` | `#1A3FA0` |

**Neutros (apoyo, fuera de la tríada solo para texto/fondos):**
| Rol | Hex |
|-----|-----|
| Tinta / texto | `#1A1430` (violeta casi negro, no negro puro → mantiene el mood) |
| Fondo claro | `#FBF7FD` (blanco con leve tinte violeta) |
| Gris UI | `#6B6480` |

**Gradiente de marca** (la firma unisex fucsia→violeta→azul) para CTAs, hovers y detalles:
```css
--clam-gradient: linear-gradient(135deg, #E0218A 0%, #8B2FC9 50%, #2563EB 100%);
```
> El violeta queda al centro a propósito: es el punto donde fucsia y azul se funden = el concepto unisex hecho color.

### 4.3 Tipografía sugerida (a confirmar en Fase 2)
- **Display / titulares** (rol "CLAM", bold condensado): **Anton**, **Archivo Black** o **Montserrat ExtraBold** — geométrica, pesada, con presencia.
- **Acento decorativo** (rol "Fashion", solo para toques de marca, no para texto corrido): **Pacifico**, **Caveat** o **Dancing Script**.
- **Cuerpo / UI:** **Inter** o **Poppins** — neutra, legible, moderna.
> Regla: el script se usa con cuentagotas (subtítulos de sección, "Fashion", firmas). Nunca en párrafos ni en precios.

### 4.4 Estilo gráfico y "do / don't"
- **Estética:** base clara (blanco con tinte violeta) + **toda la expresión de color dentro de la tríada fucsia/violeta/azul** (pastel, base u oscura según jerarquía). Toques "hechos a mano" (bordes irregulares, badges tipo sello) heredados del logo.
- **Imágenes:** fotos reales de producto y de clientas (no banco de imágenes frío); admitir video/reels.
- ✅ Usar el `--clam-gradient` como acento/contorno y en CTAs; pasteles para fondos de sección; tonos oscuros para texto y profundidad; mucho aire; tipografía display fuerte.
- ❌ **No introducir colores fuera de la tríada** (nada de naranja/amarillo/verde como en el aro del logo: en la web la familia es fucsia–violeta–azul). No usar el gradiente como fondo de página completo. No usar el script para texto largo ni precios.

> Nota: el aro del logo tiene tonos cálidos (amarillo/naranja), pero **la paleta de la web se define unisex fucsia–violeta–azul por decisión de marca**. Al rediseñar/adaptar el logo, migrar su aro a esta tríada para coherencia.

## 5. Buyer personas
1. **Sofía, 24 — la que sigue la moda.** Vive en Marcos Paz/zona oeste GBA. Busca tops, bodys y prendas de salir a buen precio. Compra por Instagram/WhatsApp, paga con Mercado Pago, valora ver fotos reales y stock de talles.
2. **Carla, 38 — mamá que viste a toda la familia.** Compra para ella, su pareja y sus hijos. Le importa precio, calidad y practicidad (envío o retiro en el local). Confía en los testimonios de otras clientas.
3. **Lucas, 21 — fan de las remeras con identidad.** Quiere remeras estampadas (Maradona, Argentina, frases). Unisex, estética urbana/pop. Decide rápido si el precio y el diseño le cierran.

## 6. Insights accionables (para diseño y producto de la web)
1. **La clienta es la protagonista** → la web necesita una sección de testimonios/"Ustedes" (reseñas con foto) bien visible. Es el mayor activo de confianza de la marca.
2. **Identidad local fuerte** (Marcos Paz, Maradona, Argentina) → reforzar pertenencia: mención del local físico, mapa, "retiro en tienda" además de envío nacional.
3. **Catálogo por categorías claras** que ya usa la marca: Remeras, Vestidos, Bodys, Tops, Medias, Nocturnos, Accesorios → usar estas mismas categorías como filtros del catálogo.
4. **Precio accesible es el gancho** → mostrar precios visibles siempre, destacar ofertas/combos "para toda la familia"; no esconder valores tras "consultar".
5. **WhatsApp es central en su venta** → además del checkout con Mercado Pago, incluir botón flotante de WhatsApp y opción "consultar por WhatsApp" en cada ficha (el público ya compra así).
6. **Contenido en video (reels)** → la home debería soportar video/reels embebidos; la marca comunica con movimiento y humor, no con fotos de estudio frías.

## 6.bis Identidad del local físico (analizada — 14 fotos)
Tienda en Suipacha 1927, Marcos Paz. Local de barrio con identidad cálida y artesanal.

### Logo físico real (IMPORTANTE)
- Cartel de pared y cartel circular: **"CLAM" fucsia/rosa con relieve + "Fashion" en script rosa sobre fondo NEGRO.** El color de marca dominante en el mundo físico es **fucsia + negro** (no el aro cálido del avatar de IG).
- Existe también un **sticker/sello circular con degradado violeta→fucsia** (en cajas/packaging) → ya valida la dirección unisex fucsia–violeta(–azul).
- **Conclusión:** la web debe usar **fucsia como color insignia + negro para el wordmark**, con violeta y azul como la familia que lo vuelve unisex. Logo recomendado: wordmark "CLAM Fashion" fucsia/negro (estilo cartel real), sobre badge.

### Fachada
- Casa baja pintada de **rosa pastel**, dos vidrieras grandes con rejas romboidales negras, vereda de cemento, banderines de arpillera con corazones, vibe de barrio. Sencilla, acogedora, reconocible.

### Interior y ambientación (define el TONO visual de la web)
- **Paredes:** rosa pastel + sectores de cemento/gris. **Piso:** porcelanato/mármol blanco.
- **Mobiliario:** percheros metálicos, estantes de madera, mostrador de vidrio, **pufs capitoné rosa pastel**, maniquíes negros, muro de pasto sintético verde.
- **Decoración artesanal/DIY:** corazones rojos glitter, **atrapasueños de macramé**, rosas artificiales, guirnaldas de luces, plantas.
- **Toque argentino/personal:** mate sobre el mostrador, cuaderno "YO ♥ ARG", stickers.
- **Probador** con cortina negra. Atención personal y cercana.

### Cómo suma a la web
1. **Tono cálido y humano, no frío:** la UI debe sentirse cercana y artesanal (detalles hechos a mano, corazones/badges tipo sello, calidez), NO un e-commerce minimalista genérico.
2. **Sección "Nuestro local / Nosotros"** con fotos reales de fachada e interior → genera confianza (tienda física real) y refuerza el retiro en el local.
3. **Identidad local argentina** como diferencial (mate, Marcos Paz, "YO ♥ ARG").
4. **Fotos reales** de producto y ambiente como recurso visual principal (ya tienen banco propio de imágenes).
5. **Pastel rosa/violeta** de fondo de secciones encaja con la ambientación real del local.

## 7. Pendientes a validar (Fase siguiente)
- Logo en alta resolución y hex exactos de la paleta.
- Rango de precios real y productos del catálogo de WhatsApp.
- Si hace envíos a todo el país o solo zona + retiro en local.
- Talles disponibles (para el modelo de `product_variants`).
