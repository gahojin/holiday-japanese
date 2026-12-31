import { between as holidayJpBetween } from '@holiday-jp/holiday_jp'
import { getHolidaysOf } from 'japanese-holidays'
import { parse } from 'yaml'
import { between, isHoliday } from '~/index.js'

const HOLIDAYS_URL = 'https://raw.githubusercontent.com/holiday-jp/holiday_jp/master/holidays.yml'

const HOLIDAY_IN_LIEU_PATTERN = / 振替休日$/

type Scenario = {
  name: string
  timezone: string
  systemTimeUtc: string
}

const scenarios: Scenario[] = [
  {
    name: 'JST (UTC+9) 0:00',
    timezone: 'Asia/Tokyo',
    systemTimeUtc: '2025-06-10T15:00:00.000Z', // JST 2025/06/11 00:00:00
  },
  {
    name: 'JST (UTC+9) 9:00',
    timezone: 'Asia/Tokyo',
    systemTimeUtc: '2025-06-10T00:00:00.000Z', // UTC 00:00 = JST 09:00
  },
  {
    name: 'JST (UTC+9) 21:00',
    timezone: 'Asia/Tokyo',
    systemTimeUtc: '2025-06-10T12:00:00.000Z', // UTC 12:00 = JST 21:00
  },
  {
    name: 'UTC (UTC+0) 12:00',
    timezone: 'UTC',
    systemTimeUtc: '2025-06-10T12:00:00.000Z', // UTC 12:00
  },
  {
    name: 'EST (UTC-5) 7:00',
    timezone: 'America/New_York', // 東部標準時 (UTC-5)
    systemTimeUtc: '2025-06-10T12:00:00.000Z', // UTC 12:00 = EST 07:00
  },
  {
    name: 'PST (UTC-8) 4:00',
    timezone: 'America/Los_Angeles', // 太平洋標準時 (UTC-8)
    systemTimeUtc: '2025-06-10T12:00:00.000Z', // UTC 12:00 = PST 04:00
  },
]

describe.each(scenarios)('isHoliday', ({ name, timezone, systemTimeUtc }) => {
  beforeAll(() => {
    process.env.TZ = timezone
    vi.setSystemTime(new Date(systemTimeUtc))
  })

  afterAll(() => {
    vi.useRealTimers()
  })

  it(`${name}: 特定の日が祝日か`, () => {
    // スポーツの日
    expect(isHoliday(new Date(2024, 9, 14))).toBe(true)
    expect(isHoliday(new Date(2024, 9, 15))).toBe(false)
    expect(isHoliday(new Date(2024, 9, 13))).toBe(false)

    // 山の日
    expect(isHoliday(new Date(2015, 7, 11))).toBe(false)
    for (let year = 2016; year <= 2050; year++) {
      switch (year) {
        case 2020: {
          expect(isHoliday(new Date(year, 7, 10))).toBe(true)
          expect(isHoliday(new Date(year, 7, 11))).toBe(false)
          break
        }
        case 2021: {
          expect(isHoliday(new Date(year, 7, 8))).toBe(true)
          expect(isHoliday(new Date(year, 7, 11))).toBe(false)
          break
        }
        default: {
          expect(isHoliday(new Date(year, 7, 11))).toBe(true)
          break
        }
      }
    }
    // 山の日 (振替休日)
    expect(isHoliday(new Date(2021, 7, 9))).toBe(true)
  })

  it('holidays.yml から取得した祝日が祝日として扱われるか', async () => {
    const res = await fetch(HOLIDAYS_URL)
    const body = await res.text()
    const dataset: Record<string, string> = parse(body)
    for (const date of Object.keys(dataset)) {
      expect(isHoliday(new Date(`${date}T00:00:00.000`))).toBe(true)
    }
  })

  it('境界値', () => {
    expect(isHoliday(new Date(1970, 0, 1))).toBe(true)

    // データセットから外れた年の場合
    expect(isHoliday(new Date(1969, 11, 31))).toBe(false)
    expect(isHoliday(new Date(3000, 0, 1))).toBe(false)
  })

  it('データセットより後の年 (計算した祝日)', () => {
    expect(isHoliday(new Date(2050, 11, 31))).toBe(false)
    expect(isHoliday(new Date(2051, 0, 1))).toBe(true)
    expect(isHoliday(new Date(2051, 0, 1, 23, 59, 59, 999))).toBe(true)
    // 元日が日曜日のため振替休日
    expect(isHoliday(new Date(2051, 0, 2))).toBe(true)
    // 平日
    expect(isHoliday(new Date(2051, 0, 3))).toBe(false)

    // 最終年
    expect(isHoliday(new Date(2099, 10, 23))).toBe(true)
    expect(isHoliday(new Date(2099, 11, 31))).toBe(false)
    expect(isHoliday(new Date(2100, 0, 1))).toBe(false)
  })

  it('不正データ', () => {
    expect(isHoliday(new Date('invalid'))).toBe(false)
  })
})

