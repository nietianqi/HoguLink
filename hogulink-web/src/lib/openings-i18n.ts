import type { Locale } from '@hogulink/contracts';
const words = {
  title: ['今後7日間の空き状況', 'Open times in the next 7 days', '近7天可约时间'],
  help: [
    'いちばん短いメニューを開始できる時間です（日本時間）。長いメニューでは、選べる時間が少なくなります。',
    'When the shortest service can start, in Japan time. Longer services have fewer start times.',
    '时长最短的项目可以开始的时间（日本时间）。选更长的项目时，可选时间会少一些。',
  ],
  nav: ['空き状況', 'Open times', '可约时间'],
  today: ['本日', 'Today', '今天'],
  choose: ['この日で予約', 'Book this day', '约这天'],
  emptyWeek: [
    '今後7日間は空きがありません。予約欄では2週間先まで確認できます。',
    'Nothing is open in the next 7 days. The booking panel shows two weeks ahead.',
    '近7天没有可约的时间，可以在预约栏查看两周内的其他日期。',
  ],
  loading: ['空き状況を確認しています', 'Checking open times', '正在查询可约时间'],
  error: [
    '空き状況を読み込めませんでした。',
    'Open times could not be loaded.',
    '暂时无法读取可约时间。',
  ],
  retry: ['もう一度読み込む', 'Try again', '重新加载'],
  rosterTitle: ['担当者ごとの空き状況（7日間）', 'Who is open in the next 7 days', '近7天谁能约'],
  member: ['担当者', 'Therapist', '技师'],
  OPEN: ['空きあり', 'Open', '可约'],
  FEW: ['残りわずか', 'Few left', '所剩不多'],
  NONE: ['空きなし', 'None', '不可约'],
} as const;
export type OpeningsText = keyof typeof words;
export const op = (l: Locale, key: OpeningsText) => words[key][l === 'ja' ? 0 : l === 'en' ? 1 : 2];
