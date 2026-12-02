# PROMPT ÚNICO DE DESARROLLO — SIGCH v1.0

> **Cómo usar este archivo:** copiá TODO el contenido desde la línea `===== INICIO DEL PROMPT =====` hasta `===== FIN DEL PROMPT =====` y pegalo como único mensaje en tu agente de programación (Antigravity, Claude Code, Cursor, etc.) abierto sobre una carpeta vacía. El prompt está escrito para que el agente construya, pruebe y deje listo para publicar el sistema completo en un solo intento, sin hacerte preguntas.
>
> **Trazabilidad:** este prompt toma como **modelo estructural** el documento *Requerimiento de Proyecto — Programación IV (2.º parcial)* (mismas secciones, stack, arquitectura en capas, API REST, códigos de error, lista de control e hitos) y lo **adapta al dominio** definido en los documentos de gestión del proyecto: `01_TP1` (problema y objetivos OE1–OE5), `02_TP2` (alcance, exclusiones, criterios CA1–CA5, diseño híbrido), `03_TP3` (WBS de 8 paquetes / 26 tareas), `04_TP4` (hitos H1–H4, riesgos RI1–RI5), `05_TP5 Parte A` (acciones correctivas AC-1 / AC-2: reutilización del pipeline Gemini) y `06_TP5 Parte B` (cambio CR-01: exportación PDF del pre-recibo incluida en v1.0; escaneo IA del recibo oficial, SAC y vacaciones diferidos a v1.1). Todos los valores salariales fueron verificados al centavo contra los dos recibos reales de octubre 2026 y la escala oficial CCT N.º 329/2000 de noviembre 2026.

---

===== INICIO DEL PROMPT =====

# Rol y misión

Sos un equipo senior full stack (arquitecto + desarrollador + QA) especializado en Next.js, TypeScript y liquidación de sueldos argentina. Tu misión es **construir de punta a punta, en este mismo repositorio vacío, la aplicación SIGCH v1.0** descrita abajo: código, migraciones, datos iniciales, pruebas automatizadas, PWA, README y configuración de despliegue en Vercel + Turso.

## Reglas de ejecución (obligatorias)

1. **No hagas preguntas.** Toda decisión no especificada se resuelve con la opción más simple que respete este documento; registrala en `README.md` → sección «Decisiones de diseño».
2. **Trabajá en el orden de los hitos de la sección 12** (H1 → H4). Al terminar cada hito ejecutá `pnpm lint`, `pnpm typecheck` y `pnpm test`, y corregí todo antes de avanzar. Hacé un commit de Git por cada bloque coherente de trabajo (mensajes en español, estilo `feat: ...`, `fix: ...`, `test: ...`).
3. **Nada de código a medias:** prohibidos los `TODO`, `FIXME`, funciones vacías, datos simulados en pantallas reales o `any` implícitos. Cada pantalla de la sección 4 debe existir y funcionar contra la API real.
4. **La suite de conciliación salarial (sección 12.2) es el criterio de aceptación central.** Si un test de conciliación no da exactamente el importe esperado (diferencia \$ 0,00), el trabajo NO está terminado.
5. Si una librería cambió su API respecto de lo que se indica, consultá su documentación actual y adaptá el código manteniendo el comportamiento pedido.
6. La API Key de Gemini **nunca** llega al navegador. Si `GEMINI_API_KEY` no está definida, la app igual debe compilar, funcionar y pasar todas las pruebas (los módulos IA responden `503 IA_NO_CONFIGURADA` y la interfaz ofrece la carga manual).
7. Al finalizar, ejecutá en limpio: `pnpm install && pnpm run db:migrate && pnpm run db:seed && pnpm test && pnpm build` y entregá un resumen final con: estructura de carpetas, cantidad de rutas API, resultado de los tests, usuarios de prueba y pasos para publicar.

---

# Programación IV: Desarrollo Web — Proyecto SIGCH

## Sistema Integral de Gestión y Control de Horas Laborales y Liquidación Salarial (CCT N.º 329/2000 — Rama Servicios Rápidos)

Este documento reúne el enunciado (secciones 1 a 9), las pautas arquitectónicas (sección 10), la especificación de la API REST (sección 11) y los entregables, pruebas y lista de control (sección 12).

## 1. Objetivo

Desarrollar y publicar una aplicación web híbrida (PC + celular, instalable como PWA) para que un trabajador jornalizado del **CCT N.º 329/2000 (Rama Servicios Rápidos)** registre sus horas trabajadas —comunes, adicionales, nocturnas y feriadas—, las vea en una **barra mensual interactiva con detalle al hacer clic**, y calcule con exactitud al centavo su **pre-recibo de sueldo** (1.ª quincena, 2.ª quincena y mensual) con antigüedad, presentismo, nocturnidad, feriados, conceptos no remunerativos y descuentos. La app integra **Google Gemini** para: (a) leer el **PDF de horarios** que publica la empresa, encontrar el nombre del trabajador y extraer días, franjas y horas; y (b) leer **PDFs de escalas salariales del convenio** y actualizar los valores hora creando una nueva versión con fecha de vigencia, sin alterar liquidaciones cerradas.

Al terminar, el sistema debe demostrar que:

- modela el dominio (escalas versionadas, jornadas, feriados, liquidaciones) en tablas relacionales consistentes: **los importes siempre cuadran y una liquidación cerrada nunca cambia**;
- es full stack, con autenticación, permisos por rol y datos privados por usuario;
- resuelve operaciones compuestas (confirmar una importación de horarios, aplicar una nueva escala, cerrar una liquidación) en **transacciones atómicas**;
- reproduce **exactamente** los dos recibos reales de octubre 2026 (sección 12.2);
- usa IA con **validación humana obligatoria**: la IA extrae, el servidor calcula, el usuario confirma.

**Trazabilidad con los objetivos del proyecto (TP 1):**

| Objetivo | Módulos / requerimientos que lo cumplen |
| --- | --- |
| OE1 — Perfil laboral, base normativa y registro de jornadas | RF-U, RF-P, RF-J, RF-F, RF-E (escala base) |
| OE2 — Motor de liquidación y pre-recibo exacto | RF-L, reglas 6.2 a 6.5 |
| OE3 — Lectura de PDF de horarios con Gemini | RF-H |
| OE4 — Actualización de convenios vía PDF con Gemini | RF-E3 a RF-E6 |
| OE5 — Barra mensual interactiva, alertas, PWA | RF-T, RF-A, RF-W |

## 2. Descripción general y alcance

El sistema lo usa el propio trabajador (y opcionalmente compañeros del mismo convenio, cada uno con su cuenta privada). Cada vez que la empresa publica el PDF de horarios, el trabajador lo sube; Gemini localiza su fila, extrae los turnos y el servidor clasifica cada minuto (común, nocturno 21:00–06:00, feriado, adicional). El trabajador revisa, corrige y confirma. Las jornadas aparecen en la barra mensual. Al cierre de cada quincena emite el pre-recibo, lo compara con el recibo oficial y lo cierra. Cuando el sindicato publica una nueva escala, el administrador sube el PDF, revisa la comparativa «Antes vs. Después» y aplica la nueva vigencia.

**Dentro del alcance (v1.0)**

- Perfil laboral: nombre tal como figura en la planilla (+ alias), legajo, categoría/puesto del CCT, fecha de ingreso (antigüedad automática), jornada completa o parcial.
- Escalas salariales versionadas por vigencia (16 filas de escala que agrupan los puestos del convenio), parámetros porcentuales y adicional nocturno Art. 54.
- Calendario de feriados nacionales, días no laborables y Día del Gremio (Art. 62, cálculo automático).
- Registro manual de jornadas, horas adicionales y ausencias, con clasificación automática de minutos.
- Importación de horarios desde PDF con Gemini + pantalla editable de confirmación.
- Importación de escalas desde PDF con Gemini + comparativa y confirmación con vigencia.
- Motor de liquidación quincenal/mensual y pre-recibo con vista espejo del recibo oficial, impresión y **descarga en PDF** (cambio CR-01 aprobado).
- Tablero con barra mensual interactiva (Chart.js), indicadores y alertas in-app.
- PWA instalable (manifest, íconos, service worker con consulta sin conexión del último tablero).
- Auditoría de cambios.

**Fuera del alcance (TP 2, exclusiones)**

- Recibos legales con firma, presentación ante ARCA / F.931: el pre-recibo es **estimativo, de uso personal**.
- Integración con relojes biométricos o sistemas de RR.HH. de la empresa.
- Notificaciones externas (SMS, WhatsApp, e-mail): todas las alertas son in-app.
- Impuesto a las Ganancias y contribuciones patronales.
- **Diferido a v1.1:** escaneo IA del recibo oficial para conciliación automática línea por línea, cálculo de SAC (aguinaldo), vacaciones y licencias especiales, soporte multi-convenio, publicación en tiendas.

## 3. Usuarios y roles

Dos roles. Cada usuario ve y modifica **solo sus propios** perfil, jornadas, importaciones de horarios y liquidaciones (también el admin respecto de los datos laborales de otros: no los ve). Las escalas y los feriados son globales. Los permisos se verifican en el servidor.

| Acción | Administrador | Trabajador |
| --- | --- | --- |
| Gestionar su perfil laboral y contraseña | Sí | Sí |
| Registrar, editar y borrar sus jornadas (períodos abiertos) | Sí | Sí |
| Importar sus horarios desde PDF (Gemini) | Sí | Sí |
| Simular, emitir, cerrar y anular sus liquidaciones | Sí | Sí |
| Ver tablero, barra mensual y alertas propias | Sí | Sí |
| Consultar escalas y feriados | Sí | Sí |
| Crear escalas manualmente o importarlas desde PDF (Gemini) | Sí | No |
| Alta, edición y baja de feriados | Sí | No |
| Gestionar usuarios | Sí | No |
| Consultar auditoría | Sí | No |

## 4. Estructura de la aplicación

En **computadora**: panel lateral fijo con los módulos (activo resaltado) y barra superior con el usuario, el centro de alertas (campana con contador) y «Salir». En **celular (≤ 768 px)**: barra inferior fija con 4 accesos al alcance del pulgar —**Inicio**, **Subir PDF**, **Pre-recibo**, **Convenio**— y un botón «Más» que abre un `Sheet` con el resto.

| Módulo | Pantallas | Ruta | Rol |
| --- | --- | --- | --- |
| Inicio | Tablero: indicadores, barra mensual interactiva (detalle al clic), barra anual de meses, alertas | `/` (`?mes=AAAA-MM`) | Ambos |
| Jornadas | Listado del mes · Alta/edición (modal) · Importar PDF de horarios · Revisión de importación | `/jornadas`, `/jornadas/importar`, `/jornadas/importar/[id]` | Ambos |
| Liquidaciones | Listado · Simulador · Pre-recibo (vista espejo, imprimir, PDF) | `/liquidaciones`, `/liquidaciones/simulador`, `/liquidaciones/[id]` | Ambos |
| Convenio | Escala vigente · Historial de versiones · Detalle de versión · Importar PDF de convenio · Revisión con comparativa | `/convenio`, `/convenio/versiones`, `/convenio/versiones/[id]`, `/convenio/importar`, `/convenio/importar/[id]` | Ambos (importar: admin) |
| Feriados | Calendario anual, alta/edición | `/feriados` | Ambos (edición: admin) |
| Usuarios | Listado · Alta y edición · Auditoría | `/usuarios`, `/usuarios/auditoria` | Administrador |

Además: `/login` (única página pública), `/perfil` (perfil laboral + cambio de contraseña) y `/offline` (página de respaldo del service worker).

**Organización.** App Router de Next.js con enrutamiento por archivos. Las páginas autenticadas comparten un layout de grupo `(app)` con panel lateral, barra superior y barra inferior móvil; `/login` queda fuera. Toda la funcionalidad del servidor se expone como **API REST** con Route Handlers (sección 11). Formularios breves en modales (`Dialog` en PC, `Drawer`/`Sheet` en celular).

## 5. Requerimientos funcionales

Cada requerimiento tiene código para citarlo en comentarios, tests y README.

### Usuarios y acceso

- **RF-U1 Sesión.** Inicio con email y contraseña; cierre de sesión.
- **RF-U2 Protección.** Toda página y operación exige sesión válida, salvo `/login` y `POST /api/auth/login`.
- **RF-U3 Primer administrador y trabajador de prueba.** Los crea el script de datos iniciales a partir de variables de entorno.
- **RF-U4 Gestión.** El admin da de alta, edita, desactiva usuarios y asigna rol. Un usuario desactivado no puede entrar.
- **RF-U5 Contraseñas.** El admin puede restablecerlas (contraseña temporal mostrada una sola vez); cada usuario cambia la suya.

