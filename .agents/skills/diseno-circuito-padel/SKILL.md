---
name: diseno-circuito-padel
description: Sistema visual "Club de Cancha Zona Sur" para Circuito de Menores de Pádel (basado en Sóller Tennis Club + logo.png). Usala siempre antes de crear, maquetar o revisar pantallas, componentes, estilos o previews del frontend.
---

# Diseño — Circuito de Menores de Pádel (Zona Sur)

Esta skill define la identidad visual y las reglas de UI obligatorias para todas las pantallas de `circuitomenores-front`. Antes de implementar o modificar cualquier vista, consultar la especificación completa en `notas/reglas-y-diseno.md`.

## 1. Estética y Principios Rectores

- **Identidad:** "Club de Cancha Zona Sur" — cálido, editorial, deportivo y legible al sol en celular.
- **Anti-AI Slop:**
  - Prohibido el dark mode genérico (`slate-950`), los gradientes violetas/azules, el glassmorphism y las sombras difusas pesadas.
  - Usar superficies sólidas cálidas y bordes reales de `1px`.
  - Reservar los bloques oscuros únicamente para puntos focales intencionales (Hero de etapa, Resumen total de caja, Modal del PIN de 6 dígitos, Sidebar desktop).

## 2. Tokens de Color (Tailwind v4 `@theme`)

- **Superficies:** `crema` (`#F6F4EC` fondo general), `papel` (`#FFFFFF` tarjetas e inputs), `arena` (`#ECE8DC` chips inactivos y cabeceras de tabla), `borde` (`#DFDACB` borde cálido `1px`).
- **Primarios / Tinta:** `bosque` (`#132219`), `bosque-suave` (`#243B2D`), `tinta-suave` (`#55635A`).
- **Marca (`logo.png`):** `lima` (`#A8E048`), `lima-brillo` (`#B8EC5A`), `lima-suave` (`#EAF6D3`).
- **Secundarios y Semántica:** `terracota` (`#C85A32` / `#FBECE6`), `cancha` (`#1E4FD6` / `#E8EFFD` para parejas mixtas), `saldado` (`#1B6B3A` / `#E3F5EA`), `alerta` (`#B45309` / `#FEF3C7`), `peligro` (`#C23B2B` / `#FDECEB`).

### Reglas de contraste al sol
1. Sobre fondo `lima` (`#A8E048`), usar **siempre** texto `bosque` (`#132219`). Nunca blanco.
2. Usar texto `lima` (`#A8E048`) **únicamente** sobre fondo `bosque` (`#132219`).

## 3. Tipografía, Logo y Ergonomía Mobile-First

- **Display (`--font-display`):** `Fraunces` (o `Barlow Condensed` si se configura la variante deportiva condensada) para títulos de pantalla, nombres de etapa y encabezados editoriales.
- **UI (`--font-sans`):** `Plus Jakarta Sans` para formularios, tablas, botones y labels.
- **Números:** usar `tabular-nums` en montos ARS (`$ 15.000`), contadores y el PIN de 6 dígitos.
- **Touch & Accesibilidad:**
  - Controles interactivos (botones, inputs, tabs) con altura mínima `min-h-11` (`44px`).
  - Inputs con `text-base` (`16px`) para evitar zoom en iOS; ningún texto debajo de `text-xs` (`12px`).
  - Mobile `< md:`: Bottom Nav fija (`pb-24` en el contenido). Desktop `>= md:`: Sidebar `240px` + contenedor `max-w-5xl`.
- **Logo (`/logo.png`):** renderizar dentro de un contenedor circular (`rounded-full overflow-hidden`) con leve zoom (`scale-[1.18] object-cover`) para enmascarar el fondo blanco cuadrado exterior.

## 4. Patrones Clave de Pantalla

- **Inicio Público (`/` y `/etapas/:etapaId`):** portada accesible sin autenticación para familias y jugadores. Header con sello circular del logo + botón **"Ingresar"** (o **"Mi Panel"** si hay sesión), selector de etapa y chips de categoría, más pestañas **`Parejas`**, **`Sábado · Zonas`** (tabla en `tabular-nums` y últimos resultados) y **`Domingo · Llaves`** (con estado bloqueado limpio mientras la organización no publique las llaves, o tarjetas de cruces mobile sin scroll horizontal roto cuando estén publicadas).
- **Login:** tarjeta limpia sobre `crema`, sello del logo protagonista arriba, inputs altos de `16px`, botón primario `bosque`, alerta `peligro-suave` para errores `ProblemDetails` o sesión expirada.
- **Listado de Etapas (`Profesor`):** si `etapa.organizadorId === miUsuarioId`, mostrar badge destacado **`Organizar`** (`bg-lima text-bosque`) con acceso directo al panel Organizador de esa etapa.
- **Parejas (Propias y Mixtas):** identificar claramente las parejas mixtas con badge `cancha` (`Mixta · Otra escuelita`). Para jugadores ajenos (`dni: null`, `fechaNacimiento: null`), jamás imprimir `"null"` ni permitir edición.
- **Módulo de Caja (Organizador):** cabecera resumen en `bosque` con cifras en `lima` y blanco, semáforo por escuelita (`Saldado` / `Parcial` / `Pendiente`), soporte explícito para **pagos mixtos** (`Efectivo` + `Transferencia` en la misma carga) y anulación con confirmación.
- **Modal PIN de 6 dígitos (única vez):** bloque oscuro `bosque`, dígitos gigantes `tabular-nums` en `lima` (`4 8 2 · 9 1 0`), botón grande de copiar y aviso claro de visualización única.

## 5. Convenciones Técnicas

- Nombres cortos en español + sufijo técnico (`*Page.tsx`, `*Modal.tsx`, `*Card.tsx`, `*Api.ts`, `*Dto.ts`).
- Enviar enums como números enteros en requests y mapear los strings de respuesta a etiquetas legibles en español.
- Mostrar errores del backend (`{ status, title, detail }`) usando `ApiError` y un banner inline consistente priorizando `detail`.
