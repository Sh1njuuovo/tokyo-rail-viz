import type { MetroLine, MetroStation } from "./types";

export type Language = "zh" | "en" | "ja";

export const languageOptions: Array<{ id: Language; label: string }> = [
  { id: "zh", label: "中" },
  { id: "en", label: "EN" },
  { id: "ja", label: "日" }
];

export const uiText: Record<
  Language,
  {
    eyebrow: string;
    title: string;
    lines: string;
    stations: string;
    transfers: string;
    searchPlaceholder: string;
    selectStation: string;
    clickHint: string;
    japanese: string;
    chinese: string;
    english: string;
    codes: string;
    lineList: string;
    transferList: string;
    singleLine: string;
  }
> = {
  zh: {
    eyebrow: "东京轨道静态地图",
    title: "东京轨道可视化",
    lines: "线路",
    stations: "站点",
    transfers: "换乘",
    searchPlaceholder: "搜索 银座、浅草、A-01、E-01",
    selectStation: "选择一个站点",
    clickHint: "搜索站点，或点击地图上的站点。",
    japanese: "日文",
    chinese: "中文",
    english: "英文",
    codes: "站号",
    lineList: "线路",
    transferList: "换乘",
    singleLine: "单条可见线路"
  },
  en: {
    eyebrow: "Static Tokyo Rail Map",
    title: "Tokyo Rail Viz",
    lines: "lines",
    stations: "stations",
    transfers: "transfers",
    searchPlaceholder: "Search Ginza, Asakusa, A-01, E-01",
    selectStation: "Select a station",
    clickHint: "Search or click a station dot on the map.",
    japanese: "Japanese",
    chinese: "Chinese",
    english: "English",
    codes: "Codes",
    lineList: "Lines",
    transferList: "Transfers",
    singleLine: "Single visible rail line"
  },
  ja: {
    eyebrow: "東京鉄道 静的マップ",
    title: "東京鉄道ビジュアライザー",
    lines: "路線",
    stations: "駅",
    transfers: "乗換",
    searchPlaceholder: "銀座、浅草、A-01、E-01 を検索",
    selectStation: "駅を選択",
    clickHint: "駅を検索するか、地図上の駅をクリックしてください。",
    japanese: "日本語",
    chinese: "中国語",
    english: "英語",
    codes: "駅番号",
    lineList: "路線",
    transferList: "乗換",
    singleLine: "表示中の単一路線"
  }
};

export function stationName(station: MetroStation, language: Language): string {
  if (language === "zh") {
    return station.nameZh;
  }
  if (language === "ja") {
    return station.nameJa;
  }
  return station.nameEn;
}

export function lineName(line: MetroLine, language: Language): string {
  if (language === "zh") {
    return line.nameZh;
  }
  if (language === "ja") {
    return line.nameJa;
  }
  return line.nameEn;
}
