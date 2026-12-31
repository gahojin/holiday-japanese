// 祝日データセットに含まれない年の祝日を、現行の「国民の祝日に関する法律」に基づいて計算する

type CalculatedHoliday = {
  date: string
  name: string
  name_en: string
}

// 祝日を計算する最終年 (春分日/秋分日の略算式の係数が 1980年〜2099年用のため、2100年以降は計算できない)
const CALCULATED_LAST_YEAR = 2099

// 現行の祝日 (天皇誕生日が 2月23日、山の日などの特例移動なし) が揃うのは 2022年以降
const CALCULATED_FIRST_YEAR = 2022

const MONDAY = 1
const SUNDAY = 0

const DATE_MILLISECONDS = 1000 * 60 * 60 * 24

// 指定した月の第n月曜日の日
const nthMonday = (year: number, month: number, n: number): number => {
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay()
  return 1 + ((MONDAY - firstWeekday + 7) % 7) + (n - 1) * 7
}

// 春分日/秋分日の略算式 (1980年〜2099年)
const equinoxDay = (year: number, base: number): number => {
  const elapsed = year - 1980
  return Math.floor(base + 0.242194 * elapsed) - Math.floor(elapsed / 4)
}

const formatDate = (time: number): string => new Date(time).toISOString().slice(0, 10)

const calculateHolidays = (year: number): CalculatedHoliday[] => {
  if (!Number.isInteger(year) || year < CALCULATED_FIRST_YEAR || year > CALCULATED_LAST_YEAR) {
    throw new RangeError(`祝日を計算できない年です. ${year}`)
  }

  // 国民の祝日 (第2条)
  const nationalHolidays: [month: number, day: number, name: string, nameEn: string][] = [
    [1, 1, '元日', "New Year's Day"],
    [1, nthMonday(year, 1, 2), '成人の日', 'Coming of Age Day'],
    [2, 11, '建国記念の日', 'National Foundation Day'],
    [2, 23, '天皇誕生日', "Emperor's Birthday"],
    [3, equinoxDay(year, 20.8431), '春分の日', 'Vernal Equinox Day'],
    [4, 29, '昭和の日', 'Showa Day'],
    [5, 3, '憲法記念日', 'Constitution Memorial Day'],
    [5, 4, 'みどりの日', 'Greenery Day'],
    [5, 5, 'こどもの日', "Children's Day"],
    [7, nthMonday(year, 7, 3), '海の日', 'Marine Day'],
    [8, 11, '山の日', 'Mountain Day'],
    [9, nthMonday(year, 9, 3), '敬老の日', 'Respect for the Aged Day'],
    [9, equinoxDay(year, 23.2488), '秋分の日', 'Autumnal Equinox Day'],
    [10, nthMonday(year, 10, 2), 'スポーツの日', 'Health and Sports Day'],
    [11, 3, '文化の日', 'National Culture Day'],
    [11, 23, '勤労感謝の日', 'Labor Thanksgiving Day'],
  ]
  const national = new Map(nationalHolidays.map(([month, day, name, nameEn]) => [Date.UTC(year, month - 1, day), { name, nameEn }]))
  const result = new Map(national)

  for (const time of national.keys()) {
    // 振替休日 (第3条第2項): 祝日が日曜日の場合、その日後の最も近い祝日でない日を休日とする
    if (new Date(time).getUTCDay() === SUNDAY) {
      let substitute = time + DATE_MILLISECONDS
      while (national.has(substitute)) {
        substitute += DATE_MILLISECONDS
      }
      // データセットに合わせて、直前の祝日の名称を付ける
      const previous = national.get(substitute - DATE_MILLISECONDS)
      result.set(substitute, { name: `${previous?.name} 振替休日`, nameEn: 'Holiday in lieu' })
    }

    // 国民の休日 (第3条第3項): 前日と翌日が祝日である、祝日でない日を休日とする
    const between = time + DATE_MILLISECONDS
    if (!result.has(between) && national.has(between + DATE_MILLISECONDS)) {
      result.set(between, { name: '休日', nameEn: "Citizen's Holiday" })
    }
  }

  return [...result].sort(([a], [b]) => a - b).map(([time, { name, nameEn }]) => ({ date: formatDate(time), name, name_en: nameEn }))
}

export type { CalculatedHoliday }
export { CALCULATED_FIRST_YEAR, CALCULATED_LAST_YEAR, calculateHolidays }
