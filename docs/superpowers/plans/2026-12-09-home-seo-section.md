# Portada con H1, funciones y datos estructurados: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que la portada diga "estantería virtual" en el H1, explique las cuatro funciones con subtítulos, tenga
JSON-LD de aplicación web gratuita y deje de prometer "otros lectores".

**Architecture:** El JSON-LD lo arma una función pura en `src/lib/seo.ts`; la sección de funciones es un organismo
nuevo (`HomeFeatures`) que la portada pone debajo del hero. Textos exactos en el spec.

**Tech Stack:** Next.js 16 (App Router, Server Components), Tailwind v4, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-09-home-seo-section-design.md`

## Global Constraints

- Los textos son los del spec, palabra por palabra.
- Mobile-first de 320 a 1920 px, sin scroll horizontal, áreas táctiles de 44 px; solo tokens de la paleta.
- Texto largo sobre tarjeta sólida (`bg-card`), no sobre el fondo animado.
- Tras los cambios de estilos, `responsive-reviewer` hasta APROBADO.
- Commits convencionales, uno por componente, sin línea Co-Authored-By.

## Review Focus

- El JSON-LD escapa `<` (lo exige la guía de Next): test con una descripción que contenga `<`.
- La portada no dice "otros lectores" en ninguna parte (hero, descripción, `/registro`).
- La línea "Bienvenid(o/a) a Libtual" no es un encabezado: el único H1 es el de la estantería virtual.
- En 320 px los cuatro bloques y el botón caben sin desbordar.
- En oscuro, la tarjeta y el texto mantienen contraste 4.5:1.

---

### Task 1: JSON-LD y descripciones

**Files:**
- Modify: `src/lib/seo.ts`, `src/lib/seo.test.ts`, `src/app/registro/page.tsx`

**Interfaces:**
- Produces: `homeJsonLd(description?: string): string` (JSON ya escapado, listo para `dangerouslySetInnerHTML`).

- [ ] **Step 1: tests en `seo.test.ts`:** `homeJsonLd()` parseado tiene `@graph` con un `WebSite` (`name` "Libtual",
  `url` `SITE_URL`, `inLanguage` "es") y un `WebApplication` (`applicationCategory` "LifestyleApplication",
  `operatingSystem` "Web", `isAccessibleForFree` true, `offers` `{ "@type": "Offer", price: "0", priceCurrency: "COP" }`,
  `description` `HOME_DESCRIPTION`); `homeJsonLd("a </script> b")` no contiene `<` y al parsearlo devuelve la
  descripción original; `HOME_DESCRIPTION` no contiene "otros lectores".
- [ ] **Step 2:** `npx vitest run src/lib/seo.test.ts` → FAIL (`homeJsonLd` no existe y la descripción vieja).
- [ ] **Step 3:** implementar `homeJsonLd`, cambiar `HOME_DESCRIPTION` y la descripción de `/registro` al texto del spec.
- [ ] **Step 4:** `npx vitest run src/lib/seo.test.ts` → PASS.
- [ ] **Step 5:** commit `feat(seo): describe Libtual as a free web app in structured data`.

### Task 2: sección de funciones

**Files:**
- Create: `src/components/organisms/HomeFeatures.tsx`, `src/components/organisms/HomeFeatures.test.tsx`

**Interfaces:**
- Produces: `HomeFeatures(): JSX.Element` (sin props).

- [ ] **Step 1: test:** un H2 "Qué puedes hacer en tu estantería virtual"; cuatro H3 con los títulos del spec en orden;
  el texto de cierre; un enlace "Crear mi estantería" con `href="/registro"`.
- [ ] **Step 2:** `npx vitest run src/components/organisms/HomeFeatures.test.tsx` → FAIL (no existe).
- [ ] **Step 3:** implementar con los textos del spec: `<section>` sobre `bg-card` redondeada con sombra (como
  `LegalTemplate`), lista de una columna que pasa a dos desde `sm`, botón con `buttonClasses()`.
- [ ] **Step 4:** el test → PASS.
- [ ] **Step 5:** commit `feat(home-features): add the features section`.

### Task 3: portada

**Files:**
- Modify: `src/app/page.tsx`
- Create: `src/app/page.test.tsx`

**Interfaces:**
- Consumes: `homeJsonLd()` (Task 1), `HomeFeatures` (Task 2).

- [ ] **Step 1: test:** el único H1 es "Tu estantería virtual de libros leídos y por leer"; "Bienvenid" aparece fuera
  del H1; el párrafo del hero es el del spec; el texto de la página no contiene "otros lectores"; hay un
  `script[type="application/ld+json"]` cuyo contenido es `homeJsonLd()`; se muestra la sección de funciones.
- [ ] **Step 2:** `npx vitest run src/app/page.test.tsx` → FAIL.
- [ ] **Step 3:** cambiar el hero (línea pequeña con `RotatingText`, H1 y párrafo nuevos), agregar el `<script>` y
  `<HomeFeatures />` debajo del hero. El hero sigue ocupando la primera pantalla.
- [ ] **Step 4:** el test → PASS; `npx vitest run` completo, `npx tsc --noEmit`, `npx eslint src`, `npx next build`.
- [ ] **Step 5:** `responsive-reviewer` sobre `/` hasta APROBADO; corregir lo que reporte.
- [ ] **Step 6:** commit `feat(home): put the virtual bookshelf in the heading and show the features`, más
  `docs(changelog)` con la línea en "Sin publicar" → Cambiado, y el spec y este plan en `docs:`.
