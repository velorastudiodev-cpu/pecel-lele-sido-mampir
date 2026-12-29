import { ImageResponse } from 'next/og';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Pecel Lele Sido Mampir Mas Koko di Margasari, Luragung, Kuningan';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#FAF6EF',
          padding: '64px 72px',
          color: '#1F1814',
          fontFamily: 'sans-serif',
          borderBottom: '16px solid #C4361D',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 999,
                backgroundColor: '#C4361D',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FAF6EF',
                fontWeight: 800,
                fontSize: 24,
              }}
            >
              SM
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: 28, fontWeight: 800 }}>Sido Mampir Mas Koko</span>
              <span style={{ fontSize: 16, color: '#64584E', letterSpacing: 2 }}>
                PECEL LELE · AYAM · BEBEK · NASI UDUK
              </span>
            </div>
          </div>

          <div
            style={{
              backgroundColor: '#266341',
              color: '#FFFFFF',
              padding: '10px 22px',
              borderRadius: 999,
              fontSize: 20,
              fontWeight: 700,
            }}
          >
            Buka 15.30 - 22.00 WIB
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.08, maxWidth: 960 }}>
            Lele Juara, Sambal Uleg Dadakan, Luas untuk Keluarga.
          </div>
          <div style={{ fontSize: 26, color: '#64584E' }}>
            Jl. Raya Luragung - Kuningan, Margasari, Kec. Luragung, Kab. Kuningan
          </div>
        </div>

        <div style={{ display: 'flex', gap: 36, fontSize: 22, fontWeight: 700 }}>
          <span style={{ color: '#C4361D' }}>Mulai Rp 15.000</span>
          <span>·</span>
          <span>Rp 5.000 = 1 Poin Hadiah</span>
          <span>·</span>
          <span style={{ color: '#266341' }}>QRIS &amp; Tunai</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
