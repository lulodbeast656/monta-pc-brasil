// Servidor estático mínimo para conferir o site antes de publicar.
// Uso: node scripts/servir.mjs [porta]

import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const porta = Number(process.argv[2] || 4173);

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml'
};

http
  .createServer(async (req, res) => {
    try {
      let caminho = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      if (caminho.endsWith('/')) caminho += 'index.html';
      const arquivo = path.join(raiz, caminho);
      if (!arquivo.startsWith(raiz)) throw new Error('fora da pasta');
      const info = await stat(arquivo);
      if (info.isDirectory()) throw new Error('pasta');
      const corpo = await readFile(arquivo);
      res.writeHead(200, { 'content-type': TIPOS[path.extname(arquivo)] || 'application/octet-stream' });
      res.end(corpo);
    } catch {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('Não encontrado');
    }
  })
  .listen(porta, () => {
    console.log(`Site em http://localhost:${porta}/`);
  });
