import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  Order,
  InventoryItem,
  Product,
  ProductOverride,
  AdminAuditLog,
  CustomerNotification,
  ResellerApplication,
  UserRole,
} from '../src/types.js';
import {
  ALL_PRODUCTS,
  FLASH_SALE_PRODUCTS,
  CUSTOMER_FAVORITE_PRODUCTS,
  CATALOG_PRODUCTS,
  findCatalogProduct,
} from '../src/data/products.js';
import {
  AdminAccountRecord,
  hashPasswordScrypt,
  verifyPasswordScrypt,
  setFallbackSessionSecret,
} from './adminAuth.js';
import { getWritableDataDir, resolveReadableDataFile, SEED_DATA_DIR } from './dataDir.js';
import {
  isRemoteKvEnabled,
  loadRemoteDbStateDetailed,
  saveRemoteDbStateDetailed,
  StorageMode,
} from './remoteStore.js';

const DATA_DIR = getWritableDataDir();
const DB_FILE = path.join(DATA_DIR, 'db.json');

// Hash default lama yang sempat terpublikasi — dipakai hanya untuk mendeteksi kredensial lemah dan memblokirnya di production.
export const LEGACY_COMPROMISED_DEFAULT_HASH =
  'scrypt$e02fcebf1467a7fd6ee847e0be76afe6$6d1718c023e20c88fa16e2bf797778037296dfb82b28227c45337d59a74e09e6d1d4d8e5df6e416a8b6d6716058e72b50ce69f9f951c0ccc730a3fd806d9d3ff';

export interface CustomerAccountRecord {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatar: string;
  passwordHash: string;
  isVerifiedBuyer: boolean;
  role: UserRole;
  is_reseller_approved: boolean;
  reseller_approved_at?: string;
  reseller_revoked_at?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DatabaseSchema {
  orders: Order[];
  inventory: InventoryItem[];
  processedWebhooks: {
    transactionId: string;
    orderId: string;
    receivedAt: string;
    amount: number;
  }[];
  users?: CustomerAccountRecord[];
  reseller_applications?: ResellerApplication[];
  admins?: AdminAccountRecord[];
  adminAuditLogs?: AdminAuditLog[];
  productOverrides?: Record<string, ProductOverride>;
  notifications?: CustomerNotification[];
  visitorStats?: {
    totalUniqueUsers: number;
    totalVisits: number;
    visitorIds: string[];
    updatedAt?: string;
  };
  sessionSecret?: string;
  updatedAt?: string;
}

class AsyncMutex {
  private queue: Array<() => void> = [];
  private locked = false;

  async acquire(): Promise<() => void> {
    return new Promise((resolve) => {
      const run = () => {
        this.locked = true;
        resolve(() => {
          this.locked = false;
          const next = this.queue.shift();
          if (next) {
            next();
          }
        });
      };

      if (!this.locked) {
        run();
      } else {
        this.queue.push(run);
      }
    });
  }
}

export const dbMutex = new AsyncMutex();

function createInventoryForProduct(product: Product, now: string, count = 10): InventoryItem[] {
  const items: InventoryItem[] = [];
  const isApiKey = product.category === 'API';

  for (let i = 1; i <= count; i++) {
    const randSuffix = Math.random().toString(36).substring(2, 7).toUpperCase();
    const numPad = i.toString().padStart(2, '0');

    if (isApiKey) {
      items.push({
        id: `inv-${product.id}-${numPad}`,
        productId: product.id,
        productName: product.name,
        type: 'LICENSE_KEY',
        licenseKey: `sk-proj-${product.brand}-${randSuffix}${Date.now().toString().slice(-6)}`,
        loginUrl: 'https://platform.openai.com/api-keys',
        instructions: 'Salin API Secret Key di atas dan masukkan ke environment variable atau Authorization Bearer Header Anda.',
        status: 'AVAILABLE',
        createdAt: now,
      });
    } else {
      const loginUrl =
        product.brand === 'claude'
          ? 'https://claude.ai/login'
          : product.brand === 'chatgpt'
          ? 'https://chatgpt.com/auth/login'
          : product.brand === 'cursor'
          ? 'https://cursor.com/login'
          : product.brand === 'google'
          ? 'https://gemini.google.com/app'
          : 'https://kiro.ai/login';

      items.push({
        id: `inv-${product.id}-${numPad}`,
        productId: product.id,
        productName: product.name,
        type: 'ACCOUNT',
        accountEmail: `user.${product.brand}.${randSuffix.toLowerCase()}@buybits.id`,
        accountPassword: `Pass#${randSuffix}!2026`,
        loginUrl,
        instructions: 'Akun 100% Legal & Private. Anda dapat langsung login dan mengganti password serta mengaktifkan 2FA sendiri.',
        status: 'AVAILABLE',
        createdAt: now,
      });
    }
  }

  return items;
}

function generateInitialInventory(): InventoryItem[] {
  const now = new Date().toISOString();
  return CATALOG_PRODUCTS.flatMap((product) => createInventoryForProduct(product, now, 10));
}

export class Database {
  private data: DatabaseSchema;

