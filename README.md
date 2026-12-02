# SIGCH v1.0 — Sistema Integral de Gestión y Control de Horas (CCT 329/2000)

Aplicación web full-stack (PWA instalable en móvil y escritorio) para trabajadores comprendidos en el **Convenio Colectivo de Trabajo N.º 329/2000 — Rama Servicios Rápidos (FTPSRCHPyA)** (incluyendo categorías de **McDonald's**: *Empleado Principal / Principiante*, *Empleado A* y *Empleado B*). Permite registrar jornadas diarias (manuales o extraídas de planillas PDF con Gemini), controlar horas extras solicitadas antes/después con registro del gerente autorizante, visualizar gráficos interactivos y emitir **pre-recibos espejo quincenales/mensuales** con conciliación exacta contra el recibo oficial y exportación a PDF.

---

## 1. Cobertura de requisitos funcionales

| Módulo | Requisitos cubiertos | Rutas principales |
| --- | --- | --- |
| **Autenticación y Seguridad** | RF-U1 a RF-U3 (JWT `HttpOnly`, `bcrypt`, cambio de clave, RBAC Admin/Trabajador, bloqueo de datos entre usuarios) | `/login`, `/api/auth/*` |
| **Gestión de Usuarios y Auditoría** | RF-U4, RF-U5, Regla 6.1.7 (CRUD usuarios, reset con clave temporal única, auditoría inmutable Antes/Después) | `/usuarios`, `/usuarios/auditoria`, `/api/usuarios/*`, `/api/auditoria` |
| **Perfil Laboral** | RF-P1 a RF-P3 (nombre en planilla, alias, CUIL mód. 11, selector rápido McDonald's, cálculo vivo de antigüedad Art. 51) | `/perfil`, `/api/perfil` |
| **Jornadas y Extras con Gerente** | RF-J1 a RF-J5 (CRUD jornadas 24h `HH:mm`, cruce de medianoche, clasificación automática nocturna/feriado/adicionales, `extrasAntesMin`, `extrasDespuesMin`, `gerenteAutoriza`, bloqueo por período cerrado) | `/jornadas`, `/api/jornadas/*` |
| **Importación de Planillas PDF (IA)** | RF-H1 a RF-H5 (campo explícito de persona a buscar en el PDF, Gemini `gemini-2.5-flash` server-side con 3 reintentos + Zod, recuperación de nombres detectados en `422`, borrador editable 24h con extras/gerente, confirmación atómica) | `/jornadas/importar`, `/jornadas/importar/[id]`, `/api/jornadas/importar`, `/api/importaciones/[id]/*` |
| **Liquidaciones y Pre-Recibo Espejo** | RF-L1 a RF-L9 (simulador en vivo, emisión de borrador, cierre con snapshot inmutable, anulación con motivo, conciliación contra neto oficial, PDF `@react-pdf/renderer` con marca de agua y Anexo de Horas Extras y Gerentes) | `/liquidaciones`, `/liquidaciones/simulador`, `/liquidaciones/[id]`, `/api/liquidaciones/*` |
| **Convenio y Escalas Salariales** | RF-E1 a RF-E6 (escala vigente, historial de versiones, alta manual, importación PDF con comparativa *Antes vs. Después*, inmutabilidad de escalas en uso) | `/convenio`, `/convenio/versiones`, `/convenio/importar`, `/api/escalas/*` |
| **Feriados y Día del Gremio** | RF-F1 a RF-F3 (calendario anual, Día del Gremio automático 4.º domingo de agosto Art. 32, reclasificación transaccional de jornadas abiertas) | `/feriados`, `/api/feriados/*` |
| **Tablero Interactivo y Alertas** | RF-T1 a RF-T3, RF-A1 (gráfico diario apilado Chart.js con divisor Q1/Q2 y lista accesible, resumen anual 12 meses, panel/bottom-sheet diario, alertas en vivo) | `/`, `/api/tablero` |
| **PWA Móvil y Descarga de Ícono** | Manifest nativo, Service Worker con respaldo `/offline`, navegación inferior táctil en celular, modal de instalación y descarga de ícono oficial | `/offline`, `/manifest.webmanifest`, `/icons/*` |

---

## 2. Arquitectura y reglas del dominio CCT 329/2000

```text
app/
  (auth)/login/                 → Portada editorial animada + inicio de sesión
  (app)/                        → Shell autenticado (topbar, sidebar PC, barra inferior móvil, alertas)
    page.tsx                    → Tablero mensual interactivo
    perfil/                     → Perfil laboral + categoría McDonald's + cambio de contraseña
    jornadas/                   → CRUD jornadas + /importar + /importar/[id]
    liquidaciones/              → Listado + /simulador + /[id] (vista espejo + conciliación + PDF)
    convenio/                   → Escala vigente + /versiones + /versiones/[id] + /importar + /importar/[id]
    feriados/                   → Calendario anual + Día del Gremio automático
    usuarios/                   → Gestión de usuarios + /auditoria (solo Admin)
  api/                          → 40 operaciones REST con envelope único { data } / { error }
components/
  ui/                           → Primitivas de maquetación, Framer Motion, shadcn/ui editorial
  compartidos/                  → SelectorCategoriaMc, ModalInstalarApp, Estados, EncabezadoPagina
  tablero/, jornadas/, liquidaciones/, convenio/, feriados/, usuarios/, perfil/
lib/
  db/                           → Drizzle ORM + libSQL/SQLite (10 tablas + migraciones automáticas)
  dominio/                      → Motor puro de liquidación, clasificador de jornadas, antigüedad y feriados
  esquemas/                     → Validaciones Zod estrictas
  ia/                           → Adaptador Gemini server-side (nunca expone GEMINI_API_KEY al cliente)
  servicios/                    → 12 servicios con transacciones atómicas y auditoría
  http/                         → JWT HttpOnly + wrapper uniforme de rutas API
  acciones/                     → Server Actions + revalidatePath
scripts/                        → migrate.ts, seed.ts, reset-db.ts, generar-pdf-ejemplo.ts
tests/                          → 4 suites Vitest (23 tests, conciliación $ 0,00 contra recibos reales)
```

### Reglas salariales implementadas (aritmética exacta en centavos enteros)
- **Redondeo contable**: `roundHalfUp` sobre enteros (centavos para importes, centésimas para horas `Math.round(minutos * 100 / 60)`, puntos básicos para porcentajes donde `1333 = 13,33 %`).
- **Jornada nocturna**: franja `21:00–06:00` con soporte de cruce de medianoche (valor hora nocturno + no remunerativo nocturno).
- **Feriados y Día del Gremio (Art. 32)**: recargo del **+150 %** sobre minutos efectivamente trabajados dentro de la fecha feriada; incluye automáticamente el **4.º domingo de agosto** (*Día del Trabajador Pastelero*).
- **Horas adicionales / extras**: calculadas desde `extrasAntesMin` + `extrasDespuesMin` (o exceso sobre jornada programada), con recargo al **50 %** en días hábiles/sábados y **100 %** en domingos o feriados, documentando al gerente autorizante en el Anexo del pre-recibo.
- **Presentismo (Art. 50)**: **14 %** liquidado en 2.ª quincena (sobre base remunerativa de Q1 + Q2) o mensual, salvo ausencia (justificada o injustificada) o jornada incumplida (`< 4 h`), exceptuando licencia anual.
- **Antigüedad (Art. 51)**: **1 % por año** a partir de los 2 años cumplidos.
- **Retenciones legales**: Jubilación 11 %, Ley 19.032 3 %, Obra Social 3 % (con mínimo base mensual proporcional por Art. 92 ter LCT), Cuota Sindical 2 %, Mutual 1,5 %, Seguro de Vida y Sepelio (cuota fija).

---

## 3. Instalación y ejecución local

### Requisitos previos
- **Node.js 22+** (verificado en Node 24)
- **pnpm 10+** (verificado en pnpm 12)

### Pasos
```bash
pnpm install
cp .env.example .env
pnpm run db:migrate
pnpm run db:seed
pnpm dev
```

Abrí `http://localhost:3000`.

### Scripts disponibles
- `pnpm dev` — Servidor de desarrollo Next.js
- `pnpm run db:migrate` — Aplica migraciones SQL de Drizzle en `./data/sigch.db` (o Turso remoto)
- `pnpm run db:seed` — Carga idempotente de escalas Oct/Nov 2026, feriados 2025–2027, usuarios demo y jornadas reales de octubre/noviembre 2026
- `pnpm run db:reset` — Reinicia la base local y vuelve a migrar y sembrar
- `pnpm run pdf:ejemplo` — Genera `./ejemplos/horarios-ejemplo-sigch.pdf` para pruebas de importación
- `pnpm lint` — ESLint
- `pnpm typecheck` — `tsc --noEmit` (estricto, sin `any`)
- `pnpm test` — 4 suites Vitest (23 tests)
- `pnpm build` — Build de producción Next.js

---

## 4. Variables de entorno y credenciales de prueba

| Variable | Obligatoria | Descripción |
| --- | --- | --- |
| `DATABASE_URL` | Sí | `file:./data/sigch.db` en local o `libsql://...turso.io` en producción |
| `DATABASE_AUTH_TOKEN` | Solo Turso | Token de autenticación de Turso (vacío en local) |
| `JWT_SECRET` | Sí | Clave secreta (>= 32 caracteres) para firmar sesiones `HttpOnly` |
| `GEMINI_API_KEY` | Opcional | Clave de Google AI Studio (solo servidor). Si está vacía, la app compila y funciona normalmente devolviendo `503 IA_NO_CONFIGURADA` con respaldo manual |
| `GEMINI_MODEL` | Opcional | Por defecto `gemini-2.5-flash` |
| `NEXT_PUBLIC_APP_URL` | Opcional | URL pública base (ej. `http://localhost:3000`) |

### Credenciales sembradas (`pnpm run db:seed`)
- **Administrador**: `admin@sigch.test` / `Admin1234!`
- **Trabajador demo (recibos reales Oct/Nov 2026)**: `trabajador@sigch.test` / `Trabajador1234!`

---

## 5. Despliegue gratuito en Turso + Vercel

1. **Crear base en Turso** (plan gratuito):
   ```bash
   turso db create sigch-prod
   turso db show sigch-prod --url
   turso db tokens create sigch-prod
   ```
2. **Aplicar migraciones y seed remoto** (desde local con las variables de Turso):
   ```bash
   DATABASE_URL="libsql://sigch-prod-....turso.io" DATABASE_AUTH_TOKEN="..." pnpm run db:migrate
   DATABASE_URL="libsql://sigch-prod-....turso.io" DATABASE_AUTH_TOKEN="..." pnpm run db:seed
   ```
3. **Importar el repositorio en Vercel**:
   - Framework Preset: `Next.js`
   - Configurar en *Environment Variables*: `DATABASE_URL`, `DATABASE_AUTH_TOKEN`, `JWT_SECRET`, `NEXT_PUBLIC_APP_URL` y opcionalmente `GEMINI_API_KEY`.
   - Desplegar (`pnpm build` + funciones Node.js).

---

## 6. Guion de defensa (10 minutos)

1. **Minuto 0–2 — Contexto y portada editorial (`/login`)**: mostrar la estética editorial dark-teal + ámbar con animaciones Framer Motion, entrar como trabajador demo (`trabajador@sigch.test`) y abrir el modal **Instalar App / Descargar Ícono**.
2. **Minuto 2–4 — Tablero mensual y categoría McDonald's (`/`)**: recorrer el selector rápido de categoría (*Empleado Principal*, *Empleado A*, *Empleado B*), mostrar el gráfico diario interactivo con corte de quincena Q1/Q2 y hacer clic en un día para abrir el panel lateral/bottom-sheet.
3. **Minuto 4–6 — Jornadas, horas extras con gerente e importación PDF (`/jornadas` y `/jornadas/importar`)**: crear o editar una jornada en formato 24h agregando minutos *Entré antes / Me quedé después* y el *Gerente que lo pidió*; mostrar la clasificación en vivo y el flujo de importación de planilla PDF con campo de persona a buscar.
4. **Minuto 6–8 — Pre-recibo espejo, conciliación exacta y PDF (`/liquidaciones`)**: abrir las liquidaciones cerradas de octubre 2026 mostrando conciliación exacta **`$ 0,00`** (`$ 289.219,00` en Q1 y `$ 95.892,00` en Q2), alternar *Ver todos los conceptos*, mostrar el **Anexo de Horas Extras y Gerentes** y descargar el PDF generado en servidor.
5. **Minuto 8–10 — Convenio, Feriados y Auditoría (Admin)**: iniciar sesión como `admin@sigch.test`, mostrar el historial de escalas CCT 329/2000 (Oct → Nov +7,40 %), el calendario de feriados con Día del Gremio automático y reclasificación transaccional, y la auditoría inmutable Antes/Después en `/usuarios/auditoria`.

---

## 7. Decisiones de diseño

- **Middleware (`middleware.ts`) en Next.js 15**: el proyecto utiliza Next.js `15.5.x`, cuya convención soportada es `middleware.ts` en la raíz (en lugar de `proxy.ts` de Next.js 16). La protección de rutas y redirección de sesión se implementa en `middleware.ts` con verificación de JWT usando `jose` compatible con Edge Runtime, reforzada siempre en cada Server Component y Route Handler del servidor.
- **Inputs horarios en formato 24h (`HH:mm`)**: en lugar de `<input type="time">` nativo (que en Chrome sobre Windows en inglés muestra formato 12h AM/PM y recorta el indicador AM/PM en celdas compactas), todos los formularios y tablas de revisión utilizan campos `24h` (`inputMode="numeric"`, `HH:mm`) validados estrictamente para eliminar ambigüedades entre turno tarde y madrugada.
- **Base de Antigüedad (Art. 51) y Obra Social (Art. 92 ter)**: el motor implementa la parametrización calibrada contra recibos reales del sector (conciliación `$ 0,00` en las dos quincenas de octubre 2026 verificada por la suite `tests/motor-liquidacion-conciliacion.test.ts`), preservando la base mínima de obra social en `escala_filas.base_obra_social_mensual` y dejando explícitos los parámetros en cada versión de escala.
- **Extras solicitadas por gerente**: se incorporaron `extras_antes_min`, `extras_despues_min` y `gerente_autoriza` directamente en `jornadas`, integrándose tanto al cálculo de franja real y recargos adicionales como al **Anexo de Horas Extras y Gerentes Autorizantes** del pre-recibo web y PDF.
- **Identidad visual y animaciones**: se trasladó fielmente la dirección estética editorial aprobada (`#0f1719` / `#1a2629`, acentos ámbar `#e0b063`, bloques arquitectónicos blancos `#f7f7f4`, `Cormorant Garamond` + `Montserrat` + `JetBrains Mono`) potenciada con transiciones GPU suaves en `framer-motion` y experiencia responsive mobile-first.
