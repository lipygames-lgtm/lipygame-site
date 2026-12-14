'use strict';
// Seed: PRNG determinístico para duelos justos (mesma seed = mesma partida). Doc em README_seed.md
const Seed = (() => {
  const hashStr = s => { let h = 1779033703 ^ s.length; for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return (h ^= h >>> 16) >>> 0; }; };
  const mulberry32 = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const clean = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 16);
  function make() {
    let s = ''; const a = new Uint32Array(2);
    try { crypto.getRandomValues(a); } catch (e) { a[0] = Math.random() * 4294967296; a[1] = Math.random() * 4294967296; }
    s = (a[0].toString(36) + a[1].toString(36)).slice(0, 8); return s || 'megakpop';
  }
  // rng(seed, salt): gerador independente por "fluxo" (ex.: 'perguntas', 'opcoes', 'ruido'), assim mudar um fluxo não desloca os outros
  function rng(seed, salt = '') {
    const r = mulberry32(hashStr(clean(seed) + '|' + salt)());
    r.int = n => Math.floor(r() * n);
    r.pick = a => a[Math.floor(r() * a.length)];
    r.shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    r.range = (a, b) => a + r() * (b - a);
    return r;
  }
  // ?desafio=adivinhe&seed=abc123  ->  { game, seed } (ou null)
  function fromURL(loc = (typeof location !== 'undefined' ? location : { search: '' })) {
    try { const p = new URLSearchParams(loc.search); const g = p.get('desafio'), s = clean(p.get('seed')); return g && s ? { game: g, seed: s, from: p.get('de') || '', r: (p.get('r') || '').replace(/[^a-z0-9.]/gi, '').slice(0, 40) } : null; } catch (e) { return null; }
  }
  function url(game, seed, from, r) {
    const base = (typeof location !== 'undefined' ? location.origin + location.pathname : 'https://' + (typeof GAME_URL !== 'undefined' ? GAME_URL : 'lipygame.com'));
    return base + '?desafio=' + encodeURIComponent(game) + '&seed=' + encodeURIComponent(clean(seed)) + (from ? '&de=' + encodeURIComponent(String(from).slice(0, 24)) : '') + (r ? '&r=' + encodeURIComponent(r) : '');
  }
  return { make, rng, fromURL, url, clean, hash: s => hashStr(String(s))() };
})();
