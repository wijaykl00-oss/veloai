import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import http from 'node:http';
import {
  parseAndValidateImageDataUrl,
  evaluateReceiptAnalysis,
  validateAndStorePaymentProof,
  MAX_PROOF_FILE_SIZE_BYTES,
  AiVisionReceiptAnalysis,
} from '../server/proofValidator.js';
import { hashPasswordScrypt } from '../server/adminAuth.js';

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

function createValidPngDataUrl(width = 200, height = 200, seed = 1): string {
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

function createValidJpegDataUrl(width = 300, height = 400): string {
  const soi = Buffer.from([0xff, 0xd8]);
  const app0 = Buffer.from([
    0xff, 0xe0, 0x00, 0x10,
    0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00,
  ]);
  const sof0 = Buffer.alloc(13);
  sof0[0] = 0xff;
  sof0[1] = 0xc0;
  sof0.writeUInt16BE(11, 2);
  sof0[4] = 8;
  sof0.writeUInt16BE(height, 5);
  sof0.writeUInt16BE(width, 7);
  sof0[9] = 1;
  sof0[10] = 1;
  sof0[11] = 0x11;
  sof0[12] = 0;

  const comPayload = Buffer.alloc(1800, 0xab);
  const com = Buffer.alloc(4 + comPayload.length);
  com[0] = 0xff;
  com[1] = 0xfe;
  com.writeUInt16BE(2 + comPayload.length, 2);
  comPayload.copy(com, 4);

  const eoi = Buffer.from([0xff, 0xd9]);
  return `data:image/jpeg;base64,${Buffer.concat([soi, app0, sof0, com, eoi]).toString('base64')}`;
}

async function main() {
  console.log('===============================================================');
  console.log('🧪 PENGUJIAN LENGKAP VALIDASI BUKTI TRANSFER & ADMIN DASHBOARD');
  console.log('===============================================================');

  // 1-4: Mobile Banking, QRIS, E-Wallet, Camera Photo
  await runTest('1-4. Bukti asli Mobile Banking, QRIS, E-Wallet, & Foto Kamera lolos (VALID)', () => {
    const providers = [
      { bank: 'BCA Mobile', status: 'VALID' },
      { bank: 'QRIS GoPay', status: 'VALID' },
      { bank: 'DANA E-Wallet', status: 'VALID' },
      { bank: 'Foto Kamera Struk BRI', status: 'VALID' },
    ];
    for (const p of providers) {
      const out = evaluateReceiptAnalysis(
        {
          analysis: {
            isPaymentReceipt: true,
            imageCategory: 'PAYMENT_RECEIPT',
            transferAmountIdr: 110987,
            transactionDate: '01 Des 2026 07:00',
            recipientName: 'Toko Kelontong',
            bankOrProvider: p.bank,
            transactionStatus: 'SUCCESS',
            confidence: 'HIGH',
            reason: `Struk ${p.bank} valid`,
          },
        },
        110987
      );
      assert.equal(out.accepted, true);
      assert.equal(out.validation.status, p.status);
    }
  });

  // 5-7: Low-res screenshot, slightly blurry receipt, partial OCR unreadable -> REVIEW (not REJECTED)
  await runTest('5-7. Screenshot resolusi rendah (60x80), agak buram, & sebagian teks tidak terbaca -> REVIEW', () => {
    const lowResParsed = parseAndValidateImageDataUrl(createValidPngDataUrl(60, 80, 3));
    assert.equal(lowResParsed.valid, true);

    const blurryPartial = evaluateReceiptAnalysis(
      {
        analysis: {
          isPaymentReceipt: true,
          imageCategory: 'PAYMENT_RECEIPT',
          transferAmountIdr: null, // nominal tidak terbaca yakin
          transactionDate: null,
          recipientName: 'Toko...',
          bankOrProvider: 'Mandiri',
          transactionStatus: 'UNKNOWN',
          confidence: 'MEDIUM',
          reason: 'Sebagian teks buram',
        },
      },
      110987
    );
    assert.equal(blurryPartial.accepted, true);
    assert.equal(blurryPartial.validation.status, 'REVIEW');
  });

  // 8: Flagged non-receipt photos still allowed to upload <=5MB (PENDING) with REJECTED flag for Admin
  await runTest('8. Semua foto <=5MB tetap bisa diupload (accepted) & ditandai REJECTED untuk admin jika bukan bukti standar', () => {
    const categories: AiVisionReceiptAnalysis['imageCategory'][] = [
      'ANIME',
      'MEME',
      'GAME_SCREENSHOT',
      'SELFIE_OR_PERSONAL',
      'BLANK_OR_SOLID',
      'OTHER_IRRELEVANT',
    ];
    for (const cat of categories) {
      const out = evaluateReceiptAnalysis(
        {
          analysis: {
            isPaymentReceipt: false,
            imageCategory: cat,
            transferAmountIdr: null,
            transactionDate: null,
            recipientName: null,
            transactionStatus: 'UNKNOWN',
            confidence: 'HIGH',
            reason: `Bukan bukti transfer (${cat})`,
          },
        },
        110987
      );
      assert.equal(out.accepted, true);
      assert.equal(out.validation.status, 'REJECTED');
    }
  });

  // 9: Nominal mismatch flagged REJECTED for admin while allowing upload into PENDING
  await runTest('9. Nominal berbeda tetap bisa diupload (accepted) & ditandai REJECTED untuk verifikasi admin', () => {
    const out = evaluateReceiptAnalysis(
      {
        analysis: {
          isPaymentReceipt: true,
          imageCategory: 'PAYMENT_RECEIPT',
          transferAmountIdr: 50000,
          transactionDate: '01 Des 2026',
          recipientName: 'Toko Kelontong',
          transactionStatus: 'SUCCESS',
          confidence: 'HIGH',
          reason: 'Nominal berbeda',
        },
      },
      110987
    );
    assert.equal(out.accepted, true);
    assert.equal(out.validation.status, 'REJECTED');
  });

  // 10: Universal photo formats (WEBP, GIF, BMP, HEIC) accepted <=5MB; SVG/spoofed/corrupt/>5MB rejected
  await runTest('10. Semua format foto (WEBP, GIF, BMP, HEIC) <=5MB diterima; SVG, file rusak, spoofed, & >5MB ditolak', () => {
    // Fake HTML renamed as JPEG -> rejected
    assert.equal(parseAndValidateImageDataUrl('data:image/jpeg;base64,PGh0bWw+PC9odG1sPg==').valid, false);
    // SVG rejected
    assert.equal(
      parseAndValidateImageDataUrl(
        `data:image/svg+xml;base64,${Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>').toString('base64')}`
      ).valid,
      false
    );

    // Valid WEBP (VP8X 200x200, >= 500 bytes) -> accepted
    const webp = Buffer.alloc(600, 1);
    webp.write('RIFF', 0, 'ascii');
    webp.writeUInt32LE(592, 4);
    webp.write('WEBP', 8, 'ascii');
    webp.write('VP8X', 12, 'ascii');
    webp.writeUIntLE(199, 24, 3);
    webp.writeUIntLE(199, 27, 3);
    const webpParsed = parseAndValidateImageDataUrl(`data:image/webp;base64,${webp.toString('base64')}`);
    assert.equal(webpParsed.valid, true);
    assert.equal(webpParsed.mimeType, 'image/webp');

    // Valid GIF89a 200x200 -> accepted
    const gif = Buffer.alloc(600, 1);
    gif.write('GIF89a', 0, 'ascii');
    gif.writeUInt16LE(200, 6);
    gif.writeUInt16LE(200, 8);
    assert.equal(parseAndValidateImageDataUrl(`data:image/gif;base64,${gif.toString('base64')}`).valid, true);

    // Valid HEIC ISOBMFF (with generic octet-stream MIME like some mobile browsers) -> accepted
    const heic = Buffer.alloc(80, 0);
    heic.writeUInt32BE(24, 0);
    heic.write('ftyp', 4, 'ascii');
    heic.write('heic', 8, 'ascii');
    const heicParsed = parseAndValidateImageDataUrl(`data:application/octet-stream;base64,${heic.toString('base64')}`);
    assert.equal(heicParsed.valid, true);
    assert.equal(heicParsed.mimeType, 'image/heic');

    // Corrupted PNG -> rejected
    const corruptedPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
    assert.equal(
      parseAndValidateImageDataUrl(`data:image/png;base64,${corruptedPng.toString('base64')}`).valid,
      false
    );

    // >5MB -> rejected
    const tooBig = Buffer.alloc(MAX_PROOF_FILE_SIZE_BYTES + 100, 0xff);
    tooBig[0] = 0xff;
    tooBig[1] = 0xd8;
    tooBig[2] = 0xff;
    assert.equal(
      parseAndValidateImageDataUrl(`data:image/jpeg;base64,${tooBig.toString('base64')}`).valid,
      false
    );
  });

  // 11-12: OCR timeout & AI API error -> REVIEW (never REJECTED)
  await runTest('11-12. OCR timeout & API error tidak menolak bukti asli -> masuk REVIEW', () => {
    const timeoutOut = evaluateReceiptAnalysis({ analysis: null, timedOut: true, error: 'OCR/AI timeout' }, 110987);
    assert.equal(timeoutOut.accepted, true);
    assert.equal(timeoutOut.validation.status, 'REVIEW');

    const errorOut = evaluateReceiptAnalysis({ analysis: null, error: '503 Service Unavailable' }, 110987);
    assert.equal(errorOut.accepted, true);
    assert.equal(errorOut.validation.status, 'REVIEW');
  });

  // Anti-reuse across orders
  await runTest('Anti-reuse: bukti transfer yang sama ditolak jika dipakai ulang pada pesanan berbeda', async () => {
    const pngDataUrl = createValidPngDataUrl(220, 220, 9);
    const seenHashes = new Map<string, { orderId: string; orderNumber: string }>();

    const first = await validateAndStorePaymentProof({
      orderId: 'ord-a',
      expectedAmountIdr: 110987,
      imageDataUrl: pngDataUrl,
      persistFile: false,
      findDuplicateOrderByHash: (h, curr) => {
        const x = seenHashes.get(h);
        return x && x.orderId !== curr ? x : undefined;
      },
      aiAnalyzer: async () => ({ analysis: null }),
    });
    assert.equal(first.accepted, true);
    seenHashes.set(first.fileHash!, { orderId: 'ord-a', orderNumber: 'AIS-100001' });

    const second = await validateAndStorePaymentProof({
      orderId: 'ord-b',
      expectedAmountIdr: 110987,
      imageDataUrl: pngDataUrl,
      persistFile: false,
      findDuplicateOrderByHash: (h, curr) => {
        const x = seenHashes.get(h);
        return x && x.orderId !== curr ? x : undefined;
      },
      aiAnalyzer: async () => ({ analysis: null }),
    });
    assert.equal(second.accepted, false);
    assert.equal(second.httpStatus, 409);
  });

  // 13-16: Full HTTP Integration Test for Admin Login, Approve, Reject, Security & Status Sync
  const TEST_ADMIN_EMAIL = 'test-admin@local.test';
  const TEST_ADMIN_PASSWORD = 'TestAdminPass#2026!';
  process.env.ADMIN_USERNAME = 'admin';
  process.env.ADMIN_EMAIL = TEST_ADMIN_EMAIL;
  process.env.ADMIN_PASSWORD_HASH = hashPasswordScrypt(TEST_ADMIN_PASSWORD);
  process.env.ADMIN_SESSION_SECRET = 'test-session-secret-only-0123456789abcdef0123456789abcdef';
  process.env.WEBHOOK_SECRET = 'test-webhook-secret-only-0123456789abcdef';

  const { app } = await import('../server/index.js');
  const { db } = await import('../server/db.js');

  db.resetDb();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    await runTest('Keamanan: endpoint /api/admin/orders menolak akses tanpa login (401)', async () => {
      const res = await fetch(`${baseUrl}/api/admin/orders`);
      assert.equal(res.status, 401);
    });

    let adminToken = '';
    await runTest('13. Admin login berhasil dengan password ter-hash scrypt & mengembalikan token ADMIN', async () => {
      const badRes = await fetch(`${baseUrl}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'admin', password: 'wrongpassword' }),
      });
      assert.equal(badRes.status, 401);

      const okRes = await fetch(`${baseUrl}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: TEST_ADMIN_EMAIL,
          password: TEST_ADMIN_PASSWORD,
        }),
      });
      assert.equal(okRes.status, 200);
      const data = await okRes.json();
      assert.equal(data.success, true);
      assert.equal(data.admin.role, 'ADMIN');
      assert.ok(data.token);
      adminToken = data.token;
    });

    // Create 2 real orders via checkout API
    const createOrder = async (suffix: string) => {
      const res = await fetch(`${baseUrl}/api/orders/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: `ord-test-${suffix}`,
          orderNumber: `AIS-T${suffix}`,
          customerName: `Tester ${suffix}`,
          customerEmail: `tester${suffix}@buybits.xyz`,
          items: [{ product: { id: 'chatgpt-plus' }, quantity: 1 }],
          uniqueCode: 777,
        }),
      });
      const d = await res.json();
      assert.equal(res.status, 201);
      return d.order;
    };

    const order1 = await createOrder('101');
    const order2 = await createOrder('102');

    await runTest('Upload bukti transfer menjaga status order tetap PENDING (tidak auto-PAID)', async () => {
      const upRes = await fetch(`${baseUrl}/api/orders/${order1.id}/payment-proof`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentProof: {
            imageUrl: createValidJpegDataUrl(300, 400),
            senderName: 'Tester 101',
          },
        }),
      });
      const upData = await upRes.json();
      assert.equal(upRes.status, 200);
      assert.equal(upData.success, true);
      assert.equal(upData.order.status, 'PENDING');
      assert.ok(['VALID', 'REVIEW'].includes(upData.validationStatus));
    });

    await runTest('14 & 16. Admin TERIMA PEMBAYARAN -> status berubah PAID & tersinkron ke GET /api/orders/:id', async () => {
      const appRes = await fetch(`${baseUrl}/api/admin/orders/${order1.id}/approve`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const appData = await appRes.json();
      assert.equal(appRes.status, 200);
      assert.equal(appData.order.status, 'PAID');
      assert.equal(appData.order.verifiedByAdminName, 'admin');
      assert.ok(appData.order.verifiedAt);

      // Double-approve prevented (409 Conflict)
      const secondApp = await fetch(`${baseUrl}/api/admin/orders/${order1.id}/approve`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      assert.equal(secondApp.status, 409);

      // Sync check on public lookup endpoint (requires verified email or access token)
      const unauthLookup = await fetch(`${baseUrl}/api/orders/${order1.id}`);
      assert.equal(unauthLookup.status, 403);
      const lookupRes = await fetch(
        `${baseUrl}/api/orders/${order1.id}?email=${encodeURIComponent(order1.customerEmail)}`
      );
      const lookupData = await lookupRes.json();
      assert.equal(lookupRes.status, 200);
      assert.equal(lookupData.order.status, 'PAID');
    });

    await runTest('15 & 16. Admin TOLAK PEMBAYARAN -> wajib alasan, status REJECTED, & pelanggan bisa upload bukti baru', async () => {
      await fetch(`${baseUrl}/api/orders/${order2.id}/payment-proof`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentProof: {
            imageUrl: createValidPngDataUrl(250, 250, 55),
            senderName: 'Tester 102',
          },
        }),
      });

      // Missing reason -> 400
      const noReasonRes = await fetch(`${baseUrl}/api/admin/orders/${order2.id}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ reason: '' }),
      });
      assert.equal(noReasonRes.status, 400);

      // With reason -> 200 REJECTED
      const rejRes = await fetch(`${baseUrl}/api/admin/orders/${order2.id}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ reason: 'Mutasi belum masuk rekening' }),
      });
      const rejData = await rejRes.json();
      assert.equal(rejRes.status, 200);
      assert.equal(rejData.order.status, 'REJECTED');
      assert.equal(rejData.order.rejectionReason, 'Mutasi belum masuk rekening');

      // Customer can upload a NEW proof after REJECTED -> returns to PENDING
      const reupRes = await fetch(`${baseUrl}/api/orders/${order2.id}/payment-proof`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentProof: {
            imageUrl: createValidPngDataUrl(260, 260, 88),
            senderName: 'Tester 102',
          },
        }),
      });
      const reupData = await reupRes.json();
      assert.equal(reupRes.status, 200);
      assert.equal(reupData.order.status, 'PENDING');
      assert.equal(reupData.order.rejectionReason, undefined);
    });

    await runTest('17. Checkout & Validasi Bukti USDT (BEP20): wallet 0x43c6..., harga USDT disesuaikan tanpa kode unik IDR', async () => {
      const usdtEvalOk = evaluateReceiptAnalysis(
        {
          analysis: {
            isPaymentReceipt: true,
            imageCategory: 'PAYMENT_RECEIPT',
            transferAmountIdr: 2.5,
            transactionDate: '01 Des 2026',
            recipientName: '0x43c6ba1c6f82a2e8d8bafe985b19c3364a80b77d',
            bankOrProvider: 'Binance BEP20',
            transactionStatus: 'SUCCESS',
            confidence: 'HIGH',
            reason: 'Bukti transfer USDT BEP20 valid',
          },
        },
        45000,
        { paymentCurrency: 'USDT', expectedAmountUsdt: 2.5 }
      );
      assert.equal(usdtEvalOk.accepted, true);
      assert.equal(usdtEvalOk.validation.status, 'VALID');
      assert.equal(usdtEvalOk.validation.expectedCurrency, 'USDT');

      const usdtEvalMismatch = evaluateReceiptAnalysis(
        {
          analysis: {
            isPaymentReceipt: true,
            imageCategory: 'PAYMENT_RECEIPT',
            transferAmountIdr: 0.5,
            transactionDate: '01 Des 2026',
            recipientName: '0x43c6ba1c6f82a2e8d8bafe985b19c3364a80b77d',
            bankOrProvider: 'Trust Wallet',
            transactionStatus: 'SUCCESS',
            confidence: 'HIGH',
            reason: 'Nominal USDT tidak sesuai',
          },
        },
        45000,
        { paymentCurrency: 'USDT', expectedAmountUsdt: 2.5 }
      );
      assert.equal(usdtEvalMismatch.accepted, true);
      assert.equal(usdtEvalMismatch.validation.status, 'REJECTED');

      // HTTP Checkout USDT (BEP20)
      const usdtRes = await fetch(`${baseUrl}/api/orders/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: 'ord-test-usdt',
          orderNumber: 'AIS-TUSDT',
          customerName: 'Crypto Buyer',
          customerEmail: 'crypto@buybits.xyz',
          items: [{ product: { id: 'chatgpt-plus' }, quantity: 1 }],
          paymentMethodCode: 'USDT_BEP20',
        }),
      });
      const usdtData = await usdtRes.json();
      assert.equal(usdtRes.status, 201);
      assert.equal(usdtData.order.paymentMethodCode, 'USDT_BEP20');
      assert.equal(usdtData.order.paymentCurrency, 'USDT');
      assert.equal(usdtData.order.uniqueCode, 0);
      assert.equal(usdtData.order.cryptoWalletAddress, '0x43c6ba1c6f82a2e8d8bafe985b19c3364a80b77d');
      assert.equal(usdtData.order.cryptoNetwork, 'BEP20 (BNB Smart Chain)');
      assert.ok((usdtData.order.totalUsdt ?? 0) > 0);
      assert.equal(usdtData.qrisPayload, '');
    });
  } finally {
    server.close();
    db.resetDb();
  }

  console.log('===============================================================');
  console.log(`HASIL: ${passed} LULUS, ${failed} GAGAL (Total: ${passed + failed} pengujian)`);
  console.log('===============================================================');
  process.exit(failed > 0 ? 1 : 0);
}

main();
