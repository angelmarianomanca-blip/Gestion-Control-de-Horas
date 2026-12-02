import type { MetadataRoute } from 'next';

/**
 * Implementa RF-W1: Web App Manifest PWA instalable (Android, iOS y escritorio).
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'SIGCH — Control de Horas y Liquidación',
    short_name: 'SIGCH',
    description:
      'Sistema Integral de Gestión y Control de Horas Laborales y Liquidación Salarial (CCT N.º 329/2000 — Rama Servicios Rápidos).',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait-primary',
    background_color: '#0f1719',
    theme_color: '#0f1719',
    lang: 'es-AR',
    icons: [
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any'
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any'
      },
      {
        src: '/icons/maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable'
      }
    ]
  };
}
