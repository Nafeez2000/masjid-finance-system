const assert = require("assert");
const { analyzeText } = require("../lib/detector");

// Too-short input returns a usable error, not a crash.
{
  const r = analyzeText("short");
  assert.ok(r.error, "expected error for too-short input");
}

// A normal-length human-ish paragraph returns a full report shape.
{
  const sample = `
    I went to the store yesterday and honestly it took forever. The line was
    huge, my card got declined the first time, and then I realized I forgot
    the one thing I actually went there for. Classic. Still, the walk home
    was nice — cool air, quiet street, nobody bugging me about deadlines.
  `;
  const r = analyzeText(sample);
  assert.strictEqual(typeof r.score, "number");
  assert.ok(r.score >= 0 && r.score <= 100);
  assert.ok(typeof r.label === "string");
  assert.ok(r.features);
  assert.ok(Array.isArray(r.flaggedSentences));
  assert.ok(typeof r.disclaimer === "string" && r.disclaimer.length > 0);
}

// Text stacked with known AI-tell phrases should score meaningfully higher
// than the plain human sample above.
{
  const aiish = `
    In today's world, it is important to note that technology plays a
    crucial role in society. Furthermore, it is essential to delve into the
    complexities of this rich tapestry. Moreover, this underscores the
    importance of a holistic approach. In conclusion, we must navigate the
    complexities of the ever-evolving landscape and unlock the potential of
    a robust framework.
  `;
  const human = `
    I went to the store yesterday and honestly it took forever. The line was
    huge, my card got declined the first time, and then I realized I forgot
    the one thing I actually went there for. Classic. Still, the walk home
    was nice — cool air, quiet street, nobody bugging me about deadlines.
  `;
  const rAi = analyzeText(aiish);
  const rHuman = analyzeText(human);
  assert.ok(
    rAi.score > rHuman.score,
    `expected phrase-stacked sample (${rAi.score}) to score higher than casual prose (${rHuman.score})`
  );
  assert.ok(rAi.flaggedSentences.length > 0, "expected flagged phrases in the AI-ish sample");
}

console.log("All detector tests passed.");
