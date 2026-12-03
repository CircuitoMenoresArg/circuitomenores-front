# Reglas y Diseño — Circuito de Menores de Pádel (Hito 3+)

> **Concepto visual:** **"Club de Cancha Zona Sur"** — Fusión de estética editorial deportiva limpia (inspirada en *Sóller Tennis Club*) con la identidad real del sello verde lima de `logo.png`.  
> **Prioridad UX:** Legibilidad máxima en celular bajo el sol o reflectores nocturnos en clubes, operación ágil con una mano, y cero estética genérica de plantilla oscura.

---

## 1. Paleta de Colores ("Día de Cancha" — Light Mode de Alto Contraste)

Definida mediante tokens semánticos en `@theme` dentro de `src/index.css` (Tailwind CSS v4).

### Superficies y Bordes
| Token | Hex | Uso principal |
|---|---|---|
| `crema` | `#F6F4EC` | Fondo general de la aplicación (papel cálido / polvo claro). Descansa la vista y evita el encandilamiento del blanco puro. |
| `papel` | `#FFFFFF` | Fondo de tarjetas, inputs, modales y tablas de detalle. |
| `arena` | `#ECE8DC` | Chips inactivos, encabezados de tabla y separadores suaves de sección. |
| `borde` | `#DFDACB` | Bordes finos cálidos (`1px solid`), sin sombras pesadas. |

### Primarios y Tinta
| Token | Hex | Uso principal |
|---|---|---|
| `bosque` | `#132219` | Texto principal, botones primarios, cabeceras protagonistas (Hero de etapa, Resumen de caja, Modal de PIN). |
| `bosque-suave` | `#243B2D` | Estado `hover` / `active` sobre botones o bloques `bosque`. |
| `tinta-suave` | `#55635A` | Subtítulos, labels secundarios, metadatos y placeholders legibles. |

### Marca (extraído de `logo.png`)
| Token | Hex | Uso principal |
|---|---|---|
| `lima` | `#A8E048` | Acento principal del circuito: estado `InscripcionAbierta`, ítem activo de navegación, badge `Organizador`, énfasis sobre `bosque`. |
| `lima-brillo` | `#B8EC5A` | Hover de acciones lima sobre fondo `bosque`. |
| `lima-suave` | `#EAF6D3` | Fondo de pills y estados positivos suaves sobre `papel` / `crema`. |

### Secundario y Estados Semánticos
| Token | Hex | Uso principal |
|---|---|---|
| `terracota` | `#C85A32` | Secundario editorial (guiño Sóller): alertas cálidas, acento de etapas en curso o destacado editorial. |
| `terracota-suave` | `#FBECE6` | Fondo de badges/avisos cálidos. |
| `cancha` | `#1E4FD6` | Secundario deportivo (alfombra azul de pádel): **parejas mixtas** (compañero de otra escuelita) e info operativa. |
| `cancha-suave` | `#E8EFFD` | Fondo de badge `Mixta` / `Otra escuelita`. |
| `saldado` | `#1B6B3A` | Estado financiero **Saldado** / operación exitosa. |
| `saldado-suave` | `#E3F5EA` | Fondo de pill `Saldado`. |
| `alerta` | `#B45309` | Estado financiero **Pago parcial** / advertencia. |
| `alerta-suave` | `#FEF3C7` | Fondo de pill `Parcial`. |
| `peligro` | `#C23B2B` | Estado financiero **Pendiente / Deuda**, pago **Anulado**, errores de validación y acciones destructivas. |
| `peligro-suave` | `#FDECEB` | Fondo de banners de error `ProblemDetails` y alertas críticas. |

> **Nota de configuración:** El color secundario de apoyo (`terracota` vs `cancha`) queda parametrizado por token para poder ajustar su protagonismo en una sola línea sin tocar componentes.

### Reglas estrictas de contraste al sol (WCAG AA+)
1. **Sobre fondo `lima` (`#A8E048`), SIEMPRE texto `bosque` (`#132219`)** — nunca texto blanco ni gris claro (al sol desaparece).
2. **Texto `lima` (`#A8E048`) SOLO sobre fondo `bosque` (`#132219`)** — nunca sobre `crema` ni `papel`.
3. **Bordes reales antes que sombras:** usar `border border-borde` (`1px`) para delimitar tarjetas; evitar sombras borrosas difusas.

---

