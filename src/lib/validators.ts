import { z } from 'zod';
import { normalizePhoneID } from './format';

export const phoneFieldSchema = z
  .string()
  .trim()
  .min(9, 'Nomor HP belum lengkap. Masukkan nomor yang diawali 08 atau 628.')
  .transform((val, ctx) => {
    const normalized = normalizePhoneID(val);
    if (!normalized) {
      ctx.addIssue({
        code: 'custom',
        message: 'Nomor HP belum lengkap. Masukkan nomor yang diawali 08 atau 628.',
      });
      return z.NEVER;
    }
    return normalized;
  });

export const memberAuthSchema = z.object({
  phone: phoneFieldSchema,
  fullName: z.string().trim().max(80, 'Nama maksimal 80 karakter.').optional().default(''),
});

export const createOrderSchema = z.object({
  orderType: z.enum(['meja', 'bungkus']),
  tableNumber: z.string().trim().max(12).optional().nullable(),
  customerName: z.string().trim().min(2, 'Masukkan nama pemesan minimal 2 huruf.').max(80),
  customerPhone: z.string().trim().max(24).optional().nullable(),
  paymentMethod: z.enum(['qris', 'tunai']),
  notes: z.string().trim().max(240).optional().default(''),
  items: z
    .array(
      z.object({
        menuId: z.string().min(1),
        variantLabel: z.string().trim().max(120).optional().default(''),
        qty: z.number().int().min(1).max(50),
      })
    )
    .min(1, 'Keranjang masih kosong. Pilih menu terlebih dahulu.'),
});

export const createClaimSchema = z.object({
  rewardId: z.string().min(1, 'Pilih menu hadiah terlebih dahulu.'),
});

export const deleteClaimSchema = z.object({
  claimId: z.string().min(1),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(['baru', 'dimasak', 'diantar', 'lunas', 'dibatalkan']),
  awardPoints: z.boolean().optional().default(false),
});

export const earnPointsSchema = z.object({
  memberId: z.string().min(1, 'Pilih member terlebih dahulu.'),
  amountIdr: z
    .number()
    .int('Nominal harus berupa bilangan bulat Rupiah.')
    .min(1000, 'Nominal belanja minimal Rp 1.000.')
    .max(50000000, 'Nominal transaksi terlalu besar.'),
  paymentMethod: z.enum(['qris', 'tunai']),
  note: z.string().trim().max(140).optional().default(''),
});

export const verifyClaimDecisionSchema = z.object({
  claimCode: z
    .string()
    .trim()
    .min(4, 'Masukkan kode klaim yang valid (contoh: MK-4829).')
    .max(24),
  decision: z.enum(['approve', 'reject']),
});

export const menuUpsertSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, 'Nama menu minimal 2 huruf.').max(80),
  category: z.enum(['paket-nasi', 'lauk-saja', 'tambahan', 'minuman']),
  description: z.string().trim().max(260).optional().default(''),
  priceIdr: z.number().int().min(500, 'Harga minimal Rp 500.').max(5000000),
  badge: z.string().trim().max(24).optional().nullable(),
  imageUrl: z.string().trim().max(500).optional().nullable(),
  isAvailable: z.boolean().optional().default(true),
  isFeatured: z.boolean().optional().default(false),
});

export const settingsUpdateSchema = z.object({
  pointUnitIdr: z.number().int().min(1000).max(100000).optional(),
  qrisBonusEnabled: z.boolean().optional(),
  qrisBonusPoints: z.number().int().min(0).max(20).optional(),
  qrisBonusMinIdr: z.number().int().min(0).max(500000).optional(),
  qrisImageUrl: z.string().trim().max(500).optional().nullable(),
  whatsappNumber: z.string().trim().max(24).optional().nullable(),
  totalTables: z.number().int().min(1).max(100).optional(),
  rewardAction: z
    .object({
      type: z.enum(['create', 'update', 'delete']),
      id: z.string().optional(),
      title: z.string().trim().min(2).max(90).optional(),
      description: z.string().trim().max(200).optional(),
      pointsCost: z.number().int().min(1).max(10000).optional(),
      approxValueIdr: z.number().int().min(0).max(1000000).optional(),
      isActive: z.boolean().optional(),
    })
    .optional(),
});
