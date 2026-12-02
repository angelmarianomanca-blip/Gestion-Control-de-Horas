import {
  sqliteTable,
  integer,
  text,
  index,
  uniqueIndex
} from 'drizzle-orm/sqlite-core';

/**
 * Esquema relacional SIGCH v1.0 — 10 tablas (Sección 7).
 * Todos los importes se persisten en centavos enteros; porcentajes en puntos básicos.
 */

export const usuarios = sqliteTable(
  'usuarios',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    email: text('email').notNull(),
    nombre: text('nombre').notNull(),
    passwordHash: text('password_hash').notNull(),
    rol: text('rol', { enum: ['admin', 'trabajador'] }).notNull().default('trabajador'),
    activo: integer('activo', { mode: 'boolean' }).notNull().default(true),
    createdAt: text('created_at').notNull()
  },
  (table) => [uniqueIndex('usuarios_email_unique').on(table.email)]
);

export const perfilesLaborales = sqliteTable(
  'perfiles_laborales',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    usuarioId: integer('usuario_id')
      .notNull()
      .references(() => usuarios.id, { onDelete: 'cascade' }),
    nombrePlanilla: text('nombre_planilla').notNull(),
    aliasPlanilla: text('alias_planilla').notNull().default('[]'), // JSON string[]
    legajo: text('legajo'),
    cuil: text('cuil'),
    codigoPuesto: integer('codigo_puesto').notNull(),
    fechaIngreso: text('fecha_ingreso').notNull(), // AAAA-MM-DD
    jornada: text('jornada', { enum: ['completa', 'parcial'] }).notNull().default('parcial'),
    obraSocial: text('obra_social').notNull().default(''),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull()
  },
  (table) => [uniqueIndex('perfiles_usuario_unique').on(table.usuarioId)]
);

export const importaciones = sqliteTable(
  'importaciones',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    usuarioId: integer('usuario_id')
      .notNull()
      .references(() => usuarios.id, { onDelete: 'cascade' }),
    tipo: text('tipo', { enum: ['horarios', 'convenio'] }).notNull(),
    archivoNombre: text('archivo_nombre').notNull(),
    archivoHash: text('archivo_hash').notNull(),
    tamanio: integer('tamanio').notNull(),
    modelo: text('modelo').notNull(),
    estado: text('estado', { enum: ['borrador', 'confirmada', 'descartada'] })
      .notNull()
      .default('borrador'),
    resultadoIa: text('resultado_ia').notNull(), // JSON crudo validado
    propuesta: text('propuesta').notNull(), // JSON editable
    confirmadaAt: text('confirmada_at'),
    createdAt: text('created_at').notNull()
  },
  (table) => [index('importaciones_usuario_hash_idx').on(table.usuarioId, table.archivoHash)]
);

export const versionesEscala = sqliteTable(
  'versiones_escala',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    nombre: text('nombre').notNull(),
    convenio: text('convenio').notNull().default('329/2000'),
    rama: text('rama').notNull().default('Servicios Rápidos'),
    vigenciaDesde: text('vigencia_desde').notNull(), // AAAA-MM
    origen: text('origen', { enum: ['seed', 'manual', 'pdf_ia'] }).notNull().default('manual'),
    parametros: text('parametros').notNull(), // JSON ParametrosEscala
    parcial: integer('parcial', { mode: 'boolean' }).notNull().default(false),
    activa: integer('activa', { mode: 'boolean' }).notNull().default(true),
    importacionId: integer('importacion_id').references(() => importaciones.id, {
      onDelete: 'set null'
    }),
    creadoPorId: integer('creado_por_id')
      .notNull()
      .references(() => usuarios.id),
    createdAt: text('created_at').notNull()
  },
  (table) => [index('versiones_escala_vigencia_idx').on(table.vigenciaDesde)]
);

export const escalaFilas = sqliteTable(
  'escala_filas',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    versionEscalaId: integer('version_escala_id')
      .notNull()
      .references(() => versionesEscala.id, { onDelete: 'cascade' }),
    orden: integer('orden').notNull(),
    puestos: text('puestos').notNull(), // JSON [{codigo, nombre}]
    basicoMensual: integer('basico_mensual').notNull(),
    noRemMensual: integer('no_rem_mensual').notNull(),
    valorHora: integer('valor_hora').notNull(),
    noRemHora: integer('no_rem_hora').notNull(),
    baseObraSocialMensual: integer('base_obra_social_mensual').notNull(),
    createdAt: text('created_at').notNull()
  },
  (table) => [index('escala_filas_version_idx').on(table.versionEscalaId, table.orden)]
);

export const feriados = sqliteTable(
  'feriados',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    fecha: text('fecha').notNull(), // AAAA-MM-DD
    nombre: text('nombre').notNull(),
    tipo: text('tipo', { enum: ['nacional', 'no_laborable', 'gremio'] }).notNull(),
    aplicaRecargo: integer('aplica_recargo', { mode: 'boolean' }).notNull().default(true),
    activo: integer('activo', { mode: 'boolean' }).notNull().default(true),
    creadoPorId: integer('creado_por_id').references(() => usuarios.id),
    createdAt: text('created_at').notNull()
  },
  (table) => [uniqueIndex('feriados_fecha_unique').on(table.fecha)]
);

