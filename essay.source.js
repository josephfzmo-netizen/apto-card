/*
 * apto essay grader and essay helper for the study card. ChatGPT writes only data; this file draws it.
 *   globalThis.__aptoEssay = { grade(el, data, api), essay(el, data, api) }
 * It uses the card's --ap-* colours and api.send(text), and nothing else from the card. All text is set as text, never as HTML.
 */
(() => {
  const D = document, W = window;
  const memory = W.__aptoEssayMemory || (W.__aptoEssayMemory = {});

  const CSS = `
.ae{display:block;color:~ink);font-size:15px;line-height:22px;overflow-wrap:anywhere;text-align:left}\
.ae .ae-meta{color:~mu);font-size:13px;line-height:18px;margin:0 0 6px;font-variant-numeric:tabular-nums}\
.ae .ae-h{font-size:20px;line-height:28px;font-weight:400;letter-spacing:-.015em;margin:0 0 14px}\
.ae .ae-h3{font-size:15px;line-height:22px;font-weight:600;margin:2px 0 6px}\
.ae .ae-p{margin:8px 0}\
.ae .ae-note,.ae .ae-miss{color:~mu);font-size:13.5px;line-height:20px;margin:14px 0 0}\
.ae .ae-miss{margin-top:4px}\
.ae .ae-lab{display:block;font-size:13px;line-height:18px;color:~mu);margin:20px 0 8px}\
.ae .ae-btn{cursor:pointer;background:transparent;border:1px solid ~line);border-radius:999px;min-height:44px;padding:8px 18px;font-weight:500;font-size:14.5px;line-height:20px;color:~ink)}\
.ae .ae-btn:disabled{cursor:default;color:~mu);background:~track);border-color:~track)}\
.ae .ae-go:enabled{background:~acc);border-color:~acc);color:~on);font-weight:600;font-size:15px}\
.ae .ae-lnk{border:0;border-radius:10px;color:~acc);padding:8px}\
.ae .ae-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:14px}\
.ae .ae-between{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}\
.ae .ae-box,.ae .ae-list{border:1px solid ~line);border-radius:16px}\
.ae .ae-box{padding:14px 16px;margin-top:14px}\
.ae .ae-list{overflow:hidden}\
.ae .ae-item{display:block;width:100%;text-align:left;border:0;border-top:1px solid ~line);border-radius:0;padding:12px 16px;font-weight:400;font-size:15px;line-height:22px;min-height:44px;transform:none}\
.ae .ae-item:first-child{border-top:0}\
.ae .ae-item:focus-visible{outline-offset:-2px}\
.ae .ae-item[aria-pressed=true]{background:~card)}\
.ae .ae-item span{display:block}\
.ae .ae-item .ae-top{display:flex;justify-content:space-between;gap:12px;font-weight:600}\
.ae .ae-pts{flex:none;font-variant-numeric:tabular-nums}\
.ae .ae-why{margin-top:2px}\
.ae .ae-said{margin-top:4px;color:~mu);font-size:13.5px;line-height:20px}\
.ae .ae-worth{color:~mu);font-size:13px;line-height:18px;margin-top:2px}\
.ae .ae-item .ae-fix{display:flex;gap:12px}\
.ae .ae-fix b{flex:none;width:12px;color:~mu);font-weight:600}\
.ae .ae-fix>span{min-width:0}\
.ae .ae-score{font-size:44px;line-height:52px;font-weight:300;letter-spacing:-.03em;margin:0;font-variant-numeric:tabular-nums}\
.ae .ae-score small{font-size:20px;letter-spacing:-.015em;color:~mu)}\
.ae .ae-essay{border:1px solid ~line);border-radius:10px;padding:12px 14px;font-size:16px;line-height:26px;white-space:pre-wrap}\
.ae mark{background:~track);color:~ink);text-decoration:underline 2px ~acc);text-underline-offset:4px}\
.ae .ae-copy{user-select:all;border:1px solid ~line);border-radius:10px;padding:10px 14px;margin:8px 0 0;font-size:13.5px;line-height:20px;white-space:pre-wrap}\
.ae .ae-prompt{font-size:22px;line-height:44px;font-weight:300;letter-spacing:-.015em;margin:0 0 6px}\
.ae.ae-n .ae-prompt{font-size:19px;line-height:40px}\
.ae .ae-kw{font:inherit;color:inherit;border:0;border-bottom:1px solid ~acc);border-radius:0;min-height:0;padding:0;line-height:30px;letter-spacing:inherit;background:none;cursor:pointer}\
.ae .ae-kw[aria-pressed=true]{color:~acc);border-bottom-width:2px}\
.ae .ae-stages{display:flex;flex-wrap:wrap;gap:10px 22px;margin:0 0 16px}\
.ae .ae-stage>span{display:block;color:~mu);font-size:13px;line-height:18px;margin:0 0 4px}\
.ae .ae-steps{display:flex;flex-wrap:wrap;gap:8px}\
.ae .ae-steps .ae-btn{border-radius:10px;min-height:36px;padding:6px 12px;font-size:14px}\
.ae .ae-steps .ae-btn[aria-pressed=true]{border-color:~acc);color:~acc)}\
.ae .ae-map{position:relative;margin-top:6px}\
.ae svg.ae-wires{position:absolute;left:0;top:0;width:100%;height:100%;max-width:none;max-height:none;pointer-events:none;overflow:visible;stroke:~mu);stroke-width:1.2;opacity:.55}\
.ae .ae-node{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;width:100%;min-height:62px;border-radius:12px;padding:9px 10px;text-align:center;font-size:13.5px;line-height:18px;font-weight:400;background:~bg)}\
.ae .ae-node b{font-weight:600}\
.ae .ae-node span{display:block;max-width:100%}\
.ae .ae-st{font-size:13px;color:~mu)}\
.ae .ae-own{font-size:13px;line-height:17px}\
.ae .ae-node.ae-cov{border-color:~acc);background:~card)}\
.ae .ae-node.ae-nc{color:~mu)}\
.ae .ae-node[aria-pressed=true]{border:2px solid ~ink)}\
.ae .ae-head{display:flex;justify-content:center;margin-bottom:34px}\
.ae .ae-head .ae-node{max-width:300px;min-height:84px;font-size:15px}\
.ae .ae-cols{display:grid;gap:18px 14px;align-items:stretch}\
.ae .ae-col{display:contents}\
.ae .ae-side{position:absolute;right:0;top:0;width:176px}\
.ae .ae-side .ae-node{min-height:84px}\
.ae.ae-n .ae-head,.ae.ae-rail .ae-head{margin-bottom:18px}\
.ae.ae-n .ae-cols,.ae.ae-rail .ae-cols{display:block}\
.ae.ae-n .ae-col,.ae.ae-rail .ae-col{display:block;margin:0 0 16px;padding-left:14px}\
.ae.ae-n .ae-col .ae-node,.ae.ae-rail .ae-col .ae-node{margin-top:10px}\
.ae.ae-n .ae-col .ae-node.ae-ev,.ae.ae-rail .ae-col .ae-node.ae-ev{margin-left:28px;width:calc(100% - 28px)}\
.ae.ae-n .ae-head .ae-node,.ae.ae-rail .ae-head .ae-node{max-width:none}\
.ae.ae-n .ae-side,.ae.ae-rail .ae-side{position:static;width:auto;padding-left:14px}\
.ae .ae-label{display:block;margin:0 0 12px}\
.ae .ae-label>span{display:block;font-size:13px;line-height:18px;color:~mu);margin:0 0 4px}\
.ae .ae-field{display:block;width:100%;background:transparent;border:1px solid ~line);border-radius:10px;padding:10px 12px;font-size:16px;font-weight:400;line-height:22px;color:~ink)}\
.ae textarea.ae-field{resize:none;min-height:70px;overflow:hidden}\
.ae .ae-field:focus{outline:0!important;border-color:~acc)}\
.ae .ae-field::placeholder{color:~mu);opacity:1}\
.ae .ae-sentence{font-size:19px;line-height:30px;font-weight:300;margin:4px 0 0}\
.ae .ae-sec{display:flex;gap:16px;justify-content:space-between;align-items:flex-start;padding:12px 16px;border-top:1px solid ~line)}\
.ae .ae-sec:first-child{border-top:0}\
.ae .ae-sec>div{min-width:0}\
.ae .ae-wd{flex:none;color:~mu);font-size:13px;font-variant-numeric:tabular-nums}\
.ae .ae-total{display:flex;justify-content:space-between;padding:10px 16px 0;font-weight:600}\
.ae .ae-write{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:18px;align-items:start}\
.ae.ae-n .ae-write{grid-template-columns:minmax(0,1fr)}\
.ae .ae-outline{border:1px solid ~line);border-radius:16px;padding:12px 16px}\
.ae .ae-theirs{margin:4px 0 8px;white-space:pre-wrap}\
.ae .ae-pl{list-style:none;margin:0;padding:0}\
.ae .ae-pl li{border-top:1px solid ~line);padding:6px 0;margin:0;font-size:14px;line-height:19px}\
.ae .ae-pl span,.ae .ae-pl em{display:block}\
.ae .ae-pl em{font-style:normal;font-size:13px;color:~mu)}\
.ae .ae-write textarea.ae-field{min-height:220px}\
.ae.ae-n .ae-write textarea.ae-field{min-height:150px}\
.ae .ae-end{margin-top:18px;border-top:1px solid ~line);padding-top:14px}\
@media (prefers-reduced-motion:reduce){.ae *{transition:none!important}}`.replace(/~/g, "var(--ap-");

  // ---------- small helpers
  const h = (tag, props, ...kids) => {
    const node = D.createElement(tag);
    for (const [k, v] of $pairs(props || {})) {
      if (v === undefined || v === null || v === false) continue;
      if (k === "class") node.className = v;
      else if (k.startsWith("on")) node[k] = v;
      else node.setAttribute(k, v === true ? "" : v);
    }
    node.append(...kids.flat(3).filter((x) => x !== null && x !== undefined && x !== false && x !== "").map((x) => (x.nodeType ? x : String(x))));
    return node;
  };
  const p = (cls, ...kids) => h("p", { class: cls }, ...kids);
  const btn = (cls, label, onclick, attrs) => h("button", { type: "button", class: "ae-btn " + cls, onclick, ...attrs }, label);
  const isObject = (v) => !!v && typeof v === "object" && !$isList(v);
  // Anything ChatGPT wrote, as readable text.
  const str = (v) => v === undefined || v === null ? ""
    : $isList(v) ? v.map(str).filter($yes).join("; ")
    : typeof v === "object" ? $pairs(v).map(([k, x]) => k + ": " + str(x)).join(", ")
    : $trim(String(v));
  const list = (v) => ($isList(v) ? v : v === undefined || v === null || v === "" ? [] : [v]);
  // Fields this file does not know are shown, never dropped.
  const extras = (object, known) => $pairs(isObject(object) ? object : {})
    .filter(([k, v]) => !known.includes(k) && str(v)).map(([k, v]) => p("ae-note", k + ": " + str(v)));
  const quietFocus = (node) => node.focus({ preventScroll: true });
  const $yes = Boolean, $trim = (text) => text.trim(), $set = (rows) => new Set(rows), $low = (text) => text.toLowerCase();
  const $isList = Array.isArray, $pairs = Object.entries;
  const count = (t) => ($trim(t).match(/\S+/g) || []).length;
  const round = (n) => Math.round(n * 100) / 100;
  const grow = (t) => { t.style.height = "auto"; t.style.height = t.scrollHeight + 2 + "px"; };

  // Its own box inside el, its own style, and a class for the narrow layout taken from the width it really has.
  const shell = (el, onWidth) => {
    el.textContent = "";
    if (el.__aeWatch) el.__aeWatch.disconnect();
    const root = h("div", { class: "ae" });
    el.append(h("style", null, CSS), root);
    const measure = () => {
      if (!root.clientWidth) return;
      root.classList.toggle("ae-n", root.clientWidth < 640);
      if (onWidth) onWidth();
    };
    if (W.ResizeObserver) (el.__aeWatch = new W.ResizeObserver(() => W.requestAnimationFrame(measure))).observe(root);
    measure();
    return root;
  };

  // One message to the chat. If it cannot go, the student gets the words to copy.
  const send = (api, text, holder) => {
    holder.textContent = "";
    const note = p("ae-note", "Sending to the chat. If ChatGPT asks, press Send.");
    note.setAttribute("role", "status");
    holder.append(note);
    let failed = false;
    const fail = () => {
      if (failed) return;
      failed = true;
      note.textContent = "This could not be sent. Copy it and paste it into the chat.";
      holder.append(p("ae-copy", text));
    };
    try {
      const out = api.send(text);
      if (out === false) fail();
      else if (out && out.then) out.then((ok) => { if (ok === false) fail(); }, fail);
    } catch (error) { fail(); }
  };

  // ================================================================ the grader
  const yes = (v) => v === true || v === 1 || /^(1|y|yes|true)$/i.test(str(v));
  // Four checks, or null when there is nothing to count.
  const checks = (v) => {
    const all = typeof v === "string" ? v.match(/yes|no|true|false|[01yn]/gi) : v;
    return $isList(all) && all.length ? [0, 1, 2, 3].map((i) => (yes(all[i]) ? 1 : 0)) : null;
  };
  // yes / 4 of the line's points, to the nearest half; all four is exactly the points.
  const score = (c, points) => {
    if (!c || !(points > 0)) return null;
    const n = c[0] + c[1] + c[2] + c[3];
    return n === 4 ? points : Math.min(points, Math.round((n * points) / 2) / 2);
  };

  // Where the quoted words stand in the essay. Curly quotes, capitals and runs of spaces do not matter.
  const locate = (essay, quote) => {
    const flat = (t) => {
      let out = "";
      const at = [];
      for (let i = 0; i < t.length; i++) {
        let c = t[i].replace(/[‘’]/, "'").replace(/[“”]/, '"');
        if (/\s/.test(c)) { if (out.endsWith(" ")) continue; c = " "; }
        out += $low(c).charAt(0);
        at.push(i);
      }
      return { out, at };
    };
    const a = flat(essay), q = flat(quote.replace(/^["“”\s]+|["“”\s]+$/g, "")).out;
    const i = q ? a.out.indexOf(q) : -1;
    return i < 0 ? null : [a.at[i], a.at[i + q.length - 1] + 1];
  };

  const row = (...kids) => h("div", { class: "ae-row" }, kids);
  const nums = (v) => str(v).split("/").map(parseFloat);
  const pts = (n) => n + (n === 1 ? " point" : " points");
  const grade = (el, data, api) => {
    const g = isObject(data) && isObject(data.grade) ? data.grade : data;
    const root = shell(el);
    root.append(p("ae-meta", "Essay grader"));
    if (!isObject(g)) {
      root.append(p("ae-p", str(g)), p("ae-note", "No grade was sent. Ask ChatGPT to grade your essay in apto."));
      return;
    }
    const question = str(g.question), essay = typeof g.essay === "string" ? g.essay : "";
    if (question) root.append(h("h2", { class: "ae-h" }, question));
    const before = $isList(g.before) ? g.before : [];
    const lines = [], loose = [];
    list(g.lines).forEach((raw, i) => {
      if (!isObject(raw)) return void (str(raw) && loose.push(str(raw)));
      // Two numbers make a mark: got and max ("1/2" is both). "points" is the maximum; alone, only a 0 is a mark. Words are never numbers.
      const [a, b] = nums(raw.points), [g1, g2] = nums(raw.got);
      const own = g1 >= 0 ? g1 : b >= 0 ? a : null, zero = own === null && a === 0;
      const points = [raw.max, g2, b, a, raw.of].map(parseFloat).find((n) => n > 0) || 0;
      const got = own !== null ? (own <= points ? own : null) : zero ? 0 : score(checks(raw.checks), points);
      const was = before[i], then = typeof was === "number" ? (was <= points ? was : null) : zero && was !== undefined ? 0 : score(checks(was), points);
      lines.push({ raw, zero, own, points, name: str(raw.name) || "Line " + (i + 1), why: str(raw.why), quote: str(raw.quote), fix: str(raw.fix), got, then });
    });
    // A mark without a maximum holds the total back. A maximum is never taken from the other lines.
    const gap = lines.filter((l) => !l.points && (l.zero || l.own !== null));
    const marked = lines.filter((l) => l.got !== null);
    const total = (from, key) => round(from.reduce((sum, l) => sum + l[key], 0));
    const why = gap[0] ? (gap[1] ? gap.length + " lines have" : "One line has") + " no maximum, so there is no total: " + gap.map((l) => l.name).join("; ") + (gap.some((l) => l.own) ? "." : ", 0 points" + (gap[1] ? " each." : ".")) : marked.length ? "" : "No line could be marked, so there is no total.";
    if (!why) {
      const worth = total(marked, "points");
      const both = before.length > 0 && marked.every((l) => l.then !== null);
      root.append(
        h("p", { class: "ae-score" }, both && h("small", null, "Then " + total(marked, "then") + ", now "), String(total(marked, "got")), " ", h("small", null, "of " + worth)));
    } else root.append(p("ae-p", why));
    root.append(p("ae-p", "Estimate. Your teacher decides."));
    const left = lines.length - marked.length;
    if (!why && left) root.append(p("ae-note", left + (left === 1 ? " line was" : " lines were") + " not checked, so " + (left === 1 ? "it is" : "they are") + " left out of the total."));
    // What is missing is asked for, in one press.
    const ask = (label, text) => {
      const at = h("div");
      return [row(btn("ae-go", label, () => send(api, text, at))), at];
    };
    const need = lines.filter((l) => l.got === null || !l.points).map((l) => l.name + ": " + (l.points ? "got" : l.own === null && !l.zero ? "got and max" : "max"));
    if (need[0]) root.append(...ask("Ask for the marks", "Grade my essay in apto again: same lines, got and max numbers on each. Missing: " + need.join("; ") + "."));
    if (!before.length && g.before !== undefined) root.append(...extras({ before: g.before }, []));

    const showing = h("span", { class: "ae-lab", id: "ae-showing" }, "Your essay");
    const box = h("div", { class: "ae-essay" }, essay);
    const missing = p("ae-note");
    missing.setAttribute("role", "status");
    let top;
    const items = [];
    const show = (l, key) => {
      for (const [k, node] of items) node.setAttribute("aria-pressed", k === key);
      const at = l.quote ? locate(essay, l.quote) : null;
      box.textContent = essay;
      missing.textContent = at ? "" : l.quote ? "Those words were not found in your essay." : "No words were quoted for this line.";
      showing.textContent = l.name + (l.got === null ? "" : l.points ? ", " + l.got + " of " + l.points : ", 0 points") + (l.why ? ". " + l.why : "");
      if (at) {
        const mark = h("mark", null, essay.slice(at[0], at[1]));
        box.textContent = "";
        box.append(essay.slice(0, at[0]), mark, essay.slice(at[1]));
        mark.scrollIntoView({ block: "center" });
      } else missing.scrollIntoView({ block: "nearest" });
    };
    // A line is a button only when there is an essay to point into.
    const item = (l, key, kids) => {
      if (!essay) return h("div", { class: "ae-item" }, kids);
      const node = h("button", { type: "button", class: "ae-btn ae-item", "aria-pressed": "false", onclick: () => show(l, key) }, kids);
      items.push([key, node]);
      return node;
    };

    const fixes = marked.filter((l) => l.points > l.got).sort((a, b) => b.points - b.got - (a.points - a.got)).slice(0, 3);
    if (fixes.length) root.append(h("span", { class: "ae-lab" }, "Fix these first"), h("div", { class: "ae-list" }, fixes.map((l, n) => {
      const gain = round(l.points - l.got);
      return item(l, "f" + n, h("span", { class: "ae-fix" }, h("b", null, String(n + 1)),
        h("span", null, h("span", null, l.fix || l.name), h("span", { class: "ae-worth" }, (l.fix ? l.name + ", " : "") + pts(gain) + " to gain"))));
    })));
    if (lines.length) {
      root.append(h("span", { class: "ae-lab" }, essay ? "Why this mark. Tap a line to see your words." : "Why this mark"));
      root.append(h("div", { class: "ae-list ae-lines" }, lines.map((l, i) => {
        const of = !l.points && (l.zero || l.own !== null) ? pts(l.own || 0)
          : l.got === null ? "Not checked" + (l.points ? ", " + pts(l.points) : "")
          : l.then === null ? l.got + " of " + l.points
          : l.then === l.got ? l.got + " of " + l.points + ", no change" : "Then " + l.then + ", now " + l.got + " of " + l.points;
        return item(l, "l" + i, [
          h("span", { class: "ae-top" }, h("span", null, l.name), h("span", { class: "ae-pts" }, of)),
          l.why && h("span", { class: "ae-why" }, l.why),
          l.quote && h("span", { class: "ae-said" }, "“" + l.quote.replace(/^["“]+|["”]+$/g, "") + "”"),
          // A fix outside the three above is still said.
          l.fix && !fixes.includes(l) && h("span", { class: "ae-worth" }, l.fix),
          $pairs(l.raw).filter(([k, v]) => !["name", "points", "checks", "got", "score", "why", "quote", "fix", "of", "max", "outOf", "worth"].includes(k) && str(v)).map(([k, v]) => h("span", { class: "ae-worth" }, k + ": " + str(v))),
          l.got === null && str(l.raw.points) && !l.points && h("span", { class: "ae-worth" }, "points: " + str(l.raw.points)),
        ]);
      })));
    } else root.append(p("ae-note", "No rubric lines were sent. Ask ChatGPT to grade your essay line by line."));
    root.append(...loose.map((t) => p("ae-p", t)));
    if (typeof g.lines === "string") root.querySelector(".ae-p") || root.append(p("ae-p", g.lines));
    root.append(...extras(g, ["question", "lines", "before", "essay", "kind"]));
    if (g.essay !== undefined && !essay) root.append(...extras({ essay: g.essay }, []));
    if (essay) {
      top = btn("ae-lnk", "Back to the mark", () => root.scrollIntoView({ block: "start" }));
      root.append(h("div", { class: "ae-between" }, showing, top), box, missing);
    }
    if (!lines.length) return;
    root.append(...ask("Grade again", "Grade the newest version of my essay in apto by the same rubric, got and max on every line, old marks as before: " + JSON.stringify(lines.map((l) => l.got))));
  };

  // ================================================================ the helper
  const THESIS = [["Your judgement", "What is your answer, and how far?"], ["Your strongest reason", "Begin with: because"], ["What you concede", "Begin with: although"]];
  // A simple rule over the student's own sentences; it points, the student rewrites.
  const VAGUE = [[/\ba lot\b/i, "“a lot” does not say how much or of what."], [/\bthings?\b|\bstuff\b/i, "“things” does not say which ones."],
    [/\bvery\b|\breally\b|\bbasically\b/i, "A filler word is doing the work. What exactly do you mean?"], [/^(this|it|that)\b/i, "It starts with a word that could point at several ideas. Name the one you mean."]];
  const unclear = (text) => {
    const all = (text.match(/[^.!?]+[.!?]*/g) || []).map((t) => $trim(t));
    for (const [rule, why] of VAGUE) for (const s of all) if (rule.test(s)) return { s, why };
    for (const s of all) if (count(s) > 28) return { s, why: "It is long, " + count(s) + " words. Which part is the main point?" };
    return null;
  };
  // What to look for in the student's text for one fact: the words given, else its years, names and longer words.
  const keysOf = (label, words) => {
    const given = list(words).map((w) => str(w).toLowerCase()).filter($yes);
    if (given.length) return given;
    const found = label.match(/\b(1[0-9]{3}|20[0-9]{2})\b|\b[A-Z][A-Za-z-]{3,}|\b[a-z-]{7,}/g) || [];
    return (found.length ? found : [label]).map((w) => $low(w));
  };

  // A box of the map: {label, ask, where, words, raw}.
  const fact = (f) => $isList(f) ? { label: str(f[0]), ask: str(f[1]), words: f[2], where: "", raw: {} }
    : isObject(f) ? { label: str(f.fact || f.label || f.name), ask: str(f.ask || f.question), words: f.words, where: str(f.where || f.at), raw: f }
    : { label: str(f), ask: "", where: "", raw: {} };
  const point = (raw) => ({ ...fact(isObject(raw) ? { ...raw, fact: raw.name || raw.label } : raw), facts: isObject(raw) ? list(raw.facts).map(fact).filter((f) => f.label) : [], stuck: isObject(raw) ? list(raw.stuck).map(str).filter($yes) : [] });
  const KNOWN_BOX = ["fact", "label", "name", "ask", "question", "words", "where", "at", "facts", "stuck", "id", "other"];

  // {nodes,edges} into points and their facts. One root with links out is the question itself.
  const fromMap = (map) => {
    const nodes = new Map();
    list(map.nodes).forEach((n, i) => {
      const id = str(isObject(n) ? n.id ?? n.label : n) || "n" + i;
      if (!nodes.has(id)) nodes.set(id, isObject(n) ? n : { label: str(n) });
    });
    const edges = list(map.edges).map((e) => ($isList(e) ? { from: e[0], to: e[1], label: e[2] } : e)).filter((e) => isObject(e) && nodes.has(str(e.from)) && nodes.has(str(e.to)));
    const kids = (id) => edges.filter((e) => str(e.from) === id);
    let starts = [...nodes.keys()].filter((id) => !edges.some((e) => str(e.to) === id));
    const seen = $set();
    if (starts.length === 1 && kids(starts[0]).length) {
      seen.add(starts[0]);
      starts = kids(starts[0]).map((e) => str(e.to));
    }
    const linkWords = new Map();
    for (const e of edges) if (str(e.label)) linkWords.set(str(e.to), str(e.label));
    const points = [];
    const take = (id) => {
      if (seen.has(id)) return;
      seen.add(id);
      const facts = [];
      const under = (from) => {
        for (const e of kids(from)) {
          const to = str(e.to);
          if (seen.has(to) || starts.includes(to)) continue;
          seen.add(to);
          facts.push({ ...nodes.get(to), link: linkWords.get(to) });
          under(to);
        }
      };
      under(id);
      const n = nodes.get(id);
      points.push({ ...n, facts, link: linkWords.get(id) });
    };
    starts.forEach(take);
    [...nodes.keys()].forEach(take);
    return points;
  };

  const readEssay = (e) => {
    const map = isObject(e.map) ? e.map : null;
    const raws = list(e.points).length ? list(e.points) : map ? fromMap(map) : [];
    const isOther = (r) => isObject(r) && r.other === true;
    const keep = (raw, box) => ({ ...box, link: isObject(raw) ? str(raw.link) : "", facts: box.facts.map((f) => ({ ...f, link: str(f.raw.link) })) });
    const points = raws.filter((r) => !isOther(r)).map((r) => keep(r, point(r))).filter((x) => x.label);
    const rawOther = e.other || raws.find(isOther);
    const other = rawOther ? point(isObject(rawOther) ? { name: "Other side of the argument", ...rawOther } : { name: "Other side of the argument", ask: str(rawOther) }) : null;
    const pairs = $isList(e.asks) ? e.asks.map((a) => ($isList(a) ? [str(a[0]), str(a[1])] : isObject(a) ? [str(a.phrase), str(a.means || a.asks)] : ["", str(a)]))
      : isObject(e.asks) ? $pairs(e.asks).map(([k, v]) => [k, str(v)]) : [["", str(e.asks)]];
    return { question: str(e.question), subject: str(e.subject), words: Number(e.words) > 0 ? Math.round(Number(e.words)) : 0, points, other, pairs: pairs.filter(([a, b]) => a || b) };
  };

  // Where the student's words are kept: the page first, then whatever the frame allows. A sandboxed frame may allow nothing.
  const lasting = () => {
    try {
      W.localStorage.setItem("apto-essay-test", "1");
      W.localStorage.removeItem("apto-essay-test");
      return true;
    } catch (error) { return !!(W.openai && W.openai.setWidgetState); }
  };
  const load = (key) => {
    if (memory[key]) return memory[key];
    let saved;
    try { saved = JSON.parse(W.localStorage.getItem(key)); } catch (error) { /* no storage here */ }
    if (!saved) saved = W.openai && W.openai.widgetState && W.openai.widgetState[key];
    const own = (v) => (isObject(v) ? v : {});
    saved = own(saved);
    return (memory[key] = { step: saved.step | 0, sec: saved.sec | 0, map: own(saved.map), th: [0, 1, 2].map((i) => str(list(saved.th)[i])), text: own(saved.text) });
  };
  const save = (key, state) => {
    try { W.localStorage.setItem(key, JSON.stringify(state)); } catch (error) { /* no storage here */ }
    try { if (W.openai && W.openai.setWidgetState) W.openai.setWidgetState({ ...(W.openai.widgetState || {}), [key]: state }); } catch (error) { /* not offered */ }
  };

  const essay = (el, data, api) => {
    const raw = isObject(data) && isObject(data.essay) ? data.essay : data;
    const E = readEssay(isObject(raw) ? raw : {});
    const key = "apto-essay:" + E.question;
    const S = load(key);
    // What is on screen only, never saved.
    const V = { open: null, key: null, help: null, stuck: 0, checked: false };
    let drawMap = null;
    const root = shell(el, () => drawMap && drawMap());
    const keep = () => save(key, S);

    const boxes = E.points.flatMap((x, i) => [x, ...x.facts]).concat(E.other ? [E.other] : []);
    const got = (b) => S.map[b.label] || { text: "", done: false };
    const has = (b) => !!str(got(b).text);
    const covered = (b) => has(b) && got(b).done === true;
    const leaves = E.points.flatMap((x) => (x.facts.length ? x.facts : [x])).concat(E.other ? [E.other] : []);
    const state = (b) => {
      if (!b.facts || !b.facts.length) return covered(b) ? "Covered" : has(b) ? "Started" : "Not covered";
      return b.facts.every(covered) ? "Covered" : has(b) || b.facts.some(has) ? "Started" : "Not covered";
    };
    const thesisParts = () => S.th.map((t) => $trim(t).replace(/[.,;:\s]+$/, ""));
    const thesis = () => { const s = thesisParts().filter($yes).join(", "); return s ? s + "." : ""; };
    const thesisState = () => { const n = thesisParts().filter($yes).length; return n === 3 ? "Covered" : n ? "Started" : "Not covered"; };

    // The essay's parts in order, what belongs in each, and its share of the words.
    const sections = [{ name: "Introduction" }, ...E.points.map((x) => ({ name: x.label, point: x })), ...(E.other ? [{ name: E.other.label, other: true }] : []), { name: "Conclusion", end: true }];
    const budget = (() => {
      const w = E.words, n = E.points.length;
      if (!w) return sections.map(() => 0);
      const intro = Math.round(w / 10), side = E.other ? intro : 0, each = n ? Math.round((w * (E.other ? 0.72 : 0.82)) / n) : 0;
      return sections.map((s) => (s.point ? each : s.other ? side : s.end ? w - intro - side - each * n : intro));
    })();
    const mine = (s) => (s.point ? [s.point, ...s.point.facts] : s.other ? [E.other] : []).filter(has).map((b) => str(got(b).text)).concat(!s.point && !s.other && thesis() ? [thesis()] : []);
    const expected = (s) => {
      const names = (b) => [b.label, keysOf(b.label, b.words)];
      if (s.point) return (s.point.facts.length ? s.point.facts : [s.point]).map(names);
      if (s.other) return [names(E.other.facts[0] || E.other)];
      return E.points.map(names);
    };
    const written = (s) => str(S.text[s.name]) ? String(S.text[s.name]) : "";
    const mentioned = (s) => { const t = written(s).toLowerCase(); return expected(s).map(([name, keys]) => ({ name, in: keys.some((k) => t.includes(k)) })); };

    // ---------- step 1, the question
    const question = () => {
      const q = E.question, out = [];
      const spots = E.pairs.map(([phrase, means], i) => ({ i, phrase, means, at: phrase ? $low(q).indexOf($low(phrase)) : -1 }));
      const tap = (s) => btn("ae-kw", q.slice(s.at, s.at + s.phrase.length), () => { V.key = V.key === s.i ? null : s.i; render(); }, { "aria-pressed": String(V.key === s.i), "data-f": "k" + s.i });
      let at = 0;
      for (const s of spots.filter((s) => s.at >= 0).sort((a, b) => a.at - b.at)) {
        if (s.at < at) { s.at = -2; continue; }
        out.push(q.slice(at, s.at), tap(s));
        at = s.at + s.phrase.length;
      }
      out.push(q.slice(at));
      const open = V.key === null ? null : spots[V.key], found = spots.some((s) => s.at >= 0);
      return [
        p("ae-prompt", q ? out : "No question was sent. Ask ChatGPT for your essay question."),
        open ? h("div", { class: "ae-box" }, h("h3", { class: "ae-h3" }, open.phrase), p("ae-p", open.means))
          : found && p("ae-note", "Tap an underlined phrase to see what it asks of you."),
        // Listed: a phrase that overlaps another, or all of them when none is in the question.
        spots.filter((s) => !found || s.at < -1).map((s) => p("ae-p", (s.phrase && s.phrase.replace(/[^?!.]$/, "$&:") + " ") + s.means)),
        !isObject(raw) && p("ae-p", str(raw)),
        extras(raw, ["question", "asks", "map", "points", "other", "words", "subject", "kind"]),
        isObject(raw) && isObject(raw.map) && extras(raw.map, ["nodes", "edges"]),
        row(btn("", "Go to the map", () => go(1))),
      ];
    };

    // ---------- step 2, the map
    const map = () => {
      const counter = p("ae-meta ae-count");
      const holder = h("div", { class: "ae-map" });
      const panel = h("div");
      const fill = () => {
        counter.textContent = leaves.filter(covered).length + " of " + leaves.length + " covered";
        const node = (id, b, cls, title, status, words) => {
          const short = words.split(/\s+/).slice(0, 10).join(" ").slice(0, 60);
          return btn("ae-node " + cls + (status === "Covered" ? " ae-cov" : status === "Not covered" ? " ae-nc" : ""), [
            b && b.link && h("span", { class: "ae-st" }, b.link), title, h("span", { class: "ae-st" }, status),
            words && h("span", { class: "ae-own" }, "“" + short + (short.length < words.length ? "…" : "") + "”"),
          ], () => {
            if (!b) return go(2);
            V.open = V.open === id ? null : id;
            fill();
            drawPanel();
          }, { "aria-pressed": String(V.open === id), "data-f": "n" + id });
        };
        const box = (id, b, cls, strong) => node(id, b, cls, h(strong ? "b" : "span", null, b.label), state(b), str(got(b).text));
        const rail = E.points.length > 4;
        root.classList.toggle("ae-rail", rail);
        const cols = h("div", { class: "ae-cols" }, E.points.map((x, i) => h("div", { class: "ae-col" },
          [box(String(i), x, "ae-pt", true), ...x.facts.map((f, j) => box(i + "." + j, f, "ae-ev"))].map((n, row) => {
            if (!rail) { n.style.gridColumn = i + 1; n.style.gridRow = row + 1; }
            return n;
          }))));
        cols.style.gridTemplateColumns = "repeat(" + (E.points.length || 1) + ",minmax(0,1fr))";
        const focused = D.activeElement && holder.contains(D.activeElement) && D.activeElement.getAttribute("data-f");
        holder.textContent = "";
        const lines = D.createElementNS("http://www.w3.org/2000/svg", "svg");
        lines.setAttribute("class", "ae-wires");
        lines.setAttribute("aria-hidden", "true");
        holder.append(lines, h("div", { class: "ae-head" }, node("answer", null, "", h("b", null, "Your answer"), thesisState(), thesis())), cols,
          E.other ? h("div", { class: "ae-side" }, box("other", E.other, "ae-other", true)) : "");
        if (focused) { const n = holder.querySelector('[data-f="' + focused + '"]'); if (n) quietFocus(n); }
        wires();
      };
      const wires = () => {
        const lines = holder.querySelector("svg");
        if (!lines || !holder.clientWidth) return;
        const o = holder.getBoundingClientRect();
        const r = (n) => { const b = n.getBoundingClientRect(); return { l: b.left - o.left, r: b.right - o.left, t: b.top - o.top, b: b.bottom - o.top, x: (b.left + b.right) / 2 - o.left, y: (b.top + b.bottom) / 2 - o.top }; };
        lines.textContent = "";
        const line = (x1, y1, x2, y2) => {
          const n = D.createElementNS("http://www.w3.org/2000/svg", "line");
          for (const [k, v] of $pairs({ x1, y1, x2, y2 })) n.setAttribute(k, v);
          lines.append(n);
        };
        const top = r(holder.querySelector(".ae-head button"));
        const otherNode = holder.querySelector(".ae-other"), other = otherNode && r(otherNode);
        const cols = [...holder.querySelectorAll(".ae-col")].map((c) => [...c.children].map(r));
        if (!root.classList.contains("ae-n") && !root.classList.contains("ae-rail")) {
          if (cols.length) {
            const bus = (top.b + cols[0][0].t) / 2;
            line(top.x, top.b, top.x, bus);
            line(Math.min(top.x, cols[0][0].x), bus, Math.max(top.x, cols[cols.length - 1][0].x), bus);
            for (const c of cols) {
              line(c[0].x, bus, c[0].x, c[0].t);
              for (let i = 1; i < c.length; i++) line(c[i].x, c[i - 1].b, c[i].x, c[i].t);
            }
          }
          if (other) line(top.r, top.y, other.l, top.y);
          return;
        }
        const rail = 4;
        const last = other ? other.y : cols.length ? cols[cols.length - 1][0].y : top.b;
        line(rail, top.b, rail, last);
        for (const c of cols) {
          line(rail, c[0].y, c[0].l, c[0].y);
          if (c.length < 2) continue;
          const x = c[0].l + 14;
          line(x, c[0].b, x, c[c.length - 1].y);
          for (const f of c.slice(1)) line(x, f.y, f.l, f.y);
        }
        if (other) line(rail, other.y, other.l, other.y);
      };
      const drawPanel = () => {
        panel.textContent = "";
        const b = V.open === null ? null : V.open === "other" ? E.other : V.open.split(".").reduce((x, i, depth) => (depth ? x.facts[i] : E.points[i]), null);
        if (!b) return void panel.append(boxes.length ? p("ae-note", "Tap a box, answer its question in your own words, then press Done.") : p("ae-note", "No map was sent. Ask ChatGPT for the points and facts from your notes."));
        const done = btn("ae-go", "Done", () => { S.map[b.label] = { text: got(b).text, done: true }; keep(); V.open = null; fill(); drawPanel(); }, { disabled: !has(b) });
        const words = h("textarea", { class: "ae-field", placeholder: "Write it the way you would say it" });
        words.value = got(b).text;
        words.oninput = () => { S.map[b.label] = { text: words.value, done: false }; keep(); grow(words); done.disabled = !has(b); fill(); };
        panel.append(h("div", { class: "ae-box" },
          b.where && p("ae-meta", "In your notes: " + b.where),
          h("h3", { class: "ae-h3" }, b.label),
          p("ae-p", b.ask || "How does this help answer the question?"),
          extras(b.raw, KNOWN_BOX.concat("link")),
          h("label", { class: "ae-label" }, h("span", null, "Your words"), words),
          row(done, btn("", "Close", () => { V.open = null; fill(); drawPanel(); }))));
        grow(words);
        quietFocus(words);
        panel.scrollIntoView({ block: "nearest" });
      };
      drawMap = wires;
      return { nodes: [counter, holder, panel], after: () => { fill(); drawPanel(); } };
    };

    // ---------- step 3, the answer
    const answer = () => {
      const sentence = p("ae-sentence", thesis() || "Nothing written yet.");
      return [
        THESIS.map(([label, hint], i) => {
          const input = h("input", { type: "text", class: "ae-field", placeholder: hint });
          input.value = S.th[i];
          input.oninput = () => { S.th[i] = input.value; keep(); sentence.textContent = thesis() || "Nothing written yet."; };
          return h("label", { class: "ae-label" }, h("span", null, label), input);
        }),
        h("div", { class: "ae-box" }, p("ae-meta", "Your answer, made only of your words"), sentence),
        row(btn("", "See the outline", () => go(3))),
      ];
    };

    // ---------- step 4, the outline
    const outline = () => {
      const holder = h("div");
      const rows = sections.map((s, i) => {
        const missing = [];
        if (s.point) {
          const n = s.point.facts.filter(covered).length, want = Math.min(2, s.point.facts.length);
          if (n < want) missing.push((want - n === 1 && n ? "one more piece of evidence for " : "evidence for ") + s.name);
          if (!want && !has(s.point)) missing.push("your words on " + s.name);
        } else if (s.other) { if (!covered(E.other)) missing.push("the other side"); }
        else if (s.end) { if (thesisState() !== "Covered") missing.push("finish your answer first"); }
        else thesisParts().forEach((t, j) => t || missing.push(THESIS[j][0].toLowerCase()));
        return h("div", { class: "ae-sec" }, h("div", null, h("h3", { class: "ae-h3" }, s.name),
          s.end ? !missing.length && p("ae-miss", "Come back to your answer, in new words.") : mine(s).map((t) => p("ae-theirs", t)),
          missing.length && p("ae-miss", "Still missing: " + missing.join(", "))),
          budget[i] > 0 && h("span", { class: "ae-wd" }, budget[i] + " words"));
      });
      const plan = () => "Check my essay plan. Point out gaps and weak links. Do not write it for me.\nQuestion: " + E.question +
        "\nMy answer: " + (thesis() || "(not written yet)") +
        sections.filter((s) => s.point || s.other).map((s) => "\n" + s.name + ": " + (mine(s).join(" / ") || "(nothing yet)")).join("");
      return [
        p("ae-meta", "Your words, in essay order"),
        h("div", { class: "ae-list" }, rows),
        E.words > 0 && h("div", { class: "ae-total" }, h("span", null, "Total"), h("span", null, E.words + " words")),
        row(btn("ae-go", "Ask ChatGPT to check my plan", () => send(api, plan(), holder)), btn("", "Start writing", () => go(4))),
        holder,
      ];
    };

    // ---------- step 5, writing one part at a time beside its outline
    const write = () => {
      S.sec = Math.max(0, Math.min(sections.length - 1, S.sec));
      const i = S.sec, s = sections[i], own = mine(s);
      const counter = h("span"), all = h("span"), cover = p("ae-meta ae-cover"), points = h("ul", { class: "ae-pl" });
      const help = h("div"), sent = h("div");
      const total = () => sections.reduce((a, x) => a + count(written(x)), 0);
      const sendIt = btn("ae-go", "Send to ChatGPT", () => send(api,
        "Here is my essay draft in my own words. Grade it or keep it, and do not rewrite it.\nQuestion: " + E.question + "\n\n" + sections.map(written).map((t) => $trim(t)).filter($yes).join("\n\n"), sent));
      const counts = () => {
        const n = count(written(s)), b = budget[i];
        counter.textContent = n + (b ? " of " + b : "") + " words" + (b && n > b ? ", " + (n - b) + " over" : "");
        all.textContent = total() + (E.words ? " of " + E.words : "") + " words in the essay";
        const m = mentioned(s);
        cover.textContent = m.length ? m.filter((x) => x.in).length + " of " + m.length + " points in your text" : "";
        points.textContent = "";
        points.append(...m.map((x) => h("li", null, h("span", null, x.name), h("em", null, x.in ? "In your text" : "Not yet"))));
        sendIt.disabled = !total();
      };
      const area = h("textarea", { class: "ae-field", "aria-label": "Your writing for " + s.name, placeholder: "Write this part in your own words" });
      area.value = written(s);
      area.oninput = () => { S.text[s.name] = area.value; keep(); grow(area); counts(); };
      const show = (...kids) => { help.textContent = ""; help.append(h("div", { class: "ae-box ae-help" }, ...kids)); help.scrollIntoView({ block: "nearest" }); };
      const stuck = () => {
        const given = s.point ? s.point.stuck : s.other ? E.other.stuck : [];
        const asks = s.point ? [s.point.ask, ...s.point.facts.map((f) => f.ask)] : s.other ? [E.other.ask] : s.end ? ["After all your evidence, what is your answer to the question?"] : ["What is your answer to the question? Say it in one breath."];
        const all = given.concat(asks.filter($yes), "Which fact from your notes would you use first here, and what does it show?", "What would someone who disagrees say at this point?");
        show(p("ae-p", all[V.stuck++ % all.length]));
      };
      const lacking = () => {
        const m = mentioned(s).filter((x) => !x.in), n = count(written(s)), b = budget[i];
        show(p("ae-p", m.length ? "Not in your text yet: " + m.map((x) => x.name).join("; ") + "." : "Every point in your outline for this part is mentioned."),
          p("ae-miss", (b ? (n < b ? b - n + " words left in this part. " : "You have used the words for this part. ") : "") + "apto looks for names and dates. It does not judge the writing."));
      };
      const clearer = () => {
        const u = unclear(written(s));
        if (!u) return show(p("ae-p", count(written(s)) ? "This simple check finds no vague sentence. Read it aloud once." : "Write a sentence first."));
        const rewrite = h("textarea", { class: "ae-field", placeholder: "Rewrite your sentence here" });
        const swap = btn("", "Use my rewrite", () => {
          area.value = S.text[s.name] = written(s).replace(u.s, () => $trim(rewrite.value));
          keep(); grow(area); counts();
          help.textContent = "";
        }, { disabled: true });
        rewrite.oninput = () => { grow(rewrite); swap.disabled = !$trim(rewrite.value); };
        show(p("ae-meta", "Your sentence"), p("ae-theirs", u.s), p("ae-p", u.why), h("label", { class: "ae-label" }, h("span", null, "Say it your way"), rewrite), row(swap));
      };
      const turn = (label, to) => btn("ae-lnk", label, () => { S.sec = to; V.stuck = 0; keep(); render(); }, { disabled: to < 0 || to >= sections.length, "data-f": label });
      counts();
      return {
        nodes: [
          h("div", { class: "ae-between" }, p("ae-meta", "Part " + (i + 1) + " of " + sections.length), h("div", null, turn("Previous", i - 1), turn("Next", i + 1))),
          h("h3", { class: "ae-h3" }, s.name),
          h("div", { class: "ae-write" },
            h("div", { class: "ae-outline" }, p("ae-meta", "Your outline"), own.length ? own.map((t) => p("ae-theirs", t)) : p("ae-miss", "Nothing from you here yet."), cover, points),
            h("div", null, area, h("p", { class: "ae-meta ae-between" }, counter, all))),
          row(btn("", "Stuck?", stuck), btn("", "What is missing here", lacking), btn("", "Make this clearer", clearer)),
          help,
          h("div", { class: "ae-end" }, sendIt),
          sent,
        ],
        after: () => grow(area),
      };
    };

    const go = (step) => { S.step = step; V.open = null; keep(); render(); };
    const STEPS = [question, map, answer, outline, write];
    const render = () => {
      S.step = Math.max(0, Math.min(4, S.step));
      const focused = root.contains(D.activeElement) && D.activeElement.getAttribute("data-f");
      drawMap = null;
      root.classList.remove("ae-rail");
      const view = STEPS[S.step]();
      const step = (i, label) => btn("", label, () => go(i), { "aria-pressed": String(S.step === i), "data-f": "s" + i });
      root.textContent = "";
      root.append(...[
        p("ae-meta", "Essay helper" + (E.subject ? ", " + $low(E.subject) : "")),
        S.step > 0 && E.question && h("h2", { class: "ae-h" }, E.question),
        h("div", { class: "ae-stages" },
          h("div", { class: "ae-stage" }, h("span", null, "Prep"), h("div", { class: "ae-steps" }, ["1 The question", "2 The map", "3 Your answer", "4 The outline"].map((t, i) => step(i, t)))),
          h("div", { class: "ae-stage" }, h("span", null, "Write"), h("div", { class: "ae-steps" }, step(4, "5 Write")))),
        ...(view.nodes || view).flat(3),
        !lasting() && p("ae-note", "Your words stay while this page is open. Send them to ChatGPT to keep them."),
      ].filter($yes));
      if (view.after) view.after();
      root.querySelectorAll("textarea").forEach(grow);
      if (focused) { const n = root.querySelector('[data-f="' + focused + '"]'); if (n) quietFocus(n); }
    };
    render();
  };

  globalThis.__aptoEssay = { grade, essay };
})();
