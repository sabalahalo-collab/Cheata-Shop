import 'dotenv/config';
import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(__dirname, 'data');
const UPLOAD_DIR = path.resolve(DATA_DIR, 'uploads');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const ENV_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@cheatashop.com.kh').trim().toLowerCase();
const ENV_ADMIN_PASSCODE = (process.env.ADMIN_PASSCODE || '').trim();

const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

interface StoredUser {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  role: 'customer' | 'admin';
  passwordHash: string;
  province: string;
  address: string;
  wishlist: string[];
  createdAt: string;
}

interface StoredSettings {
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

interface StoredCategory {
  id: string;
  slug: string;
  nameEn: string;
  nameKm: string;
  descriptionEn: string;
  descriptionKm: string;
  iconKey: string;
  sortOrder: number;
}

interface StoredProduct {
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
  variants: Array<{ id: string; label: string; colorHex?: string }>;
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

interface StoredOrder {
  id: string;
  orderNumber: string;
  userId: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  province: string;
  address: string;
  notes: string;
  paymentMethod: 'cod' | 'khqr' | 'bank_transfer';
  paymentStatus: 'unpaid' | 'pending_verification' | 'paid';
  status: 'pending' | 'confirmed' | 'packing' | 'shipping' | 'delivered' | 'cancelled';
  items: Array<{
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
  }>;
  subtotalUSD: number;
  shippingUSD: number;
  totalUSD: number;
  exchangeRateKHR: number;
  totalKHR: number;
  createdAt: string;
  updatedAt: string;
}

interface StoredMessage {
  id: string;
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'read' | 'resolved';
  createdAt: string;
}

interface StoreData {
  settings: StoredSettings;
  categories: StoredCategory[];
  products: StoredProduct[];
  users: StoredUser[];
  orders: StoredOrder[];
  messages: StoredMessage[];
}

interface AuthSession {
  userId: string;
  role: 'customer' | 'admin';
  email: string;
  isEnvAdmin?: boolean;
}

// ============================================================
// Seed Data (Initial Catalog & Settings — No Plaintext Secrets)
// ============================================================

function createSeedData(): StoreData {
  const now = new Date();
  const daysAgo = (n: number) => new Date(now.getTime() - n * 86400000).toISOString();

  const categories: StoredCategory[] = [
    {
      id: 'cat-audio',
      slug: 'electronics-audio',
      nameEn: 'Electronics & Audio',
      nameKm: 'អេឡិចត្រូនិក និងសំឡេង',
      descriptionEn: 'Wireless headphones, wearables, and desk gear.',
      descriptionKm: 'កាសឥតខ្សែ នាឡិកាឆ្លាតវៃ និងឧបករណ៍ប្រើប្រាស់ប្រចាំថ្ងៃ។',
      iconKey: 'headphones',
      sortOrder: 1,
    },
    {
      id: 'cat-skincare',
      slug: 'beauty-skincare',
      nameEn: 'Beauty & Skincare',
      nameKm: 'សម្រស់ និងថែរក្សាស្បែក',
      descriptionEn: 'Botanical serums and daily hydration essentials.',
      descriptionKm: 'សេរ៉ូមធម្មជាតិ និងផលិតផលថែរក្សាស្បែកប្រចាំថ្ងៃ។',
      iconKey: 'droplet',
      sortOrder: 2,
    },
    {
      id: 'cat-bags',
      slug: 'bags-travel',
      nameEn: 'Bags & Travel',
      nameKm: 'កាបូប និងការធ្វើដំណើរ',
      descriptionEn: 'Commuter backpacks and durable everyday totes.',
      descriptionKm: 'កាតាបស្ពាយ និងកាបូបធ្វើដំណើរធន់មាំ។',
      iconKey: 'briefcase',
      sortOrder: 3,
    },
    {
      id: 'cat-home',
      slug: 'home-kitchen',
      nameEn: 'Home & Kitchen',
      nameKm: 'ផ្ទះបាយ និងរបស់ប្រើក្នុងផ្ទះ',
      descriptionEn: 'Minimalist drinkware, lamps, and coffee tools.',
      descriptionKm: 'កែវទឹក ចង្កៀង និងសម្ភារៈឆុងកាហ្វេទំនើប។',
      iconKey: 'coffee',
      sortOrder: 4,
    },
    {
      id: 'cat-accessories',
      slug: 'accessories',
      nameEn: 'Accessories',
      nameKm: 'គ្រឿងតុបតែង និងកាបូបលុយ',
      descriptionEn: 'Wallets, organizers, and refined personal gear.',
      descriptionKm: 'កាបូបលុយ និងសម្ភារៈផ្ទាល់ខ្លួនគុណភាពខ្ពស់។',
      iconKey: 'watch',
      sortOrder: 5,
    },
  ];

  const products: StoredProduct[] = [
    {
      id: 'prd-01',
      sku: 'TH-AUD-101',
      slug: 'aura-wireless-headphones',
      nameEn: 'Aura Wireless Over-Ear Headphones',
      nameKm: 'កាសឥតខ្សែ Aura Wireless',
      descriptionEn:
        'Matte charcoal acoustic headphones with brushed aluminum hinges, active noise reduction, and 38-hour battery life tailored for commutes and studio work.',
      descriptionKm:
        'កាសឥតខ្សែពណ៌ខ្មៅគ្រើម រចនាឡើងជាមួយអាលុយមីញ៉ូមរឹងមាំ មុខងារកាត់បន្ថយសំឡេងរំខាន និងថ្មកាន់បាន ៣៨ ម៉ោង សម្រាប់ការងារ និងការធ្វើដំណើរ។',
      categoryId: 'cat-audio',
      priceUSD: 89.0,
      compareAtPriceUSD: 119.0,
      stock: 24,
      lowStockThreshold: 6,
      imageUrl: '/src/assets/images/prod_headphones_matte_1798361752992.jpg',
      gallery: ['/src/assets/images/prod_headphones_matte_1798361752992.jpg'],
      variants: [
        { id: 'v1', label: 'Matte Charcoal', colorHex: '#27272A' },
        { id: 'v2', label: 'Warm Silver', colorHex: '#CBD5E1' },
      ],
      featured: true,
      isNewArrival: true,
      isSpecialOffer: true,
      active: true,
      soldCount: 84,
      rating: 4.9,
      reviewCount: 42,
      createdAt: daysAgo(12),
      updatedAt: daysAgo(1),
    },
    {
      id: 'prd-02',
      sku: 'TH-WTC-204',
      slug: 'nord-minimal-smartwatch',
      nameEn: 'Nord Minimal Titanium Smartwatch',
      nameKm: 'នាឡិកាឆ្លាតវៃ Nord Titanium',
      descriptionEn:
        'Featherlight matte titanium case with breathable woven strap, sapphire glass, health tracking, Khmer & English notification support, and 7-day battery.',
      descriptionKm:
        'តួទីតាញ៉ូមទម្ងន់ស្រាល ខ្សែកំណាត់ខ្យល់ចេញចូលល្អ កញ្ចក់ធន់ឆ្កូត តាមដានសុខភាព គាំទ្រសារភាសាខ្មែរ និងអង់គ្លេស និងថ្មកាន់បាន ៧ ថ្ងៃ។',
      categoryId: 'cat-audio',
      priceUSD: 129.0,
      compareAtPriceUSD: 155.0,
      stock: 18,
      lowStockThreshold: 5,
      imageUrl: '/src/assets/images/prod_smartwatch_minimal_1798361753164.jpg',
      gallery: ['/src/assets/images/prod_smartwatch_minimal_1798361753164.jpg'],
      variants: [
        { id: 'v1', label: 'Obsidian 44mm', colorHex: '#18181B' },
        { id: 'v2', label: 'Graphite 40mm', colorHex: '#475569' },
      ],
      featured: true,
      isNewArrival: true,
      isSpecialOffer: true,
      active: true,
      soldCount: 61,
      rating: 4.8,
      reviewCount: 31,
      createdAt: daysAgo(9),
      updatedAt: daysAgo(1),
    },
    {
      id: 'prd-03',
      sku: 'TH-SKN-302',
      slug: 'botanical-hydra-serum-set',
      nameEn: 'Botanical Hydra Serum & Cream Set',
      nameKm: 'ឈុតសេរ៉ូម និងក្រែមផ្តល់សំណើមធម្មជាតិ',
      descriptionEn:
        'Gentle daily hydration duo formulated for tropical climates. Lightweight amber glass vitamin serum paired with a soothing ceramic-jar barrier cream.',
      descriptionKm:
        'ឈុតថែរក្សាស្បែកប្រចាំថ្ងៃ ស័ក្តិសមសម្រាប់អាកាសធាតុកម្ពុជា។ សេរ៉ូមវីតាមីនស្រាលស្រួលជ្រាប រួមជាមួយក្រែមផ្តល់សំណើមជួយថែរក្សាស្បែកឱ្យទន់រលោង។',
      categoryId: 'cat-skincare',
      priceUSD: 38.0,
      compareAtPriceUSD: 46.0,
      stock: 36,
      lowStockThreshold: 8,
      imageUrl: '/src/assets/images/prod_skincare_serum_1798361759141.jpg',
      gallery: ['/src/assets/images/prod_skincare_serum_1798361759141.jpg'],
      variants: [
        { id: 'v1', label: 'Full Set (30ml + 50g)' },
        { id: 'v2', label: 'Travel Duo (15ml + 25g)' },
      ],
      featured: true,
      isNewArrival: false,
      isSpecialOffer: true,
      active: true,
      soldCount: 118,
      rating: 4.9,
      reviewCount: 59,
      createdAt: daysAgo(20),
      updatedAt: daysAgo(2),
    },
    {
      id: 'prd-04',
      sku: 'TH-BAG-405',
      slug: 'metro-waxed-canvas-backpack',
      nameEn: 'Metro Waxed Canvas Backpack',
      nameKm: 'កាតាបស្ពាយ Metro Canvas ធន់ទឹក',
      descriptionEn:
        'Structured weather-resistant charcoal canvas commuter pack with padded 16-inch laptop sleeve, full-grain leather zipper pulls, and ergonomic shoulder straps.',
      descriptionKm:
        'កាតាបស្ពាយក្រណាត់ក្រាស់ធន់ទឹក មានថតការពារកុំព្យូទ័រយួរដៃ ១៦ អ៊ីញ រចនាបែបទំនើប ស្រាល និងផាសុកភាពសម្រាប់ការធ្វើដំណើរ។',
      categoryId: 'cat-bags',
      priceUSD: 64.0,
      compareAtPriceUSD: null,
      stock: 15,
      lowStockThreshold: 5,
      imageUrl: '/src/assets/images/prod_canvas_backpack_1798361770517.jpg',
      gallery: ['/src/assets/images/prod_canvas_backpack_1798361770517.jpg'],
      variants: [
        { id: 'v1', label: 'Charcoal 18L', colorHex: '#334155' },
        { id: 'v2', label: 'Slate Gray 22L', colorHex: '#64748B' },
      ],
      featured: true,
      isNewArrival: true,
      isSpecialOffer: false,
      active: true,
      soldCount: 47,
      rating: 4.8,
      reviewCount: 24,
      createdAt: daysAgo(6),
      updatedAt: daysAgo(1),
    },
    {
      id: 'prd-05',
      sku: 'TH-KTC-501',
      slug: 'atelier-pour-over-coffee-set',
      nameEn: 'Atelier Kettle & Insulated Tumbler Set',
      nameKm: 'ឈុតកំសៀវឆុងកាហ្វេ និងកែវរក្សាកម្ដៅ',
      descriptionEn:
        'Precision brushed-steel gooseneck kettle with walnut handle paired with a double-wall matte black ceramic-lined tumbler that keeps coffee hot for 6 hours.',
      descriptionKm:
        'កំសៀវដែកអ៊ីណុកដៃកាន់ឈើសម្រាប់ឆុងកាហ្វេ រួមជាមួយកែវរក្សាកម្ដៅពីរជាន់ពណ៌ខ្មៅ អាចរក្សាកម្ដៅបានរហូតដល់ ៦ ម៉ោង។',
      categoryId: 'cat-home',
      priceUSD: 52.0,
      compareAtPriceUSD: 68.0,
      stock: 22,
      lowStockThreshold: 6,
      imageUrl: '/src/assets/images/prod_espresso_tumbler_1798361764562.jpg',
      gallery: ['/src/assets/images/prod_espresso_tumbler_1798361764562.jpg'],
      variants: [
        { id: 'v1', label: 'Kettle + Tumbler Set' },
        { id: 'v2', label: 'Tumbler Only (350ml)' },
      ],
      featured: true,
      isNewArrival: false,
      isSpecialOffer: true,
      active: true,
      soldCount: 73,
      rating: 4.9,
      reviewCount: 38,
      createdAt: daysAgo(15),
      updatedAt: daysAgo(2),
    },
    {
      id: 'prd-06',
      sku: 'TH-HOM-608',
      slug: 'halo-desk-architect-lamp',
      nameEn: 'Halo Dimmable LED Desk Lamp',
      nameKm: 'ចង្កៀងលើតុ LED Halo ប្ដូរពន្លឺបាន',
      descriptionEn:
        'Eye-comfort architectural desk lamp with warm-to-daylight stepless dimming, anodized aluminum arm, and integrated USB-C phone charging port.',
      descriptionKm:
        'ចង្កៀងលើតុការពារភ្នែក អាចសារ៉េកម្រិតពន្លឺបាន ដងអាលុយមីញ៉ូមរឹងមាំ និងមានរន្ធសាកថ្ម USB-C សម្រាប់ទូរស័ព្ទ។',
      categoryId: 'cat-home',
      priceUSD: 42.0,
      compareAtPriceUSD: null,
      stock: 4,
      lowStockThreshold: 5,
      imageUrl: '',
      illustrationKey: 'lamp',
      gallery: [],
      variants: [
        { id: 'v1', label: 'Matte Black', colorHex: '#111827' },
        { id: 'v2', label: 'Stone White', colorHex: '#E2E8F0' },
      ],
      featured: true,
      isNewArrival: true,
      isSpecialOffer: false,
      active: true,
      soldCount: 39,
      rating: 4.7,
      reviewCount: 19,
      createdAt: daysAgo(4),
      updatedAt: daysAgo(1),
    },
    {
      id: 'prd-07',
      sku: 'TH-ACC-702',
      slug: 'slim-rfid-leather-wallet',
      nameEn: 'Slim RFID Full-Grain Wallet',
      nameKm: 'កាបូបលុយស្បែកស្តើង RFID',
      descriptionEn:
        'Pocket-slim stitched wallet crafted to hold 8 cards, USD & KHR bills neatly flat, with built-in RFID shielding.',
      descriptionKm:
        'កាបូបលុយស្បែកស្តើងស្អាត អាចដាក់កាតបាន ៨ សន្លឹក និងក្រដាសប្រាក់ដុល្លារ ឬរៀលបានយ៉ាងមានរបៀប ជាមួយស្រទាប់ការពារ RFID។',
      categoryId: 'cat-accessories',
      priceUSD: 24.0,
      compareAtPriceUSD: 30.0,
      stock: 41,
      lowStockThreshold: 10,
      imageUrl: '',
      illustrationKey: 'wallet',
      gallery: [],
      variants: [
        { id: 'v1', label: 'Espresso Brown', colorHex: '#451A03' },
        { id: 'v2', label: 'Classic Black', colorHex: '#0F172A' },
      ],
      featured: false,
      isNewArrival: false,
      isSpecialOffer: true,
      active: true,
      soldCount: 95,
      rating: 4.8,
      reviewCount: 44,
      createdAt: daysAgo(25),
      updatedAt: daysAgo(3),
    },
    {
      id: 'prd-08',
      sku: 'TH-AUD-115',
      slug: 'pulse-compact-speaker',
      nameEn: 'Pulse Compact Bluetooth Speaker',
      nameKm: 'បាស់ប៊្លូធូស Pulse តូចស្រាល',
      descriptionEn:
        'Room-filling warm acoustic audio wrapped in woven acoustic fabric. IPX5 splash-resistant for weekend trips to Kampot or Kep.',
      descriptionKm:
        'ឧបករណ៍បំពងសំឡេងតូចស្រាល សំឡេងច្បាស់ធ្ងន់ល្អ ធន់ទឹកសាច IPX5 ងាយស្រួលយកតាមខ្លួនពេលទៅកម្សាន្ត។',
      categoryId: 'cat-audio',
      priceUSD: 48.0,
      compareAtPriceUSD: null,
      stock: 3,
      lowStockThreshold: 5,
      imageUrl: '',
      illustrationKey: 'speaker',
      gallery: [],
      variants: [
        { id: 'v1', label: 'Sandstone', colorHex: '#D6D3D1' },
        { id: 'v2', label: 'Charcoal', colorHex: '#27272A' },
      ],
      featured: false,
      isNewArrival: true,
      isSpecialOffer: false,
      active: true,
      soldCount: 52,
      rating: 4.8,
      reviewCount: 27,
      createdAt: daysAgo(5),
      updatedAt: daysAgo(1),
    },
  ];

  const orders: StoredOrder[] = [
    {
      id: 'ord-seed-1',
      orderNumber: 'TH-20261224-1001',
      userId: null,
      customerName: 'Sokha Chan',
      customerPhone: '012 456 789',
      customerEmail: 'sokha@example.com',
      province: 'Phnom Penh',
      address: 'No. 28, Street 310, Boeung Keng Kang 1',
      notes: 'Call before delivery',
      paymentMethod: 'khqr',
      paymentStatus: 'paid',
      status: 'delivered',
      items: [
        {
          productId: 'prd-01',
          sku: 'TH-AUD-101',
          nameEn: 'Aura Wireless Over-Ear Headphones',
          nameKm: 'កាសឥតខ្សែ Aura Wireless',
          imageUrl: '/src/assets/images/prod_headphones_matte_1798361752992.jpg',
          variantLabel: 'Matte Charcoal',
          unitPriceUSD: 89,
          quantity: 1,
          lineTotalUSD: 89,
        },
        {
          productId: 'prd-03',
          sku: 'TH-SKN-302',
          nameEn: 'Botanical Hydra Serum & Cream Set',
          nameKm: 'ឈុតសេរ៉ូម និងក្រែមផ្តល់សំណើមធម្មជាតិ',
          imageUrl: '/src/assets/images/prod_skincare_serum_1798361759141.jpg',
          variantLabel: 'Full Set (30ml + 50g)',
          unitPriceUSD: 38,
          quantity: 1,
          lineTotalUSD: 38,
        },
      ],
      subtotalUSD: 127,
      shippingUSD: 0,
      totalUSD: 127,
      exchangeRateKHR: 4100,
      totalKHR: 520700,
      createdAt: daysAgo(5),
      updatedAt: daysAgo(3),
    },
    {
      id: 'ord-seed-2',
      orderNumber: 'TH-20261225-1002',
      userId: null,
      customerName: 'Dara Pich',
      customerPhone: '096 812 340',
      customerEmail: 'dara@example.com',
      province: 'Siem Reap',
      address: 'Wat Bo Road, Sala Kamreuk',
      notes: 'Send via Virak Buntham',
      paymentMethod: 'bank_transfer',
      paymentStatus: 'paid',
      status: 'delivered',
      items: [
        {
          productId: 'prd-02',
          sku: 'TH-WTC-204',
          nameEn: 'Nord Minimal Titanium Smartwatch',
          nameKm: 'នាឡិកាឆ្លាតវៃ Nord Titanium',
          imageUrl: '/src/assets/images/prod_smartwatch_minimal_1798361753164.jpg',
          variantLabel: 'Obsidian 44mm',
          unitPriceUSD: 129,
          quantity: 1,
          lineTotalUSD: 129,
        },
      ],
      subtotalUSD: 129,
      shippingUSD: 0,
      totalUSD: 129,
      exchangeRateKHR: 4100,
      totalKHR: 528900,
      createdAt: daysAgo(3),
      updatedAt: daysAgo(1),
    },
    {
      id: 'ord-seed-3',
      orderNumber: 'TH-20261226-1003',
      userId: null,
      customerName: 'Sreymom Keo',
      customerPhone: '077 230 911',
      customerEmail: 'sreymom@example.com',
      province: 'Phnom Penh',
      address: 'No. 14, Street 2004, Sen Sok',
      notes: '',
      paymentMethod: 'cod',
      paymentStatus: 'unpaid',
      status: 'shipping',
      items: [
        {
          productId: 'prd-05',
          sku: 'TH-KTC-501',
          nameEn: 'Atelier Kettle & Insulated Tumbler Set',
          nameKm: 'ឈុតកំសៀវឆុងកាហ្វេ និងកែវរក្សាកម្ដៅ',
          imageUrl: '/src/assets/images/prod_espresso_tumbler_1798361764562.jpg',
          variantLabel: 'Kettle + Tumbler Set',
          unitPriceUSD: 52,
          quantity: 1,
          lineTotalUSD: 52,
        },
        {
          productId: 'prd-07',
          sku: 'TH-ACC-702',
          nameEn: 'Slim RFID Full-Grain Wallet',
          nameKm: 'កាបូបលុយស្បែកស្តើង RFID',
          imageUrl: '',
          illustrationKey: 'wallet',
          variantLabel: 'Espresso Brown',
          unitPriceUSD: 24,
          quantity: 1,
          lineTotalUSD: 24,
        },
      ],
      subtotalUSD: 76,
      shippingUSD: 0,
      totalUSD: 76,
      exchangeRateKHR: 4100,
      totalKHR: 311600,
      createdAt: daysAgo(2),
      updatedAt: daysAgo(1),
    },
    {
      id: 'ord-seed-4',
      orderNumber: 'TH-20261227-1004',
      userId: null,
      customerName: 'Vannak Heng',
      customerPhone: '015 998 402',
      customerEmail: 'vannak@example.com',
      province: 'Battambang',
      address: 'Road 3, Svay Por',
      notes: 'Afternoon delivery preferred',
      paymentMethod: 'khqr',
      paymentStatus: 'pending_verification',
      status: 'pending',
      items: [
        {
          productId: 'prd-04',
          sku: 'TH-BAG-405',
          nameEn: 'Metro Waxed Canvas Backpack',
          nameKm: 'កាតាបស្ពាយ Metro Canvas ធន់ទឹក',
          imageUrl: '/src/assets/images/prod_canvas_backpack_1798361770517.jpg',
          variantLabel: 'Charcoal 18L',
          unitPriceUSD: 64,
          quantity: 1,
          lineTotalUSD: 64,
        },
      ],
      subtotalUSD: 64,
      shippingUSD: 2.5,
      totalUSD: 66.5,
      exchangeRateKHR: 4100,
      totalKHR: 272650,
      createdAt: daysAgo(0),
      updatedAt: daysAgo(0),
    },
  ];

  const messages: StoredMessage[] = [
    {
      id: 'msg-1',
      name: 'Bopha Meas',
      phone: '011 554 210',
      email: 'bopha@example.com',
      subject: 'Province Delivery Time',
      message: 'How long does shipping take to Kampot by Virak Buntham?',
      status: 'new',
      createdAt: daysAgo(1),
    },
  ];

  return {
    settings: {
      shopName: 'CHEATA SHOP',
      shopNameKm: 'CHEATA SHOP',
      taglineEn: 'Thoughtfully curated everyday essentials delivered across Cambodia.',
      taglineKm: 'ទំនិញគុណភាពសម្រាប់ជីវិតប្រចាំថ្ងៃ ដឹកជញ្ជូនទូទាំងប្រទេសកម្ពុជា។',
      logoText: 'CHEATA SHOP',
      logoUrl: '',
      primaryColor: '#FF6B00',
      secondaryColor: '#111827',
      backgroundColor: '#F8FAFC',
      exchangeRateKHR: 4100,
      phone: '+855 12 889 900',
      email: 'hello@cheatashop.com.kh',
      addressEn: 'No. 42, Street 271, Toul Tom Poung, Phnom Penh, Cambodia',
      addressKm: 'ផ្ទះលេខ ៤២ ផ្លូវ ២៧១ សង្កាត់ទួលទំពូង រាជធានីភ្នំពេញ កម្ពុជា',
      telegramUrl: 'https://t.me/cheatashop_kh',
      facebookUrl: 'https://facebook.com/cheatashopkh',
      announcementEn: 'Free delivery across Cambodia on orders over $75 · Cash on Delivery & KHQR accepted',
      announcementKm: 'ដឹកជញ្ជូនឥតគិតថ្លៃទូទាំងកម្ពុជាសម្រាប់ការបញ្ជាទិញលើស $75 · ទទួលទូទាត់ COD និង KHQR',
      shippingPhnomPenh: 1.5,
      shippingProvince: 2.5,
      freeShippingThreshold: 75,
      khqrBankName: 'ABA Bank (KHQR)',
      khqrAccountName: 'CHEATA SHOP CO., LTD',
      khqrAccountNumber: '000 123 456',
      hoursEn: 'Daily, 8:00 AM – 8:00 PM (ICT)',
      hoursKm: 'រៀងរាល់ថ្ងៃ ម៉ោង ៨:០០ ព្រឹក – ៨:០០ យប់',
    },
    categories,
    products,
    users: [],
    orders,
    messages,
  };
}

function ensureDirs() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

function loadStore(): StoreData {
  ensureDirs();
  if (!fs.existsSync(STORE_PATH)) {
    const seed = createSeedData();
    saveStore(seed);
    return seed;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    return JSON.parse(raw) as StoreData;
  } catch {
    const seed = createSeedData();
    saveStore(seed);
    return seed;
  }
}

function saveStore(data: StoreData) {
  ensureDirs();
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

let store: StoreData = loadStore();

// ============================================================
// Security & Validation Helpers
// ============================================================

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const keyBuf = Buffer.from(keyHex, 'hex');
    const derived = crypto.scryptSync(password, salt, 64);
    if (keyBuf.length !== derived.length) return false;
    return crypto.timingSafeEqual(keyBuf, derived);
  } catch {
    return false;
  }
}

function safeCompareStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signToken(session: AuthSession): string {
  const payload = Buffer.from(
    JSON.stringify({ ...session, exp: Date.now() + TOKEN_TTL_MS }),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): AuthSession | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  if (!safeCompareStrings(sig, expected)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as AuthSession & {
      exp?: number;
    };
    if (!decoded.exp || decoded.exp < Date.now()) return null;
    if (!decoded.userId || !decoded.role || !decoded.email) return null;
    return {
      userId: decoded.userId,
      role: decoded.role,
      email: decoded.email,
      isEnvAdmin: Boolean(decoded.isEnvAdmin),
    };
  } catch {
    return null;
  }
}

function sanitizeUser(user: StoredUser) {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    phone: user.phone,
    role: user.role,
    province: user.province,
    address: user.address,
    wishlist: user.wishlist,
    createdAt: user.createdAt,
  };
}

function cleanStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function cleanSafeUrl(val: unknown, maxLen = 500): string {
  const s = cleanStr(val, maxLen);
  if (!s) return '';
  if (s.startsWith('/src/assets/') || s.startsWith('/api/uploads/')) return s;
  try {
    const u = new URL(s);
    if (u.protocol === 'https:' || u.protocol === 'http:') return u.toString();
  } catch {
    return '';
  }
  return '';
}

function cleanColor(val: unknown, fallback: string): string {
  const s = cleanStr(val, 20);
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s : fallback;
}

function slugify(val: string): string {
  return val
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function getAuthSession(req: express.Request): AuthSession | null {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  return verifyToken(header.slice(7).trim());
}

function requireAuth(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  const session = getAuthSession(req);
  if (!session) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  (req as express.Request & { auth?: AuthSession }).auth = session;
  next();
}

function requireAdmin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  const session = getAuthSession(req);
  if (!session) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  if (session.role !== 'admin') {
    res.status(403).json({ error: 'Admin access required' });
    return;
  }
  (req as express.Request & { auth?: AuthSession }).auth = session;
  next();
}

function hasClaimedAdmin(): boolean {
  return store.users.some((u) => u.role === 'admin');
}

function formatPhnomPenhDateKey(iso: string): string {
  const d = new Date(iso);
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Phnom_Penh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

function generateOrderNumber(): string {
  const d = formatPhnomPenhDateKey(new Date().toISOString()).replace(/-/g, '');
  const seq = String(store.orders.length + 1001).padStart(4, '0');
  const rand = crypto.randomInt(10, 99);
  return `TH-${d}-${seq}${rand}`;
}

function calculateShippingUSD(province: string, subtotalUSD: number): number {
  if (subtotalUSD >= store.settings.freeShippingThreshold) return 0;
  return province === 'Phnom Penh'
    ? store.settings.shippingPhnomPenh
    : store.settings.shippingProvince;
}

function computeMagicMime(buffer: Buffer): { mime: string; ext: string } | null {
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { mime: 'image/png', ext: '.png' };
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: 'image/jpeg', ext: '.jpg' };
  }
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return { mime: 'image/webp', ext: '.webp' };
  }
  return null;
}

