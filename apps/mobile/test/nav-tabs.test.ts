import { describe, expect, it } from 'vitest';
import { activeTab, TABS } from '../src/lib/navTabs';

describe('floating nav', () => {
  it('has the 5 tabs', () => {
    expect(TABS.map((t) => t.id)).toEqual(['home', 'map', 'fishing', 'community', 'profile']);
  });
  it('highlights the right tab, also on child screens', () => {
    expect(activeTab('/')).toBe('home');
    expect(activeTab('/diving')).toBe('home');
    expect(activeTab('/map')).toBe('map');
    expect(activeTab('/species/sar')).toBe('fishing');
    expect(activeTab('/apnea/cwt')).toBe('fishing');
    expect(activeTab('/messages/abc')).toBe('community');
    expect(activeTab('/user/123')).toBe('community');
    expect(activeTab('/notifications')).toBe('profile');
    expect(activeTab('/mapping')).toBeNull();
  });
});

describe('swipe between tabs', () => {
  it('left → next tab, right → previous tab', async () => {
    const { swipeTarget } = await import('../src/lib/navTabs');
    expect(swipeTarget('home', -120, 0)).toBe('map');
    expect(swipeTarget('fishing', -120, 0)).toBe('community');
    expect(swipeTarget('fishing', 120, 0)).toBe('map');
    expect(swipeTarget('profile', -120, 0)).toBeNull();
    expect(swipeTarget('home', 120, 0)).toBeNull();
    expect(swipeTarget('community', -20, -0.9)).toBe('profile'); // quick flick
  });
  it('ignores small moves, the map, and vertical scrolling', async () => {
    const { swipeTarget, isHorizontalSwipe } = await import('../src/lib/navTabs');
    expect(swipeTarget('home', -30, -0.1)).toBeNull();
    expect(swipeTarget('map', -200, -2)).toBeNull();
    expect(swipeTarget(null, -200, -2)).toBeNull();
    expect(isHorizontalSwipe(40, 10)).toBe(true);
    expect(isHorizontalSwipe(40, 30)).toBe(false);
    expect(isHorizontalSwipe(10, 0)).toBe(false);
  });
});
