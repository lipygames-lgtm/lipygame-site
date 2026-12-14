// Dados do universo BTS — tudo conferido em pesquisa\BTS-grupo-e-ARMY.md
'use strict';
const MEMBERS = [
  { id: 'rm', name: 'RM', real: 'Kim Namjoon', bday: '12/09', year: 1994, bt21: 'KOYA', color: '#8955F7', color2: '#C4A8FF' },
  { id: 'jin', name: 'Jin', real: 'Kim Seokjin', bday: '04/12', year: 1992, bt21: 'RJ', color: '#FF85C5', color2: '#FFD1E8' },
  { id: 'suga', name: 'SUGA', real: 'Min Yoongi', bday: '09/03', year: 1993, bt21: 'SHOOKY', color: '#6B7FD7', color2: '#B9C4FF' },
  { id: 'j-hope', name: 'j-hope', real: 'Jung Hoseok', bday: '18/02', year: 1994, bt21: 'MANG', color: '#FFB800', color2: '#FFE58A' },
  { id: 'jimin', name: 'Jimin', real: 'Park Jimin', bday: '13/10', year: 1995, bt21: 'CHIMMY', color: '#FF4FA3', color2: '#FFB3D6' },
  { id: 'v', name: 'V', real: 'Kim Taehyung', bday: '30/12', year: 1995, bt21: 'TATA', color: '#2EC4B6', color2: '#A7F0E9' },
  { id: 'jung-kook', name: 'Jung Kook', real: 'Jeon Jungkook', bday: '01/09', year: 1997, bt21: 'COOKY', color: '#FF5A36', color2: '#FFC0B0' }
];
const MEMBER_BY_NAME = {};
MEMBERS.forEach(m => { MEMBER_BY_NAME[m.name.toLowerCase()] = m; MEMBER_BY_NAME[m.id] = m; });

const EXPRESSIONS = ['feliz', 'gargalhando', 'envergonhado', 'surpreso', 'pensativo', 'confiante', 'emocionado', 'sonolento', 'preocupado', 'brincalhao', 'tranquilo', 'comemorando'];
const EXPR_EMOJI = { feliz: '😊', gargalhando: '😆', envergonhado: '😳', surpreso: '😮', pensativo: '🤔', confiante: '😎', emocionado: '🥹', sonolento: '😴', preocupado: '😟', brincalhao: '😜', tranquilo: '😌', comemorando: '🥳' };

// Eras (tabela da seção 6)
const ERAS = [
  { id: 'debut', name: '2 Cool 4 Skool', year: 2013, color: '#3a3a3a', singles: ['No More Dream', 'We Are Bulletproof Pt.2', 'N.O'] },
  { id: 'sla', name: 'Skool Luv Affair', year: 2014, color: '#d94848', singles: ['Boy In Luv', 'Just One Day', 'Danger'] },
  { id: 'hyyh', name: 'HYYH', year: 2015, color: '#ff9ec7', singles: ['I NEED U', 'Dope', 'RUN'] },
  { id: 'wings', name: 'WINGS', year: 2016, color: '#6d4c8f', singles: ['FIRE', 'Save ME', 'Blood Sweat & Tears'] },
  { id: 'ly', name: 'Love Yourself', year: 2017, color: '#ff6fb1', singles: ['Spring Day', 'Not Today', 'DNA', 'MIC Drop Remix', 'FAKE LOVE', 'IDOL', 'Euphoria'] },
  { id: 'mots', name: 'Map of the Soul', year: 2019, color: '#ff4fa3', singles: ['Boy With Luv', 'Make It Right', 'ON', 'Black Swan'] },
  { id: 'be', name: 'Dynamite / BE', year: 2020, color: '#ffb800', singles: ['Dynamite', 'Life Goes On'] },
  { id: 'butter', name: 'Butter', year: 2021, color: '#ffe500', singles: ['Butter', 'Permission to Dance'] },
  { id: 'proof', name: 'Proof', year: 2022, color: '#8a8a8a', singles: ['Yet To Come'] },
  { id: 'arirang', name: 'ARIRANG', year: 2026, color: '#2b6cff', singles: ['SWIM', 'Hooligan', 'Normal'] }
];

