import { GetSecretValueCommand, SecretsManagerClient } from '@aws-sdk/client-secrets-manager';

type Env = Record<string, string | undefined>;

interface SecretsClient {
  send(command: GetSecretValueCommand): Promise<{ SecretString?: string }>;
}

const readJsonSecret = async (client: SecretsClient, secretId: string) => {
  const { SecretString } = await client.send(new GetSecretValueCommand({ SecretId: secretId }));
  if (!SecretString) throw new Error(`Secret ${secretId} is empty`);
  return JSON.parse(SecretString) as Record<string, string | number>;
};

/**
 * En AWS los secretos no van en variables de entorno en texto plano: la Lambda
 * los lee de Secrets Manager al arrancar y los pone en process.env antes de
 * iniciar Nest.
 *
 * - DB_SECRET_ARN: secreto generado por RDS ({ username, password, host, port, dbname }).
 * - PAYMENT_SECRET_ID: { PAYMENT_API_URL, PAYMENT_PRIVATE_KEY, PAYMENT_INTEGRITY_SECRET, ... }.
 */
export async function loadSecretsIntoEnv(
  env: Env = process.env,
  client: SecretsClient = new SecretsManagerClient({}),
): Promise<void> {
  if (env.DB_SECRET_ARN) {
    const db = await readJsonSecret(client, env.DB_SECRET_ARN);
    env.DB_HOST = String(db.host);
    env.DB_PORT = String(db.port);
    env.DB_USER = String(db.username);
    env.DB_PASSWORD = String(db.password);
    if (db.dbname) env.DB_NAME = String(db.dbname);
  }

  if (env.PAYMENT_SECRET_ID) {
    const payment = await readJsonSecret(client, env.PAYMENT_SECRET_ID);
    for (const [key, value] of Object.entries(payment)) {
      if (key.startsWith('PAYMENT_')) env[key] = String(value);
    }
  }
}
