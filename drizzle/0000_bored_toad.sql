CREATE TABLE `auditoria` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`usuario_id` integer,
	`entidad` text NOT NULL,
	`entidad_id` integer NOT NULL,
	`accion` text NOT NULL,
	`antes` text,
	`despues` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `auditoria_entidad_idx` ON `auditoria` (`entidad`,`created_at`);--> statement-breakpoint
CREATE TABLE `escala_filas` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`version_escala_id` integer NOT NULL,
	`orden` integer NOT NULL,
	`puestos` text NOT NULL,
	`basico_mensual` integer NOT NULL,
	`no_rem_mensual` integer NOT NULL,
	`valor_hora` integer NOT NULL,
	`no_rem_hora` integer NOT NULL,
	`base_obra_social_mensual` integer NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`version_escala_id`) REFERENCES `versiones_escala`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `escala_filas_version_idx` ON `escala_filas` (`version_escala_id`,`orden`);--> statement-breakpoint
CREATE TABLE `feriados` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`fecha` text NOT NULL,
	`nombre` text NOT NULL,
	`tipo` text NOT NULL,
	`aplica_recargo` integer DEFAULT true NOT NULL,
	`activo` integer DEFAULT true NOT NULL,
	`creado_por_id` integer,
	`created_at` text NOT NULL,
	FOREIGN KEY (`creado_por_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `feriados_fecha_unique` ON `feriados` (`fecha`);--> statement-breakpoint
CREATE TABLE `importaciones` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`usuario_id` integer NOT NULL,
	`tipo` text NOT NULL,
	`archivo_nombre` text NOT NULL,
	`archivo_hash` text NOT NULL,
	`tamanio` integer NOT NULL,
	`modelo` text NOT NULL,
	`estado` text DEFAULT 'borrador' NOT NULL,
	`resultado_ia` text NOT NULL,
	`propuesta` text NOT NULL,
	`confirmada_at` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `importaciones_usuario_hash_idx` ON `importaciones` (`usuario_id`,`archivo_hash`);--> statement-breakpoint
CREATE TABLE `jornadas` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`usuario_id` integer NOT NULL,
	`fecha` text NOT NULL,
	`inicio` text,
	`fin` text,
	`tipo` text DEFAULT 'trabajada' NOT NULL,
	`programado_inicio` text,
	`programado_fin` text,
	`extras_antes_min` integer DEFAULT 0 NOT NULL,
	`extras_despues_min` integer DEFAULT 0 NOT NULL,
	`gerente_autoriza` text,
	`minutos_totales` integer DEFAULT 0 NOT NULL,
	`minutos_nocturnos` integer DEFAULT 0 NOT NULL,
	`minutos_feriado` integer DEFAULT 0 NOT NULL,
	`minutos_adicionales` integer DEFAULT 0 NOT NULL,
	`adicionales_manual` integer DEFAULT false NOT NULL,
	`incumplida` integer DEFAULT false NOT NULL,
	`origen` text DEFAULT 'manual' NOT NULL,
	`importacion_id` integer,
	`observacion` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`importacion_id`) REFERENCES `importaciones`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `jornadas_usuario_fecha_idx` ON `jornadas` (`usuario_id`,`fecha`);--> statement-breakpoint
CREATE TABLE `liquidacion_conceptos` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`liquidacion_id` integer NOT NULL,
	`codigo` integer NOT NULL,
	`descripcion` text NOT NULL,
	`tipo` text NOT NULL,
	`unidades` integer,
	`valor_unitario` integer,
	`base` integer,
	`porcentaje` integer,
	`importe` integer NOT NULL,
	`orden` integer NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`liquidacion_id`) REFERENCES `liquidaciones`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `liq_conceptos_liq_idx` ON `liquidacion_conceptos` (`liquidacion_id`,`orden`);--> statement-breakpoint
CREATE TABLE `liquidaciones` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`usuario_id` integer NOT NULL,
	`periodo` text NOT NULL,
	`tipo` text NOT NULL,
	`estado` text DEFAULT 'borrador' NOT NULL,
	`presentismo_modo` text DEFAULT 'auto' NOT NULL,
	`version_escala_id` integer NOT NULL,
	`snapshot` text,
	`total_remunerativo` integer DEFAULT 0 NOT NULL,
	`total_no_remunerativo` integer DEFAULT 0 NOT NULL,
	`total_retenciones` integer DEFAULT 0 NOT NULL,
	`redondeo` integer DEFAULT 0 NOT NULL,
	`neto` integer DEFAULT 0 NOT NULL,
	`neto_oficial` integer,
	`observacion` text,
	`motivo_anulacion` text,
	`cerrada_at` text,
	`anulada_at` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`version_escala_id`) REFERENCES `versiones_escala`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `liquidaciones_usuario_periodo_idx` ON `liquidaciones` (`usuario_id`,`periodo`);--> statement-breakpoint
CREATE TABLE `perfiles_laborales` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`usuario_id` integer NOT NULL,
	`nombre_planilla` text NOT NULL,
	`alias_planilla` text DEFAULT '[]' NOT NULL,
	`legajo` text,
	`cuil` text,
	`codigo_puesto` integer NOT NULL,
	`fecha_ingreso` text NOT NULL,
	`jornada` text DEFAULT 'parcial' NOT NULL,
	`obra_social` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `perfiles_usuario_unique` ON `perfiles_laborales` (`usuario_id`);--> statement-breakpoint
CREATE TABLE `usuarios` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`email` text NOT NULL,
	`nombre` text NOT NULL,
	`password_hash` text NOT NULL,
	`rol` text DEFAULT 'trabajador' NOT NULL,
	`activo` integer DEFAULT true NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `usuarios_email_unique` ON `usuarios` (`email`);--> statement-breakpoint
CREATE TABLE `versiones_escala` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nombre` text NOT NULL,
	`convenio` text DEFAULT '329/2000' NOT NULL,
	`rama` text DEFAULT 'Servicios Rápidos' NOT NULL,
	`vigencia_desde` text NOT NULL,
	`origen` text DEFAULT 'manual' NOT NULL,
	`parametros` text NOT NULL,
	`parcial` integer DEFAULT false NOT NULL,
	`activa` integer DEFAULT true NOT NULL,
	`importacion_id` integer,
	`creado_por_id` integer NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`importacion_id`) REFERENCES `importaciones`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`creado_por_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `versiones_escala_vigencia_idx` ON `versiones_escala` (`vigencia_desde`);