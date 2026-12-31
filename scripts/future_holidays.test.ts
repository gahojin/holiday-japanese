import fs from 'node:fs'
import path from 'node:path'
import { parse } from 'yaml'
import { CALCULATED_FIRST_YEAR, CALCULATED_LAST_YEAR, calculateHolidays } from './future_holidays.js'

type DatasetHoliday = { date: string; name: string; name_en: string }

const text = fs.readFileSync(path.join(import.meta.dirname, '../dataset/holidays_detailed.yml'), 'utf-8')
const dataset = Object.values(parse(text) as Record<string, DatasetHoliday>)
const datasetLastYear = Math.max(...dataset.map(({ date }) => Number(date.slice(0, 4))))

describe('calculateHolidays', () => {
  it('計算結果がデータセットと一致するか', () => {
    for (let year = CALCULATED_FIRST_YEAR; year <= Math.min(datasetLastYear, CALCULATED_LAST_YEAR); year++) {
      const expected = dataset.filter(({ date }) => date.startsWith(`${year}-`)).map(({ date, name, name_en }) => ({ date, name, name_en }))
      expect(calculateHolidays(year)).toEqual(expected)
    }
  })

  it('計算できない年はエラーとなるか', () => {
    expect(() => calculateHolidays(CALCULATED_FIRST_YEAR - 1)).toThrow(RangeError)
    expect(() => calculateHolidays(CALCULATED_LAST_YEAR + 1)).toThrow(RangeError)
    expect(() => calculateHolidays(Number.NaN)).toThrow(RangeError)
  })
})
