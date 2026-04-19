import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import JitChatFooter from './JitChatFooter.vue';

describe('JitChatFooter', () => {
  it('renders credit links that open in new tabs', () => {
    const wrapper = mount(JitChatFooter);
    const links = wrapper.findAll('a');
    expect(links.length).toBeGreaterThanOrEqual(2);
    for (const link of links) {
      expect(link.attributes('target')).toBe('_blank');
      expect(link.attributes('rel')).toContain('noopener');
    }
  });

  it('mentions Oriol Gómez as the author', () => {
    const wrapper = mount(JitChatFooter);
    expect(wrapper.text()).toContain('Oriol Gómez');
  });
});
