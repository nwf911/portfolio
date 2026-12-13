// Serves the built Worker (dist/worker.mjs) on 127.0.0.1 for the browser tests.
// Usage: node tools/serve-worker.mjs [port]   (build first: node build.mjs)
// Kept out of test/, where `node --test` would start it as a test and never finish.
import http from 'node:http';
import { fileURLToPath, pathToFileURL } from 'node:url';

const port = Number(process.argv[2] || 8812);
const file = fileURLToPath(new URL('../dist/worker.mjs', import.meta.url));
const worker = (await import(pathToFileURL(file).href)).default;

const server = http.createServer(async (request, response) => {
  const reply = await worker.fetch(new Request(`http://127.0.0.1:${port}${request.url}`, { method: request.method }));
  response.writeHead(reply.status, Object.fromEntries(reply.headers));
  response.end(Buffer.from(await reply.arrayBuffer()));
});
server.listen(port, '127.0.0.1', () => console.log(`serving on ${server.address().port}`));
