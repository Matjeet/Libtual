# Libtual

**Libtual es tu librería virtual.** Guarda los libros que leíste, los que estás leyendo y los que quieres leer, cada uno con su portada, tu comentario y tu cita favorita, en una habitación con estantería que decoras a tu gusto.

👉 Pruébala en **[libtual.com](https://libtual.com)**.

![Portada de Libtual](docs/images/portada.png)

## Qué puedes hacer

- **Crear tus libros** desde la bolsa de papel: título, autor, año, páginas, género, estado de lectura, colores y fuentes de la portada, un comentario y una cita.
- **Llenar tu estantería:** cada libro vuela a su lugar, con un lomo según sus páginas y un marcapáginas del color de su estado.
- **Abrir y editar** cualquier libro de la estantería.
- **Ordenar** los libros arrastrándolos, o con la pizarra por fecha y por género.
- **Decorar tu habitación** con cuadros del mercado de arte.
- **Elegir el tema** claro, oscuro o el del sistema.
- **Ingresar con tu correo o con Google,** y recuperar o cambiar tu contraseña con un código que llega a tu correo.

Las novedades de cada versión están en el [CHANGELOG](CHANGELOG.md).

## Stack

- [Next.js 16](https://nextjs.org) (App Router y Cache Components), React 19 y TypeScript.
- [Tailwind CSS 4](https://tailwindcss.com), con diseño mobile-first de 320 a 1920 px.
- [Supabase](https://supabase.com): cuentas, base de datos y archivos, conectado con `@supabase/ssr`.
- [Vitest](https://vitest.dev) y Testing Library para los tests.
- [Vercel](https://vercel.com) para el despliegue y Cloudflare para el dominio.

## Puesta en marcha

Necesitas **Node.js 26 o superior** y un proyecto de Supabase.

```bash
npm install
cp .env.example .env.local   # y completa las variables
npm run dev                  # http://localhost:3000
```

### Variables de entorno

| Variable | Para qué |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto de Supabase. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Clave pública (publishable) del proyecto. |
| `SUPABASE_SECRET_KEY` | Clave secreta del proyecto. Solo la usa el servidor, para crear las cuentas y revisar los códigos de confirmación del correo. |
| `EMAIL_API_KEY` | API key de [Resend](https://resend.com), el proveedor que envía los correos. |

Las de Supabase están en el panel del proyecto, en *Project Settings → API Keys*. Para enviar correos, el dominio `libtual.com` debe estar verificado en Resend. El ingreso con Google no usa variables propias: el client ID y el secret de Google van en Supabase (*Authentication → Providers → Google*), y la URL `/auth/callback` de cada entorno debe estar en *Authentication → URL Configuration → Redirect URLs*. Nunca subas `.env` ni `.env.local` al repositorio.

El esquema de la base de datos no forma parte de este repositorio.

## Scripts

```bash
npm run dev         # servidor de desarrollo
npm run build       # build de producción
npm run start       # servir el build
npm run lint        # ESLint
npm test            # tests (Vitest + Testing Library)
npm run test:watch  # tests en modo watch
```

## Estructura

Los componentes siguen **Atomic Design**:

```
src/
├── app/              # rutas de Next.js: portada, registro, ingreso, inicio, términos y privacidad
├── components/
│   ├── atoms/        # piezas básicas: Button, Input, Logo, BookSpine...
│   ├── molecules/    # combinaciones de átomos: FormField, DateField, CountrySelect...
│   ├── organisms/    # secciones completas: Header, Footer, Bookshelf, BookCreator...
│   └── templates/    # layouts de página: MainTemplate, AuthTemplate, RoomTemplate, LegalTemplate
├── lib/              # lógica compartida, validaciones y server actions
└── proxy.ts          # sesión de Supabase y redirecciones según haya sesión
```

Las reglas del proyecto (estados de carga con skeleton, mobile-first, revisión de responsive) están en [AGENTS.md](AGENTS.md).

## Flujo de trabajo

- **Ramas con Gitflow:**
  - `main`: lo que está en producción. Cada versión lleva su tag `vX.Y.Z`.
  - `develop`: integración de lo que viene en la siguiente versión.
  - `feature/*` y `fix/*`: salen de `develop` y vuelven a `develop`.
  - `release/X.Y.Z`: prepara una versión. Se mergea a `main` con su tag y de vuelta a `develop`.
  - `hotfix/*`: arreglos urgentes que salen de `main`.
- **Commits** con [Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/), un commit por componente completo.
- **Versiones** con [versionado semántico](https://semver.org/lang/es/). Antes de cada versión se revisan los términos y la privacidad contra los cambios, y se actualiza el [CHANGELOG](CHANGELOG.md).

## Despliegue

Libtual se despliega en **Vercel**, y lo que llega a `main` se publica en [libtual.com](https://libtual.com). Las variables de entorno de producción se configuran en el panel de Vercel.

## Licencia

Todos los derechos reservados. El código se puede ver, pero no se puede copiar, modificar, distribuir ni usar en otros proyectos sin autorización. El proyecto no acepta contribuciones externas. Los detalles están en [LICENSE](LICENSE).
