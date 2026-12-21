/**
 * Text-to-Speech Service
 *
 * The Gemini API key does NOT automatically enable Cloud TTS Wavenet voices —
 * that needs a separate billing-enabled project. To avoid blocking every
 * question load with a 403, we skip directly to browser TTS (Web Speech API).
 *
 * The frontend useSpeechSynthesis hook reads clientTTS and speaks it natively.
 * This works offline, requires no API key, and sounds decent on all platforms.
 */

async function synthesizeSpeech(text) {
  // Always use browser TTS — it's free, fast, and works everywhere
  return {
    method:    'browser',
    clientTTS: {
      text,
      settings: { rate: 0.9, pitch: 1.0, volume: 1.0, lang: 'en-US' },
    },
  };
}

module.exports = { synthesizeSpeech };
