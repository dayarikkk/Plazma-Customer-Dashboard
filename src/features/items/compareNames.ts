/** Параметр, который удалось прочитать из названия: как написан и чему равен. */
interface Param {
  text: string
  value: string
}

const diameter = /(?:ду|dn)\s*(\d+(?:\/\d+)?)/i
const stiffness = /sn\s*(\d+)/i
const angle = /(\d+)\s*°/
// Не \b: в JavaScript граница слова не понимает кириллицу, поэтому после «м» запрещаем букву явно.
const length = /(\d+(?:[.,]\d+)?)\s*(мм|м)(?![а-яё])/i

function find(name: string, pattern: RegExp, toValue: (match: RegExpExecArray) => string): Param | null {
  const match = pattern.exec(name)
  return match && { text: match[0], value: toValue(match) }
}

const readers: ((name: string) => Param | null)[] = [
  (name) => find(name, diameter, (match) => `DN${match[1]}`),
  (name) => find(name, stiffness, (match) => `SN${match[1]}`),
  (name) => find(name, angle, (match) => `${match[1]}°`),
  (name) =>
    find(name, length, (match) => {
      const size = Number(match[1]?.replace(',', '.'))
      return `${match[2]?.toLowerCase() === 'м' ? size * 1000 : size} мм`
    }),
]

export interface NameComparison {
  /** Есть в обоих названиях и совпадает: «Ду110 = DN110», «SN4». */
  same: string[]
  /** Есть в обоих, но значения разные. */
  different: string[]
  /** Поставщик указал, покупатель не просил. */
  added: string[]
  /** Покупатель просил, в названии поставщика нет. */
  missing: string[]
}

/**
 * Сравнивает диаметр, класс жёсткости, угол и длину. Это сверка названий, а не вывод
 * «товар подходит»: материал и назначение здесь намеренно не оцениваются.
 */
export function compareNames(clientName: string, supplierName: string): NameComparison {
  const result: NameComparison = { same: [], different: [], added: [], missing: [] }
  for (const read of readers) {
    const asked = read(clientName)
    const offered = read(supplierName)
    if (asked && offered) {
      if (asked.value !== offered.value) result.different.push(`${asked.text} и ${offered.text}`)
      else result.same.push(asked.text === offered.text ? asked.text : `${asked.text} = ${offered.text}`)
    } else if (offered) result.added.push(offered.text)
    else if (asked) result.missing.push(asked.text)
  }
  return result
}
