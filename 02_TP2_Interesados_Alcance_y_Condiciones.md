# GESTIÓN DE DESARROLLO DE SOFTWARE
**Unidad N.º 3 · Alcance, interesados y condiciones del proyecto**

# TRABAJO PRÁCTICO N.º 2
## Interesados, Alcance y Condiciones del Proyecto

| Campo | Detalle |
| :--- | :--- |
| **Proyecto / TFI** | Sistema Integral de Gestión y Control de Horas Laborales y Liquidación Salarial (SIGCH) |
| **Fecha** | Noviembre de 2026 |

| PUNTO DE PARTIDA · TP N.º 1 |
| :--- |
| **Objetivo general:** lograr que el trabajador jornalizado registre, audite y proyecte con exactitud sus jornadas laborales y su remuneración quincenal y mensual bajo el CCT N.º 329/2000 (Rama Servicios Rápidos) mediante una aplicación web híbrida (PWA) con Gemini AI integrada para lectura de PDFs de horarios y actualización de convenios.<br>**Objetivos específicos:** **OE1** Perfil laboral, base normativa CCT 329/2000 y registro de jornadas · **OE2** Motor de cálculo quincenal/mensual y emisión de pre-recibo exacto · **OE3** Lectura de PDFs de horarios con Gemini AI (nombre, franjas, nocturnas y feriados) · **OE4** Actualización de convenios/escalas vía PDF con Gemini AI y versionado · **OE5** Barra mensual interactiva con detalle por clic, alertas in-app, diseño híbrido PWA y disponibilidad. |

---

## 1. Registro de interesados

| Interesado | Rol en el proyecto | Expectativa concreta | Objetivos |
| :--- | :--- | :--- | :--- |
| **Trabajador Titular / Patrocinador (Usuario Principal)** | Define las reglas operativas, aporta los recibos testigo y PDFs de convenio/horarios, valida los cálculos y aprueba la versión 1.0. | Subir el PDF de sus horarios y ver al instante sus jornadas en una barra mensual interactiva (con detalle al clic), saber exactamente cuánto cobrará al emitir cada recibo quincenal/mensual y actualizar el valor hora subiendo nuevos PDFs de paritarias. | OE1 a OE5 |
| **Compañeros de Trabajo / Usuarios Secundarios (Opcional)** | Potenciales usuarios jornalizados del mismo convenio (CCT N.º 329/2000) que podrían adoptar la app con su propia cuenta privada. | Seleccionar su categoría entre las 16 del convenio, configurar su fecha de ingreso/antigüedad y contar con la misma precisión de cálculo y lectura de horarios. | OE1, OE2, OE3, OE5 |
| **Desarrollador / Equipo de Desarrollo** | Diseña la arquitectura, implementa el motor salarial del CCT 329/2000, integra Google Gemini API, valida al centavo contra recibos reales y despliega la app. | Contar con fórmulas salariales 100 % verificadas (sin ambigüedades en retenciones ni nocturnidad), PDFs de muestra reales y alcance acotado a 10 semanas. | OE1 a OE5 |
| **Proveedores Externos (Google Gemini API y Hosting Cloud)** | Proveen la infraestructura de ejecución, base de datos y el motor de visión/procesamiento documental de PDFs. | Estabilidad de disponibilidad (uptime $\ge 99,5\%$), respuesta predecible en la API de Gemini y operación dentro de capas gratuitas o de mínimo costo. | OE3, OE4, OE5 |

### Matriz de poder e interés

