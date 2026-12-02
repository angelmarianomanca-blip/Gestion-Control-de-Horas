# GESTIÓN DE DESARROLLO DE SOFTWARE — UNIDAD N.º 6
# TRABAJO PRÁCTICO N.º 5
## PARTE A: SEGUIMIENTO Y CONTROL

| Ficha de Control | Datos y Parámetros del Proyecto |
| :--- | :--- |
| **Proyecto / TFI** | Sistema Integral de Gestión y Control de Horas Laborales y Liquidación Salarial (SIGCH) |
| **Punto de Control** | Auditoría al Cierre de la Semana 5 (50 % del Cronograma Global) |
| **Hito Auditado** | Hito H2 — MVP Normativo CCT N.º 329/2000 y Motor de Liquidación Salarial Conciliado |
| **Línea Base del Proyecto (TP 3 / TP 4)** | 10 Semanas · 8 Paquetes (26 tareas) · $BAC = 423,0\text{ hs}$ PERT ($\sigma = 14,2\text{ hs}$) / $466,0\text{ hs}$ Juicio de Expertos (Línea base adoptada: $444,5\text{ hs}$) |
| **Capacidad Neta Semanal** | 45,9 hs/semana (54,0 hs brutas con factor de productividad real del 85 %) |
| **Fecha de Corte / Control** | Fin de Semana 5 (Mitad exacta del cronograma de 10 semanas) |
| **Diagnóstico Integrado** | **EN CONTROL** — Desvío técnico leve dentro del margen de Juicio de Expertos (0 % Riesgos Materializados) |

---

## 1. Indicadores de Seguimiento a la Fecha de Corte (Fin de Semana 5)

Se establece como fecha de corte formal el cierre de la **Semana 5** (punto de auditoría del Hito H2). Según la línea base planificada en el TP N.º 4 ($BAC_{\text{PERT}} = 423,0\text{ hs}$ / $444,5\text{ hs}$ adoptadas), a esta fecha debían encontrarse finalizados los Paquetes 1, 2 y 3, más las tareas 4.1 y 4.2 del Paquete 4 ($17,0 + 21,0 = 38,0\text{ hs}$). Esto configuraba un Valor Planificado acumulado de **$PV = 236,0\text{ hs}$**, equivalente al **55,8 %** del BAC PERT.

| Dimensión | Indicador y Fórmula | Meta / Línea Base | Valor Real al Corte | Estado y Diagnóstico |
| :--- | :--- | :--- | :--- | :--- |
| **1. Cronograma**<br>*(Físico y Temporal)* | • Avance Planificado ($PV\%$)<br>• Avance Físico Real ($EV\%$)<br>• Variación ($SV = EV - PV$)<br>• Desempeño ($SPI = EV / PV$)<br>• Cumplimiento Hitos H1 y H2 | • $PV = 236,0\text{ hs}$ (55,8 %)<br>• $SPI$ meta $\ge 0,95$<br>• H1 (S2) y H2 (S5) al 100 % | • $EV = 222,0\text{ hs}$ (52,5 %)<br>• $SV = -14,0\text{ hs}$ (-3,3 %)<br>• $SPI = 0,941$ (94,1 %)<br>• H1: 100 % \| H2: 100 % (Liquidación) | **DESVÍO LEVE (ÁMBAR)**<br>Hito H2 cumplido y conciliado con recibos reales; atraso de 14,0 hs (~1,5 días laborables) en el cierre del parser Gemini de horarios (tarea 4.2 al 33,3 %). |
| **2. Esfuerzo / Costo**<br>*(Horas-Hombre)* | • Esfuerzo Real Imputado ($AC$)<br>• Variación Esfuerzo ($CV = EV - AC$)<br>• Eficiencia ($CPI = EV / AC$)<br>• Proyección ($EAC = BAC / CPI$) | • $PV$ a S5 $= 236,0\text{ hs}$<br>• $BAC_{\text{PERT}} = 423,0\text{ hs}$<br>• Techo J. Exp. $= 466,0\text{ hs}$<br>• $CPI$ meta $\ge 0,95$ | • $AC = 239,0\text{ hs}$ (56,5 %)<br>• $CV = -17,0\text{ hs}$<br>• $CPI = 0,929$ (92,9 %)<br>• $EAC = 455,4\text{ hs}$ | **DENTRO DEL TECHO (VERDE)**<br>Se consumieron 17,0 hs más que PERT, proyectando un cierre ($EAC = 455,4\text{ hs}$) que queda 10,6 hs debajo del techo de 466,0 hs de Juicio de Expertos. |
| **3. Riesgos**<br>*(Matriz TP N.º 4)* | • Tasa Materialización<br>• Efectividad Mitigaciones<br>• Desvíos por Causas Externas | • 5 riesgos (RI1 a RI5)<br>• Meta: 0 riesgos críticos materializados | • **0 de 5 materializados (0,0 %)**<br>• Mitigaciones RI2 y RI3 100 % efectivas | **ÓPTIMO (VERDE)**<br>Ningún riesgo se materializó. El desvío es estrictamente técnico y responde a la conciliación al centavo del motor salarial CCT N.º 329/2000. |

