import { mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import LobbyBannedScreen from './LobbyBannedScreen.vue';
import TranslationsManager from '@src/managers/translations_manager';

const buildPlugins = () => [new TranslationsManager('en').getVuePlugin()];

describe('LobbyBannedScreen', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-04-19T12:00:00Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders the banned title as an h2 and an alert role', () => {
    const wrapper = mount(LobbyBannedScreen, {
      props: { expiry: Date.now() + 60_000 },
      global: { plugins: buildPlugins() },
    });
    expect(wrapper.find('h2').exists()).toBe(true);
    expect(wrapper.find('[role="alert"]').exists()).toBe(true);
  });

  it('formats the remaining time as MM:SS', () => {
    const wrapper = mount(LobbyBannedScreen, {
      props: { expiry: Date.now() + 5 * 60_000 + 3_000 },
      global: { plugins: buildPlugins() },
    });
    expect(wrapper.text()).toMatch(/05:03/);
  });

  it('emits back when the back button is clicked', async () => {
    const wrapper = mount(LobbyBannedScreen, {
      props: { expiry: Date.now() + 60_000 },
      global: { plugins: buildPlugins() },
    });
    await wrapper.find('button').trigger('click');
    expect(wrapper.emitted('back')).toBeTruthy();
  });
});
