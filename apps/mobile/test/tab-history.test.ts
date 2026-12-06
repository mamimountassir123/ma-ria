import { describe, expect, it } from 'vitest';
import { emptyHistory, recordPath, tabPressPlan } from '../src/lib/tabHistory';

const visit = (...paths: string[]) => paths.reduce(recordPath, emptyHistory());

describe('tab history (each tab keeps the page you left)', () => {
  it('remembers the pages opened in a tab, in order', () => {
    const h = visit('/fishing', '/mesayed', '/mesayed/city/tanger');
    expect(h.fishing).toEqual(['/mesayed', '/mesayed/city/tanger']);
  });

  it('keeps the fishing page while you visit another tab, and reopens it on return', () => {
    const h = visit('/fishing', '/mesayed', '/mesayed/city/tanger', '/map', '/profile', '/settings');
    expect(h.fishing).toEqual(['/mesayed', '/mesayed/city/tanger']);
    expect(tabPressPlan(h, 'fishing', '/settings')).toEqual({ reset: false, pages: ['/mesayed', '/mesayed/city/tanger'] });
    expect(h.profile).toEqual(['/settings']);
  });

  it('tapping the icon of the tab you are on goes back to its start', () => {
    const h = visit('/fishing', '/mesayed', '/mesayed/city/tanger');
    expect(tabPressPlan(h, 'fishing', '/mesayed/city/tanger')).toEqual({ reset: true, pages: [] });
  });

  it('going back inside a tab trims the remembered pages', () => {
    const h = visit('/fishing', '/mesayed', '/mesayed/city/tanger', '/mesayed');
    expect(h.fishing).toEqual(['/mesayed']);
  });

  it('reaching the tab start clears its memory', () => {
    const h = visit('/fishing', '/species/sar', '/fishing');
    expect(h.fishing).toEqual([]);
    expect(tabPressPlan(h, 'fishing', '/map')).toEqual({ reset: false, pages: [] });
  });

  it('ignores trailing slashes and unknown routes', () => {
    const h = visit('/species/sar/', '/unknown-page');
    expect(h.fishing).toEqual(['/species/sar']);
  });
});
