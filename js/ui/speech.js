// Device voices (offline on iPhone). Picks the best UK or US voice: Premium,
// then Enhanced, then the standard one. Apple puts the quality in voiceURI.
export const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
let voices = [];
function load() { voices = supported ? speechSynthesis.getVoices().filter((v) => /^en[-_]/i.test(v.lang)) : []; }
if (supported) { load(); speechSynthesis.addEventListener?.('voiceschanged', load); }

const quality = (v) => { const u = (v.voiceURI || '').toLowerCase(); return u.includes('premium') ? 3 : u.includes('enhanced') ? 2 : /novelty|eloquence/.test(u) ? -1 : 1; };

export function bestVoice(accent) {
  const want = accent === 'uk' ? /en[-_]gb/i : /en[-_]us/i;
  const list = voices.filter((v) => want.test(v.lang) && quality(v) >= 0);
  list.sort((a, b) => quality(b) - quality(a) || (b.localService ? 1 : 0) - (a.localService ? 1 : 0));
  return list[0] || null;
}

export function speak(text, { accent = 'uk', rate = 0.9 } = {}) {
  if (!supported || !text) return false;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const v = bestVoice(accent);
  if (v) u.voice = v;
  u.lang = accent === 'uk' ? 'en-GB' : 'en-US';
  u.rate = rate;
  speechSynthesis.speak(u);
  return true;
}
