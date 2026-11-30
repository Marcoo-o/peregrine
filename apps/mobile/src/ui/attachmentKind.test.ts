import { describe, expect, it } from 'vitest'
import { kindOf } from './attachmentKind'

describe('the kind of an attachment, as a short word', () => {
  it('is the end of its name when that is short', () => {
    expect(kindOf('report.PDF', 'application/pdf')).toBe('pdf')
    expect(kindOf('Quarterly.final.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')).toBe('xlsx')
  })

  it('is what follows the slash of its type when the name has no end of its own', () => {
    expect(kindOf('README', 'text/plain')).toBe('plain')
    expect(kindOf('archive.something-long', 'application/x-tar')).toBe('tar')
    expect(kindOf('data', 'application/vnd.ms-excel')).toBe('ms-excel')
    expect(kindOf('feed', 'application/atom+xml')).toBe('xml')
  })
})
