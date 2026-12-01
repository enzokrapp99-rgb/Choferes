# Control de Choferes (PWA)
`npm install && npm run dev` · `npm run build`
Deploy: subir a GitHub, Settings → Pages → Source: **GitHub Actions**; cada push a `main` publica (`.github/workflows/deploy.yml`).
Clientes: `src/data/clientes.json` (547). Los cambios hechos en la app viven en localStorage; usá Config → Exportar JSON para compartirlos.
