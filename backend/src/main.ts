import { dirname, join, resolve } from 'node:path';
import { createServer } from './server.ts';

const {
  PORT = '3000',
  HOST = '127.0.0.1',
  CLIENT_DIR,
  TRUST_PROXY,
  STATE_FILE,
  DATA_FILE = STATE_FILE && join(dirname(STATE_FILE), 'muvuki.db'),
  RELEASE,
} = process.env;

const { app, hub } = await createServer({
  clientDir: CLIENT_DIR ? resolve(CLIENT_DIR) : undefined,
  trustProxy: TRUST_PROXY === '1',
  stateFile: STATE_FILE,
  dataFile: DATA_FILE,
  release: RELEASE,
});
await app.listen({ port: Number(PORT), host: HOST });
console.log(`Muvuki listening on http://${HOST}:${PORT}`);

// Quem publica manda este sinal, espera `playing` zerar em /api/health e só então troca o servidor.
process.on('SIGUSR2', () => hub.announceUpdate());

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    setTimeout(() => process.exit(1), 5_000).unref();
    void app.close().then(() => process.exit(0));
  });
}
