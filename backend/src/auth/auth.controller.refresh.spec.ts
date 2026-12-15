import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

/**
 * Refresh-token rules (2026-12-15):
 * - a token whose id is still on the user's list rotates normally;
 * - a revoked / already-used token is rejected, unless it was rotated within
 *   the grace window (parallel refreshes from one client);
 * - tokens are returned in JSON only to body-transport (mobile) callers.
 */
describe('AuthController.refresh', () => {
  const decoded = { sub: 'u1', email: 'a@b.c', role: 'user', jti: 'old' };

  function setup(opts: { active: boolean; inGrace: boolean }) {
    const authService = {
      verifyRefreshToken: jest.fn(async (t: string) => (t === 'new-refresh' ? { jti: 'new' } : decoded)),
      getUserById: jest.fn(async () => ({ _id: 'u1' })),
      isRefreshTokenValid: jest.fn(async () => opts.active),
      wasRefreshTokenRecentlyRotated: jest.fn(async () => opts.inGrace),
      invalidateRefreshToken: jest.fn(async () => undefined),
      markRefreshTokenRotated: jest.fn(async () => undefined),
      generateAccessToken: jest.fn(async () => 'new-access'),
      generateRefreshToken: jest.fn(async () => 'new-refresh'),
      addRefreshToken: jest.fn(async () => undefined),
    };
    const controller = new AuthController(
      {} as any,
      authService as unknown as AuthService,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
    );
    const res = { cookie: jest.fn(), clearCookie: jest.fn() };
    return { controller, authService, res };
  }

  it('rotates an active token for a mobile caller and returns the new pair', async () => {
    const { controller, authService, res } = setup({ active: true, inGrace: false });
    const out = await controller.refresh({ cookies: {} }, { refreshToken: 'old-refresh' }, res as any);
    expect(out).toEqual({ success: true, message: 'Token refreshed', accessToken: 'new-access', refreshToken: 'new-refresh' });
    expect(authService.invalidateRefreshToken).toHaveBeenCalledWith('u1', 'old');
    expect(authService.markRefreshTokenRotated).toHaveBeenCalledWith('old');
    // grace entry must exist before the id disappears (parallel-request safety)
    expect(authService.markRefreshTokenRotated.mock.invocationCallOrder[0]).toBeLessThan(
      authService.invalidateRefreshToken.mock.invocationCallOrder[0],
    );
    expect(authService.addRefreshToken).toHaveBeenCalledWith('u1', 'new');
  });

  it('never returns tokens in JSON to a cookie (web) caller', async () => {
    const { controller, res } = setup({ active: true, inGrace: false });
    const out = await controller.refresh({ cookies: { refreshToken: 'old-refresh' } }, {}, res as any);
    expect(out).toEqual({ success: true, message: 'Token refreshed' });
    expect(res.cookie).toHaveBeenCalledTimes(2);
  });

  it('rejects a revoked token and clears cookies', async () => {
    const { controller, authService, res } = setup({ active: false, inGrace: false });
    const out = await controller.refresh({ cookies: {} }, { refreshToken: 'old-refresh' }, res as any);
    expect(out).toEqual({ success: false, error: 'Invalid refresh token' });
    expect(authService.generateAccessToken).not.toHaveBeenCalled();
    expect(res.clearCookie).toHaveBeenCalledTimes(2);
  });

  it('accepts a token rotated within the grace window without rotating it again', async () => {
    const { controller, authService, res } = setup({ active: false, inGrace: true });
    const out = await controller.refresh({ cookies: { refreshToken: 'old-refresh' } }, {}, res as any);
    expect(out).toEqual({ success: true, message: 'Token refreshed' });
    expect(authService.invalidateRefreshToken).not.toHaveBeenCalled();
    expect(authService.markRefreshTokenRotated).not.toHaveBeenCalled();
  });
});

describe('AuthService.toPublicUser', () => {
  it('strips credentials, reset secrets and refresh-token ids', () => {
    const out = AuthService.toPublicUser({
      _id: 'u1', email: 'a@b.c', password: 'h', refreshTokens: ['x'],
      resetPasswordToken: 't', resetPasswordExpires: 1, __v: 0, isVerified: true,
    });
    expect(out).toEqual({ _id: 'u1', email: 'a@b.c', isVerified: true });
  });
});
