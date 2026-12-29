import type { DiscoveryArticle, Localized } from './index.js';
const text = (zh: string, ja: string, en: string): Localized => ({ 'zh-cn': zh, ja, en });
// Authored booking guidance, never presented as customer posts, medical advice or verified provider stories.
export const discoveryArticles: DiscoveryArticle[] = [
  {
    slug: 'choose-your-visit',
    category: 'planning',
    publishedOn: '2026-10-19',
    updatedOn: '2026-12-25',
    images: ['/images/quiet-interior-v1.png', '/images/h5-relaxation.png'],
    title: text(
      '60、90还是120分钟？怎么选放松时长',
      '60分・90分・120分、リラクゼーションの時間の選び方',
      '60, 90 or 120 minutes: choosing a relaxation session',
    ),
    summary: text(
      '从时长、地区和服务语言开始，让预约更适合你的日常。',
      '時間・エリア・対応言語から、暮らしに合う予約へ。',
      'Start with a duration, area and language that fit your day.',
    ),
    sections: [
      {
        heading: text('按你的空闲时间选', '空いている時間から選ぶ', 'Start from the time you have'),
        text: text(
          '想在行程间隙或睡前短暂休息，可以选60分钟；想慢慢放松，可以选90或120分钟。所选时长就是服务时间，技师往返的时间不计算在内。',
          '予定の合間や就寝前に短く休みたいときは60分、ゆっくり過ごしたいときは90分か120分が目安です。選んだ時間はサービスの時間で、セラピストの移動時間は含みません。',
          'Sixty minutes suits a short break between plans or before bed. Choose 90 or 120 minutes for an unhurried session. The length you choose is service time and does not include the therapist’s travel.',
        ),
      },
      {
        heading: text('先看时长与总价', '時間と合計料金を確認', 'Start with duration and total'),
        text: text(
          '项目页可按60、90或120分钟筛选。比较时一起查看服务费、交通费和指名费；项目起价不代表所选时段已被保留。',
          'メニューは60・90・120分で絞り込めます。サービス料・交通費・指名料を含めて比較してください。最低料金の表示だけでは日時は確保されません。',
          'Filter services by 60, 90 or 120 minutes. Compare service, travel and nomination fees together. A listed starting price does not reserve a time.',
        ),
      },
      {
        heading: text(
          '把条件带到预约页',
          '条件を予約画面へ',
          'Carry your preferences into booking',
        ),
        text: text(
          '选择服务地区与语言，再查看店铺和合适的技师。预约页会重新核对当前价格、资格和时段；建立有效保留后，才能继续提交预约。',
          '対応エリアと言語を選び、店舗とスタッフを確認します。予約画面では現在の料金・資格・空き時間を再確認し、有効な仮確保後に予約を送信します。',
          'Choose an area and language, then review the shop and therapists. Booking checks current prices, eligibility and times again; a valid hold is needed before submitting.',
        ),
      },
    ],
  },
  {
    slug: 'nomination-and-shop-assignment',
    category: 'planning',
    publishedOn: '2026-10-19',
    updatedOn: '2026-12-25',
    images: ['/images/h5-service-90.png', '/images/h5-treatment.png'],
    title: text(
      '指名费是什么？指定技师和店铺安排的区别',
      '指名料とは？指名とおまかせの違い',
      'Nomination fees: choose a therapist or let the shop assign',
    ),
    summary: text(
      '两种选择，都保留明确的服务责任与费用说明。',
      'どちらも、提供事業者と料金を明確に確認できます。',
      'Both options keep the provider and fees clear.',
    ),
    sections: [
      {
        heading: text('喜欢某位技师时', 'スタッフを指名する場合', 'When you have someone in mind'),
        text: text(
          '指定预约会展示指名费。所选技师需要确认任务；如需更换，店铺会提出方案，由你明确同意。未经同意不会把指定预约直接改为另一位技师。',
          '指名予約には指名料が表示されます。担当者による確認が必要です。変更が必要な場合、店舗が提案し、お客様の明示的な同意を得ます。',
          'A nominated booking shows a nomination fee and needs the therapist’s confirmation. If a change is needed, the shop proposes it for your explicit approval.',
        ),
      },
      {
        heading: text(
          '更在意项目与时间时',
          'メニューと時間を優先する場合',
          'When the service and time matter most',
        ),
        text: text(
          '选择由店铺安排，不收指名费。店铺只可安排同店符合资格且满足已选语言等条件的人员；无法安排时不会用无关店铺或不合格人员替代。',
          'おまかせは指名料なし。同じ店舗の有資格で、選択した言語などの条件に合うスタッフを手配します。他店舗や条件を満たさない人で代替しません。',
          'Shop assignment has no nomination fee. The shop assigns eligible members of its own team who match required preferences such as language. It cannot substitute another shop or an ineligible person.',
        ),
      },
    ],
  },
  {
    slug: 'a-considered-first-visit',
    category: 'safety',
    publishedOn: '2026-10-19',
    updatedOn: '2026-12-25',
    images: ['/images/h5-booking-care.png', '/images/h5-relaxation.png'],
    title: text(
      '第一次预约上门放松，先确认这几点',
      '初めての出張リラクゼーション、予約前の確認事項',
      'Your first relaxation visit: what to check before booking',
    ),
    summary: text(
      '确认提供方、地址使用范围，以及需要帮助时的入口。',
      '提供事業者、住所の扱い、困ったときの連絡先を確認。',
      'Know your provider, address privacy and where to ask for help.',
    ),
    sections: [
      {
        heading: text(
          '认清服务提供方',
          'サービス提供事業者を確認',
          'Know who provides the service',
        ),
        text: text(
          '店铺负责服务合同、定价、履约与退款。下单前请核对店铺法定信息、费用和取消规则。HoguLink 上的放松项目不属于医疗诊断或治疗。',
          '契約・料金設定・サービス提供・返金は店舗の事業者が担当します。予約前に法定表示、料金、キャンセル条件を確認してください。リラクゼーションは診断・治療ではありません。',
          'The shop is responsible for the contract, pricing, delivery and refunds. Check its business information, fees and cancellation rules before booking. Relaxation services are not medical diagnosis or treatment.',
        ),
      },
      {
        heading: text('沟通与求助', '連絡とサポート', 'Communication and help'),
        text: text(
          '完整地址仅在任务所需期间向已确认的履约技师显示。通过订单内消息沟通；服务问题可从对应订单发起售后。骚扰与性服务被禁止，涉及隐私或安全的工单仅平台处理。紧急情况请联系当地紧急服务。',
          '詳しい住所は、業務に必要な期間だけ確認済みの担当者に表示されます。連絡は予約内メッセージへ。問題があれば該当予約からお問い合わせください。ハラスメント・性的サービスは禁止です。プライバシー・安全案件は運営のみが対応します。緊急時は地域の緊急窓口へ。',
          'The full address is shown only to the confirmed therapist while needed for the task. Use booking messages to communicate and open a support case for a service issue. Harassment and sexual services are prohibited. Privacy and safety cases are handled only by the platform. Use local emergency services in an emergency.',
        ),
      },
    ],
  },
  {
    slug: 'visit-fees-explained',
    category: 'planning',
    publishedOn: '2026-12-25',
    updatedOn: '2026-12-29',
    images: ['/images/h5-service-120.png', '/images/h5-booking-care.png'],
    title: text(
      '上门放松的费用怎么算？',
      '出張リラクゼーションの料金の見方',
      'What does a relaxation visit in Tokyo cost?',
    ),
    summary: text(
      '总价包括服务价、交通费、指名费和时段附加费，提交预约前会全部列明。',
      '合計はサービス料・交通費・指名料・時間帯の追加料金。予約を送信する前にすべて確認できます。',
      'The total covers the service, travel, any nomination fee and any time-of-day surcharge. You see all of it before you book.',
    ),
    sections: [
      {
        heading: text('总价包含什么', '料金の内訳', 'What is in the total'),
        text: text(
          '服务价由店铺按项目和时长设定。交通费按你选择的服务地区计算。指定技师时会加指名费，由店铺安排则不收。部分店铺在深夜等时段加收附加费，选定时间后会单独列出。',
          'サービス料は店舗がメニューと時間ごとに設定します。交通費は訪問先のエリアで決まります。指名料は担当者を指名した場合のみで、店舗におまかせなら不要です。深夜など時間帯の追加料金を設ける店舗もあり、日時を選ぶと金額が表示されます。',
          'Each shop sets its service price by menu and length. The travel fee depends on the area you choose. A nomination fee applies only when you pick a therapist, not when the shop assigns one. Some shops add a surcharge for certain hours, such as late night, and it is listed once you choose a time.',
        ),
      },
      {
        heading: text(
          '列表价格和最终金额',
          '一覧の料金と最終金額',
          'List prices and your final price',
        ),
        text: text(
          '列表显示的是最低总价。选好地区、技师和时间后，预约页会重新计算并列出每一项。提交后，店铺再调价也不会影响你的订单。',
          '一覧に表示されるのは最も安い合計金額です。エリア・担当者・日時を選ぶと、予約画面で計算し直し、内訳を表示します。送信後に店舗が料金を変更しても、その予約の金額は変わりません。',
          'Lists show the lowest total. Once you choose an area, therapist and time, the booking page works it out again and lists every item. If the shop changes its prices after you submit, your booking keeps its price.',
        ),
      },
      {
        heading: text(
          '什么时候扣款，能否取消',
          '請求のタイミングとキャンセル',
          'When you are charged, and cancelling',
        ),
        text: text(
          '预约时只做支付保障，不会马上扣款。服务结束后由你确认完成，或72小时内没有提出异议时才扣款。店铺受理前取消免费；受理后按预约时显示的取消条件处理。只是想换个时间时，可以先申请改期。',
          '予約時は与信のみで、すぐには請求しません。サービス終了後にお客様が完了を確認したとき、または72時間異議がないときに請求します。店舗の受付前のキャンセルは無料です。受付後は、予約時に表示されたキャンセル条件に従います。時間をずらしたいだけなら、日時の変更を依頼できます。',
          'Booking secures the payment but does not charge you. You are charged after the session, once you confirm it is complete or after 72 hours without a dispute. Cancelling is free until the shop accepts. After that, the cancellation terms shown when you booked apply. If you only need another time, you can ask to move the visit instead.',
        ),
      },
      {
        heading: text('服务中想延长时间', '途中で延長したいとき', 'Adding time during the visit'),
        text: text(
          '部分店铺的上门服务可以加时，每30分钟的价格在预约前就能看到。服务进行中，你可以在订单里选择延长30或60分钟，确认加收金额和新的结束时间，技师同意后才生效。技师之后有安排或没有回应时，不会加收。',
          '出張サービスの延長に対応する店舗では、30分ごとの料金を予約前に確認できます。サービス中に予約画面で30分か60分を選び、加算額と新しい終了予定を確認して依頼します。担当者が承諾したときだけ延長され、難しい場合や回答がない場合は加算されません。',
          'Some shops let you add time to a home visit, and show the price per 30 minutes before you book. During the visit, choose 30 or 60 more minutes in your booking and check the added amount and new end time. It takes effect only when the therapist accepts. If they have other plans or do not answer, nothing is added.',
        ),
      },
      {
        heading: text('需要给小费吗', 'チップは必要？', 'Do you tip in Japan?'),
        text: text(
          '日本没有给小费的习惯。预约页列出的总价之外，不需要再给技师现金。',
          '日本ではチップの習慣はありません。予約画面の合計のほかに、担当者へ現金を渡す必要はありません。',
          'Tipping is not customary in Japan. There is no need to give the therapist cash on top of the total shown on the booking page.',
        ),
      },
    ],
  },
  {
    slug: 'booking-to-your-hotel',
    category: 'planning',
    publishedOn: '2026-12-25',
    updatedOn: '2026-12-29',
    images: ['/images/h5-relaxation.png', '/images/quiet-interior-v1.png'],
    title: text(
      '在东京的酒店预约上门放松',
      'ホテルに出張リラクゼーションを呼ぶときの確認事項',
      'Booking a relaxation visit to your Tokyo hotel room',
    ),
    summary: text(
      '先确认酒店允许访客进入客房，再选择地区、时间和服务语言。',
      '客室に訪問できるかをホテルに確認してから、エリア・日時・対応言語を選びます。',
      'Check that your hotel allows visitors in guest rooms, then choose an area, time and language.',
    ),
    sections: [
      {
        heading: text('先问酒店', 'まずホテルに確認', 'Ask your hotel first'),
        text: text(
          '有些酒店不允许访客进入客房，或要求访客先在前台登记。预约酒店服务时，需要确认你已取得酒店同意。',
          '客室への来客を認めていないホテルや、フロントでの受付が必要なホテルがあります。ホテルへの訪問を予約するときは、ホテルの了承を得ていることの確認が必要です。',
          'Some hotels do not allow visitors in guest rooms, or ask them to register at the front desk first. When you book a hotel visit, you need to confirm that your hotel has agreed.',
        ),
      },
      {
        heading: text('选地区和技师', 'エリアとセラピストを選ぶ', 'Choose your area and therapist'),
        text: text(
          '按酒店所在的区选择服务地区，例如银座和日本桥属于中央区，六本木和赤坂属于港区，浅草和上野属于台东区。技师页会列出服务语言，以及是否只接受酒店预约。',
          'ホテルのある区をエリアとして選びます。銀座・日本橋は中央区、六本木・赤坂は港区、浅草・上野は台東区です。セラピストのページでは、対応言語と、ホテル限定かどうかを確認できます。',
          'Choose the ward your hotel is in: Ginza and Nihonbashi are in Chuo, Roppongi and Akasaka in Minato, Asakusa and Ueno in Taito. Each therapist’s page lists the languages they speak and whether they visit hotels only.',
        ),
      },
      {
        heading: text(
          '填写酒店名称和房间号',
          'ホテル名と部屋番号を入力',
          'Give your hotel name and room number',
        ),
        text: text(
          '酒店预约必须填写酒店名称和房间号，所以请在办理入住、拿到房间号后再提交。完整地址只在任务所需期间向已确认的技师显示。',
          'ホテルへの予約には、ホテル名と部屋番号の入力が必要です。チェックインして部屋番号が決まってから予約を送信してください。詳しい住所は、業務に必要な期間だけ確認済みの担当者に表示されます。',
          'A hotel booking needs both the hotel name and your room number, so submit it after you have checked in and know the room. Your full address is shown only to the confirmed therapist while needed for the task.',
        ),
      },
      {
        heading: text('预约当天', '当日の過ごし方', 'On the day'),
        text: text(
          '请在约定时间前回到客房，并留意订单消息。行程有变时，开始2小时前可以在订单里申请改时间；来不及时，请尽早联系店铺。',
          '予約の時間までに客室に戻り、予約内メッセージを確認できるようにしておいてください。予定が変わったときは、開始2時間前までなら予約画面から日時の変更を依頼できます。間に合わないときは、早めに店舗へご連絡ください。',
          'Be back in your room before the start time and keep an eye on your booking messages. If your plans change, you can ask for another time from your booking until 2 hours before the start. After that, contact the shop as early as you can.',
        ),
      },
    ],
  },
  {
    slug: 'same-day-and-late-night',
    category: 'planning',
    publishedOn: '2026-12-29',
    updatedOn: '2026-12-29',
    images: ['/images/h5-relaxation.png', '/images/h5-booking-care.png'],
    title: text(
      '当天或深夜预约上门放松，怎么约？',
      '当日・深夜に出張リラクゼーションを予約するには',
      'Same-day and late-night relaxation visits in Tokyo',
    ),
    summary: text(
      '当天可以约即时上门或稍后的时段。深夜能不能约，看店铺的受理时间和技师当天的安排。',
      '当日は、すぐに来てもらう即時予約か、空いている時間を選べます。深夜は、店舗の受付時間とその日の担当者の予定によります。',
      'For today, book an instant visit or a later open time. Late at night depends on the shop’s hours and who is working.',
    ),
    sections: [
      {
        heading: text('今天就想约', '今日予約したいとき', 'Booking for today'),
        text: text(
          '有两种方式。即时上门由正在待机的技师接单，店铺和技师确认后，预计30到60分钟到达。指定时间则从大约1小时后的时段开始选，每30分钟一档。没有技师待机，或店铺不接即时预约时，只能选指定时间。',
          '方法は2つあります。即時予約は、待機中の担当者が対応し、店舗と担当者の確定後、30〜60分での到着が目安です。日時指定は、約1時間後から30分単位で空いている時間を選びます。待機中の担当者がいないときや、即時予約を受け付けていない店舗では、日時指定をご利用ください。',
          'There are two ways. An instant visit goes to a therapist who is on standby, and they usually arrive 30 to 60 minutes after the shop and the therapist confirm. A scheduled visit can start from about an hour from now, in half-hour steps. If nobody is on standby, or the shop does not take instant visits, choose a scheduled time.',
        ),
      },
      {
        heading: text('多久能知道约上了没有', '予約が確定するまで', 'How soon you know'),
        text: text(
          '即时上门，店铺需要在5分钟内回应；24小时内开始的指定时间预约，最多30分钟。店铺没有及时回应时，预约自动结束，不收费用，可以马上换一家。店铺受理后，还要等技师确认，订单里会显示进度。',
          '即時予約では5分以内、24時間以内に始まる日時指定の予約では最長30分以内に、店舗が回答します。期限までに回答がなければ予約は自動で終了し、費用はかかりません。すぐに別の店舗を予約できます。店舗の受付後は担当者の確認があり、進み具合は予約画面に表示されます。',
          'The shop has 5 minutes to answer an instant request, and up to 30 minutes for a scheduled visit that starts within 24 hours. If it does not answer in time, the request ends by itself, nothing is charged, and you can try another shop. After the shop accepts, the therapist confirms too. Your booking shows each step.',
        ),
      },
      {
        heading: text('深夜能不能约', '深夜でも予約できる？', 'Late at night'),
        text: text(
          '每家店的受理时间不同，有的只到晚上，有的到凌晨，店铺页会写明。技师页列出近7天可以开始的时间，凌晨的时段算在第二天。有的店铺在深夜加收附加费，选好时间后会单独列出。也有技师在22点到6点之间只接待来过本店的顾客，这些时段不会显示给其他人。',
          '受付時間は店舗によって異なり、夜までの店舗も、深夜まで受け付ける店舗もあります。時間は店舗ページで確認できます。担当者のページには、今後7日間に開始できる時間が表示されます。0時を過ぎた時間は翌日の欄にあります。深夜の追加料金がある店舗では、時間を選ぶと金額が表示されます。22時から6時までは、その店舗を利用したことがある方だけを受け付ける担当者もいて、その時間はほかの方には表示されません。',
          'Hours differ by shop. Some stop in the evening and others go on past midnight, as shown on the shop page. Each therapist’s page lists the start times open in the next 7 days, with times after midnight under the following date. Some shops add a late-night surcharge, which is listed once you choose a time. Between 22:00 and 6:00 some therapists visit only customers who have used their shop before, and those times are not shown to others.',
        ),
      },
      {
        heading: text(
          '第一次在深夜约到家里',
          '初めて深夜にご自宅へ呼ぶとき',
          'Your first late-night visit at home',
        ),
        text: text(
          '第一次使用、开始时间在22点到6点之间、地点又是住宅时，需要先完成身份核验。没有核验的话，可以改到其他时间，或者约到酒店。约到酒店时，请先问清楚夜间是否允许访客进入客房，有些酒店晚上会锁门或需要在前台登记。',
          '初めてのご利用で、開始が22時から6時まで、場所がご自宅の場合は、本人確認が必要です。本人確認がお済みでなければ、別の時間かホテルをお選びください。ホテルの場合は、夜間も客室に来客を通せるかを先にご確認ください。夜は入口が施錠されるホテルや、フロントでの受付が必要なホテルもあります。',
          'If you have not had a visit yet, one that starts between 22:00 and 6:00 at a private home needs identity verification first. Without it, choose another time or a hotel. For a hotel, ask beforehand whether visitors may come to your room at night. Some hotels lock their doors or ask visitors to register at the front desk.',
        ),
      },
      {
        heading: text(
          '当天预约，取消前先看条件',
          '当日の予約は、キャンセル条件を先に確認',
          'Check the cancellation terms first',
        ),
        text: text(
          '店铺受理前取消免费。但当天的预约离开始很近，受理后可能马上进入收费时段。例如免费期到开始24小时前为止的店铺，当天预约一经受理，再取消就要付费。即时上门在技师出发前取消免费，出发后只收交通费；超过约定到达时间15分钟还没到，也可以免费取消。',
          '店舗の受付前のキャンセルは無料です。ただし当日の予約は開始までの時間が短く、受付後すぐにキャンセル料の対象になることがあります。たとえば、無料の期限が開始24時間前までの店舗では、受付後のキャンセルは有料です。即時予約は、担当者の出発前なら無料、出発後は交通費だけがかかります。約束の到着時刻を15分過ぎても到着しないときも、無料でキャンセルできます。',
          'Cancelling is free until the shop accepts. A same-day visit starts soon, though, so a fee may apply right after that. If a shop’s free period ends 24 hours before the start, for example, cancelling an accepted same-day visit costs money. An instant visit is free to cancel until the therapist sets out, and costs only the travel fee after that. It is also free if they have not arrived 15 minutes after the promised time.',
        ),
      },
    ],
  },
  {
    slug: 'change-or-cancel-a-booking',
    category: 'planning',
    publishedOn: '2026-12-29',
    updatedOn: '2026-12-29',
    images: ['/images/h5-booking-care.png', '/images/quiet-interior-v1.png'],
    title: text(
      '上门放松怎么改时间，取消要多少钱？',
      '出張リラクゼーションの日時変更とキャンセル料',
      'Changing or cancelling a relaxation visit',
    ),
    summary: text(
      '开始2小时前可以申请改时间，不收手续费。取消费看店铺是否已受理，以及离开始还有多久。',
      '開始2時間前までなら、手数料なしで日時の変更を依頼できます。キャンセル料は、店舗の受付状況と開始までの時間で決まります。',
      'Ask for another time until 2 hours before the start, with no change fee. The cancellation fee depends on shop acceptance and how close the visit is.',
    ),
    sections: [
      {
        heading: text('申请改时间', '日時を変更したいとき', 'Asking for another time'),
        text: text(
          '指定时间的预约确认后，可以在订单里选择新的开始时间。申请要在原开始时间2小时前提出，技师出发或到店签到后不能再改。店铺和技师都同意后才生效；对方拒绝或没有及时回应时，原来的预约不变。一个订单最多改两次。',
          '日時指定の予約は、確定後に予約画面から新しい開始時刻を選べます。依頼できるのは、いまの開始時刻の2時間前までです。担当者の出発後や来店の受付後は変更できません。店舗と担当者の両方が承諾すると変更されます。断られたときや期限までに回答がないときは、元の予約のままです。変更は1件の予約につき2回までです。',
          'Once a scheduled booking is confirmed, you can pick a new start time from the booking. Ask at least 2 hours before the current start, and before the therapist departs or you check in at the shop. The change takes effect only when both the shop and the therapist agree. If they decline or do not answer in time, your original booking stands. Each booking can be moved twice.',
        ),
      },
      {
        heading: text('改时间要加钱吗', '変更に料金はかかる？', 'What a change costs'),
        text: text(
          '改时间不收手续费。新时间有深夜等时段附加费时，总价会随之变化，提交申请前就能看到新的金额。如果申请时按取消条件已经产生取消费，这笔费用会保留：改期后再取消，按保留的费用和当时的取消费中较高的一笔收取，不会两笔都收。',
          '変更の手数料はありません。新しい時間に深夜などの追加料金があると合計が変わりますが、依頼する前に金額を確認できます。依頼した時点でキャンセル料が発生していた場合、その金額は残ります。変更後にキャンセルしたときは、残った金額とその時点のキャンセル料のうち高いほうだけを請求し、両方は請求しません。',
          'There is no fee for moving a visit. If the new time has a surcharge, such as late night, the total changes, and you see the new amount before you ask. If a cancellation fee already applied when you asked, that amount stays on the booking. Should you cancel later, you pay the higher of that amount and the fee due at the time, never both.',
        ),
      },
      {
        heading: text(
          '店铺提议改时间时',
          '店舗から日時変更を提案されたとき',
          'If the shop suggests another time',
        ),
        text: text(
          '店铺有特殊情况时，可能会写明原因，提议另一个时间。你和技师都同意后才会改；你不同意或没有回应，预约保持原时间，也不产生费用。由店铺提议的改期，合计不会高于现在，也不会把原时间的取消费保留下来。同意之前，请先看清新时间可以免费取消到什么时候。',
          '店舗の都合で、理由を添えて別の日時を提案されることがあります。お客様と担当者の両方が承諾した場合だけ変更されます。断っても、回答しなくても、予約は元の日時のままで、費用はかかりません。店舗からの提案による変更では、合計は今より高くならず、変更前のキャンセル料も残りません。承諾する前に、新しい日時でいつまで無料でキャンセルできるかをご確認ください。',
          'A shop may suggest another time and explain why. The visit moves only if you and the therapist both agree. If you decline or do not answer, your booking keeps its time and nothing is charged. When the shop suggests the change, your total never goes up and no cancellation fee is carried over. Before you agree, check until when you can cancel the new time free.',
        ),
      },
      {
        heading: text('取消要多少钱', 'キャンセル料の目安', 'What cancelling costs'),
        text: text(
          '店铺受理前取消免费。受理后，按店铺的取消条件计算。例如，有的店铺在开始2小时前免费，之后收30%；有的在24小时前免费，之后收30%，不足3小时收50%。比例都不含交通费。具体条件在店铺页和预约页都能看到，确认取消前也会显示这次的金额。',
          '店舗の受付前なら無料です。受付後は、店舗ごとのキャンセル条件で計算します。たとえば、開始2時間前まで無料でその後は30%の店舗や、24時間前まで無料でその後は30%、3時間を切ると50%の店舗があります。いずれも交通費を除いた金額に対する割合です。条件は店舗ページと予約画面で確認でき、キャンセルを確定する前にも実際の金額が表示されます。',
          'Cancelling is free until the shop accepts. After that, the shop’s own terms apply. For example, one shop may be free until 2 hours before and charge 30% later, while another is free until 24 hours before, then charges 30%, and 50% inside 3 hours. The percentages exclude the travel fee. You can read the terms on the shop and booking pages, and you see the exact amount before you confirm.',
        ),
      },
      {
        heading: text(
          '即时上门和店铺原因的取消',
          '即時予約と、店舗の都合によるキャンセル',
          'Instant visits, and cancellations by the shop',
        ),
        text: text(
          '即时上门在技师出发前可以免费取消，出发后只收预约时列明的交通费。即时预约不能改时间，需要取消后重新预约。店铺取消，或者你不接受更换技师时，都不收取消费。',
          'すぐに来てもらう即時予約は、担当者の出発前なら無料でキャンセルでき、出発後は予約時に表示した交通費だけがかかります。即時予約の日時は変更できないため、キャンセルして予約し直してください。店舗の都合によるキャンセルや、担当者の変更に同意しない場合は無料です。',
          'An instant visit is free to cancel until the therapist sets out. After that you pay only the travel fee shown when you booked. Instant visits cannot be moved, so cancel and book again. If the shop cancels, or you decline a replacement therapist, you pay nothing.',
        ),
      },
    ],
  },
  {
    slug: 'relaxation-and-seitai',
    category: 'safety',
    publishedOn: '2026-12-25',
    updatedOn: '2026-12-25',
    images: ['/images/h5-treatment.png', '/images/h5-service-90.png'],
    title: text(
      '放松服务和整体有什么区别？',
      'リラクゼーションと整体の違い',
      'Relaxation, seitai and licensed care: how they differ',
    ),
    summary: text(
      '了解目的和资格的不同，再选择适合自己的服务。',
      '目的と資格の違いを知って、自分に合うサービスを選ぶために。',
      'Know the purpose and qualifications behind each before you choose.',
    ),
    sections: [
      {
        heading: text('放松服务', 'リラクゼーション', 'Relaxation'),
        text: text(
          '放松服务的目的是让身心得到休息，不以治疗伤病或改善症状为目的。HoguLink 上可以预约的都是这一类服务。',
          '心身をくつろがせることを目的としたサービスです。病気やけがの治療、症状の改善を目的とするものではありません。HoguLink で予約できるのは、このリラクゼーションです。',
          'Relaxation services are for rest. They do not aim to treat an illness or injury or to improve symptoms. These are the services you can book on HoguLink.',
        ),
      },
      {
        heading: text('整体', '整体', 'Seitai'),
        text: text(
          '整体是日本对一类徒手调理服务的称呼，没有法律规定的国家资格，具体内容因店铺而异。',
          '手技で体を整えることをうたうサービスの呼び名です。法律に基づく国家資格はなく、内容は店舗によって異なります。',
          'Seitai is a Japanese name for hands-on services that aim to balance the body. There is no national licence for it, and what it involves varies by shop.',
        ),
      },
      {
        heading: text(
          '需要国家资格的服务',
          '国家資格が必要な施術',
          'Services that need a national licence',
        ),
        text: text(
          '在日本，按摩指压（あん摩マッサージ指圧）、针、灸和柔道整复，除医师外，只有持相应国家资格的人才能作为职业从事。HoguLink 上的放松服务不属于这些类别。',
          'あん摩マッサージ指圧、はり、きゅう、柔道整復を業として行えるのは、医師のほか、それぞれの国家資格を持つ人だけです。HoguLink のリラクゼーションは、これらとは別のサービスです。',
          'In Japan, anma massage and shiatsu, acupuncture, moxibustion and judo therapy may be practised as a business only by doctors and people who hold the matching national licence. Relaxation services on HoguLink are not any of these.',
        ),
      },
      {
        heading: text('有疼痛或不适时', '痛みや不調があるとき', 'If you have pain or feel unwell'),
        text: text(
          '有疼痛、受伤、慢性病，或正在怀孕时，请在预约前先咨询医疗机构。',
          '痛みやけが、持病がある場合や妊娠中の場合は、予約の前に医療機関へご相談ください。',
          'If you have pain, an injury or a medical condition, or if you are pregnant, speak to a medical professional before you book.',
        ),
      },
    ],
  },
];
