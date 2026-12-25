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
  // ChatGPT draws with the host's variable names, and the host fills some with near-invisible greys and a navy. Here they all mean apto's colours.
  // Every name reads as text, "muted" included. A colour written out in the drawing itself is left as written.
  const HOST_NAMES = Object.entries({
    ink: "foreground text text-primary ink fg heading color-text text-color card-foreground secondary-foreground popover-foreground",
    mu: "muted muted-foreground text-secondary text-muted secondary-text",
    acc: "accent primary ring color-accent color-primary",
    card: "card surface surface-secondary secondary panel",
    bg: "background bg popover",
    line: "border line input divider",
    track: "track",
    on: "primary-foreground accent-foreground",
  }).map(([ours, names]) => names.split(" ").map((n) => "--" + n + ":var(--ap-" + ours + ")").join(";")).join(";");

  // "&" stands for #apto-card. Element rules use :where so whatever ChatGPT draws can restyle them, while the host's own element colours lose.
  const CSS = `
html,body{background:transparent!important;margin:0!important;padding:0!important}
&{display:block;box-sizing:border-box;width:100%;max-width:800px;background:var(--ap-bg);color:var(--ap-ink);border:1px solid var(--ap-line);border-radius:18px;padding:18px 24px 20px;font:400 15px/22px Inter,system-ui,-apple-system,"Segoe UI",sans-serif;overflow-wrap:anywhere;text-align:left;accent-color:var(--ap-acc);__HOST__}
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
div:where(&) input:is([type=range],[type=checkbox],[type=radio]){min-height:0;padding:0;margin:4px 6px 4px 0;border:0;border-radius:0;background:none;vertical-align:middle;accent-color:var(--ap-acc)}
div:where(&) input[type=range]{display:block;width:100%;height:24px;margin:8px 0}
div:where(&) input:is([type=checkbox],[type=radio]){width:18px;height:18px}
& .head{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:36px}
& .head svg{display:block;flex:none}
& .mode::after{content:"";position:absolute;inset:-4px}
& .mode{position:relative;display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 14px;font-size:13px}
& .prog{height:4px;border-radius:4px;background:var(--ap-track);overflow:hidden;margin:12px 0 16px}
& .prog i{display:block;height:4px;background:var(--ap-acc);transform:scaleX(0);transform-origin:left;transition:transform .24s cubic-bezier(.2,.7,.2,1)}
& .prog.off{background:transparent}
& .meta{color:var(--ap-mu);font-size:13px;line-height:17px;margin:0 0 6px;font-variant-numeric:tabular-nums}
& .q{font-size:20px;line-height:28px;font-weight:400;letter-spacing:-.015em;margin:0 0 14px}
& .opts{display:grid;grid-template-columns:minmax(0,1fr);gap:8px}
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
& .row{position:relative;display:flex;flex-wrap:wrap;justify-content:space-evenly;gap:12px;margin-top:52px}
& .wide .row{margin-top:38px}
& .row:first-of-type{margin-top:0}
& .node,& .node:hover{position:relative;z-index:1;border-radius:12px;background:var(--ap-card);min-width:88px;max-width:190px;padding:10px 14px;text-align:center}
& .wide .node,& .wide .node:hover{min-width:150px;max-width:230px}
& .node[aria-pressed=true]{border:2px solid var(--ap-acc)}
& .edge{width:max-content;max-width:150px;position:absolute;z-index:2;transform:translate(-50%,-50%);background:var(--ap-bg);color:var(--ap-mu);border-radius:6px;padding:0 6px;font-size:12px;line-height:16px;max-width:130px;text-align:center}
& .about{border:1px solid var(--ap-line);border-radius:16px;padding:12px 16px;margin-top:14px}
& canvas{display:block;max-width:100%}
& .stage{position:relative;margin:0 0 4px}
& .stage canvas{width:100%;border-radius:16px;touch-action:pan-y;cursor:grab}
& pre{display:block;max-width:100%;margin:0;padding:12px 14px;overflow-x:auto;white-space:pre;overflow-wrap:normal;word-break:normal;tab-size:4;text-align:left;background:var(--ap-card);border:1px solid var(--ap-line);border-radius:10px;font:400 13px/20px ui-monospace,SFMono-Regular,Consolas,monospace;color:var(--ap-ink)}
& pre code{font:inherit;background:none;padding:0;white-space:pre}
& code{font:400 .92em ui-monospace,SFMono-Regular,Consolas,monospace;background:var(--ap-card);border-radius:4px;padding:1px 4px;white-space:pre-wrap;letter-spacing:0}
& .given{margin:0 0 14px;min-width:0}
& .passage{line-height:24px}
& .tbl{overflow-x:auto}
& table{border-collapse:collapse;font-size:14px;overflow-wrap:normal}
& th,& td{border:1px solid var(--ap-line);padding:6px 10px;text-align:left;vertical-align:top}
& th{background:var(--ap-card);font-weight:600}
& .opts>*,& .flip>*,& .tx{min-width:0;max-width:100%}
& .l3{position:absolute;transform:translate(-50%,-50%);background:var(--ap-bg);color:var(--ap-ink);border:1px solid var(--ap-line);border-radius:999px;padding:1px 8px;font-size:12px;line-height:16px;white-space:nowrap;pointer-events:none}
& .in{animation:ap-in .24s cubic-bezier(.2,.7,.2,1)}
@keyframes ap-in{from{opacity:0;transform:translateY(8px)}}
@media (max-width:480px){& {padding:14px 14px 16px}& .q{font-size:18px;line-height:26px}}
@media (prefers-reduced-motion:reduce){& *{animation:none!important;transition:none!important}}
`.replace(/__HOST__/, HOST_NAMES).replace(/&/g, "#apto-card");

  // ---------------------------------------------------------------- 3D
  // Loaded only when a drawing asks for it. One pinned module, so there is one THREE.
  const THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";
  const stillness = () => !!(W.matchMedia && W.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const stage = (box, options) => {
    const wrap = el(box, "div", "stage"), waitingLine = el(wrap, "p", "meta", "Loading the model");
    // A failure says so once and never comes back, so the code that needs the model stops there and the rest of the card works.
    const gone = (error) => {
      console.warn(error);
      wrap.innerHTML = "";
      el(wrap, "p", "note", "The 3D model could not be shown here.");
      return new Promise(() => {});
    };
    return import(THREE_URL).then((THREE) => {
      const probe = D.createElement("canvas");
      if (!(probe.getContext("webgl2") || probe.getContext("webgl"))) return gone("no WebGL");
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      waitingLine.remove();
      const canvas = wrap.appendChild(renderer.domElement);
      canvas.tabIndex = 0;
      canvas.setAttribute("aria-label", "3D model. Drag or use the arrow keys to turn it.");
      const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, 1, 0.01, 10000);
      const turn = new THREE.Group(), root = new THREE.Group();
      turn.add(root);
      scene.add(turn, camera, new THREE.HemisphereLight(0xffffff, 0x555577, 1.7));
      // The key light travels with the camera, so the side facing the student is always lit.
      const key = new THREE.DirectionalLight(0xffffff, 1.6);
      key.position.set(1, 1.5, 2);
      camera.add(key);
      const labels = [];
      let distance = 8, zoom = 1, yaw = 0.5, pitch = 0.3, spin = 0, lift = 0, touched = false, seen = true, running = 0;
      const resize = () => {
        const width = wrap.clientWidth;
        if (!width) return;
        const height = Number(options.height) || Math.round(Math.max(240, Math.min(420, width * 0.6)));
        renderer.setPixelRatio(Math.min(W.devicePixelRatio || 1, 2));
        renderer.setSize(width, height, false);
        canvas.style.height = height + "px";
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
      };
      // Centres what is in root and backs the camera off until all of it fits.
      const frame = () => {
        resize();
        turn.rotation.set(0, 0, 0);
        root.position.set(0, 0, 0);
        turn.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(root);
        if (bounds.isEmpty()) return;
        const mid = bounds.getCenter(new THREE.Vector3()), ball = new THREE.Sphere();
        // How far it reaches sideways while turning, part by part, so a flat ring of orbits is not framed as if it were a ball.
        let wide = 0;
        root.traverse((o) => {
          if (!o.geometry) return;
          if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
          ball.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
          wide = Math.max(wide, Math.hypot(ball.center.x - mid.x, ball.center.z - mid.z) + ball.radius);
        });
        root.position.copy(mid).negate();
        const tall = (bounds.max.y - bounds.min.y) / 2, tan = Math.tan((camera.fov * Math.PI) / 360);
        // The view looks down a little, so width shows as some height too.
        distance = (Math.max(wide / (tan * camera.aspect), Math.max(tall + wide * 0.3, wide * 0.45) / tan) + wide * 0.3) * 1.06 || 8;
        camera.near = distance / 100;
        camera.far = distance * 20;
        camera.updateProjectionMatrix();
      };
      // A label is page text laid over the model: it always faces the student, follows the theme and stays sharp.
      const label = (text, position) => {
        const tag = el(wrap, "span", "l3", fmt(text));
        const object = position && position.isObject3D ? position : null;
        const point = new THREE.Vector3();
        if (Array.isArray(position)) point.fromArray(position);
        else if (position && !object) point.copy(position);
        const entry = { element: tag, object, position: point };
        labels.push(entry);
        return entry;
      };
      const world = new THREE.Vector3();
      const draw = () => {
        if (!canvas.isConnected) return dispose();
        running = requestAnimationFrame(draw);
        if (!seen) return;
        if (!touched && !stillness()) yaw += 0.003;
        yaw += spin;
        pitch = Math.max(-1.4, Math.min(1.4, pitch + lift));
        spin *= 0.9;
        lift *= 0.9;
        turn.rotation.set(pitch, yaw, 0);
        camera.position.set(0, 0, distance * zoom);
        renderer.render(scene, camera);
        const width = wrap.clientWidth, height = canvas.clientHeight;
        for (const l of labels) {
          if (l.object) l.object.getWorldPosition(world);
          else root.localToWorld(world.copy(l.position));
          world.project(camera);
          const half = l.element.offsetWidth / 2;
          l.element.hidden = world.z > 1;
          l.element.style.left = Math.max(half, Math.min(width - half, ((world.x + 1) / 2) * width)) + "px";
          l.element.style.top = Math.max(10, Math.min(height - 10, ((1 - world.y) / 2) * height)) + "px";
        }
      };
      // Drag turns, pinch and wheel zoom. touch-action leaves an up and down swipe to the page.
      const pointers = new Map();
      let gap = 0;
      const nearer = (factor) => { zoom = Math.max(0.35, Math.min(3, zoom * factor)); };
      canvas.onpointerdown = (e) => { touched = true; pointers.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); gap = 0; };
      canvas.onpointermove = (e) => {
        const last = pointers.get(e.pointerId);
        if (!last) return;
        pointers.set(e.pointerId, [e.clientX, e.clientY]);
        if (pointers.size === 1) { spin = (e.clientX - last[0]) * 0.008; lift = (e.clientY - last[1]) * 0.008; return; }
        const [a, b] = [...pointers.values()], now = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (gap && now) nearer(gap / now);
        gap = now;
      };
      canvas.onpointerup = canvas.onpointercancel = (e) => { pointers.delete(e.pointerId); gap = 0; };
      // The wheel zooms only once the student has taken hold of the model; before that it scrolls the page.
      canvas.addEventListener("wheel", (e) => { if (!touched) return; e.preventDefault(); nearer(e.deltaY > 0 ? 1.08 : 0.93); }, { passive: false });
      canvas.onkeydown = (e) => {
        const move = { ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0], ArrowUp: [0, -0.05], ArrowDown: [0, 0.05] }[e.key];
        if (move) { e.preventDefault(); touched = true; spin += move[0]; lift += move[1]; }
      };
      const sizes = W.ResizeObserver && new ResizeObserver(() => resize());
      if (sizes) sizes.observe(wrap);
      const sight = W.IntersectionObserver && new IntersectionObserver((list_) => { seen = list_[list_.length - 1].isIntersecting; });
      if (sight) sight.observe(canvas);
      const dispose = () => {
        cancelAnimationFrame(running);
        if (sizes) sizes.disconnect();
        if (sight) sight.disconnect();
        scene.traverse((o) => {
          if (o.geometry) o.geometry.dispose();
          list(o.material).forEach((m) => m.dispose());
        });
        renderer.dispose();
      };
      resize();
      running = requestAnimationFrame(draw);
      // Framed once the code after "await api.three()" has added its parts.
      setTimeout(frame);
      return { THREE, scene, camera, renderer, root, label, frame };
    }).catch(gone);
  };

  // ---------------------------------------------------------------- strings
  const str = (s) => (s == null ? "" : typeof s === "object" ? "" : String(s));
  const esc = (s) => str(s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  // ^ and _ become superscript and subscript only after a letter, a digit or a closing bracket; a snake_case word stays as typed.
  // Bold and italic only when the stars clearly pair around words, so 2*3*4 and x**2 stay as typed.
  const prose = (s) => esc(s)
    .replace(/(?<![\p{L}\p{N}*])\*\*(?=[\p{L}\p{N}])([^*\n]*?[\p{L}\p{N}.!?:)])\*\*(?![\p{L}\p{N}*])/gu, "<b>$1</b>")
    .replace(/(?<![\p{L}\p{N}*])\*(?=\p{L})([^*\n]*?[\p{L}\p{N}.!?)])\*(?![\p{L}\p{N}*])/gu, "<i>$1</i>")
    .replace(/(?<=[\p{L}\p{N})\]])([\^_])(?:\{([^{}]*)\}|([+-]?\d+|\p{L}(?!\p{L})|[+-]))/gu, (m, op, braced, one) => {
      const tag = op === "^" ? "sup" : "sub";
      return "<" + tag + ">" + (braced != null ? braced : one) + "</" + tag + ">";
    })
    .replace(/\r?\n/g, "<br>");
  const block = (code) => "<pre><code>" + esc(code) + "</code></pre>";
  // ``` fences and `inline code` are shown exactly as written; everything else is prose.
  const fmt = (s) => str(s).split(/(```[\s\S]*?```|`[^`\n]+`)/).map((part, i) => {
    if (!(i % 2)) return prose(part);
    if (!part.startsWith("```")) return "<code>" + esc(part.slice(1, -1)) + "</code>";
    return block(part.slice(3, -3).replace(/^[\w+#-]*\r?\n/, ""));
  }).join("");

  // What a question is about. A field this card does not know by name is still shown: code-like names as code, the rest as a passage,
  // and any other text field when the question points at "this code", "this passage" and the like. Never a field that gives the answer away.
  const KNOWN = /^(q|question|prompt|choices|accept|why|hint|topic|svg|front|back|unit|tolerance|casesensitive|type|kind|id|difficulty|code|text|table|name)$/i;
  const GIVES_AWAY = /answer|correct|solution|explain|explanation|rationale|feedback|reason|reveal|key$/i;
  const CODE_LIKE = /code|snippet|program|script|listing/i;
  const PASSAGE_LIKE = /passage|context|stimulus|equation|formula|data|excerpt|source|scenario|output|input|graph|figure|description|example/i;
  const POINTS_AT = /\b(this|these|the following|the (code|passage|table|data|graph|snippet|program|text|equation|excerpt)|below|above)\b/i;
  const isTable = (t) => Array.isArray(t) && t.length > 0 && t.every(Array.isArray);
  const blocks = (raw) => {
    const out = [], add = (kind, value) => out.push({ kind, value });
    if (str(raw.text)) add("text", str(raw.text));
    if (str(raw.code)) add("code", str(raw.code));
    if (isTable(raw.table)) add("table", raw.table);
    else if (str(raw.table)) add("code", str(raw.table));
    if (raw.q || raw.question) { if (str(raw.prompt)) add("text", str(raw.prompt)); }
    const points = POINTS_AT.test(str(raw.q || raw.question || raw.prompt));
    for (const [name, value] of Object.entries(raw)) {
      if (KNOWN.test(name) || GIVES_AWAY.test(name)) continue;
      if (isTable(value)) add("table", value);
      else if (!str(value) || typeof value !== "string") continue;
      else if (CODE_LIKE.test(name)) add("code", value);
      else if (PASSAGE_LIKE.test(name) || (points && !out.length)) add(/\n[ \t]/.test(value) ? "code" : "text", value);
    }
    return out;
  };
  const showBlock = (box, b) => {
    if (b.kind === "code") el(box, "div", "given", block(b.value.replace(/^```[\w+#-]*\r?\n|\r?\n?```$/g, "")));
    else if (b.kind === "text") el(box, "div", "given passage", fmt(b.value));
    else el(box, "div", "given tbl", "<table>" + b.value.map((row, i) => "<tr>" + row.map((cell) => { const t = i ? "td" : "th"; return "<" + t + ">" + fmt(cell) + "</" + t + ">"; }).join("") + "</tr>").join("") + "</table>");
  };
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
  // The same answer written another way counts; two different answers never become one.
  const RAISED = "⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁽⁾ⁿ", LOWERED = "₀₁₂₃₄₅₆₇₈₉₊₋₍₎";
  const plain = (s, exact) => {
    let t = str(s).trim()
      .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁽⁾ⁿ]+/g, (run) => "^{" + [...run].map((c) => "0123456789+-()n"[RAISED.indexOf(c)]).join("") + "}")
      .replace(/[₀-₉₊₋₍₎]/g, (c) => "0123456789+-()"[LOWERED.indexOf(c)])
      // Accents come off letters only, so a struck-through sign such as "≠" stays itself.
      .normalize("NFD").replace(/(?<=\p{L})\p{M}+/gu, "").normalize("NFC")
      .replace(/[−–—‐‑]/g, "-").replace(/[’′]/g, "'").replace(/\*\*/g, "^").replace(/π/g, " pi ")
      .replace(/√\s*\(/g, "sqrt(").replace(/√\s*(\d+(?:\.\d+)?|\p{L})/gu, "sqrt($1)")
      .replace(/_\{?(\d+)\}?/g, "$1");
    // ^{3} and ^(3) are ^3. A digit straight after stays a separate factor.
    t = t.replace(/\^\s*(?:\{\s*([+-]?[\p{L}\d.]+)\s*\}|\(\s*([+-]?[\p{L}\d.]+)\s*\))(\s*)(?=(\d)?)/gu, (m, a, b, gap, digit) => "^" + (a || b) + (digit ? "×" : gap))
      .replace(/\^\{([^{}]*)\}/g, "^($1)")
      // Between two numbers a times sign or a gap is kept, so 2*3 is never 23; anywhere else it is dropped.
      .replace(/(\d)(?:\s*[*·×⋅]\s*|\s+)(?=\d)/g, "$1×")
      .replace(/(?<!\d)×|×(?!\d)|[*·⋅]/g, "")
      .replace(/\s+/g, "")
      .replace(/[.?;:,]+$/, "").replace(/(?<=\p{L}{2})!+$/u, "");
    return exact ? t : t.toLowerCase();
  };
  const number = (s) => {
    let t = s;
    if (/^[+-]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) t = t.replace(/,/g, "");
    const part = /^([+-]?(?:\d+(?:\.\d*)?|\.\d+))\/(\d+(?:\.\d*)?)$/.exec(t);
    if (part) return Number(part[2]) ? Number(part[1]) / Number(part[2]) : null;
    return /^[+-]?(\d+(\.\d*)?|\.\d+)(e[+-]?\d+)?$/.test(t) ? Number(t) : null;
  };
  // "f'(x) =", "y =", "dy/dx =" in front of an answer says which thing it is; dropped when the accepted answer has no "=".
  const NAMED = /^\s*(?:d[a-z]\s*\/\s*d[a-z]|[a-z]{1,2}\s*['’′]{0,2}\s*(?:\(\s*[a-z]\s*\))?)\s*=(?!=)\s*(?=\S)/i;
  const typedRight = (typed, item) => {
    const exact = item.caseSensitive === true, unit = plain(item.unit, exact);
    const bare = (s) => { const t = plain(s, exact); return unit && t.endsWith(unit) ? t.slice(0, -unit.length) : t; };
    const slack = Math.abs(Number(item.tolerance) || 0);
    return item.accept.some((a) => {
      const mine = bare(str(a).includes("=") ? typed : str(typed).replace(NAMED, "")), want = bare(a);
      const n = number(mine), m = number(want);
      return mine !== "" && (n != null && m != null ? Math.abs(n - m) <= slack + Math.abs(m) * 1e-9 : mine === want);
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
    const base = { q: str(raw.q || raw.question || raw.prompt), blocks: blocks(raw), svg: raw.svg, hint: str(raw.hint), why: str(raw.why), topic: str(raw.topic) };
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
    return accept.length ? { ...base, kind: "typed", accept, unit: str(raw.unit), tolerance: raw.tolerance, caseSensitive: raw.caseSensitive === true } : null;
  };

  // ChatGPT often numbers its own questions, which shows the number twice beside "1 of 4". Only our own position is taken off,
  // and not before a month or a grammar word that makes it an ordinal ("3. Mai", "3. Person").
  const unnumber = (text, position) => {
    const m = /^\s*(\d{1,2})([.)])\s+(?=\S)/.exec(text);
    if (!m || Number(m[1]) !== position) return text;
    const rest = text.slice(m[0].length);
    return m[2] === "." && /^(januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember|jahrhundert|person)(?!\p{L})/iu.test(rest) ? text : rest;
  };

  // apto saves by topic. Without one of its own an item is named by what it tests, so different items stay apart.
  const same = (a, b) => clean(a).toLowerCase() === clean(b).toLowerCase();
  const firstWords = (s) => clean(str(s).replace(/```[\s\S]*?```/g, "").replace(/[{}^_`*]/g, "")).split(" ").slice(0, 6).join(" ").replace(/[\s.?!:,]+$/, "");
  const nameItems = (items, cardTopic) => {
    const own = items.map((item) => !!clean(item.topic) && !same(item.topic, cardTopic));
    items.forEach((item, i) => {
      if (own[i]) return;
      let name = "";
      if (item.kind === "flip") name = firstWords(item.front);
      else {
        const answer = clean(item.kind === "typed" ? item.accept[0] : item.right.map((n) => item.choices[n]).join(" and "));
        // "True" or a bare number names nothing.
        if (answer && answer.split(" ").length <= 4 && !/^(true|false|[-+]?[\d.,]+)$/i.test(answer)) name = answer;
        else if (/^(true|false|[-+]?[\d.,]+)$/i.test(answer)) name = firstWords(item.q);
      }
      item.name = name || cardTopic;
    });
    // Two different items never share a made-up name while their questions differ.
    const count = {};
    items.forEach((item, i) => { if (!own[i]) count[item.name] = (count[item.name] || 0) + 1; });
    items.forEach((item, i) => {
      if (own[i]) item.name = item.topic;
      else if (count[item.name] > 1) item.name = firstWords(item.q || item.front) || item.name;
    });
  };

  // ---------------------------------------------------------------- the order of the choices
  // ChatGPT puts the right answer first far too often, so choices are shuffled once per card, unless their order says something.
  const YES_NO = /^(true|false|yes|no|verdadero|falso|s[ií]|vrai|faux|oui|non)$/i;
  const ORDERED = /^\s*(?:[<>~≤≥=$€£+−-]*\s*\.?\d|(?:january|february|march|april|may|june|july|august|september|october|november|december|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b|(?:none|very low|low|medium|moderate|high|very high|small|large|first|second|third|fourth|fifth)\s*[.]?$)/i;
  const BY_PLACE = [
    /\b(all|none|both|neither|any|one|two|each) of (the )?(above|below|previous|preceding)\b|\b(all|none|both|neither) (of )?(the )?above\b|todas las anteriores|ninguna de las anteriores/i,
    /\bthe (first|second|third|fourth|fifth|last|former|latter) (one|two|three|choice|option|answer|statement)\b/i,
    /\b(?:[Cc]hoices?|[Oo]ptions?|[Aa]nswers?|[Ll]etters?) \(?[A-I]\b/,
    /\b(?:[Bb]oth|[Nn]either|[Ee]ither) \(?[A-I]\)? (?:and|or|nor) \(?[A-I]\b/,
    /(?<!\p{L} )\b[A-I] (?:and|or) [A-I](?: only\b| are (?:correct|right|true)\b|\s*$)/u,
    /(?:^|[.;:!?] )\(?[B-I]\)? is\b|\b[A-I] is (?:wrong|correct|right|incorrect)\b|\([A-I]\)/,
  ];
  const keepsOrder = (item, raw) => raw.keepOrder === true ||
    item.choices.every((c) => YES_NO.test(c.trim())) || item.choices.some((c) => YES_NO.test(c.trim()) && item.choices.length < 4) ||
    item.choices.every((c) => ORDERED.test(c)) ||
    [...item.choices, item.q, item.why, item.hint].some((text) => BY_PLACE.some((rule) => rule.test(text)));
  const shuffle = (item, random) => {
    const order = item.choices.map((c, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    item.choices = order.map((i) => str(item.choiceText[i]));
    item.right = item.right.map((i) => order.indexOf(i));
  };
  // The questions as they will be asked. data.seed fixes the order, for tests.
  const prepare = (data) => {
    let seed = (Math.abs(Math.floor(Number(data.seed))) % 2147483646) + 1;
    const random = data.seed == null ? Math.random : () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    if (data.seed != null) for (let i = 0; i < 8; i++) random();
    return list(data.items).map((raw, i) => {
      let item = null;
      try {
        item = readItem(raw);
        if (item) {
          item.q = unnumber(item.q, i + 1);
          if (item.front != null) item.front = unnumber(item.front, i + 1);
          if (item.choices && data.keepOrder !== true && !keepsOrder(item, raw)) { item.choiceText = item.choices; shuffle(item, random); delete item.choiceText; }
        }
      } catch (error) { console.warn(error); }
      if (!item) console.warn("apto card: item " + (i + 1) + " left out, it has no usable answer");
      return item;
    }).filter(Boolean);
  };

  // ---------------------------------------------------------------- crossword layout: by code, so crossings always agree
  // Words in one order, placed greedily.
  const layOrder = (all, maxCols) => {
    const cells = {}, placed = [], loose = [];
    let box = [0, 0, 0, 0];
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
    return { cells, placed, loose, box };
  };
  // Which order is tried decides which words fit: all orders up to 5 words, else 150 from a fixed seed, within 25 ms.
  // The most words placed wins, then the most compact.
  const lay = (words, maxCols) => {
    const all = words.map((w) => ({ ...w })).sort((a, b) => b.a.length - a.a.length);
    const orders = [all];
    if (all.length <= 5) {
      const permute = (head, rest) => rest.length ? rest.forEach((w, i) => permute([...head, w], rest.filter((x, j) => j !== i))) : orders.push(head);
      permute([], all);
    } else {
      let seed = 1;
      for (let n = 0; n < 150; n++) {
        const order = [...all];
        for (let i = order.length - 1; i > 0; i--) {
          seed = (seed * 48271) % 2147483647;
          const j = seed % (i + 1);
          [order[i], order[j]] = [order[j], order[i]];
        }
        orders.push(order);
      }
    }
    const began = performance.now();
    let best;
    for (const order of orders) {
      // Each try places its own copies.
      const out = layOrder(order.map((w) => ({ ...w })), maxCols);
      const [y0, x0, y1, x1] = out.box, size = (y1 - y0 + 1) * (x1 - x0 + 1) + (x1 - x0) * 2;
      const score = out.placed.length * 100000 - size;
      if (!best || score > best.score) best = { score, out };
      if (performance.now() - began > 18) break;
    }
    const { cells, placed, loose, box } = best.out;
    placed.sort((a, b) => a.r - b.r || a.c - b.c);
    let number_ = 0, last;
    for (const w of placed) { if (last !== w.r + "," + w.c) number_++; last = w.r + "," + w.c; w.n = number_; }
    return { cells, placed, loose, box };
  };

  // A word's topic when none was given: a word written in capitals is saved in normal case. A short one stays in capitals
  // only when the data writes it that way somewhere else ("DNA" in a clue).
  const readWords = (data) => {
    const rows = list(data.words).filter(Boolean);
    let elsewhere = "";
    try { elsewhere = JSON.stringify([data.topic, data.items, rows.map((w) => w.clue)]) || ""; } catch (error) { /* nothing to look in */ }
    return rows.map((w) => {
      const word = str(w.word).trim();
      let topic = str(w.topic);
      if (!topic) {
        const shouted = word === word.toUpperCase() && word !== word.toLowerCase();
        const kept = [...word].length <= 4 && new RegExp("(?<!\\p{L})" + word.replace(/[^\p{L}\p{N} ]/gu, "") + "(?!\\p{L})", "u").test(elsewhere);
        topic = shouted && !kept ? word.charAt(0) + word.slice(1).toLowerCase() : word;
      }
      return { a: word.normalize("NFC").toUpperCase().replace(/[^\p{L}\p{N}]/gu, ""), clue: str(w.clue), topic };
    }).filter((w) => w.a);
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
      quiet();
    };
    // A drawing with its own Finish button keeps the only one. Looked at after the drawing's own click has finished.
    const quiet = () => setTimeout(() => {
      if (finishButton && !items.length && !collectors.length && [...top.querySelectorAll("button")].some((b) => /^\s*finish\b/i.test(b.textContent))) finishButton.hidden = true;
    });
    const mark = (topic, ok) => {
      if (done) return -1;
      marks.push([topic, !!ok]);
      if (!finishButton) offerFinish("Finish now");
      else quiet();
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
      three: (options) => stage(api.box || top, options || {}),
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
      // A wide card gives the boxes more width and the rows less height.
      if (part.clientWidth >= 620) holder.classList.add("wide");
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
        tags.splice(0).forEach((t) => t.remove());
        const rects = new Map([...nodes.keys()].map((id) => [id, at[id].b.getBoundingClientRect()]));
        const drawn_ = edges.map((e) => ({ e, from: str(e.from), to: str(e.to), down: rects.get(str(e.to)).top >= rects.get(str(e.from)).bottom }));
        // Several arrows at one box each get their own point on its edge, in the order of the boxes they come from or go to.
        const port = (edge, mine, other) => {
          const side = mine === "to" ? edge.down : !edge.down;
          const share = drawn_.filter((d) => d[mine] === edge[mine] && (mine === "to" ? d.down : !d.down) === side)
            .sort((a, b) => rects.get(a[other]).left - rects.get(b[other]).left);
          const r = rects.get(edge[mine]);
          return r.left - base.left + r.width * (0.15 + 0.7 * (share.indexOf(edge) + 0.5) / share.length);
        };
        for (const d of drawn_) {
          const a = rects.get(d.from), b = rects.get(d.to);
          const x1 = port(d, "from", "to"), y1 = (d.down ? a.bottom : a.top) - base.top;
          const x2 = port(d, "to", "from"), y2 = (d.down ? b.top : b.bottom) - base.top;
          const mid = (y1 + y2) / 2;
          Object.assign(d, { x2, y2, tip: d.down ? -6 : 6, path: "M" + x1 + " " + y1 + "C" + x1 + " " + mid + " " + x2 + " " + mid + " " + x2 + " " + y2 });
          d.points = Array.from({ length: 41 }, (_, i) => {
            const t = i / 40, u = 1 - t;
            const x = u * u * u * x1 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x2;
            const y = u * u * u * y1 + 3 * u * u * t * mid + 3 * u * t * t * mid + t * t * t * y2;
            return [x, y];
          });
        }
        const paths = drawn_.map((d) => '<path data-end="' + Math.round(d.x2) + "," + Math.round(d.y2) + '" d="' + d.path + '"/><path d="M' + (d.x2 - 4) + " " + (d.y2 + d.tip) + "L" + d.x2 + " " + d.y2 + "L" + (d.x2 + 4) + " " + (d.y2 + d.tip) + '"/>').join("");
        // An edge word sits on its own line, clear of boxes, other words and every other line; with no such spot it is left to the tap note.
        const taken = [...rects.values()].map((r) => ({ left: r.left - base.left, right: r.right - base.left, top: r.top - base.top, bottom: r.bottom - base.top }));
        for (const d of drawn_) {
          if (!d.e.label) continue;
          const tag = el(holder, "span", "edge", fmt(d.e.label));
          const half = tag.offsetWidth / 2, tall = tag.offsetHeight / 2;
          // On its line first, then just beside it.
          const tries = [0, -half - 3, half + 3].flatMap((dx) => [20, 24, 16, 28, 12, 32, 8].map((i) => [d.points[i][0] + dx, d.points[i][1], d.points[i][0]]));
          const spot = tries.find(([cx, y, px]) => {
            const x = Math.max(half, Math.min(base.width - half, cx));
            const box = { left: x - half, right: x + half, top: y - tall, bottom: y + tall };
            return Math.abs(x - px) <= half + 4
              && !taken.some((o) => box.left < o.right && o.left < box.right && box.top < o.bottom && o.top < box.bottom)
              && !drawn_.some((o) => o !== d && o.points.some(([ox, oy]) => ox > box.left - 2 && ox < box.right + 2 && oy > box.top - 2 && oy < box.bottom + 2));
          });
          if (!spot) { tag.remove(); continue; }
          const x = Math.max(half, Math.min(base.width - half, spot[0]));
          tag.style.left = x + "px";
          tag.style.top = spot[1] + "px";
          taken.push({ left: x - half, right: x + half, top: spot[1] - tall, bottom: spot[1] + tall });
          tags.push(tag);
        }
        lines.innerHTML = '<g fill="none" style="stroke:var(--ap-mu)" stroke-width="1.2">' + paths + "</g>";
      };
      sizeWatchers.push(connect);
      connect();
    };
    if (data.map) safe(drawMap, data.map);

    // ---------- crossword
    const items = prepare(data);
    safe(nameItems, items, str(data.topic));
    const drawWords = () => {
      const part = el(top, "div", "part");
      const grid_ = lay(readWords(data), Math.max(8, Math.min(18, Math.floor((part.clientWidth || 700) / 30))));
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
    if (data.words) safe(drawWords);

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
      item.blocks.forEach((b) => showBlock(box, b));
      const next = () => { at++; if (at < items.length) show(true); else finish(); };
      const onward = () => {
        const b = button(act, last ? "Finish" : "Next", "go", next);
        // One Finish on screen is enough.
        if (last && finishButton) finishButton.hidden = true;
        b.focus({ preventScroll: true });
      };
      const settle = (ok) => {
        setProgress((at + 1) / items.length);
        return mark(item.name, ok);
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
          if (item.why) el(card, "span", "back in", fmt(item.why));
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
  render.typedRight = typedRight;
  render.prepare = prepare;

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
