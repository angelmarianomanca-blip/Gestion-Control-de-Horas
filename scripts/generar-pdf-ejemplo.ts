import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { Document, Page, Text, View, StyleSheet, renderToBuffer } from '@react-pdf/renderer';

const styles = StyleSheet.create({
  page: { padding: 24, fontSize: 9, fontFamily: 'Helvetica' },
  title: { fontSize: 13, fontWeight: 700, marginBottom: 4 },
  sub: { fontSize: 8.5, color: '#555', marginBottom: 12 },
  row: { flexDirection: 'row', borderBottomWidth: 0.7, borderColor: '#bbb', paddingVertical: 5 },
  head: { backgroundColor: '#eaeaea', fontWeight: 700, fontSize: 7.5 },
  colName: { width: '24%', paddingRight: 4 },
  colDay: { width: '10.85%', textAlign: 'center' }
});

const DIAS = [
  'Lunes 30 Nov. 2026',
  'Martes 01 Dic. 2026',
  'Miércoles 02 Dic. 2026',
  'Jueves 03 Dic. 2026',
  'Viernes 04 Dic. 2026',
  'Sábado 05 Dic. 2026',
  'Domingo 06 Dic. 2026'
];

const EMPLEADOS = [
  { nombre: 'DEMO, TRABAJADOR', turnos: ['12:00 - 15:00', '16:30 - 21:00', '17:30 - 22:30', 'LIBRE', '18:45 - 22:30', 'LIBRE', '21:00 - 02:00'] },
  { nombre: 'PEREZ, JUAN CARLOS', turnos: ['LIBRE', '14:00 - 21:00', '14:00 - 21:00', '16:00 - 23:00', 'LIBRE', '12:00 - 19:00', '12:00 - 19:00'] },
  { nombre: 'FERNANDEZ, LUCIA', turnos: ['08:00 - 15:00', '08:00 - 15:00', 'LIBRE', '12:00 - 19:00', '12:00 - 19:00', '16:00 - 23:00', 'LIBRE'] }
];

function PlanillaEjemploDoc() {
  return React.createElement(
    Document,
    { title: 'Planilla Horarios Muestra SIGCH' },
    React.createElement(
      Page,
      { size: 'A4', orientation: 'landscape', style: styles.page },
      React.createElement(Text, { style: styles.title }, 'PLANILLA SEMANAL DE HORARIOS — SERVICIOS RÁPIDOS (MUESTRA SIGCH)'),
      React.createElement(Text, { style: styles.sub }, 'Local 25T · Semana del 30 Nov. 2026 al 06 Dic. 2026'),
      React.createElement(
        View,
        { style: [styles.row, styles.head] },
        React.createElement(Text, { style: styles.colName }, 'Nombre'),
        ...DIAS.map((d) => React.createElement(Text, { key: d, style: styles.colDay }, d))
      ),
      ...EMPLEADOS.map((emp) =>
        React.createElement(
          View,
          { key: emp.nombre, style: styles.row },
          React.createElement(Text, { style: styles.colName }, emp.nombre),
          ...emp.turnos.map((t, idx) =>
            React.createElement(Text, { key: `${emp.nombre}-${idx}`, style: styles.colDay }, t)
          )
        )
      )
    )
  );
}

async function main() {
  const dir = path.resolve(process.cwd(), 'ejemplos');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const destino = path.join(dir, 'horarios-ejemplo-sigch.pdf');
  const buffer = await renderToBuffer(React.createElement(PlanillaEjemploDoc));
  fs.writeFileSync(destino, buffer);
  console.log(`[SIGCH] PDF de horarios de muestra generado en: ${destino} (${buffer.byteLength} bytes)`);
}

main().catch((err) => {
  console.error('[SIGCH] Error generando PDF de ejemplo:', err);
  process.exit(1);
});
