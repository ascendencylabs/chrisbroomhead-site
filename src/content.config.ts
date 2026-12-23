import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

const metadataDefinition = () =>
  z
    .object({
      title: z.string().optional(),
      ignoreTitleTemplate: z.boolean().optional(),

      canonical: z.url().optional(),

      robots: z
        .object({
          index: z.boolean().optional(),
          follow: z.boolean().optional(),
        })
        .optional(),

      description: z.string().optional(),

      openGraph: z
        .object({
          url: z.string().optional(),
          siteName: z.string().optional(),
          images: z
            .array(
              z.object({
                url: z.string(),
                width: z.number().optional(),
                height: z.number().optional(),
              })
            )
            .optional(),
          locale: z.string().optional(),
          type: z.string().optional(),
        })
        .optional(),

      twitter: z
        .object({
          handle: z.string().optional(),
          site: z.string().optional(),
          cardType: z.string().optional(),
        })
        .optional(),
    })
    .optional();

const postCollection = defineCollection({
  loader: glob({ pattern: ['*.md', '*.mdx'], base: 'src/data/post' }),
  schema: z.object({
    publishDate: z.date().optional(),
    updateDate: z.date().optional(),
    draft: z.boolean().optional(),

    title: z.string(),
    excerpt: z.string().optional(),
    image: z.string().optional(),
    /** Alternative text for the cover image. Leave empty for decorative stock photos. */
    imageAlt: z.string().optional(),

    category: z.string().optional(),
    tags: z.array(z.string()).optional(),
    author: z.string().optional(),

    metadata: metadataDefinition(),
  }),
});

const encyclopaediaCollection = defineCollection({
  // Only reviewed, explicitly approved entries may be published (src/config/encyclopaedia.ts).
  // The private history archive is never an input here: entries are written by hand.
  loader: glob({ pattern: '*.md', base: 'src/data/encyclopaedia' }),
  schema: z.object({
    title: z.string(),
    abbreviation: z.string().optional(),
    aliases: z.array(z.string()).default([]),
    category: z.enum([
      'Cannabinoid physiology',
      'Tissue and structure',
      'Movement and the nervous system',
      'Pain and protective responses',
      'Colloquial and consumer terms',
    ]),
    /** One neutral sentence. It is the definition shown in search results and at the top of the entry. */
    summary: z.string(),
    evidenceStatus: z.enum(['established', 'partly-established', 'contested', 'limited-human-evidence', 'colloquial']),
    approval: z.enum(['draft', 'approved']).default('draft'),
    related: z.array(z.string()).default([]),
    hypotheses: z
      .array(
        z.object({
          id: z.string(),
          statement: z.string(),
          basis: z.string(),
          wouldSupport: z.string(),
          wouldWeaken: z.string(),
        })
      )
      .default([]),
    sources: z
      .array(
        z.object({
          label: z.string(),
          note: z.string().optional(),
          /** True only when the citation has been checked against the publisher or PubMed record. */
          verified: z.boolean().default(false),
        })
      )
      .default([]),
    revisions: z.array(z.object({ date: z.string(), note: z.string() })).min(1),
  }),
});

export const collections = {
  post: postCollection,
  encyclopaedia: encyclopaediaCollection,
};
