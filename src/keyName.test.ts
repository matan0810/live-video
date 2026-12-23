import { describe, expect, it } from 'vitest';
import { keyName } from './keyName';

describe('keyName', () => {
  it('uses the physical key on a keyboard, whatever the layout', () => {
    expect(keyName({ code: 'KeyG', key: 'ע', keyCode: 71 })).toBe('KeyG');
  });

  it('knows a remote by its key when it sends no code', () => {
    expect(keyName({ code: '', key: 'ArrowUp', keyCode: 38 })).toBe('ArrowUp');
    expect(keyName({ code: '', key: 'Enter', keyCode: 13 })).toBe('Enter');
    expect(keyName({ code: '', key: '3', keyCode: 51 })).toBe('Digit3');
  });

  it('knows Back and the channel keys on Android, Samsung and LG televisions', () => {
    expect(keyName({ code: '', key: 'GoBack', keyCode: 0 })).toBe('Back');
    expect(keyName({ code: '', key: 'Unidentified', keyCode: 10009 })).toBe('Back');
    expect(keyName({ code: '', key: '', keyCode: 461 })).toBe('Back');
    expect(keyName({ code: 'ChannelUp', key: 'ChannelUp', keyCode: 427 })).toBe('ChannelUp');
  });
});