### Interpretación Conjunta y Diagnóstico Metodológico
El 0 % de riesgos materializados confirma que validar desde el inicio las reglas reales de los dos recibos de Octubre 2026 y la escala de Noviembre 2026 (RI3) junto con mantener blindado el alcance (RI2) funcionó eficazmente. Al comparar $AC = 239,0\text{ hs}$ frente a $PV = 236,0\text{ hs}$, se observa que el equipo cumplió con regularidad la carga semanal planificada (+3,0 hs). El valor ganado ($EV = 222,0\text{ hs}$, $SPI = 0,941$, $CPI = 0,929$) evidencia que los Paquetes 1, 2 y 3 consumieron en la práctica las horas anticipadas por el **Juicio de Expertos** (83, 65 y 68 hs reales frente a 84, 65 y 68 hs de J. Exp.), confirmando la solidez del rango adoptado en el TP N.º 3.

---

## 2. Comparación Planificado vs. Real (Semanas 1 a 5)

### 2.1 Evolución Semanal Acumulada (Línea Base PERT vs. Valor Ganado y Esfuerzo Real)

| Semana / Hito | Planificado ($PV$) | Real Ganado ($EV$) | Esfuerzo Real ($AC$) | Variaciones y Estado de Tareas |
| :--- | :--- | :--- | :--- | :--- |
| **Semana 1** | 45,0 hs \| **45,0 hs** (10,6 %) | 45,0 hs \| **45,0 hs** (10,6 %) | 47,0 hs \| **47,0 hs** | $SV = 0,0\text{h}$ ($SPI\ 1,00$) \| $CV = -2,0\text{h}$ ($CPI\ 0,96$)<br>1.1, 1.2 y avance de 1.3 cerrados. UI híbrida (barra mensual + móvil) insumió 21 hs (J. Exp.). |
| **Semana 2 (★ H1)** | 46,0 hs \| **91,0 hs** (21,5 %) | 46,0 hs \| **91,0 hs** (21,5 %) | 48,0 hs \| **95,0 hs** | $SV = 0,0\text{h}$ ($SPI\ 1,00$) \| $CV = -4,0\text{h}$ ($CPI\ 0,96$)<br>Paquete 1 cerrado al 100 % (★ Hito H1 cumplido) e inicio de 2.1 (escala 16 categorías). |
| **Semana 3** | 48,0 hs \| **139,0 hs** (32,9 %) | 44,0 hs \| **135,0 hs** (31,9 %) | 48,0 hs \| **143,0 hs** | $SV = -4,0\text{h}$ ($SPI\ 0,97$) \| $CV = -8,0\text{h}$ ($CPI\ 0,94$)<br>2.1 y 2.2 (clasificador nocturno 21:00–06:00 y feriados/Día Gremio) cerrados con rigor J. Exp. |
| **Semana 4** | 49,0 hs \| **188,0 hs** (44,4 %) | 45,0 hs \| **180,0 hs** (42,6 %) | 49,0 hs \| **192,0 hs** | $SV = -8,0\text{h}$ ($SPI\ 0,96$) \| $CV = -12,0\text{h}$ ($CPI\ 0,94$)<br>Se cierra Paquete 2 (100 %) y se completan 3.1 y 3.2 (haberes CCT + corte quincenal Obra Social). |
| **Semana 5 (★ H2)** | 48,0 hs \| **236,0 hs** (55,8 %) | 42,0 hs \| **222,0 hs** (52,5 %) | 47,0 hs \| **239,0 hs** | $SV = -14,0\text{h}$ ($SPI\ 0,941$) \| $CV = -17,0\text{h}$ ($CPI\ 0,929$)<br>Se cierra Paquete 3 (100 %, ★ Hito H2 conciliado) y 4.1 (conector Gemini). Resta 66,7 % de 4.2 (14,0 hs). |

