import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Pecel Lele Sido Mampir Mas Koko',
    short_name: 'Sido Mampir',
    description:
      'Menu Pecel Lele Sido Mampir Mas Koko Luragung, pesan langsung dari meja, dan kumpulkan poin hadiah.',
    start_url: '/',
    display: 'standalone',
    background_color: '#FAF6EF',
    theme_color: '#C4361D',
    lang: 'id-ID',
    orientation: 'portrait',
    icons: [
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  };
}
