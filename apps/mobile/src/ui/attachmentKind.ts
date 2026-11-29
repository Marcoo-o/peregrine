/** The kind of a file as a short word: the end of its name when it has one that is short (`pdf`, `xlsx`), else what follows the slash of its type, without the prefixes that only say how it is made. */
export function kindOf(filename: string, contentType: string): string {
  const ending = filename.includes('.') ? (filename.split('.').pop() ?? '') : ''
  if (/^[a-z0-9]{1,5}$/i.test(ending)) return ending.toLowerCase()
  const subtype = contentType.split(';')[0].split('/')[1] ?? contentType
  return subtype
    .replace(/^(x-|vnd\.)/, '')
    .replace(/^.*\+/, '')
    .toLowerCase()
}
