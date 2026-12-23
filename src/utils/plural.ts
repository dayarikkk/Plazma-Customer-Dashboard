const rules = new Intl.PluralRules('ru')

/** plural(9, 'позиция', 'позиции', 'позиций') → 'позиций' */
export function plural(count: number, one: string, few: string, many: string): string {
  const rule = rules.select(count)
  return rule === 'one' ? one : rule === 'few' ? few : many
}
