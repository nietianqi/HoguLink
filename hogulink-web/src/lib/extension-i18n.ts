import type { Locale } from '@hogulink/contracts';
const words = {
  title: ['サービスを延長する', 'Add time to this visit', '延长本次服务'],
  staffTitle: ['お客様から延長の依頼', 'The customer asks for more time', '顾客希望延长服务'],
  endsAt: ['現在の終了予定', 'Current end', '当前结束时间'],
  intro: [
    '担当者が承諾した場合だけ延長され、料金が加算されます。担当者にも直接お声がけください。',
    'Time and price are added only if the therapist accepts. Please also tell them in person.',
    '技师同意后才会延长并加收费用。请同时当面告诉技师。',
  ],
  minutes: ['{n}分', '{n} min', '{n} 分钟'],
  until: ['{time} まで', 'until {time}', '至 {time}'],
  busy: [
    'この後に別の予定があるため、延長できません。',
    'The therapist has other plans afterwards, so this visit cannot be longer.',
    '技师之后另有安排，本次无法延长。',
  ],
  partlyBusy: [
    '選べない長さは、担当者の次の予定と重なります。',
    'Unavailable lengths overlap the therapist’s next plans.',
    '不可选的时长与技师之后的安排冲突。',
  ],
  confirmTitle: ['延長の内容を確認', 'Check the added time', '确认延长内容'],
  added: ['加算額（税込）', 'Added amount (tax included)', '加收金额（含税）'],
  newEnd: ['延長後の終了予定', 'New end', '延长后的结束时间'],
  newTotal: ['延長後の合計', 'New total', '延长后合计'],
  consent: [
    '加算額と新しい終了予定を確認し、担当者が承諾した場合に加算されることに同意します。',
    'I have checked the added amount and new end, and agree to pay it if the therapist accepts.',
    '我已确认加收金额和新的结束时间，同意在技师接受后加收。',
  ],
  send: ['担当者に依頼する', 'Ask the therapist', '向技师提出'],
  waiting: ['担当者の回答待ち', 'Waiting for the therapist', '等待技师回应'],
  waitingHelp: [
    'まだ加算されていません。回答がない場合は自動で取り下げられます。',
    'Nothing has been added yet. Without an answer the request ends by itself.',
    '目前没有加收。技师未回应时，申请会自动结束。',
  ],
  left: ['残り {time}', '{time} left', '剩余 {time}'],
  withdraw: ['依頼を取り下げる', 'Withdraw request', '撤回申请'],
  accept: ['延長する', 'Accept', '同意延长'],
  decline: ['延長できない', 'Decline', '无法延长'],
  staffHelp: [
    '承諾すると終了予定と請求額が同時に変わります。難しい場合は断って構いません。',
    'Accepting changes the end time and the amount together. You are free to decline.',
    '同意后，结束时间和金额会同时更新。不方便时可以拒绝。',
  ],
  ACCEPTED: ['延長しました', 'Time added', '已延长'],
  DECLINED: [
    '担当者が延長できないため、加算はありません。',
    'The therapist could not stay longer. Nothing was added.',
    '技师无法延长，未加收费用。',
  ],
  EXPIRED: [
    '回答がなかったため依頼は終了しました。加算はありません。',
    'The request ended without an answer. Nothing was added.',
    '技师未及时回应，申请已结束，未加收费用。',
  ],
  WITHDRAWN: ['依頼を取り下げました。', 'Request withdrawn.', '申请已撤回。'],
  VERSION_CONFLICT: [
    '予約内容が更新されました。最新の内容を確認してください。',
    'The booking has changed. Check the latest details.',
    '订单已更新，请查看最新内容。',
  ],
  SLOT_CONFLICT: [
    'この後に別の予定が入ったため、延長できません。',
    'Another plan now follows, so this visit cannot be longer.',
    '技师之后已有其他安排，无法延长。',
  ],
  PAYMENT_REQUIRED: [
    'お支払いの保証を確認できないため、延長できません。',
    'The payment guarantee could not be confirmed, so time cannot be added.',
    '无法确认支付担保，暂时不能延长。',
  ],
  error: [
    '処理できませんでした。通信を確認して、もう一度お試しください。',
    'That did not work. Check the connection and try again.',
    '操作未完成，请检查网络后重试。',
  ],
  cancel: ['戻る', 'Back', '返回'],
} as const;
export type ExtensionText = keyof typeof words;
export const ext = (l: Locale, k: ExtensionText, values: Record<string, string | number> = {}) =>
  Object.entries(values).reduce<string>(
    (text, [name, value]) => text.replace(`{${name}}`, String(value)),
    words[k][l === 'ja' ? 0 : l === 'en' ? 1 : 2],
  );
export const extensionError = (l: Locale, code?: string) =>
  ext(l, code && code in words ? (code as ExtensionText) : 'error');
