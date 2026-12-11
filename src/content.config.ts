import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import categories from './categories.json';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    published: z.coerce.date(),
    author: z.string(),
    category: z.object(categories).keyof(),
    featured: z.boolean().default(false),
    image: z.string(),
    thumbnail: z.string(),
  }),
});

const postsRo = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/posts-ro' }),
  schema: z.object({ title: z.string(), description: z.string() }),
});

export const collections = { posts, postsRo };
