/** Life Ledger — the "Ask" bar on Home: answers from your own figures right there; the AI assistant only when you press "Ask the AI". */
(function () {
  const CHIPS = [["Due soon", "due"], ["Spending", "spending"], ["Net worth", "networth"], ["Investments", "invest"], ["Goals", "goals"], ["Health", "health"]];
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
  const out = document.getElementById("askAnswer"), A = window.LifeLedgerAsk;
  function show(question, key) {
    const text = String(question || "").trim();
    if (!text) return;
    const topic = key || A.intent(text);
    out.innerHTML = A.html(topic ? A.answer(topic, window.LifeLedgerAskData()) : null, text);
    out.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  panel.querySelector(".ask-chips").innerHTML = CHIPS.map(([label, key]) => `<button type="button" class="ask-chip" data-ask="${key}">${label}</button>`).join("");
  panel.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.ask) show(b.textContent, b.dataset.ask);
    else if (b.dataset.ai) ask(b.dataset.ai);
    else if (b.hasAttribute("data-close")) out.innerHTML = "";
    else if (b.dataset.open) {
      const [view, tab] = b.dataset.open.split(":");
      document.querySelector(`.nav-item[data-view="${view}"]`)?.click();
      if (tab) document.querySelector(`#${view} [data-finance-tab="${tab}"]`)?.click();
      window.scrollTo(0, 0);
    }
  });
  panel.querySelector("form").addEventListener("submit", (e) => {
    e.preventDefault();
    const box = document.getElementById("askInput");
    show(box.value);
    box.value = "";
    box.blur();
  });
})();
