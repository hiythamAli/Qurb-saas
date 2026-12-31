import { readFile } from 'node:fs/promises';
import { randomUUID, randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const envText = await readFile(join(root, '.env.local'), 'utf8');
const env = Object.fromEntries(envText.split(/\r?\n/).filter(Boolean).map(line => {
  const i = line.indexOf('=');
  return [line.slice(0, i).trim(), line.slice(i + 1).trim().replace(/^['"]|['"]$/g, '')];
}));
const base = env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, '');
const publishable = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!base || !publishable) throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local');

const run = Date.now().toString(36) + randomBytes(3).toString('hex');
const pin = '1234';
const results = [];
let failed = false;

function clean(value) {
  if (Array.isArray(value)) return value.map(clean);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value)
      .filter(([k]) => !/token|password|secret|key|authorization/i.test(k))
      .map(([k, v]) => [k, clean(v)]));
  }
  return value;
}
function record(step, ok, status, data) {
  if (data?.user) data = { user_id: data.user.id, email: data.user.email, email_confirmed_at: data.user.email_confirmed_at, session: Boolean(data.access_token) };
  results.push({ step, ok, status, data: clean(data) });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${step} HTTP ${status} ${JSON.stringify(clean(data))}`);
  if (!ok) failed = true;
}
async function request(step, path, { method = 'POST', token, body } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: {
      apikey: publishable,
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let data;
  try { data = text ? JSON.parse(text) : {}; } catch { data = { raw: text.slice(0, 500) }; }
  const ok = res.ok && !data?.error;
  record(step, ok, res.status, data);
  if (!ok) throw new Error(`${step} failed: HTTP ${res.status} ${data?.code || ''} ${data?.error || data?.msg || data?.message || ''}`.trim());
  return data;
}
async function signup(role) {
  const email = `hiythamali69+qurb-e2e-${role}-${run}@gmail.com`;
  const password = randomBytes(24).toString('base64url') + 'A1!';
  let data = await request(`signup ${role}`, '/auth/v1/signup', { body: { email, password } });
  if (!data.access_token) {
    data = await request(`signin ${role}`, '/auth/v1/token?grant_type=password', { body: { email, password } });
  }
  if (!data.access_token || !data.user?.id) throw new Error(`${role} signup returned no session/user`);
  return { token: data.access_token, userId: data.user.id, email };
}
const fn = (step, token, body) => request(step, '/functions/v1/cashier-ledger', { token, body });

try {
  const merchant = await signup('merchant');
  const customer = await signup('customer');

  const created = await fn('create_merchant target=2', merchant.token, {
    action: 'create_merchant',
    name: `Qurb E2E ${run}`,
    slug: `qurb-e2e-${run}`,
    branch_name: 'E2E Branch',
    program_name: 'E2E Loyalty',
    reward_name: 'E2E Reward',
    target: 2,
    mode: 'stamps',
    pin,
  });
  const { merchant_id, branch_id, program_id, reward_id } = created;
  if (!merchant_id || !branch_id || !program_id || !reward_id) throw new Error('create_merchant missing ids');

  const merchantBoot = await fn('bootstrap merchant', merchant.token, { action: 'bootstrap' });
  if (!merchantBoot.merchants?.some(m => m.id === merchant_id)) throw new Error('bootstrap merchant does not contain created merchant');

  const enrolled = await fn('enroll customer', customer.token, {
    action: 'enroll', merchant_id, program_id,
  });
  const wallet_id = enrolled.wallet_id;
  if (!wallet_id || enrolled.balance !== 0) throw new Error(`enroll expected wallet balance 0, got ${JSON.stringify(clean(enrolled))}`);

  const device_id = randomUUID();
  const device = await fn('register_device', merchant.token, {
    action: 'register_device', merchant_id, branch_id, device_id,
  });
  let sequence = device.next_sequence;
  if (!Number.isInteger(sequence)) throw new Error('register_device missing next_sequence');

  async function issue(step) {
    let data = await fn(step, customer.token, { action: 'issue', wallet_id });
    console.log(`${step} response keys: ${Object.keys(data).join(',')}`);
    if (!data.card_token) {
      console.log(`${step}: issue returned no card_token; trying deployed alias issue_ticket`);
      try {
        data = await fn(`${step} via issue_ticket`, customer.token, { action: 'issue_ticket', wallet_id, merchant_id: data.merchant_id, program_id: data.program_id });
        console.log(`${step} issue_ticket response keys: ${Object.keys(data).join(',')}`);
      } catch (e) {
        throw new Error(`${step} missing card_token from issue (keys=${Object.keys(data).join(',')}); issue_ticket fallback failed: ${e.message}`);
      }
    }
    if (!data.card_token) throw new Error(`${step} missing card_token; keys=${Object.keys(data).join(',')}`);
    return data;
  }
  async function event(step, body) {
    const data = await fn(step, merchant.token, {
      merchant_id, branch_id, device_id,
      request_id: randomUUID(),
      sequence: sequence++,
      happened_at: new Date().toISOString(),
      offline: false,
      ...body,
    });
    return data;
  }

  let ticket = await issue('issue ticket #1');
  const ticketFields = t => ({ card_token: t.card_token, token: t.card_token, ticket: t.card_token, qr_token: t.card_token, wallet_id, program_id });
  let stamped = await event('stamp #1', { action: 'stamp', ...ticketFields(ticket), quantity: 1 });
  if (stamped.balance !== 1 || stamped.delta !== 1) throw new Error(`stamp #1 expected balance/delta 1, got ${JSON.stringify(clean(stamped))}`);

  ticket = await issue('issue ticket #2');
  stamped = await event('stamp #2', { action: 'stamp', ...ticketFields(ticket), quantity: 1 });
  if (stamped.balance !== 2 || stamped.delta !== 1) throw new Error(`stamp #2 expected balance 2 delta 1, got ${JSON.stringify(clean(stamped))}`);

  ticket = await issue('issue ticket #3 for redeem');
  const redeemed = await event('redeem reward', {
    action: 'redeem', ...ticketFields(ticket), reward_id, pin,
  });
  if (redeemed.balance !== 0 || redeemed.delta !== -2) throw new Error(`redeem expected balance 0 delta -2, got ${JSON.stringify(clean(redeemed))}`);

  const customerBoot = await fn('bootstrap customer verify balance', customer.token, { action: 'bootstrap' });
  const wallet = customerBoot.wallets?.find(w => w.id === wallet_id || w.wallet_id === wallet_id);
  if (!wallet || wallet.balance !== 0) throw new Error(`final bootstrap expected wallet balance 0, got ${JSON.stringify(clean(wallet))}`);
  console.log(`PASS final balance verified: wallet=${wallet_id} balance=${wallet.balance}`);
  console.log(JSON.stringify({ ok: true, run, merchant_id, branch_id, program_id, reward_id, wallet_id, final_balance: wallet.balance, steps: results.map(r => r.step) }, null, 2));
} catch (error) {
  console.error(`E2E FAILED: ${error.message}`);
  console.log(JSON.stringify({ ok: false, run, steps: results }, null, 2));
  process.exitCode = 1;
}
