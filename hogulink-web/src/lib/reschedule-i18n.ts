import type { Locale, VisitReschedule } from '@hogulink/contracts';
const words = {
  open: ['日時を変更', 'Change the time', '申请改期'],
  title: ['日時の変更', 'Change of time', '改期'],
  pendingTitle: ['日時変更の回答待ち', 'Waiting for an answer', '改期申请待回应'],
  askedTitle: ['お客様から日時変更の依頼', 'The customer asks for another time', '顾客申请改期'],
  sheetTitle: ['日時を変更する', 'Change the time of your visit', '申请改期'],
  intro: [
    'お店・メニュー・施術時間・場所・担当者はそのままです。変えたい場合は、キャンセルして予約し直してください。',
    'The shop, service, length, place and therapist stay the same. To change those, cancel and book again.',
    '店铺、项目、时长、地点和技师不变。要更改这些内容，请取消后重新预约。',
  ],
  free: [
    '日時変更の手数料はかかりません。変更できるのはあと{n}回です。',
    'Changing the time is free. Changes left: {n}.',
    '改期本身不收费，还可改期 {n} 次。',
  ],
  from: ['現在の日時', 'Current time', '原时间'],
  to: ['希望の日時', 'Requested time', '希望时间'],
  before: ['変更前の日時', 'Previous time', '改期前'],
  after: ['変更後の日時', 'New time', '改期后'],
  total: ['変更後の合計（税込）', 'New total (tax included)', '改期后合计（含税）'],
  same: ['料金の変更なし', 'Price unchanged', '金额不变'],
  more: [
    '現在より {amount} 高い（時間帯料金）',
    '{amount} more (time surcharge)',
    '比原来多 {amount}（时段附加费）',
  ],
  less: [
    '現在より {amount} 安い（時間帯料金）',
    '{amount} less (time surcharge)',
    '比原来少 {amount}（时段附加费）',
  ],
  keptFee: [
    '今キャンセルすると {fee} かかります。この金額は変更後も予約に残ります。その後にお客様の都合でキャンセルした場合や、ご利用がなかった場合は、この金額と新しい日時で計算した金額のうち高い方をいただきます。両方をいただくことはありません。',
    'Cancelling now costs {fee}. That amount stays with the booking after the change. If you later cancel or do not attend, you pay the higher of it and the fee for the new time, never both.',
    '现在取消需支付 {fee}。改期后这笔金额会保留：之后如由你取消或爽约，按它与新时间算出的金额中较高的一个收取，不会叠加。',
  ],
  nextFee: [
    '{time} 以降に依頼した場合は、その時点のキャンセル料 {fee} が変更後の予約に残ります。',
    'If you ask after {time}, the cancellation fee due by then ({fee}) stays with the booking.',
    '{time} 之后再申请，届时已产生的取消费 {fee} 会保留在订单上。',
  ],
  loading: ['空き時間を確認しています', 'Checking open times', '正在查询可改时间'],
  none: [
    '今後2週間に変更できる日時がありません。お店にご相談ください。',
    'No other times are open in the next two weeks. Please ask the shop.',
    '未来两周没有可改的时间，请联系店铺。',
  ],
  consent: [
    '新しい日時、合計、キャンセル料の扱いを確認しました。お店と担当者が承諾した場合に変更されることに同意します。',
    'I have checked the new time, the total and the cancellation terms, and agree to the change if the shop and the therapist accept.',
    '我已确认新的时间、合计和取消费规则，同意在店铺和技师接受后改期。',
  ],
  send: ['変更を依頼する', 'Send the request', '提交改期申请'],
  back: ['戻る', 'Back', '返回'],
  retry: ['もう一度読み込む', 'Try again', '重新加载'],
  respondBy: ['回答期限', 'Answer due', '回应截止'],
  shop: ['お店', 'Shop', '店铺'],
  therapist: ['担当者', 'Therapist', '技师'],
  agreed: ['承諾済み', 'Agreed', '已同意'],
  waiting: ['回答待ち', 'Waiting', '待回应'],
  pendingHelp: [
    'お店と担当者の両方が承諾すると変更されます。それまでは現在の予約のままで、回答がない場合も変わりません。',
    'The time changes once both the shop and the therapist agree. Until then, and if they do not answer, your booking stays as it is.',
    '店铺和技师都同意后才会改期。在此之前，以及对方未回应时，原预约不变。',
  ],
  pendingFee: [
    '回答待ちの間にキャンセルした場合、キャンセル料は現在の日時で計算します。',
    'If you cancel while waiting, the fee is based on the current time.',
    '等待期间取消预约，取消费仍按原时间计算。',
  ],
  shopHelp: [
    '担当者の承諾も必要です。両方がそろうと、日時・料金・予約枠が同時に変わります。それまで両方の時間を確保しています。',
    'The therapist must agree too. Once both agree, the time, amount and reservation change together. Both times are held until then.',
    '还需技师本人同意。双方都同意后，时间、金额和占用会同时更新；在此之前两个时段都会保留。',
  ],
  staffHelp: [
    'お店の承諾も必要です。両方がそろうと変更されます。',
    'The shop must agree too. The time changes once both agree.',
    '还需店铺同意，双方都同意后才会改期。',
  ],
  staffFree: [
    '難しい場合は断って構いません。理由はお店だけに伝わります。',
    'You are free to decline; only the shop sees your reason.',
    '不方便时可以拒绝，理由只有店铺能看到。',
  ],
  soloHelp: [
    '承諾すると、日時・料金・予約枠が同時に変わります。',
    'Agreeing changes the time, amount and reservation together.',
    '同意后，时间、金额和占用会同时更新。',
  ],
  accept: ['この日時で承諾する', 'Agree to this time', '同意改期'],
  decline: ['この日時は難しい', 'Not possible', '无法安排'],
  withdraw: ['依頼を取り下げる', 'Withdraw the request', '撤回申请'],
  noteShop: [
    'お客様への説明（お客様に表示されます）',
    'Explanation for the customer (they will see it)',
    '给顾客的说明（顾客可见）',
  ],
  noteStaff: [
    'お店への理由（お客様には表示されません）',
    'Reason for the shop (the customer does not see it)',
    '给店铺的理由（顾客不可见）',
  ],
  sendDecline: ['この内容で断る', 'Decline', '确认无法安排'],
  fromShop: ['お店からの説明', 'From the shop', '店铺说明'],
  fromStaff: [
    '担当者の理由（店舗のみ）',
    'Therapist’s reason (shop only)',
    '技师理由（仅店铺可见）',
  ],
  another: ['別の日時を選ぶ', 'Choose another time', '选择其他时间'],
  // The shop suggests a time.
  propose: ['お客様に別の日時を提案', 'Suggest another time', '向顾客提议改期'],
  proposeAnother: ['別の日時を提案する', 'Suggest a different time', '提议其他时间'],
  proposeTitle: ['別の日時を提案する', 'Suggest another time to the customer', '向顾客提议改期'],
  proposeIntro: [
    'お客様と担当者の両方が承諾すると変更されます。メニュー・施術時間・場所・担当者はそのままです。',
    'The time changes once the customer and the therapist both agree. The service, length, place and therapist stay the same.',
    '顾客和技师都同意后才会改期。项目、时长、地点和技师不变。',
  ],
  proposeSoloIntro: [
    'お客様が承諾すると変更されます。メニュー・施術時間・場所・担当者はそのままです。',
    'The time changes once the customer agrees. The service, length, place and therapist stay the same.',
    '顾客同意后就会改期。项目、时长、地点和技师不变。',
  ],
  proposePrice: [
    'お客様の合計は今より高くなりません。時間帯料金が下がる場合は安くなります。',
    'The customer never pays more than now. If the new time has a lower surcharge, the total goes down.',
    '顾客的合计不会高于现在；新时间的附加费更低时，合计会相应减少。',
  ],
  proposeFee: [
    'お店からの提案では、変更前のキャンセル料は残りません。',
    'When the shop suggests the change, no cancellation fee is carried over.',
    '由店铺提议的改期，不会把原时间的取消费保留到订单上。',
  ],
  proposeLeft: [
    'この予約で提案できるのはあと{n}回です。回答がそろうまで、両方の時間を確保します。',
    'Suggestions left for this booking: {n}. Both times are held until everyone answers.',
    '这笔预约还可提议 {n} 次。各方回应之前，两个时段都会保留。',
  ],
  reasonLabel: [
    '提案の理由（お客様と担当者に表示されます）',
    'Reason (shown to the customer and the therapist)',
    '提议原因（顾客和技师可见）',
  ],
  sendProposal: ['この日時を提案する', 'Send the suggestion', '提交提议'],
  suggestedTitle: ['お店から日時変更の提案', 'The shop suggests another time', '店铺提议改期'],
  proposedTitle: [
    '提案した日時の回答待ち',
    'Your suggestion is waiting for answers',
    '改期提议待回应',
  ],
  suggestedTo: ['提案された日時', 'Suggested time', '提议的时间'],
  customer: ['お客様', 'Customer', '顾客'],
  customerHelp: [
    '承諾するかどうかはお客様が決められます。断っても費用はかからず、予約は現在の日時のままです。',
    'It is your choice. Declining costs nothing and your booking keeps its current time.',
    '是否同意由你决定。拒绝不产生任何费用，预约保持原时间。',
  ],
  customerNext: [
    '承諾後、担当者の承諾がそろうと変更されます。',
    'If you agree, the time changes once the therapist agrees too.',
    '你同意后，还需技师同意才会改期。',
  ],
  customerLast: [
    '承諾すると、すぐに日時が変わります。',
    'If you agree, the time changes right away.',
    '你同意后立即改期。',
  ],
  newFreeUntil: [
    '変更後は {time} まで無料でキャンセルできます。',
    'After the change you can cancel free until {time}.',
    '改期后，{time} 之前可以免费取消。',
  ],
  newFreePassed: [
    '変更後の日時は、すでにキャンセル料がかかる時間帯に入っています。キャンセル条件をご確認ください。',
    'The new time is already within the period when a cancellation fee applies. Please check the cancellation terms.',
    '按新时间计算，已进入收取取消费的时段，请先查看取消条件。',
  ],
  newKept: [
    '以前の日時変更で残ったキャンセル料 {fee} は、そのまま予約に残ります。',
    'The cancellation fee of {fee} kept from your earlier change stays with the booking.',
    '你之前改期时保留的取消费 {fee} 仍会留在订单上。',
  ],
  agreedHelp: [
    '残りの承諾がそろうと変更されます。それまでは現在の日時のままです。',
    'The time changes once the others agree too. Until then the current time stays.',
    '其余各方也同意后才会改期，在此之前保持原时间。',
  ],
  staffSuggestedHelp: [
    'お客様の承諾も必要です。両方がそろうと変更されます。',
    'The customer must agree too. The time changes once both agree.',
    '还需顾客同意，双方都同意后才会改期。',
  ],
  keep: ['現在の日時のままにする', 'Keep the current time', '保持原时间'],
  // The suggestion led nowhere: the shop settles whether the original time still works.
  settle: [
    '元の日時で対応できるかを確認してください。確認するとお客様と担当者に表示されます。難しい場合は、別の日時の提案、担当者の変更、または店舗都合のキャンセルをお選びください。',
    'Please confirm whether you can serve at the original time; the customer and the therapist will see it. If you cannot, suggest another time, arrange another therapist or cancel for the shop.',
    '请确认能否按原时间服务，确认后顾客和技师都会看到。做不到时，可以再提议其他时间、更换技师，或由店铺取消。',
  ],
  keepOriginal: ['元の日時で対応する', 'We will serve at the original time', '按原时间服务'],
  kept: [
    'お店が元の日時での対応を確認しました。',
    'The shop confirmed the original time.',
    '店铺已确认按原时间服务。',
  ],
  settling: [
    '元の日時で対応できるか、お店が確認しています。お店の都合でキャンセルになった場合、キャンセル料はかかりません。',
    'The shop is checking whether it can keep the original time. If the shop has to cancel, you pay no cancellation fee.',
    '店铺正在确认能否按原时间服务。如因店铺原因取消，不收取取消费。',
  ],
  noteCustomer: ['お店への理由（任意）', 'Reason for the shop (optional)', '给店铺的理由（选填）'],
  withdrawProposal: ['提案を取り下げる', 'Withdraw the suggestion', '撤回提议'],
  suggestedReason: ['お店からの理由', 'The shop’s reason', '店铺说明的原因'],
  fromCustomer: ['お客様の理由', 'From the customer', '顾客说明'],
  shopTOO_LATE: [
    '開始まで2時間を切ったため、提案できません。お客様にメッセージでご連絡ください。',
    'It is less than 2 hours before the start. Please message the customer.',
    '距开始不足 2 小时，无法提议改期，请发消息联系顾客。',
  ],
  shopLIMIT: [
    'この予約で提案できる回数の上限に達しました。',
    'No more suggestions are possible for this booking.',
    '这笔预约的提议次数已用完。',
  ],
  shopPAYMENT: [
    'お客様のお支払いの確認が済むまで、提案できません。',
    'The customer’s payment has to be confirmed first.',
    '需等顾客完成支付确认后才能提议改期。',
  ],
  shopNone: [
    '今後2週間に、担当者が対応できる別の日時がありません。',
    'The therapist has no other open time in the next two weeks.',
    '未来两周内，这位技师没有其他可安排的时间。',
  ],
  shopPENDING: [
    'お店から日時変更の提案があります',
    'The shop suggests another time',
    '店铺提议改期，请查看',
  ],
  shopDECLINED: [
    '日時の変更は成立しませんでした。予約は元の日時のままです。',
    'The time was not changed. The booking keeps its original time.',
    '改期未达成，预约保持原时间。',
  ],
  shopEXPIRED: [
    '期限までに回答がそろわず、提案は終了しました。予約は元の日時のままです。',
    'The suggestion ended before everyone answered. The booking keeps its original time.',
    '各方未在期限内回应，提议已结束，预约保持原时间。',
  ],
  shopWITHDRAWN: [
    'お店が提案を取り下げました。予約は元の日時のままです。',
    'The shop withdrew its suggestion. The booking keeps its original time.',
    '店铺已撤回提议，预约保持原时间。',
  ],
  PENDING: [
    '日時変更の回答を待っています',
    'Waiting for an answer on the new time',
    '改期申请等待回应',
  ],
  ACCEPTED: ['日時を変更しました', 'The time was changed', '已改期'],
  DECLINED: [
    'ご希望の日時では承れませんでした。予約は元の日時のままです。',
    'The requested time was not possible. The booking keeps its original time.',
    '所选时间无法安排，预约保持原时间。',
  ],
  EXPIRED: [
    '期限までに回答がなく、依頼は終了しました。予約は元の日時のままです。',
    'The request ended without an answer. The booking keeps its original time.',
    '对方未及时回应，申请已结束，预约保持原时间。',
  ],
  WITHDRAWN: [
    '依頼を取り下げました。予約は元の日時のままです。',
    'Request withdrawn. The booking keeps its original time.',
    '申请已撤回，预约保持原时间。',
  ],
  CLOSED: [
    '予約の状況が変わったため、日時変更の依頼は終了しました。',
    'The booking changed, so the request ended.',
    '订单状态有变化，改期申请已结束。',
  ],
  // Why the time cannot be changed now.
  STATE: [
    'この予約は、今は日時を変更できません。',
    'The time of this booking cannot be changed now.',
    '这笔预约目前不能改期。',
  ],
  TOO_LATE: [
    '開始まで2時間を切ったため、日時を変更できません。お店にご連絡ください。',
    'It is less than 2 hours before the start. Please contact the shop.',
    '距开始不足 2 小时，无法改期，请联系店铺。',
  ],
  LIMIT: [
    '日時を変更できる回数の上限に達しました。',
    'This booking has reached its limit of changes.',
    '这笔预约已达到改期次数上限。',
  ],
  PAYMENT: [
    '先にお支払いの確認を済ませてください。',
    'Please complete the payment verification first.',
    '请先更新支付保障。',
  ],
  UNAVAILABLE: [
    '現在、このアカウントでは日時を変更できません。サポートにご連絡ください。',
    'This account cannot change the time now. Please contact support.',
    '当前账号无法改期，请联系客服。',
  ],
  VERSION_CONFLICT: [
    '予約内容が更新されました。最新の内容を確認してください。',
    'The booking has changed. Check the latest details.',
    '订单已更新，请查看最新内容。',
  ],
  SLOT_CONFLICT: [
    'この日時は担当者の予定が埋まりました。別の日時を選んでください。',
    'The therapist is no longer free then. Another time is needed.',
    '该时间技师已有安排，请选择其他时间。',
  ],
  RESOURCE_UNAVAILABLE: [
    'この日時はお店の空きがありません。別の日時を選んでください。',
    'The shop has no free room or bed then. Another time is needed.',
    '该时间店内没有空位，请选择其他时间。',
  ],
  OUTSIDE_BOOKING_HOURS: [
    'この日時はお店の受付時間外です。',
    'That time is outside the shop’s hours.',
    '该时间不在店铺营业时间内。',
  ],
  L3_REQUIRED: [
    '初めての深夜（22:00〜6:00）のご自宅への訪問には、本人確認が必要です。別の時間を選んでください。',
    'A first late-night home visit (22:00–6:00) needs identity verification. Please choose another time.',
    '首次深夜（22:00–6:00）上门到住宅需完成身份验证，请选择其他时间。',
  ],
  STAFF_CONDITIONS: [
    'この担当者は、深夜の出張は当店のご利用経験がある方だけ承っています。',
    'This therapist takes late-night visits only from returning customers of the shop.',
    '该技师的深夜上门仅接待本店老客。',
  ],
  PAYMENT_REQUIRED: [
    'お支払いの保証を確認できないため、変更できません。',
    'The payment guarantee could not be confirmed.',
    '无法确认支付保障，暂时不能改期。',
  ],
  RESCHEDULE_PRICE_CHANGED: [
    '料金またはキャンセル料が変わりました。もう一度ご確認ください。',
    'The price or the cancellation fee has changed. Please check again.',
    '金额或取消费有变化，请重新核对。',
  ],
  CONTENT_BLOCKED: [
    'この表現は使えません。別の言葉で説明してください。',
    'Please use different wording.',
    '内容包含不可使用的词语，请换一种说法。',
  ],
  error: [
    '処理できませんでした。通信を確認して、もう一度お試しください。',
    'That did not work. Check the connection and try again.',
    '操作未完成，请检查网络后重试。',
  ],
} as const;
export type RescheduleText = keyof typeof words;
export const mv = (l: Locale, k: RescheduleText, values: Record<string, string | number> = {}) =>
  Object.entries(values).reduce<string>(
    (text, [name, value]) => text.replace(`{${name}}`, String(value)),
    words[k][l === 'ja' ? 0 : l === 'en' ? 1 : 2],
  );
/** How a request stands; a suggestion from the shop is not described as the customer's wish. */
export const moveStatus = (l: Locale, status: VisitReschedule['status'], byShop?: boolean) =>
  mv(l, byShop && status !== 'ACCEPTED' && status !== 'CLOSED' ? `shop${status}` : status);
export const rescheduleError = (l: Locale, code?: string) =>
  mv(l, code && code in words ? (code as RescheduleText) : 'error');