| | **INTERÉS BAJO** | **INTERÉS ALTO** |
| :--- | :--- | :--- |
| **PODER ALTO** | **Mantener satisfecho**<br>*Sin interesados en este cuadrante*<br>Al tratarse de una aplicación personal a medida con reglas laborales concretas, quien aprueba el alcance es también su usuario diario principal. | **Gestionar de cerca**<br>*Trabajador Titular (Patrocinador) · Equipo de Desarrollo*<br>Definen y validan las reglas exactas del CCT 329/2000, la conciliación con recibos reales, el formato de extracción Gemini y la ergonomía de la barra mensual interactiva. |
| **PODER BAJO** | **Monitorear**<br>*Proveedores Cloud y Google Gemini API · Entidades emisoras de PDFs (Empresa / Sindicato)*<br>No participan en decisiones del proyecto, pero se monitorean cuotas de API, uptime y eventuales cambios de diseño en los PDFs de horarios o escalas. | **Mantener informados**<br>*Compañeros de Trabajo / Usuarios Secundarios*<br>Se consideran sus variantes de categoría (las 16 escalas del convenio) y se recogen observaciones de usabilidad móvil para futuras versiones. |

---

## 2. Documento de alcance

El proyecto entrega la versión 1.0 completamente funcional de **SIGCH**, cubriendo de punta a punta los cinco objetivos específicos definidos en el TP N.º 1.

### 2.1 Inclusiones

| Entregable | Qué incluye la primera versión (v1.0) | Objetivos |
| :--- | :--- | :--- |
| **Aplicación Web Híbrida Adaptativa + PWA y Perfil Laboral** | Única base de código instalable en pantalla de inicio móvil (PWA) y optimizada para PC. Incluye autenticación privada, configuración del **Perfil Laboral** (apellido y nombre exacto para filtrar el PDF de horarios, legajo opcional, categoría entre las 16 del CCT N.º 329/2000, fecha de ingreso para cálculo automático de antigüedad, condición de jornada parcial/completa y obra social) y registro de auditoría de cambios. | OE1, OE5 |
| **Base Normativa CCT N.º 329/2000 y Registro de Jornadas** | Carga inicial verificada de la escala **Noviembre 2026 (Rama Servicios Rápidos)** —incluyendo las 16 categorías (ej. *Empleado B*: básico mensual \$ 1.314.499, no rem. \$ 28.919, valor hora \$ 6.919,91, no rem. \$ 152,24/h) y Jornada Nocturna Art. 54 (\$ 736,33 + \$ 16,20/h)— más calendario configurable de **Feriados Nacionales** y **Día del Gremio** (Art. 62: 12 de enero o lunes siguiente). Motor que, dada una franja horaria (ej. `16:00 a 23:30`), calcula automáticamente horas totales, **horas nocturnas (21:00–06:00 hs)**, **horas feriadas** y permite registrar **horas adicionales / extras** y ausencias. | OE1, OE5 |
| **Motor de Liquidación Salarial y Emisión de Pre-Recibo** | Cálculo exacto de haberes y retenciones para **1.ª quincena (días 1 al 15)**, **2.ª quincena (días 16 al fin de mes)** y **consolidado mensual**, emitiendo un pre-recibo detallado con:<br>• *Haberes Remunerativos:* Horas Básicas Normales (Cód. 1), Adicional Nocturno Art. 54 (Cód. 2), Recargo Horas Nocturnas 13,33 % LCT Art. 200 (Cód. 32), Horas Feriadas con recargo Art. 63 (1,5× adicional sobre hora normal), Horas Adicionales/Extras, Adicional por Antigüedad Art. 51 (Cód. 95: 1 % por año desde los 2 años cumplidos sobre subtotal remunerativo base) y Premio a la Concurrencia Efectiva / Presentismo Art. 50 (14 % sobre remuneración bruta mensual si hubo asistencia perfecta).<br>• *Conceptos No Remunerativos:* Asignación Extra No Rem. (Cód. 424) y Adicional Hs Noct. No Rem. (Cód. 430).<br>• *Retenciones:* Jubilación 11 % s/ rem. (Cód. 200), Ley 19.032 3 % s/ rem. (Cód. 201), Aporte Sindical 3 % s/ total bruto (Cód. 203), Obra Social 3 % s/ básico mensual jornada completa en 2.ª quincena (Art. 92 ter LCT) y Redondeo (Cód. 999). | OE2 |
| **Módulo IA Gemini: Lectura Automática de PDFs de Horarios** | Carga de archivos PDF de horarios laborales emitidos por la empresa. **Google Gemini AI** procesa el documento con un esquema JSON estructurado, filtra exclusivamente las filas correspondientes al **nombre del trabajador**, extrae fecha/día, franja horaria (entrada–salida) y cantidad de horas, marca automáticamente **horas nocturnas** y **días feriados**, y muestra una **pantalla de revisión previa** editable para que el usuario confirme antes de impactar en el calendario y el cálculo salarial. | OE3 |
| **Módulo IA Gemini: Actualización de Convenios vía PDF** | Carga de nuevos PDFs de escalas salariales del CCT N.º 329/2000 (u actualizaciones paritarias). **Google Gemini AI** extrae la tabla completa de categorías, valores hora básicos y no remunerativos, el adicional de Jornada Nocturna (Art. 54) y los artículos porcentuales (Art. 50, 51, 62 y 63), muestra una **comparativa «Antes vs. Después»** resaltando los cambios detectados y, tras aprobación del usuario, crea una nueva **versión de escala por fecha de vigencia** sin alterar los recibos históricos cerrados. | OE4 |
| **Barra Mensual Interactiva con Detalle por Clic y Alertas In-App** | Componente visual protagonista que muestra la **barra mensual de días y horas trabajadas** (codificada por colores para horas comunes, nocturnas, adicionales y feriados). **Al hacer clic** en el mes o en cualquier día/segmento de la barra, despliega un panel/modal con el detalle exacto (fecha, franja horaria, horas desglosadas, recargos aplicados e importe estimado). Incluye centro de **alertas visuales in-app** (aviso de impacto en presentismo al registrar falta, salto próximo de porcentaje de antigüedad y recordatorio de revisión de escala paritaria). | OE5 |

