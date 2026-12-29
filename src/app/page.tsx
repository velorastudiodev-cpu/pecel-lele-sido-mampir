import { PublicHeader } from '@/components/public/PublicHeader';
import { HeroSection } from '@/components/public/HeroSection';
import { MobilePointsSpotlight } from '@/components/public/MobilePointsSpotlight';
import { MenuCatalogSection } from '@/components/public/MenuCatalogSection';
import { PointsAndLocationSection } from '@/components/public/PointsAndLocationSection';
import { MobileBottomNav } from '@/components/ui/MobileBottomNav';
import { getMemberById, getMenus, getRewards, getStoreSettings } from '@/lib/data-store';
import { WARUNG_INFO } from '@/lib/format';
import { getHeroImageSrc } from '@/lib/local-images';
import { getMemberSessionId } from '@/lib/member-session';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [menus, rewards, settings, memberId] = await Promise.all([
    getMenus(),
    getRewards(false),
    getStoreSettings(),
    getMemberSessionId(),
  ]);

  const member = memberId ? await getMemberById(memberId) : null;
  const hero = getHeroImageSrc();
  const minRewardCost = rewards.length > 0 ? Math.min(...rewards.map((r) => r.pointsCost)) : 9999;
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'http://localhost:3000').replace(
    /\/$/,
    ''
  );

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    name: WARUNG_INFO.brandFull,
    url: siteUrl,
    servesCuisine: ['Indonesian', 'Pecel Lele', 'Pecel Ayam', 'Bebek Goreng', 'Nasi Uduk'],
    priceRange: 'Rp 15.000 - Rp 33.000',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Jl. Raya Luragung - Kuningan, Margasari',
      addressLocality: 'Kec. Luragung, Kabupaten Kuningan',
      addressRegion: 'Jawa Barat',
      postalCode: '45581',
      addressCountry: 'ID',
    },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: [
          'Monday',
          'Tuesday',
          'Wednesday',
          'Thursday',
          'Friday',
          'Saturday',
          'Sunday',
        ],
        opens: '15:30',
        closes: '22:00',
      },
    ],
    hasMenu: {
      '@type': 'Menu',
      hasMenuSection: [
        {
          '@type': 'MenuSection',
          name: 'Menu Andalan Pecel Lele Sido Mampir Mas Koko',
          hasMenuItem: menus.slice(0, 6).map((item) => ({
            '@type': 'MenuItem',
            name: item.name,
            description: item.description,
            offers: {
              '@type': 'Offer',
              price: item.priceIdr,
              priceCurrency: 'IDR',
            },
          })),
        },
      ],
    },
  };

  return (
    <div className="min-h-screen bg-bg pb-20 md:pb-0">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PublicHeader member={member} />
      <main id="konten-utama">
        <HeroSection heroImageSrc={hero.src} settings={settings} member={member} />
        <MobilePointsSpotlight member={member} rewards={rewards} settings={settings} />
        <MenuCatalogSection menus={menus} />
        <PointsAndLocationSection rewards={rewards} settings={settings} member={member} />
      </main>
      <MobileBottomNav
        memberPoints={member ? member.pointsBalance : null}
        hasRedeemableReward={Boolean(member && member.pointsBalance >= minRewardCost)}
      />
    </div>
  );
}
