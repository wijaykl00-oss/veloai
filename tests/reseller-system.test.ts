import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {
  calculateResellerPriceIdr,
  resolveResellerDisplayPricing,
} from '../src/utils/resellerPricing.js';

// Ensure test mode so server does not auto-listen on default port
process.env.NODE_ENV = 'test';
process.env.ADMIN_USERNAME = 'admin_test';
process.env.ADMIN_EMAIL = 'admin.test@buybits.xyz';
process.env.ADMIN_PASSWORD = 'TestAdminPassword#2026!';
process.env.ADMIN_PASSWORD_HASH = '';

const DB_PATH = path.resolve(process.cwd(), 'data_store/db.json');
const originalDbBackup = fs.existsSync(DB_PATH) ? fs.readFileSync(DB_PATH, 'utf-8') : null;

async function runTests() {
  const { app } = await import('../server/index.js');
  const { db } = await import('../server/db.js');

  // Reset to clean state for isolated test run
  db.resetDb();

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${address.port}`;

  const api = async (
    route: string,
    options: { method?: string; body?: any; headers?: Record<string, string> } = {}
  ) => {
    const res = await fetch(`${baseUrl}${route}`, {
      method: options.method || 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0.0.0 Safari/537.36',
        ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(options.headers || {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
    const json = await res.json().catch(() => ({}));
    return { status: res.status, json };
  };

  try {
    console.log('1. Testing shared reseller pricing rules (strict > Rp 50.000)...');
    assert.deepEqual(calculateResellerPriceIdr(30000, true), {
      basePriceIdr: 30000,
      finalPriceIdr: 30000,
      discountAmountIdr: 0,
      discountPercent: 0,
      isResellerDiscountApplied: false,
    });
    assert.deepEqual(calculateResellerPriceIdr(50000, true), {
      basePriceIdr: 50000,
      finalPriceIdr: 50000,
      discountAmountIdr: 0,
      discountPercent: 0,
      isResellerDiscountApplied: false,
    });
    assert.deepEqual(calculateResellerPriceIdr(80000, true), {
      basePriceIdr: 80000,
      finalPriceIdr: 64000,
      discountAmountIdr: 16000,
      discountPercent: 20,
      isResellerDiscountApplied: true,
    });
    assert.deepEqual(calculateResellerPriceIdr(80000, false), {
      basePriceIdr: 80000,
      finalPriceIdr: 80000,
      discountAmountIdr: 0,
      discountPercent: 0,
      isResellerDiscountApplied: false,
    });

    // Strikethrough preservation rule: keep original_price when present, fallback to selling_price when absent
    const withOriginal = resolveResellerDisplayPricing({
      sellingPriceIdr: 250000,
      originalPriceIdr: 9600000,
      isApprovedReseller: true,
    });
    assert.equal(withOriginal.finalPriceIdr, 200000);
    assert.equal(withOriginal.strikethroughPriceIdr, 9600000);
    assert.equal(withOriginal.isResellerDiscountApplied, true);

    const withoutOriginal = resolveResellerDisplayPricing({
      sellingPriceIdr: 250000,
      originalPriceIdr: 0,
      isApprovedReseller: true,
    });
    assert.equal(withoutOriginal.finalPriceIdr, 200000);
    assert.equal(withoutOriginal.strikethroughPriceIdr, 250000);
    assert.equal(withoutOriginal.isResellerDiscountApplied, true);

    const atBoundary = resolveResellerDisplayPricing({
      sellingPriceIdr: 50000,
      originalPriceIdr: 151515,
      isApprovedReseller: true,
    });
    assert.equal(atBoundary.finalPriceIdr, 50000);
    assert.equal(atBoundary.strikethroughPriceIdr, 151515);
    assert.equal(atBoundary.isResellerDiscountApplied, false);
    console.log('   ✓ Shared pricing & strikethrough preservation rules passed!');

    console.log('2. Testing unauthenticated reseller submission is blocked (401)...');
    const unauthSubmit = await api('/api/reseller/applications', {
      method: 'POST',
      body: {
        nama: 'Anonim',
        nama_bank_ewallet: 'BCA',
        nama_rekening: 'Anonim 123',
        url_sosmed: 'https://instagram.com/anonim',
      },
    });
    assert.equal(unauthSubmit.status, 401);
    console.log('   ✓ Unauthenticated request properly rejected (401)');

    console.log('3. Testing customer registration & reseller application ticket generation...');
    const regRes = await api('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Budi Reseller',
        email: 'budi.reseller@example.com',
        phone: '08123456789',
        password: 'PasswordKuat123!',
      },
    });
    assert.equal(regRes.status, 201);
    assert.equal(regRes.json.user.role, 'customer');
    assert.equal(regRes.json.user.is_reseller_approved, false);
    const userToken = regRes.json.token as string;
    assert.ok(userToken);

    const submitRes = await api('/api/reseller/applications', {
      method: 'POST',
      headers: { 'X-User-Token': userToken },
      body: {
        nama: 'Budi Santoso',
        email: 'spoofed@evil.com', // MUST be ignored by backend
        nama_bank_ewallet: 'BCA',
        nama_rekening: 'Budi Santoso - 1234567890',
        alamat_usdt_bep20: '0x1234567890abcdef1234567890abcdef12345678',
        url_sosmed: 'https://instagram.com/budistore',
      },
    });
    assert.equal(submitRes.status, 201);
    const appRecord = submitRes.json.application;
    assert.match(appRecord.ticket_code, /^RSL-[A-F0-9]{6}$/);
    assert.equal(appRecord.status, 'pending');
    assert.equal(appRecord.email, 'budi.reseller@example.com'); // strictly bound to session
    assert.equal(appRecord.user_id, regRes.json.user.id);
    console.log(`   ✓ Application created with ticket ${appRecord.ticket_code} (status: pending)`);

    // Duplicate pending application blocked
    const dupSubmit = await api('/api/reseller/applications', {
      method: 'POST',
      headers: { 'X-User-Token': userToken },
      body: {
        nama: 'Budi Santoso',
        nama_bank_ewallet: 'BCA',
        nama_rekening: 'Budi Santoso - 1234567890',
        url_sosmed: 'https://instagram.com/budistore',
      },
    });
    assert.equal(dupSubmit.status, 409);

    console.log('4. Testing anti-bypass checkout BEFORE admin approval (must be normal price)...');
    const preApproveCheckout = await api('/api/orders/checkout', {
      method: 'POST',
      headers: { 'X-User-Token': userToken },
      body: {
        customerName: 'Budi Santoso',
        customerEmail: 'budi.reseller@example.com',
        isReseller: true, // spoof attempt
        paymentMethodCode: 'QRIS',
        uniqueCode: 123,
        items: [
          {
            productId: 'gemini-pro-promo-1bln', // Rp 80.000
            quantity: 1,
            finalPriceIdr: 1000, // spoof attempt
          },
        ],
      },
    });
    assert.equal(preApproveCheckout.status, 201);
    assert.equal(preApproveCheckout.json.order.totalIdr, 80000);
    assert.equal(preApproveCheckout.json.order.finalTotalIdr, 80123);
    assert.equal(preApproveCheckout.json.order.resellerApplied, false);
    console.log('   ✓ Unapproved account checkout stayed at normal Rp 80.000 (anti-bypass verified)');

    console.log('5. Testing Admin login & Reseller ACC approval...');
    const adminLogin = await api('/api/admin/login', {
      method: 'POST',
      body: {
        email: 'admin.test@buybits.xyz',
        password: 'TestAdminPassword#2026!',
      },
    });
    assert.equal(adminLogin.status, 200);
    const adminToken = adminLogin.json.token as string;

    const listAdminResellers = await api('/api/admin/resellers', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(listAdminResellers.status, 200);
    assert.equal(listAdminResellers.json.stats.pending, 1);

    const approveRes = await api(`/api/admin/resellers/${encodeURIComponent(appRecord.id)}/approve`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {},
    });
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.json.application.status, 'approved');
    assert.equal(approveRes.json.application.user_is_reseller_approved, true);

    // Verify /api/auth/me immediately reflects approved reseller status
    const meAfterApprove = await api('/api/auth/me', {
      headers: { 'X-User-Token': userToken },
    });
    assert.equal(meAfterApprove.status, 200);
    assert.equal(meAfterApprove.json.user.role, 'reseller');
    assert.equal(meAfterApprove.json.user.is_reseller_approved, true);
    console.log('   ✓ Admin ACC upgraded user to role="reseller" & is_reseller_approved=true');

    console.log('6. Testing approved reseller checkout (mixed cart: <=50k normal, >50k -20%)...');
    const approvedCheckout = await api('/api/orders/checkout', {
      method: 'POST',
      headers: { 'X-User-Token': userToken },
      body: {
        customerName: 'Budi Santoso',
        customerEmail: 'budi.reseller@example.com',
        paymentMethodCode: 'QRIS',
        uniqueCode: 456,
        items: [
          { productId: 'gemini-pro-private-head-1bln', quantity: 1 }, // Rp 30.000 -> NO discount (30.000)
          { productId: 'cursor-promo-pro', quantity: 1 },              // Rp 50.000 -> NO discount (50.000)
          { productId: 'gemini-pro-promo-1bln', quantity: 1 },         // Rp 80.000 -> -20% (64.000)
        ],
      },
    });
    assert.equal(approvedCheckout.status, 201);
    const ord = approvedCheckout.json.order;
    assert.equal(ord.totalIdr, 30000 + 50000 + 64000); // 144.000
    assert.equal(ord.finalTotalIdr, 144456);
    assert.equal(ord.resellerApplied, true);
    assert.equal(ord.resellerDiscountTotalIdr, 16000);
    assert.equal(ord.items[0].resellerDiscountApplied, false);
    assert.equal(ord.items[1].resellerDiscountApplied, false);
    assert.equal(ord.items[2].resellerDiscountApplied, true);
    assert.equal(ord.items[2].finalPriceIdr, 64000);
    console.log('   ✓ Mixed cart verified: Rp 30k=30k, Rp 50k=50k, Rp 80k=64k (-20%, total Rp 144.000)');

    console.log('7. Testing logged-out checkout returns 100% normal price...');
    const guestCheckout = await api('/api/orders/checkout', {
      method: 'POST',
      body: {
        customerName: 'Guest User',
        customerEmail: 'budi.reseller@example.com', // even using reseller email without session!
        paymentMethodCode: 'QRIS',
        uniqueCode: 321,
        items: [{ productId: 'gemini-pro-promo-1bln', quantity: 1 }],
      },
    });
    assert.equal(guestCheckout.status, 201);
    assert.equal(guestCheckout.json.order.totalIdr, 80000);
    assert.equal(guestCheckout.json.order.resellerApplied, false);
    console.log('   ✓ Guest checkout (even with reseller email) stayed at Rp 80.000');

    console.log('8. Testing Admin Revoke immediately disables reseller discount...');
    const revokeRes = await api(`/api/admin/resellers/${encodeURIComponent(appRecord.id)}/revoke`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { reason: 'Uji pencabutan reseller' },
    });
    assert.equal(revokeRes.status, 200);

    const meAfterRevoke = await api('/api/auth/me', {
      headers: { 'X-User-Token': userToken },
    });
    assert.equal(meAfterRevoke.json.user.role, 'customer');
    assert.equal(meAfterRevoke.json.user.is_reseller_approved, false);

    const postRevokeCheckout = await api('/api/orders/checkout', {
      method: 'POST',
      headers: { 'X-User-Token': userToken },
      body: {
        customerName: 'Budi Santoso',
        customerEmail: 'budi.reseller@example.com',
        paymentMethodCode: 'QRIS',
        uniqueCode: 777,
        items: [{ productId: 'gemini-pro-promo-1bln', quantity: 1 }],
      },
    });
    assert.equal(postRevokeCheckout.status, 201);
    assert.equal(postRevokeCheckout.json.order.totalIdr, 80000);
    assert.equal(postRevokeCheckout.json.order.resellerApplied, false);
    console.log('   ✓ Revoke verified: user reverted to customer & checkout reverted to Rp 80.000');

    console.log('\nALL RESELLER FULL-STACK & ANTI-BYPASS TESTS PASSED!');
  } finally {
    server.close();
    if (originalDbBackup !== null) {
      fs.writeFileSync(DB_PATH, originalDbBackup, 'utf-8');
    }
  }
}

runTests().catch((err) => {
  console.error('RESELLER TEST FAILED:', err);
  if (originalDbBackup !== null) {
    fs.writeFileSync(DB_PATH, originalDbBackup, 'utf-8');
  }
  process.exit(1);
});
