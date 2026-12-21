// The Training Portal's AI relay (/api/ai-relay) answers the Portal's server.
// The Portal (functions/_ai-gateway.js viaRelay in Training-Portal) sends its AI calls here with the shared X-Relay-Key and no
// session token, so the relay is checked before the session: behind it, every relayed call was refused 401 in secure mode.
//   1. The right relay key, no session token → the AI answers (200).
//   2. A wrong or missing relay key → 403, and no AI call is made (with or without a session token).
//   3. No AI_RELAY_SECRET on this Worker → 403 whatever key is sent.
// Usage: node .github/scripts/ai-relay.cjs   (no server, no browser needed; the AI provider is stubbed, nothing is sent)
const path = require('path');
const { pathToFileURL } = require('url');

(async () => {
    const failures = [];
    let aiCalls = 0;
    globalThis.fetch = async () => { aiCalls++; return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'relayed' }] } }] }), { status: 200 }); };
    const worker = (await import(pathToFileURL(path.join(process.cwd(), 'worker.js')).href)).default;
    const store = new Map();
    const makeEnv = (extra) => Object.assign({
        MASTER_ADMIN_PASSWORD: 'ci-pass', SESSION_SECRET: 'ci-secret', AI_RELAY_SECRET: 'relay-shared', GEMINI_API_KEY: 'stub-key',
        LSH_KV: { get: async (k) => store.has(k) ? store.get(k) : null, put: async (k, v) => store.set(k, v), delete: async (k) => store.delete(k), list: async () => ({ keys: [], list_complete: true }) }
    }, extra);
    const relay = async (env, headers) => {
        const r = await worker.fetch(new Request('https://eapa.test/api/ai-relay', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, headers), body: JSON.stringify({ feature: 'chat', messages: [{ role: 'user', content: 'hello' }] }) }), env);
        return { status: r.status, body: await r.json().catch(() => ({})) };
    };

    let r = await relay(makeEnv(), { 'X-Relay-Key': 'relay-shared' });
    if (r.status !== 200 || !(r.body.content && r.body.content[0] && r.body.content[0].text === 'relayed')) failures.push(`the Portal's relay call (relay key, no session) got ${r.status} ${JSON.stringify(r.body)}, not the AI's answer`);
    else console.log('ok  the Portal\'s relay call (relay key, no session token) is answered');

    const before = aiCalls;
    r = await relay(makeEnv(), { 'X-Relay-Key': 'wrong' });
    if (r.status !== 403) failures.push(`a wrong relay key got ${r.status}, not 403`);
    r = await relay(makeEnv(), {});
    if (r.status !== 403) failures.push(`no relay key got ${r.status}, not 403`);
    r = await relay(makeEnv(), { 'Authorization': 'Bearer t.someone.9999999999999.forged' });
    if (r.status !== 403) failures.push(`a session-looking token without the relay key got ${r.status}, not 403`);
    r = await relay(makeEnv({ AI_RELAY_SECRET: '' }), { 'X-Relay-Key': '' });
    if (r.status !== 403) failures.push(`with no AI_RELAY_SECRET set the relay got ${r.status}, not 403`);
    if (aiCalls !== before) failures.push('a refused relay call still reached the AI provider');
    else console.log('ok  a wrong, missing or unset relay key is refused (403) before any AI call');

    if (failures.length) { console.error('FAIL\n' + failures.join('\n')); process.exit(1); }
    console.log('AI relay check passed.');
})().catch((e) => { console.error(e); process.exit(1); });