### 2.2 Desempeño Acumulado por Paquete de Trabajo al Corte (Fin S5)

| Paquete de Trabajo | Planificado ($PV$) | Ganado Real ($EV$) | Esfuerzo Real ($AC$) | Estado al Corte |
| :--- | :---: | :---: | :---: | :--- |
| Paquete 1: Plataforma Base, Perfil Laboral, UI Híbrida y PWA | 78,0 hs (100 %) | 78,0 hs (100 %) | 83,0 hs | **COMPLETADO** (J. Exp.: 84 hs) |
| Paquete 2: Normativa CCT 329/2000, Jornadas y Feriados | 59,0 hs (100 %) | 59,0 hs (100 %) | 65,0 hs | **COMPLETADO** (J. Exp.: 65 hs) |
| Paquete 3: Liquidación Quincenal/Mensual y Pre-Recibo | 61,0 hs (100 %) | 61,0 hs (100 %) | 68,0 hs | **COMPLETADO** (J. Exp.: 68 hs) |
| Paquete 4: Integración Gemini AI — PDF Horarios (4.1 y 4.2) | 38,0 hs (71,7 %) | 24,0 hs (45,3 %) | 23,0 hs | **EN CURSO** (Resta 66,7 % de 4.2) |
| **TOTALES AL CORTE (S5)** | **236,0 hs** | **222,0 hs** | **239,0 hs** | **Desvío: -14,0 hs en cronograma** |

---

## 3. Análisis de Desvíos y Causa Raíz

* **Descarte de bloqueos externos (0 % riesgos activados):** Los recibos testigo de Octubre 2026, la escala oficial de Noviembre 2026 y las credenciales de Google Gemini API estuvieron disponibles desde el arranque; no hubo bloqueos externos ni cambios no aprobados.
* **Causa Raíz Primaria — Convergencia de horas hacia Juicio de Expertos en el motor normativo y salarial:**
  * **Paquete 2 (Clasificador horario nocturno/feriado):** PERT estimaba 59,0 hs frente a 65,0 hs de Juicio de Expertos. Contemplar turnos que cruzan la medianoche (ej. 18:00 a 02:00 hs) y el traslado automático del Día del Gremio (Art. 62) al lunes siguiente cuando cae viernes, sábado o domingo insumió exactamente las 65,0 hs reales.
  * **Paquete 3 (Motor de Liquidación CCT N.º 329/2000):** PERT estimaba 61,0 hs frente a 68,0 hs de Juicio de Expertos. Certificar al centavo los recibos reales de 1.ª y 2.ª quincena (recargo nocturno del 13,33 %, antigüedad sobre subtotal remunerativo, aporte sindical del 3 % sobre total bruto y retención íntegra de Obra Social por jornada completa en la 2.ª quincena) demandó las 68,0 hs exactas.
  * **Efecto de desplazamiento:** Esas ~18 hs adicionales respecto de PERT desplazaron 14,0 hs del parser inteligente de horarios (tarea 4.2) al inicio de la Semana 6.

---

