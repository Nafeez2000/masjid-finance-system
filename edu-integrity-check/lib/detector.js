const { AI_TELL_PHRASES, AI_TELL_WORDS } = require("./wordlists");

// --- helpers -----------------------------------------------------------

function splitSentences(text) {
  return text
    .replace(/\s+/g, " ")
    .trim()
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"'])/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function tokenizeWords(text) {
  const m = text.toLowerCase().match(/[a-z0-9']+/g);
  return m || [];
}

function mean(arr) {
  if (!arr.length) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function stddev(arr) {
  if (arr.length < 2) return 0;
  const m = mean(arr);
  const variance = mean(arr.map((x) => (x - m) ** 2));
  return Math.sqrt(variance);
}

function clamp(x, lo, hi) {
  return Math.max(lo, Math.min(hi, x));
}

// Segmented type-token ratio: average vocabulary-diversity across fixed-size
// word chunks, which is far more stable across document lengths than a raw TTR.
function segmentedTTR(words, chunkSize = 50) {
  if (words.length < chunkSize) {
    const unique = new Set(words).size;
    return words.length ? unique / words.length : 0;
  }
  const ratios = [];
  for (let i = 0; i + chunkSize <= words.length; i += chunkSize) {
    const chunk = words.slice(i, i + chunkSize);
    ratios.push(new Set(chunk).size / chunkSize);
  }
  return mean(ratios);
}

function countPhraseHits(lowerText) {
  const hits = [];
  for (const phrase of AI_TELL_PHRASES) {
    let idx = lowerText.indexOf(phrase);
    while (idx !== -1) {
      hits.push(phrase);
      idx = lowerText.indexOf(phrase, idx + phrase.length);
    }
  }
  return hits;
}

function countWordHits(words) {
  const set = new Set(AI_TELL_WORDS);
  return words.filter((w) => set.has(w)).length;
}

function repeatedTrigramRatio(words) {
  if (words.length < 6) return 0;
  const trigrams = new Map();
  for (let i = 0; i + 3 <= words.length; i++) {
    const key = words.slice(i, i + 3).join(" ");
    trigrams.set(key, (trigrams.get(key) || 0) + 1);
  }
  const total = trigrams.size;
  const repeated = [...trigrams.values()].filter((c) => c > 1).length;
  return total ? repeated / total : 0;
}

// --- scoring -------------------------------------------------------------

// Every sub-score is normalized to 0-1, where 1 pushes toward "AI-like".
function analyzeText(rawText) {
  const text = (rawText || "").trim();
  if (text.length < 40) {
    return {
      error: "Text is too short to analyze reliably (minimum ~40 characters).",
    };
  }

  const sentences = splitSentences(text);
  const words = tokenizeWords(text);
  const lowerText = text.toLowerCase();

  const sentenceLengths = sentences.map((s) => tokenizeWords(s).length).filter((n) => n > 0);
  const avgSentenceLen = mean(sentenceLengths);
  const sdSentenceLen = stddev(sentenceLengths);
  // Burstiness: humans vary sentence length more. Normalize stddev/mean (coefficient
  // of variation) against a typical human range (~0.35-0.75) seen in prose corpora.
  const burstinessRaw = avgSentenceLen ? sdSentenceLen / avgSentenceLen : 0;
  const burstinessScore = 1 - clamp((burstinessRaw - 0.2) / (0.8 - 0.2), 0, 1);

  const ttr = segmentedTTR(words);
  // Typical human segmented TTR for ~50-word chunks sits roughly 0.55-0.75.
  // Lower diversity (more repeated/common words) nudges toward "AI-like".
  const ttrScore = 1 - clamp((ttr - 0.45) / (0.75 - 0.45), 0, 1);

  const phraseHits = countPhraseHits(lowerText);
  const wordHits = countWordHits(words);
  const perHundredWords = words.length ? ((phraseHits.length + wordHits) / words.length) * 100 : 0;
  const phraseScore = clamp(perHundredWords / 3, 0, 1); // 3+ hits per 100 words = saturated

  const emDashCount = (text.match(/—|--/g) || []).length;
  const emDashPerHundred = words.length ? (emDashCount / words.length) * 100 : 0;
  const emDashScore = clamp(emDashPerHundred / 1.5, 0, 1);

  const repetition = repeatedTrigramRatio(words);
  const repetitionScore = clamp(repetition / 0.15, 0, 1);

  const weights = {
    burstiness: 0.28,
    ttr: 0.22,
    phrase: 0.28,
    emDash: 0.1,
    repetition: 0.12,
  };

  const composite =
    burstinessScore * weights.burstiness +
    ttrScore * weights.ttr +
    phraseScore * weights.phrase +
    emDashScore * weights.emDash +
    repetitionScore * weights.repetition;

  const score = Math.round(clamp(composite, 0, 1) * 100);

  let label;
  if (score < 30) label = "Likely human-written";
  else if (score < 60) label = "Mixed / inconclusive";
  else if (score < 80) label = "Likely AI-assisted";
  else label = "Strongly suggests AI generation";

  // Flag sentences containing an AI-tell phrase, for the report UI.
  const flagged = sentences
    .map((s, i) => {
      const sl = s.toLowerCase();
      const matched = AI_TELL_PHRASES.filter((p) => sl.includes(p));
      return matched.length ? { index: i, sentence: s, matched } : null;
    })
    .filter(Boolean);

  return {
    score,
    label,
    wordCount: words.length,
    sentenceCount: sentences.length,
    features: {
      avgSentenceLength: Math.round(avgSentenceLen * 10) / 10,
      sentenceLengthVariation: Math.round(burstinessRaw * 100) / 100,
      vocabularyDiversity: Math.round(ttr * 100) / 100,
      aiPhraseHitsPer100Words: Math.round(perHundredWords * 10) / 10,
      emDashPer100Words: Math.round(emDashPerHundred * 10) / 10,
      repeatedPhraseRatio: Math.round(repetition * 100) / 100,
    },
    flaggedSentences: flagged.slice(0, 25),
    disclaimer:
      "This is a statistical/heuristic indicator, not proof of authorship. " +
      "AI detectors — including commercial ones — produce false positives, especially for " +
      "non-native English writers, neurodivergent writers, and formulaic academic prose. " +
      "Treat this score as one input for a conversation with the student, never as a standalone verdict.",
  };
}

module.exports = { analyzeText, splitSentences, tokenizeWords };