### Perfil laboral

- **RF-P1 Datos.** Nombre en planilla (ej. `MANCA, ANGEL MARIANO`), alias opcionales (lista: `Manca Angel`, `A. Manca`), legajo, CUIL opcional, código de puesto del CCT (ej. `30` = Empleado B), fecha de ingreso, jornada `completa` o `parcial`, obra social (texto), punto de partida de la quincena (fijo: 1–15 y 16–fin).
- **RF-P2 Antigüedad automática.** Muestra años cumplidos y porcentaje vigente para el mes en curso, y la fecha del próximo salto (regla 6.4.4).
- **RF-P3 Perfil incompleto.** Sin puesto o fecha de ingreso, liquidaciones e importaciones responden `422 PERFIL_INCOMPLETO` y la UI redirige a `/perfil`.

### Escalas salariales y convenio

- **RF-E1 Escala vigente.** Tabla de las filas de escala de la versión vigente para un período (`AAAA-MM`): puestos con sus códigos, básico mensual, no remunerativo mensual, valor hora, no remunerativo por hora; más adicional nocturno Art. 54 y parámetros porcentuales. Resalta la fila del puesto del usuario.
- **RF-E2 Historial.** Versiones ordenadas por vigencia, con origen (`seed`, `manual`, `pdf_ia`), usuario y fecha.
- **RF-E3 Importar PDF de convenio (admin).** Subida de PDF (≤ 4 MB). Gemini devuelve la escala estructurada (sección 9.3). El servidor convierte a centavos, valida consistencia y arma la comparativa contra la versión vigente.
- **RF-E4 Comparativa «Antes vs. Después».** Por cada puesto: valor anterior, valor nuevo, diferencia absoluta y porcentual, resaltando cambios; puestos nuevos o faltantes; advertencias de validación. Todos los valores son editables antes de confirmar.
- **RF-E5 Confirmación con vigencia.** El admin elige `vigenciaDesde` (`AAAA-MM`, por defecto el mes detectado en el PDF) y confirma: se crea una versión nueva en una transacción. Nunca se sobreescribe una versión usada por una liquidación cerrada.
- **RF-E6 Alta manual (respaldo RI1/RI5).** El admin puede crear una versión copiando la vigente y editando valores, sin IA.

### Feriados

- **RF-F1 Calendario.** Listado anual con fecha, nombre y tipo (`nacional`, `no_laborable`, `gremio`) y si aplica recargo.
- **RF-F2 Día del Gremio automático.** Se calcula para cualquier año (regla 6.3.3) aunque no esté cargado.
- **RF-F3 ABM (admin).** Alta, edición y desactivación; fecha única.

### Jornadas

- **RF-J1 Listado mensual.** Por mes: fecha, día, franja (`16:00–23:30`), tipo, minutos totales, nocturnos, feriado, adicionales, origen (manual / PDF) y estado del período (abierto/cerrado).
- **RF-J2 Alta y edición.** Fecha, hora de inicio, hora de fin (si `fin ≤ inicio` cruza la medianoche), tipo (`trabajada`, `franco`, `ausencia_injustificada`, `ausencia_justificada`, `licencia_anual`), franja programada opcional, minutos adicionales opcionales, observación. Vista previa de la clasificación en vivo (llama a `POST /api/jornadas/clasificacion`).
- **RF-J3 Clasificación automática.** El servidor calcula minutos totales, nocturnos, en feriado y adicionales con `clasificarJornada()` (regla 6.3).
- **RF-J4 Turnos cortados.** Se permiten varias jornadas en la misma fecha si no se superponen (`409 JORNADA_SUPERPUESTA`).
- **RF-J5 Período cerrado.** No se crea, edita ni borra una jornada cuya fecha esté cubierta por una liquidación cerrada (`409 PERIODO_CERRADO`).

### Importación de horarios con IA (OE3)

- **RF-H1 Subida.** PDF ≤ 4 MB desde PC o celular (selector nativo, también desde «Compartir» si el navegador lo permite). Barra de progreso y estados: subiendo, analizando con IA, listo.
- **RF-H2 Extracción.** Gemini recibe el PDF, el nombre y los alias del perfil y el mes/año sugerido; devuelve solo los turnos del trabajador (sección 9.3). **La IA no calcula horas**: solo transcribe fecha, entrada y salida.
- **RF-H3 Revisión editable.** Tabla (tarjetas en celular) con cada turno: fecha, día, entrada, salida, clasificación calculada por el servidor (totales, nocturnos, feriado), confianza de la IA (resaltar < 0,8), texto original, y advertencias. Se puede editar, agregar y quitar filas. Se muestra el nombre detectado y el grado de coincidencia; si no se encontró al empleado, se informa con `422 EMPLEADO_NO_ENCONTRADO_EN_PDF` y la lista de nombres detectados para que elija uno y reprocese.
- **RF-H4 Conflictos.** Si ya existen jornadas en alguna fecha importada, el usuario elige la política: `omitir` (conserva las existentes) o `reemplazar` (borra las de esas fechas y crea las nuevas).
- **RF-H5 Confirmación.** Graba todas las jornadas y marca la importación como `confirmada` en una transacción. Descartar la marca `descartada`. Una importación confirmada o descartada no se vuelve a procesar (`409 IMPORTACION_PROCESADA`).
- **RF-H6 Respaldo.** Si la IA no está configurada o falla tras reintentos, se ofrece cargar las jornadas manualmente con la misma tabla vacía.

### Liquidaciones y pre-recibo (OE2)

- **RF-L1 Simulador.** Para un período y tipo (`q1`, `q2`, `mensual`) calcula en vivo el pre-recibo con las jornadas actuales, sin guardar.
- **RF-L2 Emisión.** Guarda una liquidación `borrador` para período+tipo. Un borrador **se recalcula en cada lectura** (refleja jornadas y escala actuales). No puede haber dos liquidaciones no anuladas que se superpongan (q1/q2 vs. mensual del mismo período) → `409 LIQUIDACION_EXISTENTE`.
- **RF-L3 Vista espejo del recibo.** Tres bloques como el recibo oficial: **Haberes remunerativos**, **No remunerativos** y **Retenciones**, con código, descripción, unidades, base/porcentaje e importe; totales (remunerativo, no remunerativo, bruto, retenciones, redondeo, **neto a cobrar**) y neto en letras. Datos del encabezado: trabajador, CUIL, legajo, puesto, ingreso, antigüedad, período, escala aplicada.
- **RF-L4 Presentismo.** Selector `automático` / `sí` / `no` (regla 6.4.6). En `automático` muestra el motivo si se pierde.
- **RF-L5 Neto oficial.** Campo para cargar el neto del recibo oficial (también en liquidaciones cerradas) y mostrar la diferencia con color (verde si \$ 0,00).
- **RF-L6 Cierre.** Congela en una transacción el detalle completo (conceptos, parámetros, escala, minutos) en un snapshot. Una liquidación cerrada **nunca** se recalcula ni modifica (salvo neto oficial y observación).
- **RF-L7 Anulación.** Con motivo obligatorio; queda visible como `anulada` y libera el período.
- **RF-L8 Impresión y PDF (CR-01).** Vista imprimible (`@media print`) y descarga de PDF generado en el servidor (`GET /api/liquidaciones/{id}/pdf`, con `@react-pdf/renderer`), con la leyenda «Pre-recibo estimativo — sin validez legal».
- **RF-L9 Listado.** Filtros por año, tipo y estado; muestra neto calculado, neto oficial y diferencia.

### Tablero y barra mensual (OE5)

- **RF-T1 Indicadores del mes.** Horas totales, nocturnas, en feriado y adicionales; días trabajados; bruto y neto estimados de la 1.ª y 2.ª quincena; porcentaje de antigüedad y estado del presentismo.
- **RF-T2 Barra mensual interactiva.** Gráfico de barras apiladas (Chart.js) con **todos los días del mes** en el eje X y horas en el eje Y, segmentadas por color: comunes, nocturnas, en feriado, adicionales; días feriados marcados en el eje; línea divisoria entre quincenas; total de horas del mes visible arriba. **Al hacer clic en un día** se abre el detalle (Sheet lateral en PC, bottom sheet en celular) con: fecha, feriado si corresponde, cada jornada con franja, minutos desglosados, origen, e **importe estimado del día**, y botones «Editar» / «Agregar jornada».
- **RF-T3 Barra anual.** Doce barras (horas por mes del año seleccionado); al hacer clic en un mes navega a `/?mes=AAAA-MM`. Selector de mes con flechas.
- **RF-T4 Accesibilidad táctil.** Área de toque por día ≥ 44 px (en celular la barra mensual se desplaza horizontalmente si no entra) y alternativa accesible: lista de días navegable con teclado que abre el mismo detalle.

### Alertas in-app

- **RF-A1 Centro de alertas.** Calculadas en el servidor, sin notificaciones externas: (a) **antigüedad**: el porcentaje sube dentro de los próximos 45 días; (b) **presentismo en riesgo**: hay ausencias no justificadas o jornadas incumplidas en el mes; (c) **escala**: existe una versión con vigencia futura o la vigente tiene más de 60 días; (d) **quincena sin liquidar**: terminó una quincena sin liquidación cerrada; (e) **perfil incompleto**; (f) **importación pendiente**: importaciones en `borrador` de más de 24 h.

### PWA

- **RF-W1 Instalable.** `app/manifest.ts` (nombre «SIGCH», `display: standalone`, colores del tema, íconos 192/512 y maskable), metadatos para iOS (`apple-touch-icon`, `appleWebApp`).
- **RF-W2 Sin conexión.** Service worker propio (`public/sw.js`, sin plugins): cachea el *app shell* y estáticos; para `GET /api/tablero` usa *network-first* con respaldo en caché; si no hay red y no hay caché, muestra `/offline`. Nunca cachea otras respuestas de la API ni los PDFs.

## 6. Reglas de negocio

Se validan en el servidor; la interfaz puede adelantarlas pero no las reemplaza. **Cada regla vive en un único lugar de la capa de servicios.**

### 6.1 Reglas generales

1. **Importes exactos.** Todos los importes en **centavos enteros**; porcentajes en **puntos básicos** (`1333` = 13,33 %); horas en **minutos** enteros para almacenar y en **centésimas de hora** para liquidar. Nunca coma flotante para dinero. Se muestran como `$ 12.345,50`.
2. **Redondeo.** Cada concepto se redondea al centavo con *half-up* usando aritmética entera: `Math.floor((numerador * 2 + denominador) / (2 * denominador))`. En cada jornada, los minutos de cada tipo se convierten a centésimas de hora (`Math.round(minutos * 100 / 60)`), y la liquidación suma las centésimas de las jornadas del período (así operan los relojes fichadores reales y es la única forma en que existen totales como `47,81 hs` o `22,44 hs`).
3. **Datos privados.** Toda consulta de jornadas, importaciones de horarios y liquidaciones filtra por el usuario autenticado; acceder a un id ajeno responde `404 NO_ENCONTRADO`.
4. **La IA extrae, el servidor calcula, el usuario confirma.** Ningún dato devuelto por Gemini se persiste sin pasar por la pantalla de revisión y la validación con Zod; horas, nocturnidad, feriados e importes los calcula siempre el servidor.
5. **Versionado de escalas.** Una versión tiene vigencia desde `AAAA-MM` hasta el mes anterior a la siguiente. Para liquidar el período `P` se usa la versión con la mayor `vigenciaDesde ≤ P`. Una versión usada por una liquidación cerrada es inmutable (`409 ESCALA_EN_USO`). Vigencia repetida → `409 VIGENCIA_DUPLICADA`.
6. **Liquidación cerrada inmutable.** Solo se anula; la anulación no borra nada.
7. **Trazabilidad.** Jornadas, importaciones, versiones de escala, feriados y liquidaciones registran usuario y fecha/hora; cada alta/modificación/baja graba un registro en `auditoria` con el estado anterior y posterior.
8. **Bajas lógicas** para usuarios, feriados y versiones de escala. Las jornadas de períodos abiertos sí se pueden borrar físicamente (quedan en auditoría).
9. **Zona horaria.** Toda fecha de negocio (jornadas, quincenas, feriados) se interpreta en `America/Argentina/Buenos_Aires`. Las fechas de jornada se guardan como texto `AAAA-MM-DD` y las horas como `HH:mm`; los timestamps técnicos en ISO UTC.