// ============================================================
// Express App Setup
// ============================================================

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '6mb' }));

// Security headers for API responses
app.use('/api', (_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  next();
});

// Safe uploaded image serving
app.get('/api/uploads/:filename', (req, res) => {
  const filename = req.params.filename;
  if (!/^[a-f0-9-]{36}\.(png|jpg|webp)$/.test(filename)) {
    res.status(400).json({ error: 'Invalid filename' });
    return;
  }
  const resolved = path.resolve(UPLOAD_DIR, filename);
  if (!resolved.startsWith(UPLOAD_DIR + path.sep)) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }
  if (!fs.existsSync(resolved)) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.sendFile(resolved);
});

// ============================================================
// Auth Routes
// ============================================================

app.get('/api/auth/status', (_req, res) => {
  res.json({
    adminConfigured: Boolean(ENV_ADMIN_PASSCODE) || hasClaimedAdmin(),
    envOverride: Boolean(ENV_ADMIN_PASSCODE),
    adminEmailHint: ENV_ADMIN_PASSCODE ? ENV_ADMIN_EMAIL : undefined,
  });
});

app.post('/api/auth/claim-admin', (req, res) => {
  if (ENV_ADMIN_PASSCODE) {
    res.status(409).json({ error: 'Admin account is already configured by environment secrets.' });
    return;
  }
  if (hasClaimedAdmin()) {
    res.status(409).json({ error: 'Admin account has already been claimed. Please sign in.' });
    return;
  }

  const email = cleanStr(req.body?.email, 120).toLowerCase();
  const fullName = cleanStr(req.body?.fullName, 100);
  const phone = cleanStr(req.body?.phone, 30);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (fullName.length < 2) {
    res.status(400).json({ error: 'Please enter your full name.' });
    return;
  }
  if (password.length < 8 || password.length > 128) {
    res.status(400).json({ error: 'Password must be at least 8 characters.' });
    return;
  }
  if (store.users.some((u) => u.email === email)) {
    res.status(409).json({ error: 'That email is already registered.' });
    return;
  }

  const user: StoredUser = {
    id: `usr-${crypto.randomUUID()}`,
    email,
    fullName,
    phone,
    role: 'admin',
    passwordHash: hashPassword(password),
    province: 'Phnom Penh',
    address: '',
    wishlist: [],
    createdAt: new Date().toISOString(),
  };

  store.users.push(user);
  saveStore(store);

  const token = signToken({ userId: user.id, role: user.role, email: user.email });
  res.status(201).json({ token, user: sanitizeUser(user) });
});

