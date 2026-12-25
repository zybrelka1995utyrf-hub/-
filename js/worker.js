import { renderBeat } from './beat.js';
import { detect } from './detect.js';
onmessage = ({ data: { id, op, args } }) => {
  try {
    if (op === 'render') { const o = renderBeat(args.opts, args.sr); postMessage({ id, ok: o }, [o.left.buffer, o.right.buffer]); }
    else postMessage({ id, ok: detect(args.mono, args.sr, args.style) });
  } catch (e) { postMessage({ id, err: String(e?.message || e) }); }
};
