// Next match / workshop dates and contact email links.
(function () {
  // Matches run on the first Saturday, workshops on the fourth.
  const EVENTS = { match: 1, workshop: 4 };

  function nthSaturday(year, month, n) {
    const first = new Date(year, month, 1);
    const offset = (6 - first.getDay() + 7) % 7;
    return new Date(year, month, 1 + offset + 7 * (n - 1));
  }

  function iso(d) {
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }

  function next(n, today) {
    let y = today.getFullYear();
    let m = today.getMonth();
    for (;;) {
      const d = nthSaturday(y, m, n);
      if (d >= today) return d;
      m += 1;
      if (m > 11) { m = 0; y += 1; }
    }
  }

  const box = document.getElementById("next-match");
  if (box) {
    let cancellations = [];
    try { cancellations = JSON.parse(box.dataset.cancellations || "[]") || []; } catch (e) {}
    cancellations = cancellations
      .filter((c) => c && c.date)
      .map((c) => ({ date: String(c.date).slice(0, 10), event: c.event || "match", note: c.note || "",
        movedTo: String(c.moved_to || "").slice(0, 10) }));
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const fmt = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
    const fmtShort = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" });
    const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
    const cancelled = (event, d) => cancellations.find((c) => c.event === event && c.date === iso(d));

    // "Postponed to Saturday, January 16" (or "Moved to", if it's now earlier).
    const movedText = (c) => `${c.movedTo > c.date ? "Postponed" : "Moved"} to ${fmtShort.format(parse(c.movedTo))}`;

    // The next date an event is really on: a regular Saturday that isn't
    // cancelled, or a rescheduled date if that comes first.
    function nextOn(event, n) {
      let d = next(n, today);
      while (cancelled(event, d)) d = next(n, new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1));
      for (const c of cancellations) {
        if (c.event !== event || !c.movedTo || c.movedTo < iso(today)) continue;
        const moved = parse(c.movedTo);
        if (moved < d && !cancelled(event, moved)) d = moved;
      }
      return d;
    }

    // Every cancellation still ahead, in red at the top of the box, so people
    // see it as soon as it's posted. It drops off by itself once the day passes
    // (for a rescheduled event, once both days have passed).
    const list = box.querySelector("[data-alerts]");
    const lastDay = (c) => (c.movedTo > c.date ? c.movedTo : c.date);
    const ahead = cancellations.filter((c) => lastDay(c) >= iso(today)).sort((a, b) => a.date.localeCompare(b.date));
    if (list && ahead.length) {
      for (const c of ahead) {
        const li = document.createElement("li");
        const strong = document.createElement("strong");
        strong.textContent = `${c.event === "workshop" ? "Workshop" : "Match"}, ${fmtShort.format(parse(c.date))}:`;
        // "Cancelled" is the editor's default note, so skip it for a moved date.
        const extra = c.note && c.note !== "Cancelled" ? `. ${c.note}` : "";
        li.append(strong, ` ${c.movedTo ? movedText(c) + extra : c.note || "Cancelled"}`);
        list.append(li);
      }
      list.hidden = false;
    }

    for (const [event, n] of Object.entries(EVENTS)) {
      const dateEl = box.querySelector(`[data-next="${event}"]`);
      const noteEl = box.querySelector(`[data-note="${event}"]`);
      if (!dateEl) continue;
      const d = next(n, today);
      const on = nextOn(event, n);
      const c = cancelled(event, d);
      if (c && d < on && noteEl) {
        // Cross out the cancelled date and give the next one that's on.
        dateEl.textContent = fmt.format(d);
        dateEl.classList.add("cancelled");
        noteEl.textContent = c.movedTo === iso(on)
          ? movedText(c)
          : `Cancelled. Next ${event}: ${fmt.format(on)}`;
        noteEl.hidden = false;
      } else {
        dateEl.textContent = fmt.format(on);
      }
    }
  }

  for (const a of document.querySelectorAll("a.email[data-u]")) {
    const addr = `${a.dataset.u}@${a.dataset.d}`;
    a.href = `mailto:${addr}`;
    a.title = addr;
  }
})();
