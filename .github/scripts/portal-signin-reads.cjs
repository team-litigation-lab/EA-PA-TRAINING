// ⏱ A Portal sign-in reads each record once, and the reads that don't wait on each other go together.
// /api/auth/portal used to read the trainee's alias and record in linkSameName, then again in traineeSession, one after
// another, then the block list; a returning trainee's sign-in was 7 KV calls in a row. Now the alias, the record and the
// block list are read alongside the ticket's once-only check, each once: 5 KV calls, 2 deep. What sign-in does is the
// same: a used ticket and a blocked trainee are still refused, and a first visit still writes one approved record.
// Usage: node .github/scripts/portal-signin-reads.cjs   (no server, no browser needed)
const path = require('path');
const { pathToFileURL } = require('url');

const failures = [];
const fail = (m) => failures.push(m);
const SECRET = 'portal-secret-shared-with-the-portal';
const b64url = (s) => Buffer.from(s, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function ticketFor(o) {
    const payload = b64url(JSON.stringify(Object.assign({ p: 'EA  PA TRAINING-OUTSOURCED MANP', exp: Date.now() + 60000 }, o)));
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode('portal-sso:' + SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    return payload + '.' + Buffer.from(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload))).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

(async () => {
    const worker = (await import(pathToFileURL(path.join(process.cwd(), 'worker.js')).href)).default;
    const store = new Map(); let ops = [], inFlight = 0, depth = 0, maxConc = 0;
    // each KV call takes 5 ms; "depth" counts the waves of calls made one after another
    const op = async (kind, k, fn) => { ops.push(kind + ' ' + k); if (!inFlight) depth++; inFlight++; maxConc = Math.max(maxConc, inFlight); await new Promise((r) => setTimeout(r, 5)); inFlight--; return fn(); };
    const env = {
        MASTER_ADMIN_PASSWORD: 'ci-pass', SESSION_SECRET: 'ci-secret', PORTAL_SSO_SECRET: SECRET,
        LSH_KV: {
            get: (k) => op('get', k, () => store.has(k) ? store.get(k) : null), put: (k, v) => op('put', k, () => { store.set(k, String(v)); }),
            delete: (k) => op('del', k, () => { store.delete(k); }), list: ({ prefix = '' } = {}) => op('list', prefix, () => ({ keys: [...store.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })), list_complete: true }))
        }
    };
    const portal = async (ticket) => {
        ops = []; depth = 0; maxConc = 0;
        const res = await worker.fetch(new Request('http://x/api/auth/portal', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ticket }) }), env, { waitUntil() { } });
        return { status: res.status, body: await res.json() };
    };
    const who = { first: 'Ana', last: 'Cruz', b: 'B100926', u: 'u-1' };

    // first visit: one approved record, written once
    let r = await portal(await ticketFor(who));
    if (r.status !== 200 || !r.body.token || !r.body.existing || r.body.existing.approved !== true) fail(`a first Portal sign-in should sign in and approve: ${JSON.stringify(r)}`);
    const recPuts = ops.filter((o) => o === 'put trainee:' + r.body.id).length;
    if (recPuts !== 1) fail(`a first Portal sign-in wrote the trainee's record ${recPuts} times (once is enough): ${ops.join(', ')}`);
    const rec = JSON.parse(store.get('trainee:' + r.body.id) || 'null');
    if (!rec || rec.approved !== true || rec.portalUid !== 'u-1' || rec.lastName !== 'Cruz') fail(`the first visit's record is missing what the Portal gave: ${JSON.stringify(rec)}`);

    // returning trainee: each key read once, 5 KV calls, 2 deep
    r = await portal(await ticketFor(who));
    if (r.status !== 200 || r.body.id !== rec.id) fail(`a returning trainee should sign in to their record: ${JSON.stringify(r)}`);
    const gets = ops.filter((o) => o.startsWith('get '));
    const dup = gets.filter((o, i) => gets.indexOf(o) !== i);
    if (dup.length) fail(`a returning trainee's sign-in read ${[...new Set(dup)].join(', ')} more than once: ${ops.join(', ')}`);
    if (ops.length > 5) fail(`a returning trainee's sign-in made ${ops.length} KV calls (5 expected): ${ops.join(', ')}`);
    if (depth > 2) fail(`a returning trainee's sign-in made its KV calls ${depth} deep, one after another (2 expected): ${ops.join(', ')}`);
    else console.log(`ok  a returning trainee's sign-in: ${ops.length} KV calls, ${depth} deep, each key read once`);

    // a used ticket is still refused, and writes nothing
    const t = await ticketFor(who);
    await portal(t);
    r = await portal(t);
    if (r.status !== 401 || r.body.code !== 'used') fail(`a ticket used twice should be refused: ${JSON.stringify(r)}`);
    if (ops.some((o) => !o.startsWith('get '))) fail(`a used ticket wrote to KV: ${ops.join(', ')}`);

    // a blocked trainee is still refused
    store.set('access:blocked', JSON.stringify({ ids: { [rec.id]: { why: 'offboarded' } } }));
    r = await portal(await ticketFor(who));
    if (r.status !== 403 || r.body.code !== 'access-offboarded') fail(`a blocked trainee should be refused: ${JSON.stringify(r)}`);

    if (failures.length) { console.error('FAIL\n' + failures.join('\n')); process.exit(1); }
    console.log('Portal sign-in reads check passed (each record read once, reads side by side; a used ticket and a blocked trainee still refused).');
})().catch((e) => { console.error(e); process.exit(1); });
