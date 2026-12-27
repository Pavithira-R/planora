import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EmailService } from '../../../src/services/email.service';

const SECRET_EMAIL = {
  to: 'jane@example.com',
  subject: 'Password Reset Verification Code',
  text: 'Your reset code is 482913',
};

describe('EmailService.sendEmail without SMTP settings', () => {
  let logged: string;

  beforeEach(() => {
    vi.stubEnv('SMTP_USER', '');
    vi.stubEnv('SMTP_PASS', '');
    logged = '';
    const capture = (...args: unknown[]) => {
      logged += args.join(' ') + '\n';
    };
    vi.spyOn(console, 'log').mockImplementation(capture);
    vi.spyOn(console, 'warn').mockImplementation(capture);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('in production, does not print the email contents to the log', async () => {
    vi.stubEnv('NODE_ENV', 'production');

    await EmailService.sendEmail(SECRET_EMAIL);

    expect(logged).toContain('was not sent');
    expect(logged).not.toContain('482913');
  });

  it('in development, prints the email to the log so it can be read locally', async () => {
    vi.stubEnv('NODE_ENV', 'development');

    await EmailService.sendEmail(SECRET_EMAIL);

    expect(logged).toContain('482913');
  });
});
