// 🔒 Admin password lockout: failed admin sign-ins are counted per client address (CF-Connecting-IP), and after 10 the
// address is refused (429, a message saying how long) for 15 minutes, even with the right password. Another address is
// not affected, a success clears the count, and only a failure writes to KV (a refused try and a clean success write
// nothing). Before, the only defence was a 400 ms wait.
// Usage: node .github/scripts/admin-lockout.cjs   (no server, no browser needed)
const path = require('path');
const { pathToFileURL } = require('url');

const failures = [];
const fail = (m) => failures.push(m);

(async () => {
    const worker = (await import(pathToFileURL(path.join(process.cwd(), 'worker.js')).href)).default;
    const store = new Map(); const ttl = new Map(); let writes = 0;
    const env = {
        MASTER_ADMIN_PASSWORD: 'ci-pass', SESSION_SECRET: 'ci-secret',
        LSH_KV: { get: async (k) => store.has(k) ? store.get(k) : null, put: async (k, v, o) => { writes++; store.set(k, v); ttl.set(k, o && o.expirationTtl); }, delete: async (k) => { writes++; store.delete(k); }, list: async () => ({ keys: [], list_complete: true }) }
    };
    const signIn = async (pass, ip) => {
        const res = await worker.fetch(new Request('http://x/api/auth/admin', { method: 'POST', headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip }, body: JSON.stringify({ passphrase: pass }) }), env, { waitUntil() { } });
        return { status: res.status, body: await res.json().catch(() => null), retry: res.headers.get('Retry-After') };
    };
    const A = '203.0.113.7', B = '198.51.100.9';

    // a success with no failures writes nothing
    let r = await signIn('ci-pass', A);
    if (r.status !== 200 || !r.body.token) fail(`the right password should sign in: ${JSON.stringify(r)}`);
    if (writes) fail(`a clean admin sign-in wrote to KV ${writes} time(s)`);

    // failures count, and a success clears them
    for (let i = 0; i < 3; i++) await signIn('wrong', A);
    if (!store.has('admin-fail:' + A)) fail('a failed admin sign-in left no count');
    if (ttl.get('admin-fail:' + A) !== 900) fail(`the failure count should run out in 15 minutes, TTL ${ttl.get('admin-fail:' + A)}`);
    r = await signIn('ci-pass', A);
    if (r.status !== 200) fail(`the right password after 3 misses should sign in: ${JSON.stringify(r)}`);
    if (store.has('admin-fail:' + A)) fail('a success should clear the failure count');

    // 10 failures lock the address out, even for the right password
    for (let i = 0; i < 10; i++) { r = await signIn('wrong', A); if (r.status !== 401) fail(`miss ${i + 1} should be 401, got ${r.status}`); }
    const before = writes;
    r = await signIn('ci-pass', A);
    if (r.status !== 429 || !r.body || r.body.code !== 'admin-locked' || !/15 minutes/.test(r.body.error || '') || r.retry !== '900') fail(`after 10 misses the address should be refused 429 for 15 minutes: ${JSON.stringify(r)}`);
    await signIn('wrong', A);
    if (writes !== before) fail(`a refused (locked-out) try wrote to KV`);

    // another address still signs in
    r = await signIn('ci-pass', B);
    if (r.status !== 200) fail(`another address should still sign in: ${JSON.stringify(r)}`);

    // 15 minutes on, the lockout is over (KV drops the record; here its time is moved back) and counting starts again
    store.set('admin-fail:' + A, JSON.stringify({ n: 10, at: Date.now() - 15 * 60000 - 1000 }));
    r = await signIn('wrong', A);
    if (r.status !== 401 || JSON.parse(store.get('admin-fail:' + A)).n !== 1) fail(`a lockout 15 minutes old should be over and the count start again: ${JSON.stringify(r)} ${store.get('admin-fail:' + A)}`);
    store.set('admin-fail:' + A, JSON.stringify({ n: 10, at: Date.now() - 10 * 60000 }));
    r = await signIn('ci-pass', A);
    if (r.status !== 429 || !/5 minutes/.test(r.body.error || '')) fail(`10 minutes into a lockout it should say 5 minutes are left: ${JSON.stringify(r)}`);

    if (failures.length) { console.error('FAIL\n' + failures.join('\n')); process.exit(1); }
    console.log('Admin lockout check passed (10 misses from one address pause its admin sign-in for 15 minutes; only failures write).');
})().catch((e) => { console.error(e); process.exit(1); });