describe.each(scenarios)('between', ({ name, timezone, systemTimeUtc }) => {
  beforeAll(() => {
    process.env.TZ = timezone
    vi.setSystemTime(new Date(systemTimeUtc))
  })

  afterAll(() => {
    vi.useRealTimers()
  })

  it(`${name}: 特定の日チェック`, () => {
    expect(between(new Date(2025, 0, 1), new Date(2025, 0, 31))).toEqual([
      { date: new Date(2025, 0, 1), nameJa: '元日', nameEn: `New Year's Day` },
      { date: new Date(2025, 0, 13), nameJa: '成人の日', nameEn: 'Coming of Age Day' },
    ])
  })

  it(`${name}: 境界チェック`, () => {
    expect(between(new Date(2025, 0, 2), new Date(2025, 0, 12))).toHaveLength(0)
    expect(between(new Date(2025, 0, 1), new Date(2025, 0, 12))).toEqual([{ date: new Date(2025, 0, 1), nameJa: '元日', nameEn: `New Year's Day` }])
    expect(between(new Date(2025, 0, 13), new Date(2025, 0, 31))).toEqual([
      { date: new Date(2025, 0, 13), nameJa: '成人の日', nameEn: 'Coming of Age Day' },
    ])
    expect(between(new Date(2025, 0, 11), new Date(2025, 0, 31))).toEqual([
      { date: new Date(2025, 0, 13), nameJa: '成人の日', nameEn: 'Coming of Age Day' },
    ])
    expect(between(new Date(2025, 0, 1), new Date(2025, 0, 1))).toEqual([{ date: new Date(2025, 0, 1), nameJa: '元日', nameEn: `New Year's Day` }])

    expect(between(new Date(1970, 0, 1), new Date(1970, 0, 15))).toEqual([
      { date: new Date(1970, 0, 1), nameJa: '元日', nameEn: `New Year's Day` },
      { date: new Date(1970, 0, 15), nameJa: '成人の日', nameEn: 'Coming of Age Day' },
    ])

    expect(between(new Date(2024, 1, 30), new Date(2024, 2, 1))).toHaveLength(0)

    // データセットから外れた年の場合
    expect(between(new Date(3000, 0, 1), new Date(3000, 2, 10))).toHaveLength(0)
  })

  it(`${name}: データセットより後の年 (計算した祝日)`, () => {
    const newYearsDay = { date: new Date(2051, 0, 1), nameJa: '元日', nameEn: `New Year's Day` }
    // データセットの最終年をまたぐ期間
    expect(between(new Date(2050, 10, 23), new Date(2051, 0, 1))).toEqual([
      { date: new Date(2050, 10, 23), nameJa: '勤労感謝の日', nameEn: 'Labor Thanksgiving Day' },
      newYearsDay,
    ])
    expect(between(new Date(2051, 0, 1), new Date(2051, 0, 1))).toEqual([newYearsDay])
    expect(between(new Date(2050, 11, 1), new Date(2050, 11, 31))).toHaveLength(0)
    // 元日が日曜日のため振替休日
    expect(between(new Date(2051, 0, 2), new Date(2051, 0, 8))).toEqual([
      { date: new Date(2051, 0, 2), nameJa: '元日 振替休日', nameEn: 'Holiday in lieu' },
    ])
    expect(between(new Date(2051, 0, 3), new Date(2051, 0, 8))).toHaveLength(0)

    // 最終年の境界
    expect(between(new Date(2099, 10, 23), new Date(2100, 11, 31))).toHaveLength(1)
    expect(between(new Date(2100, 0, 1), new Date(2100, 11, 31))).toHaveLength(0)
  })

  it('不正データ', () => {
    expect(between(new Date('invalid'), new Date(2025, 0, 31))).toHaveLength(0)
    expect(between(new Date(1970, 0, 1), new Date('invalid'))).toHaveLength(0)
    expect(between(new Date('invalid'), new Date('invalid'))).toHaveLength(0)
  })

  it(`${name}: 他ライブラリとのデータ互換性チェック`, () => {
    for (let year = 2020; year < 2050; year++) {
      const thisLibrary = between(new Date(year, 0, 1), new Date(year, 11, 31)).map((a) => {
        let name = a.nameJa
        if (HOLIDAY_IN_LIEU_PATTERN.test(name)) {
          name = '振替休日'
        }
        return name
      })
      const japaneseHolidays = getHolidaysOf(year).map((a) => {
        let name = a.name
        if (name === '国民の休日') {
          name = '休日'
        }
        return name
      })
      const holidayJp = holidayJpBetween(new Date(year, 0, 1), new Date(year, 11, 31)).map((a) => {
        let name = a.name
        if (HOLIDAY_IN_LIEU_PATTERN.test(name)) {
          name = '振替休日'
        }
        return name
      })
      expect(thisLibrary).toEqual(japaneseHolidays)
      expect(thisLibrary).toEqual(holidayJp)
    }
  })

  it(`${name}: 計算した祝日の他ライブラリとの互換性チェック`, () => {
    for (let year = 2051; year <= 2099; year++) {
      const thisLibrary = between(new Date(year, 0, 1), new Date(year, 11, 31)).map(({ date, nameJa }) => ({
        month: date.getMonth() + 1,
        date: date.getDate(),
        name: HOLIDAY_IN_LIEU_PATTERN.test(nameJa) ? '振替休日' : nameJa,
      }))
      const japaneseHolidays = getHolidaysOf(year).map(({ month, date, name }) => ({ month, date, name: name === '国民の休日' ? '休日' : name }))
      expect(thisLibrary).toEqual(japaneseHolidays)
    }
  })
})
