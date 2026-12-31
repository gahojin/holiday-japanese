# holiday-japanese

日本の祝日/休日判定ユーティリティ

[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)
[![NPM Version](https://img.shields.io/npm/v/%40gahojin-inc%2Fholiday-japanese?activeTab=versions)](https://www.npmjs.com/package/@gahojin-inc/holiday-japanese)


## 使い方
 
```shell
npm install @gahojin-inc/holiday-japanese
```

```ts
import { between, isHoliday } from '@gahojin-inc/holiday-japanese'
 
isHoliday(new Date(2024, 9, 14))
//=> true (スポーツの日)
 
between(new Date(2025, 0, 1), new Date(2025, 0, 31))
//=> [
//   { date: Wed Jan 01 2025 00:00:00, nameJa: '元日', nameEn: "New Year's Day" },
//   { date: Mon Jan 13 2025 00:00:00, nameJa: '成人の日', nameEn: 'Coming of Age Day' },
// ]
```

## API
 
### `isHoliday(date: Date): boolean`
 
指定した日が祝日(振替休日を含む)かどうかを判定する。
 
### `between(start: Date, end: Date): Holiday[]`
 
指定した期間(両端を含む)に含まれる祝日を、日付の昇順で返す。
 
```ts
type Holiday = {
  date: Date
  nameJa: string // 祝日名(日本語)
  nameEn: string // 祝日名(英語)
}
```

## 対応期間

1970年から2099年までの祝日/休日に対応しています。範囲外の日付は、`isHoliday` は `false` を返し、`between` の結果には含まれません。

| 期間           | 祝日の根拠                                                                 |
| -------------- | -------------------------------------------------------------------------- |
| 1970年〜2050年 | [データセット](#データセット) (将来の年は、データセット側での予測値を含む) |
| 2051年〜2099年 | 現行の「国民の祝日に関する法律」に基づく計算値 (ビルド時に算出)            |

春分の日・秋分の日は、前年2月の官報 (暦要項) で正式に決まります。それより先の年の祝日は公表された日付ではなく、いずれも予測値です。

2051年以降の計算規則は次のとおりです。

- 固定日の祝日、ハッピーマンデー、振替休日、国民の休日は、現行法の規定を適用
- 春分の日・秋分の日は、1980年〜2099年用の略算式で算出 (係数の適用範囲が2099年までのため、2100年以降は非対応)
  - 2074年の秋分は日付の変わり目に近く (日本時間 9月23日 0時3分頃の見込み)、正式な日付が1日ずれる可能性がある
- 将来の法改正、天皇の代替わりによる天皇誕生日の変更、臨時の祝日や祝日の移動は反映されない

計算値かどうかは API の戻り値では区別されません。区別が必要な場合は、年で判定してください。


## パフォーマンス

### Environment

- Device: Mac mini (M4, 10-core)
- Memory: 32 GB
- OS: macOS 26.6.2
- Node.js: v26.8.1
- Vitest: 5.0.0

**isHoliday**

| name | hz | mean (ms) | p99 (ms) | rme |
|---|---|---|---|---|
| holiday-japanese | 6,227,922.07 | 0.0002 | 0.0002 | ±0.06% |
| holiday_jp | 30,515.62 | 0.0329 | 0.0377 | ±0.07% |
| japanese-holidays | 2,797,510.76 | 0.0004 | 0.0005 | ±0.22% |

**between (1 year)**

| name | hz | mean (ms) | p99 (ms) | rme |
|---|---|---|---|---|
| holiday-japanese | 997,355.96 | 0.0010 | 0.0012 | ±0.08% |
| holiday_jp | 3,093.10 | 0.3235 | 0.3430 | ±0.06% |
| japanese-holidays | 823,791.80 | 0.0012 | 0.0015 | ±0.13% |

**between (10 years)**

| name | hz | mean (ms) | p99 (ms) | rme |
|---|---|---|---|---|
| holiday-japanese | 62,713.33 | 0.0161 | 0.0200 | ±0.15% |
| holiday_jp | 2,919.04 | 0.3430 | 0.3905 | ±0.11% |
| japanese-holidays | 79,536.69 | 0.0126 | 0.0144 | ±0.10% |


## データセット

祝日のデータセットに、holiday_jp (https://github.com/holiday-jp/holiday_jp) を使用しています。


## ライセンス

[Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0)

```
Copyright 2024, GAHOJIN, Inc.

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
```
