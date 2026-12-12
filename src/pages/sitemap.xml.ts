import type { APIRoute } from 'astro';
import { getCategories, listPosts, localePath, type Language } from '../catalog';
import { siteOrigin } from '../site-url';

export const GET: APIRoute = async () => {
  const posts = await listPosts();
  const languages: Language[] = ['en', 'ro'];
  const routes = languages.flatMap((lang) => [
    localePath(lang, '/'),
    lang === 'ro' ? '/ro/despre-mine/' : '/about-me/',
    localePath(lang, '/categories/'),
    ...Object.keys(getCategories(lang)).map((category) =>
      localePath(lang, `/blog-post-categories/${encodeURIComponent(category)}/`),
    ),
    ...posts.map((post) => localePath(lang, `/blog/${encodeURIComponent(post.id)}/`)),
  ]);
  const entries = routes.map((path) => `  <url><loc>${siteOrigin}${path}</loc></url>`);

  return new Response(
    ['<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...entries,
      '</urlset>',
      ''].join('\n'),
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
};
