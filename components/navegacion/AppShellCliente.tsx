'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useTheme } from 'next-themes';
import {
  Bell,
  Download,
  FileSpreadsheet,
  Home,
  LogOut,
  Moon,
  MoreHorizontal,
  Scale,
  Sun,
  Upload
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { ModalInstalarApp } from '@/components/compartidos/ModalInstalarApp';
import { usePwaInstall } from '@/components/compartidos/usePwaInstall';
import type { UsuarioSesion } from '@/lib/http/sesion';
import type { AlertaInApp } from '@/lib/servicios/alertas';

export function AppShellCliente({
  usuario,
  children
}: {
  usuario: UsuarioSesion;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { esAppInstalada } = usePwaInstall();

  const [alertas, setAlertas] = useState<AlertaInApp[]>([]);
  const [alertasAbiertas, setAlertasAbiertas] = useState(false);
  const [masMovilAbierto, setMasMovilAbierto] = useState(false);
  const [instalarAbierto, setInstalarAbierto] = useState(false);
  const [rutaPendiente, setRutaPendiente] = useState<string | null>(null);

  // Limpiar indicador optimista cuando termina la navegación
  useEffect(() => {
    setRutaPendiente(null);
  }, [pathname]);

  // Carga no bloqueante de alertas en segundo plano para no frenar ninguna navegación
  useEffect(() => {
    let cancelado = false;
    const cargarAlertas = async () => {
      try {
        const res = await fetch('/api/alertas');
        if (!res.ok || cancelado) return;
        const json = await res.json();
        if (!cancelado && Array.isArray(json)) {
          setAlertas(json);
        }
      } catch {
        // Silencioso en segundo plano
      }
    };
    const timer = setTimeout(cargarAlertas, 150);
    return () => {
      cancelado = true;
      clearTimeout(timer);
    };
  }, [pathname]);

  const navItems = [
    { href: '/', label: 'Inicio', match: (p: string) => p === '/' },
    { href: '/jornadas', label: 'Jornadas', match: (p: string) => p.startsWith('/jornadas') },
    {
      href: '/liquidaciones',
      label: 'Liquidaciones',
      match: (p: string) => p.startsWith('/liquidaciones')
    },
    {
      href: '/convenio',
      label: 'Escala Salarial',
      match: (p: string) => p.startsWith('/convenio')
    },
    { href: '/feriados', label: 'Feriados', match: (p: string) => p.startsWith('/feriados') },
    ...(usuario.rol === 'admin'
      ? [{ href: '/usuarios', label: 'Usuarios', match: (p: string) => p.startsWith('/usuarios') }]
      : []),
    { href: '/perfil', label: 'Perfil', match: (p: string) => p.startsWith('/perfil') }
  ];

  const rutaActiva = rutaPendiente ?? pathname;

  const salir = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    toast.info('Sesión cerrada.');
    router.push('/login');
    router.refresh();
  };

  return (
    <div className="sigch-bg-atmosphere flex min-h-screen flex-col">
      {/* Barra superior única moderna */}
      <header className="no-print sticky top-0 z-40 flex h-[62px] sm:h-[68px] items-center justify-between gap-4 border-b border-[var(--border-hairline)] bg-[var(--bg-glass)] px-4 sm:px-7 backdrop-blur-xl">
        {/* Indicador ultra-rápido de navegación en curso */}
        {rutaPendiente && (
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 0.88 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            style={{ transformOrigin: '0% 50%' }}
            className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] bg-[var(--amber-glow)]"
          />
        )}

        <Link
          href="/"
          prefetch={true}
          onClick={() => pathname !== '/' && setRutaPendiente('/')}
          className="inline-flex items-center gap-2.5"
        >
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--amber-glow)]" />
          <span className="font-editorial text-xl sm:text-[25px] font-normal uppercase tracking-[0.2em] text-[var(--ink-primary)]">
            SIGCH
          </span>
        </Link>

        {/* Navegación horizontal escritorio con respuesta instantánea */}
        <nav className="hidden lg:flex items-center gap-1" aria-label="Módulos SIGCH">
          {navItems.map((it) => {
            const active = it.match(rutaActiva);
            return (
              <Link
                key={it.href}
                href={it.href}
                prefetch={true}
                onMouseEnter={() => router.prefetch(it.href)}
                onClick={() => {
                  if (!it.match(pathname)) setRutaPendiente(it.href);
                }}
                className={`relative rounded-full px-3.5 py-2 text-[10.5px] font-medium uppercase tracking-[0.16em] transition-colors ${
                  active
                    ? 'text-[var(--ink-primary)]'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {it.label}
                {active && (
                  <motion.span
                    layoutId="sigch-nav-underline"
                    transition={{ type: 'spring', stiffness: 500, damping: 36 }}
                    className="absolute inset-x-3.5 bottom-0.5 h-[2px] rounded-full bg-[var(--amber-glow)]"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden md:flex flex-col items-end pr-2 text-right">
            <span className="text-[12px] font-medium text-[var(--ink-primary)] leading-tight">
              {usuario.nombre}
            </span>
            <span className="text-[9.5px] font-semibold uppercase tracking-[0.15em] text-[var(--amber-glow)]">
              {usuario.rol === 'admin' ? 'Administrador' : 'Trabajador'}
            </span>
          </div>

          {!esAppInstalada && (
            <button
              type="button"
              onClick={() => setInstalarAbierto(true)}
              title="Instalar App en celular o computadora"
              aria-label="Instalar App"
              className="grid h-9 w-9 cursor-pointer place-items-center rounded-full bg-[var(--bg-elevated)] text-[var(--ink-primary)] transition-colors hover:bg-[var(--amber-soft)] hover:text-[var(--amber-glow)]"
            >
              <Download className="h-4 w-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            title="Alternar tema claro/oscuro"
            aria-label="Cambiar tema"
            className="grid h-9 w-9 cursor-pointer place-items-center rounded-full bg-[var(--bg-elevated)] text-[var(--ink-primary)] transition-colors hover:bg-[var(--amber-soft)] hover:text-[var(--amber-glow)]"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setAlertasAbiertas(true)}
            title="Notificaciones"
            aria-label="Notificaciones"
            className="relative grid h-9 w-9 cursor-pointer place-items-center rounded-full bg-[var(--bg-elevated)] text-[var(--ink-primary)] transition-colors hover:bg-[var(--amber-soft)] hover:text-[var(--amber-glow)]"
          >
            <Bell className="h-4 w-4" />
            {alertas.length > 0 && (
              <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-[#e0b063] px-1 text-[9.5px] font-bold text-[#10181a]">
                {alertas.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={salir}
            title="Cerrar sesión"
            aria-label="Cerrar sesión"
            className="grid h-9 w-9 cursor-pointer place-items-center rounded-full bg-[var(--bg-elevated)] text-[var(--ink-primary)] transition-colors hover:bg-[var(--danger)]/15 hover:text-[var(--accent-danger)]"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      <main className="flex-1 pb-[calc(84px+env(safe-area-inset-bottom,0px))] pt-4 sm:pt-7 lg:pb-14">
        <div className="mx-auto w-full max-w-[1320px] px-3 sm:px-7">{children}</div>
      </main>

      {/* Barra inferior móvil fija */}
      <nav
        aria-label="Navegación móvil"
        className="no-print fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-[var(--border-hairline)] bg-[var(--bg-glass)] pb-[env(safe-area-inset-bottom,0px)] backdrop-blur-xl lg:hidden"
      >
        <Link
          href="/"
          prefetch={true}
          onClick={() => pathname !== '/' && setRutaPendiente('/')}
          className={`flex min-h-[60px] flex-col items-center justify-center gap-1 text-[9.5px] uppercase tracking-[0.1em] ${
            rutaActiva === '/' ? 'text-[var(--amber-glow)] font-semibold' : 'text-[var(--ink-muted)]'
          }`}
        >
          <Home className="h-4 w-4" />
          <span>Inicio</span>
        </Link>
        <Link
          href="/jornadas/importar"
          prefetch={true}
          onClick={() =>
            !pathname.startsWith('/jornadas/importar') && setRutaPendiente('/jornadas/importar')
          }
          className={`flex min-h-[60px] flex-col items-center justify-center gap-1 text-[9.5px] uppercase tracking-[0.1em] ${
            rutaActiva.startsWith('/jornadas/importar')
              ? 'text-[var(--amber-glow)] font-semibold'
              : 'text-[var(--ink-muted)]'
          }`}
        >
          <Upload className="h-4 w-4" />
          <span>Horarios</span>
        </Link>
        <Link
          href="/liquidaciones"
          prefetch={true}
          onClick={() =>
            !pathname.startsWith('/liquidaciones') && setRutaPendiente('/liquidaciones')
          }
          className={`flex min-h-[60px] flex-col items-center justify-center gap-1 text-[9.5px] uppercase tracking-[0.1em] ${
            rutaActiva.startsWith('/liquidaciones')
              ? 'text-[var(--amber-glow)] font-semibold'
              : 'text-[var(--ink-muted)]'
          }`}
        >
          <FileSpreadsheet className="h-4 w-4" />
          <span>Recibos</span>
        </Link>
        <Link
          href="/convenio"
          prefetch={true}
          onClick={() => !pathname.startsWith('/convenio') && setRutaPendiente('/convenio')}
          className={`flex min-h-[60px] flex-col items-center justify-center gap-1 text-[9.5px] uppercase tracking-[0.1em] ${
            rutaActiva.startsWith('/convenio')
              ? 'text-[var(--amber-glow)] font-semibold'
              : 'text-[var(--ink-muted)]'
          }`}
        >
          <Scale className="h-4 w-4" />
          <span>Escala</span>
        </Link>
        <button
          type="button"
          onClick={() => setMasMovilAbierto(true)}
          className="flex min-h-[60px] cursor-pointer flex-col items-center justify-center gap-1 text-[9.5px] uppercase tracking-[0.1em] text-[var(--ink-muted)]"
        >
          <MoreHorizontal className="h-4 w-4" />
          <span>Más</span>
        </button>
      </nav>

      {/* Sheet de Alertas */}
      <Sheet open={alertasAbiertas} onOpenChange={setAlertasAbiertas}>
        <SheetContent titulo="Notificaciones" subtitulo="Estado de tu cuenta">
          {alertas.length === 0 ? (
            <div className="rounded-2xl bg-[var(--bg-deep)] p-8 text-center text-[13px] text-[var(--ink-muted)]">
              No tenés notificaciones pendientes. Todo está al día.
            </div>
          ) : (
            <div className="space-y-3">
              {alertas.map((a) => (
                <div
                  key={a.id}
                  className="rounded-2xl bg-[var(--bg-deep)] p-4 ring-1 ring-[var(--border-hairline)]"
                >
                  <div className="text-[13.5px] font-semibold">{a.titulo}</div>
                  <p className="mt-1 text-[12.5px] text-[var(--ink-secondary)]">{a.detalle}</p>
                  <Button
                    asChild
                    size="sm"
                    variant="ghost"
                    className="mt-3"
                    onClick={() => setAlertasAbiertas(false)}
                  >
                    <Link href={a.enlace}>Ver detalle →</Link>
                  </Button>
                </div>
              ))}
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Sheet "Más" para móvil */}
      <Sheet open={masMovilAbierto} onOpenChange={setMasMovilAbierto}>
        <SheetContent titulo="Más opciones" subtitulo={usuario.nombre}>
          <div className="flex flex-col gap-2.5">
            {!esAppInstalada && (
              <Button
                variant="amber"
                onClick={() => {
                  setMasMovilAbierto(false);
                  setInstalarAbierto(true);
                }}
              >
                <Download className="h-4 w-4" /> Instalar App
              </Button>
            )}
            <Button asChild variant="default" onClick={() => setMasMovilAbierto(false)}>
              <Link href="/jornadas">Listado de Jornadas</Link>
            </Button>
            <Button asChild variant="default" onClick={() => setMasMovilAbierto(false)}>
              <Link href="/liquidaciones/simulador">Simulador de Recibo</Link>
            </Button>
            <Button asChild variant="default" onClick={() => setMasMovilAbierto(false)}>
              <Link href="/feriados">Calendario de Feriados</Link>
            </Button>
            <Button asChild variant="default" onClick={() => setMasMovilAbierto(false)}>
              <Link href="/perfil">Mi Perfil y Categoría</Link>
            </Button>
            {usuario.rol === 'admin' && (
              <>
                <Button asChild variant="ghost" onClick={() => setMasMovilAbierto(false)}>
                  <Link href="/usuarios">Gestión de Usuarios</Link>
                </Button>
                <Button asChild variant="ghost" onClick={() => setMasMovilAbierto(false)}>
                  <Link href="/usuarios/auditoria">Registro de Auditoría</Link>
                </Button>
              </>
            )}
            <Button variant="danger" className="mt-2" onClick={salir}>
              <LogOut className="h-4 w-4" /> Cerrar Sesión
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <ModalInstalarApp open={instalarAbierto} onOpenChange={setInstalarAbierto} />
    </div>
  );
}