### 2.2 Lineamientos de Diseño UI/UX (Móvil vs. Computadora)

La interfaz adopta un diseño **híbrido adaptativo** pensado para dos escenarios concretos del trabajador:

* **Vista Celular (Mobile-First operativo — Carga rápida de PDF y consulta diaria):**
  * *Navegación inferior fija (Bottom Bar):* 4 accesos directos al alcance del pulgar (*Resumen/Barra*, *Subir PDF*, *Pre-Recibo*, *Convenio*).
  * *Barra Mensual Táctil con Drawer de Detalle:* Barra horizontal interactiva de días del mes con total de horas visibles arriba; al tocar cualquier día o el resumen mensual se abre una tarjeta inferior (*bottom sheet*) con la franja horaria (`16:00–23:30`), el desglose de horas nocturnas/feriadas y lo ganado ese día.
  * *Carga ágil de PDF de horarios:* Botón destacado para adjuntar el PDF recién recibido por WhatsApp/correo desde el celular, con indicadores claros de progreso y tarjetas editables de confirmación en 1 columna.
* **Vista Computadora (Dashboard analítico — Auditoría de Quincena y Paritarias):**
  * *Barra lateral izquierda fija (Sidebar):* Acceso directo a *Panel y Barra Mensual*, *Cargar Horarios (IA)*, *Jornadas y Feriados*, *Pre-Recibo Quincenal/Mensual*, *Convenio y Escalas (IA)*, *Historial* y *Perfil Laboral*.
  * *Grilla KPI Bento Grid + Vista Dividida de Pre-Recibo:* Tarjetas superiores (*Horas del Mes*, *Horas Nocturnas / Feriadas*, *Bruto Estimado*, *Neto Estimado a Cobrar*), barra mensual interactiva expandida con panel de detalle lateral y vista espejo de recibo de haberes (Haberes vs. Retenciones vs. No Remunerativos) lista para contrastar contra el recibo oficial de la empresa.

### 2.3 Exclusiones explícitas

*Exclusión definitiva:* descartada por naturaleza del proyecto o restricciones legales/de costo. *Exclusión pospuesta (Futuro Alcance):* fuera de v1.0 para resguardar el plazo de 10 semanas, documentada para v1.1 / v2.0.

