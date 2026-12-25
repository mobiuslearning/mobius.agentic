import type { APIRoute } from 'astro';
import { getAllResources, typeMeta } from '../lib/resources';

export const GET: APIRoute = async () => {
  const resources = await getAllResources();

  const items = resources.map((item) => ({
    id: `${item.type}/${item.slug}`,
    slug: item.slug,
    type: item.type,
    typeLabel: typeMeta[item.type].label,
    typeSingular: typeMeta[item.type].singular,
    typeMark: typeMeta[item.type].mark,
    href: item.href,
    title: item.data.title,
    description: item.data.description,
    category: item.data.category,
    tags: item.data.tags,
    author: item.data.author,
    featured: item.data.featured,
    updatedAt: item.data.updatedAt.toISOString(),
    source: item.data.source ?? null,
    whenToUse: item.data.whenToUse ?? null,
    worksWith: item.data.worksWith ?? [],
    readingMinutes: item.readingMinutes,
    wordCount: item.wordCount,
    markdown: item.body ?? '',
  }));

  return new Response(
    JSON.stringify(
      {
        name: 'Mobius Agentic',
        description: '经过实践的 Skills、Prompts、工作流与审美判断。',
        generatedAt: new Date().toISOString(),
        total: items.length,
        items,
      },
      null,
      2,
    ),
    {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
      },
    },
  );
};
