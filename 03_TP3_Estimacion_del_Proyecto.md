# TRABAJO PRÁCTICO N.º 3
## ESTIMACIÓN DEL PROYECTO
### Sistema Integral de Gestión y Control de Horas Laborales y Liquidación Salarial (SIGCH — Versión 1.0)
**Materia / Metodología:** Gestión de Desarrollo de Software

---

## 0. Restricciones del Proyecto (insumo del TP N.º 2)

Las estimaciones se realizaron considerando las siguientes restricciones del alcance:

| N.º | Restricción |
| :--- | :--- |
| **R1** | El desarrollo de la versión 1.0 debe completarse dentro de un horizonte de **10 semanas** de trabajo neto. |
| **R2** | Proyecto personal de bajo costo operativo: se priorizan tecnologías Open Source, alojamiento cloud gratuito o de mínimo costo (*Free Tier*) y consumo acotado de Google Gemini API. |
| **R3** | Toda la información salarial, horarios y credenciales (incluida la API Key de Gemini del lado servidor) debe permanecer 100 % privada bajo autenticación segura y HTTPS/TLS. |
| **R4** | Única base de código web con diseño híbrido adaptativo (Dashboard analítico PC + Mobile-First táctil en PWA instalable) e integración obligatoria de **Google Gemini AI** para lectura de PDFs. |

---

## 1. Estructura de Descomposición del Trabajo (WBS / EDT)

Se desglosó el alcance de la versión 1.0 en **8 paquetes de trabajo (Nivel 1)** y **26 tareas estimables (Nivel 2)**:

| ID | Paquete / Tarea | Restricción |
| :--- | :--- | :--- |
| **1** | **Plataforma Web Base, Perfil Laboral, Diseño Híbrido y PWA (OE1, OE5)** | **R1, R3, R4** |
| 1.1 | Configuración de entorno, repositorio, base de datos relacional y arquitectura base | R1, R2 |
| 1.2 | Diseño UI/UX híbrido (Vista móvil operativa + Dashboard PC con barra mensual interactiva) | R4 |
| 1.3 | Maquetación responsive adaptativa y configuración PWA (manifiesto, ícono móvil, caché) | R4 |
| 1.4 | Autenticación privada y perfil laboral (nombre p/ filtro PDF, categoría CCT, fecha ingreso) | R3 |
| 1.5 | Registro de auditoría e historial versionado de jornadas y cambios normativos | R3 |
| **2** | **Motor Normativo CCT N.º 329/2000, Registro de Jornadas, Nocturnidad y Feriados (OE1)** | **R3, R4** |
| 2.1 | Backend: Modelo de convenios/escalas por vigencia (16 categorías) y calendario de feriados (+ Día del Gremio Art. 62) | R3 |
| 2.2 | Motor de clasificación horaria automática (franja entrada/salida $\to$ comunes, nocturnas 21:00–06:00, adicionales y feriados) | R3 |
| 2.3 | Frontend: Registro/edición manual de jornadas, carga de horas adicionales y control de asistencia diaria | R4 |
| **3** | **Motor de Liquidación Salarial Quincenal/Mensual y Emisión de Pre-Recibo (OE2)** | **R3** |
| 3.1 | Motor de haberes (básicas, no rem., adic. noct. Art. 54 + recargo 13,33 %, feriados 1,5× Art. 63, antigüedad Art. 51 y presentismo 14 % Art. 50) | R3 |
| 3.2 | Motor de retenciones y corte quincenal (Jubilación 11 %, Ley 19.032 3 %, Sindicato 3 % s/ bruto y Obra Social 3 % jornada completa en 2.ª quincena) | R3 |
| 3.3 | Frontend: Emisión y vista previa espejo del pre-recibo (1.ª/2.ª quincena y mensual), recalculo y comparativa histórica | R4 |
| **4** | **Integración IA Gemini — Lectura Automática de PDFs de Horarios Laborales (OE3)** | **R2, R3, R4** |
| 4.1 | Conector seguro del lado servidor a Google Gemini API, procesamiento de PDFs y *prompt engineering* con JSON Schema | R2, R3, R4 |
| 4.2 | Parser inteligente con filtrado por nombre del trabajador, extracción de días/franjas/horas y detección de nocturnas/feriados | R4 |
| 4.3 | Frontend: Subida de PDF de horarios y pantalla editable de revisión/confirmación previa antes de guardar | R4 |
| **5** | **Actualización Dinámica de Convenios y Escalas Salariales vía PDF con Gemini AI (OE4)** | **R2, R3, R4** |
| 5.1 | Pipeline Gemini AI para lectura de PDFs de escalas CCT 329/2000 (16 categorías, valor hora, no rem., Art. 54 y porcentajes) | R3, R4 |
| 5.2 | Motor de versionado por fecha de vigencia (resguardando liquidaciones pasadas) y validaciones de consistencia numérica | R3 |
| 5.3 | Frontend: Subida de PDF de convenio actualizado, comparativa visual «Antes vs. Después» y aplicación confirmada | R4 |
| **6** | **Barra Mensual Interactiva con Detalle por Clic, Calendario y Alertas In-App (OE5)** | **R2, R4** |
| 6.1 | Componente interactivo de barra mensual (días del mes, total de horas, badges nocturnas/feriados y panel/modal de detalle al hacer clic) | R4 |
| 6.2 | Calendario laboral de feriados nacionales/Día del Gremio y centro de alertas visuales in-app (presentismo, antigüedad, vigencia convenio) | R2, R4 |
| 6.3 | Tablero resumen de proyecciones quincenales/mensuales, filtros y verificación visual | R4 |
| **7** | **Calidad, Validación Contable con Recibos Reales, Testing y Deploy Cloud (OE1–OE5)** | **R1, R2, R3, R4** |
| 7.1 | Pruebas funcionales E2E y conciliación exacta al centavo contra recibos reales (1.ª y 2.ª quincena 10/2026) y escala Nov 2026 | R3 |
| 7.2 | Pruebas de precisión de extracción Gemini AI (horarios y convenios) y validación de usabilidad móvil/PWA | R4 |
| 7.3 | Despliegue cloud con SSL/TLS, resguardo de secretos API, backups automáticos y monitoreo de uptime | R2, R3 |
| **8** | **Gestión del Proyecto, Documentación y Puesta en Marcha** | **R1** |
| 8.1 | Documentación de gestión y trazabilidad metodológica (TP 1 a TP 5) | R1 |
| 8.2 | Documentación técnica (SAD, DER, API, esquemas de prompts Gemini) y Manual Breve de Uso | R1 |
| 8.3 | Puesta en marcha asistida, carga inicial del perfil/convenio Nov 2026 y capacitación al usuario | R1 |

