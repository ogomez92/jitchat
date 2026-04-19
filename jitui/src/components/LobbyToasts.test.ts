import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import LobbyToasts from './LobbyToasts.vue';
import TranslationsManager from '@src/managers/translations_manager';

const buildPlugins = () => [new TranslationsManager('en').getVuePlugin()];

describe('LobbyToasts', () => {
  it('renders a live region with assertive announcements', () => {
    const wrapper = mount(LobbyToasts, {
      props: { toasts: [] },
      global: { plugins: buildPlugins() },
    });
    const region = wrapper.find('[role="log"]');
    expect(region.exists()).toBe(true);
    expect(region.attributes('aria-live')).toBe('assertive');
  });

  it('renders each toast message', () => {
    const toasts = [
      { id: 1, message: 'Alice has joined the lobby' },
      { id: 2, message: 'Bob has voted to ban Alice' },
    ];
    const wrapper = mount(LobbyToasts, {
      props: { toasts },
      global: { plugins: buildPlugins() },
    });
    expect(wrapper.text()).toContain('Alice has joined the lobby');
    expect(wrapper.text()).toContain('Bob has voted to ban Alice');
  });
});
