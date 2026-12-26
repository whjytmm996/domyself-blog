// 分类体系（v2.9.3 · P1-6）：分类名 / 描述 / 是否日志，只在 src/data/taxonomy.json 维护一处；
// 前台（首页入口、分类页、归档筛选、面包屑）、RSS、本地后台都从这里取。
import taxonomy from '../data/taxonomy.json';

export interface CategoryDef {
  name: string;
  desc: string;
  log?: boolean;
}

export const CATEGORY_LIST = taxonomy.categories as CategoryDef[];
export const LOG_CATEGORY = CATEGORY_LIST.find((c) => c.log)?.name ?? '站点日志';

/** 旧分类名 → 新分类名：用于 301 与数据兜底 */
export const LEGACY_CATEGORY_MAP: Record<string, string> = {
  更新日志: LOG_CATEGORY,
  海外业务: '通信出海',
};

export function isLogCategory(name: string | undefined): boolean {
  return name === LOG_CATEGORY || name === '更新日志' || name === '技术博客';
}

export function categoryDesc(name: string): string {
  return CATEGORY_LIST.find((c) => c.name === name)?.desc ?? '';
}