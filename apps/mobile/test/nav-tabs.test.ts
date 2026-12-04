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
