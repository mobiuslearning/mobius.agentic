import { getCollection, type CollectionEntry } from 'astro:content';

export const resourceTypes = ['skills', 'prompts', 'workflows', 'taste'] as const;
export type ResourceType = (typeof resourceTypes)[number];
export type ResourceEntry = CollectionEntry<ResourceType>;

export type TypedResource = ResourceEntry & {
  type: ResourceType;
  slug: string;
  href: string;
  readingMinutes: number;
  wordCount: number;
};

export const typeMeta = {
  skills: {
    label: 'Skills',
    singular: 'Skill',
    mark: 'S',
    description: '可复用的能力包与执行规范',
    actionHint: '适合放进 Agent 规则或系统指令中长期复用',
  },
  prompts: {
    label: 'Prompts',
    singular: 'Prompt',
    mark: 'P',
    description: '经过打磨、可直接使用的提示词',
    actionHint: '支持直接填入变量后一键复制使用',
  },
  workflows: {
    label: '工作流',
    singular: '工作流',
    mark: 'W',
    description: '从输入到交付的完整行动路径',
    actionHint: '按步骤推进复杂任务，减少遗漏与返工',
  },
  taste: {
    label: 'Taste',
    singular: 'Taste',
    mark: 'T',
    description: '值得收藏的审美参考与判断',
    actionHint: '建立判断标准，解释为什么好方案更好',
  },
} as const;

export function cleanSlug(id: string) {
  return id.replace(/\.(md|mdx)$/, '');
}

export function resourceHref(type: ResourceType, id: string) {
  return `/${type}/${cleanSlug(id)}`;
}

export function estimateReadingStats(body = '') {
  const plain = body
    .replace(/```[\s\S]*?```/g, (block) => block.replace(/```[^\n]*/g, ''))
    .replace(/[#>*`_\-\[\]()]/g, ' ')
    .trim();
  const cjkChars = (plain.match(/[\u4e00-\u9fff]/g) || []).length;
  const latinWords = plain
    .replace(/[\u4e00-\u9fff]/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
  const wordCount = cjkChars + latinWords;
  const readingMinutes = Math.max(1, Math.ceil(cjkChars / 380 + latinWords / 200));
  return { wordCount, readingMinutes };
}

export function enrichResource(entry: ResourceEntry, type: ResourceType): TypedResource {
  const slug = cleanSlug(entry.id);
  const { wordCount, readingMinutes } = estimateReadingStats(entry.body ?? '');
  return {
    ...entry,
    type,
    slug,
    href: resourceHref(type, entry.id),
    wordCount,
    readingMinutes,
  };
}

export async function getResourcesByType(type: ResourceType): Promise<TypedResource[]> {
  const entries = await getCollection(type);
  return entries
    .map((entry) => enrichResource(entry, type))
    .sort((a, b) => b.data.updatedAt.getTime() - a.data.updatedAt.getTime());
}

export async function getAllResources(): Promise<TypedResource[]> {
  const groups = await Promise.all(resourceTypes.map((type) => getResourcesByType(type)));
  return groups
    .flat()
    .sort((a, b) => b.data.updatedAt.getTime() - a.data.updatedAt.getTime());
}

export function getRelatedResources(
  current: TypedResource,
  allResources: TypedResource[],
  limit = 3,
): TypedResource[] {
  const currentTags = new Set(current.data.tags.map((t) => t.toLowerCase()));

  return allResources
    .filter((item) => !(item.type === current.type && item.slug === current.slug))
    .map((item) => {
      let score = 0;
      if (item.data.category === current.data.category) score += 3;
      if (item.type === current.type) score += 2;
      for (const tag of item.data.tags) {
        if (currentTags.has(tag.toLowerCase())) score += 2;
      }
      if (item.data.featured) score += 0.5;
      return { item, score };
    })
    .sort((a, b) => b.score - a.score || b.item.data.updatedAt.getTime() - a.item.data.updatedAt.getTime())
    .slice(0, limit)
    .map((x) => x.item);
}

export function formatShortDate(date: Date) {
  return date.toLocaleDateString('zh-CN', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function formatCompactDate(date: Date) {
  return date.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' });
}