| Qué NO incluye | Tipo | Aclaración |
| :--- | :--- | :--- |
| **Emisión de recibos legales con firma digital o presentación ante ARCA / F.931** | Definitiva | El sistema emite un **pre-recibo estimativo de uso personal y auditoría** para el trabajador; no reemplaza la liquidación oficial del empleador ni interactúa con organismos fiscales. |
| **Integración directa con sistemas de RR.HH. o relojes biométricos de la empresa** | Definitiva | La empresa no expone APIs privadas; la entrada de datos se realiza mediante la carga del PDF de horarios oficial o carga manual. |
| **Envío de notificaciones externas pagas (SMS / WhatsApp Business API)** | Definitiva | Se mantiene costo operativo mínimo centralizando todos los avisos en el centro de alertas visuales dentro de la aplicación. |
| **Cálculo de Impuesto a las Ganancias (4.ª categoría) y cargas patronales completas** | Definitiva | En v1.0 el foco es el **sueldo neto de bolsillo del trabajador** (no el costo laboral total del empleador ni liquidación impositiva de 4.ª categoría). |
| **Escaneo con IA del recibo de sueldo oficial para conciliación automática línea por línea** | Pospuesta | En v1.0 el usuario contrasta visualmente el pre-recibo calculado contra su recibo oficial. La lectura OCR/IA del recibo oficial queda para v1.1. |
| **Cálculo automático de Aguinaldo (SAC), Vacaciones y Licencias Especiales** | Pospuesta | En v1.0 se calculan jornadas ordinarias, adicionales, nocturnas, feriados, antigüedad y presentismo. SAC y vacaciones quedan para v1.1. |
| **Soporte multi-convenio de otros gremios (Comercio, UOM, Gastronómicos, etc.)** | Pospuesta | La arquitectura versiona escalas y parámetros, pero v1.0 se certifica y calibra específicamente sobre el **CCT N.º 329/2000 (Rama Servicios Rápidos)**. |
| **Publicación paga en Google Play / App Store** | Pospuesta | El acceso con ícono directo desde el celular se resuelve mediante tecnología **PWA instalable** sin costos de tienda. |

---

## 3. Criterios de aceptación

| N.º | Criterio de aceptación | Cómo se verifica (dato u observación concreta) | Objetivo |
| :--- | :--- | :--- | :--- |
| **CA1** | El sistema autentica al trabajador, configura su perfil (nombre p/ filtro PDF, categoría del CCT 329/2000 y fecha de ingreso) y registra/clasifica correctamente horas comunes, adicionales, nocturnas (21:00–06:00) y feriadas (nacionales + Día del Gremio). | Ejecución de 20 casos de prueba horaria (incluyendo turno que cruza las 21:00 hs, turno que cruza la medianoche, feriado nacional y 12 de enero): 100 % de exactitud en la partición horaria y en el porcentaje automático de antigüedad. | OE1 |
| **CA2** | El motor salarial emite el pre-recibo de 1.ª quincena, 2.ª quincena y consolidado mensual reproduciendo exactamente los recibos testigo reales y aplicando antigüedad (Art. 51), presentismo 14 % (Art. 50), nocturnidad (Art. 54 + 13,33 %), feriados (Art. 63: 1,5× adicional) y descuentos reales (incluyendo Obra Social sobre básico jornada completa en 2.ª quincena). | Conciliación exacta (\$ 0,00 de diferencia) frente a los dos recibos reales de Octubre 2026 (neto 1.ª quincena \$ 289.219,00; neto 2.ª quincena \$ 95.892,00) y verificación de 4 escenarios completos con la escala de Noviembre 2026. | OE2 |
| **CA3** | Al subir un PDF de horarios de trabajo, Gemini AI filtra el nombre del trabajador, extrae días, franjas horarias y horas totales, identifica horas nocturnas y feriados, y permite editar/confirmar antes de guardar. | Prueba controlada con 10 PDFs de horarios laborales: precisión $\ge 95\%$ en extracción de campos, identificación 100 % correcta de turnos nocturnos y feriados tras confirmación y tiempo total de flujo $< 60\text{ segundos}$. | OE3 |
| **CA4** | Al subir un PDF actualizado del convenio CCT N.º 329/2000, Gemini AI extrae las 16 categorías (básico, no remunerativo, valor hora), Jornada Nocturna (Art. 54) y porcentajes, muestra comparativa antes/después y actualiza la nueva vigencia sin alterar liquidaciones históricas. | Prueba real cargando el PDF oficial de Noviembre 2026 sobre una base precargada con Octubre 2026: actualización 100 % exacta de los valores (ej. *Empleado B* \$ 6.919,91 + \$ 152,24/h y nocturno \$ 736,33 + \$ 16,20/h) manteniendo intactos los recibos de octubre. | OE4 |
| **CA5** | La barra mensual interactiva muestra los días del mes y horas trabajadas y despliega el detalle completo al hacer clic; las alertas in-app operan correctamente; la PWA se instala en celular y el servidor mantiene $\ge 99,5\%$ de uptime mensual. | Prueba real de interacción táctil y de escritorio (clic en mes y días mostrando franjas, nocturnas, feriados e importes), instalación PWA en Android/iOS y reporte de monitoreo externo $\ge 99,5\%$. | OE5 |