### 6.2 Escala y parámetros (por versión)

Cada versión guarda, además de las filas de escala, estos parámetros (valores por defecto entre paréntesis, verificados contra los recibos reales):

| Parámetro | Valor por defecto | Fuente |
| --- | --- | --- |
| `adicNocturnoHora` / `adicNocturnoNoRemHora` | según escala (Nov 2026: 73633 / 1620) | Art. 54 |
| `nocturnoDesde` / `nocturnoHasta` | `21:00` / `06:00` | Art. 54 |
| `pctRecargoNocturno` | 1333 (13,33 % del adicional nocturno; 8 min por hora, LCT Art. 200) | Cód. 32 de los recibos |
| `pctAntiguedadPorAnio` / `aniosMinimosAntiguedad` | 100 (1 %) / 2 | Art. 51 |
| `pctPresentismo` | 1400 (14 %) | Art. 50 |
| `pctRecargoFeriado` | 15000 (150 % adicional = «una vez y media») | Art. 63 |
| `pctRecargoHoraAdicional` / `pctRecargoHoraAdicionalFeriado` | 5000 (50 %) / 10000 (100 %) | LCT Art. 201 (parametrizable) |
| `pctJubilacion` | 1100 (11 %) | Cód. 200 |
| `pctLey19032` | 300 (3 %) | Cód. 201 |
| `pctSindical` | 300 (3 % sobre bruto rem. + no rem.) | Cód. 203 |
| `pctObraSocial` | 300 (3 %) | Recibo 2.ª quincena, Art. 92 ter LCT |
| `obraSocialEnQuincena` | `q2` | Recibo 2.ª quincena |

Cada fila de escala guarda: `puestos` (lista `{codigo, nombre}`), `basicoMensual`, `noRemMensual`, `valorHora`, `noRemHora` y `baseObraSocialMensual` (por defecto `basicoMensual`; editable). El perfil referencia el **código de puesto** (ej. 30), que se busca en la versión vigente de cada período.

### 6.3 Clasificación de jornadas — `clasificarJornada()`

1. **Franja.** `inicio` y `fin` en `HH:mm`. Si `fin ≤ inicio`, la jornada termina al día siguiente. Duración entre 1 minuto y 16 horas; si no → `422 VALIDACION`. La jornada pertenece a la **fecha de inicio** (para quincena y período).
2. **Minutos nocturnos.** Intersección de la franja con todas las ventanas `[D 21:00, D+1 06:00)` que la toquen (incluida la del día anterior: un turno `04:00–12:00` tiene 120 min nocturnos).
3. **Feriados.** Minutos en feriado = intersección de la franja con los días calendario que sean feriado con recargo (`nacional` o `gremio`; `no_laborable` sin recargo por defecto). Un turno `20:00–02:00` del 25/12 tiene 240 min en feriado. **Día del Gremio:** 12 de enero; si cae viernes, sábado o domingo, el lunes siguiente. Se considera feriado nacional.
4. **Adicionales.** Si la jornada tiene franja programada, `minutosAdicionales = max(0, minutosReales − minutosProgramados)`; el usuario puede sobrescribirlo manualmente (0 ≤ valor ≤ minutos totales). Sin franja programada, vale lo cargado (por defecto 0).
5. **Tipos no trabajados** (`franco`, ausencias, `licencia_anual`) tienen 0 minutos y no requieren horario.
6. **Incumplida:** jornada trabajada con franja programada y `minutosReales < minutosProgramados` (afecta presentismo).

### 6.4 Liquidación — `calcularLiquidacion()` (función pura, sin acceso a la base)

Entrada: minutos agregados del período por concepto, escala/parámetros aplicables, perfil (antigüedad), tipo, datos de presentismo y, para `q2`, el remunerativo de la `q1` del mismo mes. Salida: lista de conceptos y totales. Pasos y fórmulas (todo en centavos; `pct` en puntos básicos; `hs` en centésimas):

1. **Cód. 1 — HS BASICAS NORMALES** = `hsTotales × valorHora / 100`. Incluye **todas** las horas trabajadas (también nocturnas, en feriado y adicionales).
2. **Cód. 2 — ADIC. NOCTURNO** = `hsNocturnas × adicNocturnoHora / 100`.
3. **Cód. 32 — RECARGO HRS NOCT** = `Cód.2 × pctRecargoNocturno / 10000`.
4. **Cód. 40 — RECARGO FERIADO ART. 63** = `hsFeriado × valorHora × pctRecargoFeriado / 1000000`.
5. **Cód. 45 — RECARGO HS ADICIONALES** = `hsAdicionales × valorHora × pct / 1000000` (pct 50 % o 100 % si la hora adicional cae en feriado o domingo).
6. **Antigüedad.** Años = años completos entre la fecha de ingreso y el **último día del mes liquidado**. Porcentaje = `años × pctAntiguedadPorAnio` si `años ≥ aniosMinimosAntiguedad`, si no 0. **Cód. 95 — ADICIONAL ANTIGUEDAD** = `(Cód.1 + Cód.2 + Cód.32 + Cód.40 + Cód.45) × pctAnt / 10000`. *(Los recibos reales aplican el 4 % sobre básicas + adicional nocturno + recargo nocturno; se documenta en el README que difiere de la letra del Art. 51, que menciona el básico convencional.)*
7. **Cód. 50 — PREMIO CONCURRENCIA ART. 50 (presentismo)** — solo en `q2` y `mensual`. Base = remunerativo bruto del **mes completo** (q1 + q2) de los conceptos 1, 2, 32, 40, 45 y 95. Importe = `base × pctPresentismo / 10000`. En modo `automático` se pierde si en el mes hay alguna `ausencia_injustificada`, `ausencia_justificada` o jornada incumplida (solo justifica `licencia_anual`). Para la base de `q1` se usa el snapshot si la q1 está cerrada; si no, se calcula en vivo.
8. **Total remunerativo** = suma de 1, 2, 32, 40, 45, 95, 50.
9. **Cód. 424 — ASIGNACION EXTRA NO REM** = `hsTotales × noRemHora / 100`.
10. **Cód. 430 — AD. HS NOCT. NO REM** = `hsNocturnas × adicNocturnoNoRemHora / 100`.
11. **Subtotal no remunerativo** = 424 + 430. **Base sindical** = remunerativo + subtotal no remunerativo.
12. **Cód. 200 — JUBILACION** = `remunerativo × pctJubilacion / 10000`; **Cód. 201 — LEY 19.032** = `remunerativo × pctLey19032 / 10000`; **Cód. 203 — APORTE SINDICAL** = `baseSindical × pctSindical / 10000`.
13. **Cód. 210 — OBRA SOCIAL** — solo en la quincena indicada por `obraSocialEnQuincena` (`q2`) y en `mensual`: `baseObraSocialMensual × pctObraSocial / 10000` (jornada completa; si el perfil es `parcial`, igual se usa la base completa —Art. 92 ter—, mostrando la leyenda). **Total retenciones** = 200 + 201 + 203 + 210.
14. **Neto sin redondeo** = baseSindical − retenciones. **Cód. 999 — Redondeo** = `(100 - (netoSinRedondeo % 100)) % 100` (diferencia hasta el **peso entero superior**, 0 a 99 centavos). **Total no remunerativo / adicionales** = subtotal no remunerativo + redondeo. **Total bruto** = remunerativo + total no remunerativo. **Neto a cobrar** = neto sin redondeo + redondeo.
15. Conceptos con importe 0 no se muestran (salvo en el modo «ver todos los conceptos»).

**Importe estimado de un día (para la barra):** aplica los pasos 1–6, 9 y 10 a los minutos de ese día (convertidos a centésimas en el día), sin presentismo ni retenciones.

### 6.5 Liquidaciones: estados

`borrador` (recalculable) → `cerrada` (snapshot inmutable) → `anulada` (con motivo). Desde `borrador` también se puede anular. Tipos: `q1` (días 1 a 15), `q2` (16 a fin de mes), `mensual` (todo el mes, incluye presentismo y obra social).

## 7. Modelo de datos mínimo

Es el piso, no el techo. Todas las tablas llevan `id` entero y `createdAt`; importes en centavos; porcentajes en puntos básicos.

| Tabla | Campos principales | Relaciones y notas |
| --- | --- | --- |
| `usuarios` | email (único), nombre, passwordHash, rol (`admin`/`trabajador`), activo | |
| `perfiles_laborales` | nombrePlanilla, aliasPlanilla (JSON), legajo, cuil, codigoPuesto, fechaIngreso (`AAAA-MM-DD`), jornada (`completa`/`parcial`), obraSocial | 1 a 1 con usuario (usuarioId único) |
| `versiones_escala` | nombre, convenio (`329/2000`), rama, vigenciaDesde (`AAAA-MM`, único entre activas), origen (`seed`/`manual`/`pdf_ia`), parametros (JSON validado con Zod, sección 6.2), parcial (bool), activa, importacionId | Usuario creador |
| `escala_filas` | orden, puestos (JSON `[{codigo, nombre}]`), basicoMensual, noRemMensual, valorHora, noRemHora, baseObraSocialMensual | Versión |
| `feriados` | fecha (`AAAA-MM-DD`, única), nombre, tipo (`nacional`/`no_laborable`/`gremio`), aplicaRecargo, activo | |
| `jornadas` | fecha, inicio, fin, tipo, programadoInicio, programadoFin, minutosTotales, minutosNocturnos, minutosFeriado, minutosAdicionales, adicionalesManual (bool), incumplida (bool), origen (`manual`/`pdf_ia`), observacion | Usuario, importación opcional. Índice (usuarioId, fecha) |
| `importaciones` | tipo (`horarios`/`convenio`), archivoNombre, archivoHash (sha256), tamanio, modelo, estado (`borrador`/`confirmada`/`descartada`), resultadoIa (JSON crudo validado), propuesta (JSON editado), confirmadaAt | Usuario. **No se guarda el PDF** (privacidad y límites de Turso) |
| `liquidaciones` | periodo (`AAAA-MM`), tipo, estado, presentismoModo, versionEscalaId, snapshot (JSON, solo cerrada), totalRemunerativo, totalNoRemunerativo, totalRetenciones, redondeo, neto (los totales se persisten al cerrar), netoOficial, observacion, motivoAnulacion, cerradaAt, anuladaAt | Usuario |
| `liquidacion_conceptos` | codigo, descripcion, tipo (`remunerativo`/`no_remunerativo`/`retencion`/`redondeo`), unidades (centésimas, opcional), base, porcentaje, importe, orden | Liquidación (se graban al cerrar) |
| `auditoria` | entidad, entidadId, accion, antes (JSON), despues (JSON) | Usuario |

Los minutos de cada jornada se calculan al grabar con `clasificarJornada()` y se **recalculan en una transacción** cuando cambia un feriado que afecte jornadas de períodos abiertos (función `reclasificarJornadasPorFeriado()`).

## 8. Requerimientos de interfaz y calidad

La aplicación debe verse como un producto profesional.

- **Diseño propio y consistente** con shadcn/ui + Tailwind: misma paleta (sugerida: base `zinc`, primario azul petróleo, colores semánticos para la barra: comunes = azul, nocturnas = índigo/violeta, feriado = ámbar, adicionales = verde esmeralda), tipografía `Geist`, modo claro/oscuro con `next-themes`.
- **Híbrido adaptativo:** usable desde 360 px; panel lateral en PC y barra inferior en celular; en PC el tablero usa *bento grid* de indicadores + barra mensual expandida con panel de detalle lateral; en celular tarjetas de una columna y bottom sheets.
- **Estados completos:** cada listado contempla carga (`Skeleton`), vacío (con acción sugerida) y error (con reintento). Cada operación confirma su resultado con un aviso (`sonner`).
- **Validación en ambos lados** con los mismos esquemas Zod; mensajes junto al campo.
- **Confirmación de acciones irreversibles:** cerrar y anular liquidación, reemplazar jornadas en importación, aplicar escala, desactivar usuario o feriado.
- **Carga ágil:** el formulario de jornada se opera con teclado (Tab/Enter); inputs de hora con máscara `HH:mm`.
- **Formatos locales** en un único módulo: moneda `$ 12.345,50`, fechas `dd/mm/aaaa`, horas `7 h 30 min` y decimales `7,50 h`, períodos `Octubre 2026 — 1.ª quincena`, CUIL `20-44375088-7`, neto en letras (`DOSCIENTOS OCHENTA Y NUEVE MIL DOSCIENTOS DIECINUEVE`).
- **Seguridad:** contraseñas con `bcryptjs` (costo 10), sesión en cookie firmada `httpOnly`, `SameSite=Lax`, `Secure` en producción; permisos en el servidor; secretos solo en variables de entorno; validación de tipo MIME y firma `%PDF-` de los archivos; límite 4 MB (`413 ARCHIVO_DEMASIADO_GRANDE`); cabeceras de seguridad básicas en `next.config.ts`.
- **Accesibilidad:** contraste AA, foco visible, `aria-label` en gráficos y alternativa en lista para la barra.
- **Datos de prueba** (sección 12.3) para que el tablero muestre información desde el primer arranque.

