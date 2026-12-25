import * as Speech from 'expo-speech';

let enabled = true;
let rate = 0.95;
export const configureVoice = (s) => { enabled = s.voice !== false; rate = s.voiceRate || 0.95; };

// Resolves when speech finishes (or immediately when voice is off / errors).
export function speak(text, { interrupt = false } = {}) {
  if (!enabled || !text) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => resolve();
    try {
      if (interrupt) Speech.stop();
      Speech.speak(text, { language: 'en-US', rate, pitch: 1.0, onDone: done, onStopped: done, onError: done });
    } catch { done(); }
  });
}
export const stopSpeaking = () => { try { Speech.stop(); } catch {} };
