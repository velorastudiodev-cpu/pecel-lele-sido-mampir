import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import { Toaster } from 'sonner';
import { MotionProvider } from '@/components/ui/MotionPrimitives';
import { PwaProvider } from '@/components/ui/PwaProvider';
import { WARUNG_INFO } from '@/lib/format';
import './globals.css';

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-bricolage',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-jetbrains',
  display: 'swap',
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Pecel Lele Sido Mampir Mas Koko | Luragung, Kuningan',
    template: '%s | Sido Mampir Mas Koko',
  },
  description:
    'Pecel lele juara, ayam goreng potong empat, bebek goreng, nasi uduk hangat, dan sambal terasi uleg dadakan di Jl. Raya Luragung - Kuningan, Margasari. Buka setiap hari 15.30 - 22.00 WIB. Pesan dari meja dan kumpulkan poin hadiah.',
  applicationName: WARUNG_INFO.brandFull,
  keywords: [
    'Pecel Lele Luragung',
    'Pecel Lele Kuningan',
    'Pecel Lele Sido Mampir Mas Koko',
    'Nasi Uduk Luragung',
    'Kuliner Malam Luragung Kuningan',
    'Bebek Goreng Margasari Luragung',
  ],
  openGraph: {
    type: 'website',
    locale: 'id_ID',
    url: siteUrl,
    siteName: WARUNG_INFO.brandFull,
    title: 'Pecel Lele Sido Mampir Mas Koko | Luragung, Kuningan',
    description:
      'Lele juara, sambal terasi uleg dadakan, tempat luas untuk keluarga. Buka 15.30 - 22.00 WIB di Margasari, Luragung, Kuningan.',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: WARUNG_INFO.brandShort,
  },
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export const viewport: Viewport = {
  themeColor: '#C4361D',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${bricolage.variable} ${jakarta.variable} ${jetbrains.variable}`}
    >
      <body className="min-h-screen bg-bg text-ink antialiased selection:bg-accent/15 selection:text-ink">
        <a
          href="#konten-utama"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-charcoal focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white"
        >
          Langsung ke konten utama
        </a>
        <MotionProvider>
          <PwaProvider>
            {children}
            <Toaster
              position="top-center"
              toastOptions={{
                style: {
                  background: '#1F1814',
                  color: '#FAF6EF',
                  border: '1px solid #3B302A',
                  fontFamily: 'var(--font-sans)',
                },
              }}
            />
          </PwaProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