app.post('/api/auth/register', (req, res) => {
  const email = cleanStr(req.body?.email, 120).toLowerCase();
  const fullName = cleanStr(req.body?.fullName, 100);
  const phone = cleanStr(req.body?.phone, 30);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (fullName.length < 2) {
    res.status(400).json({ error: 'Please enter your full name.' });
    return;
  }
  if (password.length < 6 || password.length > 128) {
    res.status(400).json({ error: 'Password must be at least 6 characters.' });
    return;
  }
  if (email === ENV_ADMIN_EMAIL && ENV_ADMIN_PASSCODE) {
    res.status(409).json({ error: 'This email is reserved.' });
    return;
  }
  if (store.users.some((u) => u.email === email)) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const user: StoredUser = {
    id: `usr-${crypto.randomUUID()}`,
    email,
    fullName,
    phone,
    role: 'customer',
    passwordHash: hashPassword(password),
    province: 'Phnom Penh',
    address: '',
    wishlist: [],
    createdAt: new Date().toISOString(),
  };

  store.users.push(user);
  saveStore(store);

  const token = signToken({ userId: user.id, role: user.role, email: user.email });
  res.status(201).json({ token, user: sanitizeUser(user) });
});

app.post('/api/auth/login', (req, res) => {
  const email = cleanStr(req.body?.email, 120).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  // Env-configured admin passcode always takes precedence
  if (ENV_ADMIN_PASSCODE && email === ENV_ADMIN_EMAIL && safeCompareStrings(password, ENV_ADMIN_PASSCODE)) {
    const token = signToken({
      userId: 'env-admin',
      role: 'admin',
      email: ENV_ADMIN_EMAIL,
      isEnvAdmin: true,
    });
    res.json({
      token,
      user: {
        id: 'env-admin',
        email: ENV_ADMIN_EMAIL,
        fullName: 'Store Administrator',
        phone: store.settings.phone,
        role: 'admin',
        province: 'Phnom Penh',
        address: store.settings.addressEn,
        wishlist: [],
        createdAt: new Date().toISOString(),
      },
    });
    return;
  }

  const user = store.users.find((u) => u.email === email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const token = signToken({ userId: user.id, role: user.role, email: user.email });
  res.json({ token, user: sanitizeUser(user) });
});

app.post('/api/auth/logout', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const auth = (req as express.Request & { auth: AuthSession }).auth;
  if (auth.isEnvAdmin) {
    res.json({
      user: {
        id: 'env-admin',
        email: ENV_ADMIN_EMAIL,
        fullName: 'Store Administrator',
        phone: store.settings.phone,
        role: 'admin',
        province: 'Phnom Penh',
        address: store.settings.addressEn,
        wishlist: [],
        createdAt: new Date().toISOString(),
      },
    });
    return;
  }
  const user = store.users.find((u) => u.id === auth.userId);
  if (!user) {
    res.status(401).json({ error: 'Account not found.' });
    return;
  }
  res.json({ user: sanitizeUser(user) });
});

