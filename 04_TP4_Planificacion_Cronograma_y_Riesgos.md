# GESTIÓN DE DESARROLLO DE SOFTWARE
# TRABAJO PRÁCTICO N.º 4
## Planificación, Cronograma, Dependencias y Riesgos

**Proyecto:** Sistema Integral de Gestión y Control de Horas Laborales y Liquidación Salarial (SIGCH)

---

## 1. Cronograma de Tareas (Diagrama de Gantt)

Distribución de los **8 paquetes de trabajo** a lo largo de las **10 semanas** de capacidad neta calculadas en el TP N.º 3 (45,9 hs netas/semana, línea base adoptada: 444,5 hs), orientadas a entregar la versión 1.0 completamente operativa.

| Paquete de Trabajo | S1 | S2 | S3 | S4 | S5 | S6 | S7 | S8 | S9 | S10 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **1. Plataforma Base, Perfil Laboral, Diseño Híbrido y PWA** | ■ | ■ | | | | | | | | |
| **2. Motor Normativo CCT 329/2000, Jornadas, Nocturnidad y Feriados** | | ■ | ■ | | | | | | | |
| **3. Motor de Liquidación Salarial y Emisión de Pre-Recibo** | | | | ■ | ■ | | | | | |
| **4. Integración IA Gemini — Lectura de PDFs de Horarios** | | | | | ■ | ■ | | | | |
| **5. Actualización Dinámica de Convenios vía PDF (Gemini AI)** | | | | | | ■ | ■ | | | |
| **6. Barra Mensual Interactiva, Calendario y Alertas In-App** | | | | | | | ■ | ■ | | |
| **7. Calidad, Validación Recibos Reales, Testing y Deploy Cloud** | | | | | | | | ■ | ■ | |
| **8. Gestión, Documentación y Puesta en Marcha** | | | | | | | | | ■ | ■ |
| **Hitos de Control** | | ◆ **H1** | | | ◆ **H2** | | ◆ **H3** | | | ◆ **H4** |

*Leyenda:* ◆ Hito (H1 a H4) · ■ Paquetes de desarrollo, integración y puesta en producción.

---

## 2. Hitos del Proyecto

Se definen cuatro puntos de control objetivos alineados con los objetivos específicos (TP N.º 1) y la priorización MVP (TP N.º 3):

* **H1 — Arquitectura, Perfil Laboral, Diseño Híbrido y PWA Base Aprobados (Fin Semana 2):** Entorno configurado, base de datos relacional inicializada, diseño adaptativo (Bottom Bar móvil + Dashboard PC con barra mensual) aprobado, autenticación/perfil CCT funcionando y manifiesto PWA instalable validado (Paquete 1 cerrado).
* **H2 — MVP Normativo CCT N.º 329/2000 y Motor de Liquidación Quincenal/Mensual (Fin Semana 5):** Escala base de 16 categorías cargada, motor de clasificación horaria (comunes, adicionales, nocturnas 21:00–06:00 y feriados/Día del Gremio) y emisión del pre-recibo (haberes, antigüedad Art. 51, presentismo 14 % Art. 50, nocturnidad Art. 54 + 13,33 %, feriados 1,5× Art. 63 y retenciones con Obra Social en 2.ª quincena) conciliando al centavo con los recibos testigo (Cubre **OE1** y **OE2**).
* **H3 — Integración Completa de Google Gemini AI para Horarios y Convenios en PDF (Fin Semana 7):** Lectura automática de PDFs de horarios laborales con filtrado por nombre del trabajador, detección de nocturnidad/feriados y pantalla de confirmación previa, más actualización dinámica de escalas salariales vía PDF de convenio con vista comparativa «Antes vs. Después» y versionado por fecha de vigencia operando sin errores (Cubre **OE3** y **OE4**).
* **H4 — Barra Mensual Interactiva, Pase a Producción y Cierre (Fin Semana 10):** Barra mensual interactiva con detalle completo al hacer clic, calendario de feriados y alertas visuales in-app verificados, pruebas E2E e IA aprobadas, despliegue cloud con SSL, protección de API Key Gemini, backups automáticos, monitoreo de uptime ($\ge 99,5\%$) y manual de uso entregados (Cubre **OE5**).

