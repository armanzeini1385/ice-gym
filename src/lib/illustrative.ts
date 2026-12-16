const ILLUSTRATIVE_SPACE_SLUGS = new Set(['pilates-studio', 'pool', 'sauna-steam', 'recovery']);

export function isIllustrativeSpace(slug: string) {
  return ILLUSTRATIVE_SPACE_SLUGS.has(slug);
}

export const ILLUSTRATIVE_FA = 'تصویر نمونه';
export const ILLUSTRATIVE_EN = 'Illustrative image';
