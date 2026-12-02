# GESTIÓN DE DESARROLLO DE SOFTWARE — UNIDAD N.º 7
# TRABAJO PRÁCTICO N.º 5
## PARTE B: CIERRE, ENTREGABLES, GESTIÓN DEL CAMBIO E INFORME FINAL

| Ficha de Cierre Auditado | Datos y Resultados Finales del Proyecto |
| :--- | :--- |
| **Proyecto / TFI** | Sistema Integral de Gestión y Control de Horas Laborales y Liquidación Salarial (SIGCH) |
| **Hito de Cierre Auditado** | Hito H4 — Pase a Producción, Entrega Documental y Aceptación Formal (Fin Semana 10) |
| **Línea Base (TP 3 / TP 4 / TP 5A)** | 10 Semanas · 8 Paquetes (26 tareas) · $BAC = 423,0\text{ hs}$ PERT ($\sigma = 14,2\text{ hs}$) / $466,0\text{ hs}$ Juicio de Expertos (Línea base adoptada: $444,5\text{ hs}$ · Capacidad: $45,9\text{ hs/sem}$) |
| **Desempeño Final Acumulado** | $EV = 423,0\text{ hs}$ PERT (100 % Alcance Base + CR-01 PDF) · $AC\text{ Final} = 443,0\text{ hs}$ · $SPI = 1,000$ · $CPI = 1,003$ (s/ línea adoptada) · 0 % Riesgos Materializados |
| **Estado de Acreditación** | **PROYECTO CERRADO AL 100 % EN TIEMPO Y FORMA** — Aceptado formalmente por el Patrocinador |

---

## 1. Verificación de Criterios de Aceptación (con Evidencia Concreta)

En cumplimiento de la Unidad N.º 7, se audita uno por uno cada criterio de aceptación definido en el TP N.º 1 y TP N.º 2 y trazado en los Hitos H1–H4 del TP N.º 4:

