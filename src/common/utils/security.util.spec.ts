import { redactSensitiveData, sha256Hash } from './security.util';

describe('security.util', () => {
  it('produces deterministic 64-char sha256 hashes', () => {
    const hashA = sha256Hash('sample-token');
    const hashB = sha256Hash('sample-token');
    expect(hashA).toBe(hashB);
    expect(hashA).toHaveLength(64);
  });

  it('redacts sensitive fields recursively without mutating safe fields', () => {
    const input = {
      email: 'admin@kannuruniversity.ac.in',
      password: 'plain-password',
      nested: {
        refreshToken: 'secret-refresh',
        passwordHash: '$2a$12$abc',
        role: 'SUPER_ADMIN',
      },
    };

    const output = redactSensitiveData(input) as Record<string, unknown>;
    expect(output.email).toBe('admin@kannuruniversity.ac.in');
    expect(output.password).toBe('[REDACTED]');
    expect((output.nested as Record<string, unknown>).refreshToken).toBe(
      '[REDACTED]',
    );
    expect((output.nested as Record<string, unknown>).passwordHash).toBe(
      '[REDACTED]',
    );
    expect((output.nested as Record<string, unknown>).role).toBe('SUPER_ADMIN');
  });
});