---

## 4. Supuestos y restricciones

### 4.1 Supuestos (lo que damos por cierto para planificar)
* **S1.** El trabajador cuenta con acceso a los archivos PDF digitales de sus horarios laborales (en formato texto o imagen legible) y de las escalas salariales publicadas por la Federación Trabajadores Pasteleros (`federaciondepasteleros.org`).
* **S2.** El trabajador dispone de un celular o PC con conexión a Internet al momento de subir PDFs para su procesamiento con la API de Google Gemini.
* **S3.** El nombre configurado en el perfil coincide razonablemente con la forma en que figura en la planilla de horarios de la empresa (permitiendo variaciones menores de mayúsculas, tildes u orden Apellido/Nombre).
* **S4.** El trabajador revisará y confirmará la pantalla de previsualización cada vez que Gemini AI extraiga turnos o una nueva escala paritaria, asegurando control humano sobre la información financiera.

### 4.2 Restricciones (límites fijos del proyecto)
* **R1. Tiempo:** La versión 1.0 debe completarse en un cronograma acotado de **10 semanas** de desarrollo neto.
* **R2. Presupuesto:** Proyecto personal de bajo costo operativo; se priorizan tecnologías Open Source, hosting cloud gratuito o de mínimo costo (*Free Tier*) y consumo controlado de Google Gemini API (*Free Tier* / *pay-as-you-go* de centavos mensuales).
* **R3. Privacidad y Seguridad:** Los horarios laborales, sueldos y datos de perfil son información personal confidencial; el acceso debe estar protegido mediante autenticación privada, HTTPS/TLS y resguardo seguro de la API Key de Gemini únicamente del lado del servidor (nunca expuesta en el navegador).
* **R4. Única base de código híbrida (PWA) + Integración obligatoria con Gemini:** La aplicación debe operar en PC y celular desde una sola base web instalable e integrar específicamente la API oficial de **Google Gemini** para la lectura de PDFs de horarios y convenios.

---

## 5. Riesgos identificados de manera informal

| N.º | Situación que complicaría el proyecto | Objetivo afectado |
| :--- | :--- | :--- |
| **RI1** | **Variabilidad o baja legibilidad en los PDFs de horarios o convenios:** grillas escaneadas con baja resolución, abreviaturas del nombre del trabajador o cambios de diseño en las planillas que generen extracciones parciales o erróneas en Gemini AI. | OE3, OE4 |
| **RI2** | **Desborde del alcance (*scope creep*):** intentar sumar durante v1.0 funcionalidades complejas no planificadas (escaneo automático del recibo oficial, cálculo de Aguinaldo/SAC, vacaciones o múltiples gremios) retrasando el núcleo de cálculo y carga de horarios. | OE1 a OE5 |
| **RI3** | **Desvíos en las reglas finas de liquidación del CCT N.º 329/2000:** errores al calcular turnos que cruzan las 21:00 hs o la medianoche, el recargo nocturno del 13,33 %, la base exacta de antigüedad, el recargo de feriado (1,5×), el aporte sindical sobre bruto o el descuento mensual de Obra Social en la 2.ª quincena. | OE1, OE2 |
| **RI4** | **Fricción visual o táctil en la barra mensual interactiva en celular:** dificultad para distinguir días con nocturnidad/feriados, tocar barras pequeñas o leer el detalle desplegado en pantallas chicas. | OE5 |
| **RI5** | **Caída temporal o límite de cuota (*rate limit*) de Google Gemini API o del servidor cloud:** imposibilidad momentánea de procesar PDFs automáticamente o consultar las horas cargadas. | OE3, OE4, OE5 |

