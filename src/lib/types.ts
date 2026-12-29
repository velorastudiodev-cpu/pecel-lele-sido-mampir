export type MenuCategory = 'paket-nasi' | 'lauk-saja' | 'tambahan' | 'minuman';

export type PaymentMethod = 'qris' | 'tunai';

export type OrderType = 'meja' | 'bungkus';

export type OrderStatus = 'baru' | 'dimasak' | 'diantar' | 'lunas' | 'dibatalkan';

export type ClaimStatus = 'pending' | 'completed' | 'rejected' | 'cancelled' | 'expired';

export type StaffRole = 'admin' | 'dapur';

export interface MenuVariantOption {
  label: string;
  priceDelta: number;
}

export interface MenuVariantGroup {
  group: string;
  required?: boolean;
  options: MenuVariantOption[];
}

export interface MenuItem {
  id: string;
  slug: string;
  name: string;
  category: MenuCategory;
  description: string;
  priceIdr: number;
  variants: MenuVariantGroup[];
  imageUrl: string | null;
  localImageFile: string;
  badge: string | null;
  isAvailable: boolean;
  isFeatured: boolean;
  sortOrder: number;
}

export interface RewardItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  pointsCost: number;
  approxValueIdr: number;
  imageUrl: string | null;
  isActive: boolean;
  sortOrder: number;
}

export interface StoreSettings {
  pointUnitIdr: number;
  qrisBonusEnabled: boolean;
  qrisBonusPoints: number;
  qrisBonusMinIdr: number;
  qrisImageUrl: string | null;
  whatsappNumber: string | null;
  totalTables: number;
}

export interface Member {
  id: string;
  phone: string;
  fullName: string;
  memberCode: string;
  pointsBalance: number;
  createdAt: string;
}

export interface PointLedgerEntry {
  id: string;
  memberId: string;
  deltaPoints: number;
  entryType: 'earn_qris' | 'earn_tunai' | 'redeem' | 'adjustment';
  purchaseAmountIdr: number;
  paymentMethod: PaymentMethod | null;
  orderId: string | null;
  claimId: string | null;
  note: string;
  createdAt: string;
}

export interface RedemptionClaim {
  id: string;
  claimCode: string;
  memberId: string;
  rewardId: string;
  rewardTitle: string;
  pointsCostSnapshot: number;
  status: ClaimStatus;
  expiresAt: string;
  verifiedAt: string | null;
  createdAt: string;
  memberName?: string;
  memberPhone?: string;
  memberCode?: string;
  memberBalance?: number;
}

export interface OrderItem {
  id: string;
  orderId: string;
  menuId: string | null;
  menuNameSnapshot: string;
  variantLabel: string;
  unitPriceIdr: number;
  qty: number;
  subtotalIdr: number;
}

export interface Order {
  id: string;
  orderCode: string;
  orderType: OrderType;
  tableNumber: string | null;
  memberId: string | null;
  customerName: string;
  customerPhone: string | null;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  totalIdr: number;
  pointsAwarded: boolean;
  notes: string;
  createdAt: string;
  items: OrderItem[];
}

export interface StaffUser {
  id: string;
  email: string;
  fullName: string;
  role: StaffRole;
  isLocalDemo?: boolean;
}
