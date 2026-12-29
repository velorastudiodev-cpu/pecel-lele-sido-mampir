import fs from 'fs';
import path from 'path';

export function getExistingLocalMenuImages(): Set<string> {
  try {
    const dir = path.join(process.cwd(), 'public', 'images', 'menu');
    if (!fs.existsSync(dir)) return new Set();
    return new Set(fs.readdirSync(dir));
  } catch {
    return new Set();
  }
}

export function getHeroImageSrc(): { src: string; isOwnerPhoto: boolean } {
  const candidates = ['hero-pecel-lele.jpg', 'hero-pecel-lele.jpeg', 'hero-pecel-lele.png', 'hero-pecel-lele.webp'];
  for (const file of candidates) {
    if (fs.existsSync(path.join(process.cwd(), 'public', 'images', file))) {
      return { src: `/images/${file}`, isOwnerPhoto: true };
    }
  }
  return { src: '/images/hero-placeholder.svg', isOwnerPhoto: false };
}

export function getLocalQrisImageSrc(): string | null {
  const candidates = ['qris-warung.png', 'qris-warung.jpg', 'qris-warung.jpeg', 'qris-warung.webp'];
  for (const file of candidates) {
    if (fs.existsSync(path.join(process.cwd(), 'public', 'images', file))) {
      return `/images/${file}`;
    }
  }
  return null;
}