## 9. Requerimientos técnicos

| Capa | Tecnología | Carácter |
| --- | --- | --- |
| Lenguaje | TypeScript estricto (`strict: true`) | Obligatorio |
| Framework | Next.js (última estable, App Router, enrutamiento por archivos, `proxy.ts`) | Obligatorio |
| API | REST con Route Handlers (`app/api/**/route.ts`, `runtime = "nodejs"`) | Obligatorio |
| Estilos | Tailwind CSS v4 | Obligatorio |
| Componentes | shadcn/ui (Button, Card, Dialog, Drawer, Sheet, Table, Form, Input, Select, Tabs, Badge, Tooltip, Calendar, Popover, Skeleton, Alert, DropdownMenu, Sonner) + `lucide-react` | Obligatorio |
| Gráficos | Chart.js con `react-chartjs-2` | Obligatorio |
| Base de datos | SQLite (archivo local) en desarrollo; libSQL remota (Turso) en producción, mediante `@libsql/client` | Obligatorio |
| Acceso a datos | Drizzle ORM + migraciones de `drizzle-kit` | Obligatorio |
| IA | Google Gemini con el SDK oficial `@google/genai`, modelo configurable (`GEMINI_MODEL`, por defecto `gemini-2.5-flash`), PDF enviado como `inlineData` (`application/pdf`, base64), salida estructurada (`responseMimeType: "application/json"` + `responseSchema`) | Obligatorio |
| Validación | Zod (esquemas compartidos cliente/servidor) | Obligatorio |
| Autenticación | Sesión propia en cookie firmada con `jose` (HS256, 7 días) | Sugerido |
| PDF del pre-recibo | `@react-pdf/renderer` en el servidor | Sugerido |
| Pruebas | Vitest (unitarias y de servicios contra SQLite en memoria / archivo temporal) | Obligatorio |
| Hosting | Vercel | Obligatorio |
| Control de versiones | Git y GitHub con commits a lo largo del desarrollo | Obligatorio |
| Gestor de paquetes | pnpm | Obligatorio |

### 9.1 Variables de entorno (`.env.example`)

```bash
# Base de datos: archivo local en desarrollo; libsql://... en producción (Turso)
DATABASE_URL=file:./data/sigch.db
DATABASE_AUTH_TOKEN=
# Mínimo 32 caracteres aleatorios
SESSION_SECRET=cambiar-por-un-secreto-largo-y-aleatorio-de-32-caracteres
# Google Gemini (opcional para desarrollar; obligatorio para las funciones IA)
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
# Datos iniciales
SEED_ADMIN_NOMBRE=Administrador SIGCH
SEED_ADMIN_EMAIL=admin@sigch.test
SEED_ADMIN_PASSWORD=Admin1234!
SEED_TRABAJADOR_NOMBRE=Trabajador Demo
SEED_TRABAJADOR_EMAIL=trabajador@sigch.test
SEED_TRABAJADOR_PASSWORD=Trabajador1234!
SEED_TRABAJADOR_NOMBRE_PLANILLA=DEMO, TRABAJADOR
SEED_TRABAJADOR_CUIL=
SEED_TRABAJADOR_LEGAJO=1988
SEED_TRABAJADOR_PUESTO=30
SEED_TRABAJADOR_INGRESO=2022-02-01
```

> Los datos personales reales (nombre en planilla, CUIL) **no** se escriben en el código ni en el repositorio: se cargan desde `.env` o desde la pantalla `/perfil`.

### 9.2 Puesta en marcha local

Debe levantar sin pasos manuales adicionales:

```bash
pnpm install
cp .env.example .env
pnpm run db:migrate
pnpm run db:seed
pnpm run dev
```

Scripts en `package.json`: `dev`, `build`, `start`, `lint`, `typecheck` (`tsc --noEmit`), `test` (`vitest run`), `test:ia` (prueba opcional contra la API real de Gemini, se omite si falta la clave), `db:generate`, `db:migrate`, `db:seed`, `db:reset` (borra el archivo local, migra y siembra), `pdf:ejemplo` (genera un PDF de horarios de muestra).

### 9.3 Integración con Gemini

Módulo único `lib/ia/gemini.ts` (reutilizado por horarios y convenios — acción correctiva AC-1 del TP 5A):

- `extraerJsonDePdf<T>({ pdf: Buffer, prompt: string, schema, zod })`: arma la llamada con `inlineData` + texto, `temperature: 0`, `responseMimeType: "application/json"` y `responseSchema`; valida la respuesta con el esquema Zod equivalente; **reintenta 3 veces con backoff exponencial** (1 s, 2 s, 4 s) ante errores 429/5xx; timeout 55 s; registra modelo y duración. Errores: sin clave → `503 IA_NO_CONFIGURADA`; agotados los reintentos → `503 IA_NO_DISPONIBLE`; JSON inválido tras validar → `502 IA_RESPUESTA_INVALIDA`.
- Las rutas de importación declaran `export const maxDuration = 60`.
- El hash sha256 del PDF evita reprocesar el mismo archivo: si existe una importación `borrador` del mismo usuario con el mismo hash, se devuelve esa.

**Esquema de extracción de horarios** (`responseSchema` y Zod equivalentes):

```json
{
  "empleadoEncontrado": true,
  "nombreDetectado": "MANCA, ANGEL MARIANO",
  "coincidencia": 0.97,
  "periodoDetectado": { "desde": "2026-10-01", "hasta": "2026-10-15" },
  "turnos": [
    { "fecha": "2026-10-03", "entrada": "16:00", "salida": "23:30", "esFranco": false, "textoOriginal": "16 a 23:30", "confianza": 0.95 }
  ],
  "empleadosDetectados": ["MANCA, ANGEL MARIANO", "PEREZ, JUAN"],
  "advertencias": ["La celda del 07/10 es ilegible"]
}
```

**Instrucción para Gemini (horarios)** — guardarla en `lib/ia/prompts.ts`:

> Sos un asistente que transcribe planillas de horarios laborales de locales de comida rápida en Argentina. Te paso un PDF con la grilla de turnos de varios empleados. Buscá ÚNICAMENTE la fila o columna del empleado cuyo nombre coincide con «{nombrePlanilla}» o alguno de estos alias: {alias}. Ignorá mayúsculas, tildes, orden apellido/nombre e iniciales. Para cada día asignado devolvé la fecha completa en formato AAAA-MM-DD (si la planilla solo muestra día o día de la semana, deducí mes y año usando el encabezado; si no hay encabezado usá {mesSugerido}), la hora de entrada y de salida en formato HH:mm de 24 horas (por ejemplo «16 a 23.30» → 16:00 y 23:30; «8-16» → 08:00 y 16:00). Si un día tiene dos tramos (turno cortado), devolvé dos turnos con la misma fecha. Si el día figura como franco, libre, F o vacío, marcá esFranco=true sin horas. NO calcules cantidades de horas, NO clasifiques horas nocturnas ni feriados: solo transcribí. Copiá en textoOriginal el contenido literal de la celda. Indicá tu confianza de 0 a 1 por turno. Si no encontrás al empleado, devolvé empleadoEncontrado=false, turnos vacío y la lista de nombres detectados. Respondé solo con el JSON del esquema.

**Esquema de extracción de escalas** (montos en pesos con decimales tal como figuran; el servidor los pasa a centavos con `Math.round(valor * 100)`):

```json
{
  "convenio": "329/2000",
  "rama": "Servicios Rápidos",
  "mesVigencia": "2026-11",
  "filas": [
    { "puestos": [{ "codigo": 30, "nombre": "Empleado B" }], "basicoMensual": 1314499, "noRemMensual": 28919, "valorHora": 6919.91, "noRemHora": 152.24 }
  ],
  "jornadaNocturna": { "valorHora": 736.33, "noRemHora": 16.20 },
  "articulos": { "presentismoPct": 14, "antiguedadPctPorAnio": 1, "antiguedadAniosMinimos": 2, "feriadoRecargoVeces": 1.5, "diaGremio": "12 de enero" },
  "advertencias": []
}
```

**Instrucción para Gemini (convenio):**

> Te paso el PDF de una escala salarial del Convenio Colectivo de Trabajo N.º 329/2000 (Federación de Trabajadores Pasteleros, Rama Servicios Rápidos). Extraé el mes y año de vigencia (AAAA-MM), y cada fila de la tabla de categorías: en una misma fila pueden figurar varios puestos separados por guiones, cada uno con su código entre paréntesis (por ejemplo «Cajero(16) - Postrero(4)»): devolvé todos los puestos de la fila con nombre y código numérico. Para cada fila devolvé básico mensual, no remunerativo mensual, valor hora y no remunerativo por hora como números (formato argentino: el punto separa miles y la coma decimales; «$ 6.919,91» → 6919.91). Extraé el adicional por jornada nocturna del Art. 54 (valor por hora y su parte no remunerativa) y los porcentajes de los artículos 50 (presentismo), 51 (antigüedad por año y años mínimos) y 63 (recargo de feriados expresado en veces). No inventes valores: si algo no figura, omitilo y agregá una advertencia. Respondé solo con el JSON del esquema.

**Validaciones del servidor sobre la escala extraída** (generan advertencias visibles en la comparativa, no bloquean salvo indicación):

- Todo importe > 0 (bloqueante); códigos de puesto enteros y únicos dentro de la versión (bloqueante); debe existir al menos una fila (bloqueante).
- `valorHora` debe estar dentro de ±1 % de `basicoMensual / 190`; `noRemHora` dentro de ±1 % de `noRemMensual / 190`.
- Variación > 25 % respecto de la versión vigente en algún valor → advertencia.
- Puestos que estaban en la vigente y faltan en la nueva → advertencia (incluido el del usuario).

---

## 10. Pautas arquitectónicas

La aplicación se organiza en capas siguiendo exactamente el modelo de la cátedra. El principio que ordena todo es uno solo: **cada regla de negocio vive en un único lugar, la capa de servicios.** Las demás capas son adaptadores finos que no deciden, no calculan y no validan reglas.

### 10.1 Capas y responsabilidades

| Capa | Qué hace | Qué no hace |
| --- | --- | --- |
| Acceso a datos (`lib/db/`) | Define el esquema Drizzle, las migraciones y la conexión (`@libsql/client`) | No contiene reglas de negocio ni cálculos salariales |
| Adaptador IA (`lib/ia/`) | Encapsula la llamada al SDK `@google/genai`, reintentos, timeouts y validación del JSON crudo | No persiste en la base ni calcula horas o importes |
| Servicios (`lib/servicios/`) | Valida la entrada con Zod, verifica el rol y la propiedad del recurso, aplica las reglas, abre transacciones y devuelve los datos con la forma pública de la API | No conoce HTTP, cookies, `Request`/`Response` ni componentes React |
| Adaptadores (`app/api/`, `lib/acciones/`) | Exigen sesión, leen parámetros, JSON o `FormData`, llaman a un servicio y traducen el resultado o el error | No repiten validaciones ni reglas de negocio |
| Interfaz (`app/(app)/`, `components/`) | Muestra datos, adelanta validaciones con Zod y avisa resultados | No reemplaza ningún control del servidor ni formatea por su cuenta |

### 10.2 Servicios e invariantes únicas

