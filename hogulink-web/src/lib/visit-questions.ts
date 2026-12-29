import type { Localized } from '@hogulink/contracts';

const text = (zh: string, ja: string, en: string): Localized => ({ 'zh-cn': zh, ja, en });
/** Short answers on the service page. Each states a rule the booking flow already enforces. */
export const visitQuestions: { question: Localized; answer: Localized; guide?: string }[] = [
  {
    question: text(
      '上门和到店有什么不同？',
      '出張と訪問は違いますか？',
      'Is in-home relaxation the same as in-room?',
    ),
    answer: text(
      '上门是技师前往你的住宅或酒店，到店是你前往店铺。有些店铺只提供其中一种，预约时由你选择。',
      '呼び方が違うだけで、どちらもセラピストがご自宅やホテルに伺うサービスです。店舗で受けるサービスとは、予約のときに選び分けます。',
      'Yes. In-room, in-home and mobile relaxation all mean that the therapist comes to you, at a hotel or a private home. Visiting a shop is a separate choice when you book.',
    ),
  },
  {
    question: text(
      '可以在酒店使用吗？',
      'ホテルでも利用できますか？',
      'Can I book it to my hotel?',
    ),
    answer: text(
      '可以，前提是酒店允许访客进入客房。',
      'はい。客室への来客をホテルが認めている場合に利用できます。',
      'Yes, as long as your hotel allows visitors in guest rooms.',
    ),
    guide: 'booking-to-your-hotel',
  },
  {
    question: text(
      '今天或深夜也能约吗？',
      '当日や深夜でも予約できますか？',
      'Can I book for today or late at night?',
    ),
    answer: text(
      '店铺当天有空就可以，最早约1小时后开始；有技师待机时，也可以约即时上门。深夜要看店铺的受理时间。',
      '空きがあれば当日も予約できます。日時指定は約1時間後から、待機中の担当者がいれば即時予約も可能です。深夜は店舗の受付時間によります。',
      'Yes, if the shop has time. Scheduled visits can start from about an hour from now, and an instant visit is possible when a therapist is on standby. Late at night depends on the shop’s hours.',
    ),
    guide: 'same-day-and-late-night',
  },
  {
    question: text(
      '总价包含哪些费用？',
      '料金には何が含まれますか？',
      'What does the price include?',
    ),
    answer: text(
      '服务价、交通费、指名费和部分时段的附加费。提交预约前会全部列明。',
      'サービス料、交通費、指名料、時間帯の追加料金です。予約を送信する前にすべて表示されます。',
      'The service, travel, any nomination fee and any time-of-day surcharge. All of it is listed before you book.',
    ),
    guide: 'visit-fees-explained',
  },
  {
    question: text('必须指定技师吗？', '指名は必要ですか？', 'Do I have to choose a therapist?'),
    answer: text(
      '不必。由店铺安排技师时，不收指名费。',
      'いいえ。店舗におまかせなら、指名料なしで予約できます。',
      'No. Let the shop assign someone and there is no nomination fee.',
    ),
    guide: 'nomination-and-shop-assignment',
  },
  {
    question: text(
      '服务中可以加时吗？',
      '途中で延長できますか？',
      'Can I add time during the visit?',
    ),
    answer: text(
      '店铺提供加时、技师也能安排时可以。费用在你确认、技师同意后才会加收。',
      '延長に対応する店舗で、担当者の都合がつけば可能です。料金は、お客様の確認と担当者の承諾があってから加算されます。',
      'Yes, if the shop offers it and the therapist is free. The extra cost is added only after you confirm and the therapist accepts.',
    ),
    guide: 'visit-fees-explained',
  },
  {
    question: text(
      '预约后可以改时间吗？',
      '予約の日時は変更できますか？',
      'Can I change the time after booking?',
    ),
    answer: text(
      '可以。开始2小时前，在订单里选择新的时间，店铺和技师同意后生效，不收手续费。即时预约不能改时间。',
      'はい。開始2時間前までに予約画面で新しい日時を選び、店舗と担当者が承諾すると変更されます。手数料はかかりません。即時予約は変更できません。',
      'Yes. Pick a new time from your booking until 2 hours before the start. It changes once the shop and the therapist agree, and there is no change fee. Instant visits cannot be moved.',
    ),
    guide: 'change-or-cancel-a-booking',
  },
  {
    question: text('可以取消吗？', 'キャンセルできますか？', 'Can I cancel?'),
    answer: text(
      '店铺受理前取消免费。受理后，按预约时显示的取消条件处理。',
      '店舗の受付前なら無料です。受付後は、予約時に表示されたキャンセル条件に従います。',
      'Cancelling is free until the shop accepts. After that, the terms shown when you booked apply.',
    ),
    guide: 'change-or-cancel-a-booking',
  },
  {
    question: text(
      '和整体有什么区别？',
      '整体とは違いますか？',
      'How is it different from seitai?',
    ),
    answer: text(
      '放松服务以休息为目的，不提供治疗。',
      'リラクゼーションはくつろぐためのサービスで、治療は行いません。',
      'Relaxation is for rest and is not a treatment.',
    ),
    guide: 'relaxation-and-seitai',
  },
];