// ============================================================
// Public Storefront Routes
// ============================================================

app.get('/api/store/settings', (_req, res) => {
  res.json({ settings: store.settings });
});

app.get('/api/categories', (_req, res) => {
  const sorted = [...store.categories].sort((a, b) => a.sortOrder - b.sortOrder);
  const withCounts = sorted.map((cat) => ({
    ...cat,
    productCount: store.products.filter((p) => p.active && p.categoryId === cat.id).length,
  }));
  res.json({ categories: withCounts });
});

app.get('/api/products', (req, res) => {
  const q = cleanStr(req.query.q, 80).toLowerCase();
  const category = cleanStr(req.query.category, 60);
  const filter = cleanStr(req.query.filter, 30);
  const sort = cleanStr(req.query.sort, 30);
  const includeInactive = req.query.includeInactive === 'true' && getAuthSession(req)?.role === 'admin';

  let list = store.products.filter((p) => (includeInactive ? true : p.active));

  if (q) {
    list = list.filter(
      (p) =>
        p.nameEn.toLowerCase().includes(q) ||
        p.nameKm.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.descriptionEn.toLowerCase().includes(q) ||
        p.descriptionKm.toLowerCase().includes(q)
    );
  }
  if (category && category !== 'all') {
    const matchedCat = store.categories.find((c) => c.id === category || c.slug === category);
    if (matchedCat) {
      list = list.filter((p) => p.categoryId === matchedCat.id);
    } else {
      list = [];
    }
  }
  if (filter === 'offers') list = list.filter((p) => p.isSpecialOffer || (p.compareAtPriceUSD !== null && p.compareAtPriceUSD > p.priceUSD));
  if (filter === 'new') list = list.filter((p) => p.isNewArrival);
  if (filter === 'featured') list = list.filter((p) => p.featured);

  if (sort === 'price_asc') list.sort((a, b) => a.priceUSD - b.priceUSD);
  else if (sort === 'price_desc') list.sort((a, b) => b.priceUSD - a.priceUSD);
  else if (sort === 'popular') list.sort((a, b) => b.soldCount - a.soldCount);
  else if (sort === 'newest') list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  else list.sort((a, b) => Number(b.featured) - Number(a.featured) || b.soldCount - a.soldCount);

  res.json({ products: list });
});

app.get('/api/products/:id', (req, res) => {
  const id = cleanStr(req.params.id, 80);
  const product = store.products.find((p) => p.id === id || p.slug === id);
  if (!product || (!product.active && getAuthSession(req)?.role !== 'admin')) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }
  res.json({ product });
});

app.post('/api/contact', (req, res) => {
  const name = cleanStr(req.body?.name, 100);
  const phone = cleanStr(req.body?.phone, 30);
  const email = cleanStr(req.body?.email, 120);
  const subject = cleanStr(req.body?.subject, 120);
  const message = cleanStr(req.body?.message, 1500);

  if (name.length < 2 || (!phone && !email) || message.length < 5) {
    res.status(400).json({ error: 'Please complete your name, phone or email, and message.' });
    return;
  }

  const entry: StoredMessage = {
    id: `msg-${crypto.randomUUID()}`,
    name,
    phone,
    email,
    subject: subject || 'General Inquiry',
    message,
    status: 'new',
    createdAt: new Date().toISOString(),
  };

  store.messages.unshift(entry);
  saveStore(store);
  res.status(201).json({ ok: true, id: entry.id });
});

// ============================================================
// Orders & Account Routes
// ============================================================

