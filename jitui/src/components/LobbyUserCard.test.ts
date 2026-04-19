import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import LobbyUserCard from './LobbyUserCard.vue';
import TranslationsManager from '@src/managers/translations_manager';

const buildPlugins = () => [new TranslationsManager('en').getVuePlugin()];

const baseProps = {
  id: 'user-1',
  username: 'Alice',
  intro: 'Hi I am Alice and I love chatting',
  voted: false,
};

describe('LobbyUserCard', () => {
  it('renders the username as an h3 heading', () => {
    const wrapper = mount(LobbyUserCard, {
      props: baseProps,
      global: { plugins: buildPlugins() },
    });
    const heading = wrapper.find('h3');
    expect(heading.exists()).toBe(true);
    expect(heading.text()).toBe('Alice');
  });

  it('renders the intro text', () => {
    const wrapper = mount(LobbyUserCard, {
      props: baseProps,
      global: { plugins: buildPlugins() },
    });
    expect(wrapper.text()).toContain('Hi I am Alice');
  });

  it('exposes aria-pressed=false and an aria-label referencing the username when not voted', () => {
    const wrapper = mount(LobbyUserCard, {
      props: baseProps,
      global: { plugins: buildPlugins() },
    });
    const button = wrapper.find('button');
    expect(button.attributes('aria-pressed')).toBe('false');
    expect(button.attributes('aria-label')).toContain('Alice');
  });

  it('flips aria-pressed to true when voted is true', () => {
    const wrapper = mount(LobbyUserCard, {
      props: { ...baseProps, voted: true },
      global: { plugins: buildPlugins() },
    });
    expect(wrapper.find('button').attributes('aria-pressed')).toBe('true');
  });

  it('emits vote with the user id when the button is clicked', async () => {
    const wrapper = mount(LobbyUserCard, {
      props: baseProps,
      global: { plugins: buildPlugins() },
    });
    await wrapper.find('button').trigger('click');
    expect(wrapper.emitted('vote')).toBeTruthy();
    expect(wrapper.emitted('vote')?.[0]).toEqual(['user-1']);
  });

  it('disables the button when the disabled prop is true', () => {
    const wrapper = mount(LobbyUserCard, {
      props: { ...baseProps, disabled: true },
      global: { plugins: buildPlugins() },
    });
    expect(wrapper.find('button').attributes('disabled')).toBeDefined();
  });
});