  constructor() {
    this.data = {
      orders: [],
      inventory: [],
      processedWebhooks: [],
    };
    this.init();
  }

  private init() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }

      const readableDbFile = resolveReadableDataFile('db.json');
      if (fs.existsSync(readableDbFile)) {
        const raw = fs.readFileSync(readableDbFile, 'utf-8');
        this.data = JSON.parse(raw);
        // Ensure inventory exists for all catalog products (including newly added products)
        if (!this.data.inventory || this.data.inventory.length === 0) {
          this.data.inventory = generateInitialInventory();
          this.saveSync();
        } else {
          const existingProductIds = new Set(this.data.inventory.map((it) => it.productId));
          const now = new Date().toISOString();
          const missingItems = CATALOG_PRODUCTS.filter((p) => !existingProductIds.has(p.id)).flatMap((p) =>
            createInventoryForProduct(p, now, 10)
          );
          if (missingItems.length > 0) {
            this.data.inventory.push(...missingItems);
            this.saveSync();
          }
        }
        // Ensure at least one hashed admin account exists (and sync env override if configured)
        if (!this.data.admins || this.data.admins.length === 0) {
          this.data.admins = this.createInitialAdmins();
          this.saveSync();
        } else {
          this.syncConfiguredAdminFromEnv();
        }
        if (!this.data.adminAuditLogs) {
          this.data.adminAuditLogs = [];
        }
        if (!Array.isArray(this.data.users)) {
          this.data.users = [];
        }
        if (!Array.isArray(this.data.reseller_applications)) {
          this.data.reseller_applications = [];
        }
        // Fitur Edit Produk sudah dinonaktifkan permanen: bersihkan productOverrides agar tidak ada sisa data manipulasi
        if (this.data.productOverrides && Object.keys(this.data.productOverrides).length > 0) {
          this.data.productOverrides = {};
          this.saveSync();
        } else {
          this.data.productOverrides = {};
        }
        if (!this.data.sessionSecret) {
          this.data.sessionSecret = crypto.randomBytes(32).toString('hex');
          this.saveSync();
        }
        setFallbackSessionSecret(this.data.sessionSecret);
      } else {
        const sessionSecret = crypto.randomBytes(32).toString('hex');
        this.data = {
          orders: [],
          inventory: generateInitialInventory(),
          processedWebhooks: [],
          users: [],
          reseller_applications: [],
          admins: this.createInitialAdmins(),
          adminAuditLogs: [],
          productOverrides: {},
          sessionSecret,
        };
        setFallbackSessionSecret(sessionSecret);
        this.saveSync();
      }
    } catch (err) {
      console.error('[DB] Failed to load database file, creating fresh in-memory DB', err);
      const sessionSecret = crypto.randomBytes(32).toString('hex');
      this.data = {
        orders: [],
        inventory: generateInitialInventory(),
        processedWebhooks: [],
        users: [],
        reseller_applications: [],
        admins: this.createInitialAdmins(),
        adminAuditLogs: [],
        productOverrides: {},
        sessionSecret,
      };
      setFallbackSessionSecret(sessionSecret);
    }
  }

  private resolveConfiguredAdminCredential(): {
    username: string;
    email: string;
    passwordHash: string;
    plainPassword?: string;
    isExplicitEnv: boolean;
  } {
    const username = process.env.ADMIN_USERNAME?.trim() || 'admin';
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase() || 'admin@buybits.xyz';
    const envHash = process.env.ADMIN_PASSWORD_HASH?.trim();
    const envPlain = process.env.ADMIN_PASSWORD?.trim();
    if (envHash && envHash.startsWith('scrypt$')) {
      return { username, email, passwordHash: envHash, isExplicitEnv: true };
    }
    if (envPlain) {
      return {
        username,
        email,
        passwordHash: hashPasswordScrypt(envPlain),
        plainPassword: envPlain,
        isExplicitEnv: true,
      };
    }
    return { username, email, passwordHash: LEGACY_COMPROMISED_DEFAULT_HASH, isExplicitEnv: false };
  }

  hasExplicitAdminEnvCredential(): boolean {
    const envHash = process.env.ADMIN_PASSWORD_HASH?.trim();
    const envPlain = process.env.ADMIN_PASSWORD?.trim();
    return Boolean((envHash && envHash.startsWith('scrypt$')) || envPlain);
  }

  isUsingCompromisedDefaultAdminCredential(): boolean {
    if (this.hasExplicitAdminEnvCredential()) {
      const envHash = process.env.ADMIN_PASSWORD_HASH?.trim();
      const envPlain = process.env.ADMIN_PASSWORD?.trim();
      if (envHash === LEGACY_COMPROMISED_DEFAULT_HASH) return true;
      if (envPlain && verifyPasswordScrypt(envPlain, LEGACY_COMPROMISED_DEFAULT_HASH)) return true;
      return false;
    }
    return (this.data.admins || []).some((a) => a.passwordHash === LEGACY_COMPROMISED_DEFAULT_HASH);
  }

  private syncConfiguredAdminFromEnv(): boolean {
    const { username, email, passwordHash, plainPassword, isExplicitEnv } =
      this.resolveConfiguredAdminCredential();
    if (!this.data.admins) {
      this.data.admins = [];
    }

    if (isExplicitEnv) {
      const envHash = process.env.ADMIN_PASSWORD_HASH?.trim();
      const targetHash = envHash && envHash.startsWith('scrypt$') ? envHash : passwordHash;
      const existing = this.data.admins.length === 1 ? this.data.admins[0] : null;
      const matchesSingleAdmin =
        existing &&
        existing.username === username &&
        existing.email === email &&
        (envHash && envHash.startsWith('scrypt$')
          ? existing.passwordHash === envHash
          : plainPassword
          ? verifyPasswordScrypt(plainPassword, existing.passwordHash)
          : false);

      if (matchesSingleAdmin) {
        return false;
      }

      // Enforce single authoritative admin from env, removing any stale or compromised accounts
      this.data.admins = [
        {
          id: existing?.id || `adm-${Date.now()}`,
          username,
          email,
          passwordHash: targetHash,
          role: 'ADMIN',
          createdAt: existing?.createdAt || new Date().toISOString(),
        },
      ];
      this.saveSync();
      return true;
    }

    const idx = this.data.admins.findIndex(
      (a) =>
        a.username.toLowerCase() === username.toLowerCase() ||
        (a.email && a.email.toLowerCase() === email)
    );
    if (idx === -1) {
      this.data.admins.push({
        id: `adm-${Date.now()}`,
        username,
        email,
        passwordHash,
        role: 'ADMIN',
        createdAt: new Date().toISOString(),
      });
      this.saveSync();
      return true;
    }
    return false;
  }

  private createInitialAdmins(): AdminAccountRecord[] {
    const { username, email, passwordHash } = this.resolveConfiguredAdminCredential();
    return [
      {
        id: 'adm-buybits-001',
        username,
        email,
        passwordHash,
        role: 'ADMIN',
        createdAt: new Date().toISOString(),
      },
    ];
  }

  private saveSync() {
    try {
      this.data.updatedAt = new Date().toISOString();
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const serialized = JSON.stringify(this.data);
      const tmpFile = `${DB_FILE}.tmp`;
      fs.writeFileSync(tmpFile, serialized, 'utf-8');
      try {
        fs.renameSync(tmpFile, DB_FILE);
      } catch {
        fs.writeFileSync(DB_FILE, serialized, 'utf-8');
        if (fs.existsSync(tmpFile)) {
          try {
            fs.unlinkSync(tmpFile);
          } catch {
            // ignore cleanup error
          }
        }
      }
      this.dirtyForRemote = true;
    } catch (err) {
      console.error('[DB] Failed to save database file', err);
    }
  }

  private dirtyForRemote = false;

  getStorageMode(): StorageMode {
    if (isRemoteKvEnabled()) return 'REMOTE_KV';
    if (DATA_DIR === SEED_DATA_DIR) return 'LOCAL_DISK';
    return 'EPHEMERAL_TMP';
  }

  async ensureReady(): Promise<void> {
    if (!isRemoteKvEnabled()) {
      return;
    }
    const remoteResult = await loadRemoteDbStateDetailed<DatabaseSchema>();
    if (!remoteResult.ok) {
      // NEVER overwrite cloud state on transient HTTP 403/429/5xx load failure!
      return;
    }
    const remoteState = remoteResult.value;
    if (remoteResult.found && remoteState && typeof remoteState === 'object') {
      this.data = {
        orders: Array.isArray(remoteState.orders) ? remoteState.orders : [],
        inventory:
          Array.isArray(remoteState.inventory) && remoteState.inventory.length > 0
            ? remoteState.inventory
            : generateInitialInventory(),
        processedWebhooks: Array.isArray(remoteState.processedWebhooks)
          ? remoteState.processedWebhooks
          : [],
        users: Array.isArray(remoteState.users) ? remoteState.users : [],
        reseller_applications: Array.isArray(remoteState.reseller_applications)
          ? remoteState.reseller_applications
          : [],
        admins:
          Array.isArray(remoteState.admins) && remoteState.admins.length > 0
            ? remoteState.admins
            : this.createInitialAdmins(),
        adminAuditLogs: Array.isArray(remoteState.adminAuditLogs) ? remoteState.adminAuditLogs : [],
        // Fitur Edit Produk sudah dinonaktifkan permanen: bersihkan productOverrides terkompromi di remote KV
        productOverrides: {},
        notifications: Array.isArray(remoteState.notifications) ? remoteState.notifications : [],
        visitorStats:
          remoteState.visitorStats && typeof remoteState.visitorStats === 'object'
            ? {
                totalUniqueUsers: Number(remoteState.visitorStats.totalUniqueUsers) || 0,
                totalVisits: Number(remoteState.visitorStats.totalVisits) || 0,
                visitorIds: Array.isArray(remoteState.visitorStats.visitorIds)
                  ? remoteState.visitorStats.visitorIds
                  : [],
                updatedAt: remoteState.visitorStats.updatedAt,
              }
            : { totalUniqueUsers: 0, totalVisits: 0, visitorIds: [] },
        sessionSecret: remoteState.sessionSecret || this.data.sessionSecret,
        updatedAt: remoteState.updatedAt,
      };
      if (this.data.sessionSecret) {
        setFallbackSessionSecret(this.data.sessionSecret);
      }
      const hadTamperedOverrides = Boolean(
        remoteState.productOverrides && Object.keys(remoteState.productOverrides).length > 0
      );
      this.dirtyForRemote = false;
      const adminSynced = this.syncConfiguredAdminFromEnv();
      if (hadTamperedOverrides || adminSynced) {
        await saveRemoteDbStateDetailed(this.data);
        this.dirtyForRemote = false;
      }
    } else if (!remoteResult.found) {
      // Only seed remote KV when the key genuinely does not exist yet
      const seedRes = await saveRemoteDbStateDetailed(this.data);
      if (seedRes.ok) {
        this.dirtyForRemote = false;
      }
    }
  }

  async flushPersistence(): Promise<boolean> {
    if (isRemoteKvEnabled() && this.dirtyForRemote) {
      const saveRes = await saveRemoteDbStateDetailed(this.data);
      if (saveRes.ok) {
        this.dirtyForRemote = false;
        return true;
      }
      return false;
    }
    return true;
  }

  // --- Orders ---
  getOrders(): Order[] {
    return this.data.orders;
  }

  getActiveOrders(): Order[] {
    return this.data.orders.filter((o) => !o.deletedAt);
  }

  softDeleteOrder(id: string, adminUsername: string): Order | undefined {
    const order = this.getOrderById(id);
    if (!order || order.deletedAt) return undefined;
    order.deletedAt = new Date().toISOString();
    order.deletedByAdminName = adminUsername;
    order.adminHistory = [
      ...(order.adminHistory || []),
      {
        action: 'DELETE',
        adminId: adminUsername,
        adminUsername,
        timestamp: order.deletedAt,
      },
    ];
    this.saveSync();
    return order;
  }

  // --- Customer Notifications ---
  addCustomerNotification(notification: CustomerNotification): void {
    if (!this.data.notifications) {
      this.data.notifications = [];
    }
    this.data.notifications.unshift(notification);
    if (this.data.notifications.length > 1000) {
      this.data.notifications = this.data.notifications.slice(0, 1000);
    }
    this.saveSync();
  }

  getCustomerNotificationsForOrderIds(verifiedOrderIds: Set<string>): CustomerNotification[] {
    if (verifiedOrderIds.size === 0) return [];
    return (this.data.notifications || []).filter((n) => verifiedOrderIds.has(n.orderId));
  }

  markCustomerNotificationsRead(
    verifiedOrderIds: Set<string>,
    notificationIds?: string[]
  ): number {
    if (!this.data.notifications || verifiedOrderIds.size === 0) return 0;
    const idFilter =
      Array.isArray(notificationIds) && notificationIds.length > 0
        ? new Set(notificationIds)
        : null;
    let changed = 0;
    for (const n of this.data.notifications) {
      if (!verifiedOrderIds.has(n.orderId)) continue;
      if (idFilter && !idFilter.has(n.id)) continue;
      if (!n.isRead) {
        n.isRead = true;
        changed++;
      }
    }
    if (changed > 0) {
      this.saveSync();
    }
    return changed;
  }

  getOrderById(id: string): Order | undefined {
    const clean = id.trim().replace(/^#+/, '').toLowerCase();
    if (!clean) return undefined;
    return this.data.orders.find(
      (o) =>
        o.id.toLowerCase() === clean ||
        o.orderNumber.replace(/^#+/, '').toLowerCase() === clean
    );
  }

  getOrdersByEmail(email: string): Order[] {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) return [];
    return this.data.orders.filter(
      (o) => (o.customerEmail || '').trim().toLowerCase() === cleanEmail
    );
  }

  findOrderByProofHash(fileHash: string, excludeOrderId?: string): Order | undefined {
    return this.data.orders.find(
      (o) =>
        o.id !== excludeOrderId &&
        o.orderNumber !== excludeOrderId &&
        o.paymentProof?.fileHash === fileHash
    );
  }

  saveOrder(order: Order): void {
    const idx = this.data.orders.findIndex((o) => o.id === order.id);
    if (idx !== -1) {
      this.data.orders[idx] = order;
    } else {
      this.data.orders.unshift(order);
    }
    this.saveSync();
  }

  // --- Inventory ---
  getInventory(): InventoryItem[] {
    return this.data.inventory;
  }

  getAvailableStockForProduct(productId: string): number {
    let count = 0;
    for (const item of this.data.inventory) {
      if (item.productId === productId && item.status === 'AVAILABLE') {
        count++;
      }
    }
    return count;
  }

  /**
   * Single-pass O(M) inventory tally for all products (avoids N*M nested scans on /api/products).
   */
  getAvailableStockMap(): Map<string, number> {
    const map = new Map<string, number>();
    for (const item of this.data.inventory) {
      if (item.status === 'AVAILABLE') {
        map.set(item.productId, (map.get(item.productId) || 0) + 1);
      }
    }
    return map;
  }

  addInventoryItems(newItems: InventoryItem[]): void {
    this.data.inventory.push(...newItems);
    this.saveSync();
  }

  updateInventoryItem(item: InventoryItem): void {
    const idx = this.data.inventory.findIndex((i) => i.id === item.id);
    if (idx !== -1) {
      this.data.inventory[idx] = item;
      this.saveSync();
    }
  }

  // --- Webhooks Idempotency ---
  isWebhookProcessed(transactionId: string): boolean {
    return this.data.processedWebhooks.some(
      (w) => w.transactionId === transactionId
    );
  }

  recordProcessedWebhook(transactionId: string, orderId: string, amount: number): void {
    this.data.processedWebhooks.push({
      transactionId,
      orderId,
      receivedAt: new Date().toISOString(),
      amount,
    });
    this.saveSync();
  }

  // --- Admins & Audit Logs ---
  getAdminByIdentifier(identifier: string): AdminAccountRecord | undefined {
    const normalized = identifier.trim().toLowerCase();
    return (this.data.admins || []).find(
      (a) =>
        a.username.toLowerCase() === normalized ||
        (typeof a.email === 'string' && a.email.toLowerCase() === normalized)
    );
  }

  getAdminByUsername(username: string): AdminAccountRecord | undefined {
    return this.getAdminByIdentifier(username);
  }

  addAuditLog(log: AdminAuditLog): void {
    if (!this.data.adminAuditLogs) {
      this.data.adminAuditLogs = [];
    }
    this.data.adminAuditLogs.unshift(log);
    if (this.data.adminAuditLogs.length > 500) {
      this.data.adminAuditLogs = this.data.adminAuditLogs.slice(0, 500);
    }
    this.saveSync();
  }

  getAuditLogs(): AdminAuditLog[] {
    return this.data.adminAuditLogs || [];
  }

  // --- Customer Accounts & Reseller Roles ---
  getUsers(): CustomerAccountRecord[] {
    if (!Array.isArray(this.data.users)) {
      this.data.users = [];
    }
    return this.data.users;
  }

  getUserById(userId: string): CustomerAccountRecord | undefined {
    const cleanId = (userId || '').trim();
    if (!cleanId) return undefined;
    return this.getUsers().find((u) => u.id === cleanId);
  }

  getUserByEmail(email: string): CustomerAccountRecord | undefined {
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanEmail) return undefined;
    return this.getUsers().find((u) => u.email.toLowerCase() === cleanEmail);
  }

  saveUser(user: CustomerAccountRecord): CustomerAccountRecord {
    const users = this.getUsers();
    const idx = users.findIndex((u) => u.id === user.id);
    if (idx !== -1) {
      users[idx] = user;
    } else {
      users.unshift(user);
    }
    this.saveSync();
    return user;
  }

  setUserResellerStatus(userId: string, approved: boolean): CustomerAccountRecord | undefined {
    const user = this.getUserById(userId);
    if (!user) return undefined;
    const now = new Date().toISOString();
    user.role = approved ? 'reseller' : 'customer';
    user.is_reseller_approved = approved;
    if (approved) {
      user.reseller_approved_at = now;
      user.reseller_revoked_at = undefined;
    } else {
      user.reseller_revoked_at = now;
    }
    user.updatedAt = now;
    this.saveSync();
    return user;
  }

  // --- Reseller Applications ---
  getResellerApplications(): ResellerApplication[] {
    if (!Array.isArray(this.data.reseller_applications)) {
      this.data.reseller_applications = [];
    }
    return this.data.reseller_applications;
  }

  getResellerApplicationById(id: string): ResellerApplication | undefined {
    const clean = (id || '').trim().toLowerCase();
    if (!clean) return undefined;
    return this.getResellerApplications().find(
      (a) => a.id.toLowerCase() === clean || a.ticket_code.toLowerCase() === clean
    );
  }

  getResellerApplicationsByUserId(userId: string): ResellerApplication[] {
    const cleanId = (userId || '').trim();
    if (!cleanId) return [];
    return this.getResellerApplications().filter((a) => a.user_id === cleanId);
  }

  generateUniqueResellerTicketCode(): string {
    const existing = new Set(
      this.getResellerApplications().map((a) => (a.ticket_code || '').toUpperCase())
    );
    for (let i = 0; i < 25; i++) {
      const candidate = `RSL-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      if (!existing.has(candidate)) {
        return candidate;
      }
    }
    return `RSL-${Date.now().toString(36).slice(-6).toUpperCase()}`;
  }

  saveResellerApplication(app: ResellerApplication): ResellerApplication {
    const list = this.getResellerApplications();
    const idx = list.findIndex((a) => a.id === app.id);
    if (idx !== -1) {
      list[idx] = app;
    } else {
      list.unshift(app);
    }
    this.saveSync();
    return app;
  }

  // --- Website Visitor Analytics ---
  getVisitorCount(): number {
    return this.data.visitorStats?.totalUniqueUsers || 0;
  }

  recordWebsiteVisit(visitorId: string): { visitorCount: number; isNewVisitor: boolean } {
    const cleanId = visitorId.trim().slice(0, 80);
    if (!this.data.visitorStats || typeof this.data.visitorStats !== 'object') {
      this.data.visitorStats = { totalUniqueUsers: 0, totalVisits: 0, visitorIds: [] };
    }
    const stats = this.data.visitorStats;
    if (!Array.isArray(stats.visitorIds)) {
      stats.visitorIds = [];
    }

    stats.totalVisits = (stats.totalVisits || 0) + 1;
    let isNewVisitor = false;
    if (cleanId && !stats.visitorIds.includes(cleanId)) {
      stats.totalUniqueUsers = (stats.totalUniqueUsers || 0) + 1;
      stats.visitorIds.push(cleanId);
      if (stats.visitorIds.length > 5000) {
        stats.visitorIds = stats.visitorIds.slice(-5000);
      }
      isNewVisitor = true;
    }
    stats.updatedAt = new Date().toISOString();
    this.saveSync();
    return {
      visitorCount: stats.totalUniqueUsers || 0,
      isNewVisitor,
    };
  }

  // --- Recovery: Purge Compromised Order & Notification History ---
  purgeOrdersAndNotifications(adminUsername: string): number {
    const purgedCount = this.data.orders.length;
    this.data.orders = [];
    this.data.notifications = [];
    this.data.processedWebhooks = [];
    this.data.productOverrides = {};
    this.addAuditLog({
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      orderId: '-',
      orderNumber: '-',
      action: 'PURGE',
      adminId: adminUsername,
      adminUsername,
      reason: `Pemulihan database: membersihkan ${purgedCount} riwayat transaksi & notifikasi lama.`,
      timestamp: new Date().toISOString(),
    });
    return purgedCount;
  }

  // --- Static Clean Catalog (Product Editing Permanently Disabled for Integrity) ---
  private buildCleanCatalogProduct(
    base: Product,
    catalogGroup?: 'REGULAR' | 'FLASH_SALE' | 'BOTH'
  ): Product {
    const group: 'REGULAR' | 'FLASH_SALE' | 'BOTH' =
      catalogGroup ||
      (ALL_PRODUCTS.some((p) => p.id === base.id) && FLASH_SALE_PRODUCTS.some((p) => p.id === base.id)
        ? 'BOTH'
        : FLASH_SALE_PRODUCTS.some((p) => p.id === base.id)
        ? 'FLASH_SALE'
        : 'REGULAR');

    return {
      ...base,
      isActive: base.isActive ?? true,
      catalogGroup: group,
    };
  }

  getEffectiveAllProducts(): Product[] {
    return ALL_PRODUCTS.map((p) => this.buildCleanCatalogProduct(p));
  }

  getEffectiveFlashSaleProducts(): Product[] {
    return FLASH_SALE_PRODUCTS.map((p) => this.buildCleanCatalogProduct(p));
  }

  getEffectiveCustomerFavoriteProducts(): Product[] {
    return CUSTOMER_FAVORITE_PRODUCTS.map((p) => this.buildCleanCatalogProduct(p));
  }

  getAllEffectiveCatalogProducts(): Product[] {
    return CATALOG_PRODUCTS.map((p) => this.buildCleanCatalogProduct(p));
  }

  getEffectiveCatalogProduct(productId: string): Product | undefined {
    const base = findCatalogProduct(productId);
    return base ? this.buildCleanCatalogProduct(base) : undefined;
  }

  // Reset helper for testing
  resetDb(): void {
    const sessionSecret = this.data.sessionSecret || crypto.randomBytes(32).toString('hex');
    this.data = {
      orders: [],
      inventory: generateInitialInventory(),
      processedWebhooks: [],
      users: [],
      reseller_applications: [],
      admins: this.createInitialAdmins(),
      adminAuditLogs: [],
      productOverrides: {},
      notifications: [],
      visitorStats: { totalUniqueUsers: 0, totalVisits: 0, visitorIds: [] },
      sessionSecret,
    };
    setFallbackSessionSecret(sessionSecret);
    this.saveSync();
  }
}

export const db = new Database();
