import { resolve } from 'node:path';
import { createServer } from './server.ts';

const { PORT = '3000', HOST = '127.0.0.1', CLIENT_DIR, TRUST_PROXY } = process.env;

const app = await createServer({
  clientDir: CLIENT_DIR ? resolve(CLIENT_DIR) : undefined,
  trustProxy: TRUST_PROXY === '1',
});
await app.listen({ port: Number(PORT), host: HOST });
console.log(`Muvuki listening on http://${HOST}:${PORT}`);

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    setTimeout(() => process.exit(1), 5_000).unref();
    void app.close().then(() => process.exit(0));
  });
}
