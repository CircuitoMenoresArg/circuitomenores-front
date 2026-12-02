# Circuito de Menores de Pádel — Frontend

Aplicación web Mobile-First construida con **React**, **Vite**, **TypeScript** y **TailwindCSS**.

## Estructura

```text
├── .github/workflows/ci.yml # CI en GitHub Actions (lint, tests, build y Docker)
├── src/
│   ├── api/                 # Cliente HTTP hacia el backend .NET 8
│   ├── test/                # Configuración de Vitest + Testing Library
│   ├── types/               # Contratos TypeScript
│   ├── App.tsx              # Vista inicial
│   └── App.test.tsx         # Pruebas de componente
├── docker-compose.yml       # Contenedor Nginx para producción/local
├── Dockerfile               # Build multi-stage Node 22 + Nginx
└── nginx.conf               # Configuración SPA fallback
```

## Requisitos

- [Node.js](https://nodejs.org/) v20+ (recomendado v22 LTS o v24)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (opcional para correr en contenedor)

## Puesta en marcha

### Opción 1: Desarrollo local con Vite

1. Copiar variables de entorno:
   ```bash
   cp .env.example .env
   ```
2. Instalar dependencias y levantar el servidor de desarrollo:
   ```bash
   npm install
   npm run dev
   ```
3. Abrir `http://localhost:5173`.

### Opción 2: Con Docker (Nginx)

```bash
docker compose up --build
```

Abrir `http://localhost:3000` (asegurate de tener el backend corriendo en `http://localhost:5000`).

## Scripts útiles

- `npm run lint`: ejecuta ESLint.
- `npm test`: ejecuta las pruebas con Vitest.
- `npm run build`: verifica tipos TypeScript y genera el bundle en `dist/`.
