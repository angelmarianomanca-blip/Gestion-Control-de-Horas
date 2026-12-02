'use server';

import { revalidatePath } from 'next/cache';
import { conAccion } from './comun';
import { cambiarPassword } from '@/lib/servicios/autenticacion';
import { guardarPerfil } from '@/lib/servicios/perfiles';
import { crearJornada, editarJornada, eliminarJornada } from '@/lib/servicios/jornadas';
import {
  anularLiquidacion,
  cerrarLiquidacion,
  crearLiquidacion,
  editarLiquidacion
} from '@/lib/servicios/liquidaciones';
import { crearEscala, editarEscala } from '@/lib/servicios/escalas';
import { crearFeriado, editarFeriado } from '@/lib/servicios/feriados';
import { crearUsuario, editarUsuario, restablecerPassword } from '@/lib/servicios/usuarios';

export async function accionGuardarPerfil(datos: unknown) {
  const res = await conAccion((u) => guardarPerfil(u, datos));
  if (res.ok) {
    revalidatePath('/');
    revalidatePath('/perfil');
    revalidatePath('/jornadas');
    revalidatePath('/liquidaciones');
    revalidatePath('/convenio');
  }
  return res;
}

export async function accionCambiarPassword(datos: unknown) {
  return conAccion((u) => cambiarPassword(u, datos));
}

export async function accionCrearJornada(datos: unknown) {
  const res = await conAccion((u) => crearJornada(u, datos));
  if (res.ok) {
    revalidatePath('/');
    revalidatePath('/jornadas');
    revalidatePath('/liquidaciones');
  }
  return res;
}

export async function accionEditarJornada(id: number, datos: unknown) {
  const res = await conAccion((u) => editarJornada(u, id, datos));
  if (res.ok) {
    revalidatePath('/');
    revalidatePath('/jornadas');
    revalidatePath('/liquidaciones');
  }
  return res;
}

export async function accionEliminarJornada(id: number) {
  const res = await conAccion((u) => eliminarJornada(u, id));
  if (res.ok) {
    revalidatePath('/');
    revalidatePath('/jornadas');
    revalidatePath('/liquidaciones');
  }
  return res;
}

export async function accionCrearLiquidacion(datos: unknown) {
  const res = await conAccion((u) => crearLiquidacion(u, datos));
  if (res.ok) {
    revalidatePath('/');
    revalidatePath('/liquidaciones');
  }
  return res;
}

export async function accionEditarLiquidacion(id: number, datos: unknown) {
  const res = await conAccion((u) => editarLiquidacion(u, id, datos));
  if (res.ok) {
    revalidatePath('/liquidaciones');
    revalidatePath(`/liquidaciones/${id}`);
  }
  return res;
}

export async function accionCerrarLiquidacion(id: number) {
  const res = await conAccion((u) => cerrarLiquidacion(u, id));
  if (res.ok) {
    revalidatePath('/');
    revalidatePath('/jornadas');
    revalidatePath('/liquidaciones');
    revalidatePath(`/liquidaciones/${id}`);
  }
  return res;
}

export async function accionAnularLiquidacion(id: number, datos: unknown) {
  const res = await conAccion((u) => anularLiquidacion(u, id, datos));
  if (res.ok) {
    revalidatePath('/');
    revalidatePath('/jornadas');
    revalidatePath('/liquidaciones');
    revalidatePath(`/liquidaciones/${id}`);
  }
  return res;
}

export async function accionCrearEscala(datos: unknown) {
  const res = await conAccion((u) => crearEscala(u, datos, { origen: 'manual' }), { rol: 'admin' });
  if (res.ok) {
    revalidatePath('/convenio');
    revalidatePath('/convenio/versiones');
  }
  return res;
}

export async function accionEditarEscala(id: number, datos: unknown) {
  const res = await conAccion((u) => editarEscala(u, id, datos), { rol: 'admin' });
  if (res.ok) {
    revalidatePath('/convenio');
    revalidatePath('/convenio/versiones');
    revalidatePath(`/convenio/versiones/${id}`);
  }
  return res;
}

export async function accionCrearFeriado(datos: unknown) {
  const res = await conAccion((u) => crearFeriado(u, datos), { rol: 'admin' });
  if (res.ok) {
    revalidatePath('/feriados');
    revalidatePath('/jornadas');
    revalidatePath('/');
  }
  return res;
}

export async function accionEditarFeriado(id: number, datos: unknown) {
  const res = await conAccion((u) => editarFeriado(u, id, datos), { rol: 'admin' });
  if (res.ok) {
    revalidatePath('/feriados');
    revalidatePath('/jornadas');
    revalidatePath('/');
  }
  return res;
}

export async function accionCrearUsuario(datos: unknown) {
  const res = await conAccion((u) => crearUsuario(u, datos), { rol: 'admin' });
  if (res.ok) revalidatePath('/usuarios');
  return res;
}

export async function accionEditarUsuario(id: number, datos: unknown) {
  const res = await conAccion((u) => editarUsuario(u, id, datos), { rol: 'admin' });
  if (res.ok) revalidatePath('/usuarios');
  return res;
}

export async function accionRestablecerPassword(id: number) {
  const res = await conAccion((u) => restablecerPassword(u, id), { rol: 'admin' });
  if (res.ok) revalidatePath('/usuarios');
  return res;
}