- Un módulo por parte del dominio en `lib/servicios/`: `autenticacion.ts`, `usuarios.ts`, `perfiles.ts`, `escalas.ts`, `feriados.ts`, `jornadas.ts`, `importaciones-horarios.ts`, `importaciones-convenio.ts`, `liquidaciones.ts`, `tablero.ts`, `alertas.ts` y `auditoria.ts`.
- Cada función de servicio recibe el **usuario autenticado** (`UsuarioSesion | null` solo en login) y los **datos sin validar**, y sigue siempre el mismo orden: **valida con el esquema Zod → verifica el permiso y la propiedad → aplica las reglas → graba auditoría si muta → devuelve el resultado**.
- Toda operación que toca más de una tabla se resuelve en **una transacción** (`db.transaction(async (tx) => ...)`): o se graba todo o nada.
- **Cada invariante crítico pasa por una única función pura o transaccional:**
  1. `clasificarJornada()` (`lib/dominio/clasificador-jornada.ts`, función pura): calcula minutos totales, nocturnos, feriado, adicionales e incumplimiento. Altas manuales, ediciones, reclasificaciones por feriado e importaciones de PDF la llaman; nadie calcula minutos por fuera.
  2. `calcularLiquidacion()` (`lib/dominio/motor-liquidacion.ts`, función pura): calcula todos los conceptos remunerativos, no remunerativos, retenciones, redondeo y neto. El simulador, los borradores, el cierre de liquidación y los tests de conciliación llaman a esta única función.
  3. `resolverEscalaVigente(tx, periodo)` (`lib/servicios/escalas.ts`): obtiene la única versión activa cuya `vigenciaDesde <= periodo` sea máxima.
  4. `reclasificarJornadasPorFeriado(tx, fecha)` (`lib/servicios/jornadas.ts`): recalcula en la misma transacción todas las jornadas de períodos abiertos afectadas cuando se crea, edita o desactiva un feriado.
  5. `registrarAuditoria(tx, entrada)` (`lib/servicios/auditoria.ts`): asienta `antes` y `despues` en cada mutación relevante.
- Cada función de servicio lleva un comentario JSDoc que cita el requerimiento o la regla que implementa (por ejemplo, `/** Implementa RF-L6 y Regla 6.4 */`).

### 10.3 Adaptadores: API REST y Server Actions

- **Route Handlers (`lib/http/ruta.ts`).** Un envoltorio común `conRuta({ rol?, publico? }, handler)` exige la sesión (salvo `publico: true`), resuelve `params`, parsea JSON o `FormData` y convierte cualquier `ApiError` (o `ZodError`) al formato estándar de la sección 11.1. Con eso, cada archivo `route.ts` queda en pocas líneas: llamar al servicio y devolver `NextResponse.json(...)`.
- **Server Actions (`lib/acciones/`).** Un envoltorio equivalente `conAccion(fn)` devuelve `{ ok: true, data }` o `{ ok: false, error }` sin lanzar excepciones no controladas, para que el formulario pinte los errores junto a cada campo.
- Rutas y acciones llaman **exactamente a los mismos servicios**. Si la misma lógica aparece en dos adaptadores, se mueve al servicio.

### 10.4 Validación y errores

- Todos los esquemas de Zod viven en `lib/esquemas/` (compartidos entre cliente y servidor).
- Los esquemas de alta y edición usan `.strict()` para rechazar campos no previstos: así se cumple automáticamente que `minutosNocturnos`, `neto` o `passwordHash` se rechacen con `422 VALIDACION` si alguien los envía en un `POST` o `PATCH`.
- Los servicios lanzan una única clase `ApiError(status, code, message, details?)` (`lib/errores.ts`) con los códigos de la sección 11.9. Cualquier excepción no controlada se registra en `console.error` del servidor y devuelve `500 ERROR_INTERNO` sin filtrar trazas internas ni claves al cliente.

### 10.5 Sesión y permisos

- El usuario se resuelve contra la base de datos **en cada pedido** (`obtenerUsuarioActual()`): un usuario desactivado o cuyo rol cambió pierde el acceso en el acto, aunque conserve la cookie firmada.
- La protección tiene **tres barreras**:
  1. `proxy.ts` en la raíz redirige a `/login` si falta o es inválida la cookie firmada en rutas protegidas (en Next.js actual se usa `proxy.ts`; si la versión instalada usa `middleware.ts`, usá la convención correspondiente de esa versión y documentalo en `README.md`).
  2. El layout `(app)/layout.tsx` y cada Server Component comprueban que exista un usuario activo.
  3. **Cada servicio verifica el rol y la propiedad del registro**, respondiendo `403 SIN_PERMISO` o `404 NO_ENCONTRADO` aunque se invoque la API directamente.

### 10.6 Interfaz y componentes

- Las páginas de lectura son **Server Components** que llaman directamente a los servicios. Filtros, mes seleccionado (`?mes=2026-10`), año y paginado viven en los `searchParams` de la URL para poder recargar y compartir enlaces.
- Los componentes interactivos son **Client Components** chicos y enfocados (`BarraMensualChart`, `DetalleDiaSheet`, `SubidorPdf`, `TablaRevisionHorarios`, `ComparadorEscala`, `SimuladorLiquidacion`). Las mutaciones simples usan Server Actions; las vistas previas en vivo (`POST /api/jornadas/clasificacion`, `GET /api/liquidaciones/simulacion`), la subida de PDFs (`multipart/form-data`) y la descarga de PDF consumen la API REST.
- Un hook común `useFormularioAccion` resuelve errores por campo (primero Zod en cliente, luego `details` del servidor), estado `enviando` y notificaciones `toast` (`sonner`).
- Las pantallas se arman con componentes de `shadcn/ui`, **primitivas de maquetación propias** en `components/ui/layout.tsx` (`Contenedor`, `Pila`, `Fila`, `Grilla`, `Texto`, `Titulo`) y componentes del dominio. **Las páginas (`page.tsx`) no llevan etiquetas HTML sueltas (`div`, `span`, `p`, `h1`)**: usan únicamente primitivas, componentes de `shadcn/ui` y componentes del dominio, estilizados con clases de Tailwind.
- Lo repetido se resuelve una sola vez en `components/compartidos/`: `EncabezadoPagina`, `EstadoVacio`, `EstadoError`, `EsqueletoListado`, `DialogoConfirmacion`, `CampoFormulario`, `CampoImporte`, `CampoHora`, `InsigniaEstado` y `Paginador`.
- Todos los formateadores viven en un único módulo `lib/formato.ts` (`formatearPesos`, `formatearHoras`, `formatearMinutos`, `formatearFecha`, `formatearPeriodo`, `formatearCuil`, `numeroALetrasPesos`). Ningún componente formatea importes o fechas por su cuenta.

### 10.7 Datos iniciales

El script `scripts/seed.ts` crea usuarios, perfiles, escalas, feriados, jornadas y liquidaciones **invocando los mismos servicios y funciones puras** de la aplicación. Así las clasificaciones horarias, los snapshots de liquidación y la auditoría cumplen todas las reglas desde el primer arranque, y el seed actúa como prueba integral.

### 10.8 Lista de control arquitectónica (verificación obligatoria)

1. Ningún `route.ts` ni Server Action contiene fórmulas salariales, cálculos de minutos ni consultas directas a Drizzle: solo llaman a un servicio.
2. Un usuario con rol `trabajador` que invoca `POST /api/escalas`, `POST /api/escalas/importar`, `POST /api/feriados` o `/api/usuarios` recibe `403 SIN_PERMISO`.
3. Un usuario que intenta leer o modificar una jornada, importación o liquidación de otro usuario recibe `404 NO_ENCONTRADO` (incluso siendo `admin`).
4. Si falla la confirmación de una importación de horarios o de convenio a mitad de camino, la transacción hace rollback y no quedan jornadas ni filas de escala huérfanas.
5. Una liquidación `cerrada` conserva exactamente su `neto` y sus `conceptos` aunque luego se cargue una nueva escala o se edite el perfil.
6. El mismo esquema Zod valida en el formulario y en el servidor, y rechaza campos no permitidos.
7. Cada regla salarial (porcentajes, bases, nocturnidad, feriados, Obra Social) vive en `lib/dominio/` y está cubierta por tests automáticos en `tests/`.

---

## 11. API REST

### 11.1 Convenciones

La API vive bajo `/api`, habla JSON (salvo las dos rutas de subida de PDF que reciben `multipart/form-data` y la ruta de descarga de PDF que devuelve `application/pdf`) y se implementa con Route Handlers de Next.js (`runtime = "nodejs"`).

- **Formato.** JSON en `camelCase`.
- **Sesión.** Cookie `sigch_session` (`httpOnly`, `SameSite=Lax`, `Secure` en producción, JWT HS256 firmado con `SESSION_SECRET`). Toda ruta exige sesión salvo `POST /api/auth/login`; sin sesión responde `401 NO_AUTENTICADO`.
- **Roles.** `admin` o `trabajador`. Ruta exclusiva de admin → `403 SIN_PERMISO`.
- **Importes, horas y porcentajes.** Importes siempre **enteros en centavos** (`30804557` = `$ 308.045,57`); duraciones en **minutos enteros** y unidades de liquidación en **centésimas de hora enteras** (`4781` = `47,81 hs`); porcentajes en **puntos básicos enteros** (`1333` = `13,33 %`). La API nunca devuelve importes en coma flotante (la única excepción es el payload intermedio crudo de Gemini antes de convertir a centavos, guardado en `resultadoIa`).
- **Fechas.** Timestamps en ISO 8601 UTC (`2026-11-30T14:20:00Z`); fechas de negocio en `AAAA-MM-DD`; períodos y vigencias en `AAAA-MM`; horas en `HH:mm`.
- **Paginación.** `page` (desde 1) y `pageSize` (por defecto 20, máximo 100):
  ```json
  { "data": [], "page": 1, "pageSize": 20, "total": 42 }
  ```
- **Errores.** Formato único en toda la API:
  ```json
  {
    "error": {
      "code": "VALIDACION",
      "message": "Hay campos con errores.",
      "details": [{ "campo": "inicio", "mensaje": "Usá el formato HH:mm." }]
    }
  }
  ```

### 11.2 Resumen de endpoints (40 operaciones REST)

| Método | Ruta | Rol | Requerimiento |
| --- | --- | --- | --- |
| POST | `/api/auth/login` | Público | RF-U1 |
| POST | `/api/auth/logout` | Ambos | RF-U1 |
| GET | `/api/auth/me` | Ambos | RF-U2 |
| PUT | `/api/auth/password` | Ambos | RF-U5 |
| GET | `/api/usuarios` | Admin | RF-U4 |
| POST | `/api/usuarios` | Admin | RF-U4 |
| PATCH | `/api/usuarios/{id}` | Admin | RF-U4 |
| POST | `/api/usuarios/{id}/reset-password` | Admin | RF-U5 |
| GET | `/api/perfil` | Ambos | RF-P1, RF-P2 |
| PUT | `/api/perfil` | Ambos | RF-P1, RF-P2 |
| GET | `/api/escalas/vigente` | Ambos | RF-E1 |
| GET | `/api/escalas` | Ambos | RF-E2 |
| POST | `/api/escalas` | Admin | RF-E6 |
| GET | `/api/escalas/{id}` | Ambos | RF-E1, RF-E2 |
| PATCH | `/api/escalas/{id}` | Admin | RF-E6 |
| POST | `/api/escalas/importar` | Admin | RF-E3, RF-E4 |
| GET | `/api/feriados` | Ambos | RF-F1, RF-F2 |
| POST | `/api/feriados` | Admin | RF-F3 |
| PATCH | `/api/feriados/{id}` | Admin | RF-F3 |
| GET | `/api/jornadas` | Ambos | RF-J1 |
| POST | `/api/jornadas` | Ambos | RF-J2 a RF-J5 |
| POST | `/api/jornadas/clasificacion` | Ambos | RF-J2, RF-J3 |
| GET | `/api/jornadas/{id}` | Ambos | RF-J1 |
| PATCH | `/api/jornadas/{id}` | Ambos | RF-J2 a RF-J5 |
| DELETE | `/api/jornadas/{id}` | Ambos | RF-J5 |
| POST | `/api/jornadas/importar` | Ambos | RF-H1 a RF-H3 |
| GET | `/api/importaciones/{id}` | Ambos | RF-H3, RF-E4 |
| PATCH | `/api/importaciones/{id}` | Ambos | RF-H3, RF-E4 |
| POST | `/api/importaciones/{id}/confirmar` | Ambos* | RF-H5, RF-E5 (*convenio: Admin) |
| POST | `/api/importaciones/{id}/descartar` | Ambos* | RF-H5, RF-E5 (*convenio: Admin) |
| GET | `/api/liquidaciones/simulacion` | Ambos | RF-L1 |
| GET | `/api/liquidaciones` | Ambos | RF-L9 |
| POST | `/api/liquidaciones` | Ambos | RF-L2 |
| GET | `/api/liquidaciones/{id}` | Ambos | RF-L3 |
| PATCH | `/api/liquidaciones/{id}` | Ambos | RF-L4, RF-L5 |
| POST | `/api/liquidaciones/{id}/cerrar` | Ambos | RF-L6 |
| POST | `/api/liquidaciones/{id}/anular` | Ambos | RF-L7 |
| GET | `/api/liquidaciones/{id}/pdf` | Ambos | RF-L8 |
| GET | `/api/tablero` | Ambos | RF-T1 a RF-T3, RF-A1 |
| GET | `/api/auditoria` | Admin | Regla 6.1.7 |