---

## 6. Revisión cruzada y validación de reglas de negocio

| Pregunta de la revisión | Qué se observó en los 3 PDFs reales analizados | Qué se ajustó / precisó en este documento |
| :--- | :--- | :--- |
| **¿Por qué en la 2.ª quincena el descuento de Obra Social (\$ 39.434,97) es tan alto respecto a lo trabajado?** | En el Recibo 1.ª quincena 10/2026 Obra Social fue \$ 0,00; en el Recibo 2.ª quincena 10/2026 se descontaron \$ 39.434,97, que equivalen exactamente al **3 % del Básico Mensual de jornada completa** de *Empleado B* (\$ 1.314.499 $\times$ 3 %, Art. 92 ter LCT). | Se modeló explícitamente la liquidación diferenciada **1.ª quincena vs. 2.ª quincena**, aplicando la Obra Social mensual completa en la 2.ª quincena (configurable para contratos jornada parcial o completa) en OE2 y CA2. |
| **¿Cómo impacta una actualización paritaria del convenio sobre el valor hora y los recibos viejos?** | Entre los recibos de Octubre 2026 (\$ 6.443,12 + \$ 476,79 no rem. = 7,4 %) y el PDF de Noviembre 2026 (\$ 6.919,91 + \$ 152,24 no rem. = 2,20 %), la suma no remunerativa se incorporó al básico y nació una nueva asignación no remunerativa. | Se diseñó el módulo de convenios con **versionado por fecha de vigencia** (OE4 / CA4), permitiendo recalcular el futuro con la escala nueva sin alterar nunca los recibos ya liquidados de meses previos. |
| **¿Qué compone exactamente el pago de una hora nocturna y el adicional por antigüedad?** | Los recibos revelaron que además del *Adicional Nocturno* Art. 54 (Cód. 2) y su suma no remunerativa (Cód. 430), existe el *Recargo Hs Nocturnas* (Cód. 32) del **13,33 %** (8 min/h, LCT Art. 200), y que la *Antigüedad* (4 %) se aplica sobre $(\text{Hs Básicas} + \text{Adic. Noct.} + \text{Recargo Noct.})$. | Se incorporaron ambas fórmulas exactas al motor salarial (CA2) y se fijó como criterio de validación reproducir ambos recibos reales con \$ 0,00 de desvío. |
| **¿Cómo evitar que un error de lectura de Gemini AI contamine el cálculo del sueldo?** | Los modelos de IA pueden malinterpretar celdas muy juntas o formatos atípicos en PDFs de turnos. | Se estableció como regla obligatoria una **pantalla de revisión y confirmación humana** antes de persistir tanto horarios extraídos (OE3) como nuevas escalas de convenio (OE4). |

---

## 7. Reflexión sobre el uso de IA

En esta instancia de definición de alcance la inteligencia artificial colaboró en la revisión cruzada entre los requerimientos expresados por el usuario y la evidencia real contenida en los dos recibos quincenales y la escala del CCT N.º 329/2000. Este contraste permitió cerrar ambigüedades críticas antes de estimar esfuerzos: fijar el modelo de versionado histórico de escalas, separar con claridad la 1.ª y 2.ª quincena por el impacto de la Obra Social y el Presentismo mensual, especificar las exclusiones pospuestas (como SAC, vacaciones y escaneo del recibo oficial) y diseñar los controles de validación humana sobre las salidas de Gemini AI.