## 2. Tipografía y Formato de Números

- **Display (`--font-display`):** `Fraunces` (editorial onda Sóller para títulos de etapa, login y encabezados principales).
  - *Alternativa directa en 1 línea:* cambiar la variable `--font-display` a `Barlow Condensed` si se prefiere impronta puramente deportiva como la tipografía circular del logo.
- **Operativa / UI (`--font-sans`):** `Plus Jakarta Sans` para formularios, tablas, listados, botones y labels.
- **Números tabulares obligatorios (`tabular-nums`):**
  - Todos los montos en pesos ARS (`$ 15.000`, `$ 7.500`), contadores de parejas, DNIs y el **PIN de 6 dígitos** (`4 8 2 · 9 1 0`) deben usar `font-variant-numeric: tabular-nums` (clase `tabular-nums`) para alinear columnas y evitar saltos visuales.
- **Tamaños mínimos:**
  - Inputs siempre `text-base` (`16px`) para prevenir el auto-zoom automático de iOS Safari al enfocar un campo.
  - Texto auxiliar mínimo global: `text-xs` (`12px`). Nunca usar textos de `10px` o `11px` en pantallas de gestión.

---

## 3. Espaciados, Logo y Layout Mobile-First

### Ergonomía en cancha (Touch-First)
- **Área táctil mínima:** todo botón, tab, chip seleccionable e input debe medir al menos `44px` de alto (`min-h-11`).
- **Padding estándar:**
  - Contenedor de página mobile: `px-4 pt-4 pb-24` (el `pb-24` deja aire suficiente sobre la Bottom Nav fija y `env(safe-area-inset-bottom)`).
  - Tarjetas: `rounded-xl border border-borde bg-papel p-4`.
  - Separación entre tarjetas de lista: `gap-3`.

### Breakpoints y Shell de Navegación
- **Mobile (`< 768px`, `< md:`):**
  - Layout de 1 sola columna (`grid-cols-1`).
  - Header compacto superior con identidad del club / etapa actual y botón de salir/perfil.
  - **Bottom Nav fija** con máximo 3–4 accesos directos por rol.
- **Desktop (`>= 768px`, `md:`):**
  - **Sidebar fija de `240px`** a la izquierda (`bg-bosque text-crema` o `bg-papel border-r border-borde`) + área principal fluida centrada en `max-w-5xl` sobre `crema`.
  - Grids responsivos de 2 columnas en listados de etapas/jugadores/parejas (`md:grid-cols-2`).

### Tratamiento del Logo (`logo.png`)
- Al iniciar la implementación del Hito 3, mover `logo.png` de la raíz a `public/logo.png` (referenciado como `/logo.png`).
- Como la imagen actual tiene fondo blanco cuadrado por fuera del sello circular verde lima, renderizarlo **siempre** dentro de un contenedor circular prolijo con recorte suave hasta disponer de PNG transparente o SVG:
  - Ejemplo: `<div className="h-12 w-12 overflow-hidden rounded-full border-2 border-bosque bg-lima shrink-0"><img src="/logo.png" alt="Circuito de Menores de Pádel Zona Sur" className="h-full w-full scale-[1.18] object-cover" /></div>`.

---

## 4. Navegación por Roles y Protección de Rutas (`react-router-dom`)

### Rutas de la aplicación
- **En Hito 3 (`/` y `/login`):**
  - `/` — Redirige automáticamente según el estado de sesión y rol (`SuperAdmin` → `/admin/etapas`, `Profesor` → `/profe/etapas`, sin sesión → `/login`).
  - `/login` — Inicio de sesión (`POST /api/auth/login`). Si llega `?motivo=sesion-expirada`, muestra banner informativo claro. Tras autenticarse, redirige según rol: `SuperAdmin` → `/admin/etapas`, `Profesor` → `/profe/etapas`.
- **Hitos posteriores (Portada Pública `/` y `/etapas/:etapaId`):**
  - En un hito siguiente, `/` pasará a ser la **Portada Pública del Circuito** (accesible sin login para familias y jugadores) con acceso a **"Ingresar"** (`/login`) o **"Mi Panel"**, nómina pública de parejas, **Zonas (Sábado)** y **Llaves (Domingo)** condicionadas a publicación del admin/organizador.
