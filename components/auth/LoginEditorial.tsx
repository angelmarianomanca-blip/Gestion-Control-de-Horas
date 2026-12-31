'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Download,
  FileSpreadsheet,
  KeyRound,
  LogIn,
  UserCheck,
  X
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input, SelectNative } from '@/components/ui/input';
import { Tarjeta3D } from '@/components/ui/motion';
import { ModalInstalarApp } from '@/components/compartidos/ModalInstalarApp';
import { usePwaInstall } from '@/components/compartidos/usePwaInstall';
import { CATEGORIAS_MCDONALDS } from '@/lib/dominio/motor-liquidacion';

const SLIDES = [
  {
    kicker: 'CONTROL PERSONAL DE HORAS',
    linea1: 'TUS TURNOS',
    linea2: 'Y TU RECIBO AL DÍA',
    sub: 'Cargá tus horarios semanales desde un PDF o una foto, sumá tus horas extras con el nombre del gerente y sabé exactamente cuánto te corresponde cobrar cada quincena.'
  },
  {
    kicker: 'HORAS EXTRAS · CONTROL QUINCENAL',
    linea1: 'CADA MINUTO',
    linea2: 'EXTRA REGISTRADO',
    sub: 'Anotá si entraste antes o te quedaste después de tu turno, guardá quién lo autorizó y acumulá tus semanas en un borrador antes de emitir tu pre-recibo.'
  },
  {
    kicker: 'RESPALDO DE CADA QUINCENA',
    linea1: 'COMPARÁ TU',
    linea2: 'RECIBO OFICIAL',
    sub: 'Calculá horas nocturnas, feriados, antigüedad y presentismo automáticamente para comparar peso por peso contra tu recibo de sueldo.'
  }
];

type ModoAuth = 'login' | 'register' | 'forgot';

