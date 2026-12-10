# Portada con flecha, parallax y detención: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Una flecha bajo el hero que invita a bajar; al bajar, parallax del hero a la tarjeta de funciones y detención
con la tarjeta centrada donde cabe.

**Architecture:** La portada marca sus piezas con atributos `data-home-scroll` (raíz), `data-parallax="hero"` y
`data-parallax="features"`; `globals.css` activa con ellos `scroll-snap` en `<html>` (vía `:has()`) y las animaciones
ligadas al scroll. Sin JavaScript.

**Tech Stack:** Next.js 16, Tailwind v4, CSS scroll snap y scroll-driven animations, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-09-home-scroll-design.md`

## Global Constraints

- Sin JavaScript nuevo ni dependencias.
- Con `prefers-reduced-motion: reduce`: sin rebote, sin parallax y sin desplazamiento suave; la detención se mantiene.
- Parallax solo dentro de `@supports (animation-timeline: view())`.
- Área táctil de la flecha ≥ 44 × 44 px; mobile-first de 320 a 1920 px; `responsive-reviewer` hasta APROBADO.
- Commits convencionales, uno por componente, sin línea Co-Authored-By.

## Review Focus

- El pie de página siempre se alcanza con la detención obligatoria (`mandatory`), también en pantallas bajas (1280×600).
- En celular (tarjeta más alta que la pantalla) se puede leer la tarjeta completa sin quedar atrapado.
- La detención solo aplica en la portada: otras páginas no cambian su scroll.
- Con "reducir movimiento" nada se anima.
- Con el zoom de 2xl la tarjeta queda centrada y el hero se desvanece por completo.

---

### Task 1: flecha y marcas en la portada

**Files:**
- Modify: `src/app/page.tsx`, `src/app/page.test.tsx`, `src/components/organisms/HomeFeatures.tsx`

**Interfaces:**
- Produces: atributos `data-home-scroll` (un elemento de la portada), `data-parallax="hero"` (el contenedor de la
  primera pantalla, con hero y flecha) y `data-parallax="features"` (la `<section>` de `HomeFeatures`).

- [ ] **Step 1: tests en `page.test.tsx`:** un enlace con nombre "Ver qué puedes hacer en Libtual" y `href="#funciones"`;
  existe `[data-home-scroll]`; `[data-parallax="hero"]` contiene el H1 y la flecha; `[data-parallax="features"]`
  contiene el H2 de funciones.
- [ ] **Step 2:** `npx vitest run src/app/page.test.tsx` → FAIL.
- [ ] **Step 3:** la primera pantalla pasa a ser un contenedor flex en columna con el alto mínimo actual: el hero
  ocupa el espacio (`flex-1`) y la flecha va al final, centrada, como `<a>` de 44 × 44 px con un SVG de flecha
  (`aria-hidden`) y `motion-safe:animate-bounce`. Agregar los atributos.
- [ ] **Step 4:** el test → PASS.
- [ ] **Step 5:** commit `feat(home): add the scroll-down arrow`.

### Task 2: detención y parallax

**Files:**
- Modify: `src/app/globals.css`, `src/components/organisms/Footer.tsx`

**Interfaces:**
- Consumes: los atributos de la Task 1.

- [ ] **Step 1:** en `globals.css`:
  - `html:has([data-home-scroll])` → `scroll-snap-type: y mandatory`; con `prefers-reduced-motion: no-preference`,
    además `scroll-behavior: smooth`.
  - `[data-parallax="hero"]` → `scroll-snap-align: start`; `[data-parallax="features"]` → `scroll-snap-align: center`.
  - En `@supports (animation-timeline: view())` y `prefers-reduced-motion: no-preference`: el hero con
    `animation-timeline: view()` y un keyframe que lo baja y lo lleva a `opacity: 0` mientras sale; la tarjeta con un
    keyframe que la sube desde más abajo y de `opacity: 0` a 1 mientras entra.
- [ ] **Step 2:** `Footer`: `snap-end` en el `<footer>` (sin efecto fuera de la portada, donde no hay `scroll-snap-type`).
- [ ] **Step 3:** en el navegador (dev server en :3000), 1024×768, 1280×600, 1920×1080 y 375×812: bajar una vez desde el
  inicio y medir que la tarjeta quede centrada (o arriba en 375), que el hero llegue a opacidad 0, que se alcance el pie
  y que otra página (`/terminos`) no tenga `scroll-snap-type`. Ajustar rangos y distancias del parallax hasta que se
  vea fluido.
- [ ] **Step 4:** `npx vitest run`, `npx tsc --noEmit`, `npx eslint src`, `npx next build` → todo pasa.
- [ ] **Step 5:** `responsive-reviewer` sobre `/` hasta APROBADO (incluida la emulación de reducir movimiento).
- [ ] **Step 6:** commits `feat(home): snap to the features and add the parallax`, `feat(footer): let the page snap to
  the footer`, y `docs:` con el spec y este plan, y la línea del CHANGELOG en `docs(changelog)`.
