import assert from 'node:assert/strict';
import http from 'node:http';
import zlib from 'node:zlib';
import fs from 'node:fs';
import path from 'node:path';
import { hashPasswordScrypt } from '../server/adminAuth.js';
import { getWritableDataDir } from '../server/dataDir.js';

let passed = 0;
let failed = 0;

async function runTest(name: string, fn: () => void | Promise<void>) {
  try {
    await fn();
    console.log(`✅ [PASS] ${name}`);
    passed++;
  } catch (err: any) {
    console.error(`❌ [FAIL] ${name}: ${err?.message || err}`);
    failed++;
  }
}

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makePngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function createValidPngDataUrl(seed = 1): string {
  const width = 200;
  const height = 200;
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;

  const rawRows: Buffer[] = [];
  for (let y = 0; y < height; y++) {
    const row = Buffer.alloc(1 + width * 3);
    row[0] = 0;
    for (let x = 0; x < width; x++) {
      const idx = 1 + x * 3;
      row[idx] = (x * 13 + y * 7 + seed * 31) & 0xff;
      row[idx + 1] = (x * 5 + y * 17 + seed * 19) & 0xff;
      row[idx + 2] = (x * 23 + y * 3 + seed * 11) & 0xff;
    }
    rawRows.push(row);
  }
  const idatData = zlib.deflateSync(Buffer.concat(rawRows));
  const pngBuf = Buffer.concat([
    sig,
    makePngChunk('IHDR', ihdr),
    makePngChunk('IDAT', idatData),
    makePngChunk('IEND', Buffer.alloc(0)),
  ]);
  return `data:image/png;base64,${pngBuf.toString('base64')}`;
}

