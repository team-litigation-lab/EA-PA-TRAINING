// /version: signed out it shows only the build and the deployment (what open pages read to notice an update, and what
// the blueprint is matched against). The rest (the admin password's state, what signs sessions, the AI provider and
// the names of the AI keys set) names this Worker's secrets, so it is shown only with an admin's token (🛡 Admin →
// ⚙ Settings & Reports → 🔧 Worker status). A trainee's token gets the short form too. Open mode shows everything.
// Usage: node .github/scripts/version-detail.cjs   (no server, no browser needed)
const path = require('path');
const { pathToFileURL } = require('url');

const failures = [];
const fail = (m) => failures.push(m);
const SECRET_NAMES = /MASTER_ADMIN_PASSWORD|SESSION_SECRET|GEMINI_API_KEY|ANTHROPIC|CLAUDE_|AI key pool|AI provider|Admin password/;

(async () => {
    const worker = (await import(pathToFileURL(path.join(process.cwd(), 'worker.js')).href)).default;
    const store = new Map();
    const base = {
        SESSION_SECRET: 'ci-secret', GEMINI_API_KEY: 'g-1', GEMINI_API_KEY2: 'g-2', ANTHROPIC_API_KEY: 'a-1', PREVIOUS_SESSION_SECRET: 'old',
        CF_VERSION_METADATA: { id: 'dep-1234' },
        ASSETS: { fetch: async () => new Response('<script>const APP_BUILD = "2026.12.22-test";</script>', { headers: { 'Content-Type': 'text/html' } }) },
        LSH_KV: { get: async (k) => store.has(k) ? store.get(k) : null, put: async (k, v) => store.set(k, v), delete: async (k) => store.delete(k), list: async () => ({ keys: [], list_complete: true }) }
    };
    const secure = Object.assign({ MASTER_ADMIN_PASSWORD: 'ci-pass', PORTAL_ONLY: 'off' }, base);
    const get = async (env, token) => (await worker.fetch(new Request('http://x/version', { headers: token ? { Authorization: 'Bearer ' + token } : {} }), env, { waitUntil() { } })).text();
    const post = async (env, p, b) => (await worker.fetch(new Request('http://x' + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }), env, { waitUntil() { } })).json();

    const out = await get(secure);
    if (!/Portal build deployed: 2026\.12\.22-test/.test(out) || !/^Deployment: dep-1234$/m.test(out)) fail(`signed out, /version should still show the build and the deployment:\n${out}`);
    if (SECRET_NAMES.test(out)) fail(`signed out, /version names the Worker's secrets:\n${out}`);

    const admin = (await post(secure, '/api/auth/admin', { passphrase: 'ci-pass' })).token;
    const full = await get(secure, admin);
    if (!/AI key pool: .*GEMINI_API_KEY/.test(full) || !/Sessions signed with: SESSION_SECRET/.test(full) || !/Deployment: dep-1234/.test(full)) fail(`with an admin's token, /version should give the detail:\n${full}`);

    const t = await post(secure, '/api/auth/trainee', { name: 'Ana Cruz', batch: 'B100926' });
    if (!t.token) fail(`couldn't sign a trainee in for the test: ${JSON.stringify(t)}`);
    else if (SECRET_NAMES.test(await get(secure, t.token))) fail('with a trainee\'s token, /version names the Worker\'s secrets');
    if (SECRET_NAMES.test(await get(secure, 'a.admin.9999999999999.forged'))) fail('with a forged admin token, /version names the Worker\'s secrets');

    if (!/AI key pool/.test(await get(base))) fail('in open mode (no admin password) /version should show everything');

    if (failures.length) { console.error('FAIL\n' + failures.join('\n')); process.exit(1); }
    console.log('/version check passed (signed out: the build and the deployment only; the detail for an admin).');
})().catch((e) => { console.error(e); process.exit(1); });
