// The lab's AI error message (index.html friendlyAiError) tells a missing AI key from a refused one: the Worker's
// "No AI key is configured on this Worker. Add ANTHROPIC_API_KEY…" says the key is missing (it names ANTHROPIC_API_KEY
// too, and was read as "the key was refused"); "Claude key rejected (ANTHROPIC_API_KEY)…" says it was refused.
// Usage: node .github/scripts/ai-error-text.cjs [index.html]   (no browser, no network)
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(process.argv[2] || path.join(process.cwd(), 'index.html'), 'utf8');
const m = src.match(/function friendlyAiError\(e\)\{[\s\S]*?\n\}/);
if (!m) { console.error('index.html has no friendlyAiError()'); process.exit(1); }
const friendlyAiError = new Function('state', m[0] + '\nreturn friendlyAiError;')({});
const failures = [];
const want = (msg, rx) => { const got = friendlyAiError(new Error(msg)); if (!rx.test(got)) failures.push(`"${msg}" → "${got}"`); };
// no key (the Worker's own words, as callAI reports them)
want('AI service error 500: No AI key is configured on this Worker. Add ANTHROPIC_API_KEY as a Secret in Cloudflare.', /^No AI key is set/);
want('AI service error 500: No AI key is configured on this Worker.', /^No AI key is set/);
want('AI service error 500: No AI key is configured on this Worker. Add GEMINI_API_KEY as a Secret in Cloudflare.', /^No AI key is set/);
// a refused key
want('AI service error 502: Claude key rejected (ANTHROPIC_API_KEY): Your credit balance is too low', /was refused/);
want('AI service error 502: Claude key rejected (ANTHROPIC_API_KEY): permission denied', /was refused/);
want('AI service error 502: Claude key rejected (ANTHROPIC_API_KEY): invalid x-api-key', /invalid|refused/);
if (failures.length) { console.error('AI error text FAILED:\n  - ' + failures.join('\n  - ')); process.exit(1); }
console.log('AI error text: a missing AI key says it is missing, a refused key says it was refused');
