import { describe, expect, it } from 'vitest';
import {
  CLOSE_SWIPE_PX, DOUBLE_TAP_SCALE, MAX_SCALE, clampPan, clampScale, doubleTapZoom, isDoubleTap, isTap, maxOffset,
  pinchScale, shouldCloseOnSwipe, touchDistance,
} from '../src/lib/zoom';
import { flatText, textBox } from '../src/lib/svgText';
import { lineHeightFor } from '../src/lib/textMetrics';

describe('photo viewer zoom (community)', () => {
  it('pinch scales with the finger spread, within 1×–4×', () => {
    expect(pinchScale(1, 100, 200)).toBe(2);
    expect(pinchScale(2, 100, 50)).toBe(1);
    expect(pinchScale(1, 100, 1000)).toBe(MAX_SCALE);
    expect(pinchScale(1, 100, 10)).toBe(1);
    expect(pinchScale(1.5, 0, 50)).toBe(1.5); // no start distance → unchanged
    expect(clampScale(Number.NaN)).toBe(1);
    expect(touchDistance({ pageX: 0, pageY: 0 }, { pageX: 3, pageY: 4 })).toBe(5);
  });

  it('a zoomed photo can be moved but never leaves the screen', () => {
    expect(maxOffset(400, 1)).toBe(0);
    expect(maxOffset(400, 2)).toBe(200);
    expect(clampPan(50, 50, 1, 400, 800)).toEqual({ x: 0, y: 0 });
    expect(clampPan(999, -999, 2, 400, 800)).toEqual({ x: 200, y: -400 });
    expect(clampPan(-30, 20, 2, 400, 800)).toEqual({ x: -30, y: 20 });
  });

  it('double tap zooms on the tapped point, double tap again returns to normal', () => {
    const z = doubleTapZoom(1, 200, 400, 400, 800); // center of the screen
    expect(z).toEqual({ scale: DOUBLE_TAP_SCALE, x: 0, y: 0 });
    const corner = doubleTapZoom(1, 0, 0, 400, 800); // top-left corner comes towards the center
    expect(corner.scale).toBe(DOUBLE_TAP_SCALE);
    expect(corner.x).toBeGreaterThan(0);
    expect(corner.y).toBeGreaterThan(0);
    expect(corner.x).toBeLessThanOrEqual(maxOffset(400, DOUBLE_TAP_SCALE));
    expect(doubleTapZoom(2.5, 10, 10, 400, 800)).toEqual({ scale: 1, x: 0, y: 0 });
  });

  it('recognises taps, double taps and the swipe-down to close', () => {
    expect(isTap(2, 3)).toBe(true);
    expect(isTap(30, 0)).toBe(false);
    expect(isDoubleTap(null, { t: 100, x: 0, y: 0 })).toBe(false);
    expect(isDoubleTap({ t: 0, x: 10, y: 10 }, { t: 200, x: 15, y: 12 })).toBe(true);
    expect(isDoubleTap({ t: 0, x: 10, y: 10 }, { t: 900, x: 10, y: 10 })).toBe(false); // too slow
    expect(isDoubleTap({ t: 0, x: 10, y: 10 }, { t: 100, x: 200, y: 10 })).toBe(false); // too far
    expect(shouldCloseOnSwipe(1, CLOSE_SWIPE_PX + 1)).toBe(true);
    expect(shouldCloseOnSwipe(1, 20)).toBe(false);
    expect(shouldCloseOnSwipe(2, 500)).toBe(false); // zoomed: dragging moves the photo instead
  });
});

describe('rig diagram texts drawn as app text (Arabic stays joined on phones)', () => {
  it('maps an SVG text position to a screen box at the displayed size', () => {
    const it0 = { x: 200, y: 105, text: 'خيط مضفور', fontSize: 12, color: '#000', anchor: 'start' as const };
    expect(textBox(it0, 360, 1)).toEqual({ left: 200, top: 93, width: 158, fontSize: 12, lineHeight: 12 * 1.35, textAlign: 'left' });
    const b = textBox(it0, 360, 2); // same drawing shown twice as wide
    expect(b.left).toBe(400);
    expect(b.fontSize).toBe(24);
    const end = textBox({ ...it0, x: 120, anchor: 'end' }, 360, 1);
    expect(end.left + end.width).toBe(120);
    expect(end.textAlign).toBe('right');
    const mid = textBox({ ...it0, x: 100, anchor: 'middle' }, 360, 1);
    expect(mid.left + mid.width / 2).toBe(100);
    expect(mid.textAlign).toBe('center');
  });

  it('reads text from simple children', () => {
    expect(flatText(['1 · ', 'رمي'])).toBe('1 · رمي');
    expect(flatText(['→ ', 3, null, false])).toBe('→ 3');
  });
});

describe('titles are not cut at the top', () => {
  it('line height grows with the font size and keeps the defaults', () => {
    expect(lineHeightFor(16)).toBe(23);
    expect(lineHeightFor(14)).toBe(20);
    expect(lineHeightFor(32)).toBeGreaterThanOrEqual(45);
  });
});