## 4. Plan de Acción Correctiva y Recuperación

| Código y Acción Correctiva | Causa Raíz que Resuelve | Implementación Operativa Concreta | Impacto Cuantificable |
| :--- | :--- | :--- | :--- |
| **AC-1: Reutilización del pipeline JSON Schema de Gemini y componente de tabla de revisión (4.3 y Paquete 5)** | Desfasaje de -14,0 hs al cierre de S5 por mayor precisión requerida en el núcleo salarial. | • Construir la tabla editable de revisión previa de horarios (tarea 4.3) como un componente genérico reutilizable para el comparador de escalas salariales (ahorro de **6,0 hs** en Paquete 4).<br>• Reutilizar directamente el conector backend y el validador estructurado de PDFs de Gemini (4.1/4.2) como base del extractor de convenios CCT (ahorro de **6,0 hs** en Paquete 5 durante S6–S7). | • Recupera **12,0 hs netas** antes del Hito H3 (Fin S7).<br>• Eleva nuevamente el $SPI$ por encima de $0,98$. |
| **AC-2: Absorción del margen restante en la holgura de Semanas 9 y 10** | Brecha residual de esfuerzo (+10,2 % entre PERT y Juicio de Expertos). | • En el Gantt (TP 4), las Semanas 9 y 10 disponen de holgura respecto a la capacidad neta de 45,9 hs/sem.<br>• Se asigna esa reserva para absorber las 2,0 hs restantes de cronograma y cualquier ajuste fino de QA sin comprometer la fecha final ni sumar costos. | • Garantiza el cierre del Hito H4 en la Semana 10 dentro de la línea base adoptada (444,5 hs) y debajo del techo de 466,0 hs. |

---

## 5. Reporte de Avance para Interesados Clave (1 Página Ejecutiva)

> **REPORTE EJECUTIVO DE AVANCE N.º 02 — CORTE SEMANA 5 (MITAD DE PROYECTO)**  
> **Estado:** EN CONTROL · **52,5 % Avance Físico Real** · **0 % Riesgos Materializados**  
> **Para:** Trabajador / Patrocinador Principal de SIGCH

1. **Resumen de Estado:** Al cumplirse la mitad exacta del proyecto (Semana 5 de 10), el avance físico real es del 52,5 % frente al 55,8 % planificado, manteniéndose intacta la fecha de entrega final al cierre de la Semana 10.
2. **Módulos Ya Completados y Conciliados al 100 %:**
   * **Plataforma Base, Perfil Laboral e Ícono Móvil (PWA):** Acceso privado, configuración de nombre para filtrado de horarios, categoría (*Empleado B* + 15 restantes del convenio), fecha de ingreso e instalación móvil validados.
   * **Registro de Jornadas, Nocturnidad y Feriados:** Clasificación automática de horas comunes, adicionales, nocturnas (21:00–06:00 hs) y feriados nacionales / Día del Gremio al 100 %.
   * **Motor de Liquidación Salarial y Pre-Recibo:** Verificado al centavo contra tus dos recibos reales de Octubre 2026 (1.ª quincena neto \$ 289.219,00 y 2.ª quincena neto \$ 95.892,00 con Obra Social de jornada completa), incluyendo antigüedad (Art. 51), recargo nocturno del 13,33 %, feriados 1,5× (Art. 63) y presentismo del 14 % (Art. 50).
3. **Explicación de la Leve Variación (~1,5 días):** El desfasaje de 14,0 horas se debió a certificar con exactitud matemática todas las reglas particulares del CCT N.º 329/2000 y los cortes quincenales. El desvío está dentro de la reserva prevista (techo de 466 hs), sin costos adicionales ni atraso en la entrega final.
4. **Próximo Punto de Control (Fin Semana 7 — Hito H3):** Entregaremos ambos flujos de **Google Gemini AI** 100 % operativos: carga de PDFs de horarios laborales con vista previa editable y actualización automática de escalas salariales al subir nuevos PDFs del convenio (validado con la escala de Noviembre 2026).
