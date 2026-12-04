/**
 * Date du jour en japonais, avec la lecture de chaque partie : les jours du
 * mois ont des lectures irrégulières (`4日` = よっか, `20日` = はつか…)
 * qu'il est utile de voir écrites.
 */

/** Lecture des mois, index 0 = janvier. */
const MONTH_READINGS = [
  "いちがつ",
  "にがつ",
  "さんがつ",
  "しがつ",
  "ごがつ",
  "ろくがつ",
  "しちがつ",
  "はちがつ",
  "くがつ",
  "じゅうがつ",
  "じゅういちがつ",
  "じゅうにがつ",
]

/** Lecture des jours du mois, index 0 = le 1er. */
const DAY_READINGS = [
  "ついたち",
  "ふつか",
  "みっか",
  "よっか",
  "いつか",
  "むいか",
  "なのか",
  "ようか",
  "ここのか",
  "とおか",
  "じゅういちにち",
  "じゅうににち",
  "じゅうさんにち",
  "じゅうよっか",
  "じゅうごにち",
  "じゅうろくにち",
  "じゅうしちにち",
  "じゅうはちにち",
  "じゅうくにち",
  "はつか",
  "にじゅういちにち",
  "にじゅうににち",
  "にじゅうさんにち",
  "にじゅうよっか",
  "にじゅうごにち",
  "にじゅうろくにち",
  "にじゅうしちにち",
  "にじゅうはちにち",
  "にじゅうくにち",
  "さんじゅうにち",
  "さんじゅういちにち",
]

/** Jours de la semaine, index 0 = dimanche (`Date#getDay`). */
const WEEKDAYS = [
  { kanji: "日曜日", reading: "にちようび" },
  { kanji: "月曜日", reading: "げつようび" },
  { kanji: "火曜日", reading: "かようび" },
  { kanji: "水曜日", reading: "すいようび" },
  { kanji: "木曜日", reading: "もくようび" },
  { kanji: "金曜日", reading: "きんようび" },
  { kanji: "土曜日", reading: "どようび" },
]

const ERA_FORMAT = new Intl.DateTimeFormat("ja-JP-u-ca-japanese", {
  era: "long",
  year: "numeric",
})

/** Une partie de la date : texte et sa lecture en hiragana. */
export interface DatePart {
  text: string
  reading: string
}

export interface JapaneseDate {
  /** `12月`. */
  month: DatePart
  /** `4日`. */
  day: DatePart
  /** `金曜日`. */
  weekday: DatePart
  /** Année de l'ère impériale : `令和8年`. */
  era: string
  /** Année grégorienne : `2026年`. */
  year: string
}

export function japaneseDate(date = new Date()): JapaneseDate {
  const month = date.getMonth()
  const day = date.getDate()
  const weekday = WEEKDAYS[date.getDay()]
  return {
    month: { text: `${month + 1}月`, reading: MONTH_READINGS[month] },
    day: { text: `${day}日`, reading: DAY_READINGS[day - 1] },
    weekday: { text: weekday.kanji, reading: weekday.reading },
    era: ERA_FORMAT.format(date),
    year: `${date.getFullYear()}年`,
  }
}

/** Date locale `AAAA-MM-JJ` (et non UTC : le « jour » est celui de l'utilisateur). */
export function localDayKey(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}