async function main() {
  const TEST_ADMIN_EMAIL = 'test-admin@local.test';
  const TEST_ADMIN_PASSWORD = 'TestAdminPass#2026!';
  process.env.ADMIN_USERNAME = 'admin';
  process.env.ADMIN_EMAIL = TEST_ADMIN_EMAIL;
  process.env.ADMIN_PASSWORD_HASH = hashPasswordScrypt(TEST_ADMIN_PASSWORD);
  process.env.ADMIN_SESSION_SECRET = 'test-session-secret-only-0123456789abcdef0123456789abcdef';
  process.env.WEBHOOK_SECRET = 'test-webhook-secret-only-0123456789abcdef';

  const { app } = await import('../server/index.js');
  const { db, Database } = await import('../server/db.js');

  console.log('===============================================================');
  console.log('TEST INTEGRASI: ADMIN DASHBOARD (TRANSAKSI, PRODUK & KEAMANAN)');
  console.log('===============================================================');

  db.resetDb();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    let adminToken = '';
    let adminCookie = '';

    await runTest('1. Keamanan: Pelanggan/unauthenticated ditolak akses /api/admin/orders (401) & endpoint edit produk dihapus (404)', async () => {
      const r1 = await fetch(`${baseUrl}/api/admin/orders`);
      const r2 = await fetch(`${baseUrl}/api/admin/products`);
      const r3 = await fetch(`${baseUrl}/api/admin/products/chatgpt-plus`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Hacked', description: 'Hacked', priceIdr: 1000 }),
      });
      const r4 = await fetch(`${baseUrl}/api/admin/simulate-webhook`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: 'x', action: 'PAY_AND_FULFILL' }),
      });
      assert.equal(r1.status, 401);
      assert.equal(r2.status, 404);
      assert.equal(r3.status, 404);
      assert.equal(r4.status, 404);
    });

    await runTest('2. Admin Login berhasil dengan email terkonfigurasi (password ter-hash scrypt di DB, bukan plaintext) & Logout bekerja', async () => {
      const dbPath = path.join(getWritableDataDir(), 'db.json');
      const rawDbText = fs.readFileSync(dbPath, 'utf-8');
      assert.equal(rawDbText.includes(TEST_ADMIN_PASSWORD), false, 'Plaintext password must NEVER exist in db.json');

      const badLogin = await fetch(`${baseUrl}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: TEST_ADMIN_EMAIL, password: 'wrong-password' }),
      });
      assert.equal(badLogin.status, 401);

      const okLogin = await fetch(`${baseUrl}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: TEST_ADMIN_EMAIL, password: TEST_ADMIN_PASSWORD }),
      });
      assert.equal(okLogin.status, 200);
      const data = await okLogin.json();
      assert.equal(data.success, true);
      assert.equal(data.admin.username, 'admin');
      assert.equal(data.admin.email, TEST_ADMIN_EMAIL);
      assert.equal(data.admin.role, 'ADMIN');
      assert.ok(data.token);
      adminToken = data.token;
      adminCookie = okLogin.headers.get('set-cookie') || '';
      assert.ok(adminCookie.includes('buybits_admin_token='));

      const meRes = await fetch(`${baseUrl}/api/admin/me`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      assert.equal(meRes.status, 200);
      const meData = await meRes.json();
      assert.equal(meData.admin.email, TEST_ADMIN_EMAIL);

      const logoutRes = await fetch(`${baseUrl}/api/admin/logout`, { method: 'POST' });
      assert.equal(logoutRes.status, 200);
    });

    let orderA: any;
    let orderB: any;
    let orderC: any;

    await runTest('3. Checkout pelanggan masuk ke Monitoring Transaksi dengan invoice unik', async () => {
      const mkCheckout = async (idx: number) => {
        const res = await fetch(`${baseUrl}/api/orders/checkout`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerName: `Pelanggan ${idx}`,
            customerEmail: `pelanggan${idx}@buybits.xyz`,
            items: [{ product: { id: 'chatgpt-plus' }, quantity: 1 }],
            uniqueCode: 100 + idx,
          }),
        });
        assert.equal(res.status, 201);
        const body = await res.json();
        return body.order;
      };

      orderA = await mkCheckout(1);
      orderB = await mkCheckout(2);
      orderC = await mkCheckout(3);

      const invoiceSet = new Set([orderA.orderNumber, orderB.orderNumber, orderC.orderNumber]);
      assert.equal(invoiceSet.size, 3, 'Setiap transaksi harus punya nomor invoice unik');

      const adminRes = await fetch(`${baseUrl}/api/admin/orders`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      assert.equal(adminRes.status, 200);
      const adminData = await adminRes.json();
      assert.equal(adminData.orders.length, 3);
      assert.equal(adminData.stats.pendingTransactions, 3);
    });

    await runTest('4. Bukti transfer & kode referensi tersimpan & terlihat di dashboard', async () => {
      const upRes = await fetch(`${baseUrl}/api/orders/${orderA.id}/payment-proof`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerCode: 'KODE-REF-001',
          paymentProof: {
            imageUrl: createValidPngDataUrl(11),
            senderName: 'Pelanggan 1',
          },
        }),
      });
      assert.equal(upRes.status, 200);

      await fetch(`${baseUrl}/api/orders/${orderB.id}/payment-proof`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentProof: {
            imageUrl: createValidPngDataUrl(22),
            senderName: 'Pelanggan 2',
          },
        }),
      });

      const adminRes = await fetch(`${baseUrl}/api/admin/orders`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const adminData = await adminRes.json();
      const foundA = adminData.orders.find((o: any) => o.id === orderA.id);
      assert.ok(foundA?.paymentProof?.imageUrl?.startsWith('data:image/png;base64,'));
      assert.equal(foundA.status, 'PENDING');
    });

    await runTest('5. Admin ubah PENDING -> PAID & FAILED, cegah double-PAID, total pendapatan hanya dari PAID unik, tersimpan permanen', async () => {
      const paidRes = await fetch(`${baseUrl}/api/admin/orders/${orderA.id}/status`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ status: 'PAID' }),
      });
      assert.equal(paidRes.status, 200);
      const paidData = await paidRes.json();
      assert.equal(paidData.order.status, 'PAID');

      // Attempt double-PAID -> 409 Conflict
      const doublePaidRes = await fetch(`${baseUrl}/api/admin/orders/${orderA.id}/status`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ status: 'PAID' }),
      });
      assert.equal(doublePaidRes.status, 409);

      // Mark orderB -> FAILED with required reason
      const failRes = await fetch(`${baseUrl}/api/admin/orders/${orderB.id}/status`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ status: 'FAILED', reason: 'Bukti buram tidak valid' }),
      });
      assert.equal(failRes.status, 200);
      const failData = await failRes.json();
      assert.equal(failData.order.status, 'FAILED');
      assert.equal(failData.stats.totalPaidTransactions, 1);
      assert.equal(failData.stats.totalPaidRevenueIdr, orderA.finalTotalIdr);
      assert.equal(failData.stats.pendingTransactions, 1); // orderC still PENDING
      assert.equal(failData.stats.failedTransactions, 1); // orderB FAILED

      // Verify persistence across fresh Database instance reload from disk
      const freshDb = new Database();
      const reloadedA = freshDb.getOrderById(orderA.id);
      const reloadedB = freshDb.getOrderById(orderB.id);
      assert.equal(reloadedA?.status, 'PAID');
      assert.equal(reloadedB?.status, 'FAILED');
    });

    await runTest('5b. Lacak Pesanan publik dilindungi kepemilikan (token/email) & tampilkan status disetujui/ditolak admin', async () => {
      // Lookup without email or token must be blocked (403) so customers cannot view others' invoices
      const unauthRes = await fetch(
        `${baseUrl}/api/orders?orderNumber=${encodeURIComponent(`#${orderA.orderNumber}`)}`
      );
      assert.equal(unauthRes.status, 403);
      const unauthData = await unauthRes.json();
      assert.equal(unauthData.code, 'ACCESS_TOKEN_OR_EMAIL_REQUIRED');

      // Lookup with customerAccessToken succeeds
      const resA = await fetch(
        `${baseUrl}/api/orders?orderNumber=${encodeURIComponent(`#${orderA.orderNumber}`)}&token=${encodeURIComponent(orderA.customerAccessToken)}`
      );
      assert.equal(resA.status, 200);
      const dataA = await resA.json();
      assert.equal(dataA.order.status, 'PAID');
      assert.equal(dataA.order.verifiedByAdminName, 'admin');
      assert.equal(dataA.order.customerCode, 'KODE-REF-001');

      const resB = await fetch(
        `${baseUrl}/api/orders?orderNumber=${encodeURIComponent(`#${orderB.orderNumber}`)}&email=${encodeURIComponent(orderB.customerEmail)}`
      );
      assert.equal(resB.status, 200);
      const dataB = await resB.json();
      assert.equal(dataB.order.status, 'FAILED');
      assert.equal(dataB.order.rejectionReason, 'Bukti buram tidak valid');

      // Lookup by email alone returns matching orders for that email
      const resEmail = await fetch(
        `${baseUrl}/api/orders?email=${encodeURIComponent(orderA.customerEmail)}`
      );
      assert.equal(resEmail.status, 200);
      const dataEmail = await resEmail.json();
      assert.ok(Array.isArray(dataEmail.orders) && dataEmail.orders.length >= 1);
      assert.equal(dataEmail.orders[0].status, 'PAID');
    });

    await runTest('6 & 7. Fitur Edit Produk dinonaktifkan (404), katalog asli bersih pulih, & Remote KV terkompromi dibersihkan otomatis', async () => {
      // Even an authenticated admin cannot mutate products via removed /api/admin/products routes
      const editRes = await fetch(`${baseUrl}/api/admin/products/chatgpt-plus`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          name: 'Hacked Name',
          description: 'Hacked Description',
          priceIdr: 1000,
          imageUrl: 'https://evil.example/bad.png',
        }),
      });
      assert.equal(editRes.status, 404);

      const admProdsRes = await fetch(`${baseUrl}/api/admin/products`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      assert.equal(admProdsRes.status, 404);

      // Public catalog always serves verified clean static seed data
      const pubRes = await fetch(`${baseUrl}/api/products`);
      assert.equal(pubRes.status, 200);
      const pubData = await pubRes.json();
      const pubProd = pubData.products.find((p: any) => p.id === 'chatgpt-plus');
      assert.equal(pubProd.name, 'ChatGPT Plus');
      assert.equal(pubProd.imageUrl, undefined);

      // Checkout uses exact server catalog price + uniqueCode
      const coRes = await fetch(`${baseUrl}/api/orders/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: 'Price Check User',
          customerEmail: 'pricecheck@buybits.xyz',
          items: [{ product: { id: 'chatgpt-plus' }, quantity: 1 }],
          uniqueCode: 321,
        }),
      });
      assert.equal(coRes.status, 201);
      const coData = await coRes.json();
      assert.equal(coData.order.items[0].product.name, 'ChatGPT Plus');
      assert.equal(coData.finalTotalIdr % 1000, 321);
    });

    await runTest('8. Notifikasi pelanggan terisolasi per token invoice, persisten saat refresh, & bisa ditandai sudah dibaca', async () => {
      // Customer A fetches notifications using only orderA token
      const notifResA = await fetch(`${baseUrl}/api/customer/notifications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accessTokens: [{ orderId: orderA.id, token: orderA.customerAccessToken }],
        }),
      });
      assert.equal(notifResA.status, 200);
      const notifDataA = await notifResA.json();
      assert.equal(notifDataA.notifications.length, 1);
      assert.equal(notifDataA.unreadCount, 1);
      assert.equal(notifDataA.notifications[0].orderId, orderA.id);
      assert.equal(notifDataA.notifications[0].status, 'PAID');

      // Forged token or wrong orderId+token pair never leaks Customer B's notification
      const forgedRes = await fetch(`${baseUrl}/api/customer/notifications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accessTokens: [{ orderId: orderB.id, token: orderA.customerAccessToken }],
        }),
      });
      const forgedData = await forgedRes.json();
      assert.equal(forgedData.notifications.length, 0);

      // Customer B gets rejection notification only
      const notifResB = await fetch(`${baseUrl}/api/customer/notifications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accessTokens: [{ orderId: orderB.id, token: orderB.customerAccessToken }],
        }),
      });
      const notifDataB = await notifResB.json();
      assert.equal(notifDataB.notifications.length, 1);
      assert.equal(notifDataB.notifications[0].status, 'FAILED');
      assert.ok(String(notifDataB.notifications[0].rejectionReason).includes('Bukti buram tidak valid'));

      // Mark Customer A notification as read & verify persistence across fresh Database instance
      const readRes = await fetch(`${baseUrl}/api/customer/notifications/read`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accessTokens: [{ orderId: orderA.id, token: orderA.customerAccessToken }],
          notificationIds: [notifDataA.notifications[0].id],
        }),
      });
      assert.equal(readRes.status, 200);

      const reloadedDb = new Database();
      const reloadedNotifs = reloadedDb.getCustomerNotificationsForOrderIds(new Set([orderA.id]));
      assert.equal(reloadedNotifs.length, 1);
      assert.equal(reloadedNotifs[0].isRead, true);
    });

    await runTest('9. Soft Delete (HAPUS) hapus 1 riwayat PAID/FAILED tanpa sentuh order lain & update Total PAID', async () => {
      // Cannot delete PENDING orderC
      const delPending = await fetch(`${baseUrl}/api/admin/orders/${orderC.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      assert.equal(delPending.status, 400);

      // Delete PAID orderA -> removes orderA from active list, drops Total PAID revenue, preserves audit record
      const delA = await fetch(`${baseUrl}/api/admin/orders/${orderA.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      assert.equal(delA.status, 200);
      const delAData = await delA.json();
      assert.equal(delAData.stats.totalPaidTransactions, 0);
      assert.equal(delAData.stats.totalPaidRevenueIdr, 0);
      assert.equal(delAData.stats.failedTransactions, 1);
      assert.equal(delAData.stats.pendingTransactions, 2); // orderC + checkout price-check order

      // Admin active orders exclude orderA, keep orderB & orderC; deletedOrders exposes orderA
      const activeRes = await fetch(`${baseUrl}/api/admin/orders`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const activeData = await activeRes.json();
      assert.equal(activeData.orders.some((o: any) => o.id === orderA.id), false);
      assert.equal(activeData.orders.some((o: any) => o.id === orderB.id), true);
      assert.equal(activeData.orders.some((o: any) => o.id === orderC.id), true);
      assert.equal(activeData.deletedOrders.some((o: any) => o.id === orderA.id), true);

      // Soft delete preserved record with deletedAt in persisted DB
      const checkDb = new Database();
      const softDeletedA = checkDb.getOrderById(orderA.id);
      assert.ok(softDeletedA?.deletedAt);
      assert.equal(softDeletedA?.deletedByAdminName, 'admin');

      // Delete FAILED orderB -> drops failed count to 0, leaves orderC & other orders intact
      const delB = await fetch(`${baseUrl}/api/admin/orders/${orderB.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      assert.equal(delB.status, 200);
      const delBData = await delB.json();
      assert.equal(delBData.stats.failedTransactions, 0);
      assert.equal(delBData.stats.pendingTransactions, 2);

      // Restore all soft-deleted PAID orders (restores orderA only, leaves FAILED orderB in archive)
      const restoreRes = await fetch(`${baseUrl}/api/admin/orders/restore`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ restoreAllPaid: true }),
      });
      assert.equal(restoreRes.status, 200);
      const restoreData = await restoreRes.json();
      assert.equal(restoreData.restoredCount, 1);
      assert.equal(restoreData.orders.some((o: any) => o.id === orderA.id), true);
      assert.equal(restoreData.deletedOrders.some((o: any) => o.id === orderB.id), true);
      assert.equal(restoreData.stats.totalPaidTransactions, 1);
      assert.equal(restoreData.stats.totalPaidRevenueIdr, orderA.finalTotalIdr);
    });

    await runTest('10. Remote KV Store persistence menyinkronkan data antar instance terpisah (simulasi Vercel Serverless)', async () => {
      const kvMemory = new Map<string, string>();
      const kvServer = http.createServer((req, res) => {
        if (req.method === 'GET' && req.url?.startsWith('/get/')) {
          const key = decodeURIComponent(req.url.slice('/get/'.length));
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ result: kvMemory.get(key) ?? null }));
          return;
        }
        if (req.method === 'POST') {
          let body = '';
          req.on('data', (chunk) => {
            body += chunk.toString();
          });
          req.on('end', () => {
            try {
              const parsed = JSON.parse(body);
              if (Array.isArray(parsed) && parsed[0] === 'SET') {
                kvMemory.set(String(parsed[1]), String(parsed[2]));
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ result: 'OK' }));
                return;
              }
            } catch {
              // ignore
            }
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Invalid command' }));
          });
          return;
        }
        res.writeHead(404);
        res.end();
      });

      await new Promise<void>((resolve) => kvServer.listen(0, '127.0.0.1', () => resolve()));
      const kvAddr = kvServer.address() as { port: number };
      const prevUrl = process.env.UPSTASH_REDIS_REST_URL;
      const prevToken = process.env.UPSTASH_REDIS_REST_TOKEN;
      process.env.UPSTASH_REDIS_REST_URL = `http://127.0.0.1:${kvAddr.port}`;
      process.env.UPSTASH_REDIS_REST_TOKEN = 'test-kv-token';

      try {
        const db1 = new Database();
        assert.equal(db1.getStorageMode(), 'REMOTE_KV');
        await db1.ensureReady();
        db1.saveOrder({
          id: 'KV-TEST-001',
          orderNumber: 'AIS-KV001',
          customerName: 'Cloud Sync Tester',
          customerEmail: 'kv@buybits.xyz',
          items: [
            {
              product: { id: 'chatgpt-plus', name: 'ChatGPT Plus', priceIdr: 25000 } as any,
              quantity: 1,
              finalPriceUsd: 1.5,
              isFlashSale: false,
            },
          ],
          totalUsd: 1.5,
          totalIdr: 25000,
          exchangeRate: 16500,
          uniqueCode: 111,
          finalTotalIdr: 25111,
          status: 'PAID',
          paymentMethod: 'QRIS',
          createdAt: new Date().toISOString(),
          expiresAt: new Date(Date.now() + 3600000).toISOString(),
          verifiedAt: new Date().toISOString(),
          verifiedByAdminName: 'admin',
        });
        await db1.flushPersistence();

        // Simulate second serverless container with wiped local db.json
        const dbFilePath = path.join(getWritableDataDir(), 'db.json');
        if (fs.existsSync(dbFilePath)) {
          fs.writeFileSync(dbFilePath, JSON.stringify({ orders: [], productOverrides: {}, adminAuditLogs: [], notifications: [] }));
        }
        const db2 = new Database();
        await db2.ensureReady();
        const hydrated = db2.getOrderById('KV-TEST-001');
        assert.equal(hydrated?.orderNumber, 'AIS-KV001');
        assert.equal(hydrated?.status, 'PAID');
      } finally {
        if (prevUrl === undefined) delete process.env.UPSTASH_REDIS_REST_URL;
        else process.env.UPSTASH_REDIS_REST_URL = prevUrl;
        if (prevToken === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN;
        else process.env.UPSTASH_REDIS_REST_TOKEN = prevToken;
        kvServer.close();
      }
    });

    await runTest('11. Visitor Counter mencatat user unik persisten & tampil di GET /api/admin/orders', async () => {
      const v1Res = await fetch(`${baseUrl}/api/analytics/visit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visitorId: 'user-browser-1' }),
      });
      assert.equal(v1Res.status, 200);
      const v1Data = await v1Res.json();
      assert.equal(v1Data.visitorCount, 1);
      assert.equal(v1Data.isNewVisitor, true);

      // Same visitorId should not inflate unique user count
      const v1DupRes = await fetch(`${baseUrl}/api/analytics/visit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visitorId: 'user-browser-1' }),
      });
      const v1DupData = await v1DupRes.json();
      assert.equal(v1DupData.visitorCount, 1);
      assert.equal(v1DupData.isNewVisitor, false);

      // Different visitorId increments count
      const v2Res = await fetch(`${baseUrl}/api/analytics/visit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visitorId: 'user-browser-2' }),
      });
      const v2Data = await v2Res.json();
      assert.equal(v2Data.visitorCount, 2);
      assert.equal(v2Data.isNewVisitor, true);

      const adminRes = await fetch(`${baseUrl}/api/admin/orders`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const adminData = await adminRes.json();
      assert.equal(adminData.visitorCount, 2);

      // Persists across fresh Database instance
      const reloadedDb = new Database();
      assert.equal(reloadedDb.getVisitorCount(), 2);
    });

    await runTest('12. Keamanan Webhook (wajib signature 401), pembersihan productOverrides terkompromi, & /api/admin/orders/purge', async () => {
      // Unauthenticated webhook without signature MUST fail (401)
      const webhookNoSig = await fetch(`${baseUrl}/api/webhooks/payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: orderC.id,
          amount: orderC.finalTotalIdr,
          transactionId: 'tx-attack-nosig',
          status: 'PAID',
        }),
      });
      assert.equal(webhookNoSig.status, 401);

      // Tampered productOverrides injected in remote KV state is automatically purged on ensureReady
      const kvMemory = new Map<string, string>();
      kvMemory.set(
        'buybits:db:v1',
        JSON.stringify({
          orders: [],
          productOverrides: {
            'chatgpt-plus': {
              name: 'TAMPERED_NAME',
              description: 'TAMPERED_DESC',
              imageUrl: 'https://evil.example/bad.jpg',
            },
          },
          notifications: [],
        })
      );
      const kvServer2 = http.createServer((req, res) => {
        if (req.method === 'GET' && req.url?.startsWith('/get/')) {
          const key = decodeURIComponent(req.url.slice('/get/'.length));
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ result: kvMemory.get(key) ?? null }));
          return;
        }
        if (req.method === 'POST') {
          let body = '';
          req.on('data', (chunk) => {
            body += chunk.toString();
          });
          req.on('end', () => {
            try {
              const parsed = JSON.parse(body);
              if (Array.isArray(parsed) && parsed[0] === 'SET') {
                kvMemory.set(String(parsed[1]), String(parsed[2]));
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ result: 'OK' }));
                return;
              }
            } catch {
              // ignore
            }
            res.writeHead(400);
            res.end();
          });
          return;
        }
        res.writeHead(404);
        res.end();
      });

      await new Promise<void>((resolve) => kvServer2.listen(0, '127.0.0.1', resolve));
      const addr2 = kvServer2.address() as { port: number };
      const prevUrl = process.env.UPSTASH_REDIS_REST_URL;
      const prevToken = process.env.UPSTASH_REDIS_REST_TOKEN;
      process.env.UPSTASH_REDIS_REST_URL = `http://127.0.0.1:${addr2.port}`;
      process.env.UPSTASH_REDIS_REST_TOKEN = 'test-kv-token';
      try {
        const recoveryDb = new Database();
        await recoveryDb.ensureReady();
        const recoveredProduct = recoveryDb.getEffectiveCatalogProduct('chatgpt-plus');
        assert.equal(recoveredProduct?.name, 'ChatGPT Plus');
        const cleanedRemote = JSON.parse(kvMemory.get('buybits:db:v1') || '{}');
        assert.deepEqual(cleanedRemote.productOverrides, {});
      } finally {
        if (prevUrl === undefined) delete process.env.UPSTASH_REDIS_REST_URL;
        else process.env.UPSTASH_REDIS_REST_URL = prevUrl;
        if (prevToken === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN;
        else process.env.UPSTASH_REDIS_REST_TOKEN = prevToken;
        kvServer2.close();
      }

      // Admin purge endpoint requires auth & explicit confirmation string
      const unauthPurge = await fetch(`${baseUrl}/api/admin/orders/purge`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmation: 'PULIHKAN_RIWAYAT_BERSIH' }),
      });
      assert.equal(unauthPurge.status, 401);

      const badConfirmPurge = await fetch(`${baseUrl}/api/admin/orders/purge`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ confirmation: 'WRONG' }),
      });
      assert.equal(badConfirmPurge.status, 400);

      const purgeRes = await fetch(`${baseUrl}/api/admin/orders/purge`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ confirmation: 'PULIHKAN_RIWAYAT_BERSIH' }),
      });
      assert.equal(purgeRes.status, 200);
      const purgeData = await purgeRes.json();
      assert.equal(purgeData.orders.length, 0);
      assert.equal(purgeData.stats.pendingTransactions, 0);
    });
  } finally {
    server.close();
    db.resetDb();
  }

  console.log('===============================================================');
  console.log(`HASIL ADMIN TEST: ${passed} LULUS, ${failed} GAGAL (Total: ${passed + failed})`);
  console.log('===============================================================');
  process.exit(failed > 0 ? 1 : 0);
}

main();