---

## 3. Mapa de Dependencias

| Tarea / Módulo | Depende de... | Tipo de Dependencia | Justificación |
| :--- | :--- | :--- | :--- |
| **1.3 Maquetación responsive y PWA** | 1.2 Diseño UI/UX híbrido | Técnica | Requiere aprobar la ergonomía de la barra mensual interactiva y los flujos móviles de carga de PDF antes de codificar vistas. |
| **2.1 Escalas CCT y 2.2 Clasificación horaria** | 1.1 Arquitectura base y 1.4 Perfil laboral | Técnica | La clasificación de jornadas depende de la categoría configurada, fecha de ingreso y tabla vigente de feriados/Día del Gremio. |
| **3.1 Motor de haberes y 3.2 Retenciones quincenales** | 2.1 Escalas CCT y 2.2 Clasificación horaria | Técnica | El pre-recibo consolida las horas clasificadas (diurnas, nocturnas, adicionales y feriadas) aplicando los importes y porcentajes de la escala vigente. |
| **4.1 Conector Gemini AI y 4.2 Parser de horarios** | 1.4 Perfil laboral (nombre p/ filtro) y 2.2 Motor de clasificación horaria + PDFs reales de muestra (S1 del TP 2) | Técnica y Gestión (externa) | Requiere el nombre exacto configurado para filtrar turnos del PDF, las reglas de nocturnidad/feriados y muestras reales de grillas horarias para calibrar el JSON Schema. |
| **5.1 Pipeline Gemini de convenios y 5.2 Versionado** | 2.1 Modelo de escalas por vigencia y 4.1 Conector servidor Gemini API | Técnica | Reutiliza el conector seguro a Gemini API y escribe nuevas vigencias en el modelo versionado sin sobreescribir meses anteriores. |
| **6.1 Barra mensual interactiva con detalle por clic** | 2.2 Jornadas clasificadas, 3.1 Cálculo de importes y 4.3 Carga desde PDF | Técnica | La barra mensual agrega horas y montos estimados diarios provenientes tanto de carga manual como de lectura IA de PDFs. |
| **7.1 Conciliación con recibos reales y 7.2 Pruebas IA** | Paquetes 1 al 6 completos | Técnica | La auditoría de punta a punta exige todos los módulos integrados para validar exactitud salarial (\$ 0,00 desvío) y precisión de extracción ($\ge 95\%$). |

---

## 4. Iteraciones (Sprints)

| Iteración 1: Núcleo Normativo y Salarial (Semanas 1–5) | Iteración 2: Inteligencia Documental Gemini AI (Semanas 6–7) | Iteración 3: Barra Interactiva, Calidad y Cierre (Semanas 8–10) |
| :--- | :--- | :--- |
| **[Prioridad: Crítica]** | **[Prioridad: Alta]** | **[Prioridad: Complementaria / Estabilización]** |
| **Objetivo:** Habilitar plataforma PWA, perfil laboral, motor normativo CCT N.º 329/2000, clasificación de nocturnidad/feriados y motor exacto de liquidación quincenal/mensual (OE1 y OE2). | **Objetivo:** Integrar Google Gemini AI para leer automáticamente PDFs de horarios laborales (con confirmación previa) y actualizar escalas salariales mediante PDFs de convenios (OE3 y OE4). | **Objetivo:** Entregar la barra mensual interactiva con detalle por clic, calendario de feriados, alertas visuales in-app, pruebas integrales, despliegue cloud y manuales (OE5). |
| **Tareas:** Paquetes 1, 2, 3 e inicio de Paquete 4 (tareas 4.1 y 4.2). Cierra con **H1** (S2) y **H2** (S5). | **Tareas:** Cierre de Paquete 4 (4.3), Paquete 5 completo e inicio de Paquete 6 (6.1). Cierra con **H3** (S7). | **Tareas:** Cierre de Paquete 6 (6.2–6.3), Paquete 7 (testing contable/IA y deploy) y Paquete 8 (documentación y puesta en marcha). Cierra con **H4** (S10). |

