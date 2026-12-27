export type Language = 'km' | 'en';
export type Currency = 'USD' | 'KHR';
export type UserRole = 'customer' | 'admin';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'packing'
  | 'shipping'
  | 'delivered'
  | 'cancelled';

export type PaymentMethod = 'cod' | 'khqr' | 'bank_transfer';

export interface StoreSettings {
  shopName: string;
  shopNameKm: string;
  taglineEn: string;
  taglineKm: string;
  logoText: string;
  logoUrl: string;
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  exchangeRateKHR: number;
  phone: string;
  email: string;
  addressEn: string;
  addressKm: string;
  telegramUrl: string;
  facebookUrl: string;
  announcementEn: string;
  announcementKm: string;
  shippingPhnomPenh: number;
  shippingProvince: number;
  freeShippingThreshold: number;
  khqrBankName: string;
  khqrAccountName: string;
  khqrAccountNumber: string;
  hoursEn: string;
  hoursKm: string;
}

export interface Category {
  id: string;
  slug: string;
  nameEn: string;
  nameKm: string;
  descriptionEn: string;
  descriptionKm: string;
  iconKey: string;
  sortOrder: number;
}

export interface ProductVariant {
  id: string;
  label: string;
  colorHex?: string;
  stockDelta?: number;
}

export interface Product {
  id: string;
  sku: string;
  slug: string;
  nameEn: string;
  nameKm: string;
  descriptionEn: string;
  descriptionKm: string;
  categoryId: string;
  priceUSD: number;
  compareAtPriceUSD: number | null;
  stock: number;
  lowStockThreshold: number;
  imageUrl: string;
  illustrationKey?: string;
  gallery: string[];
  variants: ProductVariant[];
  featured: boolean;
  isNewArrival: boolean;
  isSpecialOffer: boolean;
  active: boolean;
  soldCount: number;
  rating: number;
  reviewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  role: UserRole;
  province: string;
  address: string;
  wishlist: string[];
  createdAt: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
  variantLabel?: string;
}

export interface OrderItem {
  productId: string;
  sku: string;
  nameEn: string;
  nameKm: string;
  imageUrl: string;
  illustrationKey?: string;
  variantLabel?: string;
  unitPriceUSD: number;
  quantity: number;
  lineTotalUSD: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  province: string;
  address: string;
  notes: string;
  paymentMethod: PaymentMethod;
  paymentStatus: 'unpaid' | 'pending_verification' | 'paid';
  status: OrderStatus;
  items: OrderItem[];
  subtotalUSD: number;
  shippingUSD: number;
  totalUSD: number;
  exchangeRateKHR: number;
  totalKHR: number;
  createdAt: string;
  updatedAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'read' | 'resolved';
  createdAt: string;
}

export interface DashboardData {
  kpis: {
    totalRevenueUSD: number;
    todayOrders: number;
    pendingOrders: number;
    totalProducts: number;
    lowStockCount: number;
    totalCustomers: number;
  };
  revenueSeries: Array<{
    date: string;
    label: string;
    revenueUSD: number;
    orders: number;
  }>;
  categorySeries: Array<{
    nameEn: string;
    nameKm: string;
    revenueUSD: number;
    units: number;
  }>;
  recentOrders: Order[];
  lowStockProducts: Product[];
}

export type AppView =
  | 'home'
  | 'shop'
  | 'categories'
  | 'offers'
  | 'new-arrivals'
  | 'contact'
  | 'product'
  | 'checkout'
  | 'account'
  | 'wishlist'
  | 'admin';

export const CAMBODIA_PROVINCES = [
  { en: 'Phnom Penh', km: 'រាជធានីភ្នំពេញ', isCapital: true },
  { en: 'Siem Reap', km: 'សៀមរាប', isCapital: false },
  { en: 'Battambang', km: 'បាត់ដំបង', isCapital: false },
  { en: 'Preah Sihanouk', km: 'ព្រះសីហនុ', isCapital: false },
  { en: 'Kampong Cham', km: 'កំពង់ចាម', isCapital: false },
  { en: 'Kandal', km: 'កណ្តាល', isCapital: false },
  { en: 'Kampot', km: 'កំពត', isCapital: false },
  { en: 'Kep', km: 'កែប', isCapital: false },
  { en: 'Takeo', km: 'តាកែវ', isCapital: false },
  { en: 'Banteay Meanchey', km: 'បន្ទាយមានជ័យ', isCapital: false },
  { en: 'Kampong Speu', km: 'កំពង់ស្ពឺ', isCapital: false },
  { en: 'Kampong Thom', km: 'កំពង់ធំ', isCapital: false },
  { en: 'Prey Veng', km: 'ព្រៃវែង', isCapital: false },
  { en: 'Svay Rieng', km: 'ស្វាយរៀង', isCapital: false },
  { en: 'Pursat', km: 'ពោធិ៍សាត់', isCapital: false },
  { en: 'Koh Kong', km: 'កោះកុង', isCapital: false },
  { en: 'Kratie', km: 'ក្រចេះ', isCapital: false },
  { en: 'Mondulkiri', km: 'មណ្ឌលគិរី', isCapital: false },
  { en: 'Ratanakiri', km: 'រតនគិរី', isCapital: false },
  { en: 'Tbong Khmum', km: 'ត្បូងឃ្មុំ', isCapital: false },
];
