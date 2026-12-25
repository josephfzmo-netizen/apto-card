/*
 * The apto study card. ChatGPT writes only data; this file draws it.
 * Readable source of card.js (node scripts/build-card-kit.mjs). A released version never changes.
 *
 *   <div id="apto-card"></div><script>window.aptoCard = {...}</script><script src=".../card.js"></script>
 *
 * A script with src loads late and in any order inside ChatGPT, so the data may be there already, arrive later,
 * or be passed to window.apto(data). The card is drawn once.
 */
(() => {
  if (window.aptoCardLoaded) return;
  window.aptoCardLoaded = true;
  const W = window, D = document;

  // ---------------------------------------------------------------- the look (palette from look.ts; type, radii and motion from apto Craft)
  const PALETTE = {
    light: { bg: "#ffffff", card: "#f6f4ff", ink: "#1a1a2e", mu: "#55556b", line: "#d6d0fb", track: "#e7e3fd", acc: "#6a4cf0", on: "#ffffff", logo: "#5b3fe0" },
    // Dark text on the light violet: white on it would not reach 4.5 to 1.
    dark: { bg: "#14151c", card: "#1d1e29", ink: "#f1f1f6", mu: "#a9a9bd", line: "#3a3554", track: "#2b2840", acc: "#8b74ff", on: "#16141f", logo: "#a99bff" },
  };
  // "&" stands for #apto-card. Element rules use :where so whatever ChatGPT draws can restyle them, while the host's own element colours lose.
  const CSS = `
html,body{background:transparent!important;margin:0!important;padding:0!important}
&{display:block;box-sizing:border-box;width:100%;max-width:800px;background:var(--ap-bg);color:var(--ap-ink);border:1px solid var(--ap-line);border-radius:18px;padding:18px 24px 20px;font:400 15px/22px Inter,system-ui,-apple-system,"Segoe UI",sans-serif;overflow-wrap:anywhere;text-align:left;accent-color:var(--ap-acc)}
& *{box-sizing:border-box}
& [hidden]{display:none!important}
div:where(&) :is(h1,h2,h3,h4,h5,h6,p,li,div,span,label,small,b,i){color:inherit;font-family:inherit;letter-spacing:normal}
div:where(&) :is(h1,h2,h3,h4,p){margin:8px 0}
div:where(&) :is(button,input,select,textarea),div:where(&) button:hover{font:500 14.5px/20px Inter,system-ui,sans-serif;color:var(--ap-ink);background:transparent;border:1px solid var(--ap-line);border-radius:999px;min-height:44px;padding:8px 18px;margin:0;max-width:100%}
div:where(&) :is(input,textarea,select){border-radius:10px;font-weight:400;font-size:16px}
& button{cursor:pointer;transition:transform .12s ease-out,opacity .12s ease-out}
& button:active{transform:scale(.97)}
& :focus-visible{outline:2px solid var(--ap-acc);outline-offset:2px}
& input:focus{border-color:var(--ap-acc)}
& .head{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:36px}
& .head svg{display:block;flex:none}
& .mode::after{content:"";position:absolute;inset:-4px}
& .mode{position:relative;display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 14px;font-size:13px}
& .prog{height:4px;border-radius:4px;background:var(--ap-track);overflow:hidden;margin:12px 0 16px}
& .prog i{display:block;height:4px;background:var(--ap-acc);transform:scaleX(0);transform-origin:left;transition:transform .24s cubic-bezier(.2,.7,.2,1)}
& .prog.off{background:transparent}
& .meta{color:var(--ap-mu);font-size:13px;line-height:17px;margin:0 0 6px;font-variant-numeric:tabular-nums}
& .q{font-size:20px;line-height:28px;font-weight:400;letter-spacing:-.015em;margin:0 0 14px}
& .opts{display:grid;gap:8px}
& .opt{display:flex;align-items:center;gap:12px;width:100%;min-height:48px;border-radius:10px;text-align:left;padding:10px 14px;font-weight:400;font-size:15px}
& .opt:hover{border-color:var(--ap-acc)}
& .key{flex:none;width:16px;color:var(--ap-mu);font-size:13px;font-weight:500}
& .tx{flex:1;min-width:0}
& .tag{flex:none;color:var(--ap-mu);font-size:12px;font-weight:500}
& .opt[aria-pressed=true]{border-color:var(--ap-acc);background:var(--ap-card)}
& .opt.ok{border:2px solid var(--ap-acc);background:var(--ap-card)}
& .opt.no{border:2px dashed var(--ap-mu)}
& .say{margin:14px 0 0}
& .hint{margin:12px 0 0;color:var(--ap-mu)}
& .type{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
& .type input{flex:1 1 200px;min-width:0}
& .flip{display:flex;flex-direction:column;justify-content:center;align-items:center;gap:14px;width:100%;min-height:168px;border-radius:20px;background:var(--ap-card);padding:24px;text-align:center;font-size:22px;line-height:30px;font-weight:300;letter-spacing:-.015em}
& .back{display:block;width:100%;border-top:1px solid var(--ap-line);padding-top:14px;font-size:16px;line-height:26px;font-weight:400;letter-spacing:0}
& .bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:16px}
& .bar:empty,& .act:empty{display:none}
& .act{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
& .fin{margin-left:auto}
& .go,& .go:hover{background:var(--ap-acc);color:var(--ap-on);border-color:var(--ap-acc);font-weight:600;font-size:15px}
& .pic{display:block;margin:0 0 14px;text-align:center;color:var(--ap-ink)}
& .pic svg{max-width:100%;height:auto}
& .part{margin:0 0 20px}
& .score{font-size:44px;line-height:48px;font-weight:300;letter-spacing:-.03em;margin:4px 0 16px;font-variant-numeric:tabular-nums}
& .lab{color:var(--ap-mu);font-size:12px;font-weight:500;letter-spacing:.06em;text-transform:uppercase;margin:16px 0 8px}
& .list{border:1px solid var(--ap-line);border-radius:16px;overflow:hidden}
& .list div{padding:11px 16px;border-top:1px solid var(--ap-line)}
& .list div:first-child{border-top:0}
& .note{color:var(--ap-mu);font-size:13.5px;line-height:20px;margin:16px 0 0}
& .line{user-select:all;background:var(--ap-card);border-radius:10px;padding:10px 14px;margin:8px 0 0;font-size:13.5px}
& .xw{display:flex;flex-wrap:wrap;gap:20px 28px;align-items:flex-start}
& .grid{display:grid;gap:2px;flex:0 1 auto;max-width:100%}
& .sq{position:relative;min-width:0}
& .sq input{display:block;width:100%;height:100%;aspect-ratio:1;min-height:0;padding:0;border-radius:6px;text-align:center;text-transform:uppercase;font-weight:500;background:var(--ap-card)}
& .sq small{position:absolute;left:2px;top:1px;font-size:9px;line-height:9px;color:var(--ap-mu);pointer-events:none}
& .clues{flex:1 1 220px;min-width:0}
& .clues p{margin:4px 0}
& .clues .lab:first-child{margin-top:0}
& .clues input{width:100%;margin:4px 0 8px;text-transform:uppercase}
& input.ok{border:2px solid var(--ap-acc)}
& input.no{border:2px dashed var(--ap-ink);text-decoration:line-through}
& .map{position:relative}
& .map svg{position:absolute;left:0;top:0;pointer-events:none;overflow:visible}
& .row{position:relative;display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin-top:52px}
& .row:first-of-type{margin-top:0}
& .node,& .node:hover{position:relative;z-index:1;border-radius:12px;background:var(--ap-card);min-width:88px;max-width:190px;padding:10px 14px;text-align:center}
& .node[aria-pressed=true]{border:2px solid var(--ap-acc)}
& .edge{position:absolute;z-index:2;transform:translate(-50%,-50%);background:var(--ap-bg);color:var(--ap-mu);border-radius:6px;padding:0 6px;font-size:12px;line-height:16px;max-width:130px;text-align:center}
& .about{border:1px solid var(--ap-line);border-radius:16px;padding:12px 16px;margin-top:14px}
& canvas{display:block;max-width:100%}
& .in{animation:ap-in .24s cubic-bezier(.2,.7,.2,1)}
@keyframes ap-in{from{opacity:0;transform:translateY(8px)}}
@media (max-width:480px){& {padding:14px 14px 16px}& .q{font-size:18px;line-height:26px}}
@media (prefers-reduced-motion:reduce){& *{animation:none!important;transition:none!important}}
`.replace(/&/g, "#apto-card");

  // ---------------------------------------------------------------- strings
  const str = (s) => (s == null ? "" : typeof s === "object" ? "" : String(s));
  const esc = (s) => str(s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  // ^ and _ become superscript and subscript only after a letter, a digit or a closing bracket; a snake_case word stays as typed.
  const fmt = (s) => esc(s).replace(/(?<=[\p{L}\p{N})\]])([\^_])(?:\{([^{}]*)\}|([+-]?\d+|\p{L}(?!\p{L})|[+-]))/gu, (m, op, braced, one) => {
    const tag = op === "^" ? "sup" : "sub";
    return "<" + tag + ">" + (braced != null ? braced : one) + "</" + tag + ">";
  });
  // The result line splits on | ; and newlines, so a name may not hold them.
  const clean = (s) => str(s).replace(/[|;\s]+/g, " ").replace(/attempt:/gi, "").trim().slice(0, 80);
  const list = (x) => (Array.isArray(x) ? x : x == null ? [] : [x]);

  const el = (box, tag, cls, html) => {
    const e = box.appendChild(D.createElement(tag));
    if (cls) e.className = cls;
    if (html) e.innerHTML = html;
    return e;
  };
  const button = (box, html, cls, fn) => {
    const b = el(box, "button", cls, html);
    b.type = "button";
    if (fn) b.onclick = fn;
    return b;
  };

  // A diagram is drawing only: known shapes, no script, no events, nothing fetched from elsewhere.
  const SHAPES = /^(svg|g|path|rect|circle|ellipse|line|polyline|polygon|text|tspan|defs|marker|title|desc|lineargradient|radialgradient|stop|clippath|mask|pattern|symbol|use)$/i;
  const safeSvg = (source) => {
    const svg = new DOMParser().parseFromString(str(source), "text/html").body.querySelector("svg");
    if (!svg) return null;
    for (const node of [svg, ...svg.querySelectorAll("*")]) {
      if (!SHAPES.test(node.localName)) { node.remove(); continue; }
      for (const a of [...node.attributes]) {
        const name = a.name.toLowerCase(), value = a.value.replace(/\s+/g, "").toLowerCase();
        const outside = /href$/.test(name) ? !value.startsWith("#") : /url\((?!['"]?#)|javascript:|@import|\\/.test(value);
        if (name.startsWith("on") || outside) node.removeAttribute(a.name);
      }
    }
    return D.importNode(svg, true);
  };

  // ---------------------------------------------------------------- what a student typed
  const plain = (s) => str(s).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, "").replace(/[.!?;:,]+$/, "");
  const number = (s) => {
    let t = s.replace(/−/g, "-");
    if (/^[+-]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) t = t.replace(/,/g, "");
    return /^[+-]?(\d+(\.\d*)?|\.\d+)(e[+-]?\d+)?$/.test(t) ? Number(t) : null;
  };
  const typedRight = (typed, item) => {
    const unit = plain(item.unit);
    const bare = (s) => { const t = plain(s); return unit && t.endsWith(unit) ? t.slice(0, -unit.length) : t; };
    const mine = bare(typed), n = number(mine), slack = Math.abs(Number(item.tolerance) || 0);
    return mine !== "" && item.accept.some((a) => {
      const want = bare(a), m = number(want);
      return n != null && m != null ? Math.abs(n - m) <= slack + Math.abs(m) * 1e-9 : mine === want;
    });
  };

  // ChatGPT's data is not always tidy; anything that cannot be asked is left out, never thrown.
  const indexOf = (choices, a) => {
    if (typeof a === "number") return choices[a] != null ? a : -1;
    const t = str(a).trim().toLowerCase();
    let i = choices.findIndex((c) => str(c).trim().toLowerCase() === t);
    if (i < 0 && /^[a-i][).]?$/.test(t)) i = t.charCodeAt(0) - 97;
    if (i < 0 && /^\d+$/.test(t)) i = Number(t);
    return choices[i] != null ? i : -1;
  };
  const readItem = (raw) => {
    if (!raw || typeof raw !== "object") return null;
    const base = { q: str(raw.q || raw.question), svg: raw.svg, hint: str(raw.hint), why: str(raw.why), topic: str(raw.topic) };
    if (raw.front != null) return { ...base, kind: "flip", front: str(raw.front), back: str(raw.back) };
    let choices = list(raw.choices).map(str).filter((c) => c !== "");
    let answer = raw.answer;
    const truth = /^(true|false)$/i.test(str(answer));
    if (!choices.length && raw.accept == null && truth) { choices = ["True", "False"]; answer = str(answer).toLowerCase() === "true" ? 0 : 1; }
    if (choices.length > 1) {
      const many = Array.isArray(answer);
      const right = [...new Set(list(answer).map((a) => indexOf(choices, a)))].filter((i) => i >= 0);
      return right.length ? { ...base, kind: many ? "many" : "one", choices: choices.slice(0, 9), right: right.filter((i) => i < 9) } : null;
    }
    const accept = list(raw.accept != null ? raw.accept : answer).map(str).filter(Boolean);
    return accept.length ? { ...base, kind: "typed", accept, unit: str(raw.unit), tolerance: raw.tolerance } : null;
  };

  // ---------------------------------------------------------------- crossword layout: by code, so crossings always agree
  const lay = (words, maxCols) => {
    const cells = {}, placed = [], loose = [];
    let box = [0, 0, 0, 0];
    const all = list(words).map((w) => ({ a: str(w && w.word).normalize("NFC").toUpperCase().replace(/[^\p{L}\p{N}]/gu, ""), clue: str(w && w.clue), topic: str(w && (w.topic || w.word)) }))
      .filter((w) => w.a).sort((a, b) => b.a.length - a.a.length);
    const place = (w) => {
      const a = w.a, n = a.length;
      let best;
      // d: 0 across, 1 down. A spot is refused when it would clash with or touch another word.
      const offer = (r, c, d) => {
        const dr = d, dc = 1 - d;
        if (cells[[r - dr, c - dc]] || cells[[r + dr * n, c + dc * n]]) return;
        let cross = 0;
        for (let i = 0; i < n; i++) {
          const y = r + dr * i, x = c + dc * i, cell = cells[[y, x]];
          if (cell) {
            if (cell.l !== a[i] || cell[d]) return;
            cross++;
          } else if (cells[[y + dc, x + dr]] || cells[[y - dc, x - dr]]) return;
        }
        const next = [Math.min(box[0], r), Math.min(box[1], c), Math.max(box[2], r + dr * (n - 1)), Math.max(box[3], c + dc * (n - 1))];
        const score = cross * 50 - (next[2] - next[0]) - (next[3] - next[1]) * 2;
        if (next[3] - next[1] < maxCols && next[2] - next[0] < maxCols + 4 && (!best || score > best.score)) best = { score, r, c, d, next };
      };
      if (n < 2 || n > maxCols) return false;
      if (!placed.length) offer(0, 0, 0);
      for (const key of Object.keys(cells)) {
        const [y, x] = key.split(",").map(Number);
        for (let i = 0; i < n; i++) if (a[i] === cells[key].l) { offer(y, x - i, 0); offer(y - i, x, 1); }
      }
      if (!best) return false;
      for (let i = 0; i < n; i++) {
        const key = [best.r + best.d * i, best.c + (1 - best.d) * i];
        (cells[key] || (cells[key] = { l: a[i] }))[best.d] = true;
      }
      box = best.next;
      Object.assign(w, { r: best.r, c: best.c, d: best.d });
      placed.push(w);
      return true;
    };
    // A word with no crossing yet may get one after later words are down.
    all.filter((w) => !place(w)).forEach((w) => { if (!place(w)) loose.push(w); });
    placed.sort((a, b) => a.r - b.r || a.c - b.c);
    let number_ = 0, last;
    for (const w of placed) { if (last !== w.r + "," + w.c) number_++; last = w.r + "," + w.c; w.n = number_; }
    return { cells, placed, loose, box };
  };

  // ---------------------------------------------------------------- the card
  let drawn = false, waiting;

  const rootNow = () => {
    const root = D.getElementById("apto-card") || D.body.appendChild(D.createElement("div"));
    root.id = "apto-card";
    return root;
  };

  const render = (data) => {
    if (drawn || !data || typeof data !== "object") return;
    if (!D.body) { D.addEventListener("DOMContentLoaded", () => render(data)); return; }
    drawn = true;
    clearInterval(waiting);
    const root = rootNow();
    root.innerHTML = "";
    el(root, "style").textContent = CSS;

    // Header: the mark left, the light and dark switch right.
    const head = el(root, "div", "head");
    // The apto mark: 12 dots around one, the coordinates of APTO_MARK_SVG.
    head.innerHTML = '<svg width="24" height="24" viewBox="0 0 32 32" role="img" aria-label="apto" style="fill:var(--ap-logo)"><circle cx="16" cy="16" r="4"/>' +
      "28,16 26,22 22,26 16,28 10,26 6,22 4,16 6,10 10,6 16,4 22,6 26,10".split(" ").map((p) => '<circle cx="' + p.split(",")[0] + '" cy="' + p.split(",")[1] + '" r="2"/>').join("") + "</svg>";
    const toggle = button(head, "", "mode");
    const progressBox = el(root, "div", "prog");
    const progress = el(progressBox, "i");
    const top = el(root, "div"), main = el(root, "div");
    const bar = el(root, "div", "bar"), act = el(bar, "div", "act");
    const end = el(root, "div");

    let dark = false, chosen = false, broke = false;
    const themeWatchers = [], sizeWatchers = [];
    const safe = (fn, ...args) => {
      const oops = (error) => {
        console.warn(error);
        if (broke) return;
        broke = true;
        el(end, "p", "note", "Part of this card could not be drawn. The rest still works.");
      };
      try {
        const out = fn(...args);
        if (out && out.catch) out.catch(oops);
      } catch (error) { oops(error); }
    };
    const paint = (next) => {
      dark = next;
      const colors = PALETTE[dark ? "dark" : "light"];
      for (const k of Object.keys(colors)) root.style.setProperty("--ap-" + k, colors[k]);
      root.style.colorScheme = dark ? "dark" : "light";
      root.className = dark ? "d" : "";
      toggle.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">' +
        (dark ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>' : '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>') +
        "</svg><span>" + (dark ? "Light" : "Dark") + "</span>";
      themeWatchers.forEach((fn) => safe(fn, dark));
    };
    const follow = () => {
      if (chosen) return;
      const theme = W.openai && W.openai.theme;
      paint(theme ? theme === "dark" : !!(W.matchMedia && W.matchMedia("(prefers-color-scheme: dark)").matches));
    };
    toggle.onclick = () => { chosen = true; paint(!dark); };
    W.addEventListener("openai:set_globals", follow);
    follow();

    // ---------- score and the one result line
    const marks = [], collectors = [];
    let done = false, finishButton = null;
    const setProgress = (n) => { progress.style.transform = "scaleX(" + Math.max(0, Math.min(1, n || 0)) + ")"; };
    const offerFinish = (label, cls) => {
      if (!finishButton) finishButton = button(bar, "", "", () => finish());
      finishButton.innerHTML = label;
      finishButton.className = "fin " + (cls || "");
      finishButton.hidden = false;
    };
    const mark = (topic, ok) => {
      if (done) return -1;
      marks.push([topic, !!ok]);
      if (!finishButton) offerFinish("Finish now");
      return marks.length - 1;
    };

    const finish = () => {
      if (done) return;
      const results = marks.concat(...collectors.map((c) => c()));
      if (!results.length) {
        if (!end.querySelector(".none")) el(end, "p", "note none", "Answer at least one first.");
        return;
      }
      done = true;
      const right = [], missed = [];
      for (const [topic, ok] of results) (ok ? right : missed).push(clean(topic) || clean(data.topic) || "item");
      const score = right.length + "/" + results.length;
      const line = "Save this to apto. apto result: " + (clean(data.activity) || "quiz") + " | " + (clean(data.topic) || "study") + " | " + score +
        " | missed: " + missed.join("; ") + " | right: " + right.join("; ") + " | attempt: " + (Math.random().toString(36).slice(2) + "00000000").slice(0, 10);
      top.hidden = true;
      bar.hidden = true;
      main.innerHTML = end.innerHTML = "";
      setProgress(1);
      const box = el(main, "div", "in");
      el(box, "p", "meta", fmt(data.topic));
      el(box, "div", "score", right.length + " of " + results.length);
      for (const [name, names] of [["Missed", missed], ["Right", right]]) {
        if (!names.length) continue;
        el(box, "div", "lab", name);
        const rows = el(box, "div", "list");
        // A topic answered several times is one row with its count.
        for (const t of new Set(names)) {
          const n = names.filter((x) => x === t).length;
          el(rows, "div", "", fmt(t) + (n > 1 ? ' <span class="tag">' + n + " answers</span>" : ""));
        }
      }
      const note = el(box, "p", "note"), actions = el(box, "div", "bar");
      let failed = false;
      const fail = () => {
        if (failed) return;
        failed = true;
        note.textContent = "This could not be sent. Copy the line and paste it into the chat.";
        const text = el(box, "p", "line", esc(line));
        const copy = button(actions, "Copy", "go", () => {
          W.getSelection().selectAllChildren(text);
          if (D.execCommand("copy")) copy.textContent = "Copied";
        });
      };
      const send = () => {
        try {
          const sent = W.openai.sendFollowUpMessage({ prompt: line });
          if (sent && sent.catch) sent.catch(fail);
          note.textContent = "Sent to the chat. If ChatGPT asks, press Send so apto keeps it.";
        } catch (error) { fail(); }
      };
      send();
      // The student may have closed ChatGPT's Send box: the same line, same attempt, can go again.
      if (!failed) button(actions, "Send again", "", send);
    };

    // ---------- free drawing
    const api = {
      mark: (topic, ok) => { mark(topic, ok); },
      finish: () => finish(),
      get dark() { return dark; },
      get colors() { const c = PALETTE[dark ? "dark" : "light"]; return { ...c, muted: c.mu, accent: c.acc }; },
      get width() { return top.clientWidth || root.clientWidth; },
      onTheme: (fn) => { themeWatchers.push(fn); safe(fn, dark); },
      // A canvas that stays sharp on dense screens; onResize(fn) draws now and again after a resize or theme change.
      canvas: (height) => {
        const box = api.box || top;
        const canvas = el(box, "canvas");
        const out = { canvas, ctx: canvas.getContext("2d"), width: 0, height: Number(height) || 240 };
        const size = () => {
          const ratio = W.devicePixelRatio || 1;
          out.width = box.clientWidth || api.width;
          canvas.width = Math.round(out.width * ratio);
          canvas.height = Math.round(out.height * ratio);
          canvas.style.width = out.width + "px";
          canvas.style.height = out.height + "px";
          out.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        };
        size();
        out.onResize = (fn) => {
          const again = () => { size(); safe(fn, out); };
          sizeWatchers.push(again);
          themeWatchers.push(() => again());
          safe(fn, out);
        };
        return out;
      },
    };
    if (typeof data.draw === "function") {
      const part = el(top, "div", "part");
      api.box = part;
      safe(data.draw, part, api);
    }

    // ---------- concept map, top to bottom
    const drawMap = (map) => {
      const nodes = new Map();
      for (const n of list(map && map.nodes)) if (n && n.id != null && !nodes.has(str(n.id))) nodes.set(str(n.id), { label: str(n.label || n.id), note: str(n.note), out: [], layer: 0 });
      if (!nodes.size) return;
      const edges = list(map.edges).filter((e) => e && nodes.has(str(e.from)) && nodes.has(str(e.to)) && str(e.from) !== str(e.to));
      for (const e of edges) nodes.get(str(e.from)).out.push(str(e.to));
      // Depth first: an edge back to an ancestor is ignored for layering, so a cycle cannot loop.
      const state = {}, order = [], down = [];
      const visit = (id) => {
        state[id] = 1;
        for (const to of nodes.get(id).out) {
          if (state[to] === 1) continue;
          if (!state[to]) visit(to);
          down.push([id, to]);
        }
        state[id] = 2;
        order.unshift(id);
      };
      for (const id of nodes.keys()) if (!state[id]) visit(id);
      for (const id of order) for (const [from, to] of down) if (from === id) nodes.get(to).layer = Math.max(nodes.get(to).layer, nodes.get(from).layer + 1);
      // A box nothing points to sits just above what it points to, not at the very top with a long line.
      const pointed = new Set(down.map((e) => e[1]));
      for (const [id, n] of nodes) {
        const below = down.filter((e) => e[0] === id).map((e) => nodes.get(e[1]).layer);
        if (!pointed.has(id) && below.length) n.layer = Math.min(...below) - 1;
      }
      const part = el(top, "div", "part"), holder = el(part, "div", "map");
      const lines = D.createElementNS("http://www.w3.org/2000/svg", "svg");
      holder.appendChild(lines);
      const layers = [];
      for (const [id, n] of nodes) (layers[n.layer] || (layers[n.layer] = [])).push(id);
      const at = {};
      const about = el(part, "div", "about");
      about.hidden = true;
      let open = null;
      for (const ids of layers.filter(Boolean)) {
        // Keep a box near its parents, so fewer lines cross.
        const pull = (id) => { const xs = down.filter((e) => e[1] === id && at[e[0]]).map((e) => at[e[0]].i); return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 1e6; };
        const row = el(holder, "div", "row");
        ids.map((id) => [pull(id), id]).sort((a, b) => a[0] - b[0]).forEach(([, id], i) => {
          const n = nodes.get(id);
          const b = button(row, fmt(n.label), "node", () => {
            if (open) open.setAttribute("aria-pressed", "false");
            open = open === b ? null : b;
            about.hidden = !open;
            if (!open) return;
            b.setAttribute("aria-pressed", "true");
            const links = edges.filter((e) => str(e.from) === id || str(e.to) === id)
              .map((e) => "<p class=meta>" + fmt(nodes.get(str(e.from)).label) + " " + fmt(e.label || "leads to") + " " + fmt(nodes.get(str(e.to)).label) + "</p>").join("");
            about.innerHTML = "<b>" + fmt(n.label) + "</b><p>" + fmt(n.note) + "</p>" + links;
            about.className = "about in";
          });
          b.dataset.id = id;
          b.setAttribute("aria-pressed", "false");
          at[id] = { b, i };
        });
      }
      const tags = [];
      const connect = () => {
        const base = holder.getBoundingClientRect();
        if (!base.width) return;
        lines.setAttribute("width", base.width);
        lines.setAttribute("height", base.height);
        let paths = "";
        tags.splice(0).forEach((t) => t.remove());
        const taken = [...holder.querySelectorAll(".node")].map((n) => n.getBoundingClientRect());
        for (const e of edges) {
          const a = at[str(e.from)].b.getBoundingClientRect(), b = at[str(e.to)].b.getBoundingClientRect();
          const downward = b.top >= a.bottom;
          const x1 = a.left + a.width / 2 - base.left, y1 = (downward ? a.bottom : a.top) - base.top;
          const x2 = b.left + b.width / 2 - base.left, y2 = (downward ? b.top : b.bottom) - base.top;
          const mid = (y1 + y2) / 2, tip = downward ? -6 : 6;
          paths += '<path d="M' + x1 + " " + y1 + "C" + x1 + " " + mid + " " + x2 + " " + mid + " " + x2 + " " + y2 + '"/><path d="M' + (x2 - 4) + " " + (y2 + tip) + "L" + x2 + " " + y2 + "L" + (x2 + 4) + " " + (y2 + tip) + '"/>';
          if (!e.label) continue;
          // The word sits in the gap just above its target; one that would cover another word is left to the tap note.
          const tag = el(holder, "span", "edge", fmt(e.label));
          const x = x2 + (x1 - x2) * 0.2, y = y2 + (downward ? -20 : 20);
          tag.style.left = x + "px";
          tag.style.top = y + "px";
          const half = tag.offsetWidth / 2;
          tag.style.left = Math.max(half, Math.min(base.width - half, x)) + "px";
          const r = tag.getBoundingClientRect();
          if (taken.some((o) => r.left < o.right && o.left < r.right && r.top < o.bottom && o.top < r.bottom)) tag.remove();
          else { taken.push(r); tags.push(tag); }
        }
        lines.innerHTML = '<g fill="none" style="stroke:var(--ap-mu)" stroke-width="1.2">' + paths + "</g>";
      };
      sizeWatchers.push(connect);
      connect();
    };
    if (data.map) safe(drawMap, data.map);

    // ---------- crossword
    const items = list(data.items).map((raw) => { try { return readItem(raw); } catch (error) { return null; } }).filter(Boolean);
    const drawWords = (words) => {
      const part = el(top, "div", "part");
      const grid_ = lay(words, Math.max(8, Math.min(18, Math.floor((part.clientWidth || 700) / 30))));
      const all = grid_.placed.concat(grid_.loose);
      if (!all.length) return;
      const box = el(part, "div", "xw");
      const [minRow, minCol, , maxCol] = grid_.box, cols = maxCol - minCol + 1;
      const grid = el(box, "div", "grid"), clues = el(box, "div", "clues");
      if (grid_.placed.length) {
        grid.style.gridTemplateColumns = "repeat(" + cols + ",minmax(0,1fr))";
        grid.style.width = cols * 36 + "px";
      }
      // Beside the clues when there is room: the squares give up some size before the clues drop below.
      const room = part.clientWidth;
      if (room >= 620 && grid_.placed.length) grid.style.width = Math.min(cols * 36, Math.max(cols * 28, room - 260)) + "px";
      const inputs = {};
      let way = 0, tapped = null;
      const typed = (w) => w.at.map((i) => i.value.normalize("NFC").toUpperCase().replace(/[^\p{L}\p{N}]/gu, "")).join("");
      const full = (w) => typed(w).length >= w.a.length;
      const count = () => { if (!items.length) setProgress(all.filter(full).length / all.length); };
      const step = (r, c, d, by) => {
        const next = inputs[[r + d * by, c + (1 - d) * by]];
        if (next) { way = d; next.focus(); }
        return next;
      };
      for (const key of Object.keys(grid_.cells)) {
        const [r, c] = key.split(",").map(Number), cell = grid_.cells[key];
        const square = el(grid, "div", "sq");
        square.style.gridArea = r - minRow + 1 + "/" + (c - minCol + 1);
        const input = (inputs[key] = el(square, "input"));
        input.dataset.a = cell.l;
        input.autocomplete = "off";
        input.setAttribute("aria-label", "row " + (r - minRow + 1) + " column " + (c - minCol + 1));
        input.onfocus = () => { if (!cell[way]) way = 1 - way; input.select(); };
        // A second tap on a crossing turns the typing direction.
        input.onclick = () => { if (tapped === input && cell[1 - way]) way = 1 - way; tapped = input; input.select(); };
        input.oninput = () => {
          input.value = [...input.value].slice(-1).join("");
          input.className = "";
          count();
          if (input.value) step(r, c, way, 1);
        };
        input.onkeydown = (e) => {
          const arrow = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].indexOf(e.key);
          if (arrow >= 0) { e.preventDefault(); step(r, c, arrow >> 1, (arrow % 2) * 2 - 1); }
          else if (e.key === "Backspace" && !input.value) {
            e.preventDefault();
            const back = step(r, c, way, -1);
            if (back) { back.value = ""; count(); }
          }
        };
      }
      for (const w of grid_.placed) {
        const first = inputs[[w.r, w.c]].parentNode;
        if (!first.querySelector("small")) el(first, "small", "", String(w.n));
        w.at = [...w.a].map((l, i) => inputs[[w.r + w.d * i, w.c + (1 - w.d) * i]]);
      }
      const clue = (w) => fmt(w.clue) + ' <span class="tag">(' + [...w.a].length + ")</span>";
      ["Across", "Down"].forEach((name, d) => {
        const some = grid_.placed.filter((w) => w.d === d);
        if (!some.length) return;
        el(clues, "div", "lab", name);
        for (const w of some) el(clues, "p", "", "<b>" + w.n + ".</b> " + clue(w));
      });
      // Words that could not cross stay playable as a clue and a box.
      if (grid_.loose.length) el(clues, "div", "lab", grid_.placed.length ? "Also" : "Words");
      for (const w of grid_.loose) {
        el(clues, "p", "", clue(w));
        const input = el(clues, "input");
        input.dataset.a = w.a;
        input.setAttribute("aria-label", "answer");
        input.oninput = () => { input.className = ""; count(); };
        w.at = [input];
      }
      // With questions below, the grid keeps its own row; alone, one row holds Check answers and Finish.
      button(items.length ? el(part, "div", "bar") : act, "Check answers", "", () => {
        for (const i of box.querySelectorAll("input")) i.className = !i.value ? "" : i.value.normalize("NFC").toUpperCase() === i.dataset.a ? "ok" : "no";
      });
      // Only words filled in count, so an untouched one is never saved as missed.
      collectors.push(() => all.filter(full).map((w) => [w.topic, typed(w) === w.a]));
      offerFinish("Finish", items.length ? "" : "go");
    };
    if (data.words) safe(drawWords, data.words);

    // ---------- questions and cards, one at a time
    let at = 0, keys = null;
    const show = (moved) => {
      const item = items[at], last = at === items.length - 1;
      setProgress(at / items.length);
      main.innerHTML = act.innerHTML = "";
      if (finishButton) offerFinish(collectors.length ? "Finish" : "Finish now");
      const box = el(main, "div", "in");
      el(box, "p", "meta", (data.topic ? fmt(data.topic) + " · " : "") + (at + 1) + " of " + items.length);
      const picture = item.svg && safeSvg(item.svg);
      if (picture) el(box, "div", "pic").appendChild(picture);
      const next = () => { at++; if (at < items.length) show(true); else finish(); };
      const onward = () => {
        const b = button(act, last ? "Finish" : "Next", "go", next);
        // One Finish on screen is enough.
        if (last && finishButton) finishButton.hidden = true;
        b.focus({ preventScroll: true });
      };
      const settle = (ok) => {
        setProgress((at + 1) / items.length);
        return mark(item.topic, ok);
      };
      const explain = (lead) => {
        if (lead || item.why) el(box, "p", "say in", (lead ? "<b>" + lead + "</b> " : "") + fmt(item.why));
      };
      const hint = () => {
        if (!item.hint) return;
        const b = button(act, "Hint", "", () => { b.remove(); el(box, "p", "hint in", fmt(item.hint)); });
      };

      if (item.kind === "flip") {
        if (item.q) el(box, "p", "q", fmt(item.q));
        const card = button(box, "<span>" + fmt(item.front) + "</span>", "flip", () => {
          card.onclick = null;
          el(card, "span", "back in", fmt(item.back));
          act.innerHTML = "";
          const rate = (label, cls, ok) => button(act, label, cls, () => { settle(ok); next(); });
          const got = rate("Got it", "go", true), still = rate("Still learning", "", false);
          keys = { pick: (n) => [still, got][n], enter: got };
          got.focus({ preventScroll: true });
        });
        keys = { pick: () => null, enter: card };
        hint();
        return;
      }

      el(box, "p", "q", fmt(item.q));
      if (item.kind === "typed") {
        const row = el(box, "div", "type"), input = el(row, "input");
        input.setAttribute("aria-label", "Your answer");
        input.placeholder = "Your answer";
        input.autocomplete = "off";
        if (item.unit) el(row, "span", "tag", fmt(item.unit));
        let answered = false;
        const check = button(act, "Check", "go", () => {
          if (answered || !input.value.trim()) return;
          answered = true;
          const ok = typedRight(input.value, item);
          input.readOnly = true;
          input.className = ok ? "ok" : "no";
          act.innerHTML = "";
          explain(ok ? "Right." : "Not quite. Answer: " + fmt(item.accept[0]) + (item.unit ? " " + fmt(item.unit) : "") + ".");
          const id = settle(ok);
          onward();
          if (!ok && id >= 0) {
            const mine = button(act, "I was right", "", () => {
              marks[id][1] = true;
              input.className = "ok";
              mine.remove();
              el(box, "p", "hint in", "Counted as right.");
            });
          }
        });
        input.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); check.click(); } };
        keys = { pick: () => null, enter: check };
        if (moved) input.focus({ preventScroll: true });
        hint();
        return;
      }

      const many = item.kind === "many", picked = new Set();
      let answered = false;
      if (many) el(box, "p", "meta", "Choose every answer that applies.");
      const options = el(box, "div", "opts");
      const buttons = item.choices.map((choice, i) => button(options, '<span class="key">' + "ABCDEFGHI"[i] + '</span><span class="tx">' + fmt(choice) + "</span>", "opt"));
      const grade = () => {
        if (answered) return;
        answered = true;
        const ok = picked.size === item.right.length && item.right.every((i) => picked.has(i));
        buttons.forEach((b, i) => {
          const is = item.right.includes(i), mine = picked.has(i);
          b.removeAttribute("aria-pressed");
          b.setAttribute("aria-disabled", "true");
          if (is) b.classList.add("ok");
          else if (mine) b.classList.add("no");
          if (is || mine) el(b, "span", "tag", is ? (mine ? "Your pick, correct" : "Correct answer") : "Your pick");
        });
        act.innerHTML = "";
        explain(ok ? "Right." : "Not quite.");
        settle(ok);
        onward();
        keys = { pick: () => null };
      };
      buttons.forEach((b, i) => {
        if (many) b.setAttribute("aria-pressed", "false");
        b.onclick = () => {
          if (answered) return;
          if (!many) { picked.add(i); grade(); return; }
          if (picked.has(i)) picked.delete(i); else picked.add(i);
          b.setAttribute("aria-pressed", String(picked.has(i)));
        };
      });
      const check = many ? button(act, "Check", "go", () => { if (picked.size) grade(); }) : null;
      keys = { pick: (n) => buttons[n], enter: check };
      hint();
    };

    // 1 to 9 or A to I picks, Enter goes on. A focused button or box already handles its own Enter.
    D.addEventListener("keydown", (e) => {
      const tag = e.target.tagName;
      if (done || !keys || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(tag)) return;
      const k = e.key.toLowerCase();
      let b = null;
      if (k === "enter") {
        if (tag === "BUTTON") return;
        b = keys.enter || act.querySelector(".go");
      } else if (/^[1-9a-i]$/.test(k)) b = keys.pick(k > "9" ? k.charCodeAt(0) - 97 : Number(k) - 1);
      if (b) { e.preventDefault(); b.click(); }
    });

    if (items.length) safe(show, false);
    else if (!top.firstChild) el(main, "p", "note", "This card arrived without anything to show. Ask for it again.");
    // The line keeps its space when there is nothing to count, so the header never sits on the content.
    if (!items.length && !collectors.length) progressBox.classList.add("off");

    let width = root.clientWidth;
    const resized = () => {
      if (root.clientWidth === width) return;
      width = root.clientWidth;
      sizeWatchers.forEach((fn) => safe(fn));
    };
    if (W.ResizeObserver) new ResizeObserver(resized).observe(root);
    else W.addEventListener("resize", resized);
  };

  W.apto = render;

  // The data may be set already, or a little later.
  const start = () => {
    if (W.aptoCard) { render(W.aptoCard); return; }
    const began = Date.now();
    waiting = setInterval(() => {
      if (W.aptoCard) render(W.aptoCard);
      else if (Date.now() - began >= 10000) {
        clearInterval(waiting);
        if (drawn) return;
        const root = rootNow();
        root.textContent = "The questions for this card did not arrive. Ask for it again.";
      }
    }, 60);
  };
  if (D.body) start();
  else D.addEventListener("DOMContentLoaded", start);
})();