---

## 2. Estimación por Dos Técnicas (PERT y Juicio de Expertos)

**Capacidad estimada del equipo de trabajo:** 54,0 hs brutas/semana (equivalente a una célula de 3 roles o dedicación concentrada) con un factor de productividad real del 85 % $\implies$ **45,9 hs netas/semana**.

**Fórmulas PERT:** $E_{\text{PERT}} = \dfrac{O + 4M + P}{6}$  |  Desviación estándar por tarea: $\sigma = \dfrac{P - O}{6}$  |  Global: $\sigma_{\text{total}} = \sqrt{\sum \sigma_i^2}$

| ID | Paquete / Tarea | $O$ | $M$ | $P$ | $E_{\text{PERT}}$ | $\sigma$ | Juicio Exp. |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **1** | **Plataforma Web Base, Perfil Laboral, Diseño Híbrido y PWA** | — | — | — | **78.0** | **6.0** | **84.0** |
| 1.1 | Configuración entorno, repo, BD y arquitectura | 8 | 12 | 22 | 13.0 | 2.3 | 14.0 |
| 1.2 | Diseño UI/UX híbrido (Móvil + Dashboard PC barra mensual) | 12 | 18 | 30 | 19.0 | 3.0 | 21.0 |
| 1.3 | Maquetación responsive y configuración PWA | 10 | 16 | 28 | 17.0 | 3.0 | 18.0 |
| 1.4 | Autenticación privada y perfil laboral CCT | 10 | 15 | 26 | 16.0 | 2.7 | 17.0 |
| 1.5 | Registro de auditoría e historial versionado | 8 | 12 | 22 | 13.0 | 2.3 | 14.0 |
| **2** | **Motor Normativo CCT 329/2000, Jornadas, Nocturnidad y Feriados** | — | — | — | **59.0** | **5.6** | **65.0** |
| 2.1 | Backend escalas por vigencia (16 cat.) y calendario feriados | 10 | 16 | 28 | 17.0 | 3.0 | 19.0 |
| 2.2 | Motor clasificación horaria (nocturnas 21–06, adicionales, feriados) | 14 | 22 | 36 | 23.0 | 3.7 | 25.0 |
| 2.3 | Frontend carga/edición manual de jornadas y asistencia | 12 | 18 | 30 | 19.0 | 3.0 | 21.0 |
| **3** | **Motor de Liquidación Salarial y Emisión de Pre-Recibo** | — | — | — | **61.0** | **6.0** | **68.0** |
| 3.1 | Motor de haberes (Art. 50, 51, 54 + 13,33 %, Art. 63 y no rem.) | 14 | 22 | 36 | 23.0 | 3.7 | 26.0 |
| 3.2 | Motor de retenciones y corte 1.ª / 2.ª quincena (Obra Social 2.ª q.) | 12 | 20 | 34 | 21.0 | 3.7 | 23.0 |
| 3.3 | Frontend vista previa espejo del pre-recibo e historial | 10 | 16 | 28 | 17.0 | 3.0 | 19.0 |
| **4** | **Integración IA Gemini — Lectura de PDFs de Horarios** | — | — | — | **53.0** | **5.6** | **59.0** |
| 4.1 | Conector servidor Gemini API, carga PDF y JSON Schema | 10 | 16 | 28 | 17.0 | 3.0 | 19.0 |
| 4.2 | Parser con filtro por nombre, franjas, nocturnas y feriados | 12 | 20 | 34 | 21.0 | 3.7 | 23.0 |
| 4.3 | Frontend subida PDF horarios y pantalla editable de confirmación | 8 | 14 | 26 | 15.0 | 3.0 | 17.0 |
| **5** | **Actualización Dinámica de Convenios vía PDF con Gemini AI** | — | — | — | **52.0** | **5.0** | **57.0** |
| 5.1 | Pipeline Gemini AI para escalas CCT 329/2000 y artículos | 12 | 18 | 30 | 19.0 | 3.0 | 21.0 |
| 5.2 | Motor de versionado por vigencia y validación aritmética | 10 | 16 | 28 | 17.0 | 3.0 | 19.0 |
| 5.3 | Frontend subida PDF convenio y comparativa Antes vs. Después | 10 | 15 | 26 | 16.0 | 2.7 | 17.0 |
| **6** | **Barra Mensual Interactiva, Calendario y Alertas In-App** | — | — | — | **42.0** | **4.1** | **47.0** |
| 6.1 | Barra mensual interactiva con detalle por clic (modal/drawer) | 12 | 18 | 30 | 19.0 | 3.0 | 21.0 |
| 6.2 | Calendario de feriados y centro de alertas visuales in-app | 8 | 13 | 24 | 14.0 | 2.7 | 16.0 |
| 6.3 | Tablero de proyecciones salariales, filtros y verificación visual | 6 | 9 | 12 | 9.0 | 1.0 | 10.0 |
| **7** | **Calidad, Validación con Recibos Reales, Testing y Deploy** | — | — | — | **47.0** | **4.5** | **52.0** |
| 7.1 | Pruebas E2E y conciliación exacta contra recibos 10/2026 y Nov 2026 | 12 | 18 | 30 | 19.0 | 3.0 | 21.0 |
| 7.2 | Pruebas de precisión IA Gemini (PDFs) y usabilidad móvil PWA | 10 | 14 | 24 | 15.0 | 2.3 | 17.0 |
| 7.3 | Despliegue cloud con SSL, secretos API, backups y uptime | 8 | 12 | 22 | 13.0 | 2.3 | 14.0 |
| **8** | **Gestión, Documentación y Puesta en Marcha** | — | — | — | **31.0** | **2.2** | **34.0** |
| 8.1 | Documentación de gestión (TP 1 a TP 5) | 8 | 12 | 16 | 12.0 | 1.3 | 13.0 |
| 8.2 | Documentación técnica (SAD, DER, API, prompts) y Manual Breve | 8 | 13 | 18 | 13.0 | 1.7 | 14.0 |
| 8.3 | Puesta en marcha asistida, carga inicial y capacitación | 4 | 6 | 8 | 6.0 | 0.7 | 7.0 |
| | **TOTAL DEL PROYECTO (26 TAREAS)** | — | — | — | **423.0 hs** | **14.2 hs** | **466.0 hs** |

