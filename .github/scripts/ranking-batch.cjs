// A trainee's cohort ranking (/api/ranking) lists their whole batch, however each batchmate's record spells it.
// The ranking compared batches as typed (lowercased), so a batchmate whose record keeps an older spelling of the same
// Batch ID (B10092026, "b 10-09-26") was left out of the trainee's ranking while the trainer's Scorecard and Batch Folders
// put them in that batch. It reads each Batch ID in its one form now (batchKey, as the rest of the Worker does).
//   1. B100926, B10092026 and "b 10-09-26" are one batch: all three are on the ranking;
//   2. another batch, an unapproved and an archived trainee are not;
//   3. only first name + initial, and only the trainee's own id.
// Usage: node .github/scripts/ranking-batch.cjs   (no server, no browser needed)
const path = require('path');
const { pathToFileURL } = require('url');

(async () => {
    const failures = [];
    const worker = (await import(pathToFileURL(path.join(process.cwd(), 'worker.js')).href)).default;
    const store = new Map();
    const env = {
        MASTER_ADMIN_PASSWORD: 'ci-pass', SESSION_SECRET: 'ci-secret', PORTAL_ONLY: 'off',
        LSH_KV: { get: async (k) => store.has(k) ? store.get(k) : null, put: async (k, v) => store.set(k, v), delete: async (k) => store.delete(k), list: async ({ prefix = '' } = {}) => ({ keys: [...store.keys()].filter(k => k.startsWith(prefix)).map(name => ({ name })), list_complete: true }) }
    };
    const rec = (id, name, batch, extra) => store.set('trainee:' + id, JSON.stringify(Object.assign({ id, name, batch, approved: true, dayProgress: { 1: { done: true, score: 90 } } }, extra)));
    rec('ana-cruz--b100926', 'Ana Cruz', 'B100926');
    rec('ben-diaz--b10092026', 'Ben Diaz', 'B10092026');
    rec('cy-ortiz--b-10-09-26', 'Cy Ortiz', 'b 10-09-26');
    rec('dee-park--b011526', 'Dee Park', 'B011526');
    rec('eve-wait--b100926', 'Eve Wait', 'B100926', { approved: false });
    rec('fay-gone--b100926', 'Fay Gone', 'B100926', { archived: true });
    const post = async (p, body, token) => {
        const r = await worker.fetch(new Request('https://eapa.test' + p, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}), body: JSON.stringify(body) }), env);
        return r.json();
    };
    const { token, id } = await post('/api/auth/trainee', { name: 'Ana Cruz', batch: 'B100926' });
    if (id !== 'ana-cruz--b100926' || !token) { console.error(`FAIL\nAna couldn't be signed in for the test (${id})`); process.exit(1); }
    const r = await post('/api/ranking', {}, token);
    const names = (r.trainees || []).map(t => t.name).sort();
    for (const n of ['Ana C.', 'Ben D.', 'Cy O.']) if (!names.includes(n)) failures.push(`${n} (the same batch, spelled ${n === 'Ben D.' ? 'B10092026' : n === 'Cy O.' ? '"b 10-09-26"' : 'B100926'}) isn't on Ana's ranking: ${JSON.stringify(names)}`);
    for (const n of ['Dee P.', 'Eve W.', 'Fay G.']) if (names.includes(n)) failures.push(`${n} (another batch, not approved or archived) is on Ana's ranking`);
    if ((r.trainees || []).some(t => t.id && t.id !== 'ana-cruz--b100926')) failures.push('the ranking gives out another trainee\'s id');
    if ((r.trainees || []).some(t => /Diaz|Ortiz/.test(t.name))) failures.push('the ranking gives out a batchmate\'s last name');
    if (failures.length) { console.error('FAIL\n' + failures.join('\n')); process.exit(1); }
    console.log(`Ranking check passed (one batch however its records spell it: ${names.join(', ')}; nobody from another batch, unapproved or archived).`);
})().catch((e) => { console.error(e); process.exit(1); });
