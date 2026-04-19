import { mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it } from 'vitest';
import DisclaimerView from './DisclaimerView.vue';
import TranslationsManager from '@src/managers/translations_manager';
import StateManager from '@src/managers/state_manager';
import StorageKey from '@src/enums/storage_key';

const buildPlugins = () => [new TranslationsManager('en').getVuePlugin()];

describe('DisclaimerView', () => {
  beforeEach(() => {
    localStorage.clear();
    StateManager.disclaimerShouldShow = true;
  });

  it('renders the disclaimer title', () => {
    const wrapper = mount(DisclaimerView, { global: { plugins: buildPlugins() } });
    expect(wrapper.find('h1').exists()).toBe(true);
    expect(wrapper.find('h1').text().length).toBeGreaterThan(0);
  });

  it('renders four bullet items in the disclaimer list', () => {
    const wrapper = mount(DisclaimerView, { global: { plugins: buildPlugins() } });
    expect(wrapper.findAll('li')).toHaveLength(4);
  });

  it('hides the disclaimer and stores a timestamp when the continue button is clicked', async () => {
    const wrapper = mount(DisclaimerView, { global: { plugins: buildPlugins() } });
    await wrapper.find('button').trigger('click');
    expect(StateManager.disclaimerShouldShow).toBe(false);
    const stored = localStorage.getItem(StorageKey.DISCLAIMER_SHOW_DATE);
    expect(stored).not.toBeNull();
    expect(Number(stored)).toBeGreaterThan(0);
  });
});