export function LoginEditorial() {
  const router = useRouter();
  const { esAppInstalada } = usePwaInstall();

  const [slideIdx, setSlideIdx] = useState(0);
  const [panelAbierto, setPanelAbierto] = useState(false);
  const [modo, setModo] = useState<ModoAuth>('login');
  const [instalarOpen, setInstalarOpen] = useState(false);

  // Login
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Registro
  const [regNombre, setRegNombre] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regCategoria, setRegCategoria] = useState('29');
  const [regFechaIngreso, setRegFechaIngreso] = useState('2026-01-01');

  // Recuperar contraseña
  const [recEmail, setRecEmail] = useState('');
  const [recVerificacion, setRecVerificacion] = useState('');
  const [recNuevaPassword, setRecNuevaPassword] = useState('');

  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const slide = SLIDES[slideIdx];

  const abrirPanel = (nuevoModo: ModoAuth) => {
    setError('');
    setModo(nuevoModo);
    setPanelAbierto(true);
  };

  const handleLogin = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setError('');
    setEnviando(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setError(json?.error?.message || 'Credenciales inválidas.');
        return;
      }
      toast.success(`Bienvenido/a, ${json.nombre}.`);
      router.push('/');
      router.refresh();
    } catch {
      setError('No se pudo conectar con el servidor.');
    } finally {
      setEnviando(false);
    }
  };

  const handleRegister = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setError('');
    setEnviando(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: regNombre.trim(),
          email: regEmail.trim(),
          password: regPassword,
          codigoPuesto: Number(regCategoria),
          fechaIngreso: regFechaIngreso
        })
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setError(json?.error?.message || 'No se pudo crear la cuenta.');
        return;
      }
      toast.success(`Cuenta creada. ¡Bienvenido/a, ${json.nombre}!`);
      router.push('/');
      router.refresh();
    } catch {
      setError('No se pudo conectar con el servidor.');
    } finally {
      setEnviando(false);
    }
  };

  const handleForgot = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setError('');
    setEnviando(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: recEmail.trim(),
          verificacion: recVerificacion.trim(),
          nuevaPassword: recNuevaPassword
        })
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setError(json?.error?.message || 'No se pudo restablecer la contraseña.');
        return;
      }
      toast.success('Contraseña restablecida. Ya podés iniciar sesión.');
      setEmail(recEmail.trim());
      setPassword('');
      setRecVerificacion('');
      setRecNuevaPassword('');
      setModo('login');
    } catch {
      setError('No se pudo conectar con el servidor.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="sigch-hero-bg relative flex min-h-screen flex-col justify-between overflow-hidden text-[#f4f5f2]">
      {/* Barra superior limpia */}
      <motion.header
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="relative z-10 flex items-center justify-between px-6 py-6 sm:px-14 sm:py-7"
      >
        <div className="flex items-center gap-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#e0b063]" />
          <span className="font-editorial text-2xl sm:text-[26px] font-normal uppercase tracking-[0.22em]">
            SIGCH
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {!esAppInstalada && (
            <Button
              variant="editorial"
              size="sm"
              onClick={() => setInstalarOpen(true)}
              className="hidden sm:inline-flex"
            >
              <Download className="h-3.5 w-3.5" /> Instalar App
            </Button>
          )}
          <Button
            variant="amber"
            size="sm"
            onClick={() => abrirPanel('login')}
            className="rounded-full px-5"
          >
            <LogIn className="h-3.5 w-3.5" /> Iniciar sesión
          </Button>
        </div>
      </motion.header>

      {/* Hero principal despejado sin caja de login encima */}
      <section className="relative z-10 mx-auto flex w-full max-w-[1280px] flex-1 flex-col justify-center px-6 py-6 sm:px-14">
        <div className="max-w-2xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={slideIdx}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="mb-4 inline-flex items-center gap-3 text-[10.5px] font-semibold uppercase tracking-[0.26em] text-[#e0b063]">
                <span className="h-px w-7 bg-[#e0b063]" />
                {slide.kicker}
              </div>
              <h1 className="font-editorial mb-5 text-5xl sm:text-6xl xl:text-[76px] font-light uppercase leading-[1.02] tracking-[0.05em] drop-shadow-xl">
                {slide.linea1}
                <br />
                {slide.linea2}
              </h1>
              <p className="mb-8 max-w-lg text-[14.5px] font-light leading-7 text-[#f4f5f2]/88">
                {slide.sub}
              </p>
            </motion.div>
          </AnimatePresence>

          <div className="flex flex-wrap items-center gap-3.5">
            <Button
              variant="amber"
              size="lg"
              onClick={() => abrirPanel('login')}
              className="rounded-full px-8"
            >
              Iniciar sesión
            </Button>
            <Button
              variant="editorial"
              size="lg"
              onClick={() => abrirPanel('register')}
              className="px-7"
            >
              Crear cuenta gratis
            </Button>
          </div>

          {/* 3 beneficios prácticos con efecto 3D sutil */}
          <div className="mt-10 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <Tarjeta3D
              intensidad={6}
              className="bg-black/35 p-4 text-white shadow-xl backdrop-blur-md ring-white/12"
            >
              <CalendarClock className="mb-2 h-5 w-5 text-[#e0b063]" />
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white">
                Horarios Semanales
              </p>
              <p className="mt-1 text-[12px] text-[#cfdadb]">
                Subí la foto o PDF de cada semana y acumulá tu quincena en un solo borrador.
              </p>
            </Tarjeta3D>
            <Tarjeta3D
              intensidad={6}
              className="bg-black/35 p-4 text-white shadow-xl backdrop-blur-md ring-white/12"
            >
              <UserCheck className="mb-2 h-5 w-5 text-[#e0b063]" />
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white">
                Extras y Gerentes
              </p>
              <p className="mt-1 text-[12px] text-[#cfdadb]">
                Anotá si entraste antes o te quedaste después y quién te lo pidió.
              </p>
            </Tarjeta3D>
            <Tarjeta3D
              intensidad={6}
              className="bg-black/35 p-4 text-white shadow-xl backdrop-blur-md ring-white/12"
            >
              <FileSpreadsheet className="mb-2 h-5 w-5 text-[#e0b063]" />
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white">
                Recibo + Historial
              </p>
              <p className="mt-1 text-[12px] text-[#cfdadb]">
                Emití tu recibo quincenal conservando todas las horas cargadas para controlar.
              </p>
            </Tarjeta3D>
          </div>
        </div>
      </section>

      {/* Pie discreto con selector de slides */}
      <footer className="relative z-10 flex items-center justify-between gap-4 px-6 py-5 sm:px-14">
        <p className="text-[11px] text-[#b4c2c3]/80">
          SIGCH · Gestión personal de horarios y recibos quincenales
        </p>

        <div className="flex items-center overflow-hidden rounded-full bg-white/12 backdrop-blur-md ring-1 ring-white/15">
          <button
            type="button"
            aria-label="Anterior"
            onClick={() => setSlideIdx((s) => (s - 1 + SLIDES.length) % SLIDES.length)}
            className="grid h-10 w-11 cursor-pointer place-items-center text-white transition-colors hover:bg-white/15"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <span className="px-3 text-[10px] font-semibold tracking-[0.18em] text-[#e0b063]">
            0{slideIdx + 1} / 0{SLIDES.length}
          </span>
          <button
            type="button"
            aria-label="Siguiente"
            onClick={() => setSlideIdx((s) => (s + 1) % SLIDES.length)}
            className="grid h-10 w-11 cursor-pointer place-items-center text-white transition-colors hover:bg-white/15"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </footer>

      {/* Panel lateral derecho deslizable estilo Foto 3 */}
      <AnimatePresence>
        {panelAbierto && (
          <>
            <motion.div
              key="auth-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              onClick={() => setPanelAbierto(false)}
              className="fixed inset-0 z-40 bg-black/55 backdrop-blur-sm"
            />
            <motion.aside
              key="auth-drawer"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[520px] flex-col justify-between overflow-y-auto bg-[#11181a] px-7 py-7 text-[#f4f5f2] shadow-2xl sm:px-12 sm:py-9"
            >
              {/* Barra superior del panel lateral (igual a Foto 3) */}
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setPanelAbierto(false)}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[#9daead] transition-colors hover:text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Inicio
                </button>

                <div className="flex items-center gap-2">
                  <div className="inline-flex rounded-full bg-white/8 p-1">
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        setModo('login');
                      }}
                      className={`cursor-pointer rounded-full px-4 py-1.5 text-[11px] font-semibold transition-all ${
                        modo === 'login'
                          ? 'bg-[#e0b063] text-[#10181a] shadow-sm'
                          : 'text-[#b4c2c3] hover:text-white'
                      }`}
                    >
                      Ingresar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        setModo('register');
                      }}
                      className={`cursor-pointer rounded-full px-4 py-1.5 text-[11px] font-semibold transition-all ${
                        modo === 'register'
                          ? 'bg-[#e0b063] text-[#10181a] shadow-sm'
                          : 'text-[#b4c2c3] hover:text-white'
                      }`}
                    >
                      Crear cuenta
                    </button>
                  </div>

                  <button
                    type="button"
                    aria-label="Cerrar panel"
                    onClick={() => setPanelAbierto(false)}
                    className="grid h-8 w-8 cursor-pointer place-items-center rounded-full bg-white/8 text-[#b4c2c3] hover:text-white sm:hidden"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Contenido del formulario */}
              <div className="my-auto py-8">
                <AnimatePresence mode="wait">
                  {modo === 'login' && (
                    <motion.div
                      key="form-login"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.2 }}
                    >
                      <p className="text-[10.5px] font-semibold uppercase tracking-[0.22em] text-[#e0b063]">
                        PUERTA DE ACCESO
                      </p>
                      <h2 className="font-editorial mt-2 text-4xl font-normal text-white">
                        Entrar a tu Panel
                      </h2>
                      <p className="mt-2 mb-7 text-[13px] leading-relaxed text-[#9daead]">
                        Ingresá con tu cuenta para consultar tus jornadas, cargar horarios y emitir tu recibo quincenal.
                      </p>

                      <form onSubmit={handleLogin} className="space-y-4">
                        <div className="space-y-1.5">
                          <label
                            htmlFor="drawer-email"
                            className="text-xs font-medium text-[#cfdadb]"
                          >
                            Correo electrónico
                          </label>
                          <Input
                            id="drawer-email"
                            type="email"
                            placeholder="tu@correo.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="bg-white/95 text-[#10181a] placeholder:text-[#6b7280] ring-0 focus:ring-2 focus:ring-[#e0b063]"
                            required
                          />
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <label
                              htmlFor="drawer-password"
                              className="text-xs font-medium text-[#cfdadb]"
                            >
                              Contraseña
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                setRecEmail(email);
                                setError('');
                                setModo('forgot');
                              }}
                              className="cursor-pointer text-xs text-[#e0b063] hover:underline"
                            >
                              ¿Olvidaste tu contraseña?
                            </button>
                          </div>
                          <Input
                            id="drawer-password"
                            type="password"
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="bg-white/95 text-[#10181a] placeholder:text-[#6b7280] ring-0 focus:ring-2 focus:ring-[#e0b063]"
                            required
                          />
                        </div>

                        {error && (
                          <p className="rounded-xl bg-[#d96b62]/15 px-3.5 py-2.5 text-xs text-[#fca5a5]">
                            {error}
                          </p>
                        )}

                        <Button
                          type="submit"
                          variant="amber"
                          size="lg"
                          className="mt-2 w-full rounded-full"
                          disabled={enviando}
                        >
                          {enviando ? 'Ingresando...' : 'Iniciar sesión'}
                        </Button>

                        <p className="pt-3 text-center text-xs text-[#9daead]">
                          ¿Todavía no tenés cuenta?{' '}
                          <button
                            type="button"
                            onClick={() => {
                              setError('');
                              setModo('register');
                            }}
                            className="cursor-pointer font-semibold text-[#e0b063] hover:underline"
                          >
                            Crear cuenta gratis
                          </button>
                        </p>
                      </form>
                    </motion.div>
                  )}

                  {modo === 'register' && (
                    <motion.div
                      key="form-register"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.2 }}
                    >
                      <p className="text-[10.5px] font-semibold uppercase tracking-[0.22em] text-[#e0b063]">
                        NUEVA CUENTA
                      </p>
                      <h2 className="font-editorial mt-2 text-4xl font-normal text-white">
                        Crear tu Cuenta
                      </h2>
                      <p className="mt-2 mb-6 text-[13px] text-[#9daead]">
                        Completá tus datos para empezar a llevar el control de tus horas y recibos.
                      </p>

                      <form onSubmit={handleRegister} className="space-y-3.5">
                        <div className="space-y-1">
                          <label className="text-xs font-medium text-[#cfdadb]">
                            Nombre completo (como figura en la planilla)
                          </label>
                          <Input
                            placeholder="Ej. Angel Mariano Manca"
                            value={regNombre}
                            onChange={(e) => setRegNombre(e.target.value)}
                            className="bg-white/95 text-[#10181a] placeholder:text-[#6b7280] ring-0 focus:ring-2 focus:ring-[#e0b063]"
                            required
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-xs font-medium text-[#cfdadb]">
                            Correo electrónico
                          </label>
                          <Input
                            type="email"
                            placeholder="tu@correo.com"
                            value={regEmail}
                            onChange={(e) => setRegEmail(e.target.value)}
                            className="bg-white/95 text-[#10181a] placeholder:text-[#6b7280] ring-0 focus:ring-2 focus:ring-[#e0b063]"
                            required
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-xs font-medium text-[#cfdadb]">
                            Contraseña (mínimo 8 caracteres)
                          </label>
                          <Input
                            type="password"
                            placeholder="••••••••"
                            minLength={8}
                            value={regPassword}
                            onChange={(e) => setRegPassword(e.target.value)}
                            className="bg-white/95 text-[#10181a] placeholder:text-[#6b7280] ring-0 focus:ring-2 focus:ring-[#e0b063]"
                            required
                          />
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div className="space-y-1">
                            <label className="text-xs font-medium text-[#cfdadb]">
                              Categoría
                            </label>
                            <SelectNative
                              value={regCategoria}
                              onChange={(e) => setRegCategoria(e.target.value)}
                              className="bg-white/95 text-[#10181a] ring-0 focus:ring-2 focus:ring-[#e0b063]"
                            >
                              {CATEGORIAS_MCDONALDS.map((c) => (
                                <option key={c.codigo} value={c.codigo}>
                                  {c.etiqueta}
                                </option>
                              ))}
                            </SelectNative>
                          </div>

                          <div className="space-y-1">
                            <label className="text-xs font-medium text-[#cfdadb]">
                              Fecha de ingreso
                            </label>
                            <Input
                              type="date"
                              value={regFechaIngreso}
                              onChange={(e) => setRegFechaIngreso(e.target.value)}
                              className="bg-white/95 text-[#10181a] ring-0 focus:ring-2 focus:ring-[#e0b063]"
                              required
                            />
                          </div>
                        </div>

                        {error && (
                          <p className="rounded-xl bg-[#d96b62]/15 px-3.5 py-2.5 text-xs text-[#fca5a5]">
                            {error}
                          </p>
                        )}

                        <Button
                          type="submit"
                          variant="amber"
                          size="lg"
                          className="mt-2 w-full rounded-full"
                          disabled={enviando}
                        >
                          {enviando ? 'Creando cuenta...' : 'Crear cuenta y entrar'}
                        </Button>
                      </form>
                    </motion.div>
                  )}

                  {modo === 'forgot' && (
                    <motion.div
                      key="form-forgot"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.2 }}
                    >
                      <p className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.22em] text-[#e0b063]">
                        <KeyRound className="h-3.5 w-3.5" /> RECUPERAR ACCESO
                      </p>
                      <h2 className="font-editorial mt-2 text-4xl font-normal text-white">
                        Nueva Contraseña
                      </h2>
                      <p className="mt-2 mb-6 text-[13px] text-[#9daead]">
                        Verificá tu identidad con tu nombre o tu fecha de ingreso para definir una nueva contraseña.
                      </p>

                      <form onSubmit={handleForgot} className="space-y-3.5">
                        <div className="space-y-1">
                          <label className="text-xs font-medium text-[#cfdadb]">
                            Correo electrónico
                          </label>
                          <Input
                            type="email"
                            placeholder="tu@correo.com"
                            value={recEmail}
                            onChange={(e) => setRecEmail(e.target.value)}
                            className="bg-white/95 text-[#10181a] placeholder:text-[#6b7280] ring-0 focus:ring-2 focus:ring-[#e0b063]"
                            required
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-xs font-medium text-[#cfdadb]">
                            Verificación (tu nombre o fecha AAAA-MM-DD)
                          </label>
                          <Input
                            placeholder="Ej. Angel Mariano Manca o 2024-03-15"
                            value={recVerificacion}
                            onChange={(e) => setRecVerificacion(e.target.value)}
                            className="bg-white/95 text-[#10181a] placeholder:text-[#6b7280] ring-0 focus:ring-2 focus:ring-[#e0b063]"
                            required
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-xs font-medium text-[#cfdadb]">
                            Nueva contraseña (mín. 8 caracteres)
                          </label>
                          <Input
                            type="password"
                            placeholder="••••••••"
                            minLength={8}
                            value={recNuevaPassword}
                            onChange={(e) => setRecNuevaPassword(e.target.value)}
                            className="bg-white/95 text-[#10181a] placeholder:text-[#6b7280] ring-0 focus:ring-2 focus:ring-[#e0b063]"
                            required
                          />
                        </div>

                        {error && (
                          <p className="rounded-xl bg-[#d96b62]/15 px-3.5 py-2.5 text-xs text-[#fca5a5]">
                            {error}
                          </p>
                        )}

                        <Button
                          type="submit"
                          variant="amber"
                          size="lg"
                          className="mt-2 w-full rounded-full"
                          disabled={enviando}
                        >
                          {enviando ? 'Restableciendo...' : 'Guardar nueva contraseña'}
                        </Button>

                        <button
                          type="button"
                          onClick={() => {
                            setError('');
                            setModo('login');
                          }}
                          className="block w-full cursor-pointer pt-2 text-center text-xs text-[#9daead] hover:text-white"
                        >
                          ← Volver a Iniciar Sesión
                        </button>
                      </form>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <p className="text-[11px] text-[#7e9396]">
                SIGCH · Tu espacio privado de control de horas
              </p>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <ModalInstalarApp open={instalarOpen} onOpenChange={setInstalarOpen} />
    </div>
  );
}
