import type { Locale } from '@hogulink/contracts';

const words = {
  byArea: ['エリアから探す', 'Find by area', '按地区查找'],
  aboutService: ['リラクゼーションの内容と料金', 'About relaxation sessions', '了解放松服务与价格'],
  home: ['ホーム', 'Home', '首页'],
  fromPrice: ['料金の目安', 'Starting price', '参考起价'],
  travelFee: ['交通費', 'Travel fee', '交通费'],
  languages: ['対応言語', 'Languages', '服务语言'],
  provider: ['対応店舗', 'Shops', '服务店铺'],
  therapistsIn: [
    '{place}に訪問できるセラピスト',
    'Therapists who visit {place}',
    '可前往{place}的技师',
  ],
  shopsIn: ['{place}に対応する店舗', 'Shops serving {place}', '服务{place}的店铺'],
  otherAreas: ['ほかの対応エリア', 'Other areas', '其他服务地区'],
  menu: ['メニューと料金の目安', 'Services and starting prices', '项目与参考价格'],
  menuNote: [
    '指名料と交通費を含む最安の料金です。日時とエリアにより変わる場合があります。',
    'Lowest totals including nomination and travel fees. They can change with the time and area.',
    '以上为含指名费和交通费的最低总价，可能因时间和地区而变化。',
  ],
  neighbourhoods: ['主な地域', 'Neighbourhoods', '主要地段'],
  guides: ['予約ガイド', 'Booking guides', '预约指南'],
  otherGuides: ['ほかのガイド', 'More guides', '其他指南'],
  questions: ['よくある質問', 'Common questions', '常见问题'],
  readMore: ['詳しく見る', 'Read more', '查看详情'],
  updated: ['最終更新', 'Last updated', '最后更新'],
  therapists: ['対応できるセラピスト', 'Available therapists', '可预约的技师'],
} as const;
/** Well-known neighbourhoods inside each ward, in the words visitors use. Every one lies in the ward. */
const neighbourhoods: Record<string, readonly (readonly [string, string, string])[]> = {
  shinjuku: [
    ['西新宿', 'Nishi-Shinjuku', '西新宿'],
    ['四谷', 'Yotsuya', '四谷'],
    ['神楽坂', 'Kagurazaka', '神乐坂'],
    ['高田馬場', 'Takadanobaba', '高田马场'],
  ],
  shibuya: [
    ['恵比寿', 'Ebisu', '惠比寿'],
    ['原宿', 'Harajuku', '原宿'],
    ['代官山', 'Daikanyama', '代官山'],
    ['代々木', 'Yoyogi', '代代木'],
  ],
  minato: [
    ['六本木', 'Roppongi', '六本木'],
    ['赤坂', 'Akasaka', '赤坂'],
    ['青山', 'Aoyama', '青山'],
    ['新橋', 'Shimbashi', '新桥'],
  ],
  chuo: [
    ['銀座', 'Ginza', '银座'],
    ['日本橋', 'Nihonbashi', '日本桥'],
    ['築地', 'Tsukiji', '筑地'],
    ['八重洲', 'Yaesu', '八重洲'],
  ],
  taito: [
    ['浅草', 'Asakusa', '浅草'],
    ['上野', 'Ueno', '上野'],
    ['蔵前', 'Kuramae', '藏前'],
  ],
};
const column = (locale: Locale) => (locale === 'ja' ? 0 : locale === 'en' ? 1 : 2);
export const areaPlaces = (locale: Locale, area: string) =>
  (neighbourhoods[area] ?? []).map((names) => names[column(locale)]);
export function lt(locale: Locale, key: keyof typeof words, place = '') {
  return words[key][column(locale)].replace('{place}', place);
}
