import { afterEach, describe, expect, it, vi } from 'vitest';
import { SocketService } from '../../../src/services/socket.service';

/**
 * A stand-in for the Socket.IO server: io.in(target).socketsLeave(room) is recorded
 * as "target left room".
 */
const useFakeServer = (userSockets: Record<number, string[]>) => {
  const left: string[] = [];
  const io = {
    in: vi.fn((target: string) => ({
      socketsLeave: (room: string) => left.push(`${target} left ${room}`),
    })),
  };
  Reflect.set(SocketService, 'io', io);
  Reflect.set(SocketService, 'userSockets', new Map(Object.entries(userSockets).map(([id, ids]) => [Number(id), new Set(ids)])));
  return left;
};

describe('SocketService chat rooms', () => {
  afterEach(() => {
    Reflect.set(SocketService, 'io', null);
    Reflect.set(SocketService, 'userSockets', new Map());
  });

  it('takes a removed user out of the project room on every open tab', () => {
    const left = useFakeServer({ 4: ['tab-a', 'tab-b'], 6: ['tab-c'] });

    SocketService.removeUserFromProjectRoom(4, 10);

    expect(left).toEqual(['tab-a left project_10', 'tab-b left project_10']);
  });

  it('does nothing for a user who is not connected', () => {
    const left = useFakeServer({ 6: ['tab-c'] });

    SocketService.removeUserFromProjectRoom(4, 10);

    expect(left).toEqual([]);
  });

  it('empties the whole room of a deleted project', () => {
    const left = useFakeServer({ 4: ['tab-a'] });

    SocketService.closeProjectRoom(10);

    expect(left).toEqual(['project_10 left project_10']);
  });

  it('is safe to call before the live server has started', () => {
    expect(() => SocketService.closeProjectRoom(10)).not.toThrow();
    expect(() => SocketService.removeUserFromProjectRoom(4, 10)).not.toThrow();
  });
});
