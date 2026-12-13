import { getCollection, getEntry } from 'astro:content';
import categoryData from './categories.json';

export type Language = 'en' | 'ro';

const categoriesRo: typeof categoryData = {
  experiments: {
    name: 'Experimente',
    description: 'Însemnări despre ce se întâmplă când mă ia curiozitatea.',
  },
  'great-nothing': {
    name: 'Marele Nimic',
    description: 'O scufundare în oceanul vast și lipsit de sens al tendințelor, obsesiilor virale și lucrurilor care par importante… până când nu mai sunt.',
  },
  'hypocrisy-guide': {
    name: 'Ghidul ipocriziei',
    description: 'Te ajută să navighezi prin minunata lume a standardelor duble, unde regulile se aplică selectiv, iar oamenii se contrazic cu o încredere de nivel olimpic.',
  },
  'war-on-logic': {
    name: 'Războiul împotriva logicii',
    description: 'Gândirea critică e sub asediu. O apărăm cu sarcasm și cu o doză zdravănă de bun-simț.',
  },
};

export function getCategories(lang: Language) {
  return lang === 'ro' ? categoriesRo : categoryData;
}

export function localePath(lang: Language, path: string) {
  return lang === 'ro' ? '/ro' + path : path;
}

export function otherLanguage(lang: Language): Language {
  return lang === 'ro' ? 'en' : 'ro';
}

export async function listPosts(lang: Language = 'en') {
  const posts = await getCollection('posts');
  posts.sort((a, b) => b.data.published.getTime() - a.data.published.getTime());

  const localized = await Promise.all(posts.map(async (post) => {
    const translation = lang === 'ro' ? await getEntry('postsRo', post.id) : undefined;
    if (lang === 'ro' && !translation) {
      throw new Error('Missing Romanian translation for ' + post.id);
    }
    return {
      id: post.id,
      data: { ...post.data, ...translation?.data },
      entry: translation ?? post,
    };
  }));

  const byId = new Map(localized.map(post => [post.id, post]));
  return localized.map(post => {
    const ids = new Set(post.data.related);
    for (const other of localized) {
      if (other.data.related.includes(post.id)) ids.add(other.id);
    }
    const related = Array.from(ids, id => {
      const match = byId.get(id);
      if (!match) throw new Error('Unknown related post ' + id + ' in ' + post.id);
      return { id, title: match.data.title };
    });
    return { ...post, related };
  });
}

export type Post = Awaited<ReturnType<typeof listPosts>>[number];

export function formatDate(date: Date, lang: Language = 'en') {
  return new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeZone: 'UTC' }).format(date);
}