---

## 3. Comparación y Justificación de la Estimación Única

| Paquete | PERT (hs) | Juicio Exp. (hs) | Diferencia | $\Delta\%$ |
| :--- | :---: | :---: | :---: | :---: |
| 1. Plataforma Web Base, Perfil Laboral, Diseño Híbrido y PWA | 78.0 | 84.0 | +6.0 | +7.7 % |
| 2. Motor Normativo CCT 329/2000, Jornadas, Nocturnidad y Feriados | 59.0 | 65.0 | +6.0 | +10.2 % |
| 3. Motor de Liquidación Salarial y Emisión de Pre-Recibo | 61.0 | 68.0 | +7.0 | +11.5 % |
| 4. Integración IA Gemini — Lectura de PDFs de Horarios | 53.0 | 59.0 | +6.0 | +11.3 % |
| 5. Actualización Dinámica de Convenios vía PDF con Gemini AI | 52.0 | 57.0 | +5.0 | +9.6 % |
| 6. Barra Mensual Interactiva, Calendario y Alertas In-App | 42.0 | 47.0 | +5.0 | +11.9 % |
| 7. Calidad, Validación con Recibos Reales, Testing y Deploy | 47.0 | 52.0 | +5.0 | +10.6 % |
| 8. Gestión, Documentación y Puesta en Marcha | 31.0 | 34.0 | +3.0 | +9.7 % |
| **TOTAL GENERAL** | **423.0 hs** | **466.0 hs** | **+43.0 hs** | **+10.2 %** |