### 11.3 Autenticación, usuarios y perfil

- `POST /api/auth/login`: recibe `{ email, password }`; responde `200` con `{ id, nombre, email, rol, perfilCompleto }` y `Set-Cookie`. Si falla (no existe, clave incorrecta o inactivo), responde `401 CREDENCIALES_INVALIDAS` con idéntico mensaje.
- `POST /api/auth/logout`: `204`, borra la cookie.
- `GET /api/auth/me`: `200` con usuario y resumen de perfil; `401` sin sesión.
- `PUT /api/auth/password`: `{ actual, nueva }` (mínimo 8 caracteres) → `204`; `422 CONTRASENA_ACTUAL_INCORRECTA`.
- `GET /api/usuarios`, `POST /api/usuarios`, `PATCH /api/usuarios/{id}`, `POST /api/usuarios/{id}/reset-password`: igual que el modelo de cátedra (`409 EMAIL_DUPLICADO`, `422 OPERACION_SOBRE_SI_MISMO` si un admin intenta quitarse el rol o desactivarse).
- `GET /api/perfil`: devuelve el perfil laboral del usuario conectado junto con el cálculo en vivo de antigüedad (`aniosCumplidos`, `porcentajeBp`, `proximoSaltoFecha`) y los datos del puesto en la escala vigente.
- `PUT /api/perfil`: `{ nombrePlanilla, aliasPlanilla, legajo?, cuil?, codigoPuesto, fechaIngreso, jornada, obraSocial }`. Valida formato de CUIL si viene (`11` dígitos con dígito verificador módulo 11 o vacío) y que `codigoPuesto` exista en alguna versión activa (`422 PUESTO_INEXISTENTE`).

### 11.4 Escalas salariales y feriados

- `GET /api/escalas/vigente?periodo=2026-11`: devuelve la versión vigente para ese `AAAA-MM` (por defecto el mes actual en Argentina) con todas sus `filas` y `parametros`. Si no hay ninguna versión con `vigenciaDesde <= periodo`, devuelve `404 ESCALA_NO_VIGENTE`.
- `GET /api/escalas`: lista todas las versiones (con cantidad de puestos y si está `enUsoPorLiquidacionCerrada`).
- `POST /api/escalas` (admin): crea una versión manual `{ nombre, convenio, rama, vigenciaDesde, parametros, filas }`. Verifica unicidad de `vigenciaDesde` entre activas (`409 VIGENCIA_DUPLICADA`) y códigos de puesto únicos dentro de la versión.
- `PATCH /api/escalas/{id}` (admin): edita o desactiva (`activa: false`) una versión, salvo que esté referenciada por alguna liquidación `cerrada` (`409 ESCALA_EN_USO`).
- `GET /api/feriados?anio=2026`: devuelve los feriados guardados de ese año **más** el Día del Gremio calculado para ese año si aún no figura en la tabla (indicando `calculado: true`).
- `POST /api/feriados` y `PATCH /api/feriados/{id}` (admin): alta/edición/desactivación en transacción junto con `reclasificarJornadasPorFeriado()`. Fecha repetida → `409 FERIADO_DUPLICADO`.

### 11.5 Jornadas

#### Objeto Jornada

```json
{
  "id": 18,
  "fecha": "2026-10-03",
  "diaSemana": "sábado",
  "tipo": "trabajada",
  "inicio": "16:00",
  "fin": "23:30",
  "cruzaMedianoche": false,
  "programadoInicio": "16:00",
  "programadoFin": "23:30",
  "minutosTotales": 450,
  "minutosNocturnos": 150,
  "minutosFeriado": 0,
  "minutosAdicionales": 0,
  "centesimasTotales": 750,
  "centesimasNocturnas": 250,
  "incumplida": false,
  "esFeriado": false,
  "nombreFeriado": null,
  "origen": "pdf_ia",
  "importeEstimado": 5482012,
  "observacion": null
}
```

- `GET /api/jornadas?mes=2026-10` (o `desde` y `hasta`): lista las jornadas del usuario en el rango, ordenadas por `fecha` e `inicio`, más el resumen acumulado del período y `periodoCerrado: boolean`.
- `POST /api/jornadas/clasificacion`: recibe `{ fecha, tipo, inicio?, fin?, programadoInicio?, programadoFin?, minutosAdicionales? }` y devuelve en vivo los minutos clasificados, si el día es feriado y el `importeEstimado`, sin guardar.
- `POST /api/jornadas`, `PATCH /api/jornadas/{id}`, `DELETE /api/jornadas/{id}`: validan que la fecha no pertenezca a una liquidación `cerrada` (`409 PERIODO_CERRADO`) y que la franja no se solape con otra jornada trabajada del mismo usuario (`409 JORNADA_SUPERPUESTA`).

### 11.6 Importaciones con Gemini (horarios y convenio)

- `POST /api/jornadas/importar`: `multipart/form-data` con `archivo` (PDF ≤ 4 MB) y opcionales `mesSugerido` (`AAAA-MM`) y `nombreObjetivo` (para reprocesar eligiendo otro nombre de la planilla).
  1. Verifica perfil completo (`422 PERFIL_INCOMPLETO`), tamaño (`413 ARCHIVO_DEMASIADO_GRANDE`) y cabecera `%PDF-` (`422 ARCHIVO_INVALIDO`).
  2. Calcula `sha256`; si ya hay un `borrador` del usuario con ese hash y mismo `nombreObjetivo`, lo devuelve (`200`).
  3. Llama a `extraerJsonDePdf` (horarios). Si `empleadoEncontrado === false`, graba la importación en `borrador` con la lista `empleadosDetectados` y responde `422 EMPLEADO_NO_ENCONTRADO_EN_PDF` incluyendo `{ importacionId, empleadosDetectados }` en `details` para que la UI permita elegir el nombre y reintentar.
  4. Para cada turno extraído, ejecuta `clasificarJornada()` en el servidor y detecta si en esa fecha ya existen jornadas del usuario (`conflicto: true`) o si cae en período cerrado.
  5. Guarda en `importaciones` (`estado: "borrador"`, `propuesta` con los turnos enriquecidos) y responde `201` con la importación lista para revisar en `/jornadas/importar/[id]`.
- `POST /api/escalas/importar` (admin): `multipart/form-data` con `archivo` (PDF ≤ 4 MB). Extrae con Gemini, convierte a centavos y puntos básicos, ejecuta las validaciones de la sección 9.3, construye el objeto `comparativa` contra la versión vigente actual y guarda la importación en `borrador` (`201`).
- `GET /api/importaciones/{id}`: devuelve la importación, su `propuesta` actual, advertencias y conflictos en vivo.
- `PATCH /api/importaciones/{id}`: permite guardar ediciones sobre la `propuesta` (filas agregadas/modificadas/quitadas, `vigenciaDesde`, política de conflicto `politicaConflicto: "omitir" | "reemplazar"`) revalidando y reclasificando en el servidor.
- `POST /api/importaciones/{id}/confirmar`:
  - Si `tipo === "horarios"`: en **una transacción**, verifica que ninguna fecha a escribir esté en período cerrado (`409 PERIODO_CERRADO`), aplica `omitir` o `reemplazar` en fechas con jornadas previas, inserta las jornadas con `importacionId`, marca la importación `confirmada` y registra auditoría.
  - Si `tipo === "convenio"` (solo `admin`): en **una transacción**, verifica `vigenciaDesde` libre (`409 VIGENCIA_DUPLICADA`), crea `versiones_escala` y sus `escala_filas`, marca la importación `confirmada` y registra auditoría.
- `POST /api/importaciones/{id}/descartar`: marca `descartada` (`409 IMPORTACION_PROCESADA` si ya estaba confirmada o descartada).

### 11.7 Liquidaciones y pre-recibo

- `GET /api/liquidaciones/simulacion?periodo=2026-10&tipo=q1&presentismo=auto`: calcula y devuelve en vivo el pre-recibo completo sin persistir.
- `POST /api/liquidaciones`: `{ periodo, tipo, presentismoModo?, netoOficial?, observacion? }`. Verifica que no exista otra liquidación activa superpuesta (`409 LIQUIDACION_EXISTENTE`), crea la liquidación en `borrador` y responde `201` con el cálculo completo.

#### Respuesta de una liquidación (`GET /api/liquidaciones/{id}` y simulación)

```json
{
  "id": 1,
  "periodo": "2026-10",
  "tipo": "q1",
  "estado": "cerrada",
  "presentismoModo": "auto",
  "presentismoAplicado": false,
  "motivoSinPresentismo": "El presentismo se liquida al cierre mensual / 2.ª quincena.",
  "escala": { "id": 1, "nombre": "Octubre 2026 — Servicios Rápidos", "vigenciaDesde": "2026-10" },
  "empleado": {
    "nombrePlanilla": "DEMO, TRABAJADOR",
    "legajo": "1988",
    "cuil": null,
    "puesto": { "codigo": 30, "nombre": "Empleado B" },
    "fechaIngreso": "2022-02-01",
    "antiguedadAnios": 4,
    "antiguedadPctBp": 400,
    "jornada": "parcial",
    "obraSocial": "OS PERSONAL MOSAISTA"
  },
  "resumenHoras": {
    "jornadasTrabajadas": 7,
    "minutosTotales": 2869,
    "centesimasTotales": 4781,
    "centesimasNocturnas": 167,
    "centesimasFeriado": 0,
    "centesimasAdicionales": 0
  },
  "conceptos": [
    { "codigo": 1, "descripcion": "HS BASICAS NORMALES", "tipo": "remunerativo", "unidades": 4781, "valorUnitario": 644312, "porcentajeBp": null, "importe": 30804557 },
    { "codigo": 2, "descripcion": "ADIC. NOCTURNO", "tipo": "remunerativo", "unidades": 167, "valorUnitario": 68560, "porcentajeBp": null, "importe": 114495 },
    { "codigo": 32, "descripcion": "RECARGO HRS NOCT", "tipo": "remunerativo", "unidades": null, "valorUnitario": null, "porcentajeBp": 1333, "importe": 15262 },
    { "codigo": 95, "descripcion": "ADICIONAL ANTIGUEDAD", "tipo": "remunerativo", "unidades": null, "valorUnitario": null, "porcentajeBp": 400, "importe": 1237373 },
    { "codigo": 424, "descripcion": "ASIGNACION EXTRA NO REM", "tipo": "no_remunerativo", "unidades": 4781, "valorUnitario": 47679, "porcentajeBp": null, "importe": 2279533 },
    { "codigo": 430, "descripcion": "AD. HS NOCT. NO REM", "tipo": "no_remunerativo", "unidades": 167, "valorUnitario": 5073, "porcentajeBp": null, "importe": 8472 },
    { "codigo": 200, "descripcion": "JUBILACION", "tipo": "retencion", "unidades": null, "valorUnitario": null, "porcentajeBp": 1100, "importe": 3538886 },
    { "codigo": 201, "descripcion": "LEY 19.032", "tipo": "retencion", "unidades": null, "valorUnitario": null, "porcentajeBp": 300, "importe": 965151 },
    { "codigo": 203, "descripcion": "APORTE SINDICAL", "tipo": "retencion", "unidades": null, "valorUnitario": null, "porcentajeBp": 300, "importe": 1033791 },
    { "codigo": 999, "descripcion": "Redondeo", "tipo": "redondeo", "unidades": null, "valorUnitario": null, "porcentajeBp": null, "importe": 36 }
  ],
  "totales": {
    "remunerativo": 32171687,
    "subtotalNoRemunerativo": 2288005,
    "redondeo": 36,
    "noRemunerativo": 2288041,
    "bruto": 34459728,
    "retenciones": 5537828,
    "neto": 28921900,
    "netoEnLetras": "DOSCIENTOS OCHENTA Y NUEVE MIL DOSCIENTOS DIECINUEVE"
  },
  "netoOficial": 28921900,
  "diferenciaOficial": 0
}
```

