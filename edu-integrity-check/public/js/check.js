const btn = document.getElementById("analyzeBtn");
const input = document.getElementById("input");
const statusEl = document.getElementById("status");
const resultEl = document.getElementById("result");

function labelClass(score) {
  if (score < 30) return "label-good";
  if (score < 60) return "label-warn";
  return "label-bad";
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function render(data) {
  const cls = labelClass(data.score);
  const featureRows = Object.entries(data.features)
    .map(([k, v]) => `<tr><td>${escapeHtml(k)}</td><td>${escapeHtml(String(v))}</td></tr>`)
    .join("");

  const flagged = data.flaggedSentences.length
    ? data.flaggedSentences
        .map(
          (f) =>
            `<div class="flagged-sentence"><span class="tag">matched: ${escapeHtml(f.matched.join(", "))}</span>${escapeHtml(f.sentence)}</div>`
        )
        .join("")
    : `<p style="color: var(--muted)">No common AI-tell phrases matched.</p>`;

  resultEl.innerHTML = `
    <div class="disclaimer">${escapeHtml(data.disclaimer)}</div>
    <div class="score-row">
      <div class="score-circle ${cls}">${data.score}</div>
      <div>
        <div style="font-size:1.2rem; font-weight:600;" class="${cls}">${escapeHtml(data.label)}</div>
        <div style="color: var(--muted)">${data.wordCount} words · ${data.sentenceCount} sentences</div>
      </div>
    </div>

    <h3>Signal breakdown</h3>
    <table class="features-table">
      <thead><tr><th>Feature</th><th>Value</th></tr></thead>
      <tbody>${featureRows}</tbody>
    </table>

    <h3 style="margin-top: 24px;">Flagged phrasing</h3>
    ${flagged}
  `;
  resultEl.style.display = "block";
}

btn.addEventListener("click", async () => {
  const text = input.value;
  if (!text.trim()) {
    statusEl.textContent = "Paste some text first.";
    return;
  }
  statusEl.textContent = "Analyzing...";
  btn.disabled = true;
  try {
    const res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    const data = await res.json();
    if (!res.ok) {
      statusEl.textContent = data.error || "Something went wrong.";
      return;
    }
    statusEl.textContent = "";
    render(data);
  } catch (e) {
    statusEl.textContent = "Network error — is the server running?";
  } finally {
    btn.disabled = false;
  }
});