- **Panel `SuperAdmin`:**
  - `/admin/etapas` — Alta de etapas, asignación de `OrganizadorId` y toggle `Publicada`.
  - `/admin/escuelitas` — Alta y edición (CRUD) de escuelitas.
  - `/admin/usuarios` — Alta de usuarios (`Profesor`) y activación/desactivación (`activo`).
  - Acceso completo a `/organizador/etapas/:etapaId` cuando necesite operar una etapa.
- **Panel `Profesor`:**
  - `/profe/etapas` — Listado de etapas. **Regla contextual:** si `etapa.organizadorId === usuario.id`, la tarjeta muestra el badge **`Organizar`** (fondo `lima`, texto `bosque`) y acceso directo a `/organizador/etapas/:etapaId`, sin obligar a cambiar manualmente de modo.
  - `/profe/jugadores` — Gestión de alumnos de su propia escuelita (alta y edición).
  - `/profe/etapas/:etapaId/inscripcion` — Inscripción de parejas propias y **mixtas** (buscador de compañero por nombre/escuelita, respetando privacidad) + listado de parejas inscriptas y baja si corresponde.
  - `/profe/etapas/:etapaId/cuenta` — Estado de cuenta de su escuelita en la etapa (`GET /api/etapas/{etapaId}/finanzas/mi-escuelita`).
- **Panel `Organizador` (contextual por etapa o `SuperAdmin`):**
  - `/organizador/etapas/:etapaId` — Shell de etapa con 3 pestañas limpias:
    1. **`Configuración`:** edición de precios por categoría y máquina de estados (`Borrador → InscripcionAbierta ↔ InscripcionCerrada → EnCurso → Finalizada`).
    2. **`Sedes y Jornadas`:** alta/edición de sedes y jornadas (`SabadoZonas`, `DomingoLlaves`), rotación de PIN y **Modal de PIN de 6 dígitos de visualización única** al crear sede o rotar PIN (bloque `bosque` con dígitos `lima` gigantes y botón de copiar; advertencia explícita de que no vuelve a mostrarse).
    3. **`Caja y Pagos`:** resumen financiero por escuelita, listado de pagos y carga/anulación de pagos totales, parciales y **mixtos** (`Efectivo` + `Transferencia`).

### Sesión JWT y Expiración (`401`)
1. Al iniciar la app, si existe token guardado en `localStorage`, hidratar el usuario real llamando a `GET /api/auth/me` antes de resolver rutas privadas.
2. Toda petición autenticada envía `Authorization: Bearer <token>`.
3. Si cualquier endpoint (distinto de `/api/auth/login`) responde `401 Unauthorized`, el cliente HTTP dispara el callback de sesión expirada: limpia token y estado de auth en memoria/storage y redirige a `/login?motivo=sesion-expirada`.

---

## 5. Contratos Backend, Privacidad y Manejo de `ProblemDetails`

### Regla de Enums (Request numérico vs Response string)
El backend espera **números enteros** en el JSON de los requests y devuelve **strings** en las responses:
- `RolUsuario`: `1 = SuperAdmin`, `2 = Profesor`
- `EstadoEtapa`: `1 = Borrador`, `2 = InscripcionAbierta`, `3 = InscripcionCerrada`, `4 = EnCurso`, `5 = Finalizada`
- `TipoJornada`: `1 = SabadoZonas`, `2 = DomingoLlaves`
- `MetodoPago`: `1 = Efectivo`, `2 = Transferencia`

Los DTOs y mappers deben centralizar estas constantes y etiquetas legibles en español (ej. `InscripcionAbierta` → `"Inscripción abierta"`, `SabadoZonas` → `"Sábado · Zonas"`).

### Privacidad en Jugadores Ajenos
- En `GET /api/jugadores?escuelitaId=&buscar=`, los alumnos de otra escuelita llegan con `dni: null` y `fechaNacimiento: null`.
- La UI **nunca** debe mostrar `"null"`, campos vacíos ni habilitar edición sobre esos jugadores: mostrar un badge `cancha` (`Otra escuelita · Solo lectura`) y solo los datos públicos permitidos (nombre, apellido, escuelita, categoría/género si aplica).

### Manejo estándar de errores RFC 7807 (`ProblemDetails`)
El backend devuelve errores con formato `{ status, title, detail }`.
1. **Clase central `ApiError`:**
   - Propiedades: `status: number`, `title: string`, `detail?: string`.
   - Helper `obtenerMensajeError(error)`: prioriza `detail`, luego `title`, y como último recurso un mensaje humano por defecto (nunca exponer stack traces ni objetos crudos).
