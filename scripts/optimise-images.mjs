import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { parse, renderSync, walkSync } from 'ultrahtml';

function layout(attrs) {
  const classes = new Set(attrs.class?.split(' '));
  if (attrs.width === '32') return [[32, 64], '32px'];
  if (classes.has('author-portrait')) return [[160, 320], '160px'];
  if (classes.has('blog-card-image')) return [[320, 480, 720], '(max-width: 767px) 95vw, 320px'];
  if (classes.has('blog-card-bg-image')) return [[480, 800, 1200, 1600], '(max-width: 991px) 100vw, min(65vw, 800px)'];
  if (classes.has('local-cover')) return [[640, 960, 1280, 1680], '100vw'];
  return [[480, 800, 1200, 1600], '(max-width: 991px) 95vw, min(65vw, 840px)'];
}

async function makeVariant(root, src, width) {
  const original = await readFile(join(root, src));
  const { data, info } = await sharp(original).rotate()
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
  const hash = createHash('sha256').update(data).digest('hex').slice(0, 16);
  const url = '/_images/' + hash + '.webp';
  await writeFile(join(root, url), data);
  return { url, width: info.width, height: info.height };
}

// Process the final HTML so Markdown, inline HTML and Astro components share variants.
export async function optimiseImages(dir) {
  const root = fileURLToPath(dir);
  const cache = new Map();
  await mkdir(join(root, '_images'), { recursive: true });
  for (const file of await readdir(root, { recursive: true })) {
    if (!file.endsWith('.html')) continue;
    const path = join(root, file);
    let html = await readFile(path, 'utf8');
    const images = [];
    walkSync(parse(html), node => {
      if (node.name !== 'img') return;
      const { src, srcset } = node.attributes;
      if (!srcset && /^\/cms\/[\w.-]+\.(png|jpe?g|webp)$/i.test(src)) images.push(node);
    });
    // Work backwards to keep source offsets valid and leave scripts and other markup intact.
    for (const node of images.reverse()) {
      const attrs = node.attributes;
      const [widths, sizes] = layout(attrs);
      const variants = new Map();
      for (const width of widths) {
        const key = attrs.src + ':' + width;
        if (!cache.has(key)) cache.set(key, await makeVariant(root, attrs.src, width));
        const variant = cache.get(key);
        variants.set(variant.width, variant);
      }
      const list = [...variants.values()];
      const fallback = list.at(-1);
      attrs.src = fallback.url;
      attrs.srcset = list.map(v => v.url + ' ' + v.width + 'w').join(', ');
      attrs.sizes = sizes;
      attrs.width ??= String(fallback.width);
      attrs.height ??= String(fallback.height);
      if (attrs.fetchpriority !== 'high') attrs.loading ??= 'lazy';
      const { start, end } = node.loc[0];
      html = html.slice(0, start) + renderSync(node) + html.slice(end);
    }
    if (images.length) await writeFile(path, html);
  }
}
