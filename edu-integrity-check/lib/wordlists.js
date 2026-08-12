// Phrases and patterns commonly over-represented in AI-generated text.
// Sourced from published stylometric analyses of LLM outputs (not a proof of AI origin on their own).
const AI_TELL_PHRASES = [
  "delve into", "delving into", "in today's world", "in today's society",
  "it is important to note", "it's important to note", "it is worth noting",
  "in the realm of", "navigate the complexities", "navigate the complexity",
  "plays a crucial role", "plays a vital role", "plays a significant role",
  "underscores the importance", "underscores the need",
  "a testament to", "stands as a testament",
  "rich tapestry", "tapestry of",
  "boasts a", "boasts an",
  "in conclusion,", "in summary,", "to summarize,", "overall,",
  "furthermore,", "moreover,", "additionally,",
  "as an ai language model", "as a large language model",
  "i cannot provide", "i don't have access to real-time",
  "it's essential to", "it is essential to",
  "unlock the potential", "unleash the potential",
  "in the ever-evolving", "in an increasingly",
  "foster a deeper understanding", "foster collaboration",
  "at the end of the day",
  "when it comes to",
  "on the other hand,",
  "shed light on",
  "pave the way",
  "cutting-edge",
  "game-changer", "game changer",
  "holistic approach",
  "seamlessly integrate",
  "robust framework",
  "myriad of",
  "plethora of",
  "not only... but also",
  "it's crucial to",
  "in essence,",
];

// Common transition/hedge words checked as whole-word matches (case-insensitive).
const AI_TELL_WORDS = [
  "furthermore", "moreover", "additionally", "notably", "importantly",
  "consequently", "nonetheless", "nevertheless", "arguably", "ultimately",
];

module.exports = { AI_TELL_PHRASES, AI_TELL_WORDS };
