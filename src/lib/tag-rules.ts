// 标签治理（v2.9.3 · P1-7）：白名单 / 试用标签 / 旧标签去向，只在 src/data/taxonomy.json 维护
import taxonomy from '../data/taxonomy.json';

const tax = taxonomy as unknown as {
  tagGroups?: { name: string; tags: string[] }[];
  customTags?: string[];
  trialTags?: string[];
  maxTagsPerPost?: number;
  tagAliases?: Record<string, string>;
};

/** 标签白名单（标签只管主题词；变更范围之类不再做标签） */
export const TAG_WHITELIST: string[] = [...new Set([...(tax.tagGroups ?? []).flatMap((g) => g.tags), ...(tax.customTags ?? [])])];

/** 试用期标签：目前只有 1 篇，先用着，写满 3 篇转正或回收 */
export const TAG_TRIAL: string[] = tax.trialTags ?? [];

/** 每篇标签上限 */
export const MAX_TAGS_PER_POST: number = tax.maxTagsPerPost ?? 3;

/** 旧标签 → 新标签（空字符串表示统一跳标签总览），用于旧标签页兜底跳转 */
export const TAG_ALIASES: Record<string, string> = tax.tagAliases ?? {};

export function isTrialTag(tag: string): boolean {
  return TAG_TRIAL.includes(tag);
}