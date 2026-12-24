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
  therapists: ['対応できるセラピスト', 'Available therapists', '可预约的技师'],
} as const;
export function lt(locale: Locale, key: keyof typeof words, place = '') {
  return words[key][locale === 'ja' ? 0 : locale === 'en' ? 1 : 2].replace('{place}', place);
}
