/** Life Ledger — the "Ask" bar on Home. It only drives the existing assistant: nothing is sent until you press. */
(function () {
  const CHIPS = [["What is due soon?", "What is due soon and what needs my attention?"], ["This month's money", "Give me this month's finance summary"], ["My net worth", "What is my net worth?"], ["What should I focus on?", "What should I focus on this week to make the biggest impact on my goals?"]];
  function ask(question) {
    const text = String(question || "").trim();
    if (!text) return;
    document.querySelector('.nav-item[data-view="assistant"]')?.click();
    const input = document.getElementById("chatInput"), form = document.getElementById("chatForm");
    if (!input || !form || input.disabled) return;
    input.value = text;
    form.requestSubmit();
    window.scrollTo(0, 0);
  }
  const panel = document.getElementById("askPanel");
  if (!panel) return;
  panel.querySelector(".ask-chips").innerHTML = CHIPS.map(([label, q]) => `<button type="button" class="ask-chip" data-ask="${q.replace(/"/g, "&quot;")}">${label}</button>`).join("");
  panel.addEventListener("click", (e) => { const chip = e.target.closest("[data-ask]"); if (chip) ask(chip.dataset.ask); });
  panel.querySelector("form").addEventListener("submit", (e) => {
    e.preventDefault();
    const box = document.getElementById("askInput");
    ask(box.value);
    box.value = "";
  });
})();
