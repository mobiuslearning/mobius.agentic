import type { APIRoute } from 'astro';
import { getAllResources, typeMeta } from '../lib/resources';

function escapeXml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export const GET: APIRoute = async ({ site }) => {
  const baseUrl = (site?.toString() || 'https://agentic.mobius.cool').replace(/\/$/, '');
  const resources = await getAllResources();

  const itemsXml = resources
    .map((item) => {
      const link = `${baseUrl}${item.href}`;
      const meta = typeMeta[item.type];
      const categories = [meta.singular, item.data.category, ...item.data.tags]
        .map((cat) => `<category>${escapeXml(cat)}</category>`)
        .join('');

      return [
        '    <item>',
        `      <title>${escapeXml(`[${meta.singular}] ${item.data.title}`)}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `      <description>${escapeXml(item.data.description)}</description>`,
        `      <pubDate>${item.data.updatedAt.toUTCString()}</pubDate>`,
        `      ${categories}`,
        '    </item>',
      ].join('\n');
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Mobius Agentic</title>
    <link>${escapeXml(baseUrl)}</link>
    <description>持续整理经过实践的 Skills、Prompts、工作流与审美判断。</description>
    <language>zh-CN</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${escapeXml(`${baseUrl}/rss.xml`)}" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
    },
  });
};
