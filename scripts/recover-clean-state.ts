/**
 * Emergency Recovery & Hardening Script for Buybits.id
 *
 * Usage:
 *   node node_modules/tsx/dist/cli.mjs scripts/recover-clean-state.ts
 *   node node_modules/tsx/dist/cli.mjs scripts/recover-clean-state.ts --purge-orders
 *   node node_modules/tsx/dist/cli.mjs scripts/recover-clean-state.ts --purge-orders --rotate-secrets
 *
 * When KV_REST_API_URL / KV_REST_API_TOKEN (or UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN)
 * are present in .env / environment variables, this cleans and hardens the remote production Upstash Redis DB directly.
 */

import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { db } from '../server/db.js';
import { hashPasswordScrypt } from '../server/adminAuth.js';
import { getWritableDataDir } from '../server/dataDir.js';
import { loadRemoteDbState, saveRemoteDbState, isRemoteKvEnabled } from '../server/remoteStore.js';

async function main() {
  const args = new Set(process.argv.slice(2));
  const shouldPurgeOrders = args.has('--purge-orders');
  const shouldRotateSecrets = args.has('--rotate-secrets');

  console.log('===============================================================');
  console.log('BUYBITS SECURITY RECOVERY & CLEAN SEED TOOL');
  console.log('Storage Mode:', db.getStorageMode());
  console.log('===============================================================');

  await db.ensureReady();

  if (isRemoteKvEnabled()) {
    const remoteState = await loadRemoteDbState<any>();
    console.log(
      'Remote KV State loaded:',
      remoteState
        ? `${(remoteState.orders || []).length} orders, ${Object.keys(remoteState.productOverrides || {}).length} productOverrides`
        : 'empty'
    );
  }

  let purgedOrders = 0;
  if (shouldPurgeOrders) {
    purgedOrders = db.purgeOrdersAndNotifications('recovery-cli');
    console.log(`Cleared ${purgedOrders} orders, notifications, and tampered product overrides.`);
  } else {
    console.log('Purged tampered productOverrides automatically; keeping existing orders (pass --purge-orders to wipe orders).');
  }

  // Ensure local clean data_store/db.json has clean productOverrides: {}
  const dbPath = path.join(getWritableDataDir(), 'db.json');
  if (fs.existsSync(dbPath)) {
    const raw = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
    raw.productOverrides = {};
    if (shouldPurgeOrders) {
      raw.orders = [];
      raw.notifications = [];
      raw.processedWebhooks = [];
    }
    fs.writeFileSync(dbPath, JSON.stringify(raw), 'utf-8');
  }

  if (isRemoteKvEnabled()) {
    const cleanSnapshot = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
    const saved = await saveRemoteDbState(cleanSnapshot);
    console.log('Remote KV persistence update:', saved ? 'SUCCESS' : 'FAILED');
  }

  await db.flushPersistence();

  if (shouldRotateSecrets) {
    const newPlainPassword = `Buybits#${crypto.randomBytes(6).toString('base64url')}!2026`;
    const newHash = hashPasswordScrypt(newPlainPassword);
    const newSessionSecret = crypto.randomBytes(32).toString('hex');
    const newWebhookSecret = crypto.randomBytes(32).toString('hex');

    console.log('\n=== NEW ROTATED ADMIN CREDENTIALS (UPDATE IN VERCEL ENV & .env) ===');
    console.log(`ADMIN_EMAIL="admin@buybits.xyz"`);
    console.log(`ADMIN_PASSWORD_PLAIN (for login UI only): ${newPlainPassword}`);
    console.log(`ADMIN_PASSWORD_HASH="${newHash}"`);
    console.log(`ADMIN_SESSION_SECRET="${newSessionSecret}"`);
    console.log(`WEBHOOK_SECRET="${newWebhookSecret}"`);
    console.log('===================================================================\n');
  }
}

main().catch((err) => {
  console.error('Recovery failed:', err);
  process.exit(1);
});