**Análisis de diferencias:** La brecha global del +10,2 % evidencia una sólida convergencia entre ambos métodos, con un margen prudencial propio de proyectos que combinan reglas contables exactas e integración con modelos de IA generativa. Las mayores reservas del Juicio de Expertos se concentran en la **Barra Mensual Interactiva y Alertas (+11,9 %)** —para lograr una interacción táctil y de escritorio impecable al desplegar detalles por clic—, el **Motor de Liquidación Salarial (+11,5 %)** —para asegurar error \$ 0,00 frente a los recibos reales en 1.ª y 2.ª quincena— y la **Lectura de PDFs de Horarios con Gemini AI (+11,3 %)** —por la variabilidad de formatos en grillas de turnos—.

**Decisión de estimación única (Línea Base Adoptada):** Se adopta el promedio aritmético exacto entre PERT y Juicio de Expertos: $(423,0 + 466,0) / 2 = \mathbf{444,5\text{ horas-persona}}$. Este valor cae holgadamente dentro del intervalo de confianza del 95 % de PERT ($423,0 \pm 2 \times 14,2 \implies [394,6\text{ a }451,4\text{ hs}]$), equilibrando el rigor analítico con el resguardo operativo necesario para la precisión salarial y documental.

---

## 4. Esfuerzo, Duración y Costo

### A. Duración del Proyecto

| Recurso / Parámetro | Detalle | Valor |
| :--- | :--- | :--- |
| Capacidad Bruta Semanal | Dedicación equivalente de equipo (3 roles / 5 días) | 54,0 hs/semana |
| Factor de Productividad Real | Coordinación, revisiones y pruebas de validación (15 %) | 85 % |
| **Capacidad Neta Semanal** | $54,0\text{ hs} \times 0,85$ | **45,9 hs/semana** |
| **Duración Calculada** | $444,5\text{ hs} / 45,9\text{ hs/semana}$ | **9,7 semanas (~10 semanas)** |

### B. Presupuesto y Costos

Manteniendo la restricción de bajo costo operativo (R2), se aprovechan capas gratuitas de hosting y el *Free Tier* / bajo consumo por tokens de Google Gemini API (4 a 6 PDFs mensuales por usuario):

