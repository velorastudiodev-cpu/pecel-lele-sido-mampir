import fs from 'fs';
import path from 'path';
import { NextResponse } from 'next/server';
import { requireStaffApi } from '@/lib/staff-auth';
import { getAdminSupabaseClient } from '@/lib/supabase/admin';

const ALLOWED_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export async function POST(request: Request) {
  const auth = await requireStaffApi(['admin']);
  if (auth.error) return auth.error;

  try {
    const formData = await request.formData();
    const file = formData.get('file');
    const kind = String(formData.get('kind') ?? 'menu');
    const slug = String(formData.get('slug') ?? 'item')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-');

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'File gambar tidak ditemukan.' }, { status: 400 });
    }

    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: 'Format gambar harus JPG, PNG, atau WEBP.' },
        { status: 400 }
      );
    }
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: 'Ukuran gambar maksimal 5 MB.' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const db = getAdminSupabaseClient();

    if (db) {
      const storagePath =
        kind === 'qris' ? `qris/qris-warung-${Date.now()}.${ext}` : `menu/${slug}-${Date.now()}.${ext}`;
      const { error } = await db.storage
        .from('warung-media')
        .upload(storagePath, buffer, { contentType: file.type, upsert: true });
      if (error) {
        return NextResponse.json(
          { error: 'Gagal mengunggah gambar ke Supabase Storage.' },
          { status: 500 }
        );
      }
      const { data: pub } = db.storage.from('warung-media').getPublicUrl(storagePath);
      return NextResponse.json({ url: pub.publicUrl }, { status: 201 });
    }

    // Local preview fallback saves uploaded asset cleanly under public/images/
    const baseDir =
      kind === 'qris'
        ? path.join(/*turbopackIgnore: true*/ process.cwd(), 'public', 'images')
        : path.join(/*turbopackIgnore: true*/ process.cwd(), 'public', 'images', 'menu');
    fs.mkdirSync(baseDir, { recursive: true });
    const fileName = kind === 'qris' ? `qris-warung.${ext}` : `${slug}-${Date.now()}.${ext}`;
    fs.writeFileSync(path.join(/*turbopackIgnore: true*/ baseDir, fileName), buffer);
    const url = kind === 'qris' ? `/images/${fileName}` : `/images/menu/${fileName}`;
    return NextResponse.json({ url }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Gagal memproses unggahan foto.' }, { status: 500 });
  }
}