// Vídeos oficiais (seção 11). y = ano; era = id da era.
const TRACKS = [
  { t: 'No More Dream', id: 'rBG5L7UsUxA', y: 2013, era: 'debut' },
  { t: 'We Are Bulletproof Pt.2', id: 'lE9lkSdtZeQ', y: 2013, era: 'debut' },
  { t: 'N.O', id: 'r5GaAEHvHj0', y: 2013, era: 'debut' },
  { t: 'Boy In Luv', id: 'LHHjp3IMjMk', y: 2014, era: 'sla' },
  { t: 'Just One Day', id: 'dzAwJW107nk', y: 2014, era: 'sla' },
  { t: 'Danger', id: '43r6lXilbcQ', y: 2014, era: 'sla' },
  { t: 'I NEED U', id: 'jjskoRh8GTE', y: 2015, era: 'hyyh' },
  { t: 'Dope', id: 'H8lYMWZD5P8', y: 2015, era: 'hyyh' },
  { t: 'RUN', id: 'wKysONrSmew', y: 2015, era: 'hyyh' },
  { t: 'FIRE', id: '4ujQOR2DMFM', y: 2016, era: 'wings' },
  { t: 'Save ME', id: 'GZjt_sA2eso', y: 2016, era: 'wings' },
  { t: 'Blood Sweat & Tears', id: 'hmE9f-TEutc', y: 2016, era: 'wings' },
  { t: 'Spring Day', id: 'xEeFrLSkMm8', y: 2017, era: 'ly' },
  { t: 'Not Today', id: '9DwzBICPhdM', y: 2017, era: 'ly' },
  { t: 'DNA', id: 'MBdVXkSdhwU', y: 2017, era: 'ly' },
  { t: 'MIC Drop (Steve Aoki Remix)', id: 'kTlv5_Bs8aw', y: 2017, era: 'ly' },
  { t: 'FAKE LOVE', id: '7C2z4GqqS5E', y: 2018, era: 'ly' },
  { t: 'IDOL', id: 'pBuZEGYXA6E', y: 2018, era: 'ly' },
  { t: 'Euphoria', id: 'kX0vO4vlJuU', y: 2018, era: 'ly' },
  { t: 'Boy With Luv', id: 'XsX3ATc3FbA', y: 2019, era: 'mots' },
  { t: 'Make It Right', id: 'eXBu09fwe3I', y: 2019, era: 'mots' },
  { t: 'ON', id: 'mPVDGOVjRQ0', y: 2020, era: 'mots' },
  { t: 'Black Swan', id: '0lapF4DQPKQ', y: 2020, era: 'mots' },
  { t: 'Dynamite', id: 'gdZLi9oWNZg', y: 2020, era: 'be' },
  { t: 'Life Goes On', id: '-5q5mZbe3V8', y: 2020, era: 'be' },
  { t: 'Butter', id: 'WMweEpGlu_U', y: 2021, era: 'butter' },
  { t: 'Permission to Dance', id: 'CuklIb9d3fI', y: 2021, era: 'butter' },
  { t: 'Yet To Come', id: 'kXpOEzNZ8hQ', y: 2022, era: 'proof' },
  { t: 'SWIM', id: 'b4iVv91Z6lY', y: 2026, era: 'arirang' },
  { t: 'Hooligan', id: 'diBO0gMuTXo', y: 2026, era: 'arirang' },
  { t: '2.0', id: '_gyultVTesk', y: 2026, era: 'arirang' }
];
// Vídeos especiais pedidos (bastidores/performances) — tocam na jukebox do quarto e no hub
const SPECIAL_VIDEOS = [
  { t: 'Butter (Special Performance)', id: 'DbXMjAYSa68' },
  { t: 'Savage Love (BTS Remix)', id: 'qvu4nPMyl3U' },
  { t: 'BANGTAN BOMB Go Go (Halloween ver.)', id: 'Fl54gG0B8I0' },
  { t: 'Burn the Stage Ep1', id: 'j6zWwAoEi_w' },
  { t: 'Jung Kook · Seven (Performance)', id: '1QYBiNRu1ok' }
];
const FAV_SONGS = ['Seven (Jung Kook)', 'Butter', 'FAKE LOVE', 'Savage Love', "I'd do it all (Burn the Stage)", 'No More Dream', 'GO GO']; // = faixas do player (js/music.js)

