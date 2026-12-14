'use strict';
// ===== textos extras (música + compartilhar) nos 8 idiomas, sem mexer nos i18n/*.json =====
// XT.add({ en:{...}, pt:{...}, ... }) e a função t() global passa a enxergar as chaves.
const NATIVE_RANDOM = Math.random.bind(Math); // Math.random original (os duelos semeiam Math.random durante a partida)
const XT = {
  d: {},
  add(o) { for (const l in o) this.d[l] = Object.assign(this.d[l] || {}, o[l]); },
  has(k) { return (this.d[I18N.lang] && k in this.d[I18N.lang]) || (this.d.en && k in this.d.en); }
};
(function () {
  const baseT = t;
  t = function (k, vars) {
    const dl = XT.d[I18N.lang], en = XT.d.en;
    if (!(I18N.dict && I18N.dict[k] !== undefined) && ((dl && k in dl) || (en && k in en))) {
      let s = (dl && dl[k] !== undefined) ? dl[k] : en[k];
      if (vars) for (const v in vars) s = s.split('{' + v + '}').join(vars[v]);
      return s;
    }
    return baseT(k, vars);
  };
})();

XT.add({
  en: {
    mp_now: 'Now playing', mp_tracks: 'Tracks', mp_play: 'Play', mp_pause: 'Pause', mp_prev: 'Previous', mp_next: 'Next', mp_shuffle: 'Shuffle', mp_repeat: 'Repeat',
    mp_volume: 'Volume', mp_fav: 'Make it my favorite', mp_faved: 'My favorite song', mp_fav_set: 'Favorite song updated 💜', mp_other: 'Other', mp_cover: 'MEGAKPOP · cover',
    mp_open: 'Open player', mp_close: 'Close', mp_tap: 'Tap to play 💜', mp_music: 'Music',
    sh_title: 'Send it to another ARMY 💜', sh_share: 'Share', sh_copy: 'Copy link', sh_challenge: 'Challenge a friend', sh_feed: 'Feed', sh_story: 'Story', sh_download: 'Save image',
    sh_saved: 'Image saved! Post it and paste the text 💜', sh_copied: 'Link copied!', sh_text_copied: 'Text and link copied!', sh_reward: 'ARMY who shares: +{n} ⭐',
    sh_card: 'New card: ARMY who shares!', sh_cardname: 'ARMY who shares', sh_count: 'You shared {n} times', sh_ach: 'Achievement: ARMY Ambassador! +{n} ⭐',
    sh_beat: 'Can you beat it?', sh_fan: 'ARMY {nick}', sh_pts: 'pts', sh_hint: 'Free: your friend plays in the browser, no install.',
    sh_t_game: 'I scored {p} in {g} on MEGAKPOP 💜 can you beat it?', sh_t_dorama: 'I got the ending “{x}” in the dorama {g} 💜 which one will you get?',
    sh_t_card: 'I pulled a {x} photocard on MEGAKPOP 💜 look!', sh_t_id: 'This is my ARMY ID card 💜 make yours!', sh_t_generic: 'Look what I did on MEGAKPOP 💜',
    sh_t_ch: 'I challenge you: beat {p} in {g} on MEGAKPOP 💜',
    ch_banner: 'An ARMY (team {m}) challenged you to beat {p} in {g}!', ch_banner0: 'An ARMY (team {m}) challenged you to play {g}!', ch_accept: 'Accept the challenge',
    ch_win: 'You beat the challenge! {a} vs {p} 🏆', ch_tie: 'Tied with the challenge: {a} vs {p} 💜', ch_lose: 'The challenge was {p}, you got {a}. Try again!', ch_title: 'Challenge'
  },
  pt: {
    mp_now: 'Tocando agora', mp_tracks: 'Faixas', mp_play: 'Tocar', mp_pause: 'Pausar', mp_prev: 'Anterior', mp_next: 'Próxima', mp_shuffle: 'Aleatório', mp_repeat: 'Repetir',
    mp_volume: 'Volume', mp_fav: 'Tornar minha favorita', mp_faved: 'Minha música favorita', mp_fav_set: 'Música favorita atualizada 💜', mp_other: 'Outra', mp_cover: 'MEGAKPOP · cover',
    mp_open: 'Abrir player', mp_close: 'Fechar', mp_tap: 'Toque para tocar 💜', mp_music: 'Música',
    sh_title: 'Mande para outra ARMY 💜', sh_share: 'Compartilhar', sh_copy: 'Copiar link', sh_challenge: 'Desafiar uma amiga', sh_feed: 'Feed', sh_story: 'Story', sh_download: 'Salvar imagem',
    sh_saved: 'Imagem salva! Poste e cole o texto 💜', sh_copied: 'Link copiado!', sh_text_copied: 'Texto e link copiados!', sh_reward: 'ARMY que divide: +{n} ⭐',
    sh_card: 'Card novo: ARMY que divide!', sh_cardname: 'ARMY que divide', sh_count: 'Você compartilhou {n} vezes', sh_ach: 'Conquista: Embaixadora ARMY! +{n} ⭐',
    sh_beat: 'Consegue bater?', sh_fan: 'ARMY {nick}', sh_pts: 'pts', sh_hint: 'Grátis: sua amiga joga no navegador, sem instalar.',
    sh_t_game: 'Fiz {p} em {g} no MEGAKPOP 💜 consegue bater?', sh_t_dorama: 'Peguei o final “{x}” no dorama {g} 💜 qual será o seu?',
    sh_t_card: 'Tirei um fotocard {x} no MEGAKPOP 💜 olha só!', sh_t_id: 'Essa é a minha carteirinha ARMY 💜 faça a sua!', sh_t_generic: 'Olha o que eu fiz no MEGAKPOP 💜',
    sh_t_ch: 'Te desafio: bata {p} em {g} no MEGAKPOP 💜',
    ch_banner: 'Uma ARMY (time {m}) te desafiou a bater {p} em {g}!', ch_banner0: 'Uma ARMY (time {m}) te desafiou a jogar {g}!', ch_accept: 'Aceitar o desafio',
    ch_win: 'Você bateu o desafio! {a} contra {p} 🏆', ch_tie: 'Empatou com o desafio: {a} contra {p} 💜', ch_lose: 'O desafio era {p} e você fez {a}. Tente de novo!', ch_title: 'Desafio'
  },
  es: {
    mp_now: 'Sonando ahora', mp_tracks: 'Pistas', mp_play: 'Reproducir', mp_pause: 'Pausar', mp_prev: 'Anterior', mp_next: 'Siguiente', mp_shuffle: 'Aleatorio', mp_repeat: 'Repetir',
    mp_volume: 'Volumen', mp_fav: 'Hacerla mi favorita', mp_faved: 'Mi canción favorita', mp_fav_set: 'Canción favorita actualizada 💜', mp_other: 'Otra', mp_cover: 'MEGAKPOP · cover',
    mp_open: 'Abrir reproductor', mp_close: 'Cerrar', mp_tap: 'Toca para reproducir 💜', mp_music: 'Música',
    sh_title: 'Mándaselo a otra ARMY 💜', sh_share: 'Compartir', sh_copy: 'Copiar enlace', sh_challenge: 'Retar a una amiga', sh_feed: 'Feed', sh_story: 'Story', sh_download: 'Guardar imagen',
    sh_saved: '¡Imagen guardada! Publícala y pega el texto 💜', sh_copied: '¡Enlace copiado!', sh_text_copied: '¡Texto y enlace copiados!', sh_reward: 'ARMY que comparte: +{n} ⭐',
    sh_card: '¡Carta nueva: ARMY que comparte!', sh_cardname: 'ARMY que comparte', sh_count: 'Has compartido {n} veces', sh_ach: 'Logro: ¡Embajadora ARMY! +{n} ⭐',
    sh_beat: '¿Puedes superarlo?', sh_fan: 'ARMY {nick}', sh_pts: 'pts', sh_hint: 'Gratis: tu amiga juega en el navegador, sin instalar.',
    sh_t_game: 'Hice {p} en {g} en MEGAKPOP 💜 ¿puedes superarlo?', sh_t_dorama: 'Conseguí el final “{x}” en el dorama {g} 💜 ¿cuál será el tuyo?',
    sh_t_card: 'Saqué un fotocard {x} en MEGAKPOP 💜 ¡mira!', sh_t_id: 'Este es mi carnet ARMY 💜 ¡haz el tuyo!', sh_t_generic: 'Mira lo que hice en MEGAKPOP 💜',
    sh_t_ch: 'Te reto: supera {p} en {g} en MEGAKPOP 💜',
    ch_banner: '¡Una ARMY (team {m}) te retó a superar {p} en {g}!', ch_banner0: '¡Una ARMY (team {m}) te retó a jugar {g}!', ch_accept: 'Aceptar el reto',
    ch_win: '¡Superaste el reto! {a} contra {p} 🏆', ch_tie: 'Empataste con el reto: {a} contra {p} 💜', ch_lose: 'El reto era {p} y hiciste {a}. ¡Inténtalo otra vez!', ch_title: 'Reto'
  },
  ar: {
    mp_now: 'قيد التشغيل', mp_tracks: 'المقاطع', mp_play: 'تشغيل', mp_pause: 'إيقاف مؤقت', mp_prev: 'السابق', mp_next: 'التالي', mp_shuffle: 'عشوائي', mp_repeat: 'تكرار',
    mp_volume: 'الصوت', mp_fav: 'اجعلها المفضلة', mp_faved: 'أغنيتي المفضلة', mp_fav_set: 'تم تحديث الأغنية المفضلة 💜', mp_other: 'أخرى', mp_cover: 'MEGAKPOP · كفر',
    mp_open: 'افتح المشغّل', mp_close: 'إغلاق', mp_tap: 'المس للتشغيل 💜', mp_music: 'موسيقى',
    sh_title: 'أرسلها إلى آرمي أخرى 💜', sh_share: 'مشاركة', sh_copy: 'نسخ الرابط', sh_challenge: 'تحدَّ صديقة', sh_feed: 'منشور', sh_story: 'ستوري', sh_download: 'حفظ الصورة',
    sh_saved: 'تم حفظ الصورة! انشرها والصق النص 💜', sh_copied: 'تم نسخ الرابط!', sh_text_copied: 'تم نسخ النص والرابط!', sh_reward: 'آرمي التي تشارك: +{n} ⭐',
    sh_card: 'بطاقة جديدة: آرمي التي تشارك!', sh_cardname: 'آرمي التي تشارك', sh_count: 'شاركتِ {n} مرة', sh_ach: 'إنجاز: سفيرة آرمي! +{n} ⭐',
    sh_beat: 'هل تستطيعين التغلب عليها؟', sh_fan: 'ARMY {nick}', sh_pts: 'نقطة', sh_hint: 'مجانًا: صديقتك تلعب في المتصفح دون تثبيت.',
    sh_t_game: 'حققتُ {p} في {g} على MEGAKPOP 💜 هل تستطيعين التغلب عليّ؟', sh_t_dorama: 'حصلتُ على النهاية «{x}» في الدراما {g} 💜 أي نهاية ستحصلين عليها؟',
    sh_t_card: 'سحبتُ بطاقة {x} على MEGAKPOP 💜 انظري!', sh_t_id: 'هذه بطاقة آرمي الخاصة بي 💜 اصنعي بطاقتك!', sh_t_generic: 'انظري ماذا فعلتُ على MEGAKPOP 💜',
    sh_t_ch: 'أتحداكِ: تجاوزي {p} في {g} على MEGAKPOP 💜',
    ch_banner: 'آرمي (فريق {m}) تتحداكِ لتجاوز {p} في {g}!', ch_banner0: 'آرمي (فريق {m}) تتحداكِ للعب {g}!', ch_accept: 'اقبلي التحدي',
    ch_win: 'تجاوزتِ التحدي! {a} مقابل {p} 🏆', ch_tie: 'تعادلتِ مع التحدي: {a} مقابل {p} 💜', ch_lose: 'كان التحدي {p} وحققتِ {a}. حاولي مجددًا!', ch_title: 'تحدٍّ'
  },
  hi: {
    mp_now: 'अभी चल रहा है', mp_tracks: 'गाने', mp_play: 'चलाएँ', mp_pause: 'रोकें', mp_prev: 'पिछला', mp_next: 'अगला', mp_shuffle: 'शफ़ल', mp_repeat: 'दोहराएँ',
    mp_volume: 'आवाज़', mp_fav: 'इसे अपना पसंदीदा बनाएँ', mp_faved: 'मेरा पसंदीदा गाना', mp_fav_set: 'पसंदीदा गाना बदल गया 💜', mp_other: 'अन्य', mp_cover: 'MEGAKPOP · कवर',
    mp_open: 'प्लेयर खोलें', mp_close: 'बंद करें', mp_tap: 'चलाने के लिए टैप करें 💜', mp_music: 'संगीत',
    sh_title: 'किसी और ARMY को भेजो 💜', sh_share: 'शेयर करें', sh_copy: 'लिंक कॉपी करें', sh_challenge: 'दोस्त को चुनौती दो', sh_feed: 'फ़ीड', sh_story: 'स्टोरी', sh_download: 'इमेज सेव करें',
    sh_saved: 'इमेज सेव हो गई! पोस्ट करो और टेक्स्ट पेस्ट करो 💜', sh_copied: 'लिंक कॉपी हो गया!', sh_text_copied: 'टेक्स्ट और लिंक कॉपी हो गए!', sh_reward: 'शेयर करने वाली ARMY: +{n} ⭐',
    sh_card: 'नया कार्ड: शेयर करने वाली ARMY!', sh_cardname: 'शेयर करने वाली ARMY', sh_count: 'तुमने {n} बार शेयर किया', sh_ach: 'उपलब्धि: ARMY एंबेसडर! +{n} ⭐',
    sh_beat: 'क्या तुम इसे हरा सकती हो?', sh_fan: 'ARMY {nick}', sh_pts: 'अंक', sh_hint: 'मुफ़्त: तुम्हारी दोस्त ब्राउज़र में खेलेगी, कोई इंस्टॉल नहीं।',
    sh_t_game: 'मैंने MEGAKPOP पर {g} में {p} बनाए 💜 क्या तुम हरा सकती हो?', sh_t_dorama: 'मुझे डोरामा {g} में “{x}” एंडिंग मिली 💜 तुम्हें कौन-सी मिलेगी?',
    sh_t_card: 'MEGAKPOP पर मुझे {x} फ़ोटोकार्ड मिला 💜 देखो!', sh_t_id: 'यह मेरा ARMY ID कार्ड है 💜 अपना बनाओ!', sh_t_generic: 'देखो मैंने MEGAKPOP पर क्या किया 💜',
    sh_t_ch: 'चुनौती: MEGAKPOP पर {g} में {p} से ज़्यादा बनाओ 💜',
    ch_banner: 'एक ARMY (टीम {m}) ने तुम्हें {g} में {p} हराने की चुनौती दी है!', ch_banner0: 'एक ARMY (टीम {m}) ने तुम्हें {g} खेलने की चुनौती दी है!', ch_accept: 'चुनौती स्वीकार करो',
    ch_win: 'तुमने चुनौती जीत ली! {a} बनाम {p} 🏆', ch_tie: 'चुनौती के साथ बराबरी: {a} बनाम {p} 💜', ch_lose: 'चुनौती {p} की थी, तुमने {a} बनाए। फिर कोशिश करो!', ch_title: 'चुनौती'
  },
  id: {
    mp_now: 'Sedang diputar', mp_tracks: 'Lagu', mp_play: 'Putar', mp_pause: 'Jeda', mp_prev: 'Sebelumnya', mp_next: 'Berikutnya', mp_shuffle: 'Acak', mp_repeat: 'Ulangi',
    mp_volume: 'Volume', mp_fav: 'Jadikan favoritku', mp_faved: 'Lagu favoritku', mp_fav_set: 'Lagu favorit diperbarui 💜', mp_other: 'Lainnya', mp_cover: 'MEGAKPOP · cover',
    mp_open: 'Buka pemutar', mp_close: 'Tutup', mp_tap: 'Ketuk untuk memutar 💜', mp_music: 'Musik',
    sh_title: 'Kirim ke ARMY lain 💜', sh_share: 'Bagikan', sh_copy: 'Salin tautan', sh_challenge: 'Tantang teman', sh_feed: 'Feed', sh_story: 'Story', sh_download: 'Simpan gambar',
    sh_saved: 'Gambar tersimpan! Posting dan tempel teksnya 💜', sh_copied: 'Tautan disalin!', sh_text_copied: 'Teks dan tautan disalin!', sh_reward: 'ARMY yang berbagi: +{n} ⭐',
    sh_card: 'Kartu baru: ARMY yang berbagi!', sh_cardname: 'ARMY yang berbagi', sh_count: 'Kamu sudah berbagi {n} kali', sh_ach: 'Pencapaian: Duta ARMY! +{n} ⭐',
    sh_beat: 'Bisa kalahkan?', sh_fan: 'ARMY {nick}', sh_pts: 'poin', sh_hint: 'Gratis: temanmu main di browser, tanpa instal.',
    sh_t_game: 'Aku dapat {p} di {g} MEGAKPOP 💜 bisa kalahkan?', sh_t_dorama: 'Aku dapat ending “{x}” di dorama {g} 💜 kamu dapat yang mana?',
    sh_t_card: 'Aku dapat fotokartu {x} di MEGAKPOP 💜 lihat!', sh_t_id: 'Ini kartu ID ARMY-ku 💜 buat punyamu!', sh_t_generic: 'Lihat yang kubuat di MEGAKPOP 💜',
    sh_t_ch: 'Aku tantang: kalahkan {p} di {g} MEGAKPOP 💜',
    ch_banner: 'Seorang ARMY (tim {m}) menantangmu mengalahkan {p} di {g}!', ch_banner0: 'Seorang ARMY (tim {m}) menantangmu bermain {g}!', ch_accept: 'Terima tantangan',
    ch_win: 'Kamu menang tantangan! {a} vs {p} 🏆', ch_tie: 'Seri dengan tantangan: {a} vs {p} 💜', ch_lose: 'Tantangannya {p}, kamu dapat {a}. Coba lagi!', ch_title: 'Tantangan'
  },
  ja: {
    mp_now: '再生中', mp_tracks: '曲リスト', mp_play: '再生', mp_pause: '一時停止', mp_prev: '前へ', mp_next: '次へ', mp_shuffle: 'シャッフル', mp_repeat: 'リピート',
    mp_volume: '音量', mp_fav: 'お気に入りにする', mp_faved: '私のお気に入りの曲', mp_fav_set: 'お気に入りの曲を更新しました💜', mp_other: 'その他', mp_cover: 'MEGAKPOP · カバー',
    mp_open: 'プレーヤーを開く', mp_close: '閉じる', mp_tap: 'タップで再生💜', mp_music: '音楽',
    sh_title: '他のARMYに送ろう💜', sh_share: 'シェア', sh_copy: 'リンクをコピー', sh_challenge: '友だちに挑戦', sh_feed: 'フィード', sh_story: 'ストーリー', sh_download: '画像を保存',
    sh_saved: '画像を保存しました！投稿してテキストを貼ってね💜', sh_copied: 'リンクをコピーしました！', sh_text_copied: 'テキストとリンクをコピーしました！', sh_reward: 'シェアするARMY：+{n} ⭐',
    sh_card: '新カード：シェアするARMY！', sh_cardname: 'シェアするARMY', sh_count: '{n}回シェアしました', sh_ach: '実績：ARMYアンバサダー！ +{n} ⭐',
    sh_beat: '超えられる？', sh_fan: 'ARMY {nick}', sh_pts: '点', sh_hint: '無料：友だちはブラウザですぐ遊べます。',
    sh_t_game: 'MEGAKPOPの{g}で{p}を出したよ💜 超えられる？', sh_t_dorama: 'ドラマ{g}で「{x}」のエンディング💜 あなたはどれになる？',
    sh_t_card: 'MEGAKPOPで{x}のフォトカードをゲット💜 見て！', sh_t_id: '私のARMY IDカード💜 あなたも作ってね！', sh_t_generic: 'MEGAKPOPでこんなの作ったよ💜',
    sh_t_ch: '挑戦状：MEGAKPOPの{g}で{p}を超えてみて💜',
    ch_banner: 'あるARMY（チーム{m}）があなたに挑戦：{g}で{p}を超えて！', ch_banner0: 'あるARMY（チーム{m}）があなたに挑戦：{g}で遊ぼう！', ch_accept: '挑戦を受ける',
    ch_win: '挑戦に勝ちました！{a} 対 {p} 🏆', ch_tie: '挑戦と同点：{a} 対 {p} 💜', ch_lose: '挑戦は{p}、あなたは{a}。もう一度！', ch_title: '挑戦'
  },
  zh: {
    mp_now: '正在播放', mp_tracks: '曲目', mp_play: '播放', mp_pause: '暂停', mp_prev: '上一首', mp_next: '下一首', mp_shuffle: '随机', mp_repeat: '循环',
    mp_volume: '音量', mp_fav: '设为我的最爱', mp_faved: '我最爱的歌', mp_fav_set: '最爱歌曲已更新💜', mp_other: '其他', mp_cover: 'MEGAKPOP · 翻唱',
    mp_open: '打开播放器', mp_close: '关闭', mp_tap: '点击播放💜', mp_music: '音乐',
    sh_title: '发给另一位ARMY💜', sh_share: '分享', sh_copy: '复制链接', sh_challenge: '挑战朋友', sh_feed: '动态', sh_story: '快拍', sh_download: '保存图片',
    sh_saved: '图片已保存！发布并粘贴文字吧💜', sh_copied: '链接已复制！', sh_text_copied: '文字和链接已复制！', sh_reward: '分享的ARMY：+{n} ⭐',
    sh_card: '新卡片：分享的ARMY！', sh_cardname: '分享的ARMY', sh_count: '你已分享{n}次', sh_ach: '成就：ARMY大使！+{n} ⭐',
    sh_beat: '你能超过吗？', sh_fan: 'ARMY {nick}', sh_pts: '分', sh_hint: '免费：朋友直接在浏览器里玩，无需安装。',
    sh_t_game: '我在MEGAKPOP的{g}拿了{p}💜 你能超过吗？', sh_t_dorama: '我在韩剧{g}里拿到结局“{x}”💜 你会是哪一个？',
    sh_t_card: '我在MEGAKPOP抽到了{x}小卡💜 快看！', sh_t_id: '这是我的ARMY身份卡💜 你也来做一张！', sh_t_generic: '看看我在MEGAKPOP做了什么💜',
    sh_t_ch: '挑战你：在MEGAKPOP的{g}超过{p}💜',
    ch_banner: '一位ARMY（{m}队）向你挑战：在{g}超过{p}！', ch_banner0: '一位ARMY（{m}队）向你挑战：来玩{g}！', ch_accept: '接受挑战',
    ch_win: '你赢了挑战！{a} 对 {p} 🏆', ch_tie: '与挑战打平：{a} 对 {p} 💜', ch_lose: '挑战是{p}，你得了{a}。再试一次！', ch_title: '挑战'
  }
});