app.post('/api/orders', (req, res) => {
  const auth = getAuthSession(req);
  const customerName = cleanStr(req.body?.customerName, 100);
  const customerPhone = cleanStr(req.body?.customerPhone, 30);
  const customerEmail = cleanStr(req.body?.customerEmail, 120);
  const province = cleanStr(req.body?.province, 60) || 'Phnom Penh';
  const address = cleanStr(req.body?.address, 300);
  const notes = cleanStr(req.body?.notes, 500);
  const paymentMethodRaw = cleanStr(req.body?.paymentMethod, 30);
  const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];

  if (customerName.length < 2) {
    res.status(400).json({ error: 'Customer name is required.' });
    return;
  }
  if (customerPhone.length < 6) {
    res.status(400).json({ error: 'A valid phone number is required.' });
    return;
  }
  if (address.length < 5) {
    res.status(400).json({ error: 'Delivery address is required.' });
    return;
  }
  if (!['cod', 'khqr', 'bank_transfer'].includes(paymentMethodRaw)) {
    res.status(400).json({ error: 'Invalid payment method.' });
    return;
  }
  if (rawItems.length === 0 || rawItems.length > 50) {
    res.status(400).json({ error: 'Your cart is empty.' });
    return;
  }

  // Server-authoritative item lookup & stock validation
  const verifiedItems: StoredOrder['items'] = [];
  const stockAdjustments: Array<{ product: StoredProduct; qty: number }> = [];
  let subtotalUSD = 0;

  for (const item of rawItems) {
    const productId = cleanStr(item?.productId, 80);
    const qty = Number(item?.quantity);
    const variantLabel = cleanStr(item?.variantLabel, 80);

    if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
      res.status(400).json({ error: 'Invalid item quantity.' });
      return;
    }

    const product = store.products.find((p) => p.id === productId && p.active);
    if (!product) {
      res.status(400).json({ error: 'One or more products are no longer available.' });
      return;
    }
    if (product.stock < qty) {
      res.status(409).json({
        error: `Insufficient stock for ${product.nameEn} (${product.stock} remaining).`,
      });
      return;
    }

    const lineTotal = Math.round(product.priceUSD * qty * 100) / 100;
    subtotalUSD = Math.round((subtotalUSD + lineTotal) * 100) / 100;
    verifiedItems.push({
      productId: product.id,
      sku: product.sku,
      nameEn: product.nameEn,
      nameKm: product.nameKm,
      imageUrl: product.imageUrl,
      illustrationKey: product.illustrationKey,
      variantLabel: variantLabel || undefined,
      unitPriceUSD: product.priceUSD,
      quantity: qty,
      lineTotalUSD: lineTotal,
    });
    stockAdjustments.push({ product, qty });
  }

  // Decrement stock atomically
  for (const adj of stockAdjustments) {
    adj.product.stock -= adj.qty;
    adj.product.soldCount += adj.qty;
    adj.product.updatedAt = new Date().toISOString();
  }

  const shippingUSD = calculateShippingUSD(province, subtotalUSD);
  const totalUSD = Math.round((subtotalUSD + shippingUSD) * 100) / 100;
  const exchangeRateKHR = store.settings.exchangeRateKHR;
  const totalKHR = Math.round((totalUSD * exchangeRateKHR) / 100) * 100;
  const paymentMethod = paymentMethodRaw as StoredOrder['paymentMethod'];

  const order: StoredOrder = {
    id: `ord-${crypto.randomUUID()}`,
    orderNumber: generateOrderNumber(),
    userId: auth && !auth.isEnvAdmin ? auth.userId : null,
    customerName,
    customerPhone,
    customerEmail,
    province,
    address,
    notes,
    paymentMethod,
    paymentStatus: paymentMethod === 'cod' ? 'unpaid' : 'pending_verification',
    status: 'pending',
    items: verifiedItems,
    subtotalUSD,
    shippingUSD,
    totalUSD,
    exchangeRateKHR,
    totalKHR,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  store.orders.unshift(order);
  saveStore(store);

  res.status(201).json({ order });
});

app.get('/api/orders/mine', requireAuth, (req, res) => {
  const auth = (req as express.Request & { auth: AuthSession }).auth;
  const orders = store.orders.filter(
    (o) => o.userId === auth.userId || (o.customerEmail && o.customerEmail.toLowerCase() === auth.email)
  );
  res.json({ orders });
});

app.get('/api/orders/track', (req, res) => {
  const orderNumber = cleanStr(req.query.orderNumber, 40).toUpperCase();
  const phone = cleanStr(req.query.phone, 30).replace(/\s+/g, '');
  if (!orderNumber || phone.length < 6) {
    res.status(400).json({ error: 'Order number and phone are required.' });
    return;
  }
  const order = store.orders.find(
    (o) =>
      o.orderNumber.toUpperCase() === orderNumber &&
      o.customerPhone.replace(/\s+/g, '') === phone
  );
  if (!order) {
    res.status(404).json({ error: 'Order not found. Please check your order number and phone.' });
    return;
  }
  res.json({ order });
});

app.put('/api/account/profile', requireAuth, (req, res) => {
  const auth = (req as express.Request & { auth: AuthSession }).auth;
  if (auth.isEnvAdmin) {
    res.status(400).json({ error: 'Environment admin profile is managed via settings.' });
    return;
  }
  const user = store.users.find((u) => u.id === auth.userId);
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  const fullName = cleanStr(req.body?.fullName, 100);
  const phone = cleanStr(req.body?.phone, 30);
  const province = cleanStr(req.body?.province, 60);
  const address = cleanStr(req.body?.address, 300);

  if (fullName.length >= 2) user.fullName = fullName;
  user.phone = phone;
  if (province) user.province = province;
  user.address = address;
  saveStore(store);

  res.json({ user: sanitizeUser(user) });
});

app.put('/api/account/wishlist', requireAuth, (req, res) => {
  const auth = (req as express.Request & { auth: AuthSession }).auth;
  if (auth.isEnvAdmin) {
    res.json({ wishlist: [] });
    return;
  }
  const user = store.users.find((u) => u.id === auth.userId);
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  const ids = Array.isArray(req.body?.wishlist)
    ? req.body.wishlist
        .filter((v: unknown): v is string => typeof v === 'string')
        .map((s: string) => s.slice(0, 80))
        .filter((id: string) => store.products.some((p) => p.id === id))
        .slice(0, 100)
    : [];
  user.wishlist = Array.from(new Set(ids));
  saveStore(store);
  res.json({ wishlist: user.wishlist });
});

// ============================================================
// Admin Routes (Strict Admin Auth Required)
// ============================================================

app.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
  const activeOrders = store.orders.filter((o) => o.status !== 'cancelled');
  const totalRevenueUSD = Math.round(activeOrders.reduce((s, o) => s + o.totalUSD, 0) * 100) / 100;
  const todayKey = formatPhnomPenhDateKey(new Date().toISOString());
  const todayOrders = store.orders.filter((o) => formatPhnomPenhDateKey(o.createdAt) === todayKey).length;
  const pendingOrders = store.orders.filter((o) => o.status === 'pending').length;
  const lowStockProducts = store.products.filter((p) => p.active && p.stock <= p.lowStockThreshold);

  // Build 7-day revenue series in Phnom Penh timezone
  const revenueSeries = [];
  for (let i = 6; i >= 0; i--) {
    const dt = new Date(Date.now() - i * 86400000);
    const key = formatPhnomPenhDateKey(dt.toISOString());
    const label = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Phnom_Penh',
      month: 'short',
      day: 'numeric',
    }).format(dt);
    const dayOrders = activeOrders.filter((o) => formatPhnomPenhDateKey(o.createdAt) === key);
    revenueSeries.push({
      date: key,
      label,
      revenueUSD: Math.round(dayOrders.reduce((s, o) => s + o.totalUSD, 0) * 100) / 100,
      orders: dayOrders.length,
    });
  }

  // Category revenue breakdown
  const catMap = new Map<string, { revenueUSD: number; units: number }>();
  for (const ord of activeOrders) {
    for (const item of ord.items) {
      const p = store.products.find((pr) => pr.id === item.productId);
      const cid = p?.categoryId || 'other';
      const cur = catMap.get(cid) || { revenueUSD: 0, units: 0 };
      cur.revenueUSD = Math.round((cur.revenueUSD + item.lineTotalUSD) * 100) / 100;
      cur.units += item.quantity;
      catMap.set(cid, cur);
    }
  }
  const categorySeries = store.categories.map((cat) => {
    const stats = catMap.get(cat.id) || { revenueUSD: 0, units: 0 };
    return {
      nameEn: cat.nameEn,
      nameKm: cat.nameKm,
      revenueUSD: stats.revenueUSD,
      units: stats.units,
    };
  });

  res.json({
    kpis: {
      totalRevenueUSD,
      todayOrders,
      pendingOrders,
      totalProducts: store.products.length,
      lowStockCount: lowStockProducts.length,
      totalCustomers: store.users.filter((u) => u.role === 'customer').length,
    },
    revenueSeries,
    categorySeries,
    recentOrders: store.orders.slice(0, 8),
    lowStockProducts,
  });
});

