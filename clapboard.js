const screenButton = document.querySelector('button');
const duration = 0.1;
let audio;
let busy = false;

function beep(start) {
  const tone = audio.createOscillator();
  const volume = audio.createGain();
  tone.frequency.value = 1000;
  tone.connect(volume).connect(audio.destination);

  // Short fades prevent clicks at the ends of the sine wave.
  volume.gain.setValueAtTime(0, start);
  volume.gain.linearRampToValueAtTime(0.4, start + 0.003);
  volume.gain.setValueAtTime(0.4, start + duration - 0.003);
  volume.gain.linearRampToValueAtTime(0, start + duration);
  tone.start(start);
  tone.stop(start + duration);
}

function playbackTime() {
  // Estimate which sample is reaching the speakers this frame.
  const stamp = audio.getOutputTimestamp?.();
  if (stamp?.performanceTime > 0) {
    return stamp.contextTime + (performance.now() - stamp.performanceTime) / 1000;
  }
  return audio.currentTime - (audio.outputLatency || 0);
}

screenButton.addEventListener('click', async () => {
  if (busy) return;
  busy = true;
  const clicked = performance.now();
  try {
    // Request media playback so iOS can play the tones in Silent Mode.
    try {
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
    } catch {
      // Keep Web Audio working if the browser rejects the session type.
    }
    audio ??= new AudioContext({ latencyHint: 'interactive' });
    await audio.resume();
    const remaining = 1 - (performance.now() - clicked) / 1000;
    const first = Math.max(audio.currentTime + 0.01, playbackTime() + remaining);
    const starts = [first, first + 0.5, first + 1];
    starts.forEach(beep);

    function draw() {
      const now = playbackTime();
      screenButton.classList.toggle('flash',
        starts.some(start => now >= start && now < start + duration));
      if (now < starts[2] + duration) requestAnimationFrame(draw);
      else busy = false;
    }
    requestAnimationFrame(draw);
  } catch (error) {
    busy = false;
    console.error('Unable to play sync tones', error);
  }
});
