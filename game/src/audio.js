// All sound is synthesised with WebAudio: no audio files, no network.
// A gobble, a jump whoosh, pickup chimes, a thud, a fanfare, and a little
// plucky tune that loops while the turkey runs. Created on the first gesture,
// so browsers allow it; silent until then.

const MELODY = [
  // [midi note, beats] — a cheerful farmyard lope in C major.
  [72, 1], [76, 1], [79, 1], [76, 1], [74, 1], [72, 2],
  [74, 1], [76, 1], [77, 1], [76, 1], [74, 1], [72, 2],
  [67, 1], [72, 1], [74, 1], [72, 1], [71, 1], [69, 2],
  [67, 1], [69, 1], [71, 1], [72, 1], [74, 1], [76, 2],
];
const BEAT_SECONDS = 0.21;

function midiToFrequency(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function createAudio() {
  let context = null;
  let muted = false;
  let musicTimer = null;
  let melodyIndex = 0;

  function ensure() {
    if (context) {
      if (context.state === 'suspended') void context.resume();
      return context;
    }
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
    return context;
  }

  function tone({ frequency, endFrequency = null, type = 'sine', seconds = 0.15, volume = 0.2, when = 0 }) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const start = ctx.currentTime + when;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (endFrequency !== null) oscillator.frequency.exponentialRampToValueAtTime(Math.max(endFrequency, 1), start + seconds);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.05);
  }

  function noise({ seconds = 0.2, volume = 0.25, when = 0 }) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const start = ctx.currentTime + when;
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(start);
  }

  function playMelodyNote() {
    if (muted) return;
    const [midi, beats] = MELODY[melodyIndex % MELODY.length];
    melodyIndex += 1;
    tone({ frequency: midiToFrequency(midi), type: 'triangle', seconds: BEAT_SECONDS * beats * 0.9, volume: 0.07 });
    tone({ frequency: midiToFrequency(midi - 24), type: 'sine', seconds: BEAT_SECONDS * beats * 0.9, volume: 0.05 });
    musicTimer = window.setTimeout(playMelodyNote, BEAT_SECONDS * beats * 1000);
  }

  return {
    /** Call from a user gesture so the browser lets audio start. */
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      if (muted && musicTimer !== null) {
        window.clearTimeout(musicTimer);
        musicTimer = null;
      } else if (!muted && musicTimer === null) {
        this.startMusic();
      }
      return muted;
    },
    isMuted() {
      return muted;
    },
    startMusic() {
      if (!ensure() || musicTimer !== null || muted) return;
      melodyIndex = 0;
      playMelodyNote();
    },
    stopMusic() {
      if (musicTimer !== null) {
        window.clearTimeout(musicTimer);
        musicTimer = null;
      }
    },
    click() {
      tone({ frequency: 660, type: 'square', seconds: 0.06, volume: 0.08 });
    },
    jump() {
      tone({ frequency: 300, endFrequency: 720, type: 'sine', seconds: 0.16, volume: 0.16 });
      noise({ seconds: 0.08, volume: 0.05 });
    },
    flap() {
      noise({ seconds: 0.12, volume: 0.08 });
    },
    pickup() {
      tone({ frequency: 880, type: 'triangle', seconds: 0.09, volume: 0.16 });
      tone({ frequency: 1318, type: 'triangle', seconds: 0.14, volume: 0.16, when: 0.07 });
    },
    power() {
      [523, 659, 784, 1046].forEach((frequency, index) => {
        tone({ frequency, type: 'triangle', seconds: 0.12, volume: 0.15, when: index * 0.06 });
      });
    },
    gobble() {
      // A turkey's gobble: four quick descending clucks.
      [520, 440, 380, 300].forEach((frequency, index) => {
        tone({ frequency, endFrequency: frequency * 0.7, type: 'square', seconds: 0.09, volume: 0.12, when: index * 0.09 });
      });
    },
    hit() {
      noise({ seconds: 0.25, volume: 0.3 });
      tone({ frequency: 160, endFrequency: 60, type: 'sawtooth', seconds: 0.25, volume: 0.2 });
    },
    shieldBreak() {
      tone({ frequency: 1200, endFrequency: 300, type: 'square', seconds: 0.2, volume: 0.14 });
      noise({ seconds: 0.15, volume: 0.15 });
    },
    caught() {
      [392, 330, 262, 196].forEach((frequency, index) => {
        tone({ frequency, type: 'sawtooth', seconds: 0.3, volume: 0.14, when: index * 0.22 });
      });
      noise({ seconds: 0.4, volume: 0.12, when: 0.1 });
    },
    escaped() {
      [523, 659, 784, 1046, 1318].forEach((frequency, index) => {
        tone({ frequency, type: 'triangle', seconds: 0.3, volume: 0.16, when: index * 0.11 });
      });
    },
    stage() {
      tone({ frequency: 784, type: 'triangle', seconds: 0.12, volume: 0.12 });
      tone({ frequency: 1046, type: 'triangle', seconds: 0.2, volume: 0.12, when: 0.1 });
    },
  };
}