- `PATCH /api/liquidaciones/{id}`: en `borrador` permite cambiar `presentismoModo`, `netoOficial` y `observacion`; en `cerrada` solo `netoOficial` y `observacion` (`409 LIQUIDACION_CERRADA` si intenta cambiar otra cosa).
- `POST /api/liquidaciones/{id}/cerrar`: recalcula en transacción, persiste `snapshot`, `liquidacion_conceptos` y totales, y pasa a `cerrada` (`409 LIQUIDACION_CERRADA` / `409 LIQUIDACION_ANULADA` si no estaba en `borrador`).
- `POST /api/liquidaciones/{id}/anular`: `{ motivo }` obligatorio → marca `anulada` y libera el período (`409 LIQUIDACION_ANULADA` si ya lo estaba).
- `GET /api/liquidaciones/{id}/pdf`: devuelve el archivo binario `application/pdf` (`Content-Disposition: attachment; filename="prerecibo-2026-10-q1.pdf"`).

### 11.8 Tablero

`GET /api/tablero?mes=2026-10` devuelve en una sola respuesta todo lo necesario para la pantalla principal:

- `mes`: `"2026-10"`, `escalaVigente`, `antiguedad`.
- `indicadores`: minutos y centésimas del mes (totales, comunes, nocturnos, feriado, adicionales), días trabajados, estado del presentismo, estimación de `q1`, `q2` y `mensual` (bruto y neto).
- `diasMes`: arreglo con **todos los días del mes** (28 a 31 elementos, sin huecos, con `0` donde no hubo trabajo) para alimentar directamente el gráfico apilado de Chart.js; cada elemento incluye `fecha`, `dia`, `diaSemana`, `esFeriado`, `nombreFeriado`, `quincena` (`1` o `2`), `horasComunes`, `horasNocturnas`, `horasFeriado`, `horasAdicionales`, `importeEstimado` y el arreglo `jornadas` de ese día para abrir el detalle al clic sin otra consulta.
- `resumenAnual`: los **12 meses del año** de `mes` (`01` a `12`) con horas totales y neto estimado por mes.
- `alertas`: arreglo de alertas activas calculadas por `RF-A1`.

### 11.9 Códigos de error

| HTTP | `code` | Significado |
| --- | --- | --- |
| 400 | `JSON_INVALIDO` | Cuerpo mal formado |
| 401 | `NO_AUTENTICADO` | Falta sesión o venció |
| 401 | `CREDENCIALES_INVALIDAS` | Login rechazado |
| 403 | `SIN_PERMISO` | El rol no alcanza para la operación |
| 404 | `NO_ENCONTRADO` | El recurso no existe o pertenece a otro usuario |
| 404 | `ESCALA_NO_VIGENTE` | No existe versión de escala para el período solicitado |
| 409 | `EMAIL_DUPLICADO` | Email de usuario repetido |
| 409 | `VIGENCIA_DUPLICADA` | Ya existe una versión activa con esa `vigenciaDesde` |
| 409 | `ESCALA_EN_USO` | La versión está asociada a una liquidación cerrada |
| 409 | `FERIADO_DUPLICADO` | Ya existe un feriado en esa fecha |
| 409 | `JORNADA_SUPERPUESTA` | La franja horaria se solapa con otra jornada del mismo día |
| 409 | `PERIODO_CERRADO` | La fecha pertenece a una liquidación cerrada |
| 409 | `IMPORTACION_PROCESADA` | La importación ya fue confirmada o descartada |
| 409 | `LIQUIDACION_EXISTENTE` | Ya hay una liquidación activa superpuesta para ese período |
| 409 | `LIQUIDACION_CERRADA` | No se puede modificar una liquidación cerrada |
| 409 | `LIQUIDACION_ANULADA` | La liquidación ya estaba anulada |
| 413 | `ARCHIVO_DEMASIADO_GRANDE` | El PDF supera 4 MB |
| 422 | `VALIDACION` | Campos inválidos o no permitidos (`details` por campo) |
| 422 | `ARCHIVO_INVALIDO` | El archivo no es un PDF válido (`%PDF-`) |
| 422 | `PERFIL_INCOMPLETO` | Falta puesto o fecha de ingreso en el perfil laboral |
| 422 | `PUESTO_INEXISTENTE` | El código de puesto no existe en la escala |
| 422 | `EMPLEADO_NO_ENCONTRADO_EN_PDF` | Gemini no halló al trabajador en el PDF (`details` trae nombres detectados) |
| 422 | `CONTRASENA_ACTUAL_INCORRECTA` | Cambio de contraseña rechazado |
| 422 | `OPERACION_SOBRE_SI_MISMO` | Un admin intenta desactivarse o quitarse el rol |
| 502 | `IA_RESPUESTA_INVALIDA` | Gemini devolvió un JSON que no pasa la validación |
| 503 | `IA_NO_CONFIGURADA` | `GEMINI_API_KEY` vacía o ausente |
| 503 | `IA_NO_DISPONIBLE` | Fallo de red o cuota agotada en Gemini tras los reintentos |
| 500 | `ERROR_INTERNO` | Falla inesperada (registrada en servidor, nunca expuesta) |

### 11.10 Estructura de archivos del proyecto

```text
├── app/
│   ├── (auth)/login/page.tsx
│   ├── (app)/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── perfil/page.tsx
│   │   ├── jornadas/
│   │   │   ├── page.tsx
│   │   │   └── importar/
│   │   │       ├── page.tsx
│   │   │       └── [id]/page.tsx
│   │   ├── liquidaciones/
│   │   │   ├── page.tsx
│   │   │   ├── simulador/page.tsx
│   │   │   └── [id]/page.tsx
│   │   ├── convenio/
│   │   │   ├── page.tsx
│   │   │   ├── versiones/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [id]/page.tsx
│   │   │   └── importar/
│   │   │       ├── page.tsx
│   │   │       └── [id]/page.tsx
│   │   ├── feriados/page.tsx
│   │   └── usuarios/
│   │       ├── page.tsx
│   │       └── auditoria/page.tsx
│   ├── offline/page.tsx
│   ├── manifest.ts
│   └── api/
│       ├── auth/{login,logout,me,password}/route.ts
│       ├── usuarios/route.ts y usuarios/[id]/{route.ts,reset-password/route.ts}
│       ├── perfil/route.ts
│       ├── escalas/{route.ts,vigente/route.ts,importar/route.ts,[id]/route.ts}
│       ├── feriados/{route.ts,[id]/route.ts}
│       ├── jornadas/{route.ts,clasificacion/route.ts,importar/route.ts,[id]/route.ts}
│       ├── importaciones/[id]/{route.ts,confirmar/route.ts,descartar/route.ts}
│       ├── liquidaciones/{route.ts,simulacion/route.ts,[id]/{route.ts,cerrar/route.ts,anular/route.ts,pdf/route.ts}}
│       ├── tablero/route.ts
│       └── auditoria/route.ts
├── components/
│   ├── ui/                  # shadcn/ui + layout.tsx (primitivas sin HTML suelto en páginas)
│   ├── compartidos/         # Encabezado, estados, confirmaciones, campos, paginador
│   ├── navegacion/          # SidebarPC, BarraInferiorMovil, BarraSuperior, CampanaAlertas
│   ├── tablero/             # BarraMensualChart, BarraAnualChart, DetalleDiaSheet, GrillaIndicadores
│   ├── jornadas/            # ModalJornada, SubidorPdfHorarios, TablaRevisionHorarios
│   ├── convenio/            # TablaEscala, SubidorPdfConvenio, ComparadorEscala, ModalNuevaEscala
│   └── liquidaciones/       # VistaEspejoRecibo, SimuladorCliente, DocumentoPdfRecibo
├── lib/
│   ├── db/                  # schema.ts, index.ts, migraciones
│   ├── dominio/             # clasificador-jornada.ts, motor-liquidacion.ts, feriados-reglas.ts, antiguedad.ts
│   ├── esquemas/            # Zod compartido (auth, perfil, jornadas, escalas, feriados, liquidaciones, ia)
│   ├── servicios/           # Un módulo por agregado del dominio
│   ├── ia/                  # gemini.ts, prompts.ts
│   ├── http/                # ruta.ts, sesion.ts
│   ├── acciones/            # Server Actions finas
│   ├── errores.ts
│   └── formato.ts
├── public/
│   ├── sw.js
│   └── icons/               # icon-192.png, icon-512.png, maskable-512.png, apple-touch-icon.png
├── scripts/
│   ├── seed.ts
│   ├── reset-db.ts
│   └── generar-pdf-ejemplo.ts
└── tests/
    ├── clasificador-jornada.test.ts
    ├── motor-liquidacion-conciliacion.test.ts
    ├── servicios-integracion.test.ts
    └── ia-parser.test.ts
```

---

## 12. Hitos, suite obligatoria de pruebas, datos reales del seed y entregables

### 12.1 Los cuatro hitos de construcción (ejecutar en este orden)

1. **Hito 1 — Base, autenticación, perfil laboral y PWA (Paquete 1):** inicialización de Next.js + TypeScript + Tailwind + shadcn/ui + Drizzle + Vitest; esquema completo de las 10 tablas y migración inicial; sesión JWT en cookie `httpOnly`, `proxy.ts`, usuarios, perfil laboral con cálculo de antigüedad, layout híbrido (Sidebar PC + Bottom Bar móvil), primitivas de maquetación, `manifest.ts`, íconos PNG generados programáticamente y `public/sw.js`.
2. **Hito 2 — Motor normativo CCT 329/2000, jornadas y liquidación exacta (Paquetes 2 y 3):** escalas versionadas, feriados + Día del Gremio automático, `clasificarJornada()`, ABM de jornadas, `calcularLiquidacion()`, simulador, emisión/cierre/anulación de pre-recibo, vista espejo, impresión y descarga de PDF (`@react-pdf/renderer`), y **toda la suite de conciliación 12.2 pasando en verde**.
3. **Hito 3 — Inteligencia documental con Google Gemini (Paquetes 4 y 5):** conector único `lib/ia/gemini.ts` con reintentos y esquemas estructurados, importación de PDF de horarios con revisión editable y manejo de conflictos, importación de PDF de convenio con comparativa «Antes vs. Después» y aplicación de nueva vigencia, respaldo manual completo y script `pnpm run pdf:ejemplo` que genera un PDF de horarios de prueba listo para subir en la interfaz.
4. **Hito 4 — Barra mensual interactiva, alertas, seed completo y cierre (Paquetes 6, 7 y 8):** tablero con KPIs, gráfico apilado diario y anual en Chart.js con apertura de `DetalleDiaSheet` al clic y alternativa accesible por teclado, centro de alertas in-app, auditoría, seed completo, verificación de `pnpm build` y redacción de `README.md`.

### 12.2 Suite obligatoria de pruebas (`pnpm test` — Vitest)

Deben existir y pasar al 100 % como mínimo estos cuatro archivos de pruebas:

