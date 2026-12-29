import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const chapters = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/chapters' }),
  schema: z
    .object({
      number: z.number().int().min(1).max(9),
      title: z.string().min(1),
      description: z.string().min(1).max(160),
      // Defaults to draft so that a forgotten field cannot publish a page.
      status: z.enum(['published', 'draft']).default('draft'),
      published: z.coerce.date().optional(),
      lastChecked: z.iso.date().transform(value => new Date(value)).optional(),
      plateNumber: z.string().regex(/^[1-9]\.\d+$/).optional(),
      credit: z.string().trim().min(1).optional(),
      licence: z.string().trim().min(1).optional(),
      sources: z.array(z.string()).default([]),
      guardWaivers: z
        .array(z.object({ text: z.string().min(1), reason: z.string().min(1) }))
        .default([]),
    })
    .strict()
    .refine((c) => c.status === 'draft' || (c.published && c.lastChecked && c.sources.length > 0), {
      message: 'A published chapter needs published, lastChecked and at least one source.',
    }),
});

export const collections = { chapters };
