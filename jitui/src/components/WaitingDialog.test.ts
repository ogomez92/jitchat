import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import WaitingDialog from './WaitingDialog.vue';
import TranslationsManager from '@src/managers/translations_manager';

const buildPlugins = () => [new TranslationsManager('en').getVuePlugin()];

describe('WaitingDialog', () => {
  it('displays the status message passed as prop', () => {
    const wrapper = mount(WaitingDialog, {
      props: { statusMessage: 'Waiting for someone…' },
      global: { plugins: buildPlugins() },
    });
    expect(wrapper.text()).toContain('Waiting for someone…');
  });

  it('renders a cancel button', () => {
    const wrapper = mount(WaitingDialog, {
      props: { statusMessage: 'anything' },
      global: { plugins: buildPlugins() },
    });
    expect(wrapper.find('button').exists()).toBe(true);
  });
});
