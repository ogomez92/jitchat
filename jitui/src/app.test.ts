import { mount } from '@vue/test-utils';
import { expect, test } from 'vitest';

import App from './App.vue';
import TranslationsManager from '@src/managers/translations_manager';

test('mounts App without throwing', () => {
  expect(App).toBeTruthy();
  const translationsManager = new TranslationsManager('en');
  const wrapper = mount(App, {
    global: { plugins: [translationsManager.getVuePlugin()] },
  });
  expect(wrapper.html()).toBeTruthy();
  wrapper.unmount();
});
