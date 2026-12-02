'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Download, KeyRound, LogIn, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input, SelectNative } from '@/components/ui/input';
import { ModalInstalarApp } from '@/components/compartidos/ModalInstalarApp';
import { CATEGORIAS_MCDONALDS } from '@/lib/dominio/motor-liquidacion';

const SLIDES = [
  {
    kicker: 'CCT N.º 329/2000 · RAMA SERVICIOS RÁPIDOS',
    linea1: 'TU CONTROL',
    linea2: 'DE HORAS EXACTO',
    sub: 'Registrá tus jornadas diurnas, nocturnas y feriadas, importá planillas PDF con Google Gemini y conciliá tu pre-recibo quincenal al centavo.'
  },
  {
    kicker: 'HORAS EXTRAS · GERENTE AUTORIZANTE',
    linea1: 'TU PRE-RECIBO',
    linea2: 'EN TIEMPO REAL',
    sub: 'Cargá los minutos que entraste antes o te quedaste después, anotá el gerente que lo pidió y obtené tu pre-recibo espejo con anexo descargable.'
  },
  {
    kicker: 'INTELIGENCIA DOCUMENTAL · ESCALAS VERSIONADAS',
    linea1: 'CONVENIOS Y',
    linea2: 'TURNOS EN PDF',
    sub: 'Subí tu planilla semanal de horarios: la IA busca tu nombre, transcribe tus turnos en formato 24h y vos confirmás cada cambio antes de guardar.'
  }
];

type ModoAuth = 'login' | 'register' | 'forgot';

