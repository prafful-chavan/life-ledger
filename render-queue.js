/**
 * Life Ledger — draws the open screen first and the hidden ones just after (pure; the timer is passed in).
 *
 * A job is { view, draw }: the one screen it draws into, and the function that draws it.
 *   queue.render(jobs, openView)  draws the open screen's jobs now, in order, and keeps the rest for later
 *   queue.flush(view)             draws what is still waiting for a screen that is about to be shown
 * A new render replaces whatever was waiting. One failing job is reported and does not stop the others.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.LifeLedgerRenderQueue = factory();
})(typeof self !== "undefined" ? self : this, function () {
  function create({ defer, onError = () => {} }) {
    let waiting = [], booked = false;
    const run = (job) => { try { job.draw(); } catch (e) { onError(e, job.view); } };
    const book = () => { if (!booked && waiting.length) { booked = true; defer(step); } };
    function step() {   // one hidden job per turn, so a tap is never stuck behind all of them
      booked = false;
      const job = waiting.shift();
      if (job) run(job);
      book();
    }
    return {
      render(jobs, openView) {
        waiting = jobs.filter((j) => j.view !== openView);
        jobs.filter((j) => j.view === openView).forEach(run);
        book();
      },
      flush(view) {
        const due = waiting.filter((j) => j.view === view);
        waiting = waiting.filter((j) => j.view !== view);
        due.forEach(run);
      },
      pending: () => waiting.length,
    };
  }
  return { create };
});