export const jornadas = sqliteTable(
  'jornadas',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    usuarioId: integer('usuario_id')
      .notNull()
      .references(() => usuarios.id, { onDelete: 'cascade' }),
    fecha: text('fecha').notNull(), // AAAA-MM-DD
    inicio: text('inicio'), // HH:mm
    fin: text('fin'), // HH:mm
    tipo: text('tipo', {
      enum: [
        'trabajada',
        'franco',
        'ausencia_injustificada',
        'ausencia_justificada',
        'licencia_anual'
      ]
    })
      .notNull()
      .default('trabajada'),
    programadoInicio: text('programado_inicio'),
    programadoFin: text('programado_fin'),
    extrasAntesMin: integer('extras_antes_min').notNull().default(0),
    extrasDespuesMin: integer('extras_despues_min').notNull().default(0),
    gerenteAutoriza: text('gerente_autoriza'),
    minutosTotales: integer('minutos_totales').notNull().default(0),
    minutosNocturnos: integer('minutos_nocturnos').notNull().default(0),
    minutosFeriado: integer('minutos_feriado').notNull().default(0),
    minutosAdicionales: integer('minutos_adicionales').notNull().default(0),
    adicionalesManual: integer('adicionales_manual', { mode: 'boolean' })
      .notNull()
      .default(false),
    incumplida: integer('incumplida', { mode: 'boolean' }).notNull().default(false),
    origen: text('origen', { enum: ['manual', 'pdf_ia'] }).notNull().default('manual'),
    importacionId: integer('importacion_id').references(() => importaciones.id, {
      onDelete: 'set null'
    }),
    observacion: text('observacion'),
    createdAt: text('created_at').notNull()
  },
  (table) => [index('jornadas_usuario_fecha_idx').on(table.usuarioId, table.fecha)]
);

export const liquidaciones = sqliteTable(
  'liquidaciones',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    usuarioId: integer('usuario_id')
      .notNull()
      .references(() => usuarios.id, { onDelete: 'cascade' }),
    periodo: text('periodo').notNull(), // AAAA-MM
    tipo: text('tipo', { enum: ['q1', 'q2', 'mensual'] }).notNull(),
    estado: text('estado', { enum: ['borrador', 'cerrada', 'anulada'] })
      .notNull()
      .default('borrador'),
    presentismoModo: text('presentismo_modo', { enum: ['auto', 'si', 'no'] })
      .notNull()
      .default('auto'),
    versionEscalaId: integer('version_escala_id')
      .notNull()
      .references(() => versionesEscala.id),
    snapshot: text('snapshot'), // JSON inmutable al cerrar
    totalRemunerativo: integer('total_remunerativo').notNull().default(0),
    totalNoRemunerativo: integer('total_no_remunerativo').notNull().default(0),
    totalRetenciones: integer('total_retenciones').notNull().default(0),
    redondeo: integer('redondeo').notNull().default(0),
    neto: integer('neto').notNull().default(0),
    netoOficial: integer('neto_oficial'),
    observacion: text('observacion'),
    motivoAnulacion: text('motivo_anulacion'),
    cerradaAt: text('cerrada_at'),
    anuladaAt: text('anulada_at'),
    createdAt: text('created_at').notNull()
  },
  (table) => [index('liquidaciones_usuario_periodo_idx').on(table.usuarioId, table.periodo)]
);

export const liquidacionConceptos = sqliteTable(
  'liquidacion_conceptos',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    liquidacionId: integer('liquidacion_id')
      .notNull()
      .references(() => liquidaciones.id, { onDelete: 'cascade' }),
    codigo: integer('codigo').notNull(),
    descripcion: text('descripcion').notNull(),
    tipo: text('tipo', {
      enum: ['remunerativo', 'no_remunerativo', 'retencion', 'redondeo']
    }).notNull(),
    unidades: integer('unidades'), // centésimas de hora
    valorUnitario: integer('valor_unitario'),
    base: integer('base'),
    porcentaje: integer('porcentaje'), // puntos básicos
    importe: integer('importe').notNull(),
    orden: integer('orden').notNull(),
    createdAt: text('created_at').notNull()
  },
  (table) => [index('liq_conceptos_liq_idx').on(table.liquidacionId, table.orden)]
);

export const auditoria = sqliteTable(
  'auditoria',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    usuarioId: integer('usuario_id').references(() => usuarios.id, { onDelete: 'set null' }),
    entidad: text('entidad').notNull(),
    entidadId: integer('entidad_id').notNull(),
    accion: text('accion').notNull(),
    antes: text('antes'), // JSON
    despues: text('despues'), // JSON
    createdAt: text('created_at').notNull()
  },
  (table) => [index('auditoria_entidad_idx').on(table.entidad, table.createdAt)]
);
