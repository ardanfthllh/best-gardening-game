// Tiny sound effects, synthesized with WebAudio — no audio files, no
// network. A soft pluck for planting, a splashy noise for watering, a bright
// chime for harvest, a low buzz for pests and a little fanfare for the win.

/** Build the sound player; it stays silent until the first user gesture. */
export function createAudio() {
  let context = null;
  let muted = false;

  /** Lazily create the audio context on first use (browsers need a gesture). */
  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  /** Play one short oscillator note: frequency, length and wave shape. */
  function tone(frequency, seconds, type, volume, when = 0) {
    const audio = ensure();
    if (!audio || muted) return;
    const start = audio.currentTime + when;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.02);
  }

  /** A short filtered-noise splash for the watering can. */
  function splash() {
    const audio = ensure();
    if (!audio || muted) return;
    const length = Math.floor(audio.sampleRate * 0.18);
    const buffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) {
      data[index] = (Math.random() * 2 - 1) * (1 - index / length);
    }
    const source = audio.createBufferSource();
    source.buffer = buffer;
    const filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1200;
    const gain = audio.createGain();
    gain.gain.value = 0.25;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);
    source.start();
  }

  const sounds = {
    plant() {
      tone(520, 0.12, 'sine', 0.2);
      tone(780, 0.14, 'sine', 0.15, 0.07);
    },
    select() {
      tone(700, 0.06, 'sine', 0.12);
    },
    water() {
      splash();
    },
    till() {
      tone(180, 0.1, 'triangle', 0.2);
      tone(140, 0.12, 'triangle', 0.15, 0.06);
    },
    harvest() {
      tone(660, 0.1, 'sine', 0.2);
      tone(880, 0.12, 'sine', 0.2, 0.08);
      tone(1320, 0.16, 'sine', 0.15, 0.16);
    },
    coin() {
      tone(990, 0.09, 'square', 0.08);
      tone(1320, 0.14, 'square', 0.08, 0.08);
    },
    pest() {
      tone(140, 0.25, 'sawtooth', 0.12);
    },
    spray() {
      tone(300, 0.08, 'sawtooth', 0.08);
      tone(420, 0.1, 'sawtooth', 0.08, 0.06);
    },
    day() {
      tone(440, 0.12, 'sine', 0.15);
      tone(554, 0.12, 'sine', 0.15, 0.1);
    },
    win() {
      [523, 659, 784, 1047].forEach((frequency, index) => {
        tone(frequency, 0.22, 'sine', 0.2, index * 0.12);
      });
    },
    lose() {
      [392, 330, 262].forEach((frequency, index) => {
        tone(frequency, 0.25, 'triangle', 0.15, index * 0.15);
      });
    },
  };

  return {
    play(name) {
      if (sounds[name]) sounds[name]();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
  };
}
