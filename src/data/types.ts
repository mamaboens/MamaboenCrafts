import type { ImageSourcePropType } from 'react-native';

export type ImageSrc = number | { uri: string };

export type Category = {
  id?: string;
  slug: string;
  name: string;
  description: string | null;
  /** Path foto sampul di bucket store-media; kosong = pakai foto produk pertama. */
  coverPath?: string | null;
  sortOrder?: number;
};

/** stock = stok yang masih bisa dibeli (stok fisik dikurangi yang dikunci pesanan). */
export type Variant = { id?: string; label: string; price: number; stock: number };

export type Product = {
  id?: string;
  slug: string;
  name: string;
  /** slug kategori */
  category: string;
  categoryName?: string;
  material: string;
  description: string;
  isActive: boolean;
  needsRightsCheck: boolean;
  cardImage: ImageSrc;
  detailImage: ImageSrc;
  /** Semua foto detail sesuai urutan pemilik (maks 6). */
  gallery?: ImageSrc[];
  variants: Variant[];
  createdAt?: string;
};

export type Catalog = { categories: Category[]; products: Product[]; hiddenCount?: number };

export type ProcessStep = { title: string; body: string; image?: string };

export type Showcase = {
  id: string;
  /** 'YYYY-MM' */
  month: string;
  theme: string;
  description: string | null;
  bannerPath: string | null;
  /** product id, urut sesuai pilihan pemilik */
  featured: string[];
  fresh: string[];
};

export type StoreProfile = {
  headline: string | null;
  story: string | null;
  processSteps: ProcessStep[];
  whatsapp: string | null;
  instagram: string | null;
  city: string | null;
  bankName: string | null;
  bankAccountName: string | null;
  bankAccountNumber: string | null;
};

export type ShippingRate = {
  id: string;
  zone: string;
  courier: string;
  service: string;
  price: number;
  etaDays: string | null;
  isActive: boolean;
};

export type OrderStatus =
  | 'menunggu_pembayaran'
  | 'menunggu_konfirmasi'
  | 'dibayar'
  | 'diproses'
  | 'dikirim'
  | 'selesai'
  | 'dibatalkan';

export type OrderItem = {
  id: string;
  variantId: string | null;
  productName: string;
  variantLabel: string;
  unitPrice: number;
  quantity: number;
};

export type OrderStatusEvent = {
  id: number;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  note: string | null;
  createdAt: string;
};

export type Order = {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName?: string | null;
  customerWhatsapp?: string | null;
  status: OrderStatus;
  shipRecipient: string;
  shipPhone: string;
  shipStreet: string;
  shipCity: string;
  shipPostalCode: string;
  shippingRateId: string | null;
  courier: string;
  courierService: string;
  trackingNumber: string | null;
  note: string | null;
  subtotal: number;
  shippingCost: number;
  total: number;
  paymentProofPath: string | null;
  rejectReason: string | null;
  payBefore: string;
  paidAt: string | null;
  shippedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  items: OrderItem[];
  history: OrderStatusEvent[];
};

// Dipakai komponen yang menerima gambar dari dua sumber (aset lokal atau URL Storage).
export type { ImageSourcePropType };