2. **Política de respuesta en UI según código:**
   - **`401`:** cierre de sesión automático y redirección a `/login?motivo=sesion-expirada` (en `/login`, un `401` se muestra inline como `"Email o contraseña incorrectos"`).
   - **`403`:** mensaje de acceso denegado sin expulsar la sesión ni borrar el formulario.
   - **`400` / `404` / `409` / `422`:** alerta inline visible dentro del formulario o modal activo (fondo `peligro-suave`, borde `peligro`) mostrando `detail` tal como explica la regla de negocio del backend (ej. diferencia de edad, etapa cerrada, sede sin jornada).
   - **Error de red / API caída:** banner reintentable indicando problema de conexión con el servidor.

---

## 6. Convención de Nombres y Estructura de Carpetas

Idioma del dominio en español, nombres cortos y claros, combinados con sufijos técnicos estándar:

```text
src/
  api/
    clienteHttp.ts        # Fetch wrapper, JWT, manejo 401 y parser ProblemDetails (ApiError)
    authApi.ts
    categoriasApi.ts
    usuariosApi.ts
    escuelitasApi.ts
    etapasApi.ts
    sedesApi.ts
    jugadoresApi.ts
    parejasApi.ts
    finanzasApi.ts
  types/
    comunDto.ts           # ProblemDetailsDto, enums numéricos y strings
    authDto.ts
    categoriaDto.ts
    usuarioDto.ts
    escuelitaDto.ts
    etapaDto.ts
    sedeDto.ts
    jugadorDto.ts
    parejaDto.ts
    finanzasDto.ts
  auth/
    AuthContext.tsx       # Estado global de sesión + hidratación /api/auth/me
    RutaProtegida.tsx     # Guard por autenticación y rol
  components/
    LayoutAppShell.tsx    # Bottom Nav mobile + Sidebar desktop
    AlertaErrorBanner.tsx # Render estándar de ProblemDetails / ApiError
    EstadoBadge.tsx       # Badges de EstadoEtapa y estados financieros
    PinUnicoModal.tsx     # Modal tablero oscuro para mostrar PIN 6 dígitos una sola vez
    PagoMixtoModal.tsx    # Carga de pago total, parcial o mixto (Efectivo + Transferencia)
    ParejaCard.tsx
    EscuelitaSaldoCard.tsx
    TablaZonaCard.tsx     # Vista pública de posiciones/partidos de zona (Sábado)
    LlaveCruceCard.tsx    # Cruce eliminatorio mobile (Domingo, cuando esté publicado)
  pages/
    InicioPublicoPage.tsx
    LoginPage.tsx
    AdminEtapasPage.tsx
    AdminEscuelitasPage.tsx
    AdminUsuariosPage.tsx
    ProfeEtapasPage.tsx
    ProfeJugadoresPage.tsx
    ProfeInscripcionPage.tsx
    ProfeCuentaPage.tsx
    OrganizadorEtapaPage.tsx
  utils/
    formatoMoneda.ts      # Formateo ARS ($ 15.000) y fechas es-AR
```

- **Tests:** ubicados junto a su módulo o página (`*.test.tsx`, `*.test.ts`), cubriendo obligatoriamente con **Vitest + Testing Library**:
  1. Login (validación, envío, error `401` `ProblemDetails`, redirección por rol).
  2. Formularios de inscripción (parejas propias y mixtas, ocultamiento de DNI/fecha en ajenos).
  3. Resumen financiero y Módulo de Caja (estado de cuenta de escuelita, carga de pago mixto `Efectivo` + `Transferencia` y anulación).

---

## 7. Checklist Anti-AI Slop (Qué evitar siempre)

- **NO** usar fondos oscuros genéricos (`slate-950`, `#0f172a`) en pantallas operativas; el fondo base es `crema` (`#F6F4EC`).
- **NO** usar gradientes violetas, neones difusos, glassmorphism ni sombras drop-shadow pesadas.
- **NO** poner texto blanco sobre `lima` (`#A8E048`).
- **NO** mostrar botones chicos (`< 44px`), tablas horizontales apretadas en celular o textos menores a `12px`.
- **NO** inventar estados locales duplicados para reglas de negocio que ya valida el backend: mostrar siempre el `detail` de `ProblemDetails`.