| Código / Trazab. | Criterio de Aceptación | Estado | Evidencia Concreta de Cumplimiento (o Justificación) |
| :--- | :--- | :---: | :--- |
| **CA-01**<br>*(Paq. 1 · H1)* | **Plataforma Híbrida (PC + Móvil), Perfil Laboral, Auditoría y PWA Base:** Acceso privado, nombre para filtro de horarios, categoría CCT, fecha de ingreso e ícono instalable (Tareas 1.1 a 1.5). | **CUMPLIDO** | Validado en Hito H1 (Semana 2). Autenticación privada, perfil laboral (categoría *Empleado B* e ingreso 01/02/2022), diseño híbrido e ícono PWA instalados y probados en Android/iOS. |
| **CA-02**<br>*(Paq. 2 · OE1 · H2)* | **Catálogo CCT N.º 329/2000 (16 categorías), Jornadas, Nocturnidad y Feriados:** Clasificación exacta de horas comunes, adicionales, nocturnas (21:00–06:00) y feriados/Día del Gremio (Tareas 2.1 a 2.3). | **CUMPLIDO** | Cerrado en Hito H2 (Semana 5). Suite de 20 jornadas testigo (incluyendo turnos con cruce de medianoche y traslado del Día del Gremio Art. 62) aprobada con 0 % de errores de clasificación. |
| **CA-03**<br>*(Paq. 3 · OE2 · H2)* | **Motor de Liquidación Salarial Quincenal/Mensual y Pre-Recibo:** Haberes, recargo nocturno 13,33 %, feriados 1,5×, antigüedad Art. 51, presentismo 14 % Art. 50 y descuentos con Obra Social jornada completa en 2.ª quincena (Tareas 3.1 a 3.3). | **CUMPLIDO** | Cerrado en Hito H2 (Semana 5). Conciliación exacta al centavo contra recibos reales de Octubre 2026 (1.ª quincena neto \$ 289.219,00; 2.ª quincena neto \$ 95.892,00) + 4 simulaciones de feriados, adicionales y presentismo. |
| **CA-04**<br>*(Paq. 4 · OE3 · H3)* | **Lectura de PDFs de Horarios Laborales con Google Gemini AI:** Filtrado por nombre del empleado, extracción de días/franjas/horas, identificación de nocturnas/feriados y vista previa editable (Tareas 4.1 a 4.3). | **CUMPLIDO** | Validado en Hito H3 (Semana 7) aplicando AC-1 (ahorro 6,0 hs). Prueba sobre 10 PDFs de horarios registró 97,5 % de precisión de extracción, detección 100 % exacta de nocturnas/feriados y carga confirmada en ~35 segundos. |
| **CA-05**<br>*(Paq. 5 · OE4 · H3)* | **Actualización Dinámica de Convenios vía PDF con Gemini AI:** Extracción de nuevas escalas del CCT N.º 329/2000, comparativa «Antes vs. Después» y versionado histórico sin alterar meses previos (Tareas 5.1 a 5.3). | **CUMPLIDO** | Entregado en Hito H3 (Semana 7) reutilizando pipeline Gemini (ahorro 6,0 hs AC-1). Carga real del PDF de **Noviembre 2026** actualizó el 100 % de las 16 categorías (*Empleado B* a \$ 6.919,91 + \$ 152,24 y Nocturno a \$ 736,33 + \$ 16,20) preservando intactos los recibos de Octubre 2026. |
| **CA-06**<br>*(Paq. 6 · OE5 · Iter. 3)* | **Barra Mensual Interactiva con Detalle al Clic, Calendario y Alertas In-App:** Días del mes, horas totales y detalle completo de cada turno al hacer clic + alertas de presentismo/antigüedad/escala (Tareas 6.1 a 6.3). | **CUMPLIDO** | Completado en Semana 8. Barra mensual interactiva con despliegue inmediato ($< 250\text{ ms}$) de franja horaria, desglose horario y monto por día al hacer clic; calendario de feriados y alertas visuales verificados al 100 %. |
| **CA-07**<br>*(Paq. 7 · OE5 · H4)* | **Conciliación Final, Pruebas IA/PWA, Seguridad API Key y Uptime $\ge 99,5\%$:** Deploy cloud SSL/TLS, clave Gemini en backend, backups y monitoreo activo (Tareas 7.1 a 7.3). | **CUMPLIDO** | Hito H4 aprobado en Semana 10. Pruebas E2E aprobadas al 100 %, validación móvil PWA satisfactoria, secretos protegidos en backend, backups diarios activos y monitor externo registrando uptime $\ge 99,5\%$. |
| **CA-08**<br>*(Cambio CR-01)* | **Exportación PDF del Pre-Recibo + Escaneo IA de Recibo Oficial y Cálculo de SAC/Vacaciones:** Solicitado al inicio de la Semana 6. | **CUMPLIDO PARCIAL\*** | Se implementó al 100 % la **exportación en PDF del Pre-Recibo Quincenal/Mensual** (6,0 hs en S9). *\*El escaneo IA del recibo oficial y el cálculo de Aguinaldo (SAC) y Vacaciones (18,0 hs) se difirieron a v1.1 aplicando RI2.* |

---

## 2. Paquete de Documentación Mínima y Manual de Usuario (Paquete 8)

### 2.1 Estructura del Paquete Documental Entregado

```text
PAQUETE DE DOCUMENTACIÓN MÍNIMA ENTREGADO (HITO H4 - SEMANA 10)
├── 1. DOCUMENTACIÓN DE GESTIÓN DEL PROYECTO (Trazabilidad TP 1 a TP 5)
│   ├── 01_TP1_Problema_Propuesta_y_Objetivos.md (Objetivos OE1–OE5 SMART y Reglas CCT 329/2000)
│   ├── 02_TP2_Interesados_Alcance_y_Condiciones.md (Alcance, UI Híbrida, Exclusiones y CA1–CA5)
│   ├── 03_TP3_Estimacion_del_Proyecto.md (WBS 8 Paquetes/26 Tareas, PERT 423 hs / J.Exp. 466 hs)
│   ├── 04_TP4_Planificacion_Cronograma_y_Riesgos.md (Gantt 10 Semanas, H1–H4 y Riesgos RI1–RI5)
│   ├── 05_TP5_Parte_A_Seguimiento_y_Control.md (Auditoría EVM Corte S5 y Acciones AC-1 / AC-2)
│   └── 06_TP5_Parte_B_Cierre_Entregables_e_Informe_Final.md (Cambio CR-01, Cierre y Lecciones)
│
├── 2. DOCUMENTACIÓN TÉCNICA Y DE OPERACIONES (Mantenimiento y Continuidad)
│   ├── Documento de Arquitectura de Software (SAD - PWA Híbrida + Backend Seguro Gemini API)
│   ├── Diagrama Entidad-Relación (DER) y Diccionario de Datos (Perfil, Vigencias CCT, Jornadas, Recibos)
│   ├── Especificación de API REST (28 operaciones) y Esquemas JSON Schema de Prompts Gemini
│   └── Runbook de Despliegue Cloud, SSL/TLS, Gestión de API Keys, Backups y Monitor de Uptime
│
└── 3. DOCUMENTACIÓN DE USUARIO FINAL (Operación Cotidiana)
    ├── Guía de Configuración Inicial (Perfil Laboral, Antigüedad y Carga de Escala CCT N.º 329/2000)
    └── Manual Breve de Uso (Subida de PDF de Horarios, Barra Mensual con Clic y Pre-Recibo)
```

