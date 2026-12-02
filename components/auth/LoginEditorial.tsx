'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Download, Play } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ModalInstalarApp } from '@/components/compartidos/ModalInstalarApp';

const SLIDES = [
  {
    kicker: 'CCT N.º 329/2000 · RAMA SERVICIOS RÁPIDOS',
    linea1: 'TU CONTROL',
    linea2: 'DE HORAS EXACTO',
    sub: 'Registrá tus jornadas diurnas, nocturnas y feriadas, importá planillas PDF con Google Gemini y conciliá tu pre-recibo quincenal al centavo.'
  },
  {
    kicker: 'CONCILIACIÓN VERIFICADA · $ 0,00 DE DIFERENCIA',
    linea1: 'TU PRE-RECIBO',
    linea2: 'EN TIEMPO REAL',
    sub: 'Reproduce exactamente los recibos reales de 1.ª y 2.ª quincena ($ 289.219,00 y $ 95.892,00) con antigüedad Art. 51, presentismo Art. 50 y obra social Art. 92 ter.'
  },
  {
    kicker: 'INTELIGENCIA DOCUMENTAL · ESCALAS VERSIONADAS',
    linea1: 'CONVENIOS Y',
    linea2: 'TURNOS EN PDF',
    sub: 'Subí tu planilla de horarios o la escala oficial del sindicato: la IA transcribe, el motor normativo calcula en centavos y vos confirmás cada cambio.'
  }
];

export function LoginEditorial() {
  const router = useRouter();
  const [slideIdx, setSlideIdx] = useState(0);
  const [email, setEmail] = useState('trabajador@sigch.test');
  const [password, setPassword] = useState('Trabajador1234!');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [instalarOpen, setInstalarOpen] = useState(false);

  const slide = SLIDES[slideIdx];

  const handleSubmit = async (ev: React.FormEvent) => {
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

  const loginRapido = async (e: string, p: string) => {
    setEmail(e);
    setPassword(p);
    setError('');
    setEnviando(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: e, password: p })
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setError(json?.error?.message || 'No se pudo iniciar sesión.');
        return;
      }
      toast.success(`Sesión iniciada como ${json.nombre}.`);
      router.push('/');
      router.refresh();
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
      <section className="relative z-10 grid flex-1 grid-cols-1 items-center gap-8 px-6 py-4 lg:grid-cols-[56px_minmax(0,1.15fr)_minmax(340px,0.85fr)_48px] lg:px-10">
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

          <div className="flex flex-wrap items-center gap-5">
            <Button
              variant="editorial"
              size="lg"
              disabled={enviando}
              onClick={() => loginRapido('trabajador@sigch.test', 'Trabajador1234!')}
            >
              MÁS DETALLES · ENTRAR
            </Button>

            {/* Anillo concéntrico animado inspirado en la referencia */}
            <button
              type="button"
              disabled={enviando}
              onClick={() => loginRapido('trabajador@sigch.test', 'Trabajador1234!')}
              title="Entrar rápido como Trabajador Demo"
              className="relative grid h-[74px] w-[74px] cursor-pointer place-items-center rounded-full border border-[#f4f5f2]/25 bg-[#f4f5f2]/10 transition-transform hover:scale-105"
            >
              <span className="sigch-ring-pulse pointer-events-none absolute -inset-3 rounded-full border border-[#f4f5f2]/15 bg-[#f4f5f2]/[0.03]" />
              <span className="grid h-9 w-9 place-items-center rounded-full bg-[#f7f7f4] pl-0.5 text-[#10181a]">
                <Play className="h-3.5 w-3.5 fill-current" />
              </span>
            </button>
          </div>
        </div>

        {/* Tarjeta de acceso privada */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.55, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-[400px] border border-[#f4f5f2]/18 bg-[#10191b]/86 p-7 shadow-2xl backdrop-blur-xl lg:justify-self-end"
        >
          <span className="micro-label text-[#e0b063]">Acceso Privado · Sesión JWT Segura</span>
          <h2 className="font-editorial mt-1 text-3xl font-normal uppercase tracking-[0.08em]">
            Iniciar Sesión
          </h2>
          <p className="mt-1 mb-5 text-[12px] text-[#9daead]">
            Ingresá con tu cuenta privada o probá con los usuarios de demostración.
          </p>

          <form onSubmit={handleSubmit} className="space-y-3.5">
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
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label
                htmlFor="login-password"
                className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#b4c2c3]"
              >
                Contraseña
              </label>
              <Input
                id="login-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {error && <p className="text-[12px] text-[#e8968f]">{error}</p>}

            <Button type="submit" variant="amber" size="lg" className="w-full" disabled={enviando}>
              {enviando ? 'Ingresando...' : 'Ingresar al Panel'}
            </Button>
          </form>

          <div className="mt-4 grid grid-cols-2 gap-2 border-t border-[#f4f5f2]/15 pt-4">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={enviando}
              onClick={() => loginRapido('trabajador@sigch.test', 'Trabajador1234!')}
            >
              Demo Trabajador
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={enviando}
              onClick={() => loginRapido('admin@sigch.test', 'Admin1234!')}
            >
              Demo Admin
            </Button>
          </div>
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
            <div className="font-mono-num text-xl sm:text-2xl text-[#f4f5f2]">$ 289.219,00</div>
            <div className="text-[9.5px] uppercase tracking-[0.2em] text-[#9daead]">
              1.ª Quincena Oct · Dif $ 0,00
            </div>
          </div>
          <div>
            <div className="font-mono-num text-xl sm:text-2xl text-[#f4f5f2]">$ 95.892,00</div>
            <div className="text-[9.5px] uppercase tracking-[0.2em] text-[#9daead]">
              2.ª Quincena Oct · Dif $ 0,00
            </div>
          </div>
          <div>
            <div className="font-mono-num text-xl sm:text-2xl text-[#f4f5f2]">16 Categorías</div>
            <div className="text-[9.5px] uppercase tracking-[0.2em] text-[#9daead]">
              Escala Oficial Nov 2026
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
