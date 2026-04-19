import { flushPromises, mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import UserEntryForm from './UserEntryForm.vue';
import TranslationsManager from '@src/managers/translations_manager';
import UserService from '@src/services/user_service';

const buildPlugins = () => [new TranslationsManager('en').getVuePlugin()];

describe('UserEntryForm', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(UserService, 'getExistingUser').mockResolvedValue(null);
  });

  it('shows validation errors for an empty submission', async () => {
    const wrapper = mount(UserEntryForm, { global: { plugins: buildPlugins() } });
    await flushPromises();

    const nameInput = wrapper.find('input#name');
    const introInput = wrapper.find('textarea#intro');
    (nameInput.element as HTMLInputElement).required = false;
    (introInput.element as HTMLTextAreaElement).required = false;

    await wrapper.find('form').trigger('submit.prevent');
    await flushPromises();

    const errors = wrapper.findAll('[role="alert"]');
    expect(errors.length).toBeGreaterThanOrEqual(2);
  });

  it('shows a "data found" notice when a prior user is returned from the server', async () => {
    vi.spyOn(UserService, 'getExistingUser').mockResolvedValue({
      id: 'abc123',
      username: 'alice',
      intro: 'a'.repeat(60),
    });

    const wrapper = mount(UserEntryForm, { global: { plugins: buildPlugins() } });
    await flushPromises();

    const notice = wrapper.find('[role="alert"]');
    expect(notice.exists()).toBe(true);
    const nameInput = wrapper.find<HTMLInputElement>('input#name');
    expect(nameInput.element.value).toBe('alice');
  });

  it('emits user-set-success when the server accepts a valid submission', async () => {
    const addUserSpy = vi
      .spyOn(UserService, 'addUserToServer')
      .mockResolvedValue({ id: 'new-id', username: 'alice', intro: 'a'.repeat(60) });

    const wrapper = mount(UserEntryForm, { global: { plugins: buildPlugins() } });
    await flushPromises();

    await wrapper.find<HTMLInputElement>('input#name').setValue('alice');
    await wrapper.find<HTMLTextAreaElement>('textarea#intro').setValue('a'.repeat(60));
    await wrapper.find('form').trigger('submit.prevent');
    await flushPromises();

    expect(addUserSpy).toHaveBeenCalledOnce();
    const emitted = wrapper.emitted('user-set-success');
    expect(emitted).toBeTruthy();
    expect(emitted?.[0]?.[0]).toMatchObject({ id: 'new-id', username: 'alice' });
  });
});
