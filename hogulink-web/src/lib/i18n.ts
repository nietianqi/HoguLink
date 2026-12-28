import { localeMap, locales, type Locale } from '@hogulink/contracts';
import { serviceModeError } from './service-mode-i18n';
import { ct, isCareKey } from './care-i18n';
export { localeMap, locales };
export function asLocale(value: string): Locale {
  return locales.includes(value as Locale) ? (value as Locale) : 'ja';
}
const words = {
  STAFF_VISIT_IN_PROGRESS: [
    '別の訪問がまだ進行中です。先の訪問を終了するか、店舗に調整を依頼してから続けてください。',
    'Another visit is still in progress. Finish that visit or ask your shop to arrange assistance before continuing.',
    '另有一笔任务仍在履约中，请先结束原任务或联系店铺协调，再继续。',
  ],
  INVALID_ASSIGNMENT: [
    '担当者の資格・対応条件が変わりました。最新情報を確認し、店舗で再調整するか無料でキャンセルしてください。',
    'The therapist’s eligibility or visit conditions changed. Review the latest details and arrange another eligible therapist or cancel without a fee.',
    '技师资格或接单条件已变更，请核对最新资料，由店铺重新安排或免费取消。',
  ],
  INSTANT_UNAVAILABLE: [
    'この条件では即時予約を受け付けられません。通常の日時指定予約をお選びください。',
    'Instant booking is no longer available for these choices. Choose a scheduled visit.',
    '当前条件已无法即时预约，请改选指定时间预约。',
  ],
  ACCEPTANCE_AUTHORIZATION_REQUIRED: [
    '自動受理の範囲を設定し、店舗の承認にチェックを入れてください。',
    'Define the automatic acceptance scope and confirm your shop authorization.',
    '请配置自动受理范围并勾选店铺授权确认。',
  ],
  INVALID_ACCEPTANCE_SCOPE: [
    '公開中の本店のサービス・担当者と対応エリアを選び直してください。',
    'Select currently approved services, therapists and areas from your shop.',
    '请重新选择本店当前已核准的项目、技师和服务地区。',
  ],
  INVALID_TIME: [
    '有効な将来の日時を選択してください。',
    'Choose a valid future time range.',
    '请选择有效的未来起止时间。',
  ],
  SHOP_RULES_CHANGED: [
    '店舗の予約ルールが変わりました。新しい見積りを確認してください。',
    'Shop booking rules changed. Please request a new quote.',
    '店铺接单规则已变更，请重新获取并确认报价。',
  ],
  explore: ['セラピストを探す', 'Find a therapist', '寻找技师'],
  how: ['ご利用の流れ', 'How it works', '预约流程'],
  safety: ['安心・安全', 'Our approach to safety', '安全保障'],
  orders: ['ご予約', 'My bookings', '我的预约'],
  demo: [
    'ローカルデモ · 人物・店舗・決済はサンプルです',
    'Local demo · Sample people, shops and payments',
    '本地演示 · 人物、店铺与支付均为示例',
  ],
  trialRun: [
    '試験運用中 · 実際の決済は行われません',
    'Trial operation · No real payment is taken',
    '试运营中 · 不会实际扣款',
  ],
  customer: ['お客様', 'Customer', '顾客端'],
  merchant: ['店舗管理', 'Shop workspace', '店铺端'],
  staff: ['スタッフ', 'Staff workspace', '技师端'],
  admin: ['運営管理', 'Platform workspace', '平台端'],
  eyebrow: [
    'TOKYO · YOUR MOMENT OF CALM',
    'TOKYO · YOUR MOMENT OF CALM',
    'TOKYO · YOUR MOMENT OF CALM',
  ],
  hero1: ['いつもの場所が、', 'Make room for', '熟悉的地方，'],
  hero2: ['ほっとする時間に。', 'a little calm.', '安心的放松时光。'],
  heroText: [
    'ご自宅やホテルで、自分をいたわるひととき。\nあなたに合うセラピストを、信頼できるお店から。',
    'A moment to unwind, at home or at your hotel.\nFind your therapist, backed by a trusted local shop.',
    '在家中或酒店，为自己留一点休息时间。\n找到合适的技师，由可信赖的店铺提供服务。',
  ],
  area: ['訪問エリア', 'Your area', '上门地区'],
  language: ['対応言語', 'Service language', '服务语言'],
  allLanguages: ['すべての言語', 'Any language', '不限语言'],
  instant: ['今から利用', 'As soon as possible', '现在预约'],
  scheduled: ['日時を指定', 'Schedule a visit', '指定时间'],
  search: ['セラピストを探す', 'Find your therapist', '寻找技师'],
  recommended: ['あなたに合うセラピスト', 'Find your kind of calm', '找到适合你的技师'],
  subtitle: [
    '対応言語やサービス内容から、お選びください。',
    'Choose by language, availability and service.',
    '按服务语言、可约时间与项目选择。',
  ],
  results: ['名のセラピスト', 'therapists available', '位技师'],
  all: ['すべて', 'All', '全部'],
  minutes: ['分', 'min', '分钟'],
  from: ['〜', 'from', '起'],
  available: ['待機中', 'On standby', '待机中'],
  byAppointment: ['予約受付中', 'By appointment', '接受预约'],
  arrival: ['到着目安 30–60 分', 'Arrival estimate 30–60 min', '预计 30–60 分钟到达'],
  details: ['プロフィールを見る', 'View profile', '查看详情'],
  verified: ['本人確認済', 'Identity checked', '身份已核验'],
  shopProvider: ['サービス提供店舗', 'Service provided by', '服务提供店铺'],
  transparent: ['料金が、ひと目でわかる。', 'A clear price, from the start.', '费用一目了然。'],
  transparentText: [
    'サービス料・指名料・交通費を予約前に確認。',
    'See the service, nomination and travel fees before booking.',
    '预约前确认服务费、指名费与交通费。',
  ],
  trusted: [
    'お店とつながる、安心。',
    'A local shop behind every visit.',
    '每次上门，都有店铺负责。',
  ],
  trustedText: [
    '担当店舗と実際の事業者をいつでも確認。',
    'Know the shop and the business providing your service.',
    '随时查看所属店铺与实际经营主体。',
  ],
  safeTitle: ['心地よさは、安全から。', 'Care begins with safety.', '安心始于安全。'],
  safeText: [
    'サービス中のチェックインと、相談できる窓口。',
    'Staff check-ins and a clear way to ask for help.',
    '技师安全签到，遇到问题随时求助。',
  ],
  howTitle: [
    'リラックスまで、かんたんに。',
    'Your next pause, in three steps.',
    '轻松开启一段休息时光。',
  ],
  step1: ['セラピストを選ぶ', 'Find your therapist', '选择技师'],
  step1Text: [
    'エリア・言語・日時で絞り込み。',
    'Choose your area, language and time.',
    '按地区、语言与时间筛选。',
  ],
  step2: ['内容と料金を確認', 'Review and reserve', '确认服务与总价'],
  step2Text: [
    '店舗・料金・ポリシーを確認し、決済認証。',
    'Review the shop, full price and policy, then authenticate payment.',
    '核对店铺、费用与政策，完成支付认证。',
  ],
  step3: ['いつもの場所で、ひと息', 'Unwind where you are', '在熟悉的地方放松'],
  step3Text: [
    'お店と担当者の確認後、訪問します。',
    'Your shop and therapist confirm, then come to you.',
    '店铺与技师确认后，按约上门。',
  ],
  footer: ['日々に、ひと息。', 'A little calm, every day.', '日常里的一点从容。'],
  terms: ['利用規約・キャンセル', 'Terms & cancellation', '条款与取消政策'],
  legal: ['事業者情報', 'Business information', '经营主体信息'],
  nonMedical: [
    'リラクゼーションを目的とし、治療・医療行為は行いません。',
    'For relaxation only. No medical or therapeutic services.',
    '仅提供放松服务，不提供医疗或治疗服务。',
  ],
  back: ['一覧に戻る', 'Back to therapists', '返回列表'],
  profile: ['プロフィール', 'About', '个人介绍'],
  services: ['サービスを選択', 'Choose a service', '选择服务'],
  shop: ['所属店舗', 'Affiliated shop', '所属店铺'],
  coverage: ['対応エリア', 'Service areas', '服务地区'],
  book: ['予約へ進む', 'Book a visit', '开始预约'],
  booking: ['ご予約内容', 'Your visit', '预约内容'],
  mode: ['ご利用日時', 'When would you like a visit?', '预约方式'],
  nomination: ['担当者の選択', 'Therapist preference', '技师选择'],
  nominated: ['このセラピストを指名', 'Nominate this therapist', '指定此技师'],
  free: ['指名なし · 店舗が手配', 'No preference · Shop assigns', '不指定 · 店铺安排'],
  start: ['開始日時（日本時間）', 'Start time (Japan time)', '开始时间（日本时间）'],
  getQuote: ['料金を確認して時間を確保', 'Review price & reserve time', '查看价格并保留时段'],
  signIn: ['デモのお客様としてログイン', 'Continue as demo customer', '使用演示顾客登录'],
  signedIn: ['デモのお客様でログイン中', 'Signed in as demo customer', '已登录演示顾客'],
  signInHelp: [
    '本デモではメール・LINE認証をシミュレーションします。',
    'This demo simulates email / LINE sign-in.',
    '此演示模拟邮箱 / LINE 登录。',
  ],
  loginRequired: [
    'ご予約にはログインが必要です。',
    'Sign in to reserve a visit.',
    '请先登录后预约。',
  ],
  checkout: ['内容とお支払い', 'Review & payment', '核对预约与支付'],
  timeHeld: [
    'この時間を一時的に確保しています',
    'This time is temporarily reserved',
    '此时段已为你暂时保留',
  ],
  expires: ['残り', 'Time remaining', '剩余时间'],
  expired: [
    '時間の確保が終了しました。もう一度お選びください。',
    'Your hold has expired. Please choose a time again.',
    '保留时段已过期，请重新选择。',
  ],
  name: ['お名前', 'Your name', '姓名'],
  addressType: ['訪問先', 'Visit location', '上门地址类型'],
  hotel: ['ホテル', 'Hotel', '酒店'],
  home: ['ご自宅', 'Home', '住宅'],
  address: ['ご住所・建物名', 'Address & building', '详细地址与楼宇'],
  hotelName: ['ホテル名', 'Hotel name', '酒店名称'],
  room: ['部屋番号', 'Room number', '房间号'],
  hotelPermission: [
    'ホテルへの訪問者受け入れを確認しました',
    'I have confirmed the hotel allows visitors',
    '我已确认酒店允许访客',
  ],
  serviceFee: ['サービス料（税込）', 'Service (tax included)', '服务费（含税）'],
  nominationFee: ['指名料', 'Nomination fee', '指名费'],
  transportFee: ['交通費', 'Travel fee', '交通费'],
  timeSurcharge: ['時間帯加算', 'Time-band surcharge', '时段附加费'],
  extensionFee: ['延長料金', 'Added time', '加时费'],
  extensionNote: [
    '延長：サービス中に30分ごと{fee}で依頼できます（担当者が対応できる場合のみ）',
    'Extra time: {fee} per 30 min on request during the visit, if the therapist is free',
    '加时：服务中可申请延长，每 30 分钟 {fee}（以技师能安排为准）',
  ],
  areaTravelNote: [
    'エリア別交通費：{fees}（その他のエリアはメニューの交通費）',
    'Travel fee by area: {fees} (other areas use the menu fee)',
    '按地区交通费：{fees}（其他地区按项目交通费）',
  ],
  timeSurchargeNote: [
    '時間帯加算：{bands}（開始時刻・日本時間）',
    'Time-band surcharge: {bands} (by start time, JST)',
    '时段附加费：{bands}（按开始时间，日本时间）',
  ],
  total: ['合計（税込）', 'Total (tax included)', '合计（含税）'],
  payment: ['決済認証', 'Payment authentication', '支付认证'],
  paymentDemo: [
    'デモ決済 · カード情報は入力しないでください',
    'Demo payment · Do not enter card details',
    '演示支付 · 请勿输入真实卡信息',
  ],
  authorize: [
    '3-D Secure の成功をシミュレーション',
    'Simulate successful 3-D Secure',
    '模拟 3-D Secure 认证成功',
  ],
  authorized: ['デモ決済の認証が完了しました', 'Demo payment authenticated', '演示支付认证已完成'],
  declinePayment: ['認証失敗を試す', 'Try a failed challenge', '模拟认证失败'],
  payExplain: [
    '今は与信のみ。購入時間の提供後、お客様の完了確認、または終了から72時間異議がない場合に請求します。遠い日付では認証済みの決済方法を保存し、訪問の48時間前に与信します。',
    'Payment is secured now. Capture follows the purchased duration and your confirmation, or 72 hours after the visit ends without a dispute. For distant dates, an authenticated method is saved and authorized 48 hours before the visit.',
    '现在仅作支付保障。服务足时结束后，由你确认完成或72小时内未提出异议时才扣款。远期预约先保存已认证的支付方式，并在上门前48小时预授权。',
  ],
  policy: ['キャンセルポリシー（デモ）', 'Cancellation policy (demo)', '取消政策（演示）'],
  policyText: [
    '開始2時間前まで無料。それ以降のお客様都合のキャンセルは、交通費を除く金額の30%。店舗の受付前のキャンセル、店舗都合、担当変更の辞退は無料。',
    'Free until 2 hours before the visit. Later customer cancellations: 30% excluding travel. Cancelling before the shop accepts, shop cancellations and declined replacements are free.',
    '开始前 2 小时可免费取消。此后顾客原因取消收取交通费以外金额的 30%；店铺受理前取消、店铺原因或拒绝改派均免费。',
  ],
  agree: [
    '店舗・料金・上記ポリシーとデモ利用規約を確認しました',
    'I confirm the shop, price, policy and demo terms',
    '我已确认店铺、费用、上述政策与演示条款',
  ],
  submit: ['この内容で予約を申し込む', 'Submit booking request', '提交预约申请'],
  status: ['ご予約の状況', 'Booking status', '预约状态'],
  original: ['ご指名のセラピスト', 'Originally nominated', '原指定技师'],
  assigned: ['担当セラピスト', 'Assigned therapist', '履约技师'],
  unassigned: ['スタッフ未割当', 'No therapist assigned', '未分配技师'],
  cancel: ['予約をキャンセル', 'Cancel booking', '取消预约'],
  cancelConfirm: [
    '表示されたポリシーに従ってキャンセルしますか？',
    'Cancel according to the displayed policy?',
    '按页面所示政策取消预约？',
  ],
  cancelCost: ['今回のキャンセル料', 'Cancellation fee for this booking', '本次取消费用'],
  replacement: ['担当者変更のご確認', 'Replacement needs your consent', '请确认技师改派'],
  replacementText: [
    '店舗が代替担当者を提案しています。同意された場合は指名料をいただきません。',
    'The shop has proposed another therapist. The nomination fee is waived if you agree.',
    '店铺提议更换履约技师。同意后免收指名费。',
  ],
  approve: ['変更に同意する', 'Agree to replacement', '同意改派'],
  decline: ['同意せず無料キャンセル', 'Decline & cancel free', '拒绝并免费取消'],
  empty: ['該当する予約はありません', 'No bookings yet', '暂无预约'],
  noResults: [
    '条件に合うセラピストが見つかりません。条件を変更してください。',
    'No therapists match these filters. Try another area or language.',
    '没有符合条件的技师，请调整地区或语言。',
  ],
  waiting: ['お待ちください…', 'Please wait…', '请稍候…'],
  refresh: ['最新の状態に更新', 'Refresh status', '刷新状态'],
  messages: ['店舗へのメッセージ', 'Message your shop', '联系店铺'],
  send: ['送信', 'Send', '发送'],
  messagePlaceholder: [
    'サービスについてお伝えしたいこと',
    'A note about your visit',
    '填写有关本次服务的留言',
  ],
  contactHidden: [
    '予約確定前は連絡先を自動的に非表示にします。',
    'Contact details are hidden before confirmation.',
    '预约确认前自动屏蔽联系方式。',
  ],
  paymentStatus: ['決済状況', 'Payment status', '支付状态'],
  captured: ['請求済み', 'Captured', '已扣款'],
  refunded: ['返金済み', 'Refunded', '已退款'],
  cancelReason: ['キャンセル理由', 'Cancellation reason', '取消原因'],
  timeline: ['予約の進み方', 'Your booking journey', '预约进度'],
  confirmedNote: [
    '店舗と担当者が確認しました。サービス終了後、お客様の完了確認（72時間異議がなければ自動確認）を待って請求します。',
    'Your shop and therapist have confirmed. Capture waits for your confirmation after service (automatic after 72 hours without a dispute).',
    '店铺与技师均已确认。服务结束后待你确认完成再扣款（72小时内无异议则自动确认）。',
  ],
  requestedNote: [
    '店舗と担当者の確認をお待ちください。再度のお支払い操作は不要です。',
    'Waiting for the shop and therapist. No need to return to pay.',
    '等待店铺与技师确认，无需返回再次付款。',
  ],
  support: ['お問い合わせ・安全の相談', 'Help & safety support', '客服与安全求助'],
  supportText: [
    'このローカルデモから実際のサポート・緊急連絡は送信されません。',
    'This local demo does not contact real support or emergency contacts.',
    '此本地演示不会联系真实客服或紧急联系人。',
  ],
  workspace: ['ワークスペース', 'Workspace', '工作台'],
  overview: ['予約管理', 'Booking operations', '预约管理'],
  accept: ['店舗名義で受理', 'Accept on behalf of shop', '以店铺名义受理'],
  reject: ['お断りする', 'Reject request', '拒绝预约'],
  assign: ['担当者を手配', 'Assign therapist', '派发技师'],
  propose: ['変更を提案', 'Propose replacement', '提议改派'],
  chooseStaff: ['担当者を選択', 'Choose staff', '选择技师'],
  ack: ['業務タスクを確認', 'Confirm work task', '确认工作任务'],
  unavailable: ['対応できません', 'Unable to serve', '无法履约'],
  enRoute: ['出発する', 'Mark en route', '标记出发'],
  arrived: ['到着チェックイン', 'Check in on arrival', '到达签到'],
  startService: ['サービス開始', 'Start service', '开始服务'],
  complete: ['お客様に完了確認を依頼', 'Request customer confirmation', '提交结束，请用户确认'],
  sos: ['SOS · デモ警報', 'SOS · Demo alert', 'SOS · 演示警报'],
  terminate: ['安全上の理由で中止', 'Stop for safety', '安全终止'],
  sosNote: [
    '警報をデモ安全キューに記録しました。実際の連絡は行われません。',
    'Alert recorded in the demo safety queue. No real contact is made.',
    '警报已记录至演示安全队列，未向真实联系人发送通知。',
  ],
  standby: ['待機する', 'Go on standby', '开启待机'],
  offDuty: ['待機を終了', 'End standby', '结束待机'],
  taskPrivacy: [
    '確定前と終了後は詳細住所を表示しません。',
    'Full addresses are hidden before confirmation and after the task ends.',
    '确认前与任务结束后不显示完整地址。',
  ],
  noAddress: ['詳細住所は現在非公開です', 'Full address is currently hidden', '当前不显示完整地址'],
  roleHelp: [
    '役割を選び、デモの業務を確認できます。',
    'Choose an account to explore demo operations.',
    '选择演示身份，体验对应业务流程。',
  ],
  enter: ['このアカウントで開く', 'Open this workspace', '进入工作台'],
  billing: ['プラットフォーム利用料', 'Platform fees', '平台服务费'],
  plan: ['料金プラン', 'Billing plan', '计费方案'],
  feeHelp: [
    '交通費とキャンセル料は課金基準に含みません。料率はデモ値です。',
    'Travel and cancellation fees are excluded from the fee base. Rates are demo values.',
    '交通费与取消费不计入基数；费率为演示值。',
  ],
  refund: ['残額をデモ返金', 'Demo refund remaining', '模拟退还剩余金额'],
  moderation: ['公開コンテンツの管理', 'Publication moderation', '公开内容治理'],
  suspend: ['公開を停止', 'Suspend listing', '暂停曝光'],
  restore: ['デモ審査後に再公開', 'Restore after demo review', '演示复审后恢复'],
  audit: ['操作監査', 'Audit trail', '操作审计'],
  safetyQueue: ['安全イベント', 'Safety events', '安全事件'],
  notifications: ['未配信のデモ通知', 'Undelivered demo notifications', '待投递的演示通知'],
  saved: ['更新しました', 'Updated', '已更新'],
  error: [
    '処理できませんでした。もう一度お試しください。',
    'Unable to complete the request. Please try again.',
    '操作未完成，请重试。',
  ],
  SLOT_CONFLICT: [
    'この時間は確保されました。別の時間をお選びください。',
    'This time was just reserved. Choose another time.',
    '此时段已被占用，请选择其他时间。',
  ],
  QUOTE_EXPIRED: [
    '見積りの期限が切れました。再度お選びください。',
    'Your quote expired. Please choose again.',
    '报价已过期，请重新选择。',
  ],
  HOLD_LIMIT: [
    '同時確保数または1時間あたりの試行上限に達しました。別の時間確保を完了・解除するか、時間をおいてお試しください。',
    'You reached the active reservation or hourly attempt limit. Complete or release other reservations, or try again later.',
    '已达到同时保留或每小时尝试上限。请完成或释放其他保留时段，或稍后再试。',
  ],
  HOLD_EXPIRED: [
    '確保した時間が失効しました。再度お選びください。',
    'Your reserved time expired. Please choose again.',
    '时段保留已过期，请重新选择。',
  ],
  VERSION_CONFLICT: [
    '状態が変更されました。更新してください。',
    'This booking changed. Please refresh.',
    '订单已更新，请刷新后重试。',
  ],
  PAYMENT_REQUIRED: [
    '有効な決済認証が必要です。',
    'Authenticate a payment method first.',
    '请先完成有效的支付认证。',
  ],
  INVALID_PHOTO: [
    'JPEG または PNG の写真（350KB 以下に自動調整）を選んでください。',
    'Choose a JPEG or PNG photo.',
    '请选择 JPEG 或 PNG 照片。',
  ],
  PHOTO_LIMIT: ['写真の上限に達しました。', 'The photo limit has been reached.', '照片已达上限。'],
  SHIFT_HAS_BOOKINGS: [
    'このシフトでは既存の予約が時間外になります。先に店舗へ調整を依頼してください。',
    'An existing booking would fall outside these shifts. Ask the shop to rearrange it first.',
    '已有预约会落在班次之外，请先请店铺调整。',
  ],
  STAFF_CONDITIONS: [
    'この担当者は深夜の出張をこの店舗の利用経験があるお客様に限っています。別の時間か担当者をお選びください。',
    'This therapist takes late-night home visits only from returning customers of this shop. Choose another time or therapist.',
    '该技师深夜上门只接本店老顾客，请选择其他时间或技师。',
  ],
  OUTSIDE_BOOKING_HOURS: [
    'この店舗の受付時間外です。表示されている時間からお選びください。',
    'That start time is outside this shop’s business hours. Choose one of the listed times.',
    '该时间不在店铺营业时间内，请选择列表中的时段。',
  ],
  PAYMENT_FAILED: [
    '決済認証に失敗し、仮予約を解除しました。空き時間を選び直してください。',
    'Payment authentication failed and the time was released. Choose an available time again.',
    '支付认证失败，时段已释放。请重新选择可约时段。',
  ],
  L3_REQUIRED: [
    '深夜の初回自宅訪問は本人確認が必要です。ホテルか別の時間をお選びください。',
    'A first late-night home visit requires identity verification. Choose a hotel or another time.',
    '首次深夜住宅上门需要 L3 身份核验，请选择酒店或其他时间。',
  ],
  HOTEL_ONLY: [
    'この担当者はホテル訪問のみ対応します。',
    'This therapist accepts hotel visits only.',
    '此技师仅接受酒店上门。',
  ],
  HOTEL_DETAILS_REQUIRED: [
    'ホテル名・部屋番号・訪問許可をご確認ください。',
    'Enter the hotel name, room and visitor permission.',
    '请填写酒店名称、房号并确认允许访客。',
  ],
  UNAUTHENTICATED: ['ログインしてください。', 'Please sign in.', '请先登录。'],
  FORBIDDEN: [
    'この操作を行う権限がありません。',
    'This account cannot perform that action.',
    '当前身份没有此操作权限。',
  ],
  VALIDATION_ERROR: [
    '入力内容をご確認ください。',
    'Please check the entered details.',
    '请检查填写内容。',
  ],
  CONTENT_BLOCKED: [
    '内容が安全ルールにより送信できません。',
    'This message was blocked by safety rules.',
    '消息内容未通过安全规则，无法发送。',
  ],
  INVALID_STATE: [
    '現在の状態では操作できません。更新してください。',
    'This action is unavailable at the current stage. Refresh the page.',
    '当前状态无法执行此操作，请刷新。',
  ],
} satisfies Record<string, [string, string, string]>;
// Every key must have all three reviewed UI variants; runtime fallback is deliberately absent.
export type TextKey = keyof typeof words;
export function t(locale: Locale, key: TextKey) {
  return words[key][locale === 'ja' ? 0 : locale === 'en' ? 1 : 2] ?? words[key][1];
}
export const areas = {
  shinjuku: ['新宿区', 'Shinjuku', '新宿区'],
  shibuya: ['渋谷区', 'Shibuya', '涩谷区'],
  minato: ['港区', 'Minato', '港区'],
  chuo: ['中央区', 'Chuo', '中央区'],
  taito: ['台東区', 'Taito', '台东区'],
} as const;
export function areaName(locale: Locale, area: string) {
  return areas[area as keyof typeof areas]?.[locale === 'ja' ? 0 : locale === 'en' ? 1 : 2] ?? area;
}
export const languageNames: Record<string, string> = {
  ja: '日本語',
  en: 'English',
  zh: '中文',
  'zh-cn': '简体中文',
};
export function money(locale: Locale, value: number) {
  return new Intl.NumberFormat(localeMap[locale].code, {
    style: 'currency',
    currency: 'JPY',
    maximumFractionDigits: 0,
  }).format(value);
}
export function dateTime(locale: Locale, value: number) {
  return new Intl.DateTimeFormat(localeMap[locale].code, {
    timeZone: 'Asia/Tokyo',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(value);
}
const statusWords: Record<string, [string, string, string]> = {
  REQUESTED: ['店舗の確認待ち', 'Awaiting shop', '等待店铺受理'],
  ACCEPTED: ['担当者の確認待ち', 'Awaiting therapist', '等待技师确认'],
  CONFIRMED: ['予約確定', 'Confirmed', '预约已确认'],
  EN_ROUTE: ['担当者が出発', 'On the way', '技师已出发'],
  ARRIVED: ['担当者が到着', 'Arrived', '技师已到达'],
  IN_SERVICE: ['サービス中', 'In service', '服务中'],
  AWAITING_COMPLETION: [
    'お客様の完了確認待ち',
    'Awaiting completion confirmation',
    '等待用户确认完成',
  ],
  COMPLETED: ['サービス完了', 'Completed', '服务已完成'],
  REJECTED: ['店舗が受付不可', 'Declined by shop', '店铺拒绝预约'],
  EXPIRED: ['期限切れ', 'Expired', '已超时'],
  CANCELLED: ['キャンセル済み', 'Cancelled', '已取消'],
  AUTHORIZED: ['与信済み・未請求', 'Authorized, not charged', '已授权，尚未扣款'],
  AUTH_EXPIRED: [
    '与信期限切れ・未請求',
    'Authorization expired · not charged',
    '支付授权失效 · 尚未扣款',
  ],
  FAILED: ['決済の確認が必要', 'Payment needs review', '支付待核验'],
  METHOD_SAVED: ['認証済み方法を保存', 'Authenticated method saved', '已保存认证支付方式'],
  PAID: ['請求済み', 'Captured', '已扣款'],
  VOIDED: ['与信を取消', 'Authorization voided', '已作废授权'],
  PARTIALLY_REFUNDED: ['一部返金済み', 'Partially refunded', '已部分退款'],
  REFUNDED: ['全額返金済み', 'Refunded', '已全额退款'],
  NOT_SENT: ['未送信', 'Not sent', '尚未派发'],
  OFFERED: ['確認待ち', 'Awaiting response', '待回应'],
  ACKNOWLEDGED: ['業務確認済み', 'Task confirmed', '任务已确认'],
  DECLINED: ['対応不可', 'Unavailable', '无法履约'],
  WITHDRAWN: ['業務確認を撤回', 'Task withdrawn', '已撤回确认'],
  PENDING: ['確認中', 'Pending', '待处理'],
  APPROVED: ['同意済み', 'Approved', '已同意'],
  NOT_REQUIRED: ['変更なし', 'Not required', '无需同意'],
};
export function statusText(locale: Locale, status: string) {
  return statusWords[status]?.[locale === 'ja' ? 0 : locale === 'en' ? 1 : 2] ?? status;
}
export function errorText(locale: Locale, code?: string) {
  const serviceError = serviceModeError(locale, code);
  if (serviceError) return serviceError;
  if (code && isCareKey(code)) return ct(locale, code);
  return t(locale, code && code in words ? (code as TextKey) : 'error');
}

const clockText = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
/** "20:00–06:00 +JP¥1,500" for each shop band, in Japan time. */
export function surchargeBands(
  locale: Locale,
  bands: { startMinute: number; endMinute: number; amount: number }[] = [],
) {
  return bands
    .map((b) => `${clockText(b.startMinute)}–${clockText(b.endMinute)} +${money(locale, b.amount)}`)
    .join(' / ');
}
export function extensionNote(locale: Locale, rate?: number) {
  return rate ? t(locale, 'extensionNote').replace('{fee}', money(locale, rate)) : '';
}
export function surchargeNote(
  locale: Locale,
  bands: { startMinute: number; endMinute: number; amount: number }[] = [],
) {
  return bands.length
    ? t(locale, 'timeSurchargeNote').replace('{bands}', surchargeBands(locale, bands))
    : '';
}
/** "Shinjuku JP¥0 · Minato JP¥1,500" for a shop's area travel table. */
export function areaTravelNote(
  locale: Locale,
  fees: Record<string, number> = {},
  /** The shop's own area order, so the list reads the same everywhere. */
  order: string[] = [],
) {
  const rank = (area: string) => (order.includes(area) ? order.indexOf(area) : order.length);
  const rows = Object.entries(fees).sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b));
  if (!rows.length) return '';
  return t(locale, 'areaTravelNote').replace(
    '{fees}',
    rows.map(([area, fee]) => `${areaName(locale, area)} ${money(locale, fee)}`).join(' · '),
  );
}
