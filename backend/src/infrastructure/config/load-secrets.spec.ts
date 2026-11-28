import { GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';
import { loadSecretsIntoEnv } from './load-secrets';

const clientWith = (secrets: Record<string, unknown>) => ({
  send: jest.fn((command: GetSecretValueCommand) => {
    const value = secrets[command.input.SecretId as string];
    return Promise.resolve({ SecretString: value === undefined ? undefined : JSON.stringify(value) });
  }),
});

describe('loadSecretsIntoEnv', () => {
  it('does nothing when no secrets are configured', async () => {
    const env: Record<string, string | undefined> = {};
    const client = clientWith({});
    await loadSecretsIntoEnv(env, client);
    expect(client.send).not.toHaveBeenCalled();
    expect(env).toEqual({});
  });

  it('loads the database and payment secrets into the environment', async () => {
    const env: Record<string, string | undefined> = {
      DB_SECRET_ARN: 'arn:db',
      PAYMENT_SECRET_ID: 'checkout/payment',
    };
    await loadSecretsIntoEnv(
      env,
      clientWith({
        'arn:db': { host: 'db.aws', port: 5432, username: 'app', password: 'pw', dbname: 'checkout' },
        'checkout/payment': {
          PAYMENT_API_URL: 'https://gateway',
          PAYMENT_PRIVATE_KEY: 'prv_test',
          OTHER: 'ignored',
        },
      }),
    );
    expect(env).toMatchObject({
      DB_HOST: 'db.aws',
      DB_PORT: '5432',
      DB_USER: 'app',
      DB_PASSWORD: 'pw',
      DB_NAME: 'checkout',
      PAYMENT_API_URL: 'https://gateway',
      PAYMENT_PRIVATE_KEY: 'prv_test',
    });
    expect(env.OTHER).toBeUndefined();
  });

  it('keeps DB_NAME when the secret has no dbname', async () => {
    const env: Record<string, string | undefined> = { DB_SECRET_ARN: 'arn:db', DB_NAME: 'checkout' };
    await loadSecretsIntoEnv(
      env,
      clientWith({ 'arn:db': { host: 'h', port: 5432, username: 'u', password: 'p' } }),
    );
    expect(env.DB_NAME).toBe('checkout');
  });

  it('fails when a secret is empty', async () => {
    await expect(
      loadSecretsIntoEnv({ PAYMENT_SECRET_ID: 'missing' }, clientWith({})),
    ).rejects.toThrow('Secret missing is empty');
  });
});
