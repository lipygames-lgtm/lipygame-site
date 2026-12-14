'use strict';
// textos da competição entre fãs (duelo, nível de fã, desafio da semana, MegaMatch) nos 8 idiomas
XT.add({
  en: {
    sh_t_game: 'I scored {p} in {g}. I dare you to beat me 💜', sh_t_lv: 'Level: {l} on MEGAKPOP. Know more than me? Prove it! 💜', sh_t_match: "I'm {p}% compatible with {m}. What about you? 💜",
    sh_t_ch: 'Are you a bigger fan than me? Beat {p} in {g} 💜', du_anon: 'An ARMY', du_banner: '{n} scored {p} {pts} in {g}. Can you be more of a fan?', du_banner0: '{n} challenged you in {g}. Can you be more of a fan?',
    du_title: 'Fan duel', du_you: 'You', du_win: "You won by {d}! You're the bigger fan today 💜", du_lose: '{n} won by {d}. Great fight! Ask for a rematch 💜', du_tie: "A tie! You're equally fans 💜",
    du_rematch: 'Rematch', du_again: 'Challenge another friend', wk_title: 'Weekly challenge', wk_sub: 'Same game for every ARMY this week. Compare with any friend!', wk_best: 'Your best: {p}', wk_none: 'Not played yet this week', wk_play: 'Play', wk_hist: 'History', wk_saved: 'Weekly score saved: {p}',
    lv_0: 'Trainee', lv_1: 'First-hour fan', lv_2: 'Root ARMY', lv_3: 'ARMY Legend', lv_line: 'Level: {l} · {n}% knowledge', lv_up: 'Level up! {l}',
    mm_compare: 'Compare with a friend', mm_same: 'You two match with {m}! 💜', mm_diff: 'You match different members: {a} and {b}', mm_duo: 'MegaMatch duo', mm_ban: '{n} wants to compare MegaMatch with you!'
  },
  pt: {
    sh_t_game: 'Fiz {p} em {g}. Duvido você me ganhar 💜', sh_t_lv: 'Nível {l} no MEGAKPOP. Sabe mais que eu? Prova! 💜', sh_t_match: 'Sou {p}% compatível com {m}. E você? 💜',
    sh_t_ch: 'Você é mais fã que eu? Bata {p} em {g} 💜', du_anon: 'Uma ARMY', du_banner: '{n} fez {p} {pts} em {g}. Você consegue ser mais fã?', du_banner0: '{n} te desafiou em {g}. Você consegue ser mais fã?',
    du_title: 'Duelo de fãs', du_you: 'Você', du_win: 'Você ganhou por {d}! Hoje você é a fã mais fã 💜', du_lose: '{n} ganhou por {d}. Que disputa! Peça a revanche 💜', du_tie: 'Empate! Vocês são fãs na mesma medida 💜',
    du_rematch: 'Revanche', du_again: 'Desafiar outra amiga', wk_title: 'Desafio da semana', wk_sub: 'O mesmo jogo para toda ARMY nesta semana. Compare com qualquer amiga!', wk_best: 'Seu melhor: {p}', wk_none: 'Ainda não jogou nesta semana', wk_play: 'Jogar', wk_hist: 'Histórico', wk_saved: 'Placar da semana salvo: {p}',
    lv_0: 'Trainee', lv_1: 'Fã de Primeira Hora', lv_2: 'ARMY Raiz', lv_3: 'Lenda ARMY', lv_line: 'Nível: {l} · {n}% de conhecimento', lv_up: 'Subiu de nível! {l}',
    mm_compare: 'Compare com uma amiga', mm_same: 'Vocês duas combinam com {m}! 💜', mm_diff: 'Vocês combinam com membros diferentes: {a} e {b}', mm_duo: 'Dupla MegaMatch', mm_ban: '{n} quer comparar o MegaMatch com você!'
  },
  es: {
    sh_t_game: 'Hice {p} en {g}. Te reto a ganarme 💜', sh_t_lv: 'Nivel {l} en MEGAKPOP. ¿Sabes más que yo? ¡Demuéstralo! 💜', sh_t_match: 'Soy {p}% compatible con {m}. ¿Y tú? 💜',
    sh_t_ch: '¿Eres más fan que yo? Supera {p} en {g} 💜', du_anon: 'Una ARMY', du_banner: '{n} hizo {p} {pts} en {g}. ¿Puedes ser más fan?', du_banner0: '{n} te retó en {g}. ¿Puedes ser más fan?',
    du_title: 'Duelo de fans', du_you: 'Tú', du_win: '¡Ganaste por {d}! Hoy eres la más fan 💜', du_lose: '{n} ganó por {d}. ¡Gran duelo! Pide la revancha 💜', du_tie: '¡Empate! Son fans por igual 💜',
    du_rematch: 'Revancha', du_again: 'Retar a otra amiga', wk_title: 'Reto de la semana', wk_sub: 'El mismo juego para toda ARMY esta semana. ¡Compara con cualquier amiga!', wk_best: 'Tu mejor: {p}', wk_none: 'Aún no has jugado esta semana', wk_play: 'Jugar', wk_hist: 'Historial', wk_saved: 'Puntuación semanal guardada: {p}',
    lv_0: 'Trainee', lv_1: 'Fan de la primera hora', lv_2: 'ARMY de raíz', lv_3: 'Leyenda ARMY', lv_line: 'Nivel: {l} · {n}% de conocimiento', lv_up: '¡Subiste de nivel! {l}',
    mm_compare: 'Compara con una amiga', mm_same: '¡Las dos combinan con {m}! 💜', mm_diff: 'Combinan con miembros distintos: {a} y {b}', mm_duo: 'Dúo MegaMatch', mm_ban: '¡{n} quiere comparar MegaMatch contigo!'
  },
  ar: {
    sh_t_game: 'حققتُ {p} في {g}. أتحداكِ أن تتفوقي عليّ 💜', sh_t_lv: 'مستواي: {l} في MEGAKPOP. هل تعرفين أكثر مني؟ أثبتي ذلك! 💜', sh_t_match: 'أنا متوافقة بنسبة {p}% مع {m}. وأنتِ؟ 💜',
    sh_t_ch: 'هل أنتِ معجبة أكثر مني؟ تجاوزي {p} في {g} 💜', du_anon: 'آرمي', du_banner: '{n} حققت {p} {pts} في {g}. هل تستطيعين أن تكوني معجبة أكبر؟', du_banner0: '{n} تتحداكِ في {g}. هل تستطيعين أن تكوني معجبة أكبر؟',
    du_title: 'مبارزة المعجبات', du_you: 'أنتِ', du_win: 'فزتِ بفارق {d}! أنتِ المعجبة الأكبر اليوم 💜', du_lose: 'فازت {n} بفارق {d}. مبارزة رائعة! اطلبي إعادة المباراة 💜', du_tie: 'تعادل! أنتما معجبتان بالتساوي 💜',
    du_rematch: 'إعادة المباراة', du_again: 'تحدّي صديقة أخرى', wk_title: 'تحدي الأسبوع', wk_sub: 'اللعبة نفسها لكل آرمي هذا الأسبوع. قارني مع أي صديقة!', wk_best: 'أفضل نتيجة لكِ: {p}', wk_none: 'لم تلعبي هذا الأسبوع بعد', wk_play: 'العبي', wk_hist: 'السجل', wk_saved: 'تم حفظ نتيجة الأسبوع: {p}',
    lv_0: 'متدرّبة', lv_1: 'معجبة من اللحظة الأولى', lv_2: 'آرمي أصيلة', lv_3: 'أسطورة آرمي', lv_line: 'المستوى: {l} · معرفة {n}%', lv_up: 'ارتقيتِ مستوى! {l}',
    mm_compare: 'قارني مع صديقة', mm_same: 'كلتاكما تناسبان {m}! 💜', mm_diff: 'تناسبان أعضاء مختلفين: {a} و{b}', mm_duo: 'ثنائي MegaMatch', mm_ban: '{n} تريد مقارنة MegaMatch معكِ!'
  },
  hi: {
    sh_t_game: 'मैंने {g} में {p} बनाए। हिम्मत है तो हराकर दिखाओ 💜', sh_t_lv: 'MEGAKPOP पर मेरा लेवल: {l}। मुझसे ज़्यादा जानती हो? साबित करो! 💜', sh_t_match: 'मैं {m} से {p}% मेल खाती हूँ। और तुम? 💜',
    sh_t_ch: 'क्या तुम मुझसे बड़ी फ़ैन हो? {g} में {p} हराओ 💜', du_anon: 'एक ARMY', du_banner: '{n} ने {g} में {p} {pts} बनाए। क्या तुम उससे बड़ी फ़ैन हो?', du_banner0: '{n} ने तुम्हें {g} में चुनौती दी। क्या तुम बड़ी फ़ैन हो?',
    du_title: 'फ़ैन द्वंद्व', du_you: 'तुम', du_win: 'तुम {d} से जीतीं! आज तुम बड़ी फ़ैन हो 💜', du_lose: '{n} {d} से जीती। शानदार मुक़ाबला! रीमैच माँगो 💜', du_tie: 'बराबरी! तुम दोनों बराबर की फ़ैन हो 💜',
    du_rematch: 'रीमैच', du_again: 'किसी और दोस्त को चुनौती दो', wk_title: 'हफ़्ते की चुनौती', wk_sub: 'इस हफ़्ते हर ARMY के लिए वही गेम। किसी भी दोस्त से तुलना करो!', wk_best: 'तुम्हारा सर्वश्रेष्ठ: {p}', wk_none: 'इस हफ़्ते अभी नहीं खेला', wk_play: 'खेलो', wk_hist: 'इतिहास', wk_saved: 'हफ़्ते का स्कोर सेव हुआ: {p}',
    lv_0: 'ट्रेनी', lv_1: 'पहली घड़ी की फ़ैन', lv_2: 'पक्की ARMY', lv_3: 'ARMY लेजेंड', lv_line: 'लेवल: {l} · {n}% जानकारी', lv_up: 'लेवल अप! {l}',
    mm_compare: 'दोस्त से तुलना करो', mm_same: 'तुम दोनों {m} से मेल खाती हो! 💜', mm_diff: 'तुम अलग-अलग सदस्यों से मेल खाती हो: {a} और {b}', mm_duo: 'MegaMatch जोड़ी', mm_ban: '{n} तुम्हारे साथ MegaMatch की तुलना करना चाहती है!'
  },
  id: {
    sh_t_game: 'Aku dapat {p} di {g}. Berani kalahkan aku? 💜', sh_t_lv: 'Levelku: {l} di MEGAKPOP. Tahu lebih banyak dariku? Buktikan! 💜', sh_t_match: 'Aku {p}% cocok dengan {m}. Kamu? 💜',
    sh_t_ch: 'Kamu lebih fans dariku? Kalahkan {p} di {g} 💜', du_anon: 'Seorang ARMY', du_banner: '{n} dapat {p} {pts} di {g}. Bisakah kamu jadi fans yang lebih besar?', du_banner0: '{n} menantangmu di {g}. Bisakah kamu jadi fans yang lebih besar?',
    du_title: 'Duel fans', du_you: 'Kamu', du_win: 'Kamu menang selisih {d}! Hari ini kamu fans terbesar 💜', du_lose: '{n} menang selisih {d}. Seru! Minta tanding ulang 💜', du_tie: 'Seri! Kalian sama-sama fans 💜',
    du_rematch: 'Tanding ulang', du_again: 'Tantang teman lain', wk_title: 'Tantangan mingguan', wk_sub: 'Game yang sama untuk semua ARMY minggu ini. Bandingkan dengan teman mana pun!', wk_best: 'Terbaikmu: {p}', wk_none: 'Belum main minggu ini', wk_play: 'Main', wk_hist: 'Riwayat', wk_saved: 'Skor mingguan tersimpan: {p}',
    lv_0: 'Trainee', lv_1: 'Fans sejak awal', lv_2: 'ARMY Sejati', lv_3: 'Legenda ARMY', lv_line: 'Level: {l} · pengetahuan {n}%', lv_up: 'Naik level! {l}',
    mm_compare: 'Bandingkan dengan teman', mm_same: 'Kalian berdua cocok dengan {m}! 💜', mm_diff: 'Kalian cocok dengan member berbeda: {a} dan {b}', mm_duo: 'Duo MegaMatch', mm_ban: '{n} ingin membandingkan MegaMatch denganmu!'
  },
  ja: {
    sh_t_game: '{g}で{p}を出したよ。私に勝てるかな？💜', sh_t_lv: 'MEGAKPOPでのレベルは{l}。私より詳しい？証明してみて！💜', sh_t_match: '{m}との相性は{p}％。あなたは？💜',
    sh_t_ch: '私よりファン？{g}で{p}を超えてみて💜', du_anon: 'あるARMY', du_banner: '{n}が{g}で{p}{pts}を出したよ。あなたはもっとファンになれる？', du_banner0: '{n}が{g}であなたに挑戦！もっとファンになれる？',
    du_title: 'ファン対決', du_you: 'あなた', du_win: '{d}差で勝ち！今日はあなたが一番のファン💜', du_lose: '{n}が{d}差で勝ち。名勝負！リベンジを申し込もう💜', du_tie: '引き分け！同じくらいファンだね💜',
    du_rematch: 'リベンジ', du_again: '別の友だちに挑戦', wk_title: '今週のチャレンジ', wk_sub: '今週はみんな同じゲーム。どの友だちとも比べよう！', wk_best: 'ベスト：{p}', wk_none: '今週はまだ遊んでいません', wk_play: '遊ぶ', wk_hist: '履歴', wk_saved: '今週のスコアを保存：{p}',
    lv_0: 'トレーニー', lv_1: '初期からのファン', lv_2: '生粋のARMY', lv_3: 'ARMYレジェンド', lv_line: 'レベル：{l} · 知識{n}％', lv_up: 'レベルアップ！{l}',
    mm_compare: '友だちと比べる', mm_same: '二人とも{m}と相性ぴったり！💜', mm_diff: '相性のメンバーは別々：{a}と{b}', mm_duo: 'MegaMatchデュオ', mm_ban: '{n}がMegaMatchをあなたと比べたいって！'
  },
  zh: {
    sh_t_game: '我在{g}拿了{p}，敢不敢来超过我？💜', sh_t_lv: '我在MEGAKPOP的等级是{l}。你比我更懂吗？来证明！💜', sh_t_match: '我和{m}的契合度是{p}%。你呢？💜',
    sh_t_ch: '你比我更是粉丝吗？在{g}超过{p}吧💜', du_anon: '一位ARMY', du_banner: '{n}在{g}拿了{p}{pts}。你能当更资深的粉丝吗？', du_banner0: '{n}在{g}向你挑战。你能当更资深的粉丝吗？',
    du_title: '粉丝对决', du_you: '你', du_win: '你赢了{d}！今天你是更资深的粉丝💜', du_lose: '{n}赢了{d}。精彩的对决！去要求再战吧💜', du_tie: '平局！你们一样是铁粉💜',
    du_rematch: '再战', du_again: '挑战另一位朋友', wk_title: '每周挑战', wk_sub: '本周所有ARMY玩同一个游戏。和任何朋友比一比！', wk_best: '你的最佳：{p}', wk_none: '本周还没玩', wk_play: '开玩', wk_hist: '历史', wk_saved: '本周成绩已保存：{p}',
    lv_0: '练习生', lv_1: '初代粉丝', lv_2: '资深ARMY', lv_3: 'ARMY传奇', lv_line: '等级：{l} · 知识{n}%', lv_up: '升级了！{l}',
    mm_compare: '和朋友比一比', mm_same: '你们俩都和{m}最配！💜', mm_diff: '你们配的成员不同：{a}和{b}', mm_duo: 'MegaMatch双人卡', mm_ban: '{n}想和你比较MegaMatch！'
  }
});
