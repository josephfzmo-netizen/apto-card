# apto study card

`card.js` is the public script that draws apto's study card inside ChatGPT. ChatGPT writes only data:

```html
<div id="apto-card"></div><script>window.aptoCard = {...}</script><script src="https://cdn.jsdelivr.net/gh/josephfzmo-netizen/apto-card@1.1.3/card.js"></script>
```

It holds no student data and no secret, and it loads nothing else.

- Edit `card.source.js`, then run `node scripts/build-card-kit.mjs` from `bridge-mcp/`.
- **A released version never changes.** A fix is a new tag (1.0.1, ...) and a new URL in `src/card-kit.ts`.
- Releasing is publishing, so it needs the owner's yes. Keep `APTO_CARD_KIT=off` anywhere until the URL answers.