### 2.2 Manual de Usuario Breve: Funcionalidad Principal

| Paso | Operación Cotidiana |
| :---: | :--- |
| **1** | **Configuración Inicial del Perfil Laboral:** Ingresá desde el ícono de **SIGCH** en tu celular (o desde la PC), iniciá sesión y configurá tu nombre completo (tal como aparece en las planillas de horarios del local), tu categoría del CCT N.º 329/2000 (por ejemplo, *Empleado B*) y tu fecha de ingreso. El sistema calculará automáticamente tus años de antigüedad (1 % anual a partir de los 2 años cumplidos). |
| **2** | **Carga Automática del PDF de Horarios con Gemini AI:** Cuando la empresa publique el PDF de horarios, entrá a **«Subir PDF»** y adjuntalo. Gemini AI localizará tu nombre, leerá tus días asignados, franjas horarias y cantidad de horas, e identificará automáticamente **horas nocturnas (21:00–06:00 hs)** y **días feriados / Día del Gremio**. Revisá la tabla previa (podés editar o sumar horas adicionales si extendiste un turno) y tocá **«Confirmar»**. |
| **3** | **Consulta en la Barra Mensual Interactiva (Detalle por Clic):** En la pantalla principal verás la **barra de cada mes** con los días trabajados y las horas acumuladas (diferenciadas por color entre comunes, nocturnas, adicionales y feriados). **Hacé clic** sobre cualquier mes o día de la barra para abrir el detalle completo: fecha, franja horaria exacta, horas de cada tipo y monto bruto estimado de esa jornada. |
| **4** | **Emisión del Pre-Recibo y Actualización de Convenios por PDF:** Al finalizar la 1.ª o 2.ª quincena, abrí **«Pre-Recibo»** para ver exactamente lo que vas a cobrar (remunerativos, no remunerativos, antigüedad, presentismo 14 % si no tuviste faltas injustificadas y descuentos —incluyendo la Obra Social de jornada completa en la 2.ª quincena—) y descargarlo en **PDF**. Cuando el sindicato publique una nueva escala salarial, subí el PDF en **«Convenio»**: Gemini extraerá los nuevos valores hora, te mostrará la comparativa *Antes vs. Después* y actualizará la vigencia al confirmar sin alterar tus recibos anteriores. |

---

## 3. Gestión de un Cambio de Último Momento (Solicitud de Cambio CR-01)

