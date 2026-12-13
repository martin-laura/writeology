import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parse, walkSync } from 'ultrahtml';

const [kind, slug, lang, mode] = process.argv.slice(2);
if (!['article', 'reel'].includes(kind) || !/^[a-z0-9-]+$/.test(slug ?? '') ||
    !['ro', 'en'].includes(lang) || (mode && mode !== '--generate')) {
  throw new Error('npm run narrate -- <article|reel> <slug> <ro|en> [--generate]');
}

function articleText() {
  const page = 'dist/' + (lang === 'ro' ? 'ro/' : '') + 'blog/' + slug + '/index.html';
  let body;
  walkSync(parse(readFileSync(page, 'utf8')), node => {
    if (node.attributes?.class?.split(' ').includes('rich-text')) body = node;
  });
  if (!body) throw new Error('Run npm run build first.');
  function speech(node) {
    if (node.type === 2) return node.value;
    if (node.type !== 1 || ['img', 'aside', 'script', 'style', 'audio'].includes(node.name)
        || node.attributes.class === 'article-audio') return '';
    if (node.name === 'br') return '\n';
    return node.children.map(speech).join('') + (/^(p|li|h[1-6])$/.test(node.name) ? '\n' : '');
  }
  return body.children.filter(n => n.type === 1).slice(0, -1).map(speech).join('')
    .replaceAll('&amp;', '&').replaceAll('&#39;', '’').replaceAll('&quot;', '"').trim();
}

const name = slug + '-' + lang;
const text = kind === 'article' ? articleText() : readFileSync('scripts/narration/' + name + '.txt', 'utf8').trim();
const output = 'narrations/' + kind + '-' + name + '.mp3';
if (!text) throw new Error('Empty narration');
console.log(output, text.length, 'characters');
if (!mode) {
  console.log(text);
  process.exit(0);
}
if (existsSync(output)) throw new Error('Recording exists. Move it before regenerating.');
const key = process.env.ELEVENLABS_API_KEY?.trim();
const voice = process.env.ELEVENLABS_VOICE_ID?.trim();
if (!key || !/^[a-zA-Z0-9]{20}$/.test(voice ?? '')) throw new Error('Check .env');
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '1';
mkdirSync('narrations', { recursive: true });
const response = await fetch('https://api.elevenlabs.io/v1/text-to-speech/' + voice + '?output_format=mp3_44100_128', {
  method: 'POST', redirect: 'error',
  headers: { 'xi-api-key': key, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
  body: JSON.stringify({ text, model_id: 'eleven_v4', language_code: lang }),
});
if (!response.ok) {
  const error = await response.json().catch(() => ({}));
  const status = error.detail?.status;
  throw new Error('ElevenLabs ' + response.status + ' ' + (/^[a-z_]+$/.test(status ?? '') ? status : 'request failed'));
}
const bytes = Buffer.from(await response.arrayBuffer());
if (!response.headers.get('content-type')?.startsWith('audio/') || bytes.length < 1000) throw new Error('Expected audio');
writeFileSync(output, bytes, { flag: 'wx' });