| Concepto de Costo | Monto |
| :--- | :--- |
| Hosting Web + Base de Datos Cloud (capas gratuitas / VPS económico 3 meses) | \$0 – \$30 USD |
| Consumo Google Gemini API (procesamiento de PDFs de horarios y convenios — Free Tier / margen pago) | \$0 – \$10 USD |
| Dominio personalizado opcional (.com / .app, 1 año) | \$15 USD |
| Alertas visuales dentro de la aplicación (sin SMS ni APIs de mensajería paga) | \$0 USD |
| Certificado SSL/TLS (Let's Encrypt / automático en PaaS) | \$0 USD |
| **TOTAL COSTO REAL DE INFRAESTRUCTURA Y API** | **\$15 – \$55 USD** |
| Costo de Oportunidad Simulado ($444,5\text{ hs} \times \$10\text{ USD/h}$) | \$4.445 USD |
| **PRESUPUESTO TOTAL SIMULADO DE MERCADO** | **\$4.500 USD** |

---

## 5. Análisis de Restricciones y Priorización hacia MVP

| Prioridad | Módulos Incluidos | Esfuerzo Base (PERT) | Tiempo Acum. | Justificación |
| :--- | :--- | :---: | :---: | :--- |
| **Crítica (P1)** | 1. Base/Perfil/PWA + 2. Normativa CCT 329/2000 y Jornadas + 3. Motor Salarial y Pre-Recibo | 198,0 hs | ~4,3 semanas | Núcleo normativo y cálculo salarial exacto indispensable. |
| **Alta (P2)** | + 4. Lectura de PDFs de Horarios (Gemini AI) + 5. Actualización de Convenios vía PDF (Gemini AI) | 303,0 hs | ~6,6 semanas | Automatiza de punta a punta la entrada de turnos y paritarias. |
| **Alta (P3)** | + 6. Barra Mensual Interactiva con Detalle por Clic, Calendario y Alertas In-App | 345,0 hs | ~7,5 semanas | Consolida la experiencia visual diaria solicitada por el usuario. |
| **Complementaria (P4)** | + 7. Validación contra Recibos Reales/Testing/Deploy + 8. Documentación y Capacitación | 423,0 hs | ~9,2 a 10 semanas | Asegura conciliación al centavo, estabilidad cloud y adopción. |

---

## 6. Métricas de Software Seleccionadas

1. **Cantidad de Pantallas / Vistas Únicas (14 vistas):** Login/Registro, Perfil Laboral (Nombre p/ filtro PDF, Categoría y Fecha de Ingreso), Dashboard Principal con Barra Mensual Interactiva, Panel/Modal de Detalle Diario al Clic, Carga de PDF de Horarios (Gemini AI), Pantalla Editable de Confirmación de Horarios, Registro/Edición Manual de Jornadas y Horas Adicionales, Vista Espejo del Pre-Recibo (1.ª/2.ª Quincena y Mensual), Historial Comparativo de Liquidaciones, Módulo de Convenio Vigente y Tabla de 16 Categorías, Carga de PDF de Convenio Actualizado (Gemini AI), Comparativa Visual «Antes vs. Después» de Escalas, Calendario de Feriados/Día del Gremio y Centro de Alertas Visuales In-App.
2. **Endpoints / Operaciones de API (~32 operaciones):** Autenticación y perfil, CRUD de jornadas y clasificación automática de turnos, motor de liquidación quincenal/mensual (haberes, antigüedad, presentismo, nocturnidad, feriados y retenciones), pipeline seguro de carga y parseo Gemini AI para PDFs de horarios, pipeline seguro Gemini AI para PDFs de escalas CCT 329/2000 con versionado por vigencia, consultas agregadas para la barra mensual interactiva y endpoints de calendario/alertas visuales.

---

## 7. Cono de Incertidumbre

En fase de especificación de requisitos, el Cono de Incertidumbre se ubica en un rango de $0,67\times$ a $1,50\times$ (entre $298\text{ y }667\text{ hs}$ sobre la línea base adoptada de $444,5\text{ hs}$). Las tareas con mayor variabilidad inicial son el **Motor de clasificación horaria automática con nocturnidad y feriados (Tarea 2.2, $\sigma = 3,7\text{ hs}$)**, el **Motor de haberes y retenciones quincenales (Tareas 3.1 y 3.2, $\sigma = 3,7\text{ hs}$)** y el **Parser inteligente de PDFs de horarios con Gemini AI (Tarea 4.2, $\sigma = 3,7\text{ hs}$)**. Al finalizar la Iteración 1, la incertidumbre se comprimirá al rango $0,85\times$ a $1,15\times$, permitiendo un seguimiento riguroso en el TP N.º 4 y TP N.º 5.