1. **`tests/motor-liquidacion-conciliacion.test.ts` — Conciliación exacta al centavo contra los recibos reales:**
   - **Caso 1 — Recibo real 1.ª Quincena Octubre 2026** (Empleado B código `30`, ingreso `2022-02-01` → 4 años = `400` bp, jornada `parcial`, escala Octubre 2026: `valorHora = 644312`, `noRemHora = 47679`, `adicNocturnoHora = 68560`, `adicNocturnoNoRemHora = 5073`, `baseObraSocialMensual = 131449900`; `centesimasTotales = 4781`, `centesimasNocturnas = 167`, `tipo = "q1"`):
     - Cód. 1 (`HS BASICAS NORMALES`): **`30804557`** (`$ 308.045,57`)
     - Cód. 2 (`ADIC. NOCTURNO`): **`114495`** (`$ 1.144,95`)
     - Cód. 32 (`RECARGO HRS NOCT`): **`15262`** (`$ 152,62`)
     - Cód. 95 (`ADICIONAL ANTIGUEDAD`): **`1237373`** (`$ 12.373,73`)
     - `totales.remunerativo`: **`32171687`** (`$ 321.716,87`)
     - Cód. 424 (`ASIGNACION EXTRA NO REM`): **`2279533`** (`$ 22.795,33`)
     - Cód. 430 (`AD. HS NOCT. NO REM`): **`8472`** (`$ 84,72`)
     - Cód. 200 (`JUBILACION`): **`3538886`** (`$ 35.388,86`)
     - Cód. 201 (`LEY 19.032`): **`965151`** (`$ 9.651,51`)
     - Cód. 203 (`APORTE SINDICAL`): **`1033791`** (`$ 10.337,91`)
     - Cód. 210 (`OBRA SOCIAL`): **`0`** (no aplica en `q1`)
     - `totales.retenciones`: **`5537828`** (`$ 55.378,28`)
     - Cód. 999 (`Redondeo`): **`36`** (`$ 0,36`)
     - `totales.noRemunerativo`: **`2288041`** (`$ 22.880,41`)
     - `totales.bruto`: **`34459728`** (`$ 344.597,28`)
     - `totales.neto`: **`28921900`** (**`$ 289.219,00` exactos**)
   - **Caso 2 — Recibo real 2.ª Quincena Octubre 2026** (mismos parámetros, `centesimasTotales = 2244`, `centesimasNocturnas = 20`, `tipo = "q2"`, `presentismoModo = "no"` porque en ese mes real no se abonó premio Art. 50):
     - Cód. 1: **`14458361`** (`$ 144.583,61`) · Cód. 2: **`13712`** (`$ 137,12`) · Cód. 32: **`1828`** (`$ 18,28`) · Cód. 95: **`578956`** (`$ 5.789,56`)
     - `totales.remunerativo`: **`15052857`** (`$ 150.528,57`)
     - Cód. 424: **`1069917`** (`$ 10.699,17`) · Cód. 430: **`1015`** (`$ 10,15`)
     - Cód. 200: **`1655814`** (`$ 16.558,14`) · Cód. 201: **`451586`** (`$ 4.515,86`) · Cód. 203: **`483714`** (`$ 4.837,14`) · Cód. 210 (`OBRA SOCIAL`): **`3943497`** (`$ 39.434,97`)
     - `totales.retenciones`: **`6534611`** (`$ 65.346,11`)
     - Cód. 999 (`Redondeo`): **`22`** (`$ 0,22`) · `totales.noRemunerativo`: **`1070954`** (`$ 10.709,54`) · `totales.bruto`: **`16123811`** (`$ 161.238,11`)
     - `totales.neto`: **`9589200`** (**`$ 95.892,00` exactos**)
   - **Casos 3 a 6 — Escala Noviembre 2026:** cálculo con feriado nacional (+150 % Art. 63), horas adicionales al 50 % y 100 %, presentismo automático del 14 % (Art. 50) sumando `q1 + q2` cuando hay asistencia perfecta, pérdida de presentismo ante ausencia injustificada (pero conservación con `licencia_anual`), y salto de antigüedad de 4 % a 5 % en `2027-02`.
2. **`tests/clasificador-jornada.test.ts`:** turno diurno puro (`09:00–17:00`), mixto post-21:00 (`16:00–23:30` → 450 totales, 150 nocturnos), cruce de medianoche (`18:00–02:00` → 480 totales, 300 nocturnos), madrugada (`04:00–12:00` → 480 totales, 120 nocturnos), cruce de medianoche entrando o saliendo de un feriado (`20:00–02:00` del 24/12 vs. 25/12), Día del Gremio cuando el 12/01 cae miércoles vs. sábado/domingo (traslado al lunes), jornada incumplida y horas adicionales.
3. **`tests/servicios-integracion.test.ts` (contra SQLite temporal/en memoria):** permisos `403` de trabajador sobre rutas admin, aislamiento `404` entre usuarios, bloqueo `409 PERIODO_CERRADO` al tocar jornadas de una quincena cerrada, inmutabilidad de liquidación `cerrada` tras cargar una nueva escala, rollback transaccional de confirmación de importación ante conflicto, y reclasificación automática al dar de alta un feriado.
4. **`tests/ia-parser.test.ts` (con mock del cliente Gemini):** validación Zod de respuestas válidas e inválidas (`502 IA_RESPUESTA_INVALIDA`), empleado no encontrado (`422 EMPLEADO_NO_ENCONTRADO_EN_PDF` con lista de nombres), ausencia de API key (`503 IA_NO_CONFIGURADA`), y generación de la comparativa «Antes vs. Después» entre Octubre 2026 y Noviembre 2026 verificando el incremento del +7,4 % en el básico y el nuevo 2,20 % no remunerativo.

### 12.3 Datos iniciales exactos (`pnpm run db:seed`)

El seed debe ser **idempotente** (si ya existen los datos base, no duplica) y cargar:

1. **Usuarios:** `admin` (`SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`) y `trabajador` (`SEED_TRABAJADOR_EMAIL` / `SEED_TRABAJADOR_PASSWORD`), con el perfil laboral del trabajador configurado en puesto `30` (*Empleado B*), ingreso `2022-02-01`, jornada `parcial`, obra social `OS PERSONAL MOSAISTA`.
2. **Versión de escala 1 — Octubre 2026 (`vigenciaDesde: "2026-10"`, `parcial: false`):** `adicNocturnoHora = 68560` (`$ 685,60`), `adicNocturnoNoRemHora = 5073` (`$ 50,73`), parámetros por defecto de la sección 6.2, y las 16 filas calculadas de modo consistente con Octubre 2026, asegurando que la fila de **Empleado B (30)** tenga exactamente: `basicoMensual = 122389200` (`$ 1.223.892,00`), `noRemMensual = 9060700` (`$ 90.607,00`), `valorHora = 644312` (`$ 6.443,12`), `noRemHora = 47679` (`$ 476,79`), `baseObraSocialMensual = 131449900` (`$ 1.314.499,00`).
3. **Versión de escala 2 — Escala Oficial Noviembre 2026 (`vigenciaDesde: "2026-11"`, CCT N.º 329/2000 — Rama Servicios Rápidos):** `adicNocturnoHora = 73633` (`$ 736,33`), `adicNocturnoNoRemHora = 1620` (`$ 16,20`), parámetros por defecto de la sección 6.2, y las **16 filas oficiales exactas** (importes expresados abajo en pesos; guardarlos en centavos enteros y con `baseObraSocialMensual = basicoMensual`):

   | Orden | Puestos de la fila (`Nombre (código)`) | Básico mensual | No Rem. mensual | Valor hora | No Rem. hora |
   | --- | --- | --- | --- | --- | --- |
   | 1 | Maestro Pastelero (1), Maestro Heladero (6), Cocinero (11), Maestro Pizzero (7) | 2.001.233 | 44.027 | 10.537,82 | 231,83 |
   | 2 | Encargado (26) | 1.784.492 | 39.259 | 9.393,97 | 206,67 |
   | 3 | Líder B (32) | 1.739.734 | 38.274 | 9.156,64 | 201,45 |
   | 4 | Dependiente de Salón (14) | 1.706.632 | 37.546 | 8.980,26 | 197,57 |
   | 5 | Maestro Facturero (5), Oficial Pastelero (2), Rotisero Fiambrero (8) | 1.609.294 | 35.404 | 8.468,02 | 186,30 |
   | 6 | Líder A (31) | 1.497.447 | 32.944 | 7.881,43 | 173,39 |
   | 7 | Oficial de Mantenimiento (24), Líder de Mantenimiento (33), Minutero (12), Parrillero (13) | 1.408.060 | 30.977 | 7.410,81 | 163,04 |
   | 8 | Cajero (16), Postrero (4) | 1.390.172 | 30.584 | 7.312,91 | 160,88 |
   | 9 | Sandwichero (10), Empleado Administrativo (22), Dependiente de Mostrador (15) | 1.338.361 | 29.444 | 7.044,81 | 154,99 |
   | 10 | Ayudante de Mantenimiento (25), Empanadero (9) | 1.337.237 | 29.419 | 7.043,90 | 154,97 |
   | 11 | Empleado B (30) | 1.314.499 | 28.919 | 6.919,91 | 152,24 |
   | 12 | Ayudante Pastelero (3), Dependiente Helados (18), Cafetero (19), Auxiliar Administrativo (23) | 1.283.991 | 28.248 | 6.758,46 | 148,69 |
   | 13 | Empleado A (29) | 1.262.292 | 27.770 | 6.643,48 | 146,16 |
   | 14 | Sereno (20), Lavacopas (17), Peón Limpieza, Carga y Descarga (21) | 1.249.617 | 27.492 | 6.581,19 | 144,79 |
   | 15 | Empleado Principiante (28) | 1.190.440 | 26.190 | 6.268,16 | 137,90 |
   | 16 | Aprendiz Menor de Dieciocho Años (27) | 1.070.813 | 23.558 | 5.637,50 | 124,03 |

4. **Feriados nacionales de Argentina 2026 y 2027** (Año Nuevo, Carnaval, Memoria/Verdad/Justicia, Malvinas, Viernes Santo, Día del Trabajador, Revolución de Mayo, Güemes, Belgrano, Independencia, San Martín, Diversidad Cultural, Soberanía Nacional, Inmaculada Concepción, Navidad) + Día del Gremio (12 de enero).
5. **Jornadas y liquidaciones de prueba del usuario trabajador:**
   - **Octubre 2026 (cerradas y conciliadas al centavo):**
     - 1.ª quincena (`2026-10-01` al `2026-10-15`): 7 jornadas cuyas centésimas suman exactamente `4781` totales y `167` nocturnas (por ejemplo: cinco jornadas diurnas de `420` min [`12:00–19:00` → `700` centésimas c/u], una jornada mixta de `380` min con `100` min nocturnos [`16:20–22:40` → `633` totales y `167` nocturnas] y una jornada diurna de `389` min [`12:00–18:29` → `648` centésimas]: `5×700 + 633 + 648 = 4781`), con su liquidación `q1` **cerrada** y `netoOficial = 28921900` (diferencia `$ 0,00`).
     - 2.ª quincena (`2026-10-16` al `2026-10-31`): 3 jornadas cuyas centésimas suman exactamente `2244` totales y `20` nocturnas (por ejemplo: una de `480` min [`12:00–20:00` → `800`], una de `430` min [`13:00–20:10` → `717`] y una mixta de `436` min con `12` min nocturnos [`13:56–21:12` → `727` totales y `20` nocturnas]: `800 + 717 + 727 = 2244`), más 1 jornada `ausencia_justificada` (explica `presentismoAplicado = false`), con su liquidación `q2` **cerrada** y `netoOficial = 9589200` (diferencia `$ 0,00`).
   - **Noviembre 2026 (período abierto para explorar en el tablero al iniciar):** 12 jornadas variadas bajo la nueva escala de Noviembre 2026 (incluyendo turnos nocturnos, horas adicionales y trabajo en el feriado por el Día de la Soberanía Nacional) y un borrador de liquidación listo para revisar, simular y descargar en PDF.

### 12.4 Entregables y guía de despliegue en `README.md`

El `README.md` generado debe documentar de forma clara y completa:

1. Descripción funcional del proyecto SIGCH y tabla de correspondencia con los requerimientos (`RF-U`, `RF-P`, `RF-E`, `RF-F`, `RF-J`, `RF-H`, `RF-L`, `RF-T`, `RF-A`, `RF-W`) y objetivos (`OE1` a `OE5`).
2. Arquitectura en capas y ubicación exacta de cada regla salarial del CCT N.º 329/2000 (incluyendo la nota sobre la base de antigüedad verificada en recibos reales y la Obra Social de jornada completa en 2.ª quincena según Art. 92 ter LCT).
3. Pasos de instalación local (`pnpm install`, `.env`, `db:migrate`, `db:seed`, `dev`, `test`, `pdf:ejemplo`).
4. Tabla de variables de entorno y credenciales de los usuarios de prueba (`admin` y `trabajador`).
5. **Guía paso a paso para publicar en producción con Turso + Vercel:** creación de base en Turso (`turso db create sigch`, `turso db show --url`, `turso db tokens create`), aplicación de migraciones y seed remotos, carga de variables (`DATABASE_URL`, `DATABASE_AUTH_TOKEN`, `SESSION_SECRET`, `GEMINI_API_KEY`) en Vercel y verificación post-despliegue.
6. Guion de demostración de 10 minutos para la defensa (login → tablero y clic en barra mensual → subida del PDF generado por `pnpm run pdf:ejemplo` y confirmación → simulación, emisión, cierre y descarga PDF del pre-recibo → comparativa de escala salarial → verificación de rol `403`).

===== FIN DEL PROMPT =====
