import { describe, expect, it } from 'vitest';
import { effectScope, watch } from 'vue';
import StateManager from './state_manager';

describe('StateManager', () => {
  it('exposes reactive disclaimerShouldShow and errorMessage fields', () => {
    expect(typeof StateManager.disclaimerShouldShow).toBe('boolean');
    expect('errorMessage' in StateManager).toBe(true);
  });

  it('notifies watchers when errorMessage changes', async () => {
    const scope = effectScope();
    const seen: (string | null)[] = [];
    scope.run(() => {
      watch(
        () => StateManager.errorMessage,
        (val) => seen.push(val),
      );
    });
    StateManager.errorMessage = 'boom';
    await Promise.resolve();
    expect(seen).toContain('boom');
    StateManager.errorMessage = null;
    scope.stop();
  });
});
