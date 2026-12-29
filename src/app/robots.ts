import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const surface = process.env.APP_SURFACE?.trim().toLowerCase();
  if (surface === 'admin') {
    return {
      rules: [{ userAgent: '*', disallow: '/' }],
    };
  }

  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'https://pecel-lele-sido-mampir.vercel.app'
  ).replace(/\/$/, '');

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/pesan'],
        disallow: ['/admin', '/member', '/api'],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
