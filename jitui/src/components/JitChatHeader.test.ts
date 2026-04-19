import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import JitChatHeader from './JitChatHeader.vue';

describe('JitChatHeader', () => {
  it('renders the app title', () => {
    const wrapper = mount(JitChatHeader);
    expect(wrapper.text()).toContain('JitChat');
  });

  it('renders a logo image with alt text', () => {
    const wrapper = mount(JitChatHeader);
    const img = wrapper.find('img');
    expect(img.exists()).toBe(true);
    expect(img.attributes('alt')).toBe('JitChat Logo');
  });
});
