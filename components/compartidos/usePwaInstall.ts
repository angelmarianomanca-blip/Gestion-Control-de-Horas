'use client';

import { useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

// Guardamos el evento globalmente para no perderlo al cambiar entre rutas cliente
let eventoDiferidoGlobal: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function notificar() {
  listeners.forEach((fn) => fn());
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (ev) => {
    ev.preventDefault();
    eventoDiferidoGlobal = ev as BeforeInstallPromptEvent;
    notificar();
  });
}

export function usePwaInstall() {
  const [esAppInstalada, setEsAppInstalada] = useState(false);
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(
    eventoDiferidoGlobal
  );
  const [plataforma, setPlataforma] = useState<'ios' | 'android' | 'desktop'>('desktop');

  useEffect(() => {
    const checkStandalone = () => {
      const matchMediaStandalone = window.matchMedia('(display-mode: standalone)').matches;
      const matchMediaWco = window.matchMedia('(display-mode: window-controls-overlay)').matches;
      const iosStandalone =
        (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
      const androidTwa = document.referrer.startsWith('android-app://');
      return matchMediaStandalone || matchMediaWco || iosStandalone || androidTwa;
    };

    setEsAppInstalada(checkStandalone());

    const ua = navigator.userAgent.toLowerCase();
    if (/iphone|ipad|ipod/.test(ua)) {
      setPlataforma('ios');
    } else if (/android/.test(ua)) {
      setPlataforma('android');
    } else {
      setPlataforma('desktop');
    }

    const sync = () => setDeferred(eventoDiferidoGlobal);
    listeners.add(sync);
    sync();

    const mq = window.matchMedia('(display-mode: standalone)');
    const onMqChange = () => setEsAppInstalada(checkStandalone());
    mq.addEventListener?.('change', onMqChange);

    const onInstalled = () => {
      eventoDiferidoGlobal = null;
      setDeferred(null);
      setEsAppInstalada(true);
    };
    window.addEventListener('appinstalled', onInstalled);

    return () => {
      listeners.delete(sync);
      mq.removeEventListener?.('change', onMqChange);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const instalarNativo = async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    const ev = eventoDiferidoGlobal ?? deferred;
    if (!ev) return 'unavailable';
    await ev.prompt();
    const choice = await ev.userChoice;
    if (choice.outcome === 'accepted') {
      eventoDiferidoGlobal = null;
      setDeferred(null);
      setEsAppInstalada(true);
    }
    return choice.outcome;
  };

  return {
    esAppInstalada,
    puedeInstalarNativo: Boolean(deferred),
    plataforma,
    instalarNativo
  };
}
