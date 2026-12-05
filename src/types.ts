export interface Review {
  id: string;
  userName: string;
  userCity: string;
  avatar: string;
  rating: number;
  date: string;
  comment: string;
  isVerified: boolean;
  productVariant?: string;
  isDemo?: boolean;
}

export type BrandType =
  | 'claude'
  | 'google'
  | 'chatgpt'
  | 'kiro'
  | 'cursor'
  | 'qoder'
  | 'leonardo'
  | 'deepseek'
  | 'openai'
  | 'netflix'
  | 'capcut'
  | 'spotify'
  | 'apple'
  | 'viu'
  | 'amazon'
  | 'alight'
  | 'higgsfield'
  | 'wetv'
  | 'instagram'
  | 'tiktok'
  | 'gmail'
  | string;

export type CategoryType =
  | 'ALL'
  | 'AI Assistant'
  | 'Developer'
  | 'API'
  | 'AI Image'
  | 'Entertainment'
  | 'Cloud'
  | 'Creative'
  | 'Promo'
  | 'PRODUK AKUN'
  | 'AI ASSISTANT'
  | 'DEVELOPER'
  | 'AI IMAGE'
  | 'HIBURAN'
  | 'CLOUD STORAGE'
  | 'KREATIF'
  | 'PROMO'
  | string;

export interface ProductTier {
  label: string;
  price: number; // in IDR
  note?: string;
  priceIntl?: number;
  priceUsd?: number;
}

export interface Product {
  id: string;
  name: string;
  category: CategoryType;
  subCategory?: string;
  vendor?: string;
  tagline?: string;
  period?: string;
  categoryBadgeText?: string;
  durationBadge: string;
  badgeStyle?: 'outline' | 'purple-solid' | 'cyan-glow';
  description: string;
  isPrivate: boolean;
  rating: number;
  soldCount: number;
  priceUsd: number;
  priceIdr?: number;
  minQuantity?: number;
  minOrderNote?: string;
  originalPriceUsd?: number;
  originalPriceIdr?: number;
  discountPercent?: number;
  priceUnit: string;
  brand: BrandType;
  inFlashSaleBatch?: 1 | 2 | null;
  flashSaleStockPercent?: number;
  flashSalePriceUsd?: number;
  flashSaleAlmostGoneCount?: number;
  flashSaleLeftCount?: number;
  features: string[];
  specs: { [key: string]: string };
  warrantyText: string;
  deliveryTime: string;
  reviews: Review[];
  availableStock?: number;
  tiers?: ProductTier[];
  selectedTier?: ProductTier;
  imageUrl?: string;
  isBestSeller?: boolean;
  bestSellerBadgeText?: string;
  isFlashSaleBadge?: boolean;
  flashSaleBadgeText?: string;
  isActive?: boolean;
  hasCustomName?: boolean;
  hasCustomDescription?: boolean;
  catalogGroup?: 'REGULAR' | 'FLASH_SALE' | 'BOTH';
}

export interface ProductOverride {
  name?: string;
  description?: string;
  tagline?: string;
  priceIdr?: number;
  priceUsd?: number;
  originalPriceIdr?: number;
  originalPriceUsd?: number;
  discountPercent?: number;
  imageUrl?: string;
  isBestSeller?: boolean;
  bestSellerBadgeText?: string;
  isFlashSaleBadge?: boolean;
  flashSaleBadgeText?: string;
  isActive?: boolean;
  updatedAt?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
  isFlashSale: boolean;
  finalPriceUsd: number;
  finalPriceIdr?: number;
  selectedTier?: ProductTier;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatar: string;
  isVerifiedBuyer: boolean;
}

export type OrderStatus =
  | 'PENDING'
  | 'PAID'
  | 'FULFILLED'
  | 'REJECTED'
  | 'EXPIRED'
  | 'FAILED'
  | 'CANCELLED';

export interface DigitalCredential {
  serviceName: string;
  productId: string;
  accountEmail?: string;
  accountPassword?: string;
  loginUrl: string;
  instructions: string;
  licenseKey?: string;
  inviteLink?: string;
  expiresAt: string;
}