export function LoginEditorial() {
  const router = useRouter();
  const [slideIdx, setSlideIdx] = useState(0);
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

  const cambiarModo = (nuevo: ModoAuth) => {
    setError('');
    setModo(nuevo);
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
      {/* Barra superior editorial */}
      <motion.header
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 flex items-center justify-between px-6 py-6 sm:px-14 sm:py-7"
      >
        <div className="font-editorial flex items-baseline gap-2.5 text-2xl sm:text-[26px] font-normal uppercase tracking-[0.22em]">
          SIGCH
          <small className="font-sans text-[9px] font-medium tracking-[0.24em] text-[#e0b063]">
            v1.0
          </small>
        </div>

        <div className="hidden md:flex items-center gap-7 text-[10px] font-medium uppercase tracking-[0.22em] text-[#f4f5f2]/75">
          <span>Tablero</span>
          <span>Jornadas PDF</span>
          <span>Pre-Recibo</span>
          <span>Convenio 329/2000</span>
          <span>Feriados</span>
        </div>

        <Button
          variant="editorial"
          size="sm"
          onClick={() => setInstalarOpen(true)}
          className="px-3.5"
        >
          <Download className="h-3.5 w-3.5" /> App &amp; Ícono
        </Button>
      </motion.header>

      {/* Cuerpo editorial central */}
      <section className="relative z-10 grid flex-1 grid-cols-1 items-center gap-8 px-6 py-4 lg:grid-cols-[56px_minmax(0,1.15fr)_minmax(360px,0.85fr)_48px] lg:px-10">
        {/* Riel izquierdo vertical */}
        <aside className="hidden lg:flex flex-col items-center gap-5 text-[11px] tracking-[0.14em] text-[#f4f5f2]/50">
          <div className="h-12 w-px bg-[#f4f5f2]/25" />
          {[0, 1, 2].map((i) => (
            <button
              key={i}
              type="button"
              onClick={() => setSlideIdx(i)}
              className={`cursor-pointer transition-colors ${
                slideIdx === i ? 'font-semibold text-[#e0b063]' : 'hover:text-[#f4f5f2]'
              }`}
            >
              0{i + 1}
            </button>
          ))}
          <div className="h-12 w-px bg-[#f4f5f2]/25" />
        </aside>

        {/* Titular serifa animado */}
        <div className="max-w-xl lg:pl-4">
          <AnimatePresence mode="wait">
            <motion.div
              key={slideIdx}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="mb-3.5 inline-flex items-center gap-3 text-[10.5px] font-medium uppercase tracking-[0.26em] text-[#e0b063]">
                <span className="h-px w-7 bg-[#e0b063]" />
                {slide.kicker}
              </div>
              <h1 className="font-editorial mb-5 text-5xl sm:text-6xl xl:text-[74px] font-light uppercase leading-[1.03] tracking-[0.06em] drop-shadow-xl">
                {slide.linea1}
                <br />
                {slide.linea2}
              </h1>
              <p className="mb-8 max-w-md text-[14px] font-light leading-7 text-[#f4f5f2]/85">
                {slide.sub}
              </p>
            </motion.div>
          </AnimatePresence>

          <div className="flex flex-wrap items-center gap-4">
            <Button
              variant="editorial"
              size="lg"
              onClick={() => cambiarModo(modo === 'register' ? 'login' : 'register')}
            >
              {modo === 'register' ? 'YA TENGO CUENTA' : 'CREAR MI CUENTA'}
            </Button>
          </div>
        </div>

        {/* Tarjeta de acceso privada (Login / Crear cuenta / Olvidé contraseña) */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.55, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-[420px] border border-[#f4f5f2]/18 bg-[#10191b]/88 p-6 shadow-2xl backdrop-blur-xl sm:p-7 lg:justify-self-end"
        >
          {/* Selector de pestañas */}
          <div className="mb-5 grid grid-cols-2 border border-[#f4f5f2]/15 bg-[#0a1012]/70">
            <button
              type="button"
              onClick={() => cambiarModo('login')}
              className={`flex cursor-pointer items-center justify-center gap-1.5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.18em] transition-colors ${
                modo === 'login'
                  ? 'bg-[#f7f7f4] text-[#10181a]'
                  : 'text-[#9daead] hover:text-[#f4f5f2]'
              }`}
            >
              <LogIn className="h-3.5 w-3.5" /> Ingresar
            </button>
            <button
              type="button"
              onClick={() => cambiarModo('register')}
              className={`flex cursor-pointer items-center justify-center gap-1.5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.18em] transition-colors ${
                modo === 'register'
                  ? 'bg-[#f7f7f4] text-[#10181a]'
                  : 'text-[#9daead] hover:text-[#f4f5f2]'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" /> Crear cuenta
            </button>
          </div>

          <AnimatePresence mode="wait">
            {modo === 'login' && (
              <motion.div
                key="login"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                <span className="micro-label text-[#e0b063]">Acceso Privado · Sesión Segura</span>
                <h2 className="font-editorial mt-1 text-3xl font-normal uppercase tracking-[0.08em]">
                  Iniciar Sesión
                </h2>
                <p className="mt-1 mb-5 text-[12px] text-[#9daead]">
                  Ingresá con tu correo y contraseña para ver tus jornadas y pre-recibos.
                </p>

                <form onSubmit={handleLogin} className="space-y-3.5">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="login-email"
                      className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#b4c2c3]"
                    >
                      Correo electrónico
                    </label>
                    <Input
                      id="login-email"
                      type="email"
                      placeholder="tu@correo.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="login-password"
                        className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#b4c2c3]"
                      >
                        Contraseña
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setRecEmail(email);
                          cambiarModo('forgot');
                        }}
                        className="cursor-pointer text-[11px] text-[#e0b063] underline-offset-4 hover:underline"
                      >
                        ¿Olvidaste tu contraseña?
                      </button>
                    </div>
                    <Input
                      id="login-password"
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>

                  {error && <p className="text-[12px] text-[#e8968f]">{error}</p>}

                  <Button
                    type="submit"
                    variant="amber"
                    size="lg"
                    className="w-full"
                    disabled={enviando}
                  >
                    {enviando ? 'Ingresando...' : 'Ingresar al Panel'}
                  </Button>
                </form>
              </motion.div>
            )}

            {modo === 'register' && (
              <motion.div
                key="register"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                <span className="micro-label text-[#e0b063]">Nueva Cuenta · McDonald&apos;s CCT 329/2000</span>
                <h2 className="font-editorial mt-1 text-3xl font-normal uppercase tracking-[0.08em]">
                  Crear Cuenta
                </h2>

                <form onSubmit={handleRegister} className="mt-4 space-y-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#b4c2c3]">
                      Nombre completo (como en la planilla)
                    </label>
                    <Input
                      placeholder="Ej. Angel Mariano Manca"
                      value={regNombre}
                      onChange={(e) => setRegNombre(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#b4c2c3]">
                      Correo electrónico
                    </label>
                    <Input
                      type="email"
                      placeholder="tu@correo.com"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#b4c2c3]">
                      Contraseña (mínimo 8 caracteres)
                    </label>
                    <Input
                      type="password"
                      placeholder="••••••••"
                      minLength={8}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#b4c2c3]">
                        Categoría
                      </label>
                      <SelectNative
                        value={regCategoria}
                        onChange={(e) => setRegCategoria(e.target.value)}
                      >
                        {CATEGORIAS_MCDONALDS.map((c) => (
                          <option key={c.codigo} value={c.codigo}>
                            {c.etiqueta}
                          </option>
                        ))}
                      </SelectNative>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#b4c2c3]">
                        Fecha de ingreso
                      </label>
                      <Input
                        type="date"
                        value={regFechaIngreso}
                        onChange={(e) => setRegFechaIngreso(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  {error && <p className="text-[12px] text-[#e8968f]">{error}</p>}

                  <Button
                    type="submit"
                    variant="amber"
                    size="lg"
                    className="w-full"
                    disabled={enviando}
                  >
                    {enviando ? 'Creando cuenta...' : 'Crear cuenta y entrar'}
                  </Button>
                </form>
              </motion.div>
            )}

            {modo === 'forgot' && (
              <motion.div
                key="forgot"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                <span className="micro-label flex items-center gap-1.5 text-[#e0b063]">
                  <KeyRound className="h-3.5 w-3.5" /> Recuperación de acceso
                </span>
                <h2 className="font-editorial mt-1 text-3xl font-normal uppercase tracking-[0.08em]">
                  Olvidé mi Contraseña
                </h2>
                <p className="mt-1 mb-4 text-[12px] text-[#9daead]">
                  Verificá tu identidad con tu nombre o tu fecha de ingreso para definir una nueva contraseña.
                </p>

                <form onSubmit={handleForgot} className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#b4c2c3]">
                      Correo electrónico registrado
                    </label>
                    <Input
                      type="email"
                      placeholder="tu@correo.com"
                      value={recEmail}
                      onChange={(e) => setRecEmail(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#b4c2c3]">
                      Verificación (tu nombre o fecha AAAA-MM-DD)
                    </label>
                    <Input
                      placeholder="Ej. Angel Mariano Manca o 2024-03-15"
                      value={recVerificacion}
                      onChange={(e) => setRecVerificacion(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#b4c2c3]">
                      Nueva contraseña (mín. 8 caracteres)
                    </label>
                    <Input
                      type="password"
                      placeholder="••••••••"
                      minLength={8}
                      value={recNuevaPassword}
                      onChange={(e) => setRecNuevaPassword(e.target.value)}
                      required
                    />
                  </div>

                  {error && <p className="text-[12px] text-[#e8968f]">{error}</p>}

                  <Button
                    type="submit"
                    variant="amber"
                    size="lg"
                    className="w-full"
                    disabled={enviando}
                  >
                    {enviando ? 'Restableciendo...' : 'Restablecer contraseña'}
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="w-full"
                    onClick={() => cambiarModo('login')}
                  >
                    ← Volver a Iniciar Sesión
                  </Button>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Indicador vertical derecho */}
        <aside className="hidden lg:flex flex-col items-center gap-3 text-[#f4f5f2]/60">
          <span
            className="text-[9.5px] uppercase tracking-[0.26em]"
            style={{ writingMode: 'vertical-rl' }}
          >
            VER DETALLES
          </span>
          <span className="h-12 w-px bg-[#f4f5f2]/45" />
          <span className="text-xs">↓</span>
        </aside>
      </section>

      {/* Pie arquitectónico con métricas y bloque blanco ← → */}
      <footer className="relative z-10 flex flex-col items-stretch justify-between gap-4 sm:flex-row sm:items-end sm:pl-14">
        <div className="flex flex-wrap gap-6 px-6 py-4 sm:gap-10 sm:px-0 sm:py-5">
          <div>
            <div className="font-mono-num text-xl sm:text-2xl text-[#f4f5f2]">CCT 329/2000</div>
            <div className="text-[9.5px] uppercase tracking-[0.2em] text-[#9daead]">
              Rama Servicios Rápidos
            </div>
          </div>
          <div>
            <div className="font-mono-num text-xl sm:text-2xl text-[#f4f5f2]">3 Categorías</div>
            <div className="text-[9.5px] uppercase tracking-[0.2em] text-[#9daead]">
              Principal · Emp. A · Emp. B
            </div>
          </div>
          <div>
            <div className="font-mono-num text-xl sm:text-2xl text-[#f4f5f2]">PDF + IA</div>
            <div className="text-[9.5px] uppercase tracking-[0.2em] text-[#9daead]">
              Turnos 24h y Pre-Recibo
            </div>
          </div>
        </div>

        <div className="flex h-[62px] items-center justify-between bg-[#f7f7f4] text-[#10181a] shadow-2xl">
          <button
            type="button"
            aria-label="Anterior"
            onClick={() => setSlideIdx((s) => (s - 1 + SLIDES.length) % SLIDES.length)}
            className="grid h-full w-16 cursor-pointer place-items-center transition-colors hover:bg-[#e5e7e1]"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <span className="border-x border-[#10181a]/15 px-5 text-[10px] font-semibold tracking-[0.2em]">
            0{slideIdx + 1} / 0{SLIDES.length}
          </span>
          <button
            type="button"
            aria-label="Siguiente"
            onClick={() => setSlideIdx((s) => (s + 1) % SLIDES.length)}
            className="grid h-full w-16 cursor-pointer place-items-center transition-colors hover:bg-[#e5e7e1]"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </footer>

      <ModalInstalarApp open={instalarOpen} onOpenChange={setInstalarOpen} />
    </div>
  );
}