---

## 5. Registro Formal de Riesgos

### Matriz de Probabilidad e Impacto

| | **IMPACTO BAJO** | **IMPACTO MEDIO** | **IMPACTO ALTO** |
| :--- | :--- | :--- | :--- |
| **ALTA PROB.** | | **RI1** (Variabilidad en PDFs / IA) | **RI2** (Desborde de alcance) |
| **MEDIA PROB.** | | **RI4** (Fricción UI barra móvil) | **RI3** (Errores cálculo CCT 329/2000) |
| **BAJA PROB.** | | | **RI5** (Caída Gemini API / hosting) |

### Plan de Respuesta a Riesgos (Mitigación y Contingencia)

| ID | Descripción del Riesgo | Respuesta Prevista (Mitigación / Contingencia) |
| :--- | :--- | :--- |
| **RI1** | Variabilidad de diseño, escaneos borrosos o abreviaturas de nombre en los PDFs de horarios o escalas salariales que provoquen lecturas parciales o erróneas en Gemini AI. | **Mitigar:** Utilizar *structured outputs* (JSON Schema estricto), normalización flexible de nombres (sin distinción de tildes/mayúsculas) y **pantalla obligatoria de revisión y confirmación humana** antes de guardar.<br>**Contingencia:** Edición rápida inline por fila (fecha, horario o valor de categoría) y opción de carga manual directa como respaldo inmediato. |
| **RI2** | Desborde del alcance (*scope creep*) por incorporación de pedidos avanzados durante v1.0 (escaneo automático del recibo oficial de haberes, cálculo de Aguinaldo/SAC, vacaciones o soporte multi-gremio). | **Mitigar:** Mantener cerrada la lista de Exclusiones Pospuestas del TP N.º 2 y someter todo pedido adicional a evaluación formal de impacto.<br>**Contingencia:** Todo pedido nuevo solo se acepta si puede particionarse en un entregable menor que no supere el techo de 466,0 hs, difiriendo el resto a v1.1. |
| **RI3** | Errores en reglas específicas del CCT N.º 329/2000 y los recibos reales (cruce nocturno 21:00–06:00 o medianoche, recargo 13,33 %, base de antigüedad, recargo de feriado 1,5×, aporte sindical 3 % s/ bruto o Obra Social 3 % s/ básico completo en 2.ª quincena). | **Mitigar:** Construir una suite de pruebas unitarias automatizadas calibradas **al centavo** contra los recibos reales de 1.ª y 2.ª quincena 10/2026 y la escala de Noviembre 2026.<br>**Contingencia:** Permitir parametrizar porcentajes por vigencia y recalcular/reemitir pre-recibos dejando registro auditable. |
| **RI4** | Fricción visual o táctil en pantalla móvil al inspeccionar la barra mensual interactiva, tocar un día para ver su detalle o subir un PDF desde el teléfono. | **Mitigar:** Aplicar diseño híbrido Mobile-First (barras táctiles con área mínima $\ge 44\text{ px}$, *bottom sheet* claro al hacer clic y selector nativo de archivos móviles).<br>**Contingencia:** Ejecutar pruebas reales en celulares Android/iOS en Semana 8 (Tarea 7.2) y ajustar tipografía y contrastes antes del pase a producción. |
| **RI5** | Indisponibilidad temporal de Google Gemini API, agotamiento de cuota gratuita (*rate limits*) o caída del hosting cloud al cargar horarios o consultar el sueldo estimado. | **Mitigar:** Implementar reintentos con *backoff*, desacoplar el motor de cálculo local del servicio de IA, habilitar caché PWA para consulta sin conexión y configurar monitoreo externo ($\ge 99,5\%$ uptime).<br>**Contingencia:** Ante fallo de la API externa, el trabajador registra sus jornadas o actualiza la escala manualmente sin interrumpir la liquidación salarial. |