app.get('/api/admin/orders', requireAdmin, (req, res) => {
  const status = cleanStr(req.query.status, 30);
  const q = cleanStr(req.query.q, 80).toLowerCase();
  let orders = [...store.orders];
  if (status && status !== 'all') orders = orders.filter((o) => o.status === status);
  if (q) {
    orders = orders.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q)
    );
  }
  res.json({ orders });
});

app.patch('/api/admin/orders/:id/status', requireAdmin, (req, res) => {
  const id = cleanStr(req.params.id, 80);
  const status = cleanStr(req.body?.status, 30) as StoredOrder['status'];
  const paymentStatus = cleanStr(req.body?.paymentStatus, 30) as StoredOrder['paymentStatus'];

  const validStatuses = ['pending', 'confirmed', 'packing', 'shipping', 'delivered', 'cancelled'];
  const validPaymentStatuses = ['unpaid', 'pending_verification', 'paid'];

  const order = store.orders.find((o) => o.id === id);
  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }

  if (status && validStatuses.includes(status)) {
    const prev = order.status;
    order.status = status;
    // Restore stock when cancelling an active order
    if (status === 'cancelled' && prev !== 'cancelled') {
      for (const item of order.items) {
        const prod = store.products.find((p) => p.id === item.productId);
        if (prod) {
          prod.stock += item.quantity;
          prod.soldCount = Math.max(0, prod.soldCount - item.quantity);
        }
      }
    }
    if (status === 'delivered' && order.paymentStatus !== 'paid') {
      order.paymentStatus = 'paid';
    }
  }
  if (paymentStatus && validPaymentStatuses.includes(paymentStatus)) {
    order.paymentStatus = paymentStatus;
  }
  order.updatedAt = new Date().toISOString();
  saveStore(store);
  res.json({ order });
});

app.post('/api/admin/products', requireAdmin, (req, res) => {
  const nameEn = cleanStr(req.body?.nameEn, 140);
  const nameKm = cleanStr(req.body?.nameKm, 140) || nameEn;
  const sku = cleanStr(req.body?.sku, 40) || `TH-${crypto.randomInt(100, 999)}`;
  const categoryId = cleanStr(req.body?.categoryId, 60);
  const priceUSD = Number(req.body?.priceUSD);
  const compareRaw = req.body?.compareAtPriceUSD;
  const compareAtPriceUSD =
    compareRaw !== null && compareRaw !== '' && Number(compareRaw) > 0
      ? Math.round(Number(compareRaw) * 100) / 100
      : null;
  const stock = Math.max(0, Math.floor(Number(req.body?.stock ?? 0)));
  const lowStockThreshold = Math.max(1, Math.floor(Number(req.body?.lowStockThreshold ?? 5)));
  const imageUrl = cleanSafeUrl(req.body?.imageUrl);
  const illustrationKey = cleanStr(req.body?.illustrationKey, 30) || (imageUrl ? undefined : 'box');
  const descriptionEn = cleanStr(req.body?.descriptionEn, 1500);
  const descriptionKm = cleanStr(req.body?.descriptionKm, 1500) || descriptionEn;

  if (nameEn.length < 2) {
    res.status(400).json({ error: 'Product name (English) is required.' });
    return;
  }
  if (!Number.isFinite(priceUSD) || priceUSD <= 0) {
    res.status(400).json({ error: 'Price must be greater than 0.' });
    return;
  }
  if (!store.categories.some((c) => c.id === categoryId)) {
    res.status(400).json({ error: 'Please select a valid category.' });
    return;
  }

  const nowIso = new Date().toISOString();
  const product: StoredProduct = {
    id: `prd-${crypto.randomUUID().slice(0, 8)}`,
    sku,
    slug: `${slugify(nameEn)}-${crypto.randomInt(10, 99)}`,
    nameEn,
    nameKm,
    descriptionEn,
    descriptionKm,
    categoryId,
    priceUSD: Math.round(priceUSD * 100) / 100,
    compareAtPriceUSD,
    stock,
    lowStockThreshold,
    imageUrl,
    illustrationKey,
    gallery: imageUrl ? [imageUrl] : [],
    variants: Array.isArray(req.body?.variants)
      ? req.body.variants
          .slice(0, 8)
          .map((v: { label?: unknown; colorHex?: unknown }, idx: number) => ({
            id: `v-${idx + 1}`,
            label: cleanStr(v?.label, 50),
            colorHex: v?.colorHex ? cleanColor(v.colorHex, '#111827') : undefined,
          }))
          .filter((v: { label: string }) => v.label.length > 0)
      : [],
    featured: Boolean(req.body?.featured),
    isNewArrival: Boolean(req.body?.isNewArrival),
    isSpecialOffer: Boolean(req.body?.isSpecialOffer),
    active: req.body?.active !== false,
    soldCount: 0,
    rating: 5,
    reviewCount: 0,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  store.products.unshift(product);
  saveStore(store);
  res.status(201).json({ product });
});

app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
  const id = cleanStr(req.params.id, 80);
  const product = store.products.find((p) => p.id === id);
  if (!product) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }

  const nameEn = cleanStr(req.body?.nameEn, 140);
  const nameKm = cleanStr(req.body?.nameKm, 140);
  const priceUSD = Number(req.body?.priceUSD);

  if (nameEn) product.nameEn = nameEn;
  if (nameKm) product.nameKm = nameKm;
  if (req.body?.sku !== undefined) product.sku = cleanStr(req.body.sku, 40) || product.sku;
  if (req.body?.categoryId && store.categories.some((c) => c.id === req.body.categoryId)) {
    product.categoryId = req.body.categoryId;
  }
  if (Number.isFinite(priceUSD) && priceUSD > 0) {
    product.priceUSD = Math.round(priceUSD * 100) / 100;
  }
  if (req.body?.compareAtPriceUSD !== undefined) {
    const c = req.body.compareAtPriceUSD;
    product.compareAtPriceUSD =
      c !== null && c !== '' && Number(c) > 0 ? Math.round(Number(c) * 100) / 100 : null;
  }
  if (req.body?.stock !== undefined && Number.isFinite(Number(req.body.stock))) {
    product.stock = Math.max(0, Math.floor(Number(req.body.stock)));
  }
  if (req.body?.lowStockThreshold !== undefined && Number.isFinite(Number(req.body.lowStockThreshold))) {
    product.lowStockThreshold = Math.max(1, Math.floor(Number(req.body.lowStockThreshold)));
  }
  if (req.body?.descriptionEn !== undefined) product.descriptionEn = cleanStr(req.body.descriptionEn, 1500);
  if (req.body?.descriptionKm !== undefined) product.descriptionKm = cleanStr(req.body.descriptionKm, 1500);
  if (req.body?.imageUrl !== undefined) {
    const url = cleanSafeUrl(req.body.imageUrl);
    product.imageUrl = url;
    product.gallery = url ? [url] : [];
  }
  if (req.body?.illustrationKey !== undefined) {
    product.illustrationKey = cleanStr(req.body.illustrationKey, 30) || undefined;
  }
  if (req.body?.featured !== undefined) product.featured = Boolean(req.body.featured);
  if (req.body?.isNewArrival !== undefined) product.isNewArrival = Boolean(req.body.isNewArrival);
  if (req.body?.isSpecialOffer !== undefined) product.isSpecialOffer = Boolean(req.body.isSpecialOffer);
  if (req.body?.active !== undefined) product.active = Boolean(req.body.active);
  product.updatedAt = new Date().toISOString();

  saveStore(store);
  res.json({ product });
});