| Campo | Detalle y Resolución Metodológica |
| :--- | :--- |
| **Código y Fecha del Pedido** | **Solicitud de Cambio CR-01** — Presentada al inicio de la Semana 6 (inmediatamente después del corte de control del Hito H2). |
| **Descripción del Pedido** | El trabajador/patrocinador solicitó sumar dos funcionalidades no contempladas en el TP N.º 2: (a) **exportar el Pre-Recibo de Sueldo en PDF** para archivarlo o contrastarlo en mano con el recibo oficial de la empresa, y (b) incorporar **escaneo con IA del recibo de sueldo oficial para conciliación automática línea por línea más cálculo automático de Aguinaldo (SAC) y Vacaciones**. |
| **Impacto Analizado**<br>*(Cronograma y Esfuerzo)* | • **Estado al corte S5:** $EV = 222,0\text{ hs}$, $AC = 239,0\text{ hs}$, $EAC = 455,4\text{ hs}$ (margen de $10,6\text{ hs}$ bajo el techo de $466,0\text{ hs}$ de J. Exp.).<br>• **Esfuerzo del cambio completo:** $24,0\text{ hs}$ totales ($6,0\text{ hs}$ para exportación PDF del pre-recibo + $18,0\text{ hs}$ para parser IA de recibos oficiales y motor de SAC/vacaciones), lo cual superaría el techo presupuestario ($> 470\text{ hs}$) y pondría en riesgo el Hito H3 (integración Gemini). |
| **Decisión Tomada y Justificación**<br>*(Trazabilidad RI2 y AC-1/AC-2)* | **DECISIÓN: APROBACIÓN PARCIAL CON PARTICIÓN DE ALCANCE (6,0 hs en v1.0 / 18,0 hs diferidas a v1.1).**<br>1. **Protocolo RI2 (TP 4):** Se protege el alcance núcleo (OE1–OE5) y el techo máximo de $466,0\text{ hs}$.<br>2. **Financiamiento sin desvío (TP 5A):** Las $12,0\text{ hs}$ recuperadas mediante AC-1 (componente de revisión reutilizable en 4.3 + reutilización del pipeline Gemini JSON Schema en Paquete 5) permitieron absorber las **6,0 hs** de exportación PDF del pre-recibo en Semana 9, cerrando el proyecto en $443,0\text{ hs}$ (1,5 hs por debajo de la línea base adoptada de $444,5\text{ hs}$). El escaneo IA del recibo oficial y SAC/Vacaciones queda documentado para v1.1. |

---

## 4. Informe Ejecutivo de Cierre del Proyecto (Hito H4 — Fin Semana 10)

### 4.1 Balance de Alcance: Línea Base Acordada vs. Alcance Final Entregado

| Paquete de Trabajo (EDT TP 3 / TP 4) | PERT (TP 3) | J. Exp. (TP 3) | Real ($AC$) | Estado Final | Alcance Entregado y Observaciones |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Paquete 1:** Plataforma Base, Perfil, UI Híbrida y PWA | 78,0 hs | 84,0 hs | 83,0 hs | **100 % ENTREGADO** | Arquitectura, UI híbrida, PWA instalable, perfil laboral y auditoría (S1–S2). |
| **Paquete 2:** Normativa CCT 329/2000, Jornadas y Feriados | 59,0 hs | 65,0 hs | 65,0 hs | **100 % ENTREGADO** | 16 categorías CCT, clasificador nocturno 21–06 hs y feriados/Día Gremio (S2–S4). |
| **Paquete 3:** Liquidación Quincenal/Mensual y Pre-Recibo | 61,0 hs | 68,0 hs | 68,0 hs | **100 % ENTREGADO** | Conciliado al centavo contra recibos Oct 2026 (haberes, antig., pres. y OS) (S4–S5). |
| **Paquete 4:** Integración Gemini AI — PDF de Horarios | 53,0 hs | 59,0 hs | 50,0 hs | **100 % ENTREGADO** | Filtro por nombre, extracción turnos/franjas y vista editable (ahorro 6,0 hs AC-1). |
| **Paquete 5:** Actualización de Convenios vía PDF Gemini | 52,0 hs | 57,0 hs | 48,0 hs | **100 % ENTREGADO** | Probado con escala Nov 2026, comparativa y vigencias (ahorro 6,0 hs AC-1). |
| **Paquete 6:** Barra Mensual Interactiva y Alertas In-App | 42,0 hs | 47,0 hs | 43,0 hs | **100 % ENTREGADO** | Barra días/horas con detalle al clic, calendario y alertas visuales (S7–S8). |
| **Paquete 7:** Calidad, Conciliación, Testing y Deploy | 47,0 hs | 52,0 hs | 49,0 hs | **100 % ENTREGADO** | Pruebas E2E, precisión IA (97,5 %), SSL, resguardo API Key y uptime (S8–S10). |
| **Paquete 8:** Gestión, Manuales + **CR-01 PDF** | 31,0 hs (+0) | 34,0 hs (+0) | 37,0 hs *(31+6)* | **100 % + CR-01\*** | Documentación completa, capacitación + Exportación PDF Pre-Recibo (6,0 hs). |
| **TOTALES DEL PROYECTO (10 SEMANAS)** | **423,0 hs** | **466,0 hs** | **443,0 hs** | **100 % CERRADO** | **-1,5 hs bajo Línea Base Adoptada (444,5 hs) y -23,0 hs bajo Techo J. Exp.** |

