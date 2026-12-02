import React from 'react';
import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer';
import {
  formatearCuil,
  formatearFecha,
  formatearPeriodo,
  formatearPesos,
  formatearPorcentajeBp
} from '@/lib/formato';
import type { LiquidacionDetallePublica } from '@/lib/servicios/liquidaciones';

const styles = StyleSheet.create({
  page: {
    padding: 28,
    fontSize: 9,
    fontFamily: 'Helvetica',
    color: '#10181a',
    backgroundColor: '#ffffff'
  },
  watermark: {
    backgroundColor: '#f3e8d2',
    borderWidth: 1,
    borderColor: '#dec696',
    color: '#6b5324',
    textAlign: 'center',
    padding: 6,
    fontSize: 8,
    fontWeight: 700,
    letterSpacing: 1.5,
    marginBottom: 14
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10
  },
  brand: {
    fontSize: 18,
    fontWeight: 700,
    letterSpacing: 2
  },
  subtitle: {
    fontSize: 8,
    color: '#5b686a',
    marginTop: 2
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderTopWidth: 1.5,
    borderBottomWidth: 1,
    borderColor: '#10181a',
    paddingVertical: 8,
    marginBottom: 12
  },
  metaItem: {
    width: '33.33%',
    paddingRight: 8,
    marginBottom: 6
  },
  metaLabel: {
    fontSize: 7,
    color: '#5b686a',
    textTransform: 'uppercase'
  },
  metaVal: {
    fontSize: 9,
    fontWeight: 700,
    marginTop: 1
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#eceee8',
    borderBottomWidth: 1.2,
    borderColor: '#10181a',
    paddingVertical: 5,
    paddingHorizontal: 4,
    fontWeight: 700,
    fontSize: 7.5
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 0.5,
    borderColor: '#d9dcd5',
    paddingVertical: 4.5,
    paddingHorizontal: 4
  },
  tableFooter: {
    flexDirection: 'row',
    backgroundColor: '#eceee8',
    borderTopWidth: 1.2,
    borderColor: '#10181a',
    paddingVertical: 6,
    paddingHorizontal: 4,
    fontWeight: 700
  },
  colCod: { width: '8%' },
  colDesc: { width: '36%' },
  colUnid: { width: '14%', textAlign: 'right' },
  colRem: { width: '14%', textAlign: 'right' },
  colNoRem: { width: '14%', textAlign: 'right' },
  colRet: { width: '14%', textAlign: 'right' },
  netoBar: {
    marginTop: 12,
    backgroundColor: '#10181a',
    color: '#f7f7f4',
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  netoLabel: {
    fontSize: 7.5,
    color: '#e0b063',
    letterSpacing: 1.2,
    textTransform: 'uppercase'
  },
  netoLetras: {
    fontSize: 8,
    marginTop: 3,
    color: '#d9e0e1'
  },
  netoImporte: {
    fontSize: 18,
    fontWeight: 700
  },
  nota: {
    marginTop: 10,
    fontSize: 8,
    color: '#5b686a'
  },
  anexoBox: {
    marginTop: 14,
    borderTopWidth: 1,
    borderColor: '#c9ccc5',
    paddingTop: 8
  },
  anexoTitle: {
    fontSize: 8,
    fontWeight: 700,
    marginBottom: 6,
    textTransform: 'uppercase'
  }
});

/**
 * Implementa RF-L8 (CR-01): documento PDF oficial del pre-recibo estimativo.
 */
export function DocumentoPdfRecibo({ data }: { data: LiquidacionDetallePublica }) {
  const conceptosVisibles = data.conceptos.filter((c) => c.importe > 0);

  return (
    <Document title={`Pre-recibo ${data.periodo} ${data.tipo}`}>
      <Page size="A4" style={styles.page}>
        <View style={styles.watermark}>
          <Text>PRE-RECIBO ESTIMATIVO — SIN VALIDEZ LEGAL · CCT N.º 329/2000 (SERVICIOS RÁPIDOS)</Text>
        </View>

        <View style={styles.headerRow}>
          <View>
            <Text style={styles.brand}>SIGCH · PRE-RECIBO</Text>
            <Text style={styles.subtitle}>{data.escala.nombre}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ fontWeight: 700, fontSize: 10 }}>
              {formatearPeriodo(data.periodo, data.tipo)}
            </Text>
            <Text style={styles.subtitle}>
              Estado: {data.estado.toUpperCase()}
              {data.cerradaAt ? ` · Cerrada ${formatearFecha(data.cerradaAt)}` : ''}
            </Text>
          </View>
        </View>

        <View style={styles.metaGrid}>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Trabajador</Text>
            <Text style={styles.metaVal}>{data.empleado.nombrePlanilla}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Legajo / CUIL</Text>
            <Text style={styles.metaVal}>
              {data.empleado.legajo || '—'} · {formatearCuil(data.empleado.cuil)}
            </Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Categoría / Puesto</Text>
            <Text style={styles.metaVal}>
              {data.empleado.puesto.nombre} (Cód. {data.empleado.puesto.codigo})
            </Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Fecha de Ingreso</Text>
            <Text style={styles.metaVal}>{formatearFecha(data.empleado.fechaIngreso)}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Antigüedad Art. 51</Text>
            <Text style={styles.metaVal}>
              {data.empleado.antiguedadAnios} años ({formatearPorcentajeBp(data.empleado.antiguedadPctBp)})
            </Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Jornada / Obra Social</Text>
            <Text style={styles.metaVal}>
              {data.empleado.jornada === 'parcial' ? 'Parcial (Art. 92 ter)' : 'Completa'} ·{' '}
              {data.empleado.obraSocial || '—'}
            </Text>
          </View>
        </View>

        <View style={styles.tableHeader}>
          <Text style={styles.colCod}>CÓD.</Text>
          <Text style={styles.colDesc}>CONCEPTO</Text>
          <Text style={styles.colUnid}>UNID. / %</Text>
          <Text style={styles.colRem}>HAB. REM.</Text>
          <Text style={styles.colNoRem}>NO REM.</Text>
          <Text style={styles.colRet}>RETENC.</Text>
        </View>

        {conceptosVisibles.map((c) => (
          <View key={c.codigo} style={styles.tableRow}>
            <Text style={styles.colCod}>{c.codigo}</Text>
            <Text style={styles.colDesc}>{c.descripcion}</Text>
            <Text style={styles.colUnid}>
              {c.unidades !== null
                ? `${(c.unidades / 100).toFixed(2).replace('.', ',')} hs`
                : c.porcentajeBp !== null
                  ? formatearPorcentajeBp(c.porcentajeBp)
                  : ''}
            </Text>
            <Text style={styles.colRem}>
              {c.tipo === 'remunerativo' ? formatearPesos(c.importe) : ''}
            </Text>
            <Text style={styles.colNoRem}>
              {c.tipo === 'no_remunerativo' || c.tipo === 'redondeo'
                ? formatearPesos(c.importe)
                : ''}
            </Text>
            <Text style={styles.colRet}>
              {c.tipo === 'retencion' ? formatearPesos(c.importe) : ''}
            </Text>
          </View>
        ))}

        <View style={styles.tableFooter}>
          <Text style={{ width: '58%' }}>
            SUBTOTALES (BRUTO: {formatearPesos(data.totales.bruto)})
          </Text>
          <Text style={styles.colRem}>{formatearPesos(data.totales.remunerativo)}</Text>
          <Text style={styles.colNoRem}>{formatearPesos(data.totales.noRemunerativo)}</Text>
          <Text style={styles.colRet}>{formatearPesos(data.totales.retenciones)}</Text>
        </View>

        <View style={styles.netoBar}>
          <View style={{ maxWidth: '68%' }}>
            <Text style={styles.netoLabel}>Neto a Cobrar (Pesos Argentinos)</Text>
            <Text style={styles.netoLetras}>SON PESOS: {data.totales.netoEnLetras}</Text>
          </View>
          <Text style={styles.netoImporte}>{formatearPesos(data.totales.neto)}</Text>
        </View>

        {data.motivoSinPresentismo && (
          <Text style={styles.nota}>
            Nota Presentismo Art. 50: {data.motivoSinPresentismo}
          </Text>
        )}

        {data.anexoExtrasGerentes.length > 0 && (
          <View style={styles.anexoBox}>
            <Text style={styles.anexoTitle}>
              Anexo de Control Personal · Horas Extras y Gerentes Autorizantes
            </Text>
            {data.anexoExtrasGerentes.map((ex, i) => (
              <View key={`${ex.fecha}-${i}`} style={styles.tableRow}>
                <Text style={{ width: '16%' }}>{formatearFecha(ex.fecha)}</Text>
                <Text style={{ width: '24%' }}>
                  Planilla {ex.programadoInicio || '—'}–{ex.programadoFin || '—'} → {ex.inicio}–{ex.fin}
                </Text>
                <Text style={{ width: '26%' }}>
                  Antes: +{ex.extrasAntesMin}m · Desp.: +{ex.extrasDespuesMin}m
                </Text>
                <Text style={{ width: '34%', fontWeight: 700 }}>
                  Gerente: {ex.gerenteAutoriza || 'Sin indicar'}
                </Text>
              </View>
            ))}
          </View>
        )}

        <Text style={[styles.nota, { marginTop: 16, textAlign: 'center' }]}>
          Documento generado por SIGCH v1.0 para control personal. Pre-recibo estimativo — sin validez legal.
        </Text>
      </Page>
    </Document>
  );
}