app.patch('/api/admin/products/:id/stock', requireAdmin, (req, res) => {
  const id = cleanStr(req.params.id, 80);
  const product = store.products.find((p) => p.id === id);
  if (!product) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }
  const stock = Number(req.body?.stock);
  if (!Number.isFinite(stock) || stock < 0) {
    res.status(400).json({ error: 'Invalid stock value' });
    return;
  }
  product.stock = Math.floor(stock);
  product.updatedAt = new Date().toISOString();
  saveStore(store);
  res.json({ product });
});

app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  const id = cleanStr(req.params.id, 80);
  const idx = store.products.findIndex((p) => p.id === id);
  if (idx === -1) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }
  store.products.splice(idx, 1);
  saveStore(store);
  res.json({ ok: true });
});

app.post('/api/admin/categories', requireAdmin, (req, res) => {
  const nameEn = cleanStr(req.body?.nameEn, 80);
  const nameKm = cleanStr(req.body?.nameKm, 80) || nameEn;
  if (nameEn.length < 2) {
    res.status(400).json({ error: 'Category name is required.' });
    return;
  }
  const cat: StoredCategory = {
    id: `cat-${crypto.randomUUID().slice(0, 8)}`,
    slug: slugify(nameEn) || `cat-${store.categories.length + 1}`,
    nameEn,
    nameKm,
    descriptionEn: cleanStr(req.body?.descriptionEn, 240),
    descriptionKm: cleanStr(req.body?.descriptionKm, 240),
    iconKey: cleanStr(req.body?.iconKey, 30) || 'box',
    sortOrder: store.categories.length + 1,
  };
  store.categories.push(cat);
  saveStore(store);
  res.status(201).json({ category: cat });
});

app.delete('/api/admin/categories/:id', requireAdmin, (req, res) => {
  const id = cleanStr(req.params.id, 60);
  if (store.products.some((p) => p.categoryId === id)) {
    res.status(409).json({ error: 'Cannot delete a category that still has products.' });
    return;
  }
  store.categories = store.categories.filter((c) => c.id !== id);
  saveStore(store);
  res.json({ ok: true });
});

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const b = req.body || {};
  const s = store.settings;
  if (b.shopName !== undefined) s.shopName = cleanStr(b.shopName, 80) || s.shopName;
  if (b.shopNameKm !== undefined) s.shopNameKm = cleanStr(b.shopNameKm, 80) || s.shopNameKm;
  if (b.taglineEn !== undefined) s.taglineEn = cleanStr(b.taglineEn, 240);
  if (b.taglineKm !== undefined) s.taglineKm = cleanStr(b.taglineKm, 240);
  if (b.logoText !== undefined) s.logoText = cleanStr(b.logoText, 40) || s.shopName;
  if (b.logoUrl !== undefined) s.logoUrl = cleanSafeUrl(b.logoUrl);
  if (b.primaryColor !== undefined) s.primaryColor = cleanColor(b.primaryColor, s.primaryColor);
  if (b.secondaryColor !== undefined) s.secondaryColor = cleanColor(b.secondaryColor, s.secondaryColor);
  if (b.backgroundColor !== undefined) s.backgroundColor = cleanColor(b.backgroundColor, s.backgroundColor);
  if (b.exchangeRateKHR !== undefined && Number(b.exchangeRateKHR) >= 1000 && Number(b.exchangeRateKHR) <= 10000) {
    s.exchangeRateKHR = Math.round(Number(b.exchangeRateKHR));
  }
  if (b.phone !== undefined) s.phone = cleanStr(b.phone, 40);
  if (b.email !== undefined) s.email = cleanStr(b.email, 120);
  if (b.addressEn !== undefined) s.addressEn = cleanStr(b.addressEn, 260);
  if (b.addressKm !== undefined) s.addressKm = cleanStr(b.addressKm, 260);
  if (b.telegramUrl !== undefined) s.telegramUrl = cleanSafeUrl(b.telegramUrl);
  if (b.facebookUrl !== undefined) s.facebookUrl = cleanSafeUrl(b.facebookUrl);
  if (b.announcementEn !== undefined) s.announcementEn = cleanStr(b.announcementEn, 240);
  if (b.announcementKm !== undefined) s.announcementKm = cleanStr(b.announcementKm, 240);
  if (b.shippingPhnomPenh !== undefined && Number(b.shippingPhnomPenh) >= 0) {
    s.shippingPhnomPenh = Math.round(Number(b.shippingPhnomPenh) * 100) / 100;
  }
  if (b.shippingProvince !== undefined && Number(b.shippingProvince) >= 0) {
    s.shippingProvince = Math.round(Number(b.shippingProvince) * 100) / 100;
  }
  if (b.freeShippingThreshold !== undefined && Number(b.freeShippingThreshold) >= 0) {
    s.freeShippingThreshold = Math.round(Number(b.freeShippingThreshold) * 100) / 100;
  }
  if (b.khqrBankName !== undefined) s.khqrBankName = cleanStr(b.khqrBankName, 80);
  if (b.khqrAccountName !== undefined) s.khqrAccountName = cleanStr(b.khqrAccountName, 80);
  if (b.khqrAccountNumber !== undefined) s.khqrAccountNumber = cleanStr(b.khqrAccountNumber, 40);
  if (b.hoursEn !== undefined) s.hoursEn = cleanStr(b.hoursEn, 120);
  if (b.hoursKm !== undefined) s.hoursKm = cleanStr(b.hoursKm, 120);

  saveStore(store);
  res.json({ settings: store.settings });
});

app.get('/api/admin/customers', requireAdmin, (_req, res) => {
  const customers = store.users
    .filter((u) => u.role === 'customer')
    .map((u) => {
      const userOrders = store.orders.filter(
        (o) => o.userId === u.id || (o.customerEmail && o.customerEmail.toLowerCase() === u.email)
      );
      return {
        ...sanitizeUser(u),
        orderCount: userOrders.length,
        totalSpentUSD:
          Math.round(
            userOrders
              .filter((o) => o.status !== 'cancelled')
              .reduce((sum, o) => sum + o.totalUSD, 0) * 100
          ) / 100,
      };
    });
  res.json({ customers });
});

app.get('/api/admin/messages', requireAdmin, (_req, res) => {
  res.json({ messages: store.messages });
});

app.patch('/api/admin/messages/:id', requireAdmin, (req, res) => {
  const msg = store.messages.find((m) => m.id === req.params.id);
  if (!msg) {
    res.status(404).json({ error: 'Message not found' });
    return;
  }
  const status = cleanStr(req.body?.status, 20);
  if (['new', 'read', 'resolved'].includes(status)) {
    msg.status = status as StoredMessage['status'];
    saveStore(store);
  }
  res.json({ message: msg });
});

app.post('/api/admin/uploads', requireAdmin, (req, res) => {
  const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
  const match = dataUrl.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    res.status(400).json({ error: 'Only PNG, JPEG, or WebP images are supported.' });
    return;
  }
  const claimedMime = match[1];
  const base64Data = match[2];
  const buffer = Buffer.from(base64Data, 'base64');

  if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
    res.status(400).json({ error: 'Image must be smaller than 4MB.' });
    return;
  }

  const detected = computeMagicMime(buffer);
  if (!detected || detected.mime !== claimedMime) {
    res.status(400).json({ error: 'Invalid image file signature.' });
    return;
  }

  ensureDirs();
  const filename = `${crypto.randomUUID()}${detected.ext}`;
  const target = path.resolve(UPLOAD_DIR, filename);
  if (!target.startsWith(UPLOAD_DIR + path.sep)) {
    res.status(400).json({ error: 'Invalid destination path.' });
    return;
  }
  fs.writeFileSync(target, buffer);
  res.status(201).json({ url: `/api/uploads/${filename}` });
});

// Unknown API routes return clean JSON 404
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

// Global error handler — never leak stack traces
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Server error:', err.message);
  res.status(500).json({ error: 'Internal server error' });
});

// ============================================================
// Vite Dev Middleware / Production Static Serving
// ============================================================

async function start() {
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CHEATA SHOP server running at http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
