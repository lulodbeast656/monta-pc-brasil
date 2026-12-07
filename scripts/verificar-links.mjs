// Conferência de links internos do site gerado.
// Uso: node scripts/verificar-links.mjs
// Lê todos os .html de dist/ e confere que cada href interno aponta para um arquivo existente.

import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');

async function listarHtml(pasta) {
  const saida = [];
  const entradas = await readdir(pasta, { withFileTypes: true });
  for (const entrada of entradas) {
    const completo = path.join(pasta, entrada.name);
    if (entrada.isDirectory()) saida.push(...(await listarHtml(completo)));
    else if (entrada.name.endsWith('.html')) saida.push(completo);
  }
  return saida;
}

async function existe(arquivo) {
  try {
    const info = await stat(arquivo);
    return info.isFile();
  } catch {
    return false;
  }
}

export async function verificarLinks() {
  const arquivos = await listarHtml(raiz);
  const base = process.env.SITE_BASE || '';
  const problemas = [];
  let totalLinks = 0;

  for (const arquivo of arquivos) {
    const html = await readFile(arquivo, 'utf8');
    const atributos = [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1]);
    for (const bruto of atributos) {
      if (/^(https?:|mailto:|tel:|data:|#|javascript:)/i.test(bruto)) continue;
      totalLinks++;
      let interno = bruto.split('#')[0].split('?')[0];
      if (!interno) continue;
      if (base && interno.startsWith(base)) interno = interno.slice(base.length) || '/';
      if (!interno.startsWith('/')) continue; // caminho relativo: fora do escopo desta checagem
      const destino = path.join(raiz, decodeURIComponent(interno));
      const arquivoDestino = interno.endsWith('/') ? path.join(destino, 'index.html') : destino;
      if (!(await existe(arquivoDestino))) {
        problemas.push(`${path.relative(raiz, arquivo).replace(/\\/g, '/')} → ${bruto}`);
      }
    }
  }

  return { arquivos: arquivos.length, totalLinks, problemas };
}

const executandoDireto = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (executandoDireto) {
  const { arquivos, totalLinks, problemas } = await verificarLinks();
  console.log(`Arquivos HTML: ${arquivos}`);
  console.log(`Links internos conferidos: ${totalLinks}`);
  if (problemas.length) {
    console.log(`\n${problemas.length} link(s) quebrado(s):`);
    for (const p of problemas.slice(0, 50)) console.log('  ' + p);
    process.exit(1);
  }
  console.log('\nNenhum link interno quebrado.');
}
