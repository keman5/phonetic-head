// Shared playback helpers (ported from starter.js/home.js imperative audio).
// One active sound at a time; the playing button gets data-playing="true".
let activeAudio = null;
let playingButton = null;

function clearPlayingButton() {
  if (playingButton) {
    playingButton.removeAttribute('data-playing');
    playingButton = null;
  }
}

function markPlayingButton(button) {
  clearPlayingButton();
  if (button) {
    playingButton = button;
    button.setAttribute('data-playing', 'true');
  }
}

export function stopAudio() {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio = null;
  }
  window.speechSynthesis?.cancel();
  clearPlayingButton();
}

function playLocalAudio(url, prefs, button) {
  stopAudio();
  markPlayingButton(button);
  const audio = new Audio(url);
  audio.preservesPitch = true;
  audio.playbackRate = prefs?.speed === 'slow' ? 0.72 : 1;
  audio.onended = () => { if (activeAudio === audio) clearPlayingButton(); };
  audio.onerror = () => { if (activeAudio === audio) clearPlayingButton(); };
  activeAudio = audio;
  return audio.play().catch(() => clearPlayingButton());
}

export function playPhonemeAudio(id, prefs, button) {
  const folder = prefs?.accent === 'us' ? 'us' : 'female';
  return playLocalAudio(`./assets/audio/${folder}/ipa-${id}.wav`, prefs, button);
}

export function playLetterAudio(letter, prefs, button) {
  const folder = prefs?.accent === 'us' ? 'us' : 'female';
  return playLocalAudio(`./assets/audio/${folder}/letter-${letter}.wav`, prefs, button);
}

export function speakWord(text, prefs, button) {
  stopAudio();
  if (!('speechSynthesis' in window)) return;
  markPlayingButton(button);
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = prefs?.accent === 'us' ? 'en-US' : 'en-GB';
  utter.rate = prefs?.speed === 'slow' ? 0.68 : 0.95;
  utter.onend = clearPlayingButton;
  utter.onerror = clearPlayingButton;
  window.speechSynthesis.speak(utter);
}
