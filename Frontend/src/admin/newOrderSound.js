let audio;

/** Browsers only allow sound after a click, so call this from the "Sound" button. */
export function allowSound() {
  audio ??= new AudioContext();
  return audio.resume();
}

/** Three rising notes. */
export function playNewOrderSound() {
  if (!audio) return;
  [523, 659, 784].forEach((frequency, i) => {
    const start = audio.currentTime + i * 0.18;
    const note = audio.createOscillator();
    const volume = audio.createGain();
    note.frequency.value = frequency;
    volume.gain.setValueAtTime(0.4, start);
    volume.gain.exponentialRampToValueAtTime(0.001, start + 0.5);
    note.connect(volume).connect(audio.destination);
    note.start(start);
    note.stop(start + 0.5);
  });
}
