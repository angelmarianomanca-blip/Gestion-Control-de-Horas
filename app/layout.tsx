import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, JetBrains_Mono, Montserrat } from 'next/font/google';
import { ThemeProvider } from 'next-themes';
import { Toaster } from 'sonner';
import { RegistroServiceWorker } from '@/components/compartidos/RegistroServiceWorker';
import './globals.css';

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  variable: '--font-cormorant',
  display: 'swap'
});

const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-montserrat',
  display: 'swap'
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains',
  display: 'swap'
});

export const metadata: Metadata = {
  title: 'SIGCH v1.0 — Control de Horas y Liquidación · CCT N.º 329/2000',
  description:
    'Sistema Integral de Gestión y Control de Horas Laborales y Liquidación Salarial (CCT N.º 329/2000 — Rama Servicios Rápidos).',
  applicationName: 'SIGCH',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'SIGCH'
  },
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' }
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }]
  }
};

export const viewport: Viewport = {
  themeColor: '#0f1719',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="es-AR"
      suppressHydrationWarning
      className={`${cormorant.variable} ${montserrat.variable} ${jetbrains.variable}`}
    >
      <body className="min-h-screen antialiased">
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
          {children}
          <Toaster
            position="bottom-right"
            toastOptions={{
              style: {
                background: '#213034',
                color: '#f4f5f2',
                border: '1px solid rgba(244,245,242,0.3)',
                borderLeft: '3px solid #e0b063',
                borderRadius: '0px'
              }
            }}
          />
          <RegistroServiceWorker />
        </ThemeProvider>
      </body>
    </html>
  );
}