### 4.2 Resumen de Indicadores de Seguimiento: Corte Semana 5 vs. Cierre Semana 10

| Dimensión / Indicador EVM | Estado al Corte S5 (Parte A) | Resultado Final S10 (Parte B) | Análisis de Evolución y Cierre |
| :--- | :--- | :--- | :--- |
| **Cronograma y Valor Ganado**<br>($PV, EV, SV, SPI$) | • $PV = 236,0\text{ hs}$ (55,8 %)<br>• $EV = 222,0\text{ hs}$ (52,5 %)<br>• $SV = -14,0\text{ hs}$<br>• $SPI = 0,941$ (Ámbar) | • $PV = 423,0\text{ hs}$ (100 %)<br>• $EV = 423,0\text{ hs}$ (100 %)<br>• $SV = 0,0\text{ hs}$<br>• **$SPI = 1,000$ (Verde)** | Recuperación total de las 14,0 hs mediante AC-1 (12,0 hs ahorradas en S6–S7) y absorción final en Iteración 3 (AC-2). |
| **Esfuerzo / Costo en Horas**<br>($AC, CV, CPI, EAC$) | • $AC = 239,0\text{ hs}$<br>• $CV = -17,0\text{ hs}$ (s/ PERT)<br>• $CPI = 0,929$ (s/ PERT)<br>• $EAC = 455,4\text{ hs}$ | • **$AC\text{ Final} = 443,0\text{ hs}$** (incl. CR-01)<br>• Var. s/ Base Adoptada (444,5h) $= +1,5\text{ hs}$<br>• $CPI$ s/ Base $= \mathbf{1,003}$<br>• 23,0 hs bajo Techo J. Exp. (466h) | La arquitectura reutilizable de los pipelines de Gemini AI permitió absorber CR-01 PDF cerrando por debajo de la línea base adoptada. |
| **Gestión de Riesgos**<br>*(RI1 a RI5 del TP 4)* | • 0 de 5 materializados (0 %)<br>• RI2 y RI3 controlados | • **0 de 5 materializados (0 %)**<br>• RI1 a RI5 mitigados al 100 % | Efectividad plena de mitigaciones: vista previa editable (RI1), partición CR-01 (RI2), conciliación contra recibos reales (RI3), respaldo manual de escalas (RI4) y Bottom Sheet móvil en la barra mensual (RI5). |

### 4.3 Lecciones Aprendidas del Proyecto

* **LA-01 · Auditoría Temprana de Recibos Reales Antes de Programar (RI3):** Analizar los comprobantes reales de 1.ª y 2.ª quincena junto con la escala oficial del CCT N.º 329/2000 evitó errores críticos de modelado (como omitir el recargo nocturno del 13,33 %, calcular el aporte sindical sin sumar lo no remunerativo o prorratear la Obra Social de jornada completa en ambas quincenas).
* **LA-02 · Inteligencia Artificial con Validación Humana Obligatoria (RI1 / RI4):** Combinar Google Gemini AI con esquemas JSON estrictos y una pantalla de confirmación previa («Antes vs. Después» en convenios y tabla editable en horarios) entregó velocidad de carga sin sacrificar la exactitud contable al centavo.
* **LA-03 · Reutilización de Pipelines Documentales como Palanca de Recuperación (AC-1):** Diseñar un conector único y reutilizable para la ingesta de PDFs con Gemini aceleró la implementación del actualizador de convenios (Paquete 5), ahorrando 12,0 hs que financiaron la recuperación de cronograma y el cambio CR-01.
* **LA-04 · Gestión Disciplinada del Alcance y Visualización Centrada en el Usuario (RI2 / RI5):** Particionar la solicitud CR-01 (entregando la exportación PDF del pre-recibo en v1.0 y difiriendo el escaneo IA de recibos oficiales + SAC a v1.1) protegió la calidad de la **barra mensual interactiva con detalle por clic**, asegurando la entrega completa en Semana 10.
