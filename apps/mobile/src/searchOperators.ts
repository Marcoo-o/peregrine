/** The words of a search as they are typed: split where there is white space, except inside quotes (`tag:"Rote Rechnung"`). */
function tokens(query: string): string[] {
  return query.match(/(?:[^\s"]+|"[^"]*")+/g) ?? []
}

const same = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase()

/** Whether the search has an operator (`ist:ungelesen`, `hat:anhang`, `tag:Name`) as one of its words, in any case. */
export function hasOperator(query: string, operator: string): boolean {
  return tokens(query).some((token) => same(token, operator))
}

/** The search with the operator added at its end when it is not in it, and taken out when it is. The rest of what is typed is kept as it is. */
export function toggleOperator(query: string, operator: string): string {
  if (!hasOperator(query, operator)) return query.trim() === '' ? operator : `${query.trimEnd()} ${operator}`
  return tokens(query)
    .filter((token) => !same(token, operator))
    .join(' ')
}

/** A tag as the search names it: by its name, in quotes when the name has a space in it. */
export const tagOperator = (name: string): string => `tag:${/\s/.test(name) ? `"${name}"` : name}`
