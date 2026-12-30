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
  // Built-ins used all through the card, named once so the built file stays under its size limit.
  const { max: $max, min: $min, abs: $abs, round: $round, floor: $floor } = Math, $isList = Array.isArray, $pairs = Object.entries;
  const $yes = Boolean, $trim = (text) => text.trim(), $set = (rows) => new Set(rows);
  const $each = (rows, fn) => rows.forEach(fn), $push = (rows, ...more) => rows.push(...more);
  const $obj = (v) => typeof v === "object", $isText = (v) => typeof v === "string", $isFn = (v) => typeof v === "function", $isNum = (v) => typeof v === "number";
  const $String = String, $Math = Math, $map = (rows) => new Map(rows), $say = (node, text) => { node.textContent = text; };
  const $make = (tag) => D.createElement(tag), $drop = (node, ...names) => node.classList.remove(...names);
  const $shape = (name) => D.createElementNS($SVG, name);
  const $warn = (what) => console.warn(what), $finite = Number.isFinite, $assign = Object.assign;
  const $attr = (node, name, value) => node.setAttribute(name, value), $get = (node, name) => node.getAttribute(name);
  const $low = (text) => text.toLowerCase(), $cls = (node, name) => node.classList.add(name);
  const $on = (node, type, fn, how) => node.addEventListener(type, fn, how), $add = (node, child) => node.appendChild(child);
  const $PRESSED = "aria-pressed", $LABEL = "aria-label", $SVG = "http://www.w3.org/2000/svg", $stop = (event) => event.preventDefault(), $capitals = (text) => text.normalize("NFC").toUpperCase(), $letters = (text) => $capitals(text).replace(/[^\p{L}\p{N}]/gu, "");
  const $rect = (node) => node.getBoundingClientRect(), $flip = (node, name, on) => node.classList.toggle(name, on);
  const $all = (node, selector) => node.querySelectorAll(selector), $one = (node, selector) => node.querySelector(selector);

  // ---------------------------------------------------------------- the look (palette from look.ts; type, radii and motion from apto Craft)
  // A canvas does not read var() or currentColor. A colour named that way is looked up as it is set on a canvas of the
  // card's; every other value, and every canvas of the page's own, passes through untouched.
  const ink = { dark: false, known: new WeakMap() };
  const VARIABLE = /var\(|currentcolor/i;
  const colour = (canvas, value) => {
    if (!$isText(value) || !VARIABLE.test(value) || !canvas) return value;
    const inside = !!(canvas.closest && canvas.closest("#apto-card"));
    // One not placed anywhere yet can only mean the card's own names.
    if (!inside && (canvas.isConnected || !value.includes("--ap-"))) return value;
    let known = ink.known.get(canvas);
    if (!known || known.size > 200) ink.known.set(canvas, (known = $map()));
    let out = inside ? known.get(value) : undefined;
    if (out === undefined) {
      const style = W.getComputedStyle(canvas);
      out = value.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*))?\)|currentcolor/gi, (all, name, or) =>
        (name ? style.getPropertyValue(name).trim() || PALETTE[ink.dark ? "dark" : "light"][name.replace("--ap-", "")] || or : style.color) || all);
      if (inside) known.set(value, out);
    }
    return out;
  };
  const inkCanvases = () => {
    const proto = W.CanvasRenderingContext2D && W.CanvasRenderingContext2D.prototype;
    if (!proto) return;
    for (const key of ["fillStyle", "strokeStyle", "shadowColor"]) {
      const own = Object.getOwnPropertyDescriptor(proto, key);
      Object.defineProperty(proto, key, { ...own, set(value) { own.set.call(this, colour(this.canvas, value)); } });
    }
    for (const make of ["createLinearGradient", "createRadialGradient", "createConicGradient"]) {
      const create = proto[make];
      if (create) proto[make] = function (...args) {
        const canvas = this.canvas, gradient = create.apply(this, args), stop = gradient.addColorStop;
        gradient.addColorStop = (at, value) => stop.call(gradient, at, colour(canvas, value));
        return gradient;
      };
    }
  };
  inkCanvases();
  const PALETTE = {
    light: { bg: "#ffffff", card: "#f6f4ff", ink: "#1a1a2e", mu: "#55556b", line: "#d6d0fb", track: "#e7e3fd", acc: "#6a4cf0", on: "#ffffff", logo: "#5b3fe0" },
    // Dark text on the light violet: white on it would not reach 4.5 to 1.
    dark: { bg: "#14151c", card: "#1d1e29", ink: "#f1f1f6", mu: "#a9a9bd", line: "#3a3554", track: "#2b2840", acc: "#8b74ff", on: "#16141f", logo: "#a99bff" },
  };
  // ChatGPT draws with the host's variable names, and the host fills some with near-invisible greys and a navy. Here they all mean apto's colours.
  // Every name reads as text, "muted" included. A colour written out in the drawing itself is left as written.
  const HOST_NAMES = $pairs({
    ink: "foreground text text-primary ink fg heading color-text text-color card-foreground secondary-foreground popover-foreground",
    mu: "muted muted-foreground text-secondary text-muted secondary-text",
    acc: "accent primary ring color-accent color-primary",
    card: "card surface surface-secondary secondary panel",
    bg: "background bg popover",
    line: "border line input divider",
    track: "track",
    on: "primary-foreground accent-foreground",
  }).map(([ours, names]) => names.split(" ").map((n) => "--" + n + ":var(--ap-" + ours + ")").join(";")).join(";");

  // "&" stands for #apto-card, "~" for "var(--ap-" "^" for the thin line of a border, "|" for "div:where(&)" and "?" for "border-radius:", so the built file stays under its size limit. Element rules use :where so whatever ChatGPT draws can restyle them, while the host's own element colours lose.
  const CSS = `
html,body{background:transparent!important;margin:0!important;padding:0!important}\
&{display:block;box-sizing:border-box;width:100%;max-width:800px;background:~bg);color:~ink);border:^;?18px;padding:18px 24px 20px;font:400 15px/22px Inter,system-ui,-apple-system,"Segoe UI",sans-serif;overflow-wrap:anywhere;text-align:left;accent-color:~acc);__HOST__}\
& *{box-sizing:border-box}\
& [hidden]{display:none!important}\
| :is(h1,h2,h3,h4,h5,h6,p,li,div,span,label,small,b,i){color:inherit;font-family:inherit;letter-spacing:normal}\
| :is(h1,h2,h3,h4,p){margin:8px 0}\
| :is(button,input,select,textarea),| button:hover{font:500 14.5px/20px Inter,system-ui,sans-serif;color:~ink);background:transparent;border:^;?999px;min-height:44px;padding:8px 18px;margin:0;max-width:100%}\
| :is(input,textarea,select){?10px;font-weight:400;font-size:16px}\
& button{cursor:pointer;transition:transform .12s ease-out,opacity .12s ease-out}\
& button:active{transform:scale(.97)}\
& :focus-visible{outline:2px solid ~acc);outline-offset:2px}\
& input:focus{border-color:~acc)}\
| input:is([type=range],[type=checkbox],[type=radio]){min-height:0;padding:0;margin:4px 6px 4px 0;border:0;?0;background:none;vertical-align:middle;accent-color:~acc)}\
| input[type=range]{display:block;width:100%;height:24px;margin:8px 0}\
| input:is([type=checkbox],[type=radio]){width:18px;height:18px}\
& .head{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:36px}\
& .head svg{display:block;flex:none}\
& .mode::after{content:"";position:absolute;inset:-4px}\
& .mode{position:relative;display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 14px;font-size:13px}\
& .prog{height:4px;?4px;background:~track);overflow:hidden;margin:12px 0 16px}\
& .prog i{display:block;height:4px;background:~acc);transform:scaleX(0);transform-origin:left;transition:transform .24s cubic-bezier(.2,.7,.2,1)}\
& .prog.off{background:transparent}\
& .meta{color:~mu);font-size:13px;line-height:17px;margin:0 0 6px;font-variant-numeric:tabular-nums}\
& .q{font-size:20px;line-height:28px;font-weight:400;letter-spacing:-.015em;margin:0 0 14px}\
& .opts{display:grid;grid-template-columns:minmax(0,1fr);gap:8px}\
& .opt{display:flex;align-items:center;gap:12px;width:100%;min-height:48px;?10px;text-align:left;padding:10px 14px;font-weight:400;font-size:15px}\
& .opt:hover{border-color:~acc)}\
& .key{flex:none;width:16px;color:~mu);font-size:13px;font-weight:500}\
& .tx{flex:1;min-width:0}\
& .tag{flex:none;color:~mu);font-size:12px;font-weight:500}\
& .opt[aria-pressed=true]{border-color:~acc);background:~card)}\
& .opt.ok{border:2px solid ~acc);background:~card)}\
& .opt.no{border:2px dashed ~mu)}\
& .say{margin:14px 0 0}\
& .hint{margin:12px 0 0;color:~mu)}\
& .type{display:flex;gap:8px;align-items:center;flex-wrap:wrap}\
& .type input{flex:1 1 200px;min-width:0}\
&{--ap-face:#f6f6f8;--ap-tile:#f6f6f8;--ap-hair:rgba(20,20,40,.07);--ap-ink2:#3d3d45}\
&.d{--ap-face:#34343a;--ap-tile:rgba(255,255,255,.05);--ap-hair:rgba(255,255,255,.07);--ap-ink2:#c9c8d3}\
&.fs{max-width:934px;?24px;padding:16px;--ap-ink:#0a0a0a!important;--ap-mu:#62626b!important;--ap-line:rgba(20,20,40,.14)!important;--ap-acc:#5b3fe0!important;--ap-face:#e7e3fd;--ap-edge:#d6d0fb}\
&.fs.d{--ap-bg:#232327!important;--ap-ink:#ececf1!important;--ap-mu:#9b98a8!important;--ap-line:rgba(255,255,255,.14)!important;--ap-acc:#a99bff!important;--ap-face:#3a3554;--ap-edge:~face)}\
&.fs .in{animation:none}\
&.fs>.head,&.fs>.prog,&:not(.tall) .top .ttl,& .fc :is(.hd,.tp){display:none}\
& .fc{container-type:inline-size}\
& .fc :is(p,div){margin:0;min-width:0}\
& .fc button{display:flex;align-items:center;justify-content:center;gap:10px;height:44px;padding:0 20px;border:0;font-size:15px}\
& .fc :disabled{cursor:default}\
& .fc svg,& .top svg{flex:none;width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}\
& .top :is(.ttl,.cnt){display:flex;align-items:center;gap:12px;height:44px;margin:0 -13px 0 0;font-size:14px;line-height:20px;color:~mu);font-variant-numeric:tabular-nums}\
& .top p{margin:0}\
& .top button{width:44px;height:44px;padding:0;border:0;?10px;display:grid;place-items:center;margin-left:-12px}\
& .top .r{margin-left:auto}\
& .segs{display:flex;gap:4px;height:4px;margin:4px 0 12px}\
& .segs i{flex:1;?9px;background:~line)}\
& .segs .y{background:color-mix(in srgb,~acc) 42%,~line))}\
& .segs .n{background:color-mix(in srgb,~mu) 55%,~line))}\
& .segs .now{background:~acc)}\
& .many{gap:0;align-items:center;height:8px}\
& .many i{height:3px;?0}\
& .many .now{flex:none;width:16px;height:8px;?9px}\
& .flip{display:flex;flex-direction:column;align-items:center;min-height:236px;padding:20px 20px 16px;?20px;background:~face);text-align:center;cursor:pointer;transition:transform .14s ease-out}\
& .flip:active,& .flip[data-press]{transform:scale(.985);transition-duration:.09s}\
&.d .flip{--ap-mu:#a19eae}\
& .flip.fin_{cursor:default;transform:none;outline:0}\
& .md{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;width:100%}\
& .two{display:grid;grid-template-columns:minmax(0,1fr);place-items:center;width:100%}\
& .face{grid-area:1/1;display:flex;flex-direction:column;align-items:center;gap:10px;max-width:100%}\
& .fc :is([aria-hidden=true].face,.flip:not(.over,.fin_) .ft){visibility:hidden}\
& .fc .lab,& .num{font-size:12.5px;line-height:18px;font-weight:400;letter-spacing:.04em;color:~mu)}\
& .w{max-width:22em;font-size:clamp(21px,5.3cqi,38px);line-height:1.3;font-weight:600;letter-spacing:-.02em;text-wrap:balance}\
& .w b{font-weight:inherit}\
& .w.m{max-width:26em;font-size:clamp(17px,3.5cqi,25px);line-height:1.42;letter-spacing:-.012em}\
& .w.s,& .w.l{max-width:30em;font-size:clamp(14.5px,2.5cqi,18px);line-height:1.45;font-weight:400;letter-spacing:0;color:~ink2)}\
& .w.l{max-width:36em;font-size:clamp(14.5px,2.3cqi,17px);line-height:1.5;text-align:left;text-wrap:pretty}\
& :is(.s,.l) b{font-weight:500;color:~ink)}\
& .gap{display:inline-block;width:5.5em;height:.9em;margin:0 2px;border-bottom:1px solid ~mu)}\
& .w u{text-decoration:none;color:~acc)}\
& .tip,& .ft,& .wh{font-size:13px;line-height:18px;color:~mu)}\
& .tip{display:flex;align-items:center;gap:8px;font-size:13.5px;line-height:20px}\
& .tip svg{width:14px;height:14px}\
& .fc:focus-within .t1,& .fc:not(:focus-within) .t2{display:none}\
& .ft{max-width:34em;min-height:18px}\
& .ans{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px!important;opacity:.36}\
& .ans.on{opacity:1}\
& .ans button{gap:8px;padding:0;border:^}\
& .ans svg{width:16px;height:16px;stroke-width:2.2}\
& .ans .got{background:~ink);border-color:~ink);color:~bg)}\
& .ans .not{opacity:.36}\
&.fs .segs{--ap-line:~face)}\
&.fs .flip{--ap-mu:~acc);--ap-line:~edge)}\
&.fs :is(.tp i,.ans button){border-color:#a99bff}\
&.fs .ans button{color:~acc)}\
&.fs .ans .got{background:~acc);border-color:~acc);color:~on)}\
& .nv{display:grid;grid-template-columns:44px 1fr 44px;gap:14px;align-items:center;min-height:46px;margin-top:12px!important}\
& .nv>button{padding:0;border:1px solid rgba(140,136,160,.38);?99px}\
& .nv :disabled{opacity:.35;color:~mu)}\
& :is(.wh,.xh){grid-area:1/2;visibility:hidden;text-align:center}\
& .xh{font-weight:500;font-size:15px;line-height:21px;color:~ink);text-wrap:balance}& .hp .xh{visibility:visible}&:has(.hp)>.bar:has(.fin){visibility:hidden}\
& .xh button{margin:0 auto}& .xh button:not(:hover){color:~mu)}\
&.fs>div:has(.nv)+.bar{position:relative;width:max-content;height:44px;margin:-44px auto 0;gap:0}\
&.fs>.bar button{border:0;padding:8px 10px!important;color:~mu)}\
@container (min-width:520px){& .flip{min-height:330px;padding:28px 40px 20px}& .fc .lab{font-size:13px}& .ans button{height:48px}}\
@container (min-width:800px){& .flip{min-height:480px}& .fc .lab{font-size:14px}& .tip{font-size:15px}}\
&.tall,&.tall :is(.fc,.nvd,.in){display:flex;flex-direction:column}\
&.tall{min-height:100vh}\
&.tall :is(.nvd,.in,.fc,.flip){flex:1 0 auto}\
&.tall .flip{min-height:0;padding:16px 18px 18px;border:^}\
&.tall .top .ttl{display:flex;height:52px;margin-bottom:2px;line-height:18px;font-size:13.5px}\
&.tall .top .ttl b{display:block;font-size:18px;line-height:24px;font-weight:600;letter-spacing:-.01em;color:~ink)}\
&.tall .top .cnt{margin-right:0}&.tall .cnt button,&.tall .flip:not(.fin_) :is(.inl,.md>.tip,.ft){display:none}\
&.tall .fc .hd{display:flex;justify-content:space-between;width:100%}\
&.tall .fc .lab{font-size:12.5px}\
&.tall .w:not(.s,.l){font-size:clamp(23px,8cqi,34px);line-height:1.24}\
&.tall .w.m:not(.s,.l){font-size:clamp(17px,5.4cqi,22px);line-height:1.42}\
&.tall .fc .tp{display:flex;flex-direction:column;align-items:center;gap:8px;margin-top:12px;font-size:13.5px;line-height:20px;color:~mu)}\
& .tp i{display:grid;place-items:center;width:44px;height:44px;border:^;?99px}\
&.tall .nv{margin-top:14px!important;padding-top:12px;border-top:1px solid ~hair)}\
&.tall :not(.hp)>.wh{visibility:visible}\
&.tall>div:has(.nv)+.bar{margin:4px auto 0}\
@media (prefers-reduced-motion:reduce){& .fc *{transition:none!important;transform:none!important}}\
& .bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:16px}\
& .bar:empty,& .act:empty{display:none}\
& .act{display:flex;flex-wrap:wrap;align-items:center;gap:8px}\
& .fin{margin-left:auto}\
& button.quiet{border:0;background:none;color:~mu);text-decoration:underline}\
& .go,& .go:hover{background:~acc);color:~on);border-color:~acc);font-weight:600;font-size:15px}\
& .pic{display:block;margin:0 0 14px;text-align:center;color:~ink)}\
& .pic svg{max-width:100%;height:auto}\
& .draw{contain:layout paint;overflow-clip-margin:4px}\
& >.head svg{width:24px!important;height:24px!important;margin:0!important;padding:0!important}\
& >.head .mode svg{width:16px!important;height:16px!important}\
& >.head button{width:auto!important;height:auto!important;margin:0!important;padding:0 14px!important;font-size:13px!important}\
& >.bar button{width:auto!important;height:auto!important;min-height:44px!important;padding:8px 18px!important;font-size:15px!important}\
& .opts>.opt:not(.draw *){width:100%!important;min-height:48px!important;margin:0!important;padding:10px 14px!important;font-size:15px!important}\
& :is(.pic,.draw) :is(svg,img){max-width:100%;max-height:380px;margin-left:auto;margin-right:auto}\
& :is(.pic,.draw) img{display:block;object-fit:contain}\
@media (max-width:520px){& :is(.pic,.draw) :is(svg,img){max-height:300px}}\
& svg.dr{display:block;max-width:100%;height:auto;max-height:300px;margin:8px auto}\
& .ol{display:grid;grid-template-columns:minmax(0,1fr);gap:8px}\
& .it{display:flex;align-items:center;gap:8px;border:^;?10px;padding:3px 4px 3px 6px;min-height:52px;cursor:grab;user-select:none}\
& .it .tx{flex:1}\
& .grip{flex:none;touch-action:none;color:~mu);padding:12px 10px}\
| .it button.nudge{flex:none;width:40px;padding:0;border:0}\
& .it.drag{border-color:~acc);background:~card)}\
& .it.ok{border:2px solid ~acc);background:~card);cursor:default}\
& .it.no{border:2px dashed ~mu);cursor:default}\
& .it .tag{padding-right:8px}\
& .match{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;align-items:start}\
& .match .opt{flex-wrap:wrap;gap:4px 8px}\
& .match .tx{flex:1 0 auto}\
& .match .tag{flex:0 1 auto}\
& .opt.sel{border:2px solid ~acc)}\
& .part{margin:0 0 20px}\
& .score{font-size:44px;line-height:48px;font-weight:300;letter-spacing:-.03em;margin:4px 0 16px;font-variant-numeric:tabular-nums}\
& .lab{color:~mu);font-size:12px;font-weight:500;letter-spacing:.06em;text-transform:uppercase;margin:16px 0 8px}\
& .list{border:^;?16px;overflow:hidden}\
& .list div{padding:11px 16px;border-top:^}\
& .list div:first-child{border-top:0}\
& .note{color:~mu);font-size:13.5px;line-height:20px;margin:16px 0 0}\
& .line{user-select:all;background:~card);?10px;padding:10px 14px;margin:8px 0 0;font-size:13.5px}\
& .xw{display:flex;flex-wrap:wrap;gap:20px 28px;align-items:flex-start}\
& .grid{display:grid;gap:2px;flex:0 1 auto;max-width:100%}\
& .sq{position:relative;min-width:0}\
& .sq input{display:block;width:100%;height:100%;aspect-ratio:1;min-height:0;padding:0;?6px;text-align:center;text-transform:uppercase;font-weight:500;background:~card)}\
& .sq small{position:absolute;left:2px;top:1px;font-size:9px;line-height:9px;color:~mu);pointer-events:none}\
& .clues{flex:1 1 220px;min-width:0}\
& .clues p{margin:4px 0}\
& .clues .lab:first-child{margin-top:0}\
& .clues input{width:100%;margin:4px 0 8px;text-transform:uppercase}\
& input.ok{border:2px solid ~acc)}\
& input.no{border:2px dashed ~ink);text-decoration:line-through}\
& .map{position:relative;overflow-x:auto;overflow-y:hidden}\
& .map svg{position:absolute;left:0;top:0;pointer-events:none;overflow:visible;fill:none;stroke:~mu);stroke-width:1.2;stroke-linejoin:round}\
& .map svg .tip{fill:~mu)}\
& .map svg g.on{stroke:~ink)}\
& .map svg g.on .tip{fill:~ink)}\
& .map.near :is(svg g,.edge,.node):not(.on){opacity:.25}\
| .map button.node:is(*,:hover){position:absolute;left:0;top:0;width:max-content;?12px;background:~card);font-size:14px;line-height:18px;padding:9px 12px;text-align:center;overflow-wrap:break-word}\
| .map button.main:is(*,:hover){border-color:~acc)}\
| .map button[aria-pressed=true]:is(*,:hover){border:2px solid ~acc)}\
& .edge{position:absolute;left:0;top:0;width:max-content;padding:1px 4px;background:~bg);color:~mu);font-size:12px;line-height:15px;text-align:center;overflow-wrap:break-word}\
& .edge.on{color:~ink)}\
& .lv{display:block;font-size:13px;line-height:17px;color:~mu);text-wrap:balance}\
| .map.exam button.main:is(*,:hover){border-color:~line);font-size:17px;line-height:22px;font-weight:600}\
| .map.exam button.solid:is(*,:hover){border:2px solid ~acc)}\
| .map.exam button[aria-pressed=true]:is(*,:hover){border:2px solid ~ink)}\
& .map.exam .edge{font-size:13px}\
& .count{margin:0 0 10px}\
& .cross:not(:empty){margin-top:12px}\
& .why{border:^;?16px;padding:10px 16px;margin-top:14px}\
& .why .then{color:~mu);font-size:13.5px;line-height:20px}\
| :is(.why,.mnem) h3{font-size:15px;line-height:22px;font-weight:600}\
& .device{font-size:20px;line-height:30px;font-weight:300}\
& .mn{list-style:none;margin:14px 0 0;padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-flow:column;column-gap:24px}\
| .mn li{display:flex;gap:12px;margin:0;padding:7px 8px;min-height:37px;border-bottom:^}\
& .mn li b{flex:none;width:24px;font-weight:600;color:~mu);font-variant-numeric:tabular-nums}\
& .mn.words li b{width:72px;overflow-wrap:anywhere}\
& .mn li.now{border-bottom-color:~acc);background:~card)}\
& .mn li.now :is(b,em){color:~acc)}\
& .mn :is(em,small){font-style:normal;color:~mu);font-size:13px}\
& .ask{display:flex;flex-wrap:wrap;gap:8px;align-items:center}\
& .ask input{flex:1 1 170px;min-width:0}\
& .work .list>div{display:flex;justify-content:space-between;gap:16px}\
& .work .how{display:block;color:~mu);font-size:13.5px}\
& .work .val{flex:none;font-weight:600;font-variant-numeric:tabular-nums}\
& .box,& .about{border:^;?16px;padding:12px 16px;margin-top:14px}\
& .graph{margin:0 0 14px}\
& .plot{position:relative}\
& .plot svg{display:block}\
& .gl{position:absolute;left:0;top:0;width:max-content;max-width:130px;padding:0 3px;?4px;background:~bg);font-size:12px;line-height:15px;text-align:center}\
& .xname{text-align:right}\
& .legend svg{vertical-align:middle}\
& .ctl{display:flex;justify-content:space-between;gap:12px;font-size:13px;font-variant-numeric:tabular-nums}\
& .plan{margin-top:20px}\
& .plan h3{font-size:17px;line-height:22px;font-weight:600;margin:0 0 8px}\
& .plan .days{border:^;?16px;padding:0 16px}\
& .plan .day{display:grid;grid-template-columns:104px minmax(0,1fr);gap:0 12px;padding:6px 0;border-top:^}\
& .plan .day:first-child{border-top:0}\
& .plan .day>b{font-weight:600;line-height:20px;padding:12px 0;overflow-wrap:break-word}\
& .plan .day>div{display:flex;flex-wrap:wrap;column-gap:20px}\
& .plan .day button{border:0;?4px;padding:0;text-align:left;color:~acc);overflow-wrap:break-word}\
@media (max-width:520px){& .plan .day{grid-template-columns:minmax(0,1fr)}& .plan .day>b{padding:8px 0 0}}\
& canvas{display:block;max-width:100%}\
& .stage{position:relative;margin:0 0 4px}\
& .stage canvas{width:100%;?16px;touch-action:pan-y;cursor:grab}\
& pre{display:block;max-width:100%;margin:0;padding:12px 14px;overflow-x:auto;white-space:pre;overflow-wrap:normal;word-break:normal;tab-size:4;text-align:left;background:~card);border:^;?10px;font:400 13px/20px ui-monospace,SFMono-Regular,Consolas,monospace;color:~ink)}\
& pre code{font:inherit;background:none;padding:0;white-space:pre}\
& code{font:400 .92em ui-monospace,SFMono-Regular,Consolas,monospace;background:~card);?4px;padding:1px 4px;white-space:pre-wrap;letter-spacing:0}\
& .given{margin:0 0 14px;min-width:0}\
& .passage{line-height:24px}\
& .tbl{overflow-x:auto}\
& .snug table{font-size:12.5px;line-height:17px}\
& .snug :is(td,th){padding:5px 6px}\
& .any table{overflow-wrap:anywhere}\
& math{font-size:1.1em;math-style:normal}\
& table{border-collapse:collapse;color:inherit;font-size:14px;overflow-wrap:normal}\
& th,& td{border:^;padding:6px 10px;text-align:start;unicode-bidi:plaintext;vertical-align:top}\
& th{background:~card);font-weight:600}\
& .opts>*,& .tx{min-width:0;max-width:100%}\
& .l3{position:absolute;transform:translate(-50%,-50%);background:~bg);color:~ink);border:^;?999px;padding:1px 8px;font-size:12px;line-height:16px;white-space:nowrap;pointer-events:none}\
& .l3.col{transform:none;white-space:normal;width:max-content;text-align:center;?11px;transition:left .25s,top .25s,opacity .2s}\
& .l3.far,& .leads .far{opacity:.4}\
& .leads{position:absolute;left:0;top:0;pointer-events:none;overflow:visible;fill:~line);stroke:~line)}\
& .in{animation:ap-in .24s cubic-bezier(.2,.7,.2,1)}\
@keyframes ap-in{from{opacity:0;transform:translateY(8px)}}\
@media (max-width:520px){& .mn{grid-template-columns:minmax(0,1fr);grid-template-rows:none!important;grid-auto-flow:row}}\
@media (max-width:480px){& {padding:14px 14px 16px}& .q{font-size:18px;line-height:26px}}\
@media (prefers-reduced-motion:reduce){& *{animation:none!important;transition:none!important}}
`.replace(/__HOST__/, HOST_NAMES).replace(/\^/g, "1px solid ~line)").replace(/~/g, "var(--ap-").replace(/\|/g, "div:where(&)").replace(/\?/g, "border-radius:").replace(/&/g, "#apto-card");

  // ---------------------------------------------------------------- 3D
  // Loaded only when a drawing asks for it. One pinned module, so there is one THREE.
  const THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";
  const stillness = () => !!(W.matchMedia && W.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const stage = (box, options) => {
    const wrap = el(box, "div", "stage"), waitingLine = el(wrap, "p", "meta", "Loading the model");
    // A failure says so once and never comes back, so the code that needs the model stops there and the rest of the card works.
    const gone = (error) => {
      $warn(error);
      wipe(wrap);
      el(wrap, "p", "note", "The 3D model could not be shown here.");
      return new Promise(() => {});
    };
    return import(THREE_URL).then((THREE) => {
      const probe = $make("canvas");
      if (!(probe.getContext("webgl2") || probe.getContext("webgl"))) return gone("no WebGL");
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      waitingLine.remove();
      const canvas = $add(wrap, renderer.domElement);
      canvas.tabIndex = 0;
      $attr(canvas, $LABEL, "3D model. Drag or use the arrow keys to turn it.");
      const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, 1, 0.01, 10000);
      const turn = new THREE.Group(), root = new THREE.Group();
      turn.add(root);
      scene.add(turn, camera, new THREE.HemisphereLight(0xffffff, 0x555577, 1.7));
      // The key light travels with the camera, so the side facing the student is always lit.
      const key = new THREE.DirectionalLight(0xffffff, 1.6);
      key.position.set(1, 1.5, 2);
      camera.add(key);
      const labels = [];
      let wide_ = 0;
      let distance = 8, zoom = 1, yaw = 0.5, pitch = 0.3, spin = 0, lift = 0, touched = false, seen = true, running = 0;
      const resize = () => {
        const width = wrap.clientWidth;
        if (!width) return;
        wide_ = width;
        // Many names stand in two columns, so the stage is at least as tall as the longer one.
        const height = $max(crowded() ? $Math.ceil(labels.length / 2) * 40 + 8 : 0, $min(420, +(options.height)) || $round($max(240, $min(420, width * 0.6))));
        laid = null;
        renderer.setPixelRatio($min(W.devicePixelRatio || 1, 2));
        renderer.setSize(width, height, false);
        canvas.style.height = height + "px";
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
      };
      // Centres what is in root and backs the camera off until all of it fits.
      let framed = false;
      const frame = () => {
        framed = true;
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
          wide = $max(wide, $Math.hypot(ball.center.x - mid.x, ball.center.z - mid.z) + ball.radius);
        });
        root.position.copy(mid).negate();
        const tall = (bounds.max.y - bounds.min.y) / 2, tan = $Math.tan((camera.fov * $Math.PI) / 360);
        // The view looks down a little, so width shows as some height too.
        const clear = crowded() ? $max(0.55, 1 - (1.6 * columnWidth()) / wrap.clientWidth) : 1;
        distance = ($max(wide / (tan * camera.aspect * clear), $max(tall + wide * 0.3, wide * 0.45) / tan) + wide * 0.3) * 1.06 || 8;
        camera.near = distance / 100;
        camera.far = distance * 20;
        camera.updateProjectionMatrix();
      };
      // A label is page text laid over the model: it always faces the student, follows the theme and stays sharp.
      // The same name again (whatever its case, spaces or plural s) adds a place for the one tag, not a second tag.
      const label = (text, position) => {
        const key = $String(fmt(text)).toLowerCase().replace(/\s+/g, "").replace(/s$/, "");
        const first = key && labels.find((l) => l.key === key && l.element.isConnected);
        const tag = first ? first.element : el(wrap, "span", "l3", fmt(text));
        const object = position && position.isObject3D ? position : null;
        const point = new THREE.Vector3();
        if ($isList(position)) point.fromArray(position);
        else if (position && !object) point.copy(position);
        const entry = { element: tag, object, position: point, key };
        if (!first) {
          entry.copies = [entry];
          $push(labels, entry);
        } else if (first.copies.length < 60) $push(first.copies, entry);
        return entry;
      };
      // Up to three names sit on their parts. More than that pile up, so they stand in a column at each side with a thin line
      // to the part. They stay put while the model turns; only the lines follow. Once a turn by hand settles they are placed again.
      const crowded = () => labels.length > 3;
      const columnWidth = () => $round($max(84, $min(150, wrap.clientWidth * 0.3)));
      let laid = null, leads = null, last = [], still = 0;
      const lay = (width, height, at) => {
        if (!leads) {
          leads = $add(wrap, $shape("svg"));
          $attr(leads, "class", "leads");
        }
        $attr(leads, "width", width);
        $attr(leads, "height", height);
        for (const l of labels) {
          if (!l.lead) {
            l.lead = $add(leads, $shape("g"));
            l.lead.innerHTML = '<line/><circle r="2.5"/>';
          }
          $cls(l.element, "col");
          l.element.style.maxWidth = columnWidth() + "px";
        }
        const order = labels.map((l, i) => i).sort((a, b) => at[a][0] - at[b][0]), half = $Math.ceil(order.length / 2);
        [order.slice(0, half), order.slice(half)].forEach((side, right) => {
          side.sort((a, b) => at[a][1] - at[b][1]);
          const sizes = side.map((i) => [labels[i].element.offsetWidth, labels[i].element.offsetHeight]);
          const tops = side.map((i, k) => $max(4, at[i][1] - sizes[k][1] / 2));
          for (let k = 1; k < tops.length; k++) tops[k] = $max(tops[k], tops[k - 1] + sizes[k - 1][1] + 3);
          for (let k = tops.length - 1, floor = height - 4; k >= 0; floor = tops[k] - 3, k--) tops[k] = $min(tops[k], floor - sizes[k][1]);
          $each(side, (i, k) => {
            const x = right ? width - sizes[k][0] - 4 : 4;
            labels[i].spot = [right ? x : x + sizes[k][0], tops[k] + sizes[k][1] / 2];
            labels[i].element.style.left = x + "px";
            labels[i].element.style.top = tops[k] + "px";
          });
        });
      };
      const world = new THREE.Vector3();
      const draw = () => {
        if (!canvas.isConnected) return dispose();
        running = requestAnimationFrame(draw);
        if (!seen) return;
        // A model with many names waits for the student instead of turning by itself.
        if (!touched && !crowded() && !stillness()) yaw += 0.003;
        yaw += spin;
        pitch = $max(-1.4, $min(1.4, pitch + lift));
        spin *= 0.9;
        lift *= 0.9;
        turn.rotation.set(pitch, yaw, 0);
        camera.position.set(0, 0, distance * zoom);
        renderer.render(scene, camera);
        const width = wrap.clientWidth, height = canvas.clientHeight;
        const at = [], depth = [];
        const put = (c) => (c.object ? c.object.getWorldPosition(world) : root.localToWorld(world.copy(c.position)));
        for (const l of labels) {
          // Of several places, the name keeps its own until another is clearly nearer the student.
          let best = l.on || l;
          if (l.copies.length > 1) {
            let near = put(best).z + distance * 0.04;
            for (const c of l.copies) if (put(c).z > near) {
              near = world.z;
              best = c;
            }
          }
          put((l.on = best));
          // The model is centred, so a part with negative depth is on the far side.
          $push(depth, world.z / distance);
          world.project(camera);
          l.element.hidden = world.z > 1;
          $push(at, [$max(0, $min(width, ((world.x + 1) / 2) * width)), $max(0, $min(height, ((1 - world.y) / 2) * height))]);
        }
        if (!crowded()) {
          $each(labels, (l, i) => {
            const half = l.element.offsetWidth / 2;
            l.element.style.left = $max(half, $min(width - half, at[i][0])) + "px";
            l.element.style.top = $max(10, $min(height - 10, at[i][1])) + "px";
          });
          return;
        }
        const view = [yaw, pitch, zoom * 3, ...root.rotation.toArray().slice(0, 3)];
        still = view.every((n, i) => $abs(n - last[i]) < 0.002) ? still + 1 : 0;
        last = view;
        if (!laid || laid.count !== labels.length || (still === 20 && !pointers.size && view.some((n, i) => $abs(n - laid.view[i]) > 0.2))) {
          // The first placing waits for the frame that centres the model.
          if (!framed) return;
          lay(width, height, at);
          laid = { count: labels.length, view };
        }
        $each(labels, (l, i) => {
          const far = depth[i] < (l.far ? -0.01 : -0.03), [line, dot] = l.lead.children;
          l.far = far;
          $flip(l.element, "far", far);
          $attr(l.lead, "class", far ? "far" : "");
          l.lead.style.display = l.element.hidden ? "none" : "";
          $attr(line, "x1", l.spot[0]);
          $attr(line, "y1", l.spot[1]);
          $attr(line, "x2", at[i][0]);
          $attr(line, "y2", at[i][1]);
          $attr(dot, "cx", at[i][0]);
          $attr(dot, "cy", at[i][1]);
        });
      };
      // Drag turns, pinch and wheel zoom. touch-action leaves an up and down swipe to the page.
      const pointers = $map();
      let gap = 0;
      const nearer = (factor) => { zoom = $max(0.35, $min(3, zoom * factor)); };
      canvas.onpointerdown = (e) => { touched = true; pointers.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); gap = 0; turned = facing(); };
      canvas.onpointermove = (e) => {
        const last = pointers.get(e.pointerId);
        if (!last) return;
        pointers.set(e.pointerId, [e.clientX, e.clientY]);
        if (theirs && pointers.size === 1 && facing() !== turned) { turned = facing(); return; }
        if (pointers.size === 1) { spin = (e.clientX - last[0]) * 0.008; lift = (e.clientY - last[1]) * 0.008; return; }
        const [a, b] = [...pointers.values()], now = $Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (gap && now) nearer(gap / now);
        gap = now;
      };
      canvas.onpointerup = canvas.onpointercancel = (e) => { pointers.delete(e.pointerId); gap = 0; };
      // The wheel zooms only once the student has taken hold of the model; before that it scrolls the page.
      $on(canvas, "wheel", (e) => { if (!touched) return; $stop(e); nearer(e.deltaY > 0 ? 1.08 : 0.93); }, { passive: false });
      // A drawing that adds its own drag turns the model itself; ours then stands aside, or it would turn twice as far.
      let theirs = false, turned = "";
      const listen = canvas.addEventListener;
      canvas.addEventListener = function (type, ...rest) { theirs = theirs || /^(pointer|mouse|touch)/.test(type); return listen.call(this, type, ...rest); };
      const facing = () => root.rotation.toArray().slice(0, 3).join();
      canvas.onkeydown = (e) => {
        const move = { ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0], ArrowUp: [0, -0.05], ArrowDown: [0, 0.05] }[e.key];
        if (move) { $stop(e); touched = true; spin += move[0]; lift += move[1]; }
      };
      // Only a new width matters here; answering our own change of height would loop.
      const sizes = W.ResizeObserver && new ResizeObserver(() => { if (wrap.clientWidth !== wide_) resize(); });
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
  // An object is never printed as "[object Object]": its text, label or value, else nothing.
  const str = (s) => (s == null ? "" : !$obj(s) ? $String(s) : $String([s.text, s.label, s.value].find((x) => x != null && !$obj(x)) ?? ""));
  const esc = (s) => str(s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  // ^ and _ become superscript and subscript only after a letter, a digit or a closing bracket; a snake_case word stays as typed.
  // Bold and italic only when the stars clearly pair around words, so 2*3*4 and x**2 stay as typed.
  // ChatGPT sometimes writes a drawing or HTML marks inside a text field. The drawing is drawn through the diagram cleaner,
  // simple marks format, other markup is taken out; a lone "<div>" or "a<b" is words about code and stays.
  const DRAWN = /(<svg\b(?:[^<]|<(?!\/svg))*<\/svg\s*>)/i;
  const tags = (s) => {
    let t = str(s);
    if (/&lt;\/?(svg|b|i|em|strong|sub|sup|br)\b/i.test(t)) t = t.replace(/&(lt|gt|quot|#39|amp);/g, (m, c) => ({ lt: "<", gt: ">", quot: '"', "#39": "'", amp: "&" })[c]);
    if (t.indexOf("<") < 0) return [t];
    return t.split(DRAWN).map((part, i) => {
      if (i % 2) return part;
      // A drawing or a tag cut off half way ends the words there.
      part = part.replace(/<(script|style|iframe)\b[\s\S]*?(<\/\1\s*>|$)/gi, "").replace(/<svg\b[\s\S]*$/i, "").replace(/<[a-z][\w-]*\s+[\w:-]+=[^>]*$/i, "");
      const closed = $set((part.match(/<\/[a-z][\w-]*/gi) || []).map((x) => x.slice(2).toLowerCase()));
      return part.replace(/<!--[\s\S]*?-->|<(\/?)([a-z][\w-]*)\b([^<>]*)>/gi, (m, end, name, rest) => {
        if (!name) return "";
        if (/^(b|i|em|strong|sub|sup|br)$/i.test(name)) return /^\s*\/?$|=/.test(rest) ? "<" + end + name + ">" : m;
        return closed.has($low(name)) || /[\w-]=/.test(rest) ? "" : m;
      });
    });
  };
  // The words alone, for names, marking and matching.
  const unmark = (s) => (str(s).indexOf("<") < 0 ? str(s) : tags(s).filter((x, i) => !(i % 2)).join(" ").replace(/<\/?(b|i|em|strong|sub|sup|br)>/gi, "").trim());
  // What stands for a flashcard's "___" while its words are drawn: as HTML, as it is read aloud, and in a drawing.
  let gap_;
  const drawn_ = (source) => {
    const svg = safeSvg(source);
    if (svg && gap_) for (const n of $all(svg, "text,tspan")) for (const t of n.childNodes) if (t.nodeType === 3) t.nodeValue = t.nodeValue.replace(/_{3,}/g, () => gap_[2]);
    if (!svg || !$one(svg, "path,rect,circle,ellipse,line,polyline,polygon,text,use")) return "";
    $cls(svg, "dr");
    return svg.outerHTML;
  };
  // ---- formulas. Which pieces of a text are one is the app's own rule, copied here by the build (scripts/build-card-kit.mjs, from lib/workspace/formula-text.ts).
  const formulaPieces = FORMULA_RULE;
  // The browser knows most LaTeX names as names of its own signs; these go by another one there.
  const SIGNS = " neq:ne infty:infin partial:part to:rarr gets:larr AA:angst angstrom:angst owns:ni exists:exist neg:not lnot:not land:and lor:or implies:rArr impliedby:lArr cdot:middot cdotp:middot circ:deg degree:deg varepsilon:epsilon varphi:phi varrho:rho varpi:pi star:ast vdots:vellip ddots:dtdot triangle:utri ";
  const sign = (name) => {
    name = name.replace(/^long|^[lr](?=[vV]ert)|^big(?=[cvw])|slant$/g, "").replace(/^Long(.)/, (m, c) => c.toUpperCase()).replace(/^[lch]?dots[bcmi]?$/, "hellip");
    if (/^(deg|sup|lg|Pr)$/.test(name)) return name;
    const said = $make("i");
    said.innerHTML = "&" + (new RegExp(" " + name + ":(\\w+)").exec(SIGNS) || [, name])[1] + ";";
    // A name the browser does not know stays readable as the name.
    return /.;$/.test(said.textContent) ? name : said.textContent;
  };
  const raised = (op, t) => {
    const from = "0123456789+-()n", to = op === "^" ? RAISED : LOWERED, at = [...t.replace("−", "-")].map((c) => to[from.indexOf(c)]);
    return at.every($yes) ? at.join("") : op + (/[^\p{L}\p{N}]/u.test(t) ? "(" + t + ")" : t);
  };
  const side = (t) => (/[\s+−×·*/=-]/.test(t) ? "(" + t + ")" : t);
  // One formula as HTML, or with `flat` as the plain letters a screen reader is given. Every letter of the text goes through esc.
  const tex = (source, flat) => {
    const put = flat ? str : esc;
    const s = source.replace(/^(\$\$?|\\[([])|(\$\$?|\\[)\]])$/g, "").trim().replace(/\\((no)?limits|(display|text|script)style|[bB]igg?[lrm]?|(left|right|middle)\b\.?)(?![A-Za-z])/g, "");
    let i = 0, level = 0;
    const blanks = () => { while (s[i] === " ") i++; };
    const all = (end) => { let out = ""; while (i < s.length && s[i] !== end) out += atom(); i++; return out; };
    const group = () => (blanks(), i < s.length ? atom() : "");
    // What stands after ^ or _: a whole number, a sign, (…) or one thing.
    const script = () => {
      const whole = /^([+−-]?\d+|[+−-])/.exec(s.slice(i, i + 9));
      if (whole) { i += whole[0].length; return whole[0].replace("-", "−"); }
      if (s[i] === "(") { i++; return all(")"); }
      return group().replace(/^-/, "−").replace("⊤", "T");
    };
    const atom = () => {
      const from = i, c = s[i++], was = level;
      // Drawings inside drawings: a browser stops at 14, so nine is where the source is shown as written.
      const nest = (names) => { if (is(names) && ++level > 8) throw 0; return level > was; };
      const draw = (tag, said, ...parts) => (level = was, flat ? said : "<math aria-label=\"" + esc(tex(s.slice(from, i), 1)) + '"><' + tag + ">" + parts.map((x) => (/^<mo/.test(x) ? x : "<mtext><span>" + x + "</span></mtext>")).join("") + "</" + tag + "></math>");
      const limits = (mark, low, high, said) => (level = was, low || high ? draw("m" + (low ? "under" : "") + (high ? "over" : ""), mark + said, "<mo>" + mark + "</mo>", ...[low, high].filter($yes)) : mark);
      if (c === "{") return all("}");
      if (c === "}") return "";
      if (c === "~" || c === "&") return " ";
      // A blank to fill in stays a blank.
      if (s.startsWith("___", from)) { while (s[i] === "_") i++; return gap_ ? gap_[flat ? 1 : 0] : flat ? "blank" : "___"; }
      if (c === "^" || c === "_") {
        if (++level > 8) throw 0;
        const a = script();
        level = was;
        return a === "°" ? a : flat ? raised(c, a) : c === "^" ? "<sup>" + a + "</sup>" : "<sub>" + a + "</sub>";
      }
      if (c === "-" && !/[\p{L}\p{N})}\]]/u.test(s[i - 2] || "")) return "−";
      if (c !== "\\") return put(c);
      const name = (/^[A-Za-z]+/.exec(s.slice(i, i + 40)) || [s[i] || ""])[0], is = (names) => new RegExp("^(" + names + ")$").test(name);
      i += name.length;
      if (!/^[A-Za-z]/.test(name)) return /[,;: \\]/.test(name) ? " " : name === "!" ? "" : name === "|" ? "‖" : put(name);
      if (nest("[dtc]?frac")) { const a = group(), b = group(); return draw("mfrac", side(a) + "/" + side(b), a, b); }
      if (nest("sqrt")) {
        const n = s[i] === "[" ? (i++, all("]")) : "", a = group();
        return draw(n ? "mroot" : "msqrt", n + "√(" + a + ")", a, ...(n ? [n] : []));
      }
      if (nest("sum|prod|o?int")) {
        const ends = { _: "", "^": "" };
        for (let k, was; was = i, blanks(), (k = s[i]) === "_" || k === "^" || (i = was, 0); ) { i++; ends[k] = script(); }
        return limits(sign(name), ends._, ends["^"], "(" + ends._ + (ends["^"] && "…" + ends["^"]) + ")");
      }
      if (nest("x(left|right).*")) {
        const low = s[i] === "[" ? (i++, all("]")) : "", high = group();
        return limits(sign(name.slice(1)), low, high, "[" + [high, low].filter($yes).join(", ") + "]");
      }
      if (nest("vec|(wide)?hat|bar|overline")) {
        const a = group(), n = name === "vec" ? 0 : /hat/.test(name) ? 1 : 2;
        return draw("mover", a + "\u20d7\u0302\u0304"[n], a, "<mo stretchy=" + (name === "overline") + ">" + "→^¯"[n] + "</mo>");
      }
      if (is("(wide)?tilde|d?dot")) return group() + (name === "dot" ? "\u0307" : name === "ddot" ? "\u0308" : "\u0303");
      if (is("mathbb")) { const a = group(); return /^[CHNPQRZ]$/.test(a) ? sign(a + "opf") : a; }
      if (is("(text)?color")) { group(); return name === "color" ? "" : group(); }
      if (is("[hv]space|label|tag|[hv]?phantom|begin|end")) { group(); return ""; }
      if (is("text\\w*|math\\w+|mbox|operatorname|boldsymbol|bm|underline|boxed")) { if (s[i] === "*") i++; return group(); }
      // Only a sign is struck through: joined to a drawn piece, the stroke would break its last tag.
      if (is("not")) { const a = group(); return /<./.test(a) ? "¬" + a : (a + "\u0338").normalize("NFC"); }
      if (is("[dt]?binom")) return "C(" + group() + ", " + group() + ")";
      if (is("pmod")) return "(mod " + group() + ")";
      if (is("q?quad")) return " ";
      if (is("ce")) {
        blanks();
        const a = i + 1;
        group();
        return tex(s.slice(a, i - 1).replace(/\\ce\b/g, "").replace(/<=>/g, "\\rightleftharpoons ").replace(/<->/g, "\\leftrightarrow ").replace(/->\[([^\]]*)\]/g, "\\xrightarrow{$1}").replace(/->/g, "\\to ")
          .replace(/\^(\d*[+-])/g, "^{$1}").replace(/([A-Za-z)\]])(\d*[+-])(?=$|[\s,.;)\]])/g, "$1^{$2}").replace(/([A-Za-z)\]])(\d+)/g, "$1_{$2}").replace(/\*/g, "·"), flat);
      }
      const t = sign(name), word = t === name;
      if (word && s[i] === "{") return t + "(" + group() + ")";
      // As in print: ΔG for "\Delta G", and "sin θ" for "\sin\theta".
      if (/^[Α-ϖ]$/.test(t) && /^ +[A-Za-z](?![A-Za-z])/.test(s.slice(i, i + 9))) blanks();
      return put(t) + (word && s[i] === "\\" ? " " : "");
    };
    // Longer than any formula, or nested without end: shown as written.
    try { return s.length > 2000 ? put(source) : all(); } catch (error) { return put(source); }
  };
  // The words of a text as they are read aloud: formulas in plain letters.
  const spoken = (s) => formulaPieces(str(s)).map((p) => (p.f ? tex(p.f, 1) : p)).join("");
  const prose = (s) => tags(s).map((part, i) => (i % 2 ? drawn_(part) : words(part))).join("");
  // A formula waits as a letter of its own while bold, italic and line ends are read, so nothing in it is taken for a mark.
  const words = (s) => {
    const kept = [];
    return esc(formulaPieces(s).map((p) => (p.f ? "ꙮ" + ($push(kept, tex(p.f)) - 1) + "ꙮ" : p)).join(""))
    .replace(/&#60;(\/?)(b|i|em|strong|sub|sup|br)&#62;/gi, "<$1$2>")
    .replace(/(?<![\p{L}\p{N}*])\*\*(?=[\p{L}\p{N}])([^*\n]*?[\p{L}\p{N}.!?:)])\*\*(?![\p{L}\p{N}*])/gu, "<b>$1</b>")
    .replace(/(?<![\p{L}\p{N}*])\*(?=\p{L})([^*\n]*?[\p{L}\p{N}.!?)])\*(?![\p{L}\p{N}*])/gu, "<i>$1</i>")
    .replace(/\r?\n/g, "<br>").replace(/ꙮ(\d+)ꙮ|_{3,}/g, (m, n) => (n ? kept[n] : gap_ && gap_[0]) ?? m);
  };
  const gaps = (html) => html.replace(/_{3,}/g, (m) => (gap_ ? gap_[0] : m));
  const unfenced = (code) => str(code).replace(/^```[\w+#-]*\r?\n|\r?\n?```$/g, "");
  const block = (code) => "<pre><code>" + esc(code) + "</code></pre>";
  // ``` fences and `inline code` are shown exactly as written; everything else is prose.
  const fmt = (s) => str(s).split(/(```[\s\S]*?```|`[^`\n]+`)/).map((part, i) => {
    // A fence or ticks holding nothing but a drawing is the drawing.
    const art = i % 2 && /^`+(?:svg|xml|html)?\s*(<svg\b[\s\S]*<\/svg>)\s*`+$/i.exec(part);
    if (art) return drawn_(art[1]);
    if (!(i % 2)) return prose(part);
    if (!part.startsWith("```")) return "<code>" + gaps(esc(part.slice(1, -1))) + "</code>";
    return gaps(block(part.slice(3, -3).replace(/^[\w+#-]*\r?\n/, "")));
  }).join("");

  // What a question is about. A field this card does not know by name is still shown: code-like names as code, the rest as a passage,
  // and any other text field when the question points at "this code", "this passage" and the like. Never a field that gives the answer away.
  const KNOWN = /^(no|mnemonic|steps|grade|essay|order|pairs|form|options|answers|draw|render|setup|visual|map|words|nodes|edges|graph|keeporder|q|question|prompt|choices|accept|why|hint|topic|svg|front|back|unit|tolerance|casesensitive|slide|blank|type|kind|id|difficulty|code|text|table|name)$/i;
  const GIVES_AWAY = /answer|correct|solution|explain|explanation|rationale|feedback|reason|reveal|key$/i;
  const CODE_LIKE = /code|snippet|program|script|listing/i;
  const PASSAGE_LIKE = /passage|context|stimulus|equation|formula|data|excerpt|source|scenario|output|input|graph|figure|description|example/i;
  const POINTS_AT = /\b(this|these|the following|the (code|passage|table|data|graph|snippet|program|text|equation|excerpt)|below|above)\b/i;
  const isTable = (t) => $isList(t) && t.length > 0 && t.every(Array.isArray);
  // A table as rows of cells, {headers,rows}, or one object per row: all are drawn.
  const tableOf = (t) => {
    if (!t || !$obj(t)) return null;
    const head = !$isList(t) && (t.headers || t.columns);
    const rows = $isList(t) ? t : [].concat(t.rows || $pairs(t));
    if (!rows.length) return null;
    const keys = [...$set(rows.flatMap((x) => (x && $obj(x) && !$isList(x) ? Object.keys(x) : [])))];
    const out = rows.map((x) => ($isList(x) ? x : x && $obj(x) ? keys.map((k) => x[k]) : [x]));
    return head ? [[].concat(head), ...out] : keys.length ? [keys, ...out] : out;
  };
  const blocks = (raw) => {
    const out = [], add = (kind, value) => $push(out, { kind, value });
    if (str(raw.text)) add("text", str(raw.text));
    if (str(raw.code)) add("code", str(raw.code));
    const table = tableOf(raw.table);
    if (table) add("table", table);
    else if (str(raw.table)) add("code", str(raw.table));
    if (raw.q || raw.question) { if (str(raw.prompt)) add("text", str(raw.prompt)); }
    const points = POINTS_AT.test(str(raw.q || raw.question || raw.prompt));
    for (const [name, value] of $pairs(raw)) {
      if (KNOWN.test(name) || GIVES_AWAY.test(name)) continue;
      if (isTable(value)) add("table", value);
      else if (!str(value) || !$isText(value)) continue;
      else if (CODE_LIKE.test(name)) add("code", value);
      else if (PASSAGE_LIKE.test(name) || /<svg\b/i.test(value) || (points && !out.length)) add(/\n[ \t]/.test(value) && !/<\/?(svg|b|br)\b/i.test(value) ? "code" : "text", value);
    }
    return out;
  };
  const showBlock = (box, b) => {
    // Code in the card's own colours is a picture for this card, not a code sample.
    if (b.kind === "code" && /^\s*<svg\b[\s\S]*var\(--ap-/.test(b.value)) el(box, "div", "given", drawn_(b.value));
    else if (b.kind === "code") el(box, "div", "given", block(unfenced(b.value)));
    else if (b.kind === "text") el(box, "div", "given passage", fmt(b.value));
    else {
      // A table too wide for its place gets tighter cells, then words that may break: it never scrolls sideways.
      let width;
      const t = el(box, "div", "", "<table>" + b.value.map((row, i) => "<tr>" + row.map((cell) => { const t = i ? "td" : "th"; return "<" + t + ">" + fmt(cell) + "</" + t + ">"; }).join("") + "</tr>").join("") + "</table>"), fit = () => {
        if (width === (width = t.clientWidth)) return;
        for (const how of ["", " snug", " snug any"]) if (!how || t.scrollWidth > t.clientWidth) t.className = "given tbl" + how;
      };
      t.className = "given tbl";
      fit();
      if (W.ResizeObserver) new W.ResizeObserver(fit).observe(t);
    }
  };
  // The result line splits on | ; and newlines, so a name may not hold them.
  const clean = (s) => unmark(s).replace(/[|;\s]+/g, " ").replace(/attempt:/gi, "").trim().slice(0, 80);
  const list = (x) => ($isList(x) ? x : x == null ? [] : [x]);

  const wipe = (node) => { node.innerHTML = ""; };
  const onChange = (node, fn) => { if (W.MutationObserver) new W.MutationObserver(fn).observe(node, { childList: true, subtree: true, characterData: true }); };
  // Takes the focus without moving the page.
  const quietFocus = (node) => node.focus({ preventScroll: true });
  const el = (box, tag, cls, html) => {
    const e = $add(box, $make(tag));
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
  const parsed = (source) => new DOMParser().parseFromString(str(source), "text/html").body;
  const safeSvg = (source) => {
    const svg = $one(parsed(source), "svg");
    if (!svg) return null;
    for (const node of [svg, ...svg.querySelectorAll("*")]) {
      if (!SHAPES.test(node.localName)) { node.remove(); continue; }
      for (const a of [...node.attributes]) {
        const name = $low(a.name), value = a.value.replace(/\s+/g, "").toLowerCase();
        const outside = /href$/.test(name) ? !value.startsWith("#") : /url\((?!['"]?#)|javascript:|@import|\\/.test(value);
        if (name.startsWith("on") || outside) node.removeAttribute(a.name);
      }
    }
    inked(svg);
    return D.importNode(svg, true);
  };
  // White or black words, and words with no colour, are written in the card's ink unless a shape of another shade lies behind them.
  const inked = (svg) => {
    const paint = (n) => $low($get(n.closest("[fill]") || n, "fill") || "black");
    const at = (n, a) => parseFloat($get(n, a)) || 0;
    const white = /^(white|#fff(fff)?)$/, black = /^(black|#000(000)?)$/;
    const shapes = [...$all(svg, "rect,circle,ellipse")].map((n) => {
      const rx = at(n, "r") || at(n, "rx"), ry = at(n, "r") || at(n, "ry");
      const box = n.localName === "rect" ? [at(n, "x"), at(n, "y"), at(n, "x") + at(n, "width"), at(n, "y") + at(n, "height")] : [at(n, "cx") - rx, at(n, "cy") - ry, at(n, "cx") + rx, at(n, "cy") + ry];
      return { fill: paint(n), box };
    });
    for (const n of $all(svg, "text,tspan")) {
      for (const t of n.childNodes) if (t.nodeType === 3) t.nodeValue = t.nodeValue.replace(/\^\{?([+-]?\d+)\}?/g, (m, power) => [...power].map((c) => RAISED["0123456789+-".indexOf(c)]).join(""));
      const fill = paint(n), light = white.test(fill);
      if (!light && !black.test(fill)) continue;
      const x = at(n.closest("[x]") || n, "x"), y = at(n.closest("[y]") || n, "y") - 4;
      // White stays on a darker shape, black on a lighter one.
      const unlike = light ? /^(none|transparent|white|#fff(fff)?|var\(--ap-(bg|card|line|track)\))$/ : /^(none|transparent|black|#000(000)?|var\(.*)$/;
      if (!shapes.some(({ box: [l, t, r, b], fill }) => x >= l && x <= r && y >= t && y <= b && !unlike.test(fill))) $attr(n, "fill", "var(--ap-ink)");
    }
  };

  // ---------------------------------------------------------------- what a student typed
  // The same answer written another way counts; two different answers never become one.
  const RAISED = "⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁽⁾ⁿ", LOWERED = "₀₁₂₃₄₅₆₇₈₉₊₋₍₎";
  // Raised, lowered and Arabic digits, minus signs, accents and joined letters in one way; capitals, spaces and all other signs stay.
  const signs = (s) => str(s)
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁽⁾ⁿ]+/g, (run) => "^{" + [...run].map((c) => "0123456789+-()n"[RAISED.indexOf(c)]).join("") + "}")
    .replace(/[₀-₉₊₋₍₎]/g, (c) => "0123456789+-()"[LOWERED.indexOf(c)])
    .replace(/[٠-٩]/g, (c) => c.charCodeAt(0) - 1632).replace(/٫/g, ".").replace(/٪/g, "%")
    // Accents come off letters only, so a struck-through sign such as "≠" stays itself.
    .normalize("NFD").replace(/(?<=\p{L})\p{M}+/gu, "").normalize("NFC")
    .replace(/œ/gi, "oe").replace(/æ/gi, "ae").replace(/ة/g, "ه").replace(/ى/g, "ي")
    .replace(/[−–—‐‑]/g, "-").replace(/[’′]/g, "'");
  const plain = (s, exact) => {
    let t = $trim(signs(s)).replace(/\*\*/g, "^").replace(/π/g, " pi ").replace(/>=/g, "≥").replace(/^\+\/?-/, "±").replace(/<=(?!>)/g, "≤")
      .replace(/√\s*\(/g, "sqrt(").replace(/√\s*(\d+(?:\.\d+)?|\p{L})/gu, "sqrt($1)")
      // K_sp and K_{sp} are Ksp; a longer name with a "_" in it stays as typed.
      .replace(/_\{?(\d+)\}?/g, "$1").replace(/(?<![\p{L}\p{N}_])(\p{L})_(?:\{(\p{L}+)\}|(\p{L}{1,4})(?![\p{L}\p{N}_]))/gu, "$1$2$3");
    // ^{3} and ^(3) are ^3. A digit straight after stays a separate factor.
    t = t.replace(/\^\s*(?:\{\s*([+-]?[\p{L}\d.]+)\s*\}|\(\s*([+-]?[\p{L}\d.]+)\s*\))(\s*)(?=(\d)?)/gu, (m, a, b, gap, digit) => "^" + (a || b) + (digit ? "×" : gap))
      .replace(/\^\{([^{}]*)\}/g, "^($1)")
      // Between two numbers a times sign or a gap is kept, so 2*3 is never 23; anywhere else it is dropped.
      .replace(/(\d)(?:\s*[*·×⋅]\s*|\s+)(?=\d)/g, "$1×")
      .replace(/(?<!\d)×|×(?!\d)|[*·⋅]/g, "")
      .replace(/\s+/g, "")
      .replace(/[.?;:,]+$/, "").replace(/(?<=\p{L}{2})!+$/u, "");
    return exact ? t : $low(t);
  };
  const number = (s) => {
    let t = s;
    if (/^[+-]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) t = t.replace(/,/g, "");
    const part = /^([+-]?(?:\d+(?:\.\d*)?|\.\d+))\/(\d+(?:\.\d*)?)$/.exec(t);
    if (part) return +(part[2]) ? +(part[1]) / +(part[2]) : null;
    return /^[+-]?(\d+(\.\d*)?|\.\d+)(e[+-]?\d+)?$/.test(t) ? +(t) : null;
  };
  // "f'(x) =", "y =", "dy/dx =" in front of an answer says which thing it is; dropped when the accepted answer has no "=".
  // Never two runs of blanks side by side: with three of them, 500 spaces in an answer took 20 seconds.
  const NAMED = /^\s*(?:d[a-z]\s*\/\s*d[a-z]|[a-z]{1,2}(?:\s*['’′]{1,2})?(?:\s*\(\s*[a-z]\s*\))?)\s*(?:=(?!=)|(?<=^\s*pH\s*)(?=\d))\s*(?=\S)/i;
  // ---- a number with its unit. "3.0 m/s", "3 meters per second" and "3 m s^-1" are one answer; 3 km/s is another.
  const UNIT_NAMES = "percent|per cent|percentage|por ciento|pour ?cent=%;met(?:er|re|ro)=m;second[eo]?|sec|segundo=s;gram(?:me?|[ao])?|gm=g;lit(?:er|re|ro)=L;newton=N;joule=J;watt=W;volt=V;amp(?:ere)?=A;hertz=Hz;pascal=Pa;mole=mol;molar=M;tesla=T;electron ?volt=eV;minute|minuto|min=min;hour|hr|heure|hora=h;day=d;year=yr;kelvin=K;ohm=Ω;calorie=cal;mile=mi;pound|lb=lb;foot|feet=ft;inch(?:es)?=in;degree=°;celsius=C;fahrenheit=F;dollar=$;euro=€"
    .split(";").map((x) => x.split("=")).map(([names, short]) => [new RegExp("(?<!\\p{L})(kilo|centi|mill?i|micro|nano|pico|mega|giga|deci)?(?:" + names + ")s?(?!\\p{L})", "giu"), short]);
  const UNITS = "min yr atm mi ft in lb rad ppm mmHg h d F % ° $ € £ Cal nM uM mM pM cM".split(" ");
  for (const base of "mol cal bar eV Hz Pa m s g L N J W V A K Ω C T M".split(" ")) for (const size of base === "M" ? [""] : ["", ..."kcdmunpMG"]) $push(UNITS, size + base);
  // A unit as it is written; written in other capitals only where one unit can be meant: KG is kg, but nm is not nM, and MeV is not meV.
  const unitOf = (t, exact) => {
    if (UNITS.includes(t)) return t;
    let all = exact || /^[A-Z]$/.test(t) ? [] : UNITS.filter((u) => $low(u) === $low(t));
    if (all[1]) all = all.filter((u) => u[0] === t[0]);
    return all.length === 1 ? all[0] : null;
  };
  // What a unit is made of, by name: { m: 1, s: -1 }. Null when any of it is not a unit known here.
  const measure = (text, exact) => {
    let t = signs(text).replace(/[.?;,\s]+$/, "").replace(/[µμ]|\bmc(?=g\b)/g, "u").replace(/\b(sq|cub)\w+\s+(\S+)/gi, (m, how, what) => what + (/^s/i.test(how) ? "^2" : "^3")).replace(/\s*\b(squar|cub)ed\b/gi, (m, how) => (/^s/i.test(how) ? "^2" : "^3"));
    for (const [names, short] of UNIT_NAMES) t = t.replace(names, (m, size) => (size ? { ki: "k", ce: "c", mi: size[3] === "r" ? "u" : "m", na: "n", pi: "p", me: "M", gi: "G", de: "d" }[$low(size).slice(0, 2)] : "") + short);
    // "M/S" is only shouting, "mph" is mi/h, and "J/mol K" is how J/(mol K) is written.
    t = t.replace(/\s*\bp[aeo]r\b\s*/gi, "/").replace(/°\s*(?=[CFK])/gi, "").replace(/\bK?M\/[SH]\b/g, $low).replace(/\bmph\b/i, "mi/h").replace(/\bkm?ph\b/i, "km/h").replace(/\/\s*(mol|k?g)[\s*.·⋅]+(K|C)\b/, "/($1 $2)");
    const out = {}, part = /\s*(?:([(/])|([)*.·⋅])|(\p{L}+|[%°$€£])(?:\^?\{?([+-]?\d+)\}?)?)/uy;
    let sign = 1, held = 1, at = 0;
    for (let m; at < t.length; at = part.lastIndex) {
      if (!(m = part.exec(t))) return null;
      if (m[1] === "/") sign = -1;
      else if (m[1]) held = sign;
      else if (m[2] === ")") sign = held = 1;
      else if (m[3]) {
        const key = unitOf(m[3], exact);
        if (!key) return null;
        out[key] = (out[key] || 0) + sign * (m[4] || 1);
        sign = held;
      }
    }
    if (out.Cal) { out.kcal = out.Cal; delete out.Cal; }
    return out;
  };
  // "5 °C" is no 5 C, a charge, nor "2 °F" 2 F, a capacitance: where the card has no degree sign, its words must speak of heat.
  const WARM = /°|degree|cels|fahr/i;
  // A typed "°" is also taken where the accepted answer itself is a number with C or F (typedRight puts a blank behind it, a unit of its own does not) and nothing speaks of charge.
  const CHARGE = /charg|coulomb|farad|capaci|electr|current|circuit|batter|volt|\bions?\b|\bQ\b|cari?[cg]a|ladung|شحن/i;
  const warmer = (typed, unit, how) => !(/°/.test(typed) && /^[-−\d.,\s]+[CF] $/.test(unit) && !CHARGE.test(how)) && WARM.test(typed) && /(?<!\p{L})[CF](?!\p{L})/u.test(unit) && !WARM.test(unit + how) && !/temperat|heat|therm|hot|warm|cold|cool|boil|melt|freez/i.test(how);
  const sameUnit = (a, b) => { const said = (u) => $String($pairs(u)); return !!a && !!b && said(a) === said(b); };
  const isPercent = (unit) => sameUnit(unit, { "%": 1 });
  // A share, which is less than 1, may be given as a percentage; the whole of one (100% for 1) only where the question speaks of a chance or a share.
  const isShare = (n, how) => $abs(n) < 1 || n === 1 && /\bchance|\bprobabi|wahrschein|\bfr[eé][qc]u[eê]n|häufig|\bpropor|\bfra[cçtz]+[iã]|anteil|\bshare|احتمال/i.test(how) && !/how many|number of|numerat|nominat|wave|period|hertz/i.test(how);
  const QUANTITY = /^\s*([+-]?)\s*(\d{1,3}(?:[,\s]\d{3})+(?![\d,])(?:\.\d+)?|\d+(?:[.,]\d*)?|[.,]\d+)(?:\s*\/\s*(\d+(?:\.\d+)?))?(?:\s*[x×*·⋅]\s*10\s*\^\s*[({]?\s*([+-]?\d+)\s*[)}]?|e([+-]?\d+)(?![\p{L}\p{N}]))?\s*(.*)$/isu;
  const FEW = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty".split(" ");
  // { n, rest, unit }: the number, what is written after it, and that as a unit (null when it is not one). A comma is a decimal one unless it parts thousands.
  const quantity = (text) => {
    const t = $trim(signs(text)).replace(/^(?:in|~|≈)\s*(?=\d)/i, "").replace(/^(a\.?d\.?)\s*(\d+)$/i, "$2 ad").replace(/^([$€£])\s*([\d.,]+(\s*[a-z]+illion|\s*thousand)?)/i, "$2$1").replace(/^\p{L}+/u, (w) => { const n = FEW.indexOf($low(w)); return n < 0 ? w : n; })
      .replace(/^([+-]?)\s*(?=10\s*\^)/, "$11×").replace(/^([+-]?)(\d+)\s+(\d+)\s*\/\s*(\d+)(?=\s|$)/, (m, sign, a, b, c) => sign + (a * c + +b) + "/" + c);
    const m = QUANTITY.exec(t);
    if (!m) return null;
    let size = 1;
    m[6] = m[6].replace(/^(thousand|million|billion|trillion)(?!\p{L})\s*/iu, (w) => { size = { th: 1e3, mi: 1e6, bi: 1e9, tr: 1e12 }[$low(w).slice(0, 2)]; return ""; });
    const whole = /^[1-9]\d{0,2}([,\s]\d{3})+/.test(m[2]), n = +(whole ? m[2].replace(/[,\s]/g, "") : m[2].replace(",", ".")), rest = m[6].replace(/[.?;,\s]+$/, "");
    return { n: (m[1] === "-" ? -n : n) / (m[3] || 1) * 10 ** (m[4] || m[5] || 0) * size, rest, unit: measure(rest), listed: !whole && m[2].includes(",") };
  };
  // The unit a question asks for in its words: "how many grams", "in m/s", "(m/s)", "what percent". Null when it names none, or several.
  const asksFor = (q) => {
    for (const lead of [/\bhow many\s+/gi, /\b(?:in|en|to)\s+(?:units? of\s+)?/gi, /\(/g]) {
      const found = [];
      for (const m of q.replace(/\$/g, "").matchAll(lead)) {
        const words = /^[^),?;]*/.exec(q.replace(/\$/g, "").slice(m.index + m[0].length))[0].split(/\s+/);
        for (let n = 4; n; n--) {
          const unit = measure(words.slice(0, n).join(" "), true);
          if (unit && $pairs(unit).length) { $push(found, unit); break; }
        }
      }
      if (found.length) return found.every((unit) => sameUnit(unit, found[0])) ? found[0] : null;
    }
    return /percent/i.test(q) ? measure("%") : null;
  };
  // The number and unit behind a "v =", the question with what it says to type, the unit a bare number is in, and how far off it may be.
  const sized = (s) => quantity(str(s).replace(NAMED, "")), wording = (item) => str(item.q) + " " + str(item.form), unitFor = (item, how) => (item.unit ? measure(item.unit) : asksFor(how)), slackOf = (item) => $abs(+(item.tolerance) || 0);
  // Chemical equations are compared by species and coefficient: order on a side, arrow style, spaces and states do not count.
  const bareChem = (s) => signs(s).replace(/_\{?(\d+)\}?/g, "$1").replace(/\((?:g|l|s|aq)\)/g, "").replace(/<?->|=>|[→⟶⇌⇄]/g, "=");
  const equation = (s) => {
    const sides = bareChem(s).replace(/[.;]\s*$/, "").split("=");
    if (sides.length !== 2) return null;
    const out = sides.map((side) => side.split(/\s+\+\s+|\+(?=\s*\d*\s*[A-Za-z([])/).map((term) => /^\s*(\d*)\s*((?:[A-Z([]|[a-z](?=[a-z]?\d))[A-Za-z0-9()[\]·^+-]*)\s*$/.exec(term) || (/^\s*(\d*)\s*([a-z]{1,2})\s*$/.exec(term))));
    return out.every((side) => side.every(Boolean)) ? out.map((side) => side.map((m) => [m[2], +(m[1] || 1)])) : null;
  };
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  // The same numbers, or all of them times the same whole number when the accepted ones are the smallest and the question did not ask for the smallest.
  const sameCounts = (mine, want, q) => {
    if (mine.length !== want.length) return false;
    const k = mine[0] / want[0];
    if (!mine.every((n, i) => n === want[i] * k)) return false;
    return k === 1 || (k > 1 && Number.isInteger(k) && want.reduce(gcd) === 1 && !/lowest|simplest|smallest/i.test(q));
  };
  const COUNTS = /^\s*\d+(?:\s*[,:;]\s*\d+|\s+\d+)+\s*$/;
  const sameEquation = (mine, want, q) => {
    // Lower-case typing is allowed; once a capital is used, Co and CO differ.
    const low = !mine.flat().some(([name]) => /[A-Z]/.test(name));
    const sorted = (side) => side.map(([name, n]) => [low ? $low(name) : name, n]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]));
    const a = mine.map(sorted), b = want.map(sorted);
    if (a.some((side, i) => side.length !== b[i].length || side.some((term, j) => term[0] !== b[i][j][0]))) return false;
    return sameCounts(a.flat().map((t) => t[1]), b.flat().map((t) => t[1]), q);
  };
  // The equation a question shows, for an accepted answer that is only its coefficients.
  const TERM = "(?:\\d+\\s*|_+\\s*|\\(\\s*\\)\\s*)?[A-Z([][A-Za-z0-9()[\\]·]*", SIDE = TERM + "(?:\\s*\\+\\s*" + TERM + ")*";
  const shown = (item) => {
    const found = new RegExp(SIDE + "\\s*=\\s*" + SIDE).exec(bareChem([item.q, ...list(item.blocks).map((b) => b.value)].map(str).join("\n")).replace(/_+|\(\s*\)/g, ""));
    return found && equation(found[0]);
  };
  // true or false when this is a chemistry answer, null when it is not.
  const chemRight = (typed, accept, item) => {
    const q = str(item.q);
    if (COUNTS.test(accept)) {
      const asked = shown(item), want = accept.match(/\d+/g).map(Number);
      if (!asked || asked.flat().length !== want.length) return null;
      if (COUNTS.test(typed)) return sameCounts(typed.match(/\d+/g).map(Number), want, q);
      let n = 0;
      const mine = equation(typed);
      return !!mine && sameEquation(mine, asked.map((side) => side.map(([name]) => [name, want[n++]])), q);
    }
    const want = equation(accept), mine = want && equation(typed);
    return mine ? sameEquation(mine, want, q) : null;
  };

  // ---------------------------------------------------------------- algebra, judged by its value
  // A small reader of its own, never new Function: what a student types is only ever read as numbers, letters and these signs.
  const CALLS = { sqrt: $Math.sqrt, ln: $Math.log, log: $Math.log10, sin: $Math.sin, cos: $Math.cos, tan: $Math.tan, exp: $Math.exp };
  const SHAPE = /simplif|factor|expand|simplest|lowest|\bforms?\b|scientific|exact|decimal|round|significant|sig\.? ?fig|in terms of|rationali[sz]e|complete the square|rewrite/i;
  const algebra = (source) => {
    const s = signs(source).replace(/\*\*/g, "^").replace(/[·⋅×∙]/g, "*").replace(/π/g, " pi ").replace(/[{]/g, "(").replace(/[}]/g, ")");
    // H2 and 9.8 m are a formula and a measurement, not algebra.
    if (/[A-Za-z]\d|\d\s*(mm|cm|km|nm|kg|mg|mL|ml|ms|Hz|Pa|kJ|mol)(?![A-Za-z])|\d\s+[msgLNJWVAK](?![A-Za-z(^])/.test(s)) return null;
    const words = s.match(/\d+(?:\.\d+)?|\.\d+|[A-Za-z]+|\S/g) || [], tokens = [], vars = $set();
    for (const w of words) {
      if (!/^[A-Za-z]/.test(w)) { $push(tokens, w); continue; }
      // "xcos" is x then cos; three or more loose letters, or two with a capital, are a word or a formula.
      let loose = "";
      for (const part of w.match(/sqrt|sin|cos|tan|exp|log|ln|pi|[A-Za-z]/g)) {
        if (part.length === 1 && part !== "e") loose += part;
        else loose = "";
        if (loose.length > 2 || (loose.length === 2 && loose !== $low(loose))) return null;
        $push(tokens, part);
      }
    }
    let at = 0, bars = 0, ok = true;
    const next = () => tokens[at];
    const take = (t) => (next() === t ? (at++, true) : false);
    const need = (t) => { if (!take(t)) ok = false; };
    const starts = (t) => t !== undefined && (/^[A-Za-z(√]/.test(t) || (t === "|" && !bars));
    const sum = () => {
      let a = term();
      for (let op; ok && (op = next()) && (op === "+" || op === "-"); ) { at++; const x = a, y = term(); a = op === "+" ? (v) => x(v) + y(v) : (v) => x(v) - y(v); }
      return a;
    };
    const term = () => {
      let a = unary();
      for (; ok; ) {
        const op = next() === "*" || next() === "/" ? tokens[at++] : starts(next()) ? "*" : null;
        if (!op) break;
        const x = a, y = unary();
        a = op === "*" ? (v) => x(v) * y(v) : (v) => x(v) / y(v);
      }
      return a;
    };
    const unary = () => {
      if (take("+")) return unary();
      if (!take("-")) return power();
      const a = unary();
      return (v) => -a(v);
    };
    const power = () => {
      const a = atom();
      if (!take("^")) return a;
      const b = unary();
      return (v) => a(v) ** b(v);
    };
    const atom = () => {
      const t = tokens[at++];
      if (t === undefined) { ok = false; return () => NaN; }
      if (/^[\d.]/.test(t)) { const n = +(t); if (Number.isNaN(n)) ok = false; return () => n; }
      if (t === "(") { const a = sum(); need(")"); return a; }
      if (t === "|") { bars++; const a = sum(); need("|"); bars--; return (v) => $abs(a(v)); }
      if (t === "√") { const a = atom(); return (v) => $Math.sqrt(a(v)); }
      if (CALLS.hasOwnProperty(t)) {
        const call = CALLS[t];
        // sin^2(x) is (sin x) squared.
        const raised = take("^") ? atom() : null;
        let a;
        if (next() === "(" || next() === "|" || t === "sqrt") a = atom();
        else for (a = power(); ok && starts(next()) && next() !== "(" && !CALLS.hasOwnProperty(next()); ) { const x = a, y = power(); a = (v) => x(v) * y(v); }
        return raised ? (v) => call(a(v)) ** raised(v) : (v) => call(a(v));
      }
      if (t === "pi") return () => $Math.PI;
      if (t === "e") return () => $Math.E;
      if (!/^[A-Za-z]$/.test(t)) { ok = false; return () => NaN; }
      // The constant of integration may be typed small.
      const name = t === "C" ? "c" : t;
      vars.add(name);
      return (v) => v[name];
    };
    const f = sum();
    return ok && at === tokens.length ? { f, vars: [...vars].sort().join(), signs: /[\d^*/+|()√-]|sqrt|sin|cos|tan|exp|log|ln/.test(s) } : null;
  };
  // "f'(x) =", "y =", "dy/dx =" only say which thing follows.
  const VALUE_NAME = /^\s*(?:d[a-z]\s*\/\s*d[a-z]|y\s*['’′]*|[fgh]\s*['’′]*\s*\(\s*[a-z]\s*\))\s*=(?!=)/;
  const sameValue = (typed, accept, item) => {
    const q = str(item.q);
    if (str(item.unit) || /(?<!\p{L})[fghFGP]['’′]*(\^\{?-1\}?)?\s*\(|(sin|cos|tan)\s*\^\s*[({]?-1/u.test(signs(accept).replace(VALUE_NAME, "")) || /\p{L}\s*×\s*\p{L}/u.test(accept) || /\bd[a-z]\s*\/\s*d[a-z]/.test(accept.replace(VALUE_NAME, "")) || SHAPE.test(wording(item))) return false;
    // Typing back what the question shows is not solving it.
    const squeeze = (t) => t.replace(/\s+/g, "").toLowerCase();
    if (squeeze(typed).length > 2 && squeeze(q).includes(squeeze(typed))) return false;
    const a = algebra(accept.replace(VALUE_NAME, "")), b = a && algebra(typed.replace(VALUE_NAME, ""));
    // Without a letter it is a number, and typing the sum for it is not an answer.
    if (!b || !a.vars || a.vars !== b.vars || !a.signs) return false;
    const names = a.vars.split(",");
    let checked = 0;
    for (let i = 1; i <= 60; i++) {
      const v = {};
      $each(names, (name, j) => (v[name] = ((((i * [0.6180339887, 0.4142135624, 0.7320508076, 0.2360679775][j % 4]) % 1) * 2 - 1) * [1, 3, 10, 40][(i + j) % 4])));
      const x = a.f(v), y = b.f(v);
      // Where only one of the two has a value they are not the same; where neither has, or a number overflows, the point says nothing.
      if (Number.isNaN(x) !== Number.isNaN(y)) return false;
      if (!$finite(x) || !$finite(y)) continue;
      if ($abs(x - y) > 1e-9 * $max($abs(x), $abs(y)) + 1e-12) return false;
      checked++;
    }
    return checked >= 8;
  };

  // What to type, when ChatGPT did not say: made from the shape of the answer, never from its value.
  const formOf = (item) => {
    const answer = str(item.accept[0]), squeeze = (s) => str(s).replace(/\s+/g, "").toLowerCase();
    if (item.form && !(squeeze(answer).length >= 3 && squeeze(item.form).includes(squeeze(answer)))) return item.form;
    if (/^\s*\d+(\s*,\s*\d+)+\s*$/.test(answer)) {
      const parts = answer.split(",").map(Number);
      return "Numbers in order, like " + parts.map(() => (parts.every((n) => n === 1) ? 2 : 1)).join(", ");
    }
    return item.unit ? "In " + item.unit : "";
  };
  // A list of names is right in any order, every part once. Where the question or form says order matters, and for numbers,
  // points and maths, the answer is only read as written.
  const IN_ORDER = /order|sequence|sequential|\bsteps?\b|\brank|arrange|first|last|then\b|follow|small|larg|ascend|descend|increas|decreas|highest|lowest|earli|lates|oldest|newest|chronolog|timeline|pathway|\bfrom\b.*\bto\b|respectiv|reverse|coordinate|interval|vector|matri|ordered|strand|codon|complement|spell/i;
  const JOINS = /\s*(?:[,;\n&]|\band\b|\s\+\s|(?<=[\p{L}\p{N})])\+(?=[\p{L}(]))\s*/iu;
  const listRight = (typed, accept, item) => {
    if (str(item.unit) || LANGUAGE.test(str(item.q)) || IN_ORDER.test(wording(item)) || /[=^√*/|<>→⟶⇌\[\]{}]|^\s*\(|(^|[\s(])[a-z]\s*[-+−]\s*[\da-z]\b/i.test(accept)) return false;
    const parts = (s) => s.split(JOINS).map((p) => plain(p.replace(/^\s*the\s+/i, ""), item.caseSensitive === true || symbolic(accept) || /(?<!\p{L})\p{Lu}\p{L}?(?!\p{L})/u.test(accept))).filter($yes);
    const want = parts(accept);
    // Names only: two to eight of them, each a few words with a letter in it.
    if (want.length < 2 || want.length > 8 || !want.every((p) => /\p{L}/u.test(p) && p.length < 40) || want.every((p) => p.length < 2)) return false;
    return parts(typed).sort().join("\n") === want.sort().join("\n");
  };
  // A slip of the finger in one long word. Forgiven is only what makes no other word: a consonant doubled or not (never before an ending: scraping, scrapping),
  // i for y, in a very long word two neighbours changed places, or a vowel lost between two consonants. A lost consonant is another operation or another molecule
  // (cholecystostomy, cholecystotomy; dichloromethane, dichloroethane). Named here: long words that are another term with one letter less (ammine, amine;
  // collocation, colocation; correspondent, corespondent; alliterate, aliterate; canvasses, canvases). The first letters and the last one always count.
  const slip = (a, b) => {
    const [long, short] = a.length < b.length ? [b, a] : [a, b], end = long.length - 1;
    if (short.length < 8 || /ammine|colloca|respondent|alliterate|canvasse|discusse/.test(long) || long[0] !== short[0] || long[end] !== short[short.length - 1]) return false;
    let i = 0;
    while (i < end && long[i] === short[i]) i++;
    const rest = long.slice(i + 1), same = rest === short.slice(i + 1);
    if (long.length > short.length) return rest === short.slice(i) && (long[i] === long[i - 1] ? /[^aeiouy]/.test(long[i]) && !/^(ing|e[dr]|est|y|able)/.test(rest) : end > 12 && i > 4 && /^[^aeiouy][aeiou][^aeiouy]/.test(long.slice(i - 1)) && !/^.?(tom|scop|yl)/.test(rest));
    return same ? /^(iy|yi)$/.test(long[i] + short[i]) : end > 10 && i > 2 && long.slice(i + 2) === short.slice(i + 2) && long[i] === short[i + 1] && long[i + 1] === short[i];
  };
  // One and many read the same: neuron, neurons; ovary, ovaries; nucleus, nuclei. Not where the "s" makes another word: statistics, means.
  const single_ = (w) => w.replace(/(?<=\p{L}{2})ies$/u, "y").replace(/(?<=mitochondri|bacteri|criteri|phenomen|gangli|flagell)(on|um|a)$/, "a").replace(/(?<=nucle|alveol|bronch|stimul|fung)(us|i)$/, "us").replace(/(?<=us|x|ss)es$|(?<=\p{L}{2}[^sui])(?<!ic|^(new|good|mean|custom|arm|damage|force|right|brain|water|glasse))s$/u, "");
  // Where the word itself is what is asked, every letter and accent counts, and the article does when the question has one.
  const LANGUAGE = /spanish|castilian|deutsch|italiano|french|arabic|english|german|italian|latin\b|portuguese|greek|hebrew|russian|dutch|turkish|español|français|plural|singular|\bspel[lt]|translat|conjugat|\btense\b|gramma|\bverb|noun\b|adjective|adverb|\barticle\b|\bgender|\bsay\b|\bword for\b|traduc|tradui|se dice|dit-on|كيف تقول|ترجم|جمع|مفرد/i;
  const ARTICLE = /^(el|la|los|las|una?|unos|unas|une|les?|des|lo|il|gli|der|die|das|ein|eine)\s+(?=\S)|^l['’]\s*|^ال(?=\p{L}{3})/iu;
  // An accent may be left out of a long word (celula), or of a place's or a person's name, never where it makes another word: año, habló, die Mütter. In Arabic,
  // a word may come without its marks; a mark that is typed must be the right one.
  const MARKS = /[\u064b-\u0652]/;
  const accents = (typed, accept, q) => {
    const words = (t) => $low(str(t).normalize("NFC")).match(/[\p{L}\p{M}]+/gu) || [], mine = words(typed);
    return words(accept).every((w) => w === w.normalize("NFD").replace(/\p{M}/gu, "") || /[\u0600-\u06ff]/.test(w) || mine.includes(w) || w.length > 5 && /[a-z]$/.test(w) && !(/[äöü]/.test(w) && GERMAN.test(accept)) || w.length > 4 && /\S\s+\S/.test(accept) && /^[^a-zäöü][a-z]+$/.test(w) || w.length > 3 && /capital|city|country|\bstate|\bwho\b|\bwhere\b/i.test(q));
  };
  const GERMAN = /^(der|die|das|eine?)\s+\p{Lu}\p{Ll}+$/u;
  const languageRight = (typed, accept, q) => {
    // "ss" is "ß" on a keyboard without it, but not where that is another word: Maße, Masse; Buße, Busse.
    const tidy_ = (s) => $low($trim(str(s)).normalize("NFC")).replace(/[\u064b-\u0652\u0640]/g, "").replace(/(?<!(?<!\p{L})(ma|bu|ru(?=ße)|scho|fl[oö])(?=ß(e[ns]?)?(?!\p{L})))ß/gu, "ss").replace(/œ/g, "oe").replace(/[’`]/g, "'").replace(/[¿¡.!?;,]+/g, "").replace(/\s+/g, " ").replace(/^(the|an?|to) /, "");
    const a = tidy_(typed), b = tidy_(accept);
    // It may be left out, never swapped, and never added: apto cannot know that one.
    return !!a && (a === b || !/\barticle|gender|\b(him|her|s?he|them|they)\b|['"‘“:].*\b(it|one)\b|\b(the|an?|some)\s+(?!([a-z]+ )?(word|term|name|plural|singular|noun|verb|translation|form)\b)/i.test(q) && a === b.replace(ARTICLE, "")) || !!a && /german/i.test(q) && a === b.replace(/[äöü]/g, (c) => ({ ä: "ae", ö: "oe", ü: "ue" })[c]);
  };
  // A sign, a digit beside a letter, the name of a function or a letter on its own is a formula, a symbol or a variable: read exactly.
  // A letter that only names one of several (vitamin A, type B) is not.
  const NAMING = /\b(vitamin|type|hepatitis|group|factor|class|stage|grade|phase|plan|protein)\s+[a-z]\b/gi;
  const symbolic = (s) => /[=^√*×·⋅<>≤≥≠±∞∫∑→⇌|{}\[\]+_~≈∝∂∇°%$]|^\s*-|(?<!\p{L})\p{L}{1,2}\s*[-/]|[-/]\s*\p{L}{1,2}(?!\p{L})|\d\p{L}|\p{L}\d|(?<!\p{L})(sin|cos|tan|cot|sec|csc|log(?! (in|out|on|off)\b)|ln|exp|sqrt|lim)(?!\p{L})|(?<![\p{L}'’.])[^\P{L}aAI](?![\p{L}'’.])/iu.test(signs(s).replace(NAMING, "").replace(/(\d)(st|nd|rd|th|s)(?!\p{L})/giu, "$1"));
  // The names of code are read exactly: readline is not readlines. Told by a language in the question or the item's or the card's topic, or by the answer's own form (df.mean, parseInt).
  // A word that other subjects use too ("method", "statement") tells it only in the question, beside something that shows code.
  const CODE = /python|java|sql|pandas|html|css|bash|regex|c\+\+|programming|linux|unix|\bgit\b/i;
  const coding = ({ q, topic, about, accept }) => CODE.test([q, topic, about].map(str).join(" ")) || /\b(keyword|command)/i.test(q) || /\b(method|clause|attribute|tag|statement|quer(y|ie)|librar(y|ie))s?\b/i.test(q) && (/\b(rows?|columns|tables?|data ?frame|integer|arrays?|strings?|loops?|lines|(a|which) list|files?|folders?|directory|database|scripts?|plots?|browser|returns?|prints?|(?<!genetic )code)\b/i.test(q) || /[a-z][A-Z]|\(\)|\w[._]\w/.test(accept));
  // a, an, the, the same in Spanish, French and Arabic, and a leading "it", "they", "it is", "to" may differ. Every other word, in its order, may not.
  // An "A" that names something (vitamin A, type A blood) is a word like any other; numbers and maths are never read this way.
  const wordsRight = (typed, accept, item) => {
    if (str(item.unit) || ![typed, accept].every((s) => /^[\p{L}\p{M}\s.,;:'’!?-]+$/u.test(s) && !/^\s*-|\s-|-\s|(?<!\p{L})\p{L}!/u.test(s)) || symbolic(typed) !== symbolic(accept)) return false;
    const letter = [typed, accept].some((s) => /\S\s+A(?!\p{L})/u.test(s)), exact = item.caseSensitive === true;
    const core = (s, gap) => {
      // A hyphen joins two ordinary words; "re-sign" and "D-glucose" keep theirs.
      const w = s.replace(/(^|\s)l['’](?=\p{L}{3})/giu, "$1").replace(/(?<=\p{L}{3}|(?<!\p{L})co)[-‐‑](?=\p{L}{4})/giu, gap || "").split(/[\s,;:.!?]+/).filter($yes).map((x) => plain(x, exact).replace(/^ال(?=\p{L}{3})/u, "").replace(/ulph/g, "ulf").replace(/ae(?=m|sth|di|col)|(?<=rrh)oe(?=a)|^oe(?=[ds])/g, "e"));
      if (/^(it|they)$/i.test(w[0])) { w.shift(); if (/^(is|are)$/i.test(w[0])) w.shift(); }
      else if (/^(it['’]s|to)$/i.test(w[0]) || w.length > 1 && /^(el|la|los|las|una?|une|les?)$/i.test(w[0]) && !/^\s*\p{L}+\s+\p{Lu}/u.test(accept)) w.shift();
      return w.filter((x, i) => !/^(a|an|the)$/i.test(x) || (/^a$/i.test(x) && (letter || i === w.length - 1)));
    };
    const mine = core(typed), want = core(accept), q = str(item.q), code = coding(item) || /\p{Ll}\p{Lu}\p{Ll}|\p{L}\.\p{Ll}{2}/u.test(accept);
    // Its dots count, and its hyphens where it is one name (text-align).
    if (!want.length || code && (/\p{L}\.\p{L}/u.test(typed + "|" + accept) || !/\S\s+\S/.test(accept) && /-/.test(typed) !== /-/.test(accept))) return false;
    if (mine.join(" ") === want.join(" ") || core(typed, " ").join(" ") === core(accept, " ").join(" ")) return true;
    // A bare word as the question is a vocabulary card, and a word the question shows is not a slip of another one.
    const told = core(q);
    if (exact || code || /\p{Lu}{2}/u.test(accept) || /stands? for|abbrev/i.test(q) || told.length < 3 || mine.length !== want.length) return false;
    // One word may differ, not two.
    let other = 0;
    return mine.every((x, i) => x === want[i] || !other++ && !told.includes(x) && (single_(x) === single_(want[i]) || slip(x, want[i])));
  };
  // "May 8, 1945", "8 May 1945" and "8th of May 1945": the month and the numbers in their order. Null when there is no month in it.
  const dated = (s) => {
    const words = $low(signs(s)).replace(/(\d)(st|nd|rd|th)\b/g, "$1").split(/[\s,.]+/).filter((w) => w && !/^(the|of|on|in)$/.test(w));
    const month = words.filter((w) => /^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*$/.test(w)), rest = words.filter((w) => /^\d+$/.test(w));
    return month.length === 1 && rest.length && rest.length + 1 === words.length ? month[0].slice(0, 3) + rest : null;
  };
  // "2:30pm", "2:30 p.m." and "02:30 PM" are one time.
  const clock = (s) => { const m = /^\s*0?(\d{1,2}:\d\d)\s*([ap])\.?\s?m\.?\s*$/i.exec(s); return m && $low(m[1] + m[2]); };
  // Capitals count only where they plainly change the meaning, decided for each accepted answer on its own: genotypes, symbols and formulas, and m or M in a unit. In doubt, either case is taken.
  const squash = (t) => str(t).replace(/[\s^{}_]/g, "");
  const GENES = /genotype|allele|punnett|gamete|heterozyg|homozyg|dominant|recessive|\bcross\b|\b(?:([A-Za-z])\1){1,3}\s*[x×]\s*(?:([A-Za-z])\2){1,3}\b/i;
  const ELEMENTS = "H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Nd Pt Au Hg Pb Bi Po Rn Ra U Pu W Hf".split(" ");
  // The letters of a formula, without its charge, numbers and brackets.
  const core = (t) => t.replace(/[()\[\]·+\-^\d]/g, "");
  const formula = (t) => {
    const parts = core(t).match(/[A-Z][a-z]?|[a-z]/g);
    return !!parts && parts.every((p) => ELEMENTS.includes(p));
  };
  const genes = (t) => /^(([A-Za-z])\2)+$/i.test(t) || /^(X[A-Za-z]?|Y){2,}$/.test(t) && t.includes("X");
  const capsCount = (accept, q) => {
    const t = squash(accept).replace(/[.;,]+$/, ""), genetic = GENES.test(q);
    if (genes(t) && (genetic || /[a-z][A-Z]|[A-Z][a-z]|X/.test(t) && t.length > 1)) return true;
    // "all Pp": a pair of one letter in two cases, inside a longer answer.
    if ((str(accept).match(/\b([A-Za-z])\1\b/gi) || []).some((p) => p[0] !== p[1])) return true;
    if (genetic && (/^[A-Za-z]$/.test(t) && !(/blood/i.test(q) && /[ABO]/.test(t)) || /\b([A-Za-z])\1\b/i.test(accept))) return true;
    if (/^[A-Za-z]$/.test(t)) return /symbol|\bunits?\b|constant|denote/i.test(q);
    // A unit on its own: mW is not MW.
    if (/^[mM](W|V|A|J|N|Hz|Pa)$/.test(t)) return true;
    if (!formula(t)) return false;
    const c = core(t);
    // Co and CO are two things; a number or an inner capital makes it a formula; Na or Fe is a symbol where chemistry is asked.
    return /^C[oO]$/.test(c) || /\d/.test(t) || /.[A-Z]/.test(c) || /^[A-Z][a-z]$/.test(c) && /symbol|element|chemical|formula|\bions?\b|compound|periodic/i.test(q);
  };
  // "h2o" can only be H2O; "co" may be Co or CO, so there the capitals still decide.
  const oneReading = (t) => formula(t) && !/^\d+[A-Z]$/.test(t) && !genes(t) && (/\d/.test(t) || (t.match(/[A-Z]/g) || []).length > 1 && !(t.length === 2 && (t === "NO" || ELEMENTS.includes(t[0] + t[1].toLowerCase()))));
  // Ca+2 is Ca2+.
  const charged = (t) => t.replace(/([+-])(\d)$/, "$2$1");
  // O^2- is not O2^-, nor N^3- (N-3) N3^-: where both say which number is the charge, or a molecule of one element could be meant, that is compared too.
  const ion = (s) => { const m = /^([A-Z][A-Za-z\d()]*?)(?:\^\{?(\d?)([+-])(\d?)\}?|([+-])(\d))$/.exec(signs(s).replace(/[\s_.]/g, "")); return m && m[1] + "^" + ((m[2] || m[4] || m[6] || "") + (m[3] || m[5])); };
  const otherIon = (a, b) => { const x = ion(a), y = ion(b); return x && y ? x !== y : !!(x || y) && /^([NOSCIHP]|Hg)\d/.test(squash(signs(x ? b : a))) && /^([NOSCIHP]|Hg)\^/.test(x || y); };
  // Typed all small, or all capitals for a longer formula (HCL), where only one formula can be meant.
  const lowered = (typed, accept) => {
    const t = charged(squash(typed)), a = charged(squash(accept));
    return (t === t.toLowerCase() || t === t.toUpperCase() && core(t).length > 2) && oneReading(a) && a.toLowerCase() === t.toLowerCase();
  };
  // Words of three letters or more read the same in either case ("All Pp"), unless a capital sits inside them (NaOH).
  const soften = (t) => str(t).replace(/(?<![A-Za-z\d])[A-Za-z]{3,}(?![A-Za-z\d])/g, (w) => (genes(w) || /.[A-Z]/.test(w) ? w : w.toLowerCase()));
  // A heterozygote reads the same either way round, and so do the X chromosomes.
  const paired = (t) => {
    const x = squash(t);
    if (/^(X[A-Za-z]?|Y)+$/.test(x) && x.includes("X")) return x.match(/X[A-Za-z]?|Y/g).sort((a, b) => (a < b ? -1 : 1)).join("");
    return str(t).replace(/([A-Za-z])([A-Za-z])/g, (m, a, b) => (a !== b && a.toLowerCase() === b.toLowerCase() && a > b ? b + a : m));
  };
  // Everyday short forms of long words.
  const longer = (t) => str(t).replace(/\b(carb|chromo|mito)(s?)\b/gi, (m, a, s) => ({ carb: "carbohydrate" + s, chromo: "chromosome" + s, mito: "mitochondria" })[a.toLowerCase()]);
  // "Photosystem 2" is "Photosystem II": a Roman numeral after a name reads as its number. A lone I or V only after a word that is numbered that way.
  const ROMAN = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9 };
  const numbered = (t) => str(t).replace(/(?<=\p{L}{2} )(ii|iii|iv|vi|vii|viii|ix)(?![\p{L}\p{N}])|(?<=\b(?:war|photosystem|complex|type|class|phase|stage|meiosis|mitosis|polymerase) )(i|v)(?![\p{L}\p{N}'])/giu, (r) => ROMAN[r.toLowerCase()]);
  // Where a question asks how to write a number, 2/4 is not 1/2 and 300000000 is not 3×10^8.
  // Neither is a blood pressure of 120/80 the number 1.5.
  const WRITTEN = /blood pressure|\bvision|acuity|lowest|simplest|simplif|\breduce|\bas an? [\w ]*(fraction|decimal)|scientific|signature|\bmonth|\bdate\b/i;
  const NTH = /^(st|nd|rd|th)\b\s*/i;
  // A number raised to a power is not the top of a fraction: mv^2/2.
  const over_ = (s) => (/(?<![\^\d.])\d+\s*\/\s*\d+/.exec(signs(s)) || [""])[0].replace(/\s/g, "");
  const POWER = /10\s*\^|\de[+-]?\d/i;
  // An accepted answer in words: without marks, and a formula in plain letters.
  const bareAnswer = (s) => { s = unmark(s); return /\$.*\$|\\/.test(s) ? spoken(s) : s; };
  const typedRight = (typed, item) => {
    const accept = item.accept.map(bareAnswer), between = /^\s*\d+\s*([:–-])\s*\d+\s*$/;
    // A held space bar is one space. Far longer than the answer is no answer, and thousands of brackets are more than a reader of formulas can hold.
    typed = str(typed).replace(/(\s)\s+/g, "$1");
    if (typed.length > 400 + 2 * accept.join().length) return false;
    item = { ...item, accept };
    if (judged(typed.replace(/^(\s*\d+) to (\d+\s*)$/, (m, a, b) => { const x = accept.map((s) => between.exec(s)).find($yes); return x ? a + x[1] + b : m; }), item)) return true;
    // A right number with the student's own working behind it, or in front of a "=": taken when the working is plain sums that come to that number.
    const [, last, first] = /^([^=]*\d[^=]*)=([^=]+)$/.exec(typed) || [], [, head, tail] = last ? [0, first, last] : /^(.*?\d.*?)\s*(?:[,;](?!\d)|:\s|\(|\b(?=[bcdfpsw]))\s*(?:(?:because|since|from|porque|car|parce que|weil|denn|pois)\b)?(.+)$/i.exec(typed) || [];
    const sum = tail && $low(signs(tail)).replace(/(\d),(?=\d)/g, "$1.").replace(/(?<=\d\s*)(divi?d\w*( by| por| entre)?|geteilt durch|durch|entre|over|÷)/g, "/").replace(/(?<=\d\s*)(times|multiplied by|mal|fois|vezes|por|[x×])(?=\s*\d)/g, "*").replace(/(?<=\d\s*)\p{L}+/gu, (w) => (measure(w) ? "" : w)).replace(/^([^(]*)\)\s*$/, "$1").replace(/[.;,\s]+$/, "");
    if (!sum || !/^[\d\s.()+*/-]+$/.test(sum) || !/\d.*[+*/-].*\d/.test(sum) || !judged(head, item)) return false;
    const mine = sized(head), worked = mine && algebra(sum);
    return !!worked && near_(worked.f({}), mine.n);
  };
  // The same number, or one the rounding of the other.
  const near_ = (a, b) => a === b || $abs(a - b) <= $abs(b) * 1e-9 || [[a, b], [b, a]].some(([x, y]) => [2, 3, 4, 5].some((n) => +x.toPrecision(n) === y) || x % 1 !== 0 && ($round(x) === y || $abs(x - y) <= $abs(y) * .02));
  // Surely wrong: another number of the same unit, another date, or the opposite. An answer that is neither this nor right is one the card is not sure of.
  const OPPOSITE = "true|false,yes|no,si|no,oui|non,ja|nein,sim|nao,vrai|faux,verdadero|falso,verdadeiro|falso,richtig|falsch,نعم|لا,صح|خطأ,increas|decreas,hyper|hypo,exo|endo,high|low,more|less,left|right,positive|negative,before|after,without|with,not |".split(",").map((x) => signs(x).split("|"));
  const typedWrong = (typed, item) => {
    if (typedRight(typed, item)) return false;
    const accept = item.accept.map(bareAnswer), how = wording(item), tidy = (s) => $low(signs(s)).replace(/^\s*(the|an?|el|la|le|der|die|das)\s+|[\s.!?]+$/g, "").trim();
    // A minus may only say which way: "it fell by 5" and -5.
    const away = /f[ae]ll|drop|decreas|los[est]|less|below|magnitud|chang|direct|\bwork|accelerat/i.test(how), mine = tidy(typed), x = sized(typed);
    if (accept.map(tidy).some((a) => OPPOSITE.some(([p, r]) => [[p, r], [r, p]].some(([p, r]) => p && mine.split(p).join(r) === a && mine !== a)) || !away && ("-" + mine === a || mine === "-" + a))) return true;
    const asked = unitFor(item, how) || accept.map(sized).find((y) => y && y.unit && y.rest)?.unit || {}, slack = slackOf(item);
    return accept.every((a) => {
      const [day, own] = [typed, a].map((s) => (s = dated(s)) && [s.slice(0, 3), ...s.match(/\d+/g).map((n) => n % 100).sort()]);
      if (day && own) return day.length === own.length && day.join() !== own.join();
      // The same name with another number: Photosystem 1 for Photosystem II.
      const [p, r] = [typed, a].map((s) => /^([\p{L} ]+?)[ -]*(\d+)$/u.exec(tidy(numbered(s))));
      if (p && r && p[1] === r[1]) return !near_(+p[2], +r[2]);
      const y = sized(a);
      if (!x || !y || /^:/.test(x.rest) || [x, y].some((z) => z.listed && !z.rest)) return false;
      // 3.6 for "3.6 million", and 6.02 for "6.02 × 10^23": the number without its scale.
      if ($abs(x.n - y.n) <= slack || near_(x.n, y.n) || away && x.n === -y.n || near_(x.n, sized(a.replace(/ (\w+illion|thousand)|\s*[^\d\s.,/]\s*10\S+/i, "")).n)) return false;
      // 25 for 0.25, and 1.000 for a thousand.
      const by = $max($abs(x.n / y.n), $abs(y.n / x.n));
      if (near_(by, 100) && !(x.rest && y.rest) || near_(by, 1000) && /\d[.,]\d{3}/.test(typed + a)) return false;
      const unit = (z) => (!z.rest ? asked : z.unit || plain(how).includes("howmany" + plain(z.rest)) && {});
      return !!x.rest && plain(x.rest) === plain(y.rest) || sameUnit(unit(x), unit(y));
    });
  };
  // A typed answer is right only when it is surely right. What kind of answer the card's own one is comes first, and only the judge of that kind is asked:
  // a right one refused costs the student a press on "I was right", a wrong one taken teaches something false.
  const judged = (typed, item) => {
    const { accept } = item, exact = item.caseSensitive === true, q = str(item.q), how = wording(item);
    if (numbered(typed) !== typed || accept.some((a) => numbered(a) !== a)) return judged(numbered(typed), { ...item, accept: accept.map(numbered) });
    if (longer(typed) !== typed || accept.some((a) => longer(a) !== a && typed.length > a.length)) return judged(longer(typed), { ...item, accept: accept.map(longer) });
    if (!exact) {
      const strict = accept.filter((a) => capsCount(signs(a), q));
      if (strict.length) {
        const as = (t) => charged(squash(soften(paired(signs(t)))).replace(/[.;,]+$/, "")), mine = as(typed);
        const power = (s) => /[A-Za-z)]\^\{?\d+\}?(?![\d+-])/.test(signs(s));
        if (strict.some((a) => !otherIon(typed, a) && power(typed) === power(a) && (as(a) === mine || lowered(signs(typed), signs(a))))) return true;
        // Anything else that differs only in capitals is wrong; a longer answer is still read below, capitals counting. The other accepted answers take either case.
        if (judged(typed, { ...item, accept: strict.map(soften), caseSensitive: true })) return true;
        const rest = accept.filter((a) => !strict.includes(a));
        return rest.length > 0 && judged(typed, { ...item, accept: rest });
      }
    }
    // "5 ML" is only shouting, unless the card itself speaks of megalitres.
    if (!/ML/.test(accept + str(item.unit))) typed = typed.replace(/(\d\s*)ML\b/, "$1mL");
    const asked = unitFor(item, how), slack = slackOf(item);
    const same = (a, b) => $abs(a - b) <= slack + $abs(b) * 1e-9;
    return accept.some((a) => {
      const chem = chemRight(typed, a, item);
      if (chem != null) return chem;
      if (warmer(typed, a + " " + str(item.unit), how) || otherIon(typed, a) || MARKS.test(typed) && $trim(typed) !== $trim(a)) return false;
      if (clock(a) && clock(typed)) return clock(a) === clock(typed);
      const date = dated(a);
      if (date) return dated(typed) === date;
      const y0 = quantity(a), maths = symbolic(a) || /^[a-z]+[A-Z][a-z]/.test(a) && coding(item) || /^[a-z]+[A-Z][a-z]|^(True|False|None)$/.test(a) && /variable|function|method|snippet|\bcode|identif|declar|python/i.test(q) || /^\S{1,5}$/.test(a) && /\p{Lu}(?!\p{Ll}{2})/u.test(a) && /symbol|\bunits?\b/i.test(q);
      if (!y0 && !maths && (LANGUAGE.test(how) || /^(el|la|los|las|una?|une|les?)\s+\p{Ll}/u.test(a) || GERMAN.test(a))) return languageRight(typed, a, q);
      if (!accents(typed, a, q) || !accents(a, typed, q)) return false;
      if (listRight(typed, a, item)) return true;
      if (!y0 && !maths && wordsRight(typed, a, item)) return true;
      const mineOver = over_(typed), wantOver = over_(a);
      if (mineOver && wantOver && mineOver !== wantOver && !/\d\s+\d+\s*\//.test(typed + "|" + a) || WRITTEN.test(how) && (mineOver !== wantOver || POWER.test(signs(typed)) !== POWER.test(signs(a)))) return false;
      const named = (s) => (NAMED.exec(s) || [""])[0], own = named(typed), theirs = named(a);
      // "3" for "x = 3", unless the equation is what was asked for.
      if (!theirs || plain(own) === plain(theirs) || !own && !/equation|\bline\b/i.test(q)) {
        // "How many chambers?": "4 chambers" is 4. "1776 AD" is 1776, and "84th" is 84 where a place is asked.
        const counted = (s, other) => {
          const x = quantity(s);
          if (x && (!x.unit && plain(q).includes("howmany" + plain(x.rest)) || !other && (/^(ad|a\.d|ce|c\.e)$/i.test(x.rest) && /year|when|\bdate/i.test(q) && !/\bb\.?c/i.test(q) || /^(st|nd|rd|th)$/i.test(x.rest) && /percentile|century/i.test(q)))) { x.rest = ""; x.unit = {}; }
          return x;
        };
        const y = counted(a.slice(theirs.length), 1), x = counted(typed.slice(own.length), y && y.rest);
        // "3,5" may be a list of two; it is a number only with a unit after it.
        if (x && y && x.unit && y.unit && !(y.listed && !y.rest)) {
          // Not where the question names its unit.
          if (!asked && !y.rest && isPercent(x.unit)) return isShare(y.n, how) && same(x.n / 100, y.n) || thirds(typed, a, how);
          if (!asked && !x.rest && isPercent(y.unit)) return $abs(x.n) < 1 && same(x.n * 100, y.n) || x.n > 1 && same(x.n, y.n);
          // Dollars where a price is asked and no coin is named.
          if (!asked && !y.rest && sameUnit(x.unit, { $: 1 }) && /\b(cost|price|pay|paid|spend|spent|earn|owe|worth)/i.test(q)) return same(x.n, y.n);
          return (x.rest ? sameUnit(x.unit, y.rest ? y.unit : asked) : !y.rest || sameUnit(asked, y.unit)) && (same(x.n, y.n) || !x.rest && !y.rest && thirds(typed, a, how));
        }
        // A unit not known here, or a thing that is counted: the same words, small and capital letters counting in a short one.
        if (x && y && x.rest && y.rest && !maths) {
          const lone = (t) => t.replace(NTH, "").replace(/\./g, "").replace(/^(bc)e$/i, "$1").replace(/^ce$/i, "ad");
          const [r, w] = [x.rest, y.rest].map(lone);
          // The 18th century is not 18 centuries.
          return NTH.test(x.rest) === NTH.test(y.rest) && same(x.n, y.n) && (plain(r, true) === plain(w, true) || (/^(bce?|ad|ce|[ap]m)$/i.test(w) || w.split(/\s+/).every((t) => /^\p{L}{4,}$/u.test(t))) && (plain(r) === plain(w) || wordsRight(r, w, item)));
        }
      }
      // Capitals count in a formula, a symbol and a unit; not in the name of a function, nor in a longer name that holds a number (vitamin B12, CD4), nor in a lone letter that is no symbol (capsCount has judged those).
      const strict = exact || !!item.unit || !!(y0 && y0.rest) || maths && !(/^\s*[A-Za-z][+-]?\s*$/.test(a) || symbolic(a) && /\p{L}{4}|\p{Lu}{2}/u.test(a) && !/\/\s*\p{Ll}/u.test(a) && !/symbol|\bunits?\b/i.test(q) && !/[=^√+*<>|]|^\s*-/.test(a));
      const bare = (s) => { const t = plain(maths ? s.replace(/\b(sin|cos|tan|log|ln|exp|sqrt)(?![a-z])/gi, $low).replace(/(sin|cos|tan|log|ln)\s*\((\p{L})\)(?!\s*\^)/gu, "$1$2") : s, strict), unit = plain(item.unit, strict); return unit && t.endsWith(unit) ? t.slice(0, -unit.length) : t; };
      // "the rapist" is not "therapist", nor "green house" "greenhouse"; a letter alone may stand apart (K sp).
      const parted = (s) => $trim(s).split(/\s+/);
      if (!maths && !y0 && [typed, a].every((s) => /^[\p{L}\p{M}\s.'’-]+$/u.test(s) && !/(^|\s)[^\Wa]\s/i.test(s)) && parted(typed).length !== parted(a).length) return false;
      const mine = bare(theirs ? typed : typed.replace(NAMED, "")), want = bare(a), n = number(mine), m = number(want);
      return mine !== "" && ((n != null && m != null ? same(n, m) : mine === want) || sameValue(typed, a, item));
    });
  };
  // 0.33 and 33% are what a student writes for 1/3: a fraction without an end, rounded rightly to two places or more, where nothing exact is asked.
  const thirds = (typed, accept, how) => {
    const [, a, b] = /^\s*(\d+)\s*\/\s*(\d+)\s*$/.exec(accept) || [], m = /^\s*0?[.,](\d{2,})\s*$/.exec(typed) || /^\s*(\d\d)\s*%\s*$/.exec(typed);
    return !!a && !!m && !/exact|fraction/i.test(how) && a / b < 1 && (a / b * 1e4) % 1 > 1e-6 && (a / b).toFixed(m[1].length).slice(2) === m[1];
  };

  // ChatGPT's data is not always tidy; anything that cannot be asked is left out, never thrown.
  const indexOf = (choices, a) => {
    if ($isNum(a)) return choices[a] != null ? a : -1;
    const t = $low($trim(str(a)));
    const as = choices.findIndex((c) => $trim(str(c)) === $trim(str(a)));
    if (as >= 0) return as;
    let i = choices.findIndex((c) => $low($trim(str(c))) === t);
    if (i < 0 && /^[a-z][).]?$/.test(t)) i = t.charCodeAt(0) - 97;
    if (i < 0 && /^\d+$/.test(t)) i = +(t);
    return choices[i] != null ? i : -1;
  };
  // Names ChatGPT uses for the same things. Ours wins when both are there.
  const ALIASES = { question: "q", prompt: "q", stem: "q", options: "choices", correct: "answer", correctanswer: "answer", correctanswers: "answer", correctindex: "answer", correctoption: "answer", answerindex: "answer",
    explanation: "why", explain: "why", rationale: "why", feedback: "why", tip: "hint", term: "front", definition: "back", render: "draw", setup: "draw", visual: "draw" };
  const tidy = (raw) => {
    const out = { ...raw };
    for (const [name, value] of $pairs(raw)) {
      const to = ALIASES[$low(name).replace(/[_\s-]/g, "")];
      if (to && (out[to] == null || out[to] === "") && value != null) { out[to] = value; delete out[name]; }
    }
    if (out.answers != null && out.answer == null && out.accept == null) out[list(out.choices).length ? "answer" : "accept"] = out.answers;
    delete out.answers;
    return out;
  };

  // A drawing is a function; one written as text is read, and written HTML is shown without anything that runs or loads.
  const safeHtml = (source) => {
    const body = parsed(source);
    $all(body, "script,iframe,object,embed,link,meta,base,style,form").forEach((n) => n.remove());
    for (const node of $all(body, "*")) for (const a of [...node.attributes]) {
      if (/^on/i.test(a.name) || /url\(|@import/i.test(a.value) || (/href|src|action/i.test(a.name) && !/^\s*(#|data:image\/)/i.test(a.value))) node.removeAttribute(a.name);
    }
    $all(body, "svg").forEach((svg) => svg.replaceWith(safeSvg(svg.outerHTML) || ""));
    $all(body, "img:not([src])").forEach((n) => n.remove());
    return [...body.childNodes].map((n) => D.importNode(n, true));
  };
  const drawing = (d) => {
    if ($isFn(d)) return d;
    const text = $trim(str(d));
    if (!text) return null;
    if (text[0] === "<" && !/^<(b|i|em|strong)\b/i.test(text)) return (box) => box.append(...safeHtml(text));
    if (/^(async\s+)?(function\b|\(|[\w$]+\s*(=>|\([^)]*\)\s*\{))/.test(text)) {
      const source = /^(async\s+)?(?!function\b)[\w$]+\s*\([^)]*\)\s*\{/.test(text) ? text.replace(/^(async\s+)?/, "$1function ") : text;
      try { const out = new Function("return (" + source + ")")(); if ($isFn(out)) return out; } catch (error) { $warn(error); }
      // Source that cannot be read is not shown to the student as text.
      return null;
    }
    return (box) => el(box, "div", "note", fmt(text));
  };

  // ChatGPT's own name for the essay card, which the card already says above it.
  const LABEL = /^\W*essay[ _-]*(grade|grader|help|helper)?\W*$/i;
  const flat = (x) => list(x).flat(Infinity);
  const textOf = (c) => (c && $obj(c) ? str(c.text ?? c.label ?? c.value ?? c.choice ?? c.option) : str(c));
  // An item becomes a question only when its answer can be read for certain. Anything else with something to show is a
  // "look" step: shown, never scored. Only an item with nothing at all is left out.
  const readItem = (given) => {
    if ($isText(given)) given = { text: given };
    if (!given || !$obj(given)) return null;
    const raw = tidy(given);
    const essay = ["grade", "essay"].find((k) => raw[k] != null);
    const base = { q: textOf(raw.q), blocks: blocks(raw), svg: raw.svg, hint: str(raw.hint), why: str(raw.why), topic: str(raw.topic), essay, draw: essay ? essayTool(essay, essay === "grade" ? maxed(raw.grade) : raw.essay) : raw.graph ? null : drawing(raw.draw), map: raw.map, words: raw.words, graph: raw.graph };
    base.live = !!(base.draw || base.map || base.words || base.graph);
    const code = unfenced(raw.code);
    base.q = unrepeat(base.q, code);
    if (essay && LABEL.test(base.q)) base.q = "";
    const asks = !!(base.q || base.blocks.length || base.svg || base.live);
    const look = (choices) => {
      const item = { ...base, kind: "look", choices: choices || [] };
      item.q = item.q || textOf(raw.front) || textOf(raw.back);
      if (!item.q && !item.blocks.length) for (const [name, value] of $pairs(raw)) if ($isText(value) && value && !GIVES_AWAY.test(name) && !/^(svg|topic|draw|hint|why|unit|type|kind|id)$/i.test(name) && !(essay && (isMark(name, value) || LABEL.test(value) || /^(activity|title)$/i.test(name)))) $push(item.blocks, { kind: "text", value });
      return item.q || item.blocks.length || item.svg || item.live || item.choices.length || item.why || item.hint ? item : null;
    };
    const tool = mnemonicItem(base, raw.mnemonic) || stepsItem(base, raw.steps);
    if (tool) {
      if (tool.kind === "steps") {
        const text = [tool.q, ...tool.given, ...tool.list.map((s) => str(s.ask))].join(" "), mine = picture(text, raw, !!raw.svg, tool.q);
        if (mine) Object.assign(tool, { svg: mine, draw: null, live: false });
        else if (!tool.svg && !tool.draw && /\b(draw|picture|sketch|diagram)/i.test(text)) tool.blocks = tool.blocks.concat({ kind: "text", value: "This card has no picture." });
      }
      return tool;
    }
    const front = textOf(raw.front);
    if (front) return textOf(raw.back) || base.why ? { ...base, kind: "flip", front, back: textOf(raw.back), sort: str(raw.kind), slide: str(raw.slide), blank: str(raw.blank), shown: raw.picture } : look();

    if (raw.choices == null && raw.order != null) {
      const steps = flat(raw.order).map(textOf).filter($yes);
      return $set(steps).size > 1 ? { ...base, q: base.q || "Put these in order", kind: "order", steps } : look(steps);
    }
    if (raw.choices == null && raw.pairs != null) {
      const both = (p) => ($isList(p) ? [textOf(p[0]), textOf(p[1])] : p && $obj(p) ? [textOf(p.left ?? p.term ?? p.a ?? p.from), textOf(p.right ?? p.definition ?? p.b ?? p.to ?? p.match)] : ["", ""]);
      const all = ($isList(raw.pairs) ? raw.pairs : raw.pairs && $obj(raw.pairs) ? $pairs(raw.pairs) : []).map(both);
      const good = all.filter((p) => p[0] && p[1]);
      // A pair with one side missing cannot be matched; its other side is still shown.
      const half = all.filter((p) => !(p[0] && p[1])).map((p) => p[0] || p[1]).filter($yes);
      if (half.length && good.length > 1) $push(base.blocks, { kind: "text", value: half.join("\n") });
      return good.length > 1 ? { ...base, q: base.q || "Match each pair", kind: "match", pairs: good } : look(all.flat().filter($yes));
    }

    const rows = flat(raw.choices && $obj(raw.choices) && !$isList(raw.choices) ? Object.values(raw.choices) : raw.choices);
    let texts = rows.map(textOf);
    const flagged = rows.map((c, i) => (c && $obj(c) && ($String(c.correct ?? c.isCorrect) === "true") ? i : -1)).filter((i) => i >= 0);
    let answer = raw.answer == null && flagged.length ? (flagged.length > 1 ? flagged : flagged[0]) : raw.answer;
    const truth = flat(answer).length === 1 && /^(true|false)$/i.test(str(flat(answer)[0]));
    if (!rows.length && raw.accept == null && truth) { texts = ["True", "False"]; answer = str(flat(answer)[0]).toLowerCase() === "true" ? 0 : 1; }
    const choices = texts.filter((c) => c !== "");
    if (rows.length || choices.length) {
      // Positions are counted as written; one that points at nothing readable makes the whole answer unreadable.
      const wanted = flat(answer), found = wanted.map((a) => indexOf(texts, textOf(a) || (typeof a === "boolean" ? $String(a) : "")));
      const numbered = wanted.map((a, i) => ($isNum(a) && texts[a] != null ? a : found[i]));
      const right = [...$set(numbered.map((i) => (i >= 0 && texts[i] ? choices.indexOf(texts[i]) : -1)))];
      if (!asks || choices.length < 2 || !wanted.length || right.some((i) => i < 0)) return look(choices);
      // One line per wrong choice, in the order the choices were written.
      const whyNot = $isList(raw.no) ? choices.map((c) => str(raw.no[texts.indexOf(c)])) : undefined;
      return { ...base, kind: $isList(answer) ? "many" : "one", choices, right, whyNot };
    }
    const accept = flat(raw.accept != null ? raw.accept : answer).map(textOf).filter($yes);
    if (!asks || !accept.length) return look();
    const item = { ...base, kind: "typed", accept, unit: str(raw.unit), tolerance: raw.tolerance, caseSensitive: raw.caseSensitive === true, form: str(raw.form) };
    item.form = formOf(item);
    return item;
  };

  // A list to learn by heart. "Abducens|abducent": the first name is shown, any of them is accepted.
  // ChatGPT sends the list in several shapes: names, {term: meaning}, [term, meaning] rows or {term, meaning} objects.
  const listed = (src) => {
    if ($isText(src)) return src.split(/[,;\n]/);
    const own = (o) => o.term ?? o.name ?? o.word ?? o.front ?? o.item;
    if (src && $obj(src) && !$isList(src) && !textOf(src) && !own(src)) return $pairs(src);
    const rows = list(src);
    return (rows.every((x) => $isList(x) && x.length === 2) ? rows : flat(rows)).map((x) => {
      if ($isList(x) || !x || !$obj(x)) return x;
      return [textOf(own(x) ?? x), str(x.meaning ?? x.definition ?? x.means ?? x.back ?? x.note)];
    });
  };
  const mnemonicItem = (base, given) => {
    if (given == null || given === "") return null;
    const m = !$obj(given) ? { device: given } : $isList(given) ? { items: given } : given;
    const rows = listed(m.items ?? m.list ?? m.names ?? m.terms ?? m.words).map((x) => ($isList(x) ? [textOf(x[0]), str(x[1])] : [str(x), ""]))
      .map(([name, note]) => [name.split("|").map((n) => $trim(n)).filter($yes), note]).filter((row) => row[0].length);
    const device = str(m.device), cue = str(m.cue) || base.q;
    if (!rows.length) {
      // Nothing to recall: the trick is still shown.
      if (!device && !cue) return null;
      return { ...base, kind: "look", choices: [], q: cue, blocks: base.blocks.concat(device ? [{ kind: "text", value: device }] : []) };
    }
    // A row of the trick's word and the real term ("Please", "Prophase"): the term is the name, the word is its hint.
    const said = unmark(device + " " + cue).split(/\s+/).map((w) => letters_(w));
    const hinted = rows.every(([[name], note]) => said.includes(letters_(name)) && note.split(/\s+/).length < 5 && letters_(note)[0] === letters_(name)[0] && letters_(note) !== letters_(name));
    const hints = hinted ? rows.map((row) => row[0][0]) : null;
    if (hinted) rows.forEach((row) => { row.splice(0, 2, row[1].split("|"), ""); });
    // Initials sent as the names ("C", with "Carbohydrates: sugars" beside it): the word is the name, and the letter still counts.
    for (const [all, note] of rows) {
      const full = /^\p{L}$/u.test(all[0]) && /^\p{L}{3,}(?: \p{L}+){0,2}?(?=\s*(?:[:=(,\u2013\u2014-]|$))/u.exec(str(note))?.[0];
      if (full && $low(full[0]) === $low(all[0])) all.unshift(full);
    }
    // "Name = what it does" and "Name: what it does" are recalled by the name, and "High specific heat" by the words
    // after the adjective when no other row has them.
    const heads = rows.map(([[first]]) => /^([^=:]*[a-z]{3}[^=:]*?)(\s+=|:)\s/i.exec(first)?.[1] || first);
    // "Photosystem II (PSII)" is also both of its halves; words in brackets count only when they read as a short form.
    // "Olfactory nerve (CN I)" is also "Olfactory" when every name ends in the same word. A name two rows would share is no name.
    const bare = heads.map((h) => h.replace(/\s*\([^()]*\)$/, "") || h), last = bare.map((h) => /\s(\S+)$/.exec(h)?.[1].toLowerCase());
    const cut = rows.length > 1 && last[0] && last.every((w) => w === last[0]) ? bare.map((h) => h.replace(/\s+\S+$/, "")) : bare;
    rows.forEach(([all], i) => {
      const short = /\(([^()]{2,8})\)$/.exec(heads[i])?.[1];
      if (short && /^[A-Z0-9 -]*[A-Z][A-Za-z0-9 -]*[A-Z0-9]$/.test(short)) $push(all, short);
      for (const names of [bare, cut]) if (names.filter((n) => letters_(n) === letters_(names[i])).length < 2) $push(all, names[i]);
    });
    rows.forEach(([all], i) => {
      $push(all, heads[i]);
      const rest = /^(?:very )?(?:high|low|strong|weak|large|small)(?:er)? (.+)/i.exec(heads[i])?.[1];
      if (rest && !rows.some(([other], j) => j !== i && other.some((n) => letters_(n).includes(letters_(rest))))) $push(all, rest);
    });
    const names = rows.map((row) => row[0]), words = unmark(device).split(/\s+/).map((w) => letters_(w)).filter($yes);
    // Letters are given only when every word of the trick starts its own name.
    const fits = words.length === names.length && names.every((n, i) => n.some((v) => letters_(v)[0] === words[i][0] || letters_(v.replace(/^(the|an?)\s+/i, ""))[0] === words[i][0]));
    const letters = hints || (!device ? names.map((n) => unmark(n[0]).charAt(0).toUpperCase()) : fits ? words.map((w) => w[0].toUpperCase()) : null);
    return { ...base, kind: "mnemonic", q: cue, device, names, notes: rows.map((row) => row[1]), letters, hints, pairs: heads.map((n) => [n]) };
  };
  // A problem worked one step at a time.
  // Pictures ChatGPT has drawn wrong are drawn by the card from the problem's own words and numbers.
  const art = (w, inner, h) => '<svg ' + (h ? 'width="' + w + '" height="' + h + '" style="display:block" ' : "") + 'viewBox="0 0 ' + w + " " + (h || 130) + '" fill="none" stroke="currentColor" stroke-width="1.5">' + inner + "</svg>";
  const label = (x, y, t) => '<text x="' + x + '" y="' + y + '" text-anchor="middle" fill="currentColor" stroke="none" font-size="12">' + esc(t) + "</text>";
  // Whether a supplied circuit is wrong: it names none of the resistors, or a bare wire joins the two plates of its battery.
  const shorted = (source, ohms, asked, series) => {
    const body = parsed(source), said = [...$all(body, "text,title")].map((e) => e.textContent).join(" ");
    if (!ohms.some((r) => new RegExp("(?<![\\d.])" + r.replace(".", "\\.") + "(?![\\d.])").test(said)) && !/R[1-9]/.test(said)) return 1;
    if ($all(body, "[transform]").length) return false;
    let seg = [], skew;
    const parts = [], xs = [0], ys = [0], add = (a, b, c, d) => { xs.push(a, c); ys.push(b, d); skew ||= a !== c && b !== d; if (a === c || b === d) $push(seg, [$min(a, c), $min(b, d), $max(a, c), $max(b, d)]); };
    const num = (e, n) => +e.getAttribute(n) || 0;
    for (const e of $all(body, "line")) add(num(e, "x1"), num(e, "y1"), num(e, "x2"), num(e, "y2"));
    for (const e of $all(body, "polyline,polygon")) {
      const n = (e.getAttribute("points") || "").trim().split(/[\s,]+/).map(Number);
      for (let i = 2; i + 1 < n.length; i += 2) add(n[i - 2], n[i - 1], n[i], n[i + 1]);
    }
    for (const e of $all(body, "path")) {
      const d = e.getAttribute("d") || "";
      if (/[cqsta]/i.test(d)) { skew = 1; continue; }
      let x = 0, y = 0, at = [0, 0], cmd = "";
      const t = d.match(/[a-z]|-?(\d+\.?\d*|\.\d+)/gi) || [];
      for (let i = 0; i < t.length; ) {
        if (/[a-z]/i.test(t[i])) cmd = t[i++];
        const c = $low(cmd), rel = cmd === c, X = rel ? x : 0, Y = rel ? y : 0;
        let nx = x, ny = y;
        if (c === "z") [nx, ny] = at;
        else if (c === "h") nx = X + +t[i++];
        else if (c === "v") ny = Y + +t[i++];
        else { nx = X + +t[i++]; ny = Y + +t[i++]; }
        if (c === "m") { at = [nx, ny]; cmd = rel ? "l" : "L"; } else add(x, y, nx, ny);
        x = nx; y = ny;
        if (c === "z" && i < t.length && !/[a-z]/i.test(t[i])) break;
      }
    }
    const rects = [...$all(body, "rect")].map((e) => [num(e, "x"), num(e, "y"), num(e, "x") + num(e, "width"), num(e, "y") + num(e, "height")]);
    for (const [a, b, c, d] of rects) { xs.push(c); ys.push(d); }
    const wide = $max(...xs) - $min(...xs), tall = $max(...ys) - $min(...ys);
    // A small box is a part, and the wire under it does not count; a big one is the wire itself.
    for (const r of rects) if ((r[2] - r[0]) * 2 < wide && (r[3] - r[1]) * 2 < tall) $push(parts, r); else { add(r[0], r[1], r[2], r[1]); add(r[2], r[1], r[2], r[3]); add(r[0], r[3], r[2], r[3]); add(r[0], r[1], r[0], r[3]); }
    for (const p of parts) seg = seg.flatMap((q) => {
      const k = q[1] === q[3] ? 0 : 1, o = 1 - k;
      if (q[o] < p[o] || q[o] > p[o + 2] || q[k + 2] <= p[k] || q[k] >= p[k + 2]) return [q];
      const before = [...q], after = [...q];
      before[k + 2] = p[k]; after[k] = p[k + 2];
      return [before, after].filter((x) => x[k + 2] - x[k] > 0.5);
    });
    const group = seg.map((_, i) => i), root = (i) => (group[i] === i ? i : (group[i] = root(group[i])));
    const touch = (a, b, n = 1.5) => a[0] <= b[2] + n && b[0] <= a[2] + n && a[1] <= b[3] + n && b[1] <= a[3] + n;
    // The battery: two short parallel plates of different length, one over the other.
    const plate = (a, b) => [0, 1].some((k) => {
      const o = 1 - k, one = a[k + 2] - a[k], two = b[k + 2] - b[k], gap = $abs(a[o] - b[o]);
      return a[o] === a[o + 2] && b[o] === b[o + 2] && one > 0 && two > 0 && $abs(one - two) > 3 && $max(one, two) < wide / 5 && gap > 2 && gap <= 40 && $abs(a[k] + a[k + 2] - b[k] - b[k + 2]) < 4;
    });
    const pairs_ = [];
    for (let i = 0; i < seg.length; i++) for (let j = 0; j < i; j++) { if (plate(seg[i], seg[j])) $push(pairs_, [i, j]); else if (touch(seg[i], seg[j])) group[root(i)] = root(j); }
    if (!pairs_.length) return false;
    if (series && pairs_.length > 1) return false; // two cells read as more pairs than there are: nothing certain
    if (pairs_.some(([i, j]) => root(i) === root(j))) return 1;
    // A gap is certain only in a drawing of straight wires and one box per resistor. A switch, a meter or another shape is not a gap.
    if (skew || pairs_.length > 1 || parts.length !== ohms.length || $all(body, "circle,ellipse,use,image").length || /switch|meter|fuse|bulb|lamp|capacitor|open/i.test(asked)) return false;
    // In series the way from one plate to the other runs through the boxes; in parallel every box spans it.
    if (series) for (const p of parts) seg.flatMap((q, i) => (touch(q, p, 4) ? [i] : [])).forEach((i, _, all) => { group[root(i)] = root(all[0]); });
    if (series) return !pairs_.some(([i, j]) => root(i) === root(j)) && 2;
    const wired = parts.map((p) => $set(seg.flatMap((q, i) => (touch(q, p, 4) ? [root(i)] : [])))).filter((g) => g.size);
    return wired.length > 0 && !pairs_.some(([i, j]) => wired.filter((g) => g.has(root(i)) && g.has(root(j))).length >= ohms.length) && 2;
  };
  const picture = (text, raw, drawn, asked) => {
    const ohms = [...asked.matchAll(/(\d+(?:\.\d+)?)[ -]*(?:\u03a9|ohm)/gi)].map((m) => m[1]);
    // A gap is redrawn only when every resistor is named in one plain list, all in series or all in parallel; a mixed circuit would come out as a different one.
    const one = "\\d+(?:\\.\\d+)?[ -]*(?:\u03a9|ohms?)(?: resistors?)?", many = one + "(?:(?:, *| and |, and )(?:an? |another )?" + one + ")+";
    const plain = (way) => {
      const m = new RegExp(many + ",? (?:are |is )?(?:(?:connected|wired|placed|arranged) )?in " + way + "|" + way + "(?: resistors?)?(?: of|:) (?:an? )?" + many + "|" + one + " (?:is )?(?:(?:connected|wired) )?in " + way + " with (?:an? )?" + one + "(?!(?:,| and))|" + way + " circuit (?:has|with|contains)(?:(?!\\u03a9|ohm)[^.;])*?resistors(?: of|:)? " + many, "i").exec(asked.replace(/\bR\d\s*=\s*|[()]/g, ""));
      return m && m[0].match(/\u03a9|ohm/gi).length === ohms.length && !/branch/i.test(asked);
    };
    const series = !/parallel/i.test(asked) && plain("series");
    // A short, or no drawing at all, keeps 1.1.8's wording rule.
    const old = /parallel/i.test(asked) && !/series/i.test(asked), sure = series ? raw.svg : !/series/i.test(asked) && plain("parallel");
    if (ohms.length > 1 && ohms.length < 5 && (old || sure) && (!raw.svg || /resist|circuit/i.test(asked))) {
      // ChatGPT's own drawing stays unless it is certainly broken: 1 is a short, 2 a gap.
      const broken = raw.svg && shorted(raw.svg, ohms, asked, series);
      if (raw.draw || raw.svg && !(broken === 1 ? old : broken === 2 && sure)) return "";
      const volts = /(\d+(?:\.\d+)?) *V\b/.exec(asked), end = 40 + 80 * ohms.length, cell = 'M28 55H52M34 75H46"/>' + label(40, 125, (volts ? volts[1] + " V" : "Battery"));
      if (series) return art(end + 60, '<path d="M40 55V20H' + end + 'V110H40V75' + cell +
        ohms.map((r, i) => { const x = 80 + 80 * i; return '<rect x="' + x + '" y="12" width="40" height="16" fill="var(--bg,#fff)"/>' + label(x + 20, 46, r + " \u03a9"); }).join(""));
      // The battery sits in the left side; the top and bottom wires meet only through the resistors.
      return art(end + 60, '<path d="M40 55V20H' + end + 'M40 75V110H' + end + cell +
        ohms.map((r, i) => { const x = 120 + 80 * i; return '<path d="M' + x + ' 20V45M' + x + ' 85V110"/><rect x="' + (x - 8) + '" y="45" width="16" height="40"/>' + label(x + 32, 69, r + " \u03a9"); }).join(""));
    }
    // The degrees said beside an angle word, never degrees C or F.
    const DEG = "(\\d+(?:\\.\\d+)?)[ -]*(?:\\u00b0|deg(?:ree)?s?\\b)(?![ -]*(?:[CF]\\b|celsius|fahr))", WORD = "(?:ramp|inclined?|slope[ds]?|angled?)";
    const found_ = new RegExp(WORD + "\\D{0,20}?" + DEG + "|" + DEG + "[^\\d.]{0,20}?" + WORD, "i").exec(text), slope = found_ && [0, found_[1] || found_[2]];
    if (/\b(ramp|incline)/i.test(text) && slope && +slope[1] > 4 && +slope[1] < 65) {
      const a = +slope[1] * $Math.PI / 180, w = $min(220, 100 / $Math.tan(a)), h = w * $Math.tan(a), kg = /(\d+(?:\.\d+)?) *kg/i.exec(text);
      return art(260, '<path d="M20 120H' + (20 + w) + "V" + (120 - h) + 'Z"/><g transform="translate(' + (20 + w / 2) + " " + (120 - h / 2) + ") rotate(-" + slope[1] + ')"><rect x="-18" y="-24" width="36" height="24"/></g>' +
        label(62, 115, slope[1] + "\u00b0") + (kg ? label(20 + w / 2, 110 - h / 2 - 26, kg[1] + " kg") : ""));
    }
    // Molecules: as many as the equation counts, atoms touching, each named.
    const found = drawn && new RegExp(SIDE + "\\s*=\\s*" + SIDE).exec(bareChem(JSON.stringify(raw))), sides = found && equation(found[0]);
    if (!sides || /[(\[\u00b7]/.test(sides.flat().map((t) => t[0]).join(""))) return "";
    const total = [{}, {}];
    const terms = sides.map((side, s) => side.map(([name, n]) => {
      const counts = {};
      for (const m of name.matchAll(/([A-Z][a-z]?)(\d*)/g)) counts[m[1]] = (counts[m[1]] || 0) + (+m[2] || 1);
      for (const [a, k] of $pairs(counts)) total[s][a] = (total[s][a] || 0) + k * n;
      const spots = n < 7 && shape($pairs(counts));
      if (!spots) return { text: (n > 1 ? n + " " : "") + name, w: name.length * 8 + 24, h: 26 };
      const xs = spots.map((p) => p[1]), ys = spots.map((p) => p[2]), left = $min(...xs) - 13, top = $min(...ys) - 13;
      const one = $max(...ys) + 13 - top;
      return { n, spots, left, top, one, w: $max(...xs) + 13 - left, h: n * one + (n - 1) * 8 };
    }));
    // An equation that does not balance is the question itself: no picture gives it away.
    if (!Object.keys({ ...total[0], ...total[1] }).every((k) => total[0][k] === total[1][k])) return "";
    const high = $max(...terms.flat().map((t) => t.h)) + 4, mid = high / 2;
    let x = 2, out = "";
    const sign = (t, w) => { out += label(x + w / 2, mid + 4, t); x += w; };
    $each(terms, (side, s) => {
      if (s) sign("\u2192", 36);
      $each(side, (t, i) => {
        if (i) sign("+", 28);
        if (t.text) out += label(x + t.w / 2, mid + 4, t.text);
        else for (let k = 0; k < t.n; k++) for (const [atom, ax, ay] of t.spots) {
          const cx = x + ax - t.left, cy = mid - t.h / 2 + k * (t.one + 8) + ay - t.top;
          out += '<circle cx="' + cx + '" cy="' + cy + '" r="13"/>' + label(cx, cy + 4, atom);
        }
        x += t.w;
      });
    });
    return x < 520 ? art(x + 2, out, high) : "";
  };
  // Where each atom of a molecule sits, or nothing when the card cannot say: one or two atoms, or one atom with 2 to 4 of another.
  const shape = (atoms) => {
    const all = atoms.flatMap(([a, k]) => Array(k).fill(a));
    if (all.length < 3) return all.map((a, i) => [a, 26 * i, 0]);
    const [centre, k] = atoms.find((a) => a[1] === 1) || [], [other, many] = atoms.find((a) => a[0] !== centre) || [];
    if (atoms.length !== 2 || !k || centre === "H" || many > 4) return null;
    const bent = /^(O|S|N)$/.test(centre), flat_ = /^(C|Be)$/.test(centre);
    const at = many === 2 ? (bent ? [[-21, 15], [21, 15]] : flat_ && [[-26, 0], [26, 0]])
      : many === 3 ? (/^(N|P)$/.test(centre) ? [[-22, 14], [22, 14], [0, 27]] : /^(B|S)$/.test(centre) && [[0, -26], [-23, 13], [23, 13]])
      : /^(C|Si)$/.test(centre) && [[0, -26], [0, 26], [-26, 0], [26, 0]];
    return at && [[centre, 0, 0], ...at.map(([x, y]) => [other, x, y])];
  };
  const stepsItem = (base, w) => {
    const list_ = w && $obj(w) ? list(w.list).filter((x) => x && $obj(x) && str(x.ask) && (x.answer != null || x.accept != null)) : [];
    if (!list_.length) return null;
    // "Step 1:" in front of the first ask is not said twice: the card counts the steps itself.
    const asks = list_.map((x, i) => {
      const m = /^\s*step\s*(\d+)\s*[:.](?!\d)\s*/i.exec(str(x.ask));
      return m && +(m[1]) === i + 1 ? { ...x, ask: str(x.ask).slice(m[0].length) || str(x.ask) } : x;
    });
    return { ...base, kind: "steps", q: str(w.problem) || base.q, given: flat(w.given).map(str).filter($yes), end: str(w.end), list: asks, tried: 0 };
  };
  // Only the card's added-up total is printed: a score, mark, percent or letter ChatGPT sends beside it is left out.
  const isMark = (k, v) => {
    const key = k.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase(), said = str(v);
    return /scor|percent|grade|points|total|out.?of|(?<![a-z])(marks?|pct|pts|gpa|band|rating|earned|awarded|got|letter|max)(?![a-z])/.test(key)
      || /^\s*(\d+(\.\d+)?\s*(%|(\/|out of)\s*\d+)|[A-F][+-]?)\s*\.?\s*$/.test(said);
  };
  // Everything but those, at any depth; the named fields of the grade and its lines are the card's own.
  const added = (v, own = ["question", "essay", "before", "lines"]) => {
    if ($isList(v)) return v.map((x) => added(x, own));
    if (!v || !$obj(v)) return isMark("", v) ? "" : v;
    return Object.fromEntries($pairs(v).filter(([k, x]) => own.includes(k) || !isMark(k, x)).map(([k, x]) => [k,
      k === "lines" ? added(x, ["name", "got", "points", "checks", "why", "quote", "fix", "of", "max", "outOf", "worth"]) : own.includes(k) && k !== "before" ? x : added(x, [])]));
  };
  // A 0 point line's maximum where it is written and nowhere else: its own field, or a plain form ending its name or points ("0/2", "0 of 2 points",
  // "(2 points)"), or the grade's stated total when it is the one line without. It is handed to the essay grader as the line's "of". Free text is never read.
  const saidMax = (v) => {
    const s = str(v), m = /(?:^|[\s(:])0 ?\/ ?(\d+(?:\.\d+)?)(?: ?(?:points?|pts?))?\)?$/i.exec(s) || /(?:^|[\s(:])0 of (\d+(?:\.\d+)?) (?:points?|pts?)\)?$/i.exec(s) || /\((\d+(?:\.\d+)?) ?(?:points?|pts?)\)$/i.exec(s);
    return m ? parseFloat(m[1]) || 0 : 0;
  };
  const maxed = (g) => {
    const out = added(g);
    if (!g || !$isList(g.lines)) return out;
    const read = g.lines.map((l) => {
      const [a, b] = str(l?.points).split("/").map(parseFloat);
      const of = [b, l?.of, l?.max, l?.outOf, l?.worth].map(parseFloat).find((n) => n > 0);
      return { zero: a === 0, max: a > 0 ? b || a : of || (a === 0 && (saidMax(l.name) || saidMax(l.points))) || 0 };
    });
    const without = read.filter((r) => !r.max);
    const stated = [g.outOf, g.max, g.of, g.worth, str(g.total).split("/")[1], str(g.score).split("/")[1]].map(parseFloat).find((n) => n > 0);
    if (without.length === 1 && without[0].zero && stated) without[0].max = $max(0, stated - read.reduce((sum, r) => sum + r.max, 0));
    read.forEach((r, i) => { if (r.zero && r.max) out.lines[i].of = r.max; });
    return out;
  };
  // The essay tools live in their own file, put into the card when it is built. Without it the words are still shown.
  const essayTool = (kind, data) => (box, api) => {
    const own = W.__aptoEssay && W.__aptoEssay[kind];
    if (own) return own(box, data, api);
    const show = (x) => {
      if (x && $obj(x)) Object.values(x).forEach(show);
      else if ($isText(x) && x) el(box, "p", "", fmt(x));
    };
    show(data);
  };

  // ---------------------------------------------------------------- no answer printed in a picture above its question
  // What is still to be answered: each step not yet passed, or the item's own answer.
  const secretsOf = (item) => {
    if (!item) return [];
    if (item.kind === "steps") return item.list.slice(item.at || 0).map((step) => {
      const choices = list(step.choices).map(textOf);
      return { answers: choices.length ? [choices[indexOf(choices, step.answer)]] : flat(step.accept != null ? step.accept : step.answer).map(str), slack: step.tolerance, others: choices };
    });
    if (item.done || item.seen) return [];
    if (item.kind === "typed") return [{ answers: item.accept, slack: item.tolerance }];
    if (item.kind === "one" || item.kind === "many") return [{ answers: item.right.map((i) => item.choices[i]), others: item.choices }];
    return item.kind === "flip" ? [{ answers: [item.back] }] : [];
  };
  const NUMBERS = /(?<![\p{L}\p{N}.^_])[-\u2212]?\d+(?:,\d{3})*(?:\.\d+)?(?:e[-+]?\d+)?/gu;
  const numberIn = (t) => number(t.replace("\u2212", "-"));
  const phrase = (a) => new RegExp("(?<![\\p{L}\\p{N}])" + a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+") + "(?![\\p{L}\\p{N}])", "giu");
  // The same words with every unanswered answer as "?". What the question itself says stays.
  const masker = (item, shown) => {
    const told = [item.q, ...(item.given || []), ...item.blocks.map((b) => str(b.value))].map(unmark), asked = told.join(" ").toLowerCase();
    const given = (asked.match(NUMBERS) || []).map(numberIn);
    const numbers = [], words = [];
    for (const s of secretsOf(item)) {
      // A picture that labels several choices is what is being asked about.
      if (s.others?.filter((c) => c && shown.search(phrase(c)) >= 0).length > 1) continue;
      for (const a of s.answers.map(unmark)) {
        const m = /^\s*([-+\u2212]?(?:\d[\d,]*(?:\.\d*)?|\.\d+)(?:e[-+]?\d+)?)\s*(\D{0,12})$/.exec(a);
        if (m) $push(numbers, [numberIn(m[1].replace(/^\+|,/g, "")), $abs(+(s.slack) || 0)]);
        else if ($trim(a).length > 1 && !phrase($trim(a)).test(asked)) $push(words, phrase($trim(a)));
      }
    }
    // In a circuit, a current the question did not state is one the student is still to work out.
    const AMPS = /(\d+(?:[.,]\d+)?)(\s*(m?)(?:A|amps?|amperes?))(?![\p{L}\p{N}])/gu, flow = (m) => +m[1].replace(",", ".") / (m[3] ? 1000 : 1);
    // A current is hidden only while it is the answer of a step still to do; every other one is part of the question.
    const due = item.kind === "steps" && !item.done ? secretsOf(item).flatMap((s, i) => [...(str(s.answers[0]) + " " + str(item.list[(item.at || 0) + i].unit)).matchAll(AMPS)].map(flow)) : [];
    const hit = (x) => x != null && !given.includes(x) && numbers.some(([want, slack]) => want != null && $abs(x - want) <= slack + $abs(want) * 0.001);
    return (text) => {
      let out = numbers.length ? text.replace(NUMBERS, (t) => (hit(numberIn(t.replace(/,/g, ""))) ? "?" : t)) : text;
      for (const w of words) out = out.replace(w, "?");
      if (due.length) out = out.replace(AMPS, (...m) => (due.includes(flow(m)) ? "?" + m[2] : m[0]));
      return out;
    };
  };
  const SPOKEN = ["aria-label", "alt"];
  // Masks the pictures for the item on screen, and puts the words back as each step is passed.
  const veil = (root, now) => {
    const was = new WeakMap();
    const run = () => {
      const item = now();
      for (const part of $all(root, ".part,.dr")) {
        const spots = [];
        const walk = D.createTreeWalker(part, 5);
        for (let node = walk.nextNode(); node; node = walk.nextNode()) {
          if (node.nodeType === 3) { if (!node.parentNode.closest("style,script,.tick")) $push(spots, [node, "data", node.data]); }
          else for (const a of SPOKEN) if (node.hasAttribute(a)) $push(spots, [node, a, $get(node, a)]);
        }
        const originals = spots.map(([node, key, value]) => { const r = was.get(node)?.[key]; return r && r.shown === value ? r.own : value; });
        const mask = item && masker(item, originals.join(" | "));
        $each(spots, ([node, key, value], i) => {
          const own = originals[i], shown = mask ? mask(own) : own;
          (was.get(node) || was.set(node, {}).get(node))[key] = { own, shown };
          if (shown === value) return;
          if (key === "data") node.data = shown;
          else $attr(node, key, shown);
        });
      }
    };
    new MutationObserver(run).observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: SPOKEN });
    return run;
  };

  // ---------------------------------------------------------------- typing from memory
  const letters_ = (t) => $low(numbered(unmark(t))).normalize("NFD").replace(/[^\p{L}\p{N}]/gu, "");
  const distance = (a, b) => {
    let row = Array.from({ length: b.length + 1 }, (x, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const next = [i];
      for (let j = 1; j <= b.length; j++) next[j] = $min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      row = next;
    }
    return row[b.length];
  };
  // "exact", "close" (a small slip in a long name), "other" (a name from elsewhere in the list) or "no".
  const recalled = (names, i, typed) => {
    const t = letters_(longer(typed)), mine = names[i].map((n) => letters_(longer(n)));
    // Names that differ only in capitals, as PP, Pp and pp do, are told apart by them.
    const every = names.flat(), strict = (n) => capsCount(unmark(n), "") || every.some((o) => squash(o) !== squash(n) && squash(o).toLowerCase() === squash(n).toLowerCase());
    if (every.some(strict)) {
      const as = (n) => squash(paired(unmark(n)));
      if (names[i].some((n) => as(n) === as(typed) || lowered(typed, n))) return "exact";
      if (names.some((n) => n.some((y) => as(y) === as(typed)))) return "other";
      if (names[i].every(strict)) return "no";
    }
    if (mine.includes(t)) return "exact";
    if (names.some((n, k) => k !== i && n.map(letters_).includes(t))) return "other";
    // One wrong letter from five letters up, two from eleven; never when another name of the list is as near.
    const off = $min(...mine.map((x) => (x.length >= 5 && x.replace(/\D/g, "") === t.replace(/\D/g, "") && distance(x, t) <= (x.length >= 11 ? 2 : 1) ? distance(x, t) : Infinity)));
    return off < Infinity && !names.some((n, k) => k !== i && n.some((y) => distance(letters_(y), t) <= off)) ? "close" : "no";
  };

  // ---------------------------------------------------------------- one step's answer
  // "" when right, else what to tell the student. A step with choices is given the choice's number.
  const stepSays = (step, given, about) => {
    const slips = list(step.slips).filter(Array.isArray), choices = list(step.choices).map(textOf);
    if (choices.length) {
      if (given === indexOf(choices, step.answer)) return "";
      const slip = slips.find((p) => indexOf(choices, p[0]) === given);
      return slip ? str(slip[1]) : "Not this one.";
    }
    const accept = flat(step.accept != null ? step.accept : step.answer).map(str), want = number($trim(bareAnswer(accept[0])));
    if (want == null) return typedRight(given, { accept, unit: str(step.unit), q: str(step.ask), about, tolerance: step.tolerance }) ? "" : "Not this.";
    const got = sized(given), unit = str(step.unit), needs = unit ? measure(unit) : asksFor(str(step.ask));
    if (!got) return null;
    if (warmer(str(given), unit, str(step.ask))) return "Not this.";
    if (got.rest && (unit || got.unit && needs) && plain(got.rest) !== plain(unit) && !sameUnit(got.unit, needs)) return "That answer is in " + got.rest + "." + (unit && " This step needs " + unit + ".");
    const x = got.rest && !needs && isPercent(got.unit) && isShare(want, str(step.ask)) ? got.n / 100 : got.n;
    const near = (a, t) => $abs(x - a) <= $abs(a) * t + 1e-12;
    const slack = $abs(+(step.tolerance) || 0);
    if (slack ? $abs(x - want) <= slack + $abs(want) * 1e-9 : near(want, 0.01)) return "";
    const slip = slips.find((p) => near(+(p[0]), 0.006));
    if (slip) return str(slip[1]);
    if (near(want, 0.06)) return "Very close. That is a rounding slip; keep three figures.";
    if ([10, 100, 0.1, 0.01].some((f) => near(want * f, 0.01))) return "The digits are right, but the decimal point is in the wrong place.";
    return "Not this. Check which numbers you used.";
  };

  // ChatGPT often writes the code into the question as well as into "code"; the question then keeps only its words.
  const unrepeat = (q, code) => {
    const want = code.replace(/\s+/g, "");
    if (want.length < 6) return q;
    let bare = "";
    const at = [];
    for (let i = 0; i < q.length; i++) if (!/\s/.test(q[i])) { bare += q[i]; $push(at, i); }
    const k = bare.indexOf(want);
    if (k < 0) return q;
    return (q.slice(0, at[k]) + q.slice(at[k + want.length - 1] + 1)).replace(/```[\w+#-]*\s*```/g, "").replace(/`\s*`/g, "").trim();
  };

  // ChatGPT often numbers its own questions, which shows the number twice beside "1 of 4". Only our own position is taken off,
  // and not before a month or a grammar word that makes it an ordinal ("3. Mai", "3. Person").
  const unnumber = (text, position) => {
    const m = /^\s*(\d{1,2})([.)])\s+(?=\S)/.exec(text);
    if (!m || +(m[1]) !== position) return text;
    const rest = text.slice(m[0].length);
    return m[2] === "." && /^(januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember|jahrhundert|person)(?!\p{L})/iu.test(rest) ? text : rest;
  };

  // apto keeps these names as the student's topics: an item's own topic, else the card's. Never an answer or part of a question.
  // A flashcard whose side is a short term is the exception, since there the name is the thing itself.
  const same = (a, b) => clean(a).toLowerCase() === clean(b).toLowerCase();
  const term = (s) => {
    const t = clean((/[\\$]/.test(s) ? spoken(s) : str(s)).replace(/[{}^_`*]/g, "")).replace(/[\s.!:,]+$/, "");
    return t && t.split(" ").length <= 4 && !/\?|^(what|which|who|how|why|when|where|define|name|explain|list|is|are|does|do)\b/i.test(t) ? t : "";
  };
  // A problem is never named after its drawing.
  const idea = (s) => (/\b(diagram|drawing|figure|picture|illustration|sketch)$/i.test($trim(str(s))) ? "" : clean(s));
  // "Example" names nothing: the column of the card's table that holds the answer does.
  const generic = (s) => /^(((one|an|a|worked) )?examples?|check (your|my) understanding|quick check|try it( yourself)?|your turn|memory (trick|aid|tip|list)|real[- ]?life( example)?|what (they|both) share|similarities|(key )?differences)[.:!]?$/i.test($trim(str(s)));
  const columnOf = (item, tables) => {
    const answers = (item.right ? item.right.map((i) => item.choices[i]) : item.accept || []).map((a) => letters_(a)).filter($yes);
    for (const [head, ...rows] of tables) for (const row of rows) {
      const c = row.findIndex((cell) => answers.includes(letters_(str(cell))));
      const name = c > 0 ? clean(head[c]) : c === 0 ? clean(row[0]) : "";
      if (name && !generic(name)) return name;
    }
    return "";
  };
  const nameItems = (items, cardTopic, every = items) => {
    const tables = every.flatMap((item) => item.blocks.filter((b) => b.kind === "table").map((b) => b.value));
    for (const item of items) {
      const name = (item.kind === "flip" && term(item.front)) || (item.kind === "steps" ? idea(item.topic) : clean(item.topic)) || (item.kind === "flip" && term(item.back)) || cardTopic;
      item.name = generic(name) ? columnOf(item, tables) || (generic(cardTopic) ? "study" : cardTopic) : name;
    }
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
    item.choices.every((c) => YES_NO.test($trim(c))) || item.choices.some((c) => YES_NO.test($trim(c)) && item.choices.length < 4) ||
    item.choices.every((c) => ORDERED.test(c)) ||
    [...item.choices, item.q, item.why, item.hint, ...(item.whyNot || [])].some((text) => BY_PLACE.some((rule) => rule.test(text)));
  // The row itself, in another order.
  const jumble = (row, random) => {
    for (let i = row.length - 1; i > 0; i--) {
      const j = $floor(random() * (i + 1));
      [row[i], row[j]] = [row[j], row[i]];
    }
    return row;
  };
  const shuffle = (item, random) => {
    const order = jumble(item.choices.map((c, i) => i), random);
    item.choices = order.map((i) => str(item.choiceText[i]));
    item.right = item.right.map((i) => order.indexOf(i));
    if (item.whyNot) item.whyNot = order.map((i) => item.whyNot[i]);
  };
  // Shuffled, and never already solved.
  const mixed = (texts, random) => {
    const out = jumble([...texts], random);
    for (let n = 1; n < out.length && out.every((t, i) => t === texts[i]); n++) $push(out, out.shift());
    return out;
  };

  // The questions as they will be asked. data.seed fixes the order, for tests.
  const prepare = (data) => {
    let seed = ($abs($floor(+(data.seed))) % 2147483646) + 1;
    const random = data.seed == null ? $Math.random : () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    if (data.seed != null) for (let i = 0; i < 8; i++) random();
    let rows = flat([data.items, data.questions, data.cards]).filter((x) => x != null);
    // A card written as one question, without the list around it.
    if (!rows.length && ["q", "question", "front", "choices", "mnemonic", "steps", "grade", "essay", "table"].some((k) => data[k])) rows = [{ ...data, draw: null, map: null, words: null, graph: null }];
    // A grade sent as one item per rubric line ("Thesis, out of 5") draws as the one grade.
    const m = rows.map((r) => str(r.q).split(/\W+out of /));
    if (m[0] && /essay|grade$/i.test(data.activity) && m.every((x) => x[1])) rows = [{ topic: rows[0].topic, grade: { lines: m.map(([name, max], i) => ({ ...rows[i], name, max, got: rows[i].got ?? rows[i].accept?.[0] })) } }];
    return rows.map((raw, i) => {
      let item = null;
      try {
        item = readItem(raw);
        if (item) {
          item.row = i;
          item.about = str(data.topic);
          // A number ChatGPT wrote that is the item's place in the list shows twice beside "n of N".
          item.q = unnumber(item.q, i + 1);
          if (item.front != null) item.front = unnumber(item.front, i + 1);
          if (item.kind === "order") item.mixed = mixed(item.steps, random);
          if (item.kind === "match") item.mixed = mixed(item.pairs.map((p) => p[1]), random);
          if (item.right && data.keepOrder !== true && !keepsOrder(item, raw)) { item.choiceText = item.choices; shuffle(item, random); delete item.choiceText; }
        }
      } catch (error) { $warn(error); }
      if (!item) $warn("apto card: item " + (i + 1) + " left out, it has nothing to show");
      return item;
    }).filter($yes).flatMap((item) => (item.kind === "match" && item.pairs.length > 16 ? boards(item, random) : [item]));
  };
  // More pairs than fit one board go on even boards, each pair on exactly one.
  const boards = (item, random) => {
    const count = $Math.ceil(item.pairs.length / 16), size = item.pairs.length / count;
    return Array.from({ length: count }, (_, n) => {
      const pairs = item.pairs.slice($round(n * size), $round((n + 1) * size));
      const rest = n ? { draw: null, map: null, words: null, graph: null, live: false } : {};
      return { ...item, ...rest, whole: item, q: item.q + " (" + (n + 1) + " of " + count + ")", pairs, mixed: mixed(pairs.map((p) => p[1]), random) };
    });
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
        const next = [$min(box[0], r), $min(box[1], c), $max(box[2], r + dr * (n - 1)), $max(box[3], c + dc * (n - 1))];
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
      $assign(w, { r: best.r, c: best.c, d: best.d });
      $push(placed, w);
      return true;
    };
    // A word with no crossing yet may get one after later words are down.
    all.filter((w) => !place(w)).forEach((w) => { if (!place(w)) $push(loose, w); });
    return { cells, placed, loose, box };
  };
  // Which order is tried decides which words fit: all orders up to 5 words, else 150 from a fixed seed, within 25 ms.
  // The most words placed wins, then the most compact.
  const lay = (words, maxCols) => {
    const all = words.map((w) => ({ ...w })).sort((a, b) => b.a.length - a.a.length);
    const orders = [all];
    if (all.length <= 5) {
      const permute = (head, rest) => rest.length ? $each(rest, (w, i) => permute([...head, w], rest.filter((x, j) => j !== i))) : $push(orders, head);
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
        $push(orders, order);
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
    const rows = list(data.words).filter($yes).map((w) => ($isText(w) ? { word: w } : w.word == null ? { ...w, word: w.answer } : w));
    // The word lists themselves are no evidence of how a word is written.
    let elsewhere = "";
    try { elsewhere = JSON.stringify([data.topic, data.items, rows.map((w) => [w.topic, w.clue])], (key, value) => (key === "words" ? undefined : value)) || ""; } catch (error) { /* nothing to look in */ }
    const shouted = (word) => word === word.toUpperCase() && word !== $low(word);
    // A few capitals among ordinary words are abbreviations; a list that is all capitals is just written that way.
    const all = rows.every((w) => shouted(str(w.word)));
    return rows.map((w) => {
      const word = $trim(str(w.word));
      // A crossword answer is saved under the word itself.
      let topic = "";
      if (word) {
        const kept = [...word].length <= 6 && new RegExp("(?<!\\p{L})" + word.replace(/[^\p{L}\p{N} ]/gu, "") + "(?!\\p{L})", "u").test(elsewhere);
        topic = all && shouted(word) && !kept ? word.charAt(0) + word.slice(1).toLowerCase() : word;
      }
      return { a: $letters(word), clue: str(w.clue).replace(/^\s*\d{1,2}[.)]\s+/, ""), topic };
    }).filter((w) => w.a);
  };

  const letter = (i) => (i >= 26 ? letter($floor(i / 26) - 1) : "") + $String.fromCharCode(65 + (i % 26));

  // How well a box of an exam map is known, as the student's profile words it.
  const LEVELS = ["New", "Learning", "Shaky", "Solid", "Mastered", "Fading"];
  const isSolid = (n) => n.level === "Solid" || n.level === "Mastered";

  // ---------------------------------------------------------------- concept map layout
  // Layers top to bottom. Every link owns a lane: a point in each layer it passes, one of them holding its words, so no
  // line can run behind a box or through another link's words.
  const GAP = (a, b) => (a.id != null && b.id != null ? 10 : 6);
  const sep = (a, b) => (a.w + b.w) / 2 + GAP(a, b);
  const room = (rank) => rank.reduce((sum, n, i) => sum + n.w + (i ? GAP(rank[i - 1], n) : 0), 0);
  // ids: every box. links: {from, to, up} with up true for a link that closes a loop. size(id) and words(link) measure.
  const layered = (ids, links, size, words, width) => {
    const down = links.map((l) => (l.up ? [l.to, l.from] : [l.from, l.to]));
    const min = $map(ids.map((id) => [id, 0]));
    const layering = () => {
      const layer = $map(min);
      for (let pass = 0, moved = true; moved && pass <= ids.length; pass++) {
        moved = false;
        for (const [a, b] of down) if (layer.get(b) < layer.get(a) + 1) { layer.set(b, layer.get(a) + 1); moved = true; }
      }
      // A box nothing points to sits just above what it points to.
      for (const id of ids) {
        const below = down.filter((e) => e[0] === id).map((e) => layer.get(e[1]));
        if (below.length && !down.some((e) => e[1] === id)) layer.set(id, $max(min.get(id), $min(...below) - 1));
      }
      return layer;
    };
    const build = (layer) => {
      const ranks = [], put = (r, n) => ((ranks[r] || (ranks[r] = [])).push(n), n);
      const at = $map(ids.map((id) => [id, put(2 * layer.get(id), { id, ...size(id), up: [], under: [] })]));
      const chains = links.map((link, i) => {
        const [a, b] = down[i], top = 2 * layer.get(a), end = 2 * layer.get(b), box = link.label && words(link);
        // The words sit by whichever end has fewer links, so it is clear whose they are.
        const near = down.filter((e) => e[0] === a).length > down.filter((e) => e[1] === b).length ? end - 1 : top + 1;
        const chain = [at.get(a)];
        chain.link = link;
        for (let r = top + 1; r < end; r++) $push(chain, put(r, box && r === near ? { w: box.w, h: box.h, link, up: [], under: [] } : { w: 4, h: 0, up: [], under: [] }));
        $push(chain, at.get(b));
        for (let k = 1; k < chain.length; k++) { chain[k - 1].under.push(chain[k]); chain[k].up.push(chain[k - 1]); }
        return chain;
      });
      for (let r = 0; r < ranks.length; r++) if (!ranks[r]) ranks[r] = [];
      return { ranks, at, chains };
    };
    // A layer too wide for the card drops every second box one layer down.
    let layer = layering(), graph = build(layer);
    for (let pass = 0; pass < 24; pass++) {
      order(graph.ranks);
      const wide = graph.ranks.findIndex((rank) => room(rank) > width);
      if (wide < 0) break;
      const row = [wide, wide + 1, wide - 1].filter((r) => r >= 0 && r % 2 === 0 && graph.ranks[r]).map((r) => graph.ranks[r].filter((n) => n.id != null)).find((boxes) => boxes.length > 1);
      if (!row) break;
      $each(row, (n, i) => { if (i % 2) min.set(n.id, layer.get(n.id) + 1); });
      layer = layering();
      graph = build(layer);
    }
    return graph;
  };
  const crossings = (ranks, from = 0, to = ranks.length - 1) => {
    let total = 0;
    for (let r = $max(0, from); r < $min(to, ranks.length - 1); r++) {
      const place = $map(ranks[r + 1].map((n, i) => [n, i])), seen = [];
      for (const n of ranks[r]) {
        const mine = n.under.map((m) => place.get(m));
        for (const i of mine) total += seen.filter((j) => j > i).length;
        seen.push(...mine);
      }
    }
    return total;
  };
  // Barycentre sweeps and swaps of neighbours, from several starting orders; the order with the fewest crossings is kept.
  // The larger the map, the fewer starts, so a huge one still draws at once.
  const order = (ranks) => {
    let seed = 7, best, fewest = Infinity;
    const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    const size = ranks.reduce((sum, rank) => sum + rank.length, 0);
    for (let start = 0; start < $max(1, $min(24, $floor(1200 / size))) && fewest > 0; start++) {
      if (start) for (const rank of ranks) jumble(rank, random);
      for (let pass = 0; pass < (size > 200 ? 4 : 10); pass++) {
        const downward = !(pass % 2);
        for (let k = 1; k < ranks.length; k++) {
          const r = downward ? k : ranks.length - 1 - k;
          const place = $map(ranks[downward ? r - 1 : r + 1].map((n, i) => [n, i]));
          ranks[r].map((n, i) => {
            const near = downward ? n.up : n.under;
            return [near.length ? near.reduce((sum, m) => sum + place.get(m), 0) / near.length : i, i, n];
          }).sort((a, b) => a[0] - b[0] || a[1] - b[1]).forEach((x, i) => (ranks[r][i] = x[2]));
        }
        $each(ranks, (rank, r) => {
          let count = crossings(ranks, r - 1, r + 1);
          for (let i = 0; i + 1 < rank.length && count; i++) {
            [rank[i], rank[i + 1]] = [rank[i + 1], rank[i]];
            const next = crossings(ranks, r - 1, r + 1);
            if (next < count) count = next;
            else [rank[i], rank[i + 1]] = [rank[i + 1], rank[i]];
          }
        });
        const count = crossings(ranks);
        if (count < fewest) { fewest = count; best = ranks.map((rank) => rank.slice()); }
      }
    }
    if (best) $each(best, (rank, r) => ranks[r].splice(0, rank.length, ...rank));
  };
  // Boxes and lanes joined into one block share one x, which is what makes a line exactly straight.
  const columns = (ranks, groups) => {
    for (const rank of ranks) $each(rank, (n, i) => { n.block = { nodes: [n], after: [] }; n.prev = rank[i - 1]; n.next = rank[i + 1]; });
    // A join that would put a block on both sides of another is refused.
    const reaches = (a, b) => {
      const seen = $set([a]), todo = [a];
      while (todo.length) for (const n of todo.pop().nodes) if (n.next) {
        const to = n.next.block;
        if (to === b) return true;
        if (!seen.has(to)) seen.add(to), $push(todo, to);
      }
      return false;
    };
    const join = (m, n) => {
      const a = m.block, b = n.block;
      if (a === b || reaches(a, b) || reaches(b, a)) return;
      for (const node of b.nodes) { node.block = a; $push(a.nodes, node); }
    };
    for (const group of groups) for (let k = 1; k < group.length; k++) join(group[k - 1], group[k]);
    // Left to right order of the blocks, and the least distance between their centres.
    const blocks = [...$set([].concat(...ranks).map((n) => n.block))];
    for (const b of blocks) { b.half = $max(...b.nodes.map((n) => n.w / 2)); b.before = 0; }
    for (const rank of ranks) for (let i = 1; i < rank.length; i++) {
      rank[i - 1].block.after.push([rank[i].block, sep(rank[i - 1], rank[i])]);
      rank[i].block.before++;
    }
    const sorted = blocks.filter((b) => !b.before);
    for (const b of sorted) for (const [to] of b.after) if (!--to.before) $push(sorted, to);
    let need = 0;
    for (const b of sorted) b.low = b.half;
    for (const b of sorted) {
      for (const [to, d] of b.after) to.low = $max(to.low, b.low + d);
      need = $max(need, b.low + b.half);
    }
    return { sorted, need };
  };
  // x for every box and lane, then the points of every link.
  const placed = ({ ranks, chains }, card) => {
    // Straight chains first, then each lane step by step; a column the card has no room for is left out.
    const groups = [];
    for (const group of [...chains.filter((c) => c.link.straight), ...[].concat(...chains.map((c) => c.slice(2, -1).map((n, k) => [c[k + 1], n])))].slice(0, 150))
      if (columns(ranks, [...groups, group]).need <= card) $push(groups, group);
    const cols = columns(ranks, groups), { sorted } = cols, width = $max(card, cols.need);
    for (const b of sorted) b.high = width - b.half;
    for (let i = sorted.length - 1; i >= 0; i--) for (const [to, d] of sorted[i].after) sorted[i].high = $min(sorted[i].high, to.high - d);
    for (const b of sorted) b.x = (b.low + b.high) / 2;
    // How far a box or lane may go without touching the one beside it.
    const leftmost = (n) => (n.prev ? n.prev.x + sep(n.prev, n) : n.w / 2);
    const rightmost = (n) => (n.next ? n.next.x - sep(n, n.next) : width - n.w / 2);
    // What each would like: a parent the middle of its children, a lane the middle of its two ends.
    const nodes = [].concat(...ranks);
    for (const n of nodes) { n.near = []; n.kids = []; n.pull = 0.3; }
    for (const c of chains) {
      const first = c[0], last = c[c.length - 1];
      for (let k = 1; k + 1 < c.length; k++) c[k].near.push(first, last);
      $push(first.near, c[1]);
      $push(last.near, c[c.length - 2]);
      if (!c.link.up) $push(first.kids, last);
    }
    for (const n of nodes) if (n.id != null) n.pull = n.kids.length > 1 ? 4 : 1;
    const want = (n) => {
      const of = n.kids.length > 1 ? n.kids : n.near;
      if (!of.length) return n.block.x;
      const xs = of.map((m) => m.block.x);
      return n.kids.length > 1 ? ($min(...xs) + $max(...xs)) / 2 : xs.reduce((a, b) => a + b, 0) / xs.length;
    };
    const within = (b, x) => $max(b.low, $min(b.high, x));
    for (let pass = 0; pass < 400; pass++) {
      for (const b of sorted) b.x += 0.5 * (b.nodes.reduce((sum, n) => sum + want(n) * n.pull, 0) / b.nodes.reduce((sum, n) => sum + n.pull, 0) - b.x);
      // Neighbours that got too close part by the same amount.
      for (let sweep = 0; sweep < 6; sweep++) for (const b of sorted) {
        b.x = within(b, b.x);
        for (const [to, d] of b.after) {
          const over = b.x + d - to.x;
          if (over > 0) { b.x -= over / 2; to.x += over / 2; }
        }
      }
    }
    for (const b of sorted) {
      b.x = within(b, b.x);
      for (const [to, d] of b.after) to.x = $max(to.x, b.x + d);
    }
    for (const n of nodes) n.x = n.block.x;
    // A parent alone in its column goes exactly over the middle of its children, as far as its neighbours let it.
    for (const n of nodes) if (n.kids.length > 1 && n.block.nodes.length === 1) {
      const xs = n.kids.map((m) => m.x);
      n.x = $max(leftmost(n), $min(rightmost(n), ($min(...xs) + $max(...xs)) / 2));
    }
    // Where each link leaves and reaches its boxes: straight down into its lane, or far enough aside to bend clearly.
    for (const box of nodes) {
      if (box.id == null) continue;
      for (const end of [0, 1]) {
        const mine = chains.filter((c) => c[end ? c.length - 1 : 0] === box).map((c) => ({ c, to: c[end ? c.length - 2 : 1].x })).sort((a, b) => a.to - b.to);
        const low = box.x - box.w / 2 + 10, high = box.x + box.w / 2 - 10, step = $min(10, (high - low) / $max(1, mine.length - 1));
        // Nearest to the wished places, in order and apart (pool adjacent violators); a straight one hardly moves.
        const pools = [];
        $each(mine, (m, i) => {
          const held = m.to >= low - 0.5 && m.to <= high + 0.5, pull = held ? 100 : 1;
          const at = held ? m.to : m.to > high ? $min(high, m.to - 15) : $max(low, m.to + 15);
          let [sum, all, size] = [(at - i * step) * pull, pull, 1];
          while (pools.length && pools[pools.length - 1][0] / pools[pools.length - 1][1] >= sum / all) {
            const [a, b, c] = pools.pop();
            sum += a;
            all += b;
            size += c;
          }
          $push(pools, [sum, all, size]);
        });
        let i = 0;
        for (const [sum, all, size] of pools) for (let k = 0; k < size; k++, i++) mine[i].at = $max(low, $min(high - step * (mine.length - 1), sum / all)) + i * step;
        for (const m of mine) (m.c.ports || (m.c.ports = []))[end] = m.at;
      }
    }
    const xs = chains.map((c) => [c.ports[0], ...c.slice(1, -1).map((n) => n.x), c.ports[1]]);
    // A step too small to read as a turn goes: one stretch moves onto the other, or else far enough off to be a bend.
    const fits = (c, i, k, x) => {
      const n = k ? c[$min(k, c.length - 1)] : c[0];
      if (k && k < c.length - 1) return x >= leftmost(n) - 0.5 && x <= rightmost(n) + 0.5;
      const end = k ? 1 : 0;
      return $abs(x - n.x) <= n.w / 2 - 8 && chains.every((o, j) => j === i || (end ? o[o.length - 1] : o[0]) !== n || ($abs(o.ports[end] - x) >= 9 && o.ports[end] < x === o.ports[end] < c.ports[end]));
    };
    // Then any stretch of a link moves over where that leaves it fewer turns, and none too small to read as one.
    const cost = (list) => list.slice(1).reduce((sum, x, k) => sum + ($abs(x - list[k]) < 0.5 ? 0 : $abs(x - list[k]) < 14 ? 9 : 1), 0);
    for (let again = 0; again < 2; again++) $each(chains, (c, i) => {
      const list = xs[i], end = list.length - 1;
      for (let a = 0; a <= end; a++) for (let b = end; b >= a; b--)
        for (const x of [...list, c[0].x, c[end].x].flatMap((v) => [v, v - 15, v + 15])) {
          if (cost(list.map((v, k) => (k < a || k > b ? v : x))) >= cost(list) || !list.slice(a, b + 1).every((_, k) => fits(c, i, a + k, x))) continue;
          for (let k = a; k <= b; k++) {
            list[k] = x;
            if (k && k < end) c[k].x = x;
            else c.ports[k ? 1 : 0] = x;
          }
        }
    });
    // The whole drawing, not the lanes' room, sits in the middle.
    const shown = nodes.filter((n) => n.id != null || n.link), ends = [].concat(...xs);
    const shift = (width - $min(...shown.map((n) => n.x - n.w / 2), ...ends.map((x) => x - 4)) - $max(...shown.map((n) => n.x + n.w / 2), ...ends.map((x) => x + 4))) / 2;
    for (const n of nodes) n.x += shift;
    for (const list of xs) $each(list, (x, i) => (list[i] = x + shift));
    // In each gap the sideways runs take their own height; the ones further along go higher, so they do not cross.
    const jogs = ranks.map(() => []);
    $each(chains, (c, i) => {
      for (let k = 0; k + 1 < c.length; k++) {
        const r = ranks.findIndex((rank) => rank.includes(c[k])), a = xs[i][k], b = xs[i][k + 1];
        if ($abs(a - b) > 0.5) jogs[r].push({ i, k, a, b, lo: $min(a, b), hi: $max(a, b) });
        else xs[i][k + 1] = a;
      }
    });
    const tracks = {};
    let y = 0;
    $each(ranks, (rank, r) => {
      const h = $max(0, ...rank.map((n) => n.h));
      for (const n of rank) { n.y = y + (h - n.h) / 2; n.floor = y + h; n.top = y; }
      y += h;
      if (r + 1 === ranks.length) return;
      const done = [];
      let most = -1;
      for (const j of jogs[r].sort((p, q) => (p.b > p.a ? 0 : 1) - (q.b > q.a ? 0 : 1) || (p.b > p.a ? q.a - p.a : p.a - q.a))) {
        j.track = $max(-1, ...done.filter((d) => j.lo < d.hi + 6 && d.lo < j.hi + 6).map((d) => d.track)) + 1;
        most = $max(most, j.track);
        $push(done, j);
      }
      // Where one run ends over the spot another starts from, it turns lower, so the two never lie on each other.
      for (let again = 0; again < done.length; again++) for (const j of done) for (const d of done)
        if (j !== d && $abs(j.a - d.b) < 4 && d.track <= j.track) most = $max(most, (d.track = j.track + 1));
      // Room under the last run for the arrowhead.
      const gap = most < 0 ? 16 : 22 + most * 9;
      for (const j of done) tracks[j.i + "," + j.k] = y + 8 + j.track * 9;
      y += gap;
    });
    const points = chains.map((c, i) => {
      const out = [[xs[i][0], c[0].y + c[0].h]];
      for (let k = 0; k + 1 < c.length; k++) {
        const at = tracks[i + "," + k];
        if (at != null) $push(out, [xs[i][k], at], [xs[i][k + 1], at]);
      }
      $push(out, [xs[i][xs[i].length - 1], c[c.length - 1].y]);
      return out;
    });
    return { points, height: y, width };
  };
  // Straight runs with softly rounded corners.
  const rounded = (p) => {
    let d = "M" + p[0][0] + " " + p[0][1];
    for (let i = 1; i + 1 < p.length; i++) {
      const toward = (q) => {
        const dx = q[0] - p[i][0], dy = q[1] - p[i][1], long = $Math.hypot(dx, dy), r = $min(7, long / 2);
        return long ? (p[i][0] + (dx / long) * r) + " " + (p[i][1] + (dy / long) * r) : p[i][0] + " " + p[i][1];
      };
      d += "L" + toward(p[i - 1]) + "Q" + p[i][0] + " " + p[i][1] + " " + toward(p[i + 1]);
    }
    return d + "L" + p[p.length - 1][0] + " " + p[p.length - 1][1];
  };

  // ---------------------------------------------------------------- the card
  // `sown`: the place and marks a changed set was written again with are used once, so starting over starts from nothing.
  let drawn = false, sown = false, waiting;
  // What this page has written to the chat's memory, ahead of ChatGPT's own copy, which can arrive late. Each card has keys of its own.
  let mine = {};
  const memory = () => ({ ...W.openai?.widgetState, ...mine });
  // ChatGPT refuses to keep anything for a card it wrote itself (tried live), so what is remembered may last only as long as the card is open.
  const remember = (key, value) => { mine[key] = value; try { Promise.resolve(W.openai?.setWidgetState?.(memory())).catch(() => {}); } catch {} };

  const PRESS = "Press Send in the chat so apto keeps it.";

  // ---------- styles a drawing writes
  // A page style reaches everything, so every rule a drawing brings is rewritten to match only inside its own area.
  const selectors = (text) => {
    const out = [""];
    let depth = 0, quote = "";
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (c === "\\") { out[out.length - 1] += c + (text[++i] || ""); continue; }
      if (quote) { if (c === quote) quote = ""; }
      else if (c === '"' || c === "'") quote = c;
      else if (c === "(" || c === "[") depth++;
      else if (c === ")" || c === "]") depth--;
      else if (c === "," && !depth) { $push(out, ""); continue; }
      out[out.length - 1] += c;
    }
    return out;
  };
  // html, body, :root and #apto-card mean the drawing's area here, and keep an id's weight.
  const inside = (selector, area) => {
    const own = area + ":not(#_)";
    const text = $trim(selector)
      .replace(/^(?:(?:html|body|:root|#apto-card)(?!(?!::)[\w\-.#[:])(\s*[>+~]\s*|\s+|$))+/i, (all, join) => own + join)
      .replace(/#apto-card(?![\w-])/g, own);
    const at = text.search(/::|:(?:before|after|first-line|first-letter)\b/);
    let subject = at < 0 ? text : text.slice(0, at);
    if (!subject || /[\s>+~]$/.test(subject)) subject += "*";
    return subject + ":where(" + area + "," + area + " *)" + (at < 0 ? "" : text.slice(at));
  };
  // Only a drawing's own <style> elements are rewritten: those inside its box, and those it adds to the page while it runs.
  // The host's styles are never read or changed, whenever they arrive: touching them broke reopened chats.
  const holdStyles = () => {
    const done = new WeakSet();
    let count = 0;
    const areaOf = (box) => {
      if (!box.dataset.apDraw) box.dataset.apDraw = $String(++count);
      return '[data-ap-draw="' + box.dataset.apDraw + '"]';
    };
    const rules = (parent, area) => {
      for (let i = parent.cssRules.length - 1; i >= 0; i--) {
        const rule = parent.cssRules[i];
        if (rule.styleSheet !== undefined) parent.deleteRule(i);
        else if (W.CSSStyleRule && rule instanceof W.CSSStyleRule) {
          if (done.has(rule)) continue;
          done.add(rule);
          rule.selectorText = selectors(rule.selectorText).map((s) => inside(s, area)).join(",");
          // A selector the browser would not take back must not stay page wide.
          if (rule.selectorText.indexOf("data-ap-draw") < 0) parent.deleteRule(i);
        } else if (rule.cssRules) rules(rule, area);
      }
    };
    const scope = (style, box) => {
      if (!style.sheet) return;
      try { rules(style.sheet, areaOf(box)); } catch (error) { style.sheet.disabled = true; }
    };
    const watch = (target, box, find) => {
      const now = () => find().forEach((style) => scope(style, box));
      onChange(target, now);
      now();
    };
    const within = (box) => watch(box, box, () => $all(box, "style"));
    const run = (box, draw) => {
      areaOf(box);
      within(box);
      const before = $set($all(D, "style"));
      try { draw(); } finally {
        for (const style of $all(D, "style")) {
          if (box.contains(style)) scope(style, box);
          else if (!before.has(style)) watch(style, box, () => [style]);
        }
      }
    };
    return { within, run };
  };

  // A drawing's own code and the essay tools can print an object or markup too; both are tidied. Code samples and the student's words stay.
  const hideObjects = (box) => {
    const now = () => {
      const walk = D.createTreeWalker(box, 4), marked = [];
      for (let node = walk.nextNode(); node; node = walk.nextNode()) {
        if (node.parentElement.closest("code,pre,textarea,style,script")) continue;
        if (node.nodeValue.includes("[object Object]")) node.nodeValue = node.nodeValue.replaceAll("[object Object]", "");
        if (/<\/?(svg|b|i|em|strong|sub|sup|br)\b/i.test(node.nodeValue) && !node.parentElement.closest("svg,mark,.ae-essay") || node.parentElement.closest(".ae") && !node.parentElement.closest("mark,math,.ae-essay,.ae-said,.ae-own,.ae-theirs,.ae-sentence,.ae-copy") && formulaPieces(node.nodeValue).some((p) => p.f)) $push(marked, node);
      }
      for (const node of marked) {
        const holder = $make("span"), made = fmt(node.nodeValue);
        holder.innerHTML = made;
        // A text that comes back as it was ("a<b", a formula too long to draw) stays: replaced, it would be seen as new without end.
        if (made !== esc(node.nodeValue)) node.replaceWith(...holder.childNodes);
      }
    };
    onChange(box, now);
    now();
  };

  const rootNow = () => {
    const root = D.getElementById("apto-card") || $add(D.body, $make("div"));
    root.id = "apto-card";
    return root;
  };

  // The whole card in plain words, for ChatGPT to copy when it saves: the pressed card, never another one, and no code.
  const KINDS = { c: "multiple choice", t: "true or false", s: "short answer", o: "order", m: "match", b: "blank", x: "other" };
  const inWords = (data, about, shown, id) => {
    const out = [], say = (depth, text) => out.push("  ".repeat(depth) + text);
    const flatText = (v) => !v || !$obj(v);
    const walk = (value, label, depth) => {
      if (value == null || value === "" || typeof value === "function") return;
      if (flatText(value)) return say(depth, label + ": " + String(value).replace(/\r?\n/g, "\n" + "  ".repeat(depth + 1)));
      if ($isList(value)) {
        if (!value.length) return;
        if (value.every(flatText)) return say(depth, label + ": " + value.join(" ; "));
        say(depth, label + ":");
        return $each(value, (v, i) => walk(v, String(i + 1), depth + 1));
      }
      say(depth, label + ":");
      for (const [k, v] of $pairs(value)) if (!/^(draw|render|setup|visual|svg)$/i.test(k) && !(noTotal && /^(total|score)$/i.test(k))) walk(v, k, depth + 1);
    };
    const map = data.map && $obj(data.map) ? data.map : null;
    const first = list(data.items)[0] || data;
    const mark = /([\d.]+) of ([\d.]+)$/.exec(shown || "");
    // With no total on the card, the message carries none of ChatGPT's own either.
    const noTotal = !mark && (first.grade || data.grade);
    const kind = first.grade || data.grade ? "graded essay" : str(data.activity).replace(/_/g, " ") || (map ? (list(map.days).length ? "study plan" : "concept map") : first.essay ? "essay helper" : data.graph ? "graph" : "study card");
    for (const [k, v] of $pairs(data)) if (!/^(activity|topic|map|seed|keepOrder|at|marks|run|saved|lecture|lectureId|draw|render|setup|visual|svg)$/i.test(k)) walk(v, k, 0);
    if (map) {
      for (const n of list(map.nodes).filter($yes)) {
        say(0, "Box " + str(n.id) + ": " + str(n.label));
        for (const [k, v] of $pairs(n)) if (k !== "id" && k !== "label") walk(v, k, 1);
      }
      for (const e of list(map.edges).filter($yes)) say(0, "From box " + str(e.from) + " to box " + str(e.to) + (str(e.label) ? ": " + str(e.label) : ""));
      for (const d of list(map.days).filter($isList)) say(0, str(d[0]) + ": box " + flat(d.slice(1)).map(str).join(", "));
      for (const [k, v] of $pairs(map)) if (!/^(nodes|edges|days)$/.test(k)) walk(v, k, 0);
    }
    if (!out.length) return "";
    const lecture = str(data.lecture || data.lectureId || flat(data.lectureIds || data.sourceIds)[0]), course = str(data.classId || data.class);
    // Half points are doubled, so the record keeps the same share in whole numbers.
    const twice = mark && (mark[1] % 1 || mark[2] % 1) ? 2 : 1;
    const record = mark ? "\nScore: " + mark[1] + " of " + mark[2] + "\nThen record it once with save_study_result. " + (twice > 1 ? "The card shows the student " + mark[1] + " of " + mark[2] + "; so it is stored in half points, whole numbers for the record only" : "In whole numbers for the record only") + ": activity essay grade, topic " + (str(data.topic || first.topic || (first.grade || data.grade)?.topic) || "essay") + ", score " + $round(mark[1] * twice) + ", total " + $round(mark[2] * twice) + ", attempt essay" + (twice > 1 ? "half-" : "-") + (id >>> 0).toString(36) + ". Give no missed or right list." : "";
    return "Please save this card to my apto with save_study_output, kind study_card. The whole card is below, to be kept line for line as written.\n" +
      "Title: " + (str(data.topic) || about || "study") + "\nKind: " + kind + (lecture ? "\nLecture (sourceIds): " + lecture : "") + (course ? "\nClass (classId): " + course : "") + "\n" + out.join("\n") + record;
  };

  // `only`: the cards of a set to go over again, by their place in it; `past`: the answers the set already has, its run number and how many were left.
  const render = (data, only, past) => {
    if (drawn || !data || !$obj(data)) return;
    if (!D.body) { $on(D, "DOMContentLoaded", () => render(data)); return; }
    drawn = true;
    clearInterval(waiting);
    const root = rootNow();
    wipe(root);
    root.className = "";
    el(root, "style").textContent = CSS;
    const styled = holdStyles();

    // Header: the mark left, the light and dark switch right.
    const head = el(root, "div", "head");
    // The apto mark: 12 dots around one, the coordinates of APTO_MARK_SVG.
    head.innerHTML = '<svg width="24" height="24" viewBox="0 0 32 32" role="img" aria-label="apto" style="fill:var(--ap-logo)"><circle cx="16" cy="16" r="4"/>' +
      "28,16 26,22 22,26 16,28 10,26 6,22 4,16 6,10 10,6 16,4 22,6 26,10".split(" ").map((p) => '<circle cx="' + p.split(",")[0] + '" cy="' + p.split(",")[1] + '" r="2"/>').join("") + "</svg>";
    const toggle = button(head, "", "mode");
    const progressBox = el(root, "div", "prog");
    const progress = el(progressBox, "i");
    const top = el(root, "div"), main = el(root, "div", "nvd");
    // The item being asked, so its answer is not printed in any picture meanwhile.
    let current = null;
    veil(root, () => current);
    const bar = el(root, "div", "bar"), act = el(bar, "div", "act");
    const end = el(root, "div");

    let dark = false, chosen = false, broke = false;
    const themeWatchers = [], sizeWatchers = [];
    const safe = (fn, ...args) => {
      const oops = (error) => {
        $warn(error);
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
      ink.dark = next;
      ink.known = new WeakMap();
      const colors = PALETTE[dark ? "dark" : "light"];
      for (const k of Object.keys(colors)) root.style.setProperty("--ap-" + k, colors[k]);
      root.style.colorScheme = dark ? "dark" : "light";
      $flip(root, "d", dark);
      toggle.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">' +
        (dark ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>' : '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>') +
        "</svg><span>" + (dark ? "Light" : "Dark") + "</span>";
      $each(themeWatchers, (fn) => safe(fn, dark));
    };
    const follow = () => {
      if (chosen) return;
      const theme = W.openai && W.openai.theme;
      paint(theme ? theme === "dark" : !!(W.matchMedia && W.matchMedia("(prefers-color-scheme: dark)").matches));
    };
    toggle.onclick = () => { chosen = true; paint(!dark); };
    $on(W, "openai:set_globals", follow);
    follow();

    // ---------- score and the one result line
    const marks = past ? past[0] : [], collectors = [];
    let keys = null, held_ = false, done = false, flash = false, ending = null, ran = past?.[1], runId, soon = null, finishButton = null, told = 0, sig = null, about = clean(data.topic);
    const setProgress = (n) => { progress.style.transform = "scaleX(" + $max(0, $min(1, n || 0)) + ")"; };
    const offerFinish = (label, cls) => {
      if (!finishButton) finishButton = button(bar, "", "", () => finish());
      finishButton.innerHTML = label;
      finishButton.className = "fin " + (cls || "");
      finishButton.hidden = false;
      quiet();
      // Said before a long set is lost, not after.
      if (sig !== null && items.length > 9 && !W.openai?.aptoKeep && !soon) bar.after(soon = el(root, "p", "note", "A reload can lose these answers. Finish now, then Send, keeps them."));
    };
    // A drawing with its own Finish button keeps the only one. Looked at after the drawing's own click has finished.
    const quiet = () => setTimeout(() => {
      if (finishButton && !items.length && !collectors.length && [...top.querySelectorAll("button")].some((b) => /^\s*finish\b/i.test(b.textContent))) finishButton.hidden = true;
    });
    // The kind of the answer and, after it, "h" when a hint was opened, for the result line's log.
    const tagOf = (item) => {
      if (!item) return "x";
      const kind = item.kind === "steps" ? (list(item.list[item.at || 0].choices).length ? "c" : "s")
        : item.kind === "one" || item.kind === "many" ? (item.choices.every((c) => /^(true|false)$/i.test(c)) ? "t" : "c")
        : { typed: "s", mnemonic: "s", order: "o", match: "m" }[item.kind] || "x";
      return kind + (item.hinted ? "h" : "");
    };
    // A half finished run of questions is kept with the chat, so closing it loses nothing.
    const keepQuiz = (fin) => {
      const chat = W.openai, back = flash && done && !fin;
      // A flashcard looked at again after the end.
      if (back) fin = ran[0];
      // Nothing is kept before the questions are read.
      if (sig === null || !chat || !chat.setWidgetState || (done && !fin) || !items.length || collectors.length) return;
      remember("aptoQuiz_" + sig, {
        sig, at, told, fin, rc: items.map((item) => item.rc || 0),
        marks: marks.map(([topic, ok, of, ...more]) => [topic, ok, of ? items.indexOf(of) : -1, ...more]),
        done: items.map((item) => (item.done || item.said ? 1 : 0)),
        tried: items.map((item) => item.tried || 0),
        // A set of flashcards: which of its cards these are, and what was said of each, since two cards may share a topic.
        ...(flash && { only, back, ran, cards: items.map((item) => [item.done, item.ok, item.said]) }),
      });
    };
    const mark = (topic, ok, of, unoffered) => {
      if (done) return -1;
      marks.push([topic, !!ok, of]);
      marks[marks.length - 1].push(tagOf(current), ...(ran ? [ran[2]] : []));
      keepQuiz();
      if (finishButton) quiet();
      else if (!unoffered) offerFinish("Finish now");
      return marks.length - 1;
    };

    const unsaid = (item) => item.pairs.length - Object.keys(item.tried || {}).length;
    const finish = (again) => {
      current = null;
      if (done) return;
      // Answers already sent are never sent again.
      const all = marks.slice(told).concat(...collectors.map((c) => c()));
      // A null is a word left blank: it counts in the total, and is never called right or wrong.
      const results = all.filter((x) => x[1] !== null);
      if (!results.length) {
        if (!$one(end, ".none")) el(end, "p", "note none", "Answer at least one first.");
        return;
      }
      done = true;
      const right = [], missed = [], blank = [];
      // A matching set among other kinds of question is one question, right only with every pair right; a card of
      // nothing but matching sets counts its pairs.
      const mixed_ = collectors.length || asked.some((item) => item.kind !== "match" && item.kind !== "mnemonic");
      const rest = asked.filter((item) => !item.done && !item.said && !(item.kind === "look" && item.part));
      const sets = $map(), pairs = $set(), units = [];
      // In the order answered: which list and place, the kind, and whether a hint was opened. A crossword word is "b".
      const use = [];
      for (const [topic, ok, of, tag, more] of all) {
        const name = clean(topic) || about || "item";
        const into = ok === null ? blank : ok ? right : missed;
        $push(into, name);
        if (ok !== null) $push(use, [name, !!ok, tag || "b", more]);
        if (of && mixed_) {
          pairs.add(name);
          sets.set(of, ok && sets.get(of) !== false);
        // Cards gone over again leave the score and what was left as the first run had them.
        } else if (!more) $push(units, ok);
      }
      // What was not reached is in the total, and is never called missed. A set split over boards is one question.
      const unreached = $set(rest.map((item) => item.whole || item));
      for (const [of, ok] of sets) if (!ok || !unreached.has(of)) {
        $push(units, ok);
        unreached.delete(of);
      }
      // A problem in steps counts each step not yet tried; the tried ones are answers already.
      const left = ran ? ran[1] : mixed_ ? [...unreached].reduce((sum, item) => sum + (item.kind === "steps" ? item.list.length - item.tried : item.kind === "mnemonic" ? unsaid(item) : 1), 0) : rest.reduce((sum, item) => sum + unsaid(item), 0);
      const unit = (!mixed_ ? (rest.every((item) => item.kind === "match") ? "pair" : "name") : rest.every((item) => item.kind === "flip") ? "card" : rest.every((item) => item.kind === "steps") ? "step" : rest.every((item) => item.kind === "mnemonic") ? "name" : "question") + (left > 1 ? "s" : "");
      const got = units.filter((ok) => ok).length, total = units.length + left;
      const stamp = str(again) || ran?.[0] || runId || ($Math.random().toString(36).slice(2) + "00000000").slice(0, 10);
      if (flash) ran ||= [stamp, left];
      keepQuiz(stamp);
      // The message over some of the answers, or nothing when it is more than apto reads: 20000 characters, 400 names a list, 400 kinds.
      // `fold` writes a name shared by several cards once, with their number, and `kinds` tells how each was asked.
      const write = (use, fold, kinds, run) => {
        // A name never reads as one of the message's own sentences: an unseen mark breaks the words the reader looks for.
        const plainly = (t) => t.replace(/;/g, ",").replace(/(?=I got \d|Missed:|Right:|Question kinds|Run number|not answered|answers are listed|more from |\(\d+ cards\)$)/g, "\u2060");
        const at = $map(), over = use.filter((x) => x[3]).length, activity = (clean(data.activity) || "quiz").replace(/_/g, " ");
        const [missed, right] = [false, true].map((ok) => {
          const groups = $map();
          let n = 0;
          for (const x of use) if (x[1] === ok) {
            const key = fold ? !x[3] + x[0] : x;
            groups.set(key, [...(groups.get(key) || []), x]);
          }
          return [...groups.values()].map((all) => {
            $each(all, (x) => at.set(x, ++n));
            return plainly(all[0][0]) + (all[1] ? " (" + all.length + " cards)" : "");
          });
        });
        const line = "Please save my finished " + activity + " to apto. I got " + got + " of " + total + " right. Topic: " + plainly(about || "study") + "." +
          (missed.length ? " Missed: " + missed.join("; ") + "." : "") + (right.length ? " Right: " + right.join("; ") + "." : "") +
          (left ? " " + left + " not answered." : "") + (use.length !== units.filter((ok) => ok !== null).length ? " " + use.length + " answers are listed." : "") +
          (over ? " " + over + " more from going over cards again; the score is the first run." : "") +
          (kinds && use.length ? " Question kinds, in order: " + use.map((x) => (x[1] ? "right " : "missed ") + at.get(x) + " " + KINDS[x[2][0]] + (x[2][1] ? " with a hint" : "")).join("; ") + "." : "") +
          " Run number " + stamp + (over ? run : "") + ", so the same quiz is not counted twice.";
        return line.length <= 20000 && $max(missed.length, right.length, kinds && use.length) <= 400 && line;
      };
      // A name is never cut. What does not fit is left out and said: practice first, the oldest of it before the newest, and first answers last of all.
      let line, short = "";
      const fits = (use, run) => (line = write(use, 0, 1, run) || write(use, 1, 1, run) || write(use, 1, 0, run));
      const first = use.filter((x) => !x[3]), round = ran?.[2], last = use.filter((x) => x[3] === round && round);
      if ((round > 1 && use.length - first.length > 100) || !fits(use, "-again")) {
        short = "the practice is";
        // The newest round alone has a run number of its own, so it takes nothing away from a round sent before.
        if (round > 1 && fits([...first, ...last], "-again" + round)) short = "practice before this round is";
        else while (!fits(first)) { first.length -= 10; short = "answers after the first " + first.length + " are"; }
        short = " Too much for one message: " + short + " left out.";
      }
      if ($max(first.length, last.length) > 100) short += " apto keeps 100 answers of a run.";
      top.hidden = true;
      bar.hidden = true;
      soon?.remove();
      held_ = main.contains(D.activeElement) || bar.contains(D.activeElement);
      main.innerHTML = end.innerHTML = "";
      progressBox.style.visibility = "";
      setProgress(1);
      const box = el(main, "div", "in");
      if (flash) endOf(box, got + " of " + total);
      else {
      el(box, "p", "meta", fmt(data.topic));
      el(box, "div", "score", got + " of " + total);
      // A topic both missed and got right is one row, under Missed, with its count.
      const half = $set(missed.filter((t) => right.includes(t)));
      for (const [name, names] of [["Missed", missed], ["Right", right.filter((t) => !half.has(t))], ["Left blank", blank], ["Not answered", left ? [left + " " + unit] : []]]) {
        if (!names.length) continue;
        el(box, "div", "lab", name);
        const rows = el(box, "div", "list");
        // A topic answered several times is one row with its count.
        for (const t of $set(names)) {
          const n = names.filter((x) => x === t).length;
          const got_ = right.filter((x) => x === t).length;
          el(rows, "div", "", fmt(t) + (half.has(t) ? ' <span class="tag">' + got_ + " of " + (n + got_) + " right</span>" : n > 1 ? ' <span class="tag">' + n + " answers</span>" : pairs.has(t) ? ' <span class="tag">pair</span>' : ""));
        }
      }
      }
      const note = el(box, "p", "note"), actions = el(box, "div", "bar");
      let failed = false;
      const fail = () => {
        $say(note, "This could not be sent. Copy the line and paste it into the chat." + short);
        if (failed) return;
        failed = true;
        const text = el(box, "p", "line", esc(line));
        const copy = button(actions, "Copy", "go", () => {
          W.getSelection().selectAllChildren(text);
          if (D.execCommand("copy")) $say(copy, "Copied");
        });
      };
      // A map is not a dead end: back to it with its scores, to answer more.
      if (data.map && !items.length && !collectors.length) button(actions, $one(top, ".plan") ? "Back to the plan" : "Back to the map", "", () => {
        told = marks.length;
        done = false;
        wipe(main);
        top.hidden = bar.hidden = false;
        finishButton.remove();
        finishButton = null;
        progressBox.style.visibility = "";
        setProgress(0);
      });
      // The chat never says whether the student pressed Send or Cancel, so nothing here says "sent".
      const send = () => {
        $say(note, PRESS + short);
        try { Promise.resolve(W.openai.sendFollowUpMessage({ prompt: line })).catch(fail); }
        catch (error) { fail(); }
      };
      // A finished card opened again shows its result, sends nothing by itself, and can be done again as new practice.
      if (!again) send();
      else if (!flash) button(actions, "Go again", "quiet", () => afresh());
      // The student may have closed ChatGPT's Send box: the same line, same attempt, can go again.
      button(actions, "Send again", "quiet", send);
    };

    // The whole card again, or only some of its cards: new practice, with a run number of its own.
    const afresh = (some) => {
      // The Workspace gives a run its number as the frame opens.
      if (W.openai?.aptoKeep) return W.location.reload();
      remember("aptoQuiz_" + sig, null);
      keys = null;
      drawn = false;
      render(data, some, some && [marks, [ran[0], ran[1], (ran[2] || 0) + 1]]);
      const card = $one(root, ".flip");
      if (card) quietFocus(card);
    };


    // ---------- free drawing
    const apiFor = (box) => {
      const api = {
        mark: (topic, ok) => { mark(topic, ok); },
        finish: () => finish(),
        // One message in the chat, sent the way Finish sends its line. It rejects when it could not go, so the caller can offer Copy.
        send: (text) => {
          try { return Promise.resolve(W.openai.sendFollowUpMessage({ prompt: str(text) })); }
          catch (error) { return Promise.reject(error); }
        },
        get dark() { return dark; },
        get colors() { const c = PALETTE[dark ? "dark" : "light"]; return { ...c, muted: c.mu, accent: c.acc }; },
        get width() { return box.clientWidth || root.clientWidth; },
        onTheme: (fn) => { $push(themeWatchers, fn); safe(fn, dark); },
        // ChatGPT also reaches for api.camera and api.renderer, so what three() returns is on api too.
        three: (options) => stage(box, options || {}).then((out) => { $assign(api, out); return out; }),
        // The canvas itself, so it can be appended and drawn on like any other, with .canvas, .ctx and .onResize beside it.
        // .width and .height are page pixels; the pixels behind them follow the screen, so it stays sharp.
        canvas: (height) => {
          const canvas = el(box, "canvas", "own"), ctx = canvas.getContext("2d"), css = { width: 0, height: 0 };
          const set = (side, value) => {
            const ratio = W.devicePixelRatio || 1;
            css[side] = $max(0, +(value) || 0);
            Object.getOwnPropertyDescriptor(W.HTMLCanvasElement.prototype, side).set.call(canvas, $round(css[side] * ratio));
            canvas.style[side] = css[side] + "px";
            ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
          };
          for (const side of ["width", "height"]) Object.defineProperty(canvas, side, { configurable: true, get: () => css[side], set: (value) => set(side, value) });
          const size = (tall) => {
            set("width", (canvas.parentElement || box).clientWidth || api.width);
            set("height", tall);
          };
          size($min(420, +(height) || 240));
          canvas.canvas = canvas;
          canvas.ctx = ctx;
          canvas.onResize = (fn) => {
            const again = () => { size(css.height); safe(fn, canvas); };
            $push(sizeWatchers, again);
            $push(themeWatchers, () => again());
            safe(fn, canvas);
          };
          return canvas;
        },
      };
      return api;
    };
    // A canvas the drawing made itself is scaled down, in proportion, when it is taller than the card should be.
    // What a drawing places out of the flow or too wide still has to be reachable inside its area.
    const grow = (box) => {
      if (box.scrollHeight > box.clientHeight + 1) box.style.minHeight = box.scrollHeight + "px";
      if (box.scrollWidth > box.clientWidth + 1) box.style.overflowX = "auto";
    };
    const fit = (box) => (grow(box), $all(box, "canvas:not(.own)")).forEach((c) => {
      const cap = root.clientWidth <= 520 ? 300 : 380;
      if (c.closest(".stage") || c.offsetHeight <= cap) return;
      c.style.width = (c.offsetWidth * cap) / c.offsetHeight + "px";
      c.style.height = cap + "px";
      c.style.margin = "0 auto";
    });
    const freeDraw = (fn, box) => {
      styled.run(box, () => safe(fn, box, apiFor(box)));
      hideObjects(box);
      fit(box);
      setTimeout(() => fit(box), 100);
      $push(sizeWatchers, () => fit(box));
    };
    const own = data.graph ? null : drawing(data.draw ?? data.render ?? data.setup ?? data.visual);
    if (own) freeDraw(own, el(top, "div", "part draw"));

    // ---------- concept map, top to bottom
    const drawMap = (map, part, topics) => {
      const nodes = $map();
      const add = (id, label, note, from) => nodes.set(id, { label, note, from: from || {}, out: [], layer: 0 });
      // Every box written is drawn: one without an id goes by its label, a second one with the same id gets its own.
      list(map && map.nodes).forEach((n) => {
        if (n == null) return;
        const node = $obj(n) ? n : { id: n };
        const label = str(node.label || node.id);
        let id = str(node.id != null ? node.id : label);
        if (!id) return;
        while (nodes.has(id)) id += " ";
        add(id, label || id, str(node.note), node);
      });
      const written = list(map && map.edges).map((e) => ($isList(e) ? { from: e[0], to: e[1], label: e[2] } : e)).filter((e) => e && str(e.from) && str(e.to));
      // An arrow that names a box nobody listed gets the box.
      for (const e of written) for (const id of [str(e.from), str(e.to)]) if (!nodes.has(id)) add(id, id, "");
      if (!nodes.size) return;
      const every = written.filter((e) => str(e.from) !== str(e.to));
      // Three or more cross links of one word into one box would be a bundle: one is drawn and the others are named in one
      // note. A link that is a box's only one is not a cross link, and stays.
      const alike = $map();
      for (const e of every) if (str(e.label)) {
        const key = str(e.to) + "\n" + $low(str(e.label));
        alike.set(key, (alike.get(key) || []).concat(e));
      }
      const folded = [...alike.values()].map((same_) => {
        const spare = same_.filter((e) => every.some((o) => !same_.includes(o) && (str(o.from) === str(e.from) || str(o.to) === str(e.from))));
        return spare.length === same_.length ? spare.slice(1) : spare;
      }).filter((spare) => spare.length > 1);
      const gone = $set(folded.flat());
      const edges = every.filter((e) => !gone.has(e));
      // Depth first from the boxes nothing points to: a link back to a box still open closes a loop and is drawn upward.
      const state = {}, up = $set();
      const visit = (id) => {
        state[id] = 1;
        for (const e of edges) if (str(e.from) === id) {
          if (state[str(e.to)] === 1) up.add(e);
          else if (!state[str(e.to)]) visit(str(e.to));
        }
        state[id] = 2;
      };
      const pointed = $set(edges.map((e) => str(e.to)));
      const tops = [...nodes.keys()].filter((id) => !pointed.has(id));
      // The first box written is the main idea as a rule, so a loop is broken where it comes back to it.
      const first = nodes.keys().next().value;
      for (const id of [first, ...tops, ...nodes.keys()]) if (!state[id]) visit(id);
      // The main idea: the box the topic names; else the only start, the only end, or a start with clearly the most
      // under it. Else no box is marked.
      const under = (id, seen) => { for (const e of edges) if (!up.has(e) && str(e.from) === id && !seen.has(str(e.to))) under(str(e.to), seen.add(str(e.to))); return seen.size; };
      const wordsOf = (text) => $set(($low(str(text)).match(/[\p{L}\p{N}]+/gu) || []).filter((w) => !/^(the|a|an|of|and|is|in|on|to|for|how|what)$/.test(w)).map((w) => w.replace(/(?<=..)s$/, "")));
      // A box is named when it holds more than half the topic's words; of those, the closest match, if there is one.
      const named = (topic) => {
        const want = wordsOf(topic);
        const [best, next] = [...nodes].map(([id, n]) => {
          const has = wordsOf(n.label), both = [...has].filter((w) => want.has(w)).length;
          return [both * 2 > want.size ? both / (want.size + has.size) : 0, id];
        }).sort((a, b) => b[0] - a[0]);
        return best[0] && !(next && next[0] === best[0]) ? best[1] : undefined;
      };
      const joined = [...nodes.keys()].filter((id) => edges.some((e) => str(e.from) === id || str(e.to) === id));
      const free = (side) => joined.filter((id) => !edges.some((e) => !up.has(e) && str(e[side]) === id));
      const roots = free("to"), ends = free("from");
      const [top, second] = roots.map((id) => [under(id, $set()), id]).sort((a, b) => b[0] - a[0]);
      let main = topics.map(named).find((id) => id !== undefined) ??
        (roots.length === 1 ? roots[0] : ends.length === 1 ? ends[0] : top && second && top[0] > second[0] ? top[1] : undefined);
      // A study plan by day: a label and the boxes of that day. What cannot be read is left out.
      const days = list(map.days).filter(Array.isArray).map(([day, ids]) => [str(day), flat(ids).map(str).filter((id) => nodes.has(id))]).filter(([, ids]) => ids.length);
      // An exam map: it has a plan, or any box says how well it is known, what to know, where it is, or has a quiz.
      const exam = days.length > 0 || [...nodes.values()].some(({ from: n }) => str(n.level) || list(n.facts).length || str(n.where) || list(n.quiz).length);
      if (exam) for (const n of nodes.values()) {
        const given = $trim(str(n.from.level));
        // Only a level the profile has is shown as one; any other word is kept as text in the panel.
        n.level = LEVELS.find((l) => $low(l) === $low(given)) || "";
        n.other = n.level ? "" : given;
        n.facts = list(n.from.facts).map(str).filter($yes);
        n.where = str(n.from.where);
        const name = clean(n.label);
        n.quiz = list(n.from.quiz).length ? prepare({ items: list(n.from.quiz), seed: data.seed }) : [];
        for (const item of n.quiz) item.name = name;
        n.marks = [];
      }
      // What an exam covers is a tree as a rule: one start, and each box under the first box that links to it. It is laid
      // out as columns of topics with their ideas under them; any further link is drawn around them.
      const starts = [...nodes.keys()].filter((id) => !edges.some((e) => str(e.to) === id));
      const start_ = starts.length ? starts[0] : nodes.keys().next().value;
      const under_ = $map([[start_, null]]);
      for (let grew = true; grew; ) {
        grew = false;
        for (const e of edges) if (under_.has(str(e.from)) && !under_.has(str(e.to))) { under_.set(str(e.to), e); grew = true; }
      }
      const kids = (id) => [...under_].filter(([, e]) => e && str(e.from) === id).map(([kid]) => kid);
      const tree = exam && starts.length < 2 && under_.size === nodes.size && kids(start_).length > 1;
      if (tree) main = start_;
      let extra = tree ? edges.filter((e) => under_.get(str(e.to)) !== e) : [];
      const known = exam ? [...nodes.values()].filter((n) => n.level) : [];
      if (known.length) el(part, "p", "meta count", known.filter(isSolid).length + " of " + known.length + " solid");
      const holder = el(part, "div", exam ? "map exam" : "map");
      const lines = $shape("svg");
      $add(holder, lines);
      const at = {};
      const rest = el(part, "div", "meta");
      // A link from a box to itself has no line; its words are listed.
      rest.innerHTML = written.filter((e) => str(e.from) === str(e.to) && str(e.label)).map((e) => "<p>" + fmt(nodes.get(str(e.from)).label) + " → " + fmt(nodes.get(str(e.to)).label) + ": " + fmt(e.label) + "</p>").join("") +
        folded.map((spare) => "<p>Also linked to " + fmt(nodes.get(str(spare[0].to)).label) + " (" + fmt(spare[0].label) + "): " + spare.map((e) => fmt(nodes.get(str(e.from)).label)).join(", ") + "</p>").join("");
      const cross = el(part, "div", "cross meta");
      const about = el(part, "div", "about");
      about.hidden = true;
      let open = null;
      if (days.length) {
        const plan = el(part, "div", "plan");
        el(plan, "h3", "", "Plan");
        const rows = el(plan, "div", "days");
        for (const [day, ids] of days) {
          const row = el(rows, "div", "day");
          // "Dec 25 — Foundations": the row lists its topics, so only the day is kept. A range of days stays whole.
          el(row, "b", "", fmt(day.replace(/(\s+[-–—]\s+|—)(?!\d|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec).*$/i, "") || day));
          const names = el(row, "div");
          // The name opens the box's own panel; a second press leaves it open.
          for (const id of ids) button(names, fmt(nodes.get(id).label), "", () => (open === at[id] ? about.scrollIntoView({ block: "nearest" }) : at[id].click()));
        }
      }
      // Pointing at a box brings out its own links and neighbours and quiets the rest.
      let linked = [];
      const bring = (id) => {
        $flip(holder, "near", !!id);
        const near = $set([id]);
        for (const d of linked) {
          const on = str(d.e.from) === id || str(d.e.to) === id;
          if (on) near.add(str(d.e.from)).add(str(d.e.to));
          for (const shape of d.parts) $flip(shape, "on", on);
        }
        for (const key of nodes.keys()) at[key].classList.toggle("on", near.has(key));
      };
      const openId = () => (open ? open.dataset.id : null);
      // The level is ChatGPT's and never changes here; what was answered in this card is said beside it.
      const standing = (n) => [n.level, n.marks.length ? n.marks.filter((i) => marks[i][1]).length + " of " + n.marks.length + " right just now" : ""].filter($yes).join(" · ");
      const label = (b, n) => {
        const line = exam && standing(n).replace(" · ", "<br>");
        b.innerHTML = fmt(n.label) + (line ? '<small class="lv">' + line + "</small>" : "");
      };
      // The quiz of one box, in the panel, one question at a time, with the card's own question code.
      const quiz = (id, n, b) => {
        const i = n.quiz.findIndex((item) => !item.done);
        if (i < 0) return close();
        const item = n.quiz[i];
        wipe(about);
        const box = el(about, "div", "in");
        el(box, "p", "meta", [fmt(n.label), i + 1 + " of " + n.quiz.length].join(" · "));
        const own = el(el(about, "div", "bar"), "div", "act");
        const pictured = item.live || !!item.svg;
        if (pictured && !item.live && item.kind !== "look") pictureOf(item, box);
        $each(item.blocks, (x) => showBlock(box, x));
        const relabel = () => { label(b, n); laid = 0; connect(); };
        const settle = (ok) => {
          item.done = true;
          const at_ = mark(item.name, ok);
          if (at_ >= 0) $push(n.marks, at_);
          if (!asked.length && !collectors.length) offerFinish("Finish");
          relabel();
          return at_;
        };
        const before = keys;
        let mine;
        const last = i + 1 === n.quiz.length;
        const next = () => { item.done = true; keys = before; if (last) close(); else quiz(id, n, b); };
        ask(item, {
          box, act: own, settle, next,
          own: () => { if (pictured && (item.live || item.kind === "look")) pictureOf(item, box); },
          seen: () => {},
          pairs: (oks) => settle(oks.every(Boolean)),
          corrected: relabel,
          // Every step is its own answer under the box's name.
          step: (step, ok) => {
            const at_2 = mark(item.name, ok);
            if (at_2 >= 0) $push(n.marks, at_2);
            if (!asked.length && !collectors.length) offerFinish("Finish");
            relabel();
          },
          onward: () => quietFocus(button(own, last ? "Back to the map" : "Next", "go", next)),
        }, true);
        mine = keys;
        leave = () => { if (keys === mine) keys = before; };
        about.scrollIntoView({ block: "nearest" });
      };
      let leave = () => {};
      const close = () => {
        const b = open;
        if (!b) return;
        b.click();
        quietFocus(b);
        bring(null);
        current = null;
      };
      // What the panel says about one box of an exam map.
      const facts = (id, n, b) => {
        about.innerHTML = "<b>" + fmt(n.label) + "</b>";
        const line = standing(n);
        if (line) el(about, "p", "meta", line);
        for (const text of [n.other, n.note, ...n.facts]) if (text) el(about, "p", "", fmt(text));
        if (n.where) el(about, "p", "meta", "In your notes: " + fmt(n.where));
        // A link without words is only the line already on the map.
        for (const e of every) if (str(e.label) && (str(e.from) === id || str(e.to) === id)) el(about, "p", "meta", fmt(nodes.get(str(e.from)).label) + " " + fmt(e.label) + " " + fmt(nodes.get(str(e.to)).label));
        if (!n.quiz.length) return;
        const over = n.quiz.every((item) => item.done);
        // A second run is new answers beside the first ones; what the box says is the latest run.
        button(el(about, "div", "bar"), over ? "Quiz me again" : "Quiz me on this", over ? "" : "go", () => {
          if (over) {
            for (const item of n.quiz) $assign(item, { done: false, tried: 0, part: null });
            n.marks = [];
            label(b, n);
          }
          quiz(id, n, b);
        });
      };
      for (const [id, n] of nodes) {
        const b = button(holder, "", "node" + (id === main ? " main" : "") + (exam && isSolid(n) ? " solid" : ""), () => {
          leave();
          if (open) $attr(open, $PRESSED, "false");
          open = open === b ? null : b;
          about.hidden = !open;
          bring(openId());
          if (!open) return;
          $attr(b, $PRESSED, "true");
          if (exam) {
            facts(id, n, b);
            about.className = "about in";
            about.scrollIntoView({ block: "nearest" });
            return;
          }
          const links = every.filter((e) => str(e.from) === id || str(e.to) === id)
            .map((e) => "<p class=meta>" + fmt(nodes.get(str(e.from)).label) + " " + fmt(e.label || "leads to") + " " + fmt(nodes.get(str(e.to)).label) + "</p>").join("");
          about.innerHTML = "<b>" + fmt(n.label) + "</b><p>" + fmt(n.note) + "</p>" + links;
          about.className = "about in";
        });
        label(b, n);
        b.dataset.id = id;
        $attr(b, $PRESSED, "false");
        b.onpointerenter = b.onfocus = () => bring(id);
        b.onpointerleave = b.onblur = () => bring(openId());
        at[id] = b;
      }
      const words = edges.map((e) => (str(e.label) ? el(holder, "span", "edge", fmt(e.label)) : null));
      let laid = 0;
      // The tree: topics side by side when each column is wide enough to read, else one indented list.
      // The narrowest a box can be with every word whole.
      const least = (b) => {
        $assign(b.style, { width: "min-content", minWidth: "0", maxWidth: "none" });
        const w = b.offsetWidth + 1; // offsetWidth rounds a fraction of a pixel away
        b.style.width = "";
        return w;
      };
      // Every box with how deep it hangs under this one.
      const hung = (id, d) => [[id, d], ...kids(id).flatMap((kid) => hung(kid, d + 1))];
      const columns_ = (width) => {
        const gap = 12, topics_ = tree ? kids(main) : [];
        const tops_ = tree ? [main] : [...under_].filter(([, e]) => !e).map(([id]) => id);
        // With further links every column keeps a free lane at its right.
        const size = (width - gap * (topics_.length - (extra.length ? 0 : 1))) / topics_.length;
        const side = tree && size >= 130 && topics_.every((id) => hung(id, 0).every(([box, d]) => least(at[box]) <= size - d * 16));
        // In one long list the indent gets smaller before a word would have to break.
        const step = side ? 16 : $max(6, $min(width < 300 ? 10 : 16, ...tops_.flatMap((id) => hung(id, 0)).filter(([, d]) => d).map(([box, d]) => $floor((width - least(at[box])) / d))));
        const mine = {}, paths = $map(), column = {};
        const set = (id, x, y, w) => {
          const word = words[edges.indexOf(under_.get(id))];
          if (word) {
            word.hidden = false;
            $assign(word.style, { left: x + "px", top: y + "px", width: w + "px", maxWidth: w + "px" });
            y += word.offsetHeight + 2;
          }
          const b = at[id];
          $assign(b.style, { width: w ? w + "px" : "", minWidth: "0", maxWidth: (w || width) + "px" });
          const own = w || b.offsetWidth, left = w ? x : (width - own) / 2;
          b.style.left = left + "px";
          b.style.top = y + "px";
          return (mine[id] = { x: left, y, w: own, h: b.offsetHeight });
        };
        // A box and everything under it; returns where the next one may start.
        const stack = (id, x, y, w, col) => {
          const box = set(id, x, y, w);
          column[id] = col;
          let next = box.y + box.h;
          for (const kid of kids(id)) {
            next = stack(kid, x + step, next + 8, w - step, col);
            const to = mine[kid], mid = to.y + to.h / 2;
            paths.set(under_.get(kid), [[x + step / 2, box.y + box.h], [x + step / 2, mid], [to.x, mid]]);
          }
          return next;
        };
        let height = 0;
        if (!side) {
          for (const id of tops_) height = stack(id, 0, height ? height + 8 : 0, width, 0);
          // In one long list a further link is said in words.
          for (const e of extra) if (words[edges.indexOf(e)]) words[edges.indexOf(e)].hidden = true;
        } else {
          const root = set(main, 0, 0, 0), bus = root.y + root.h + 14, middle = root.x + root.w / 2;
          $each(topics_, (id, i) => {
            height = $max(height, stack(id, i * (size + gap), bus + 16, size, i));
            const to = mine[id], x = to.x + to.w / 2;
            paths.set(under_.get(id), [[middle, root.y + root.h], [middle, bus], [x, bus], [x, to.y]]);
          });
        }
        cross.innerHTML = side ? "" : extra.map((e) => "<p>" + fmt(nodes.get(str(e.from)).label) + ", " + (str(e.label) ? fmt(e.label) : "links to") + ": " + fmt(nodes.get(str(e.to)).label) + "</p>").join("");
        // Further links run down the free lanes and along under all the columns, each at its own height.
        const tips = $map();
        if (side && extra.length) {
          const floor = height, ends = {};
          $each(extra, (e, n_) => {
            const channel = floor + 18 + n_ * 24;
            const leg = (id) => {
              const b = mine[id], used = (ends[id] = (ends[id] || 0) + 1) - 1;
              // The lowest box of a column is reached from below; any other from its side, by the lane.
              const lowest = id !== main && !$pairs(mine).some(([o, r]) => o !== id && column[o] === column[id] && r.y > b.y);
              if (lowest) { const x = b.x + b.w / 2 + used * 12; return [[x, b.y + b.h], [x, channel]]; }
              const lane = b.x + b.w + 3 + (n_ % 3) * 3, y = b.y + b.h / 2 + used * 6;
              return [[b.x + b.w, y], [lane, y], [lane, channel]];
            };
            const a = leg(str(e.from)), b = leg(str(e.to)).reverse();
            paths.set(e, [...a, ...b]);
            const [x, y] = b[b.length - 1], up_ = $abs(x - b[b.length - 2][0]) < 0.5;
            tips.set(e, up_ ? "M" + (x - 4) + " " + (y + 7) + "L" + x + " " + y + "L" + (x + 4) + " " + (y + 7) + "Z" : "M" + (x + 7) + " " + (y - 4) + "L" + x + " " + y + "L" + (x + 7) + " " + (y + 4) + "Z");
            const word = words[edges.indexOf(e)];
            if (word) {
              word.hidden = false;
              const from = a[a.length - 1][0], to = b[0][0];
              $assign(word.style, { width: "", maxWidth: $max(96, $abs(to - from) - 16) + "px" });
              word.style.left = $max(0, $min(width - word.offsetWidth, (from + to - word.offsetWidth) / 2)) + "px";
              word.style.top = channel - word.offsetHeight / 2 + "px";
            }
            height = channel + 12;
          });
        }
        $attr(lines, "width", width);
        $attr(lines, "height", height);
        holder.style.height = height + 2 + "px"; // room for the thicker edge of an open box
        lines.innerHTML = edges.map((e) => {
          const p = paths.get(e);
          return "<g>" + (p ? '<path data-from="' + esc(str(e.from)) + '" data-to="' + esc(str(e.to)) + '" d="' + rounded(p) + '"/>' : "") + (tips.has(e) ? '<path class="tip" d="' + tips.get(e) + '"/>' : "") + "</g>";
        }).join("");
        linked = edges.map((e, i) => ({ e, parts: [lines.children[i], words[i]].filter($yes) }));
        bring(openId());
      };
      const connect = () => {
        const width = $min(holder.clientWidth, $floor($rect(holder).width)); // clientWidth rounds a fraction up
        if (!width || width === laid) return;
        laid = width;
        if (tree) return columns_(width);
        const narrow = width < 420;
        wipe(cross);
        for (const w of words) if (w) $assign(w, { hidden: false }).style.width = "";
        const down = edges.filter((e) => !up.has(e));
        // One child, one parent: that pair is drawn in one column.
        const straight = (e) => !up.has(e) && down.filter((o) => str(o.from) === str(e.from)).length === 1 && down.filter((o) => str(o.to) === str(e.to)).length === 1;
        const links = edges.map((e, i) => ({ from: str(e.from), to: str(e.to), up: up.has(e), straight: straight(e), label: words[i], i }));
        const degree = (id) => $max(links.filter((l) => (l.up ? l.to : l.from) === id).length, links.filter((l) => (l.up ? l.from : l.to) === id).length);
        // Measured as they will be drawn: words wrap, and nothing is ever made smaller.
        const many = nodes.size > 1 ? (narrow ? 142 : 170) : width;
        // A map that cannot fit with its words whole becomes one list, its further links said in words.
        const listed = () => {
          for (const id of [start_, ...nodes.keys()]) if (!under_.has(id)) {
            under_.set(id, null);
            for (let grew = true; grew; ) {
              grew = false;
              for (const e of edges) if (under_.has(str(e.from)) && !under_.has(str(e.to))) { under_.set(str(e.to), e); grew = true; }
            }
          }
          extra = edges.filter((e) => under_.get(str(e.to)) !== e);
          columns_(width);
        };
        // A box is as wide as its longest word needs, so no word breaks.
        const whole = $map([...nodes.keys()].map((id) => [id, $min(width, least(at[id]))]));
        for (const [id] of nodes) {
          at[id].style.maxWidth = $max(many, whole.get(id), 24 + 14 * (degree(id) - 1)) + "px";
          at[id].style.minWidth = $min(width, $max(narrow ? 72 : 96, 24 + 14 * (degree(id) - 1))) + "px";
        }
        for (const w of words) if (w) w.style.maxWidth = (narrow ? 100 : 112) + "px";
        const measure = (node) => ({ w: $Math.ceil(node.offsetWidth), h: $Math.ceil(node.offsetHeight) });
        const ids = [...nodes.keys()];
        const graph = layered(ids, links, (id) => measure(at[id]), (l) => measure(l.label), width);
        // A map with more lanes than the card is wide scrolls sideways; its words stay full size.
        const wide = $max(width, ...graph.ranks.map(room));
        if (wide > width) return listed();
        const out = placed(graph, wide);
        $attr(lines, "width", out.width);
        $attr(lines, "height", out.height);
        holder.style.height = out.height + "px";
        for (const [id, n] of graph.at) {
          at[id].style.left = n.x - n.w / 2 + "px";
          at[id].style.top = n.y + "px";
        }
        for (const rank of graph.ranks) for (const n of rank) if (n.link) {
          n.link.label.style.left = n.x - n.w / 2 + "px";
          n.link.label.style.top = n.y + "px";
        }
        let svg = "";
        linked = links.map((l, i) => {
          const p = out.points[i], tip = l.up ? p[0] : p[p.length - 1], by = l.up ? 7 : -7;
          svg += '<g><path data-from="' + esc(l.from) + '" data-to="' + esc(l.to) + '" data-end="' + $round(tip[0]) + "," + $round(tip[1]) + '" d="' + rounded(p) + '"/><path class="tip" d="M' + (tip[0] - 4) + " " + (tip[1] + by) + "L" + tip[0] + " " + tip[1] + "L" + (tip[0] + 4) + " " + (tip[1] + by) + 'Z"/></g>';
          return { e: edges[l.i] };
        });
        lines.innerHTML = svg;
        $each(linked, (d, i) => (d.parts = [lines.children[i], words[i]].filter($yes)));
        bring(openId());
      };
      $push(sizeWatchers, connect);
      connect();
    };
    if (data.map) safe(drawMap, data.map, el(top, "div", "part"), [data.topic]);

    // ---------- graphs, drawn from formulas so a curve is never placed by hand
    // Lines differ by dash as well as colour, and carry their name.
    const DASHES = [["acc", ""], ["ink", ""], ["mu", "8 5"], ["acc", "2 4"], ["ink", "12 4 2 4"]];
    // A formula is a function, a number, or text such as "100 - x^2 + d" using slider ids and Math names.
    const formula = (f, args) => {
      if ($isFn(f)) return f;
      if ($isNum(f)) return () => f;
      const text = $trim(str(f));
      if (!text) return null;
      try {
        if (/=>|^function\b/.test(text)) return new Function("return (" + text + "\n)")();
        // JavaScript refuses -x^2 as written; it means -(x^2).
        const math = text.replace(/^\s*y\s*=/, "").replace(/\^/g, "**").replace(/(^|[(,*/+=-]\s*)-\s*([\w.]+|\([^()]*\))\s*\*\*\s*(\([^()]*\)|[\w.]+)/g, "$1-($2**$3)");
        return new Function(...args, "with(Math){with({pi:PI,e:E,ln:log}){with(v){return (" + math + "\n)}}}");
      } catch (error) { $warn(error); return null; }
    };
    const valueOf = (fn, ...args) => {
      try { const y = fn(...args); return y !== null && y !== "" && $finite(+(y)) ? +(y) : NaN; } catch (error) { return NaN; }
    };
    const short = (n) => $String(+(n.toPrecision(4)));
    const ticks = (lo, hi, count) => {
      const rough = (hi - lo) / count, size = 10 ** $floor($Math.log10(rough)), step = [1, 2, 2.5, 5, 10].map((m) => m * size).find((t) => t >= rough);
      const out = [];
      for (let t = $Math.ceil(lo / step) * step; t <= hi + step / 1e6 && out.length < 20; t += step) $push(out, +(t.toFixed(10)));
      return out;
    };
    const MEETING = /equilibri|intersect|\bcross(es|ing)?\b|\bmeet(s|ing)?\b|break[\s-]?even/i;
    // A formula of the sliders alone may be written (v) or, like a line, (x, v). One that cannot do without x has no row here.
    const NEEDS_X = {};
    const ofSliders = (f) => {
      const fn = formula(f, ["v"]);
      if (!fn) return null;
      const two = fn.length === 2, namesX = /^[^=>{]*\bx\b/.test($isFn(f) || /=>|function/.test(str(f)) ? $String(fn) : "") || (!/=>|function/.test($String(f)) && /\bx\b/.test(str(f)));
      return (v) => {
        let used = false, out, failed = false;
        const x = { valueOf: () => ((used = true), NaN), toString: () => ((used = true), "") };
        try { out = two ? fn(x, v) : fn(v); } catch (error) { failed = true; }
        const bad = failed || (!$isText(out) && ![].concat(out).every((n) => n !== x && $finite(+(n))));
        return used || (bad && !two && namesX) || [].concat(out).includes(x) ? NEEDS_X : out;
      };
    };
    const drawGraph = (spec, part) => {
      const box = el(part, "div", "graph");
      const xName = str(spec.x) || "x", yName = str(spec.y) || "y";
      const sliders = list(spec.sliders).filter((c) => c && c.id != null).map((c) => {
        const min = +(c.min) || 0, max = +(c.max) > min ? +(c.max) : min + 10;
        const value = $max(min, $min(max, $finite(+(c.value)) ? +(c.value) : min));
        return { id: str(c.id), label: str(c.label) || str(c.id), unit: str(c.unit), min, max, value, step: +(c.step) > 0 ? +(c.step) : (max - min) / 100 };
      });
      const v = {};
      $each(sliders, (c) => (v[c.id] = c.value));
      const lines = list(spec.lines).map((l) => ({ label: str(l && l.label), f: formula(l && l.f !== undefined ? l.f : l, ["x", "v"]) })).filter((l) => l.f);
      const range = list(spec.range).map(Number);
      const [x0, x1] = range[1] > range[0] ? range : [0, 10];
      let y0 = range[2], y1 = range[3];
      if (!(y1 > y0)) {
        // Worked out once, over the sliders' whole travel, so the axes hold still while they move.
        const at = (pick) => Object.fromEntries(sliders.map((c, i) => [c.id, pick(c, i)]));
        const sets = [at((c) => c.value), at((c) => c.min), at((c) => c.max), ...sliders.flatMap((s, j) => [at((c, i) => (i === j ? c.min : c.value)), at((c, i) => (i === j ? c.max : c.value))])];
        const all = [];
        for (const set of sets) for (const l of lines) for (let i = 0; i <= 100; i++) { const y = valueOf(l.f, x0 + ((x1 - x0) * i) / 100, set); if (!Number.isNaN(y)) $push(all, y); }
        all.sort((a, b) => a - b);
        const q = (p) => all[$round(p * (all.length - 1))] || 0;
        // A few huge values near a jump must not flatten everything else.
        let lo = q(0), hi = q(1);
        if (hi - lo > 4 * (q(0.95) - q(0.05))) { lo = q(0.05); hi = q(0.95); }
        if (!(hi > lo)) { lo -= 1; hi += 1; }
        if (lo > 0 && lo < (hi - lo) / 2) lo = 0;
        const pad = (hi - lo) * 0.08;
        y0 = lo === 0 ? 0 : lo - pad;
        y1 = hi + pad;
      }
      const span = y1 - y0;
      el(box, "p", "meta", fmt(yName));
      const plot = el(box, "div", "plot");
      el(box, "p", "meta xname", fmt(xName));
      const legend = el(box, "div", "legend meta"), read = el(box, "div", "read");
      const points = list(spec.points).map((p) => ({ label: str(p && p.label), at: p && ($isList(p.at) ? () => p.at : ofSliders(p.at)) })).filter((p) => p.at);
      const values = list(spec.values).map((r) => ({ label: str(r && r.label), f: r && ofSliders(r.f) })).filter((r) => r.f);
      const note = $isFn(spec.note) ? ofSliders(spec.note) : () => spec.note;
      const clip = "g" + $Math.random().toString(36).slice(2);
      const render = () => {
        const width = plot.clientWidth;
        if (!width) return;
        const height = $round($max(230, $min(360, width * 0.62)));
        const yt = ticks(y0, y1, 5), xt = ticks(x0, x1, width < 460 ? 5 : 8);
        const left = 10 + 7 * $max(...yt.map((t) => short(t).length), 2), right = 14, top = 10, bottom = 22;
        const w = width - left - right, h = height - top - bottom;
        const px = (x) => left + ((x - x0) / (x1 - x0)) * w;
        const py = (y) => top + h - (($max(y0 - span * 4, $min(y1 + span * 4, y)) - y0) / span) * h;
        const xy = (x, y) => px(x).toFixed(1) + " " + py(y).toFixed(1);
        const seen = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
        const n = $max(200, $round(w));
        // Runs of points; a run ends where the formula has no value or jumps.
        const trace = (f, from, to) => {
          const runs = [[]];
          let last = null;
          for (let i = 0; i <= n; i++) {
            const x = from + ((to - from) * i) / n, y = valueOf(f, x, v);
            if (Number.isNaN(y)) { $push(runs, []); last = null; continue; }
            if (last && $abs(y - last[1]) > span / 4) {
              let [a, ya, b, yb] = [last[0], last[1], x, y];
              for (let k = 0; k < 20; k++) {
                const m = (a + b) / 2, ym = valueOf(f, m, v);
                if (Number.isNaN(ym)) { yb = Infinity; break; }
                if ($abs(ym - ya) > $abs(yb - ym)) { b = m; yb = ym; } else { a = m; ya = ym; }
              }
              if ($abs(yb - ya) > span / 4) $push(runs, []);
            }
            runs[runs.length - 1].push((last = [x, y]));
          }
          return runs.filter((r) => r.length > 1);
        };
        const path = (run) => "M" + run.map((p) => xy(p[0], p[1])).join("L");
        const traces = lines.map((l) => trace(l.f, x0, x1));
        const stroke = (i, width_) => 'style="fill:none;stroke:var(--ap-' + DASHES[i % DASHES.length][0] + ');stroke-width:' + width_ + '" stroke-dasharray="' + DASHES[i % DASHES.length][1] + '"';
        const word = (x, y, anchor, t, tick) => '<text' + (tick ? ' class="tick"' : "") + ' x="' + x + '" y="' + y + '" text-anchor="' + anchor + '" style="fill:var(--ap-mu);font-size:11px">' + short(t) + "</text>";
        let grid = "";
        for (const t of yt) grid += '<path d="M' + left + " " + py(t) + "h" + w + '" style="stroke:var(--ap-line)"/>' + word(left - 6, py(t) + 4, "end", t, 1);
        for (const t of xt) grid += '<path d="M' + px(t) + " " + top + "v" + h + '" style="stroke:var(--ap-line);opacity:.5"/>' + word(px(t), height - 6, "middle", t, 1);
        let shade = "";
        const area = spec.area;
        if (area && lines.length) {
          const i = $max(0, lines.findIndex((l) => l.label === str(area.under)));
          const end = (side, or) => { const f = ofSliders(side), got = f ? valueOf(f, v) : NaN; return Number.isNaN(got) ? or : $max(x0, $min(x1, got)); };
          const a = end(area.from, x0), b = end(area.to, x1), base = $max(y0, $min(y1, 0));
          for (const run of trace(lines[i].f, $min(a, b), $max(a, b))) shade += '<path d="' + path(run) + "L" + xy(run[run.length - 1][0], base) + "L" + xy(run[0][0], base) + 'Z" style="fill:var(--ap-acc);opacity:.18"/>';
        }
        const curves = traces.map((runs, i) => '<path class="ln" d="' + runs.map(path).join("") + '" ' + stroke(i, 2.25) + "/>").join("");
        const dots = [], says = [];
        const pair = list(spec.cross).map((name) => lines.find((l) => l.label === str(name))).filter($yes);
        if (spec.cross && pair.length === 2) {
          const gap = (x) => valueOf(pair[0].f, x, v) - valueOf(pair[1].f, x, v);
          const found = [];
          let a = x0, da = gap(x0);
          for (let i = 1; i <= n && found.length < 3; i++) {
            const b = x0 + ((x1 - x0) * i) / n, db = gap(b);
            if ((da < 0 && db >= 0) || (da > 0 && db <= 0)) {
              let lo = a, hi = b;
              for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (gap(m) * da > 0) lo = m; else hi = m; }
              const x = hi, y = valueOf(pair[0].f, x, v);
              if ($abs(gap(x)) < span / 50 && seen(x, y)) $push(found, [x, y]);
            }
            a = b;
            da = db;
          }
          for (const [x, y] of found) { $push(dots, { x, y }); $push(says, fmt(pair[0].label) + " meets " + fmt(pair[1].label) + " at " + fmt(xName) + " " + short($abs(x) < (x1 - x0) / 1e6 ? 0 : x) + ", " + fmt(yName) + " " + short($abs(y) < span / 1e6 ? 0 : y)); }
          if (!found.length) $push(says, fmt(pair[0].label) + " and " + fmt(pair[1].label) + " do not meet in this range");
        }
        const crossed = dots.length;
        for (const p of points) {
          // The card finds the crossing itself; a hand-placed point for it would sit beside the true one, so only its name is kept.
          if (spec.cross && pair.length === 2 && MEETING.test(p.label)) {
            const dot = dots.slice(0, crossed).find((d) => !d.label);
            if (dot) dot.label = p.label;
            continue;
          }
          let at = null;
          try { at = p.at(v); } catch (error) { /* left out below */ }
          if (at === NEEDS_X) continue;
          const x = +(at && at[0]), y = +(at && at[1]);
          if (seen(x, y)) $push(dots, { x, y, label: p.label });
          else if (p.label) $push(says, fmt(p.label) + ": outside the graph");
        }
        plot.innerHTML = '<svg width="' + width + '" height="' + height + '" role="img" aria-label="' + esc(spoken(yName + " against " + xName + ": " + lines.map((l) => l.label).join(", "))) + '">' +
          '<clipPath id="' + clip + '"><rect x="' + left + '" y="' + top + '" width="' + w + '" height="' + h + '"/></clipPath>' + grid +
          '<path d="M' + left + " " + top + "v" + h + "h" + w + '" style="fill:none;stroke:var(--ap-mu)"/><g clip-path="url(#' + clip + ')">' + shade + curves + "</g>" +
          dots.map((d) => '<circle cx="' + px(d.x) + '" cy="' + py(d.y) + '" r="4.5" style="fill:var(--ap-ink);stroke:var(--ap-bg);stroke-width:2"/>').join("") + "</svg>";
        // Names go on their line where nothing else is; one with no free place is listed under the graph.
        const taken = dots.map((d) => [px(d.x) - 6, py(d.y) - 6, px(d.x) + 6, py(d.y) + 6]);
        const linked = traces.map((runs) => runs.flat().filter((p) => seen(p[0], p[1])).map((p) => [px(p[0]), py(p[1])]));
        const place = (text, spots, own) => {
          const tag = el(plot, "span", "gl", fmt(text)), tw = tag.offsetWidth, th = tag.offsetHeight;
          // A spot is a point and a side: the name sits clear above or below it. First clear of every line, then over its own line only, so a name never sits on another line unless nothing else is free.
          for (const clear of [2, 1, 0]) for (const [cx, at, side] of spots) {
            const cy = at + side * (th / 2 + 5);
            const l = $max(left + 1, $min(width - tw - 1, cx - tw / 2)), t = $max(0, $min(height - bottom - th, cy - th / 2));
            const hits = (o) => l < o[2] && o[0] < l + tw && t < o[3] && o[1] < t + th;
            if (taken.some(hits) || (linked.some((pts, i) => clear > (i === own ? 1 : 0) && pts.some(([x, y]) => hits([x - 2, y - 2, x + 2, y + 2]))))) continue;
            tag.style.left = l + "px";
            tag.style.top = t + "px";
            $push(taken, [l, t, l + tw, t + th]);
            return true;
          }
          tag.remove();
          return false;
        };
        wipe(legend);
        const listed = (i, text) => el(legend, "p", "", '<svg width="28" height="8" aria-hidden="true"><path d="M0 4h28" ' + stroke(i, 2.25) + "/></svg> " + fmt(text));
        for (const d of dots) if (d.label && !place(d.label, [[px(d.x), py(d.y), -1], [px(d.x), py(d.y), 1], [px(d.x) + 70, py(d.y), 0], [px(d.x) - 70, py(d.y), 0], [px(d.x) + 60, py(d.y), 1]])) $push(says, fmt(d.label) + " at " + short(d.x) + ", " + short(d.y));
        $each(lines, (l, i) => {
          const pts = linked[i];
          if (!l.label) return;
          const spots = [0.96, 0.84, 0.7, 0.56, 0.42, 0.28, 0.14, 0.03].flatMap((f) => { const p = pts[$round(f * (pts.length - 1))]; return p ? [[p[0], p[1], -1], [p[0], p[1], 1]] : []; });
          if (!place(l.label, spots, i)) listed(i, pts.length ? l.label : l.label + ": outside the graph");
        });
        for (const r of values) { if (r.f(v) === NEEDS_X) continue; const y = valueOf(r.f, v); $push(says, fmt(r.label) + ": " + (Number.isNaN(y) ? "no value" : short(y))); }
        safe(() => { const got = note(v), t = got === NEEDS_X ? "" : str(got); if (t) $push(says, fmt(t)); });
        read.innerHTML = says.map((t) => "<p>" + t + "</p>").join("");
      };
      if (!lines.length || !lines.some((l) => { for (let i = 0; i <= 50; i++) if (!Number.isNaN(valueOf(l.f, x0 + ((x1 - x0) * i) / 50, v))) return true; return false; })) {
        wipe(box);
        el(box, "p", "note", "This graph could not be drawn.");
        return;
      }
      const inputs = sliders.map((c) => {
        const row = el(box, "div", "ctl", "<span>" + fmt(c.label) + "</span><b></b>");
        const input = el(box, "input");
        input.type = "range";
        input.min = c.min;
        input.max = c.max;
        input.step = c.step;
        input.value = c.value;
        $attr(input, $LABEL, spoken(c.label));
        const show_ = () => ($say(row.lastChild, short(v[c.id]) + (c.unit ? " " + c.unit : "")));
        input.oninput = () => { v[c.id] = +(input.value); show_(); render(); };
        show_();
        return () => { input.value = c.value; v[c.id] = c.value; show_(); };
      });
      if (inputs.length) button(box, "Reset", "", () => { $each(inputs, (reset) => reset()); render(); });
      $push(sizeWatchers, render);
      render();
    };

    if (data.graph) safe(drawGraph, data.graph, el(top, "div", "part"));

    // ---------- crossword
    if (data.unread) el(top, "p", "meta", data.unread + (data.unread > 1 ? " items" : " item") + " could not be read.");
    let items = prepare(data);
    try { for (const c of JSON.stringify(data)) sig = (sig * 31 + c.charCodeAt(0)) | 0; } catch {}
    // Closed while going over some of the cards: those are the ones it opens with.
    const kept = memory()["aptoQuiz_" + sig];
    only ||= kept?.only;
    items = items.filter((item, i) => (item.no = i, !only || only.includes(i)));
    // A set of flashcards and nothing else has the frame of its own: a count, a line a card, the card.
    flash = !!items.length && items.every((item) => item.kind === "flip") && !data.words && !data.map && !data.graph && !data.draw && !data.unread;
    $flip(root, "fs", flash);
    // A words item is a question of its own, though its words are scored one by one.
    const asked = items.filter((item) => item.kind !== "look" || item.words);
    // A card with no topic of its own takes its first item's, or the list's or essay's.
    about ||= items.map((i) => clean(i.topic) || (i.kind === "mnemonic" ? clean(i.q) : "")).find($yes) || clean((data.grade || data.items?.[0]?.grade)?.question);
    safe(nameItems, asked, about, items);
    const drawWords = (source, part, inline) => {
      const rows = readWords(source);
      if (!rows.length) return;
      const grid_ = lay(rows, $max(8, $min(18, $floor((part.clientWidth || 700) / 30))));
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
      if (room >= 620 && grid_.placed.length) grid.style.width = $min(cols * 36, $max(cols * 28, room - 260)) + "px";
      const inputs = {};
      let way = 0, tapped = null;
      const typed = (w) => w.at.map((i) => $letters(i.value)).join("");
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
        $attr(input, $LABEL, "row " + (r - minRow + 1) + " column " + (c - minCol + 1));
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
          if (arrow >= 0) { $stop(e); step(r, c, arrow >> 1, (arrow % 2) * 2 - 1); }
          else if (e.key === "Backspace" && !input.value) {
            $stop(e);
            const back = step(r, c, way, -1);
            if (back) { back.value = ""; count(); }
          }
        };
      }
      for (const w of grid_.placed) {
        const first = inputs[[w.r, w.c]].parentNode;
        if (!$one(first, "small")) el(first, "small", "", $String(w.n));
        w.at = [...w.a].map((l, i) => inputs[[w.r + w.d * i, w.c + (1 - w.d) * i]]);
      }
      const clue = (w) => fmt(w.clue) + ' <span class="tag">(' + [...w.a].length + ")</span>";
      // A clue picks its word: typing starts at its first empty square and runs the clue's way.
      const written = (w, html) => {
        const line = el(clues, "p", "", html);
        const pick = () => {
          const to = w.at.find((i) => !i.value) || w.at[0];
          way = w.d || 0;
          tapped = to;
          to.focus();
          to.select();
        };
        line.tabIndex = 0;
        line.onclick = pick;
        line.onkeydown = (e) => {
          if (e.key !== "Enter" && e.key !== " ") return;
          $stop(e);
          e.stopPropagation();
          pick();
        };
      };
      ["Across", "Down"].forEach((name, d) => {
        const some = grid_.placed.filter((w) => w.d === d);
        if (!some.length) return;
        el(clues, "div", "lab", name);
        for (const w of some) written(w, "<b>" + w.n + ".</b> " + clue(w));
      });
      // Words that could not cross stay playable as a clue and a box.
      if (grid_.loose.length) el(clues, "div", "lab", grid_.placed.length ? "Also" : "Words");
      for (const w of grid_.loose) {
        written(w, clue(w));
        const input = el(clues, "input");
        input.dataset.a = w.a;
        $attr(input, $LABEL, "answer");
        input.oninput = () => { input.className = ""; count(); };
        w.at = [input];
      }
      // With questions below, the grid keeps its own row; alone, one row holds Check answers and Finish.
      button(inline || items.length ? el(part, "div", "bar") : act, "Check answers", "", () => {
        for (const i of $all(box, "input")) i.className = !i.value ? "" : $capitals(i.value) === i.dataset.a ? "ok" : "no";
      });
      // An unfinished word is never saved as missed, and still counts in the total.
      $push(collectors, () => all.map((w) => [w.topic, full(w) ? typed(w) === w.a : null]));
      offerFinish("Finish", inline || items.length ? "" : "go");
    };
    if (data.words) safe(drawWords, data, el(top, "div", "part"));

    // ---------- questions and cards, one at a time
    let at = 0, held = null, toEnd = null, pressed = null;
    // An item's own picture is built once, where it is first shown, and moved from there.
    const pictureOf = (item, slot) => {
      if (item.part) { $add(slot, item.part); return; }
      item.part = el(slot, "div", "part");
      const picture = item.svg && safeSvg(item.svg);
      if (picture) {
        const pic = el(item.part, "div", "pic");
        $add(pic, picture);
        styled.within(pic);
      }
      if (item.draw) freeDraw(item.draw, el(item.part, "div", "draw"));
      if (item.map) safe(drawMap, item.map, el(item.part, "div"), [item.topic, data.topic]);
      if (item.graph) safe(drawGraph, item.graph, el(item.part, "div"));
      if (item.words) safe(drawWords, { words: item.words, topic: data.topic, items: data.items }, el(item.part, "div"), true);
    };
    // A field to type in, with its Check beside it; Enter checks too.
    const askLine = (parent, label_, check) => {
      const row = el(parent, "div", "ask"), input = el(row, "input");
      input.autocomplete = "off";
      input.spellcheck = false;
      $attr(input, $LABEL, input.placeholder = spoken(unmark(label_)));
      const go = () => { if ($trim(input.value)) check(input.value); };
      button(row, "Check", "go", go);
      input.onkeydown = (e) => { if (e.key === "Enter") { $stop(e); go(); } };
      return { row, input };
    };

    // Learn the list, recall it with the letters, then from a blank list. A dropped name comes back until it is typed.
    // The first checked answer of each name is kept, with letters or without.
    const recall = (item, ui) => {
      const { box, act, onward } = ui, names = item.names, n = names.length;
      const at_ = el(box, "div", "mnem");
      let [stage = "learn", queue = [], k = 0, first = {}, got = {}, dropped = {}, scored = false] = item.rc || [], shown = false, missed = false, msg = "", finished = false;
      const kept_ = item.tried || (item.tried = {});
      const checked = (i, ok) => { if (i in kept_) return; kept_[i] = ok; ui.said?.(i, ok); };
      const start = (next) => { stage = next; queue = names.map((x, i) => i); k = 0; first = {}; got = {}; shown = missed = false; msg = ""; draw(true); };
      const table = (cell, now) => {
        const list_ = el(at_, "ol", item.hints ? "mn words" : "mn");
        list_.style.gridTemplateRows = "repeat(" + $Math.ceil(n / 2) + ",auto)";
        $each(names, (x, i) => el(list_, "li", i === now ? "now" : "", "<b>" + cell(i)[0] + "</b><span>" + cell(i)[1] + "</span>"));
      };
      const lead = (i) => (item.letters ? esc(item.letters[i]) : i + 1);
      const full = (marked) => table((i) => [lead(i), fmt(names[i][0]) + (item.notes[i] ? " <small>" + fmt(item.notes[i]) + "</small>" : "") + (marked.includes(i) ? " <small>dropped</small>" : "")]);
      const tally = (d, how) => n - d.length + " of " + n + " first try, " + how;
      const advance = () => {
        const i = queue[k];
        checked(i, !missed);
        if (!(i in first)) first[i] = true;
        if (missed) { $push(queue, i); delete got[i]; }
        k++;
        shown = missed = false;
        if (k < queue.length) return;
        dropped[stage] = names.map((x, j) => j).filter((j) => !first[j]);
        msg = "";
        const blank = stage === "blank";
        stage = blank ? "end" : "mid";
        if (blank && !scored) {
          scored = true;
          ui.pairs(names.map((x, j) => kept_[j]));
          finished = true;
        }
      };
      const draw = (focus) => {
        item.rc = [stage, queue, k, first, got, dropped, scored];
        ui.keep();
        wipe(at_);
        const meta = (t) => el(at_, "p", "meta", t);
        if (stage === "learn") {
          if (item.device) el(at_, "p", "device", fmt(item.device));
          if (item.device && item.letters) meta("Each first letter is one name.");
          full([]);
          button(el(at_, "div", "bar"), "Hide the names and recall", "go", () => start(item.letters ? "letters" : "blank"));
        } else if (stage === "mid") {
          meta("With letters");
          el(at_, "h3", "", tally(dropped.letters, "with letters"));
          el(at_, "p", "", (dropped.letters.length ? "The dropped ones are marked." : "Nothing dropped.") + " Next, no letters.");
          button(el(at_, "div", "bar"), "Recall from a blank list", "go", () => start("blank"));
          full(dropped.letters);
        } else if (stage === "end") {
          const b = dropped.blank;
          el(at_, "h3", "", tally(b, "from a blank list"));
          if (dropped.letters) el(at_, "p", "meta", tally(dropped.letters, "with letters") + ".");
          el(at_, "p", "", b.length ? "Still to learn: " + b.map((j) => fmt(names[j][0])).join(", ") + "." : "Nothing dropped from the blank list.");
          const bar_ = el(at_, "div", "bar");
          button(bar_, "Recall the blank list again", "", () => start("blank"));
          button(bar_, "Look at the list again", "", () => { stage = "learn"; draw(); });
          full(b);
        } else {
          const cur = queue[k], letters = stage === "letters";
          meta(letters ? "With letters" : "Blank list");
          el(at_, "p", "say", esc(msg || "Type number " + (cur + 1) + " from memory.")).setAttribute("role", "status");
          meta("Now number " + (cur + 1) + (k >= n ? ", one you dropped" : " of " + n) + (letters ? (item.hints ? ", the word is " : ", starts with ") + lead(cur) : ""));
          const line = askLine(at_, "Type the name", (typed) => {
            const how = recalled(names, cur, typed);
            if (how === "exact" || how === "close") {
              got[cur] = true;
              msg = how === "close" ? "Right. It is spelled " + names[cur][0] + "." : "Right.";
              advance();
            } else {
              first[cur] = false;
              missed = true;
              checked(cur, false);
              msg = (how === "other" ? "That one belongs elsewhere in the list." : "Not that one.") + " Try again. It comes back at the end.";
            }
            draw(true);
          });
          button(line.row, shown ? "Carry on" : "Show it", "", () => {
            if (shown) { msg = ""; advance(); } else { shown = missed = true; first[cur] = false; checked(cur, false); msg = "Read it, then carry on. It comes back at the end."; }
            draw(true);
          });
          table((i) => [letters ? lead(i) : i + 1, i === cur ? (shown ? fmt(names[i][0]) + " <small>shown</small>" : "<em>your turn</em>") : got[i] ? fmt(names[i][0]) : ""], cur);
          if (focus) quietFocus(line.input);
        }
        if (finished) { finished = false; wipe(act); onward(); }
      };
      keys = { pick: () => null };
      draw();
    };

    // One step at a time: the first try at each step is the answer apto keeps.
    const work = (item, ui) => {
      const { box, onward } = ui, n = item.list.length;
      $each(item.given, (g) => el(box, "p", "meta", fmt(g)));
      const at_ = el(box, "div", "work");
      let k = item.tried || 0, msg = "", hinted = false, typed_ = "", wrong = 0;
      const value = (step) => {
        const choices = list(step.choices).map(textOf);
        return choices.length ? choices[indexOf(choices, step.answer)] : str(flat(step.answer != null ? step.answer : step.accept)[0]) + (step.unit ? " " + str(step.unit) : "");
      };
      const on = () => { k++; wrong = 0; hinted = item.hinted = false; msg = typed_ = ""; };
      const check = (given, focus) => {
        const step = item.list[k], says = stepSays(step, given, item.about);
        typed_ = str(given);
        if (says === null) msg = "Type a number, such as 2.50.";
        else {
          if (item.tried === k) { item.tried++; ui.step(step, !says); }
          msg = says ? says + " Try again." : "";
          if (says) wrong++;
          else on();
        }
        draw(focus);
      };
      // A Punnett square the steps ask for is not filled in before they are answered.
      const boxes = /punnett|square|box|offspring/i.test([item.q, ...item.list.map((s) => s.ask)].join(" ")) && item.list.some((s) => /^([A-Za-z])\1$/i.test(squash(value(s))));
      const cells = [];
      if (boxes) for (const node of $all(box, "td,svg text")) if (/^\s*([A-Za-z])\1\s*$/i.test(node.textContent)) $push(cells, [node, node.textContent]);
      const draw = (focus) => {
        item.at = k;
        for (const [node, own] of cells) node.textContent = k >= n ? own : "?";
        wipe(at_);
        const done_ = k >= n;
        if (done_ && item.end) el(at_, "p", "q", fmt(item.end));
        if (k) {
          el(at_, "div", "lab", done_ ? "Your working" : "Done so far");
          const rows = el(at_, "div", "list");
          for (const step of item.list.slice(0, k)) el(rows, "div", "", "<span>" + fmt(step.ask) + (step.how ? '<span class="how">' + fmt(step.how) + "</span>" : "") + '</span><span class="val">' + fmt(value(step)) + "</span>");
        }
        if (done_) {
          item.done = true;
          onward();
          return;
        }
        const step = item.list[k], choices = list(step.choices).map(textOf);
        const now = el(at_, "div", "box");
        el(now, "p", "meta", "Step " + (k + 1) + " of " + n + (step.unit && !choices.length ? ", answer in " + fmt(step.unit) : ""));
        el(now, "p", "", "<b>" + fmt(step.ask) + "</b>");
        let line, row;
        if (choices.length) {
          row = el(now, "div", "ask");
          $each(choices, (c, j) => button(row, fmt(c), "", () => check(j, true)));
        } else {
          line = askLine(now, step.unit ? "Number, in " + str(step.unit) : "Your answer", (v) => check(v, true));
          line.input.value = typed_;
          row = line.row;
        }
        // After two wrong tries the step can be filled in; the first try was already counted as missed.
        if (wrong >= 2) button(row, "Show me", "", () => { on(); draw(true); });
        if (step.hint && !hinted) button(row, "Hint", "", () => { typed_ = line ? line.input.value : ""; hinted = item.hinted = true; draw(true); });
        if (msg) el(now, "p", "say", fmt(msg)).setAttribute("role", "status");
        if (hinted) el(now, "p", "hint", "Hint: " + fmt(step.hint));
        if (focus && line) quietFocus(line.input);
      };
      keys = { pick: () => null };
      draw();
    };

    // One question, wherever it stands: ui says where to draw it and what an answer does.
    const ask = (item, ui, moved) => {
      const { box, act, settle, onward, next } = ui, own_ = ui.own;
      current = item;
      const explain = (lead) => {
        if (lead || item.why) el(box, "p", "say in", (lead ? "<b>" + lead + "</b> " : "") + fmt(item.why));
      };
      const hint = () => {
        if (!item.hint) return;
        const b = button(act, "Hint", "", () => { b.remove(); item.hinted = true; el(box, "p", "hint in", fmt(item.hint)); });
      };

      if (item.kind === "look") {
        if (item.q) el(box, "p", "q", fmt(item.q));
        own_();
        const choices = item.choices.length ? el(box, "div", "opts") : null;
        let told = false;
        const tell = () => { if (!told) explain(""); told = true; };
        const picks = item.choices.map((choice, i) => button(choices, '<span class="key">' + letter(i) + '</span><span class="tx">' + fmt(choice) + "</span>", "opt"));
        $each(picks, (b) => { b.onclick = () => { $each(picks, (o) => $attr(o, $PRESSED, $String(o === b))); tell(); }; });
        if (!choices) tell();
        keys = { pick: (n) => picks[n], enter: null };
        if (!item.words) ui.seen();
        onward();
        hint();
        return;
      }

      if (item.kind === "flip") {
        if (item.q) el(box, "p", "q", fmt(item.q));
        own_();
        const { sort, slide, shown } = item, gapped = item.blank && /_{3,}/.test(item.front);
        // A fill-in's blank is a line on the question side and its words on the answer side.
        // They are put in while it is drawn, never into finished HTML: what stands in a label is said in words.
        const front = (...word) => { gap_ = gapped && word; const out = fmt(gapped ? item.front.replace(/(\\_){3,}/g, "___") : item.front); gap_ = null; return out; };
        const div = (text, cls) => (text ? "<div class='" + cls + "'>" + text + "</div>" : ""), say = (text) => div(text, "tip");
        const size = (text) => { const n = spoken(text).length; return "w" + (n > 240 ? " l" : n > 64 ? " m" : ""); };
        const where = [fmt(data.topic), slide && "Slide " + esc(slide)].filter($yes).join(", "), tap = W.matchMedia?.("(hover:none)").matches ? "Tap to flip" : "<span class=t1>Tap to flip</span><span class=t2>Press Space to flip</span>";
        const turn = icon("M15.6 8.2A5.8 5.8 0 0 0 5 6.6M4.6 3.8v3h3M4.4 11.8A5.8 5.8 0 0 0 15 13.4M15.4 16.2v-3h-3");
        const fc = el(box, "div", "fc"), card = el(fc, "div", "flip"), num = ui.to ? $String(items.indexOf(item) + 1).padStart(2, "0") : "";
        card.tabIndex = 0;
        $attr(card, "role", "button");
        // Both sides stand in one place, so nothing moves when the answer comes. The model itself is not drawn here: its name, and the part's name with the answer, are said in words.
        card.innerHTML = "<div class=hd><p class=lab></p><p class=num>" + num + "</p></div><div class=md><p class='lab inl'></p><div class=two>" +
          div(div(front("<span class=gap role=img aria-label=blank></span>", "blank", "___"), size(item.front)) + say(shown?.model && "apto 3D model: " + esc(shown.model)), "face") +
          div((gapped ? div(front("<u>" + fmt(item.blank) + "</u>", spoken(unmark(item.blank)), spoken(unmark(item.blank))), "w m") : "") + div(fmt(item.back), gapped ? "w s" : size(item.back)) + div(fmt(item.why), "w s") + say(shown?.part && "Marked: " + esc(shown.part)), "face back") +
          "</div><p class=tip>" + turn + "<span>" + tap + "</span></p></div><p class=ft>" + where + "</p><div class=tp><i>" + turn + "</i><span>" + tap + "</span></div>";
        const faces = $all(card, ".face"), labels = $all(card, ".lab"), kind = gapped ? "Fill-in" : { term: "Term", long_answer: "Long answer" }[sort || (/^([^\s.?!]+\s?){1,3}$/.test(item.front) && "term")] || "Question";
        const row = el(fc, "div", "ans"), rate = (label, cls, ok) => {
          const b = button(row, label, cls + (item.done && item.ok !== ok ? " not" : ""), () => { settle(ok); next(); });
          $attr(b, $PRESSED, $String(!!item.done && item.ok === ok));
          return b;
        };
        const still = rate("Still learning", "", false), got = rate(icon("m5 10.5 3.2 3.2L15 6.8") + "Got it", "got", true);
        // A card in a map's own quiz has no card before or after it.
        const [left, right] = ui.to ? foot(fc, where, ui.to(-1), ui.to(1), done && items[items.length - 1] === item) : [];
        // The hint stands between the arrows until the card is turned; there the set's own button takes its place.
        const nav = $one(fc, ".nv"), help = nav && item.hint && el(nav, "div", "xh"), tell = () => { item.hinted = item.told = true; help.innerHTML = fmt(item.hint); };
        if (help) $attr(help, "role", "status");
        const bulb = help && (item.told ? tell() : button(help, icon("M7.5 14.5c0-2-2.5-3-2.5-6a5 5 0 0 1 10 0c0 3-2.5 4-2.5 6zM8 17.5h4") + "Show hint", "", () => { tell(); quietFocus(card); }));
        let over = false;
        const draw = () => {
          // The first answer counts: a card already answered can be looked at again, not answered again.
          const asks = over && !item.done && !done;
          $flip(card, "over", over);
          $flip(row, "on", over);
          if (help) $flip(nav, "hp", !over);
          // A set can be ended from its first turned card on, also with none marked.
          if (over && nav && flash && !finishButton) offerFinish("Finish now");
          $each(labels, (l) => $say(l, over ? "Answer" : kind));
          $each(faces, (f, i) => $attr(f, "aria-hidden", $String(!!i !== over)));
          still.disabled = got.disabled = !asks;
          keys = { own: true, pick: (n) => (!asks ? null : n === 0 || n === 13 ? still : n === 1 || n === 10 ? got : null), enter: asks ? got : card, move: { " ": card, arrowleft: left, arrowright: right, h: over ? null : bulb } };
        };
        card.onclick = () => { over = !over; item.seen = true; draw(); quietFocus(card); };
        draw();
        if (moved) quietFocus(card);
        if (!nav) hint();
        return;
      }

      el(box, "p", "q", fmt(item.q));
      own_();
      if (item.kind === "mnemonic") return recall(item, ui);
      if (item.kind === "steps") return work(item, ui);
      if (item.kind === "typed") {
        const row = el(box, "div", "type"), input = el(row, "input");
        $attr(input, $LABEL, input.placeholder = spoken(unmark(item.form)) || "Your answer");
        input.autocomplete = "off";
        if (item.unit) el(row, "span", "tag", fmt(item.unit));
        let answered = false;
        const check = button(act, "Check", "go", () => {
          if (answered || !$trim(input.value)) return;
          answered = true;
          const ok = typedRight(input.value, item);
          input.readOnly = true;
          // Not sure is not wrong: the answer stands beside the card's own, and the student says whether they had it. Until then it is stored as missed.
          const wrong = !ok && typedWrong(input.value, item), NOT = "Not quite. ";
          input.className = ok ? "ok" : wrong ? "no" : "";
          wipe(act);
          explain(ok ? "Right." : (wrong ? NOT : "") + "Answer: " + fmt(item.accept[0]) + (item.unit ? " " + fmt(item.unit) : "") + ".");
          const id = settle(ok);
          onward();
          if (!ok && id >= 0) {
            const said = (text) => { mine.remove(); if (still) still.remove(); el(box, "p", "hint in", text); };
            const mine = button(act, "I was right", "", () => {
              marks[id][1] = true;
              input.className = "ok";
              if (wrong) { const lead = $one(box, ".say b").firstChild; $say(lead, lead.nodeValue.replace(NOT, "")); }
              said("Counted as right.");
              ui.corrected();
              keepQuiz();
            }), still = !wrong && button(act, "Still learning", "", () => said("Counted as missed."));
          }
        });
        input.onkeydown = (e) => { if (e.key === "Enter") { $stop(e); check.click(); } };
        keys = { pick: () => null, enter: check };
        if (moved) quietFocus(input);
        hint();
        return;
      }

      if (item.kind === "order") {
        const rows = el(box, "div", "ol");
        let answered = false;
        const current = () => [...rows.children];
        // The row being moved stays in place in the page and the others step past it, so its drag and focus survive.
        const shift = (row, by) => {
          if (answered) return;
          const other = by < 0 ? row.previousElementSibling : row.nextElementSibling;
          if (other) rows.insertBefore(other, by < 0 ? row.nextElementSibling : row);
        };
        for (const text of item.mixed) {
          const row = el(rows, "div", "it", '<span class="grip" aria-hidden="true">≡</span><span class="tx">' + fmt(text) + "</span>");
          row.tabIndex = 0;
          row.dataset.t = text;
          for (const [label, sign, by] of [["Move up", "↑", -1], ["Move down", "↓", 1]]) button(row, sign, "nudge", () => shift(row, by)).setAttribute($LABEL, label);
          row.onkeydown = (e) => {
            const by = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
            if (by) { $stop(e); shift(row, by); row.focus(); }
          };
          // A mouse drags the whole row; a finger drags the handle, so the page still scrolls.
          row.onpointerdown = (e) => {
            if (answered || e.target.closest("button") || (e.pointerType !== "mouse" && !e.target.closest(".grip"))) return;
            $stop(e);
            quietFocus(row);
            $cls(row, "drag");
            const middle = (other) => { const r = $rect(other); return r.top + r.height / 2; };
            const move = (m) => {
              while (row.previousElementSibling && m.clientY < middle(row.previousElementSibling)) shift(row, -1);
              while (row.nextElementSibling && m.clientY > middle(row.nextElementSibling)) shift(row, 1);
            };
            const drop = () => {
              $drop(row, "drag");
              D.removeEventListener("pointermove", move);
              D.removeEventListener("pointerup", drop);
              D.removeEventListener("pointercancel", drop);
            };
            $on(D, "pointermove", move);
            $on(D, "pointerup", drop);
            $on(D, "pointercancel", drop);
          };
        }
        const check = button(act, "Check", "go", () => {
          if (answered) return;
          answered = true;
          let ok = true;
          current().forEach((row, i) => {
            const right = row.dataset.t === item.steps[i];
            ok = ok && right;
            $cls(row, right ? "ok" : "no");
            $all(row, "button").forEach((b) => b.remove());
            el(row, "span", "tag", right ? "Correct" : "Belongs at " + (item.steps.indexOf(row.dataset.t) + 1));
          });
          wipe(act);
          explain(ok ? "Right." : "Not quite. Correct order:<br>" + item.steps.map((t, i) => i + 1 + ". " + fmt(t)).join("<br>"));
          settle(ok);
          onward();
          keys = { pick: () => null };
        });
        keys = { pick: () => null, enter: check };
        hint();
        return;
      }

      if (item.kind === "match") {
        const grid = el(box, "div", "match"), lefts = el(grid, "div", "opts"), rights = el(grid, "div", "opts");
        const link = item.pairs.map(() => -1);
        let chosen_ = -1, answered = false;
        const side = (column, text, cls) => button(column, '<span class="tx">' + fmt(text) + "</span>", "opt " + cls);
        const A = item.pairs.map((p) => side(lefts, p[0], "l")), B = item.mixed.map((t) => side(rights, t, "r"));
        const check = button(act, "Check", "go", () => {
          if (answered || link.includes(-1)) return;
          answered = true;
          const oks = item.pairs.map((p, i) => item.mixed[link[i]] === p[1]);
          $each(oks, (ok, i) => {
            A[i].classList.add(ok ? "ok" : "no");
            B[link[i]].classList.add(ok ? "ok" : "no");
            el(A[i], "span", "tag", ok ? "Correct" : "Goes with: " + fmt(item.pairs[i][1]));
          });
          wipe(act);
          explain(oks.every(Boolean) ? "Right." : oks.filter($yes).length + " of " + oks.length + " right.");
          ui.pairs(oks);
          onward();
          keys = { pick: () => null };
        });
        check.disabled = true;
        const paint_ = () => {
          [...A, ...B].forEach((b) => { $all(b, ".tag").forEach((t) => t.remove()); $attr(b, $PRESSED, "false"); });
          $each(link, (to, i) => { if (to >= 0) for (const b of [A[i], B[to]]) { el(b, "span", "tag", $String(i + 1)); $attr(b, $PRESSED, "true"); } });
          if (chosen_ >= 0) A[chosen_].classList.add("sel");
          $each(A, (b, i) => $flip(b, "sel", i === chosen_));
          check.disabled = link.includes(-1);
        };
        $each(A, (b, i) => { b.onclick = () => { if (answered) return; chosen_ = i; link[i] = -1; paint_(); }; });
        $each(B, (b, j) => {
          b.onclick = () => {
            if (answered || chosen_ < 0) return;
            const had = link.indexOf(j);
            if (had >= 0) link[had] = -1;
            link[chosen_] = j;
            chosen_ = link.indexOf(-1);
            paint_();
          };
        });
        keys = { pick: (n) => (chosen_ < 0 ? A[n] : B[n]), enter: check };
        hint();
        return;
      }

      const many = item.kind === "many", picked = $set();
      let answered = false;
      if (many) el(box, "p", "meta", "Choose every answer that applies.");
      const options = el(box, "div", "opts");
      const buttons = item.choices.map((choice, i) => button(options, '<span class="key">' + letter(i) + '</span><span class="tx">' + fmt(choice) + "</span>", "opt"));
      const grade = () => {
        if (answered) return;
        answered = true;
        const ok = picked.size === item.right.length && item.right.every((i) => picked.has(i));
        $each(buttons, (b, i) => {
          const is = item.right.includes(i), mine = picked.has(i);
          b.removeAttribute($PRESSED);
          $attr(b, "aria-disabled", "true");
          if (is) $cls(b, "ok");
          else if (mine) $cls(b, "no");
          if (is || mine) el(b, "span", "tag", is ? (mine ? "Your pick, correct" : "Correct answer") : "Your pick");
        });
        wipe(act);
        if (item.whyNot) {
          const why = el(box, "div", "why in", "<h3>" + (ok ? "Right." : "Not this one.") + "</h3>");
          for (const i of picked) if (!item.right.includes(i) && item.whyNot[i]) el(why, "p", "", fmt(item.whyNot[i]));
          if (item.why) el(why, "p", ok ? "" : "then", fmt(item.why));
        } else explain(ok ? "Right." : "Not quite.");
        settle(ok);
        onward();
        keys = { pick: () => null };
      };
      $each(buttons, (b, i) => {
        if (many) $attr(b, $PRESSED, "false");
        b.onclick = () => {
          if (answered) return;
          if (!many) { picked.add(i); grade(); return; }
          if (picked.has(i)) picked.delete(i); else picked.add(i);
          $attr(b, $PRESSED, $String(picked.has(i)));
        };
      });
      const check = many ? button(act, "Check", "go", () => { if (picked.size) grade(); }) : null;
      keys = { pick: (n) => buttons[n], enter: check };
      hint();
    };

    // What has one answer, so `marks` of a changed set can tell it; the parts of a problem, a matching set or a memory list are asked again.
    const single = (item) => /^(flip|one|many|typed|order)$/.test(item.kind);
    // The next item to answer from `i` on, then one passed over before it: a flashcard, or in a changed set the question that was changed.
    const after = (i) => {
      const n = items.findIndex((item, k) => k >= i && !item.done), passed = items.findIndex((item) => !item.done && (item.kind === "flip" || (data.marks && single(item))));
      return n >= 0 ? n : passed >= 0 ? passed : items.length;
    };
    // ---------- the frame of a set of flashcards
    const icon = (d) => '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="' + d + '"/></svg>';
    const knew = () => items.filter((item) => item.ok).length;
    // A set opened again: which cards were known is read back from the answers kept.
    const readBack = () => {
      const rest = marks.slice();
      for (const item of items) if (item.done && item.ok == null) {
        const i = rest.findIndex((m) => m[0] === item.name);
        if (i >= 0) item.ok = rest.splice(i, 1)[0][1];
      }
    };
    // From the first card again. In the middle of a run the answers given stay as they were given: the first one of a card is the one apto gets.
    const restart = () => {
      if (done) return afresh();
      $each(items, (item) => { item.said ||= item.done; item.done = item.told = false; item.ok = null; });
      at = 0;
      show(true);
    };
    const frame = (box, i) => {
      readBack();
      // The rest of a double press on the last answer presses nothing at the end.
      const since = Date.now(), calm = (fn) => (i < 0 ? (e) => { if (e.detail < 2 && Date.now() - since > 350) fn(); } : fn);
      const top_ = el(box, "div", "top"), many = items.length > 20;
      const again = (row) => { const b = button(row, icon("M4.2 10a5.8 5.8 0 1 0 1.9-4.3M4 3.6v3.2h3.2"), "", calm(restart)); b.title = "Start the set over. What is saved stays saved."; $attr(b, $LABEL, b.title); };
      const name = el(top_, "div", "ttl", icon("M6 6.5h9.5v9H6zM4 13V4h9") + "<p><b>" + (fmt(data.topic) || "Flashcards") + "</b>Flashcards</p><i class=r></i>");
      again(name);
      const row = el(top_, "div", "cnt", "<p>" + (i < 0 ? "End of the set" : "Card " + (i + 1) + " of " + items.length) + "</p><p class=r>" + knew() + " of " + items.length + " got it</p>");
      again(row);
      el(top_, "div", "segs" + (many ? " many" : ""), items.map((item, k) => "<i class=" + (k === i ? "now" : item.ok ? "y" : item.ok === false ? "n" : "o") + "></i>").join(""));
      return calm;
    };
    const foot = (box, where, back, on, last) => {
      const nav = el(box, "div", "nv");
      const prev = button(nav, icon("m12.5 5.5-4.5 4.5 4.5 4.5"), "prev", back);
      el(nav, "p", "wh", where);
      const next = button(nav, icon("m7.5 5.5 4.5 4.5-4.5 4.5"), "nx", on);
      $attr(prev, $LABEL, "Previous card");
      $attr(next, $LABEL, last ? "To the end of the set" : "Next card");
      prev.disabled = !back;
      next.disabled = !on;
      return [prev, next];
    };
    const endOf = (box, first) => {
      const calm = frame(box, -1);
      ending = box;
      const all = items.length, got = knew(), left = all - got, fc = el(box, "div", "fc"), one = left === 1;
      const card = el(fc, "div", "flip fin_", "<div class=md><p class=w>" + (left ? "You got " + got + " of " + all : "You got all " + all) + "</p>" + (left ? "<p class=tip>" + (one ? "One card is" : left + " cards are") + " still to learn.</p>" : "") + "</div><p class=ft>" + (items.some((item) => item.said) ? "apto keeps the first answers: " + first + "." : "") + "</p>");
      card.tabIndex = -1;
      const row = el(fc, "div", "ans on");
      if (left && !W.openai?.aptoKeep) button(row, one ? "Go over that one" : "Go over the " + left, "", calm(() => afresh(items.filter((item) => !item.ok).map((item) => item.no))));
      else el(row, "i");
      button(row, "Start over", "got", calm(() => afresh()));
      const [prev] = foot(fc, fmt(data.topic), calm(() => { at = items.length - 1; show(true); }));
      toEnd = () => {
        keys = { own: true, pick: () => null, move: { arrowleft: prev } };
        if (held_) quietFocus(card);
      };
      toEnd();
    };
    const show = (moved) => {
      keepQuiz();
      const item = items[at], last = at === items.length - 1;
      setProgress(at / items.length);
      progressBox.style.visibility = item.essay ? "hidden" : "";
      main.innerHTML = act.innerHTML = "";
      if (finishButton) offerFinish(collectors.length ? "Finish" : "Finish now");
      // An explore step's picture stays above the questions that follow, until one brings its own.
      const pictured = item.live || !!item.svg;
      if (pictured) held = item.kind === "look" && !item.words ? item : null;
      else if (held) pictureOf(held, main);
      const box = el(main, "div", "in");
      const count = !asked.includes(item) ? "" : (asked.indexOf(item) + 1) + " of " + asked.length;
      // A words item may be named after one of its words; the heading must not give it away.
      const heading = data.topic || (item.words && !list(item.words).some((w) => w && same(w.word, item.topic)) ? item.topic : "");
      const meta = [fmt(heading), count].filter($yes).join(" · ");
      if (flash) frame(box, at);
      else if (meta) el(box, "p", "meta", meta);
      if (pictured && !item.live && item.kind !== "look") pictureOf(item, box);
      $each(item.blocks, (b) => showBlock(box, b));
      const next = () => { at = after(at + 1); if (at < items.length) show(true); else finish(); };
      const onward = () => {
        // Nothing was asked and nothing was marked, so there is nothing to finish.
        if (last && !asked.length && !marks.length && !collectors.length) return;
        const end = data.marks ? after(at + 1) >= items.length : last;
        const b = button(act, end ? "Finish" : "Next", "go", next);
        // One Finish on screen is enough.
        if (end && finishButton) finishButton.hidden = true;
        quietFocus(b);
      };
      const settle = (ok) => {
        item.done = true;
        item.ok = ok;
        setProgress((at + 1) / items.length);
        return item.said ? -1 : mark(item.name, ok);
      };
      ask(item, {
        box, act, settle, onward, next, left: items.length - 1 - at,
        // Where an arrow leads from a flashcard. The Workspace keeps only how far a card came, so there an unanswered card is not passed over.
        to: (way) => {
          const near = at + way, seen = items[near]?.kind === "flip" && (way < 0 || items[near].done);
          // The set is over: its cards can be looked at again, up to the end and back.
          if (done) return near < 0 ? null : () => { at = near; if (near < items.length) show(true); else { keepQuiz(ran[0]); wipe(main); $add(main, ending); held_ = true; toEnd(); } };
          const to = seen ? near : way < 0 || (!item.done && W.openai?.aptoKeep) ? at : after(near);
          return to !== at && to < items.length ? () => { at = to; show(true); } : null;
        },
        own: () => { if (pictured && (item.live || item.kind === "look")) pictureOf(item, box); },
        seen: () => setProgress((at + 1) / items.length),
        pairs: (oks) => {
          setProgress((at + 1) / items.length);
          item.done = true;
          // A memory list marked each name as it was first checked.
          if (item.kind === "match") $each(oks, (ok, i) => mark(clean(item.pairs[i][0]), ok, item.whole || item));
          else if (!finishButton) offerFinish("Finish now");
        },
        // No Finish appears in the middle of a list; one already there now sends this answer too.
        said: (i, ok) => { mark(clean(item.pairs[i][0]), ok, undefined, true); },
        corrected: () => {},
        keep: () => keepQuiz(),
        step: (step, ok) => { const t = (!generic(step.topic) && idea(step.topic)) || item.name; mark(t, ok); },
      }, moved);
    };

    // Space on a card gives the press a click gives: in on the way down, turned on the way up. Another key meanwhile calls it off.
    const letGo = () => { const b = pressed; pressed = null; b?.removeAttribute("data-press"); return b; };
    $on(D, "keyup", (e) => { if (e.key === " " && pressed) { $stop(e); const b = letGo(); if (b.isConnected) b.click(); } });
    $on(W, "blur", letGo);
    const shape = () => $flip(root, "tall", flash && W.openai?.displayMode === "fullscreen" && root.clientWidth <= 552 && W.innerHeight >= 632);
    $on(W, "openai:set_globals", shape);
    $on(W, "resize", shape);
    shape();

    // 1 to 9 or A to I picks, Enter goes on. A focused button or box already handles its own Enter.
    $on(D, "keydown", (e) => {
      const tag = e.target.tagName;
      if ((done && !keys?.own) || !keys || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(tag)) return;
      const k = $low(e.key);
      let b = null;
      // A flashcard's keys are its own only while the focus is in the card. One held down counts once.
      if (keys.own) {
        const press = keys.move[k];
        // Space on a button is that button's own.
        if (!root.contains(e.target) || (k === " " && (e.shiftKey || tag === "BUTTON"))) return;
        if (press || e.repeat) $stop(e);
        if (!e.repeat) letGo();
        if (press && !e.repeat) { if (k === " ") $attr(pressed = press, "data-press", ""); else press.click(); }
        if (press || e.repeat) return;
      }
      if (k === "enter") {
        if (tag === "BUTTON") return;
        b = keys.enter || $one(act, ".go");
      } else if (/^[1-9a-z]$/.test(k)) b = keys.pick(k > "9" ? k.charCodeAt(0) - 97 : +(k) - 1);
      if (b) { $stop(e); b.click(); }
    });

    // Reopened half way: the answers given are put back and the card goes on at the first question not answered.
    if (items.length && !collectors.length && kept && kept.sig === sig) {
      marks.push(...kept.marks.map(([topic, ok, of, ...more]) => [topic, ok, items[of], ...more]));
      told = kept.told;
      $each(items, (item, i) => { item.done = !!kept.done[i]; item.tried = kept.tried[i] || item.tried; item.rc = kept.rc?.[i]; });
      // The card on screen, answered or not. A set kept before 1.3.0 goes on at the first card not answered.
      if (kept.cards) { at = kept.at; $each(items, (item, i) => { [item.done, item.ok, item.said] = kept.cards[i]; }); ran = kept.ran; }
      else at = after(kept.at);
      if (marks.length && (!only || items.some((item) => item.done || item.said))) offerFinish("Finish now");
    // A changed set written again: `at` is the place the student was at, from 1; `marks` 1, 0 or null for each item as written; `run` the run already sent.
    // The Workspace keeps places of its own.
    } else if (items.length && !collectors.length && !sown && !only && !W.openai?.aptoMark) {
      for (const item of items) {
        const said = /^(?:(1|true)|0|false)$/.exec(list(data.marks)[item.row]);
        if (!said || !single(item)) continue;
        item.done = true;
        item.ok = !!said[1];
        $push(marks, [item.name, item.ok, undefined, tagOf(item)]);
      }
      at = $max(0, $min(items.length, $round(+data.at) || 1) - 1);
      if (!flash) at = after(at);
      if (/^[a-z0-9]{10}$/.test(data.run)) runId = data.run;
      if (marks.length) offerFinish("Finish now");
    }
    sown = true;
    if (at && at >= items.length) {
      setProgress(1);
      el(main, "p", "note", "All answered.");
      offerFinish("Finish", "go");
    } else if (items.length) safe(show, false);
    else if (!top.textContent && !$one(top, "svg,canvas,input,button")) el(main, "p", "note", "This card arrived without anything to show. Ask for it again.");
    if (kept?.sig === sig && kept.fin) {
      safe(finish, kept.fin);
      if (kept.back) { at = kept.at; safe(show, false); }
    }
    // Nothing to answer means no Finish, so this is how the card gets saved. The Workspace's copy is already saved.
    const chat = W.openai;
    if (chat?.sendFollowUpMessage && !chat.aptoMark && (items.length || data.map || data.graph || data.draw) && (data.map || (!data.words && items.every((i) => i.kind === "look" && !i.words)))) {
      const row = el(root, "div", "bar");
      if (data.saved === true) el(row, "span", "tag", "Saved to apto");
      else {
        const unsaved = (why) => { el(root, "p", "note", why); wipe(row); };
        const again = () => button(row, "Send again", "quiet", save);
        const save = () => {
          const prompt = inWords(data, about, $one(root, ".ae-score")?.textContent, sig);
          if (prompt.length > 20000) return unsaved("This card is too long to send, so it was not saved."), false;
          const fail = () => unsaved("This could not be sent, so it was not saved.");
          try { Promise.resolve(chat.sendFollowUpMessage({ prompt })).then(() => remember("aptoSent_" + sig, 1), fail); }
          catch (error) { return fail(), false; }
          return true;
        };
        if (sig !== null && memory()["aptoSent_" + sig]) again();
        else {
          const first = button(row, "Save to apto", "", () => { if (save()) { first.remove(); el(row, "span", "tag", PRESS); again(); } });
        }
      }
    }
    // The line keeps its space when there is nothing to count, so the header never sits on the content.
    if (!asked.length && !collectors.length && items.length < 2) $cls(progressBox, "off");

    let width = root.clientWidth;
    const resized = () => {
      if (root.clientWidth === width) return;
      width = root.clientWidth;
      $each(sizeWatchers, (fn) => safe(fn));
    };
    if (W.ResizeObserver) new ResizeObserver(resized).observe(root);
    else $on(W, "resize", resized);
  };

  W.apto = render;
  $assign(render, { typedRight, typedWrong });
  render.prepare = prepare;

  // ---------- the data, written as text in <script type="text/apto">, so one typo does not stop the whole card
  const CLOSER = { "(": ")", "[": "]", "{": "}" };
  // The code characters of JavaScript source: strings, template text and regexes count as one piece, comments are skipped.
  const pieces = (text, cutStrings) => {
    const out = [], templates = [];
    let depth = 0, last = "";
    const quoted = (from, q) => {
      let i = from + 1;
      for (; i < text.length; i++) {
        if (text[i] === "\\") i++;
        else if (text[i] === q) return i + 1;
        else if (q === "`" && text[i] === "$" && text[i + 1] === "{") return -(i + 2);
        else if (cutStrings && q !== "`" && text[i] === "\n") return i;
      }
      return i;
    };
    for (let i = 0; i < text.length;) {
      const c = text[i], next = text[i + 1];
      if (/\s/.test(c)) { i++; continue; }
      if (c === "/" && (next === "/" || next === "*")) {
        const end = text.indexOf(next === "/" ? "\n" : "*/", i + 2);
        i = end < 0 ? text.length : end + (next === "/" ? 0 : 2);
        continue;
      }
      let end = i + 1, kind = "other";
      const resumes = c === "}" && templates.length && templates[templates.length - 1] === depth;
      if (c === '"' || c === "'" || c === "`" || resumes) {
        if (resumes) templates.pop();
        kind = "str";
        end = quoted(i, resumes ? "`" : c);
        if (end < 0) { $push(templates, depth); end = -end; }
      } else if (c === "/" && (!last || /[(,=:[!&|?{};+\-*%<>~^]/.test(last) || /\breturn\s*$/.test(text.slice($max(0, i - 8), i)))) {
        let j = i + 1, set = false;
        for (; j < text.length && text[j] !== "\n"; j++) {
          if (text[j] === "\\") j++;
          else if (text[j] === "[") set = true;
          else if (text[j] === "]") set = false;
          else if (text[j] === "/" && !set) break;
        }
        if (text[j] === "/") { kind = "str"; end = j + 1; }
      } else if (CLOSER[c]) { kind = "open"; depth++; }
      else if (c === ")" || c === "]" || c === "}") { kind = "close"; depth--; }
      $push(out, { kind, c, i, end });
      last = kind === "str" ? '"' : c;
      i = end;
    }
    return out;
  };
  // A bare name that stands for nothing ({activity,topic}, kind:quiz) reads as missing. Only such names are declared, so
  // Math, document and the code inside draw and f behave as ever.
  const evaluate = (text) => {
    const missing = [];
    while (missing.length < 40) {
      try {
        const data = new Function((missing.length ? "var " + missing.join() + ";" : "") + "return (" + text + "\n)")();
        return data && $obj(data) ? data : null;
      } catch (error) {
        const name = error && error.name === "ReferenceError" && (/^([\p{L}_$][\p{L}\p{N}_$]*) is not defined/u.exec(error.message) || /variable: ([\p{L}_$][\p{L}\p{N}_$]*)/u.exec(error.message));
        if (!name || missing.includes(name[1])) return null;
        $push(missing, name[1]);
      }
    }
    return null;
  };
  // Slips that leave no doubt about what was meant: the closing marks at the very end, a comma between two items, a line break in quotes.
  const repaired = (text) => {
    const from = text.indexOf("{");
    if (from < 0) return "";
    const body = text.slice(from), all = pieces(body);
    let end = all.length;
    while (end && all[end - 1].kind !== "str" && /^[)\]};,]$/.test(all[end - 1].c)) end--;
    const open = [], edits = [];
    for (let k = 0; k < end; k++) {
      const x = all[k], next = all[k + 1];
      if (x.kind === "open") $push(open, CLOSER[x.c]);
      else if (x.kind === "close") { if (open.pop() !== x.c) return ""; }
      else if (x.kind === "str" && (x.c === '"' || x.c === "'")) $push(edits, [x.i, x.end, body.slice(x.i, x.end).replace(/\r?\n/g, "\\n")]);
      if (x.c === "}" && next && next.c === "{" && open[open.length - 1] === "]") $push(edits, [x.end, x.end, ","]);
    }
    // More than two closing marks missing means the list was cut off, not mistyped.
    if (!end || open.length - all.slice(end).filter((x) => x.kind === "close").length > 2) return "";
    let out = body.slice(0, all[end - 1].end);
    for (const [a, b, put] of edits.reverse()) out = out.slice(0, a) + put + out.slice(b);
    return out + open.reverse().join("");
  };
  // "Water's" inside single quotes ends the words early; the mark is kept as part of the word.
  const apostrophes = (text) => text.replace(/(?<=\p{L})'(?=(s|t|re|ve|ll|m|d)\b)/gu, "\\'");
  // Every item that reads on its own is kept; the rest is counted, never guessed.
  const salvage = (text) => {
    const starts = /\{\s*["']?(q|question|prompt|topic|choices|front|type|words|pairs|order|map|graph|draw|mnemonic|steps|grade|essay)["']?\s*:/g;
    const items = [];
    let unread = 0, first = -1, found;
    while ((found = starts.exec(text))) {
      const from = found.index, part = text.slice(from);
      let depth = 0, end = 0;
      for (const x of pieces(part, true)) {
        if (x.kind === "open") depth++;
        else if (x.kind === "close" && !--depth) { end = x.end; break; }
      }
      const item = end ? evaluate(part.slice(0, end)) : null;
      // The card's own opening brace is not an item.
      if (item && (item.items || item.questions || item.cards)) continue;
      if (first < 0 && from > text.indexOf("{")) first = from;
      if (item) { $push(items, item); starts.lastIndex = from + end; }
      else if (from > text.indexOf("{")) unread++;
    }
    const head = first < 0 ? "" : text.slice(0, first), data = { items, unread };
    for (const name of ["activity", "topic"]) {
      const written = new RegExp("\\b" + name + "[\"']?\\s*:\\s*(\"(?:[^\"\\\\\\n]|\\\\.)*\"|'(?:[^'\\\\\\n]|\\\\.)*')").exec(head);
      if (written) data[name] = evaluate("[" + written[1] + "]")[0];
    }
    return data;
  };
  const written = () => {
    const node = $one(D, 'script[type="text/apto"]');
    return node ? $trim(node.textContent) : "";
  };
  const say = (text) => {
    if (drawn) return;
    const root = rootNow();
    wipe(root);
    el(root, "style").textContent = CSS;
    el(root, "p", "note none-read", text);
  };

  // The data may be set already, or a little later.
  const start = () => {
    if (W.aptoCard) { render(W.aptoCard); return; }
    const began = Date.now();
    let text = "", since = began;
    const look = () => {
      if (drawn) return clearInterval(waiting);
      if (W.aptoCard) return render(W.aptoCard);
      const now = written(), late = Date.now() - began >= 10000;
      if (now !== text) {
        text = now;
        since = Date.now();
        const data = now && evaluate(now);
        if (data) render(data);
      } else if (text && (late || (D.readyState === "complete" && Date.now() - since >= 1200))) {
        // Mended only once the text has stopped arriving, so a half written list is never shown as whole.
        clearInterval(waiting);
        const mend = (t) => { const fixed = repaired(t); return fixed && evaluate(fixed); }, kept = apostrophes(text);
        const data = mend(text) || mend(kept) || salvage(kept);
        if (data.items && !data.items.length && data.unread !== undefined) say("The questions in this card could not be read. Ask for it again.");
        else render(data);
      } else if (late && !text) {
        clearInterval(waiting);
        say("The questions for this card did not arrive. Ask for it again.");
      }
    };
    waiting = setInterval(look, 60);
    look();
  };
  if (D.body) start();
  else $on(D, "DOMContentLoaded", start);
})();