// Datas especiais
const SPECIAL_DATES = [
  { dm: '13/06', key: 'date_debut' },
  { dm: '09/07', key: 'date_army' }
].concat(MEMBERS.map(m => ({ dm: m.bday, key: 'date_bday', member: m.id })));

// Fotocards: 7 membros x 10 eras = 70 cartas + 7 cartas de grupo
const RARITIES = ['comum', 'rara', 'epica', 'lendaria'];
const CARDS = (() => {
  const out = [];
  ERAS.forEach((e, ei) => {
    MEMBERS.forEach((m, mi) => {
      const h = (ei * 7 + mi * 13 + 5) % 20;
      const r = h === 0 ? 3 : h < 3 ? 2 : h < 8 ? 1 : 0;
      out.push({ id: e.id + '-' + m.id, m: m.id, era: e.id, r });
    });
    if (ei % 3 === 0 || e.id === 'arirang') out.push({ id: e.id + '-ot7', m: 'ot7', era: e.id, r: 3 });
  });
  return out;
})();

// Itens do quarto (ganhos jogando)
const ROOM_ITEMS = [
  { id: 'bomb', ico: '💜', unlock: 0 }, { id: 'poster', ico: '🖼️', unlock: 0 },
  { id: 'plush', ico: '🧸', unlock: 1 }, { id: 'neon', ico: '✨', unlock: 2 },
  { id: 'vinyl', ico: '💿', unlock: 3 }, { id: 'plant', ico: '🪴', unlock: 4 },
  { id: 'lamp', ico: '🏮', unlock: 5 }, { id: 'balloon', ico: '🎈', unlock: 6 },
  { id: 'cake', ico: '🎂', unlock: 8 }, { id: 'mic', ico: '🎤', unlock: 10 },
  { id: 'crown', ico: '👑', unlock: 12 }, { id: 'star', ico: '🌟', unlock: 15 }
];

// IDs do YouTube para as faixas favoritas (inclui solos conferidos nas reservas §11)
const SONG_ID = Object.assign(Object.fromEntries(TRACKS.map(x => [x.t, x.id])), {
  'Seven (Jung Kook)': 'QU9c0053UAU', 'Savage Love (BTS Remix)': 'qvu4nPMyl3U', 'Take Two': 'owjVpYCmwcg',
  'Like Crazy (Jimin)': 'nOI67IDlNMQ', 'Love Me Again (V)': 'HYzyRHAHJl8', 'Wild Flower (RM)': 'u18be_kRmC0',
  'Haegeum (Agust D)': 'iy9qZR_OGa0', 'Arson (j-hope)': 'QmpTkkaKYSU', 'The Astronaut (Jin)': 'c6ASQOwKkhk',
  '3D (Jung Kook)': 'mHNCM-YALSA', 'Standing Next to You (Jung Kook)': 'UNo0TG9LwwI', 'Spring Day': 'xEeFrLSkMm8'
});
// Cenários dos doramas (estilo visual novel): palavra-chave do campo "cenario" -> arquivo em img/cenarios/
const SCENE_MAP = [
  [/camarim/i, 'camarim', '#5a2a6e', '🪞'], [/van|estacionamento/i, 'van', '#22314f', '🚐'],
  [/est[uú]dio|produ[cç][aã]o|edi[cç][aã]o|t[eé]cnica/i, 'estudio', '#1f3b4d', '🎛️'], [/galeria/i, 'galeria', '#4d3b1f', '🖼️'],
  [/catering|cozinha|refeit/i, 'refeitorio', '#5e3a1a', '🍜'], [/terra[cç]o/i, 'terraco', '#1d2a5e', '🌙'],
  [/coxia|palco|show|torre|ensaio/i, 'palco', '#3b0f6e', '🎤'], [/.*/, 'corredor', '#2b2140', '🚪']
];