export const USDT_BEP20_WALLET_ADDRESS = '0x43c6ba1c6f82a2e8d8bafe985b19c3364a80b77d';
export const USDT_BEP20_NETWORK = 'BEP20 (BNB Smart Chain)';

export type PaymentMethodCode = 'QRIS' | 'USDT_BEP20';
export type PaymentCurrency = 'IDR' | 'USDT';

export type ProofVerificationStatus =
  | 'VALID'
  | 'REVIEW'
  | 'REJECTED'
  | 'ERROR';

export interface PaymentProofValidation {
  status: ProofVerificationStatus;
  engine: 'GEMINI_VISION' | 'HEURISTIC_FALLBACK';
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
  category: string;
  expectedCurrency?: PaymentCurrency;
  extractedAmount?: number | null;
  extractedDate?: string | null;
  extractedRecipient?: string | null;
  extractedSender?: string | null;
  extractedBank?: string | null;
  extractedStatus?: string | null;
  amountMatchesOrder: boolean;
  reason: string;
  checkedAt: string;
}

export interface AdminVerificationAction {
  action: 'APPROVE' | 'REJECT' | 'STATUS_UPDATE' | 'DELETE' | 'RESTORE';
  adminId: string;
  adminUsername: string;
  reason?: string;
  timestamp: string;
}

export interface AdminAuditLog {
  id: string;
  orderId: string;
  orderNumber: string;
  action: 'APPROVE' | 'REJECT' | 'LOGIN' | 'STATUS_UPDATE' | 'DELETE' | 'PURGE' | 'RESTORE';
  adminId: string;
  adminUsername: string;
  reason?: string;
  timestamp: string;
}

export interface CustomerNotification {
  id: string;
  orderId: string;
  orderNumber: string;
  customerEmail: string;
  status: 'PAID' | 'FAILED';
  title: string;
  message: string;
  rejectionReason?: string;
  verifiedByAdminName?: string;
  verifiedAt: string;
  createdAt: string;
  isRead: boolean;
}

export interface PaymentProof {
  imageUrl: string;
  senderName: string;
  senderBank?: string;
  senderAccount?: string;
  transferAmount?: number;
  customerCode?: string;
  notes?: string;
  uploadedAt: string;
  fileHash?: string;
  mimeType?:
    | 'image/jpeg'
    | 'image/png'
    | 'image/webp'
    | 'image/heic'
    | 'image/heif'
    | 'image/gif'
    | 'image/bmp'
    | 'image/avif'
    | 'image/tiff'
    | 'image/x-icon';
  fileSizeBytes?: number;
  storedFilePath?: string;
  validation?: PaymentProofValidation;
}

export interface Order {
  id: string;
  orderNumber: string;
  createdAt: string;
  createdAtIso?: string;
  customerName: string;
  customerEmail: string;
  customerWhatsApp?: string;
  items: CartItem[];
  totalUsd: number;
  totalIdr: number;
  exchangeRate: number;
  uniqueCode: number;
  finalTotalIdr: number;
  paymentMethod: string;
  paymentMethodCode?: PaymentMethodCode;
  paymentCurrency?: PaymentCurrency;
  totalUsdt?: number;
  cryptoWalletAddress?: string;
  cryptoNetwork?: string;
  status: OrderStatus;
  qrisPayload?: string;
  expiresAt?: string;
  transactionId?: string;
  paidAt?: string;
  fulfilledAt?: string;
  verifiedByAdminId?: string;
  verifiedByAdminName?: string;
  verifiedAt?: string;
  rejectionReason?: string;
  adminHistory?: AdminVerificationAction[];
  paymentProof?: PaymentProof;
  credentials?: DigitalCredential[];
  customerCode?: string;
  customerAccessToken?: string;
  deletedAt?: string;
  deletedByAdminName?: string;
}

export interface InventoryItem {
  id: string;
  productId: string;
  productName: string;
  type: 'ACCOUNT' | 'LICENSE_KEY' | 'INVITE_LINK';
  accountEmail?: string;
  accountPassword?: string;
  licenseKey?: string;
  loginUrl?: string;
  instructions?: string;
  status: 'AVAILABLE' | 'SOLD';
  orderId?: string;
  createdAt: string;
  soldAt?: string;
}
