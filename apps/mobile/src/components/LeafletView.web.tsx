import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { parseMapEvent, type MapEvent } from './mapHtml';
import type { LeafletHandle } from './LeafletView';

/** Web: same Leaflet document in a sandboxed iframe; messages go through postMessage. */
export default forwardRef<LeafletHandle, { html: string; onEvent?: (e: MapEvent) => void }>(function LeafletView({ html, onEvent }, ref) {
  const frame = useRef<HTMLIFrameElement | null>(null);
  const handler = useRef(onEvent);
  handler.current = onEvent;
  useImperativeHandle(ref, () => ({ post: (command: string) => frame.current?.contentWindow?.postMessage(command, '*') }), []);
  useEffect(() => {
    const listen = (e: MessageEvent) => {
      if (!frame.current || e.source !== frame.current.contentWindow) return; // only our own map
      const ev = parseMapEvent(e.data);
      if (ev && handler.current) handler.current(ev);
    };
    window.addEventListener('message', listen);
    return () => window.removeEventListener('message', listen);
  }, []);
  return React.createElement('iframe', {
    ref: frame,
    srcDoc: html,
    title: 'Lmaria map',
    sandbox: 'allow-scripts allow-popups',
    style: { border: 0, width: '100%', height: '100%', flex: 1 },
  });
});
