// Testes das ferramentas e do site gerado. Uso: node scripts/testar.mjs
// Confere a base de peças, roda as ferramentas com casos reais (direto e serializado,
// como no navegador) e verifica as páginas de dist/.

import { readdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { carregarPecas, lojasParaCliente, TIPOS } from '../lib/dados.mjs';
import { afiliados } from '../config.mjs';
import { verificarLinks } from './verificar-links.mjs';

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

let falhas = 0;
let total = 0;

function ok(condicao, mensagem) {
  total++;
  if (!condicao) {
    falhas++;
    console.log(`  FALHA ${mensagem}`);
  }
  return condicao;
}

function reconstruir(fn) {
  return (0, eval)('(function ' + fn.toString() + ')');
}

function temCodigo(lista, codigo) {
  return lista.some((x) => x.codigo === codigo);
}

// ---------------------------------------------------------------- base de peças

const MINIMOS = { cpu: 20, placaMae: 20, memoria: 12, gpu: 20, fonte: 12, gabinete: 12, cooler: 10, ssd: 10 };

const { listas, porId } = await carregarPecas();

console.log('Base de peças');
for (const tipo of TIPOS) {
  ok(listas[tipo].length >= MINIMOS[tipo], `${tipo}: esperado no mínimo ${MINIMOS[tipo]}, encontrado ${listas[tipo].length}`);
  const ids = new Set();
  for (const peca of listas[tipo]) {
    ok(!ids.has(peca.id), `${tipo}: id repetido "${peca.id}"`);
    ids.add(peca.id);
    ok(typeof peca.nome === 'string' && peca.nome.length > 2, `${tipo}/${peca.id}: nome inválido`);
    ok(typeof peca.termoBusca === 'string' && peca.termoBusca.length > 2, `${tipo}/${peca.id}: termoBusca ausente`);
    ok(!('preco' in peca) && !('precoEstimado' in peca), `${tipo}/${peca.id}: campo de preço não é permitido`);
  }
}
for (const tipo of Object.keys(MINIMOS)) {
  ok(Array.isArray(listas[tipo]), `tipo "${tipo}" ausente em data/pecas.json`);
}
ok(Object.keys(porId.cpu).length === listas.cpu.length, 'mapa porId inconsistente');

// Campos obrigatórios por tipo
for (const p of listas.cpu) {
  ok(['AM4', 'AM5', 'LGA1200', 'LGA1700'].includes(p.socket), `cpu/${p.id}: socket inválido`);
  ok(['DDR4', 'DDR5', 'ambos'].includes(p.memoriaSuportada), `cpu/${p.id}: memoriaSuportada inválida`);
  ok(typeof p.videoIntegrado === 'boolean', `cpu/${p.id}: videoIntegrado inválido`);
  ok(Number.isFinite(p.tdpWatts) && p.tdpWatts > 0, `cpu/${p.id}: tdpWatts inválido`);
}
for (const p of listas.placaMae) {
  ok(['DDR4', 'DDR5'].includes(p.memoria), `placaMae/${p.id}: memoria inválida`);
  ok(['ATX', 'mATX', 'ITX'].includes(p.formato), `placaMae/${p.id}: formato inválido`);
  ok(Number.isInteger(p.slotsM2) && p.slotsM2 >= 1, `placaMae/${p.id}: slotsM2 inválido`);
}
for (const p of listas.memoria) {
  ok(['DDR4', 'DDR5'].includes(p.tipo), `memoria/${p.id}: tipo inválido`);
  ok(p.capacidadeGB > 0 && p.frequenciaMHz > 0, `memoria/${p.id}: capacidade/frequência inválidas`);
}
for (const p of listas.gpu) {
  ok(p.comprimentoMm > 0 && p.consumoWatts > 0 && p.slotsOcupados > 0, `gpu/${p.id}: medidas inválidas`);
  ok(typeof p.chip === 'string' && p.chip.length > 0, `gpu/${p.id}: chip ausente`);
}
for (const p of listas.fonte) {
  ok(['ATX', 'SFX'].includes(p.formato), `fonte/${p.id}: formato inválido`);
  ok(p.potenciaWatts > 0, `fonte/${p.id}: potência inválida`);
}
for (const p of listas.gabinete) {
  ok(Array.isArray(p.formatosPlaca) && p.formatosPlaca.length > 0, `gabinete/${p.id}: formatosPlaca inválido`);
  ok(p.gpuMaxMm > 0 && p.coolerMaxMm > 0, `gabinete/${p.id}: limites inválidos`);
  ok(['ATX', 'SFX'].includes(p.fonteFormato), `gabinete/${p.id}: fonteFormato inválido`);
}
for (const p of listas.cooler) {
  ok(Array.isArray(p.sockets) && p.sockets.length > 0, `cooler/${p.id}: sockets inválido`);
  ok(p.alturaMm > 0 && p.tdpSuportadoWatts > 0, `cooler/${p.id}: altura/TDP inválidos`);
}
for (const p of listas.ssd) {
  ok(['M.2 NVMe', 'SATA'].includes(p.formato), `ssd/${p.id}: formato inválido`);
  ok(p.capacidadeGB > 0, `ssd/${p.id}: capacidade inválida`);
}
console.log(`  ok ${TIPOS.map((t) => `${t}: ${listas[t].length}`).join(', ')}`);

// ---------------------------------------------------------------- ferramentas

const arquivos = (await readdir(path.join(raiz, 'tools'))).filter((a) => a.endsWith('.mjs'));
const ferramentas = {};
for (const arquivo of arquivos) {
  const mod = await import(pathToFileURL(path.join(raiz, 'tools', arquivo)).href);
  ferramentas[mod.default.slug] = mod.default;
}

function prepararDados() {
  globalThis.DADOS = { ...porId, lojas: lojasParaCliente(), amazonTag: afiliados.amazonTag };
}

// Cada caso roda duas vezes: direto do módulo e a partir do texto serializado.
function rodar(ferramenta, entrada) {
  const direto = (prepararDados(), ferramenta.calcular(entrada));
  const calc = reconstruir(ferramenta.calcular);
  const serializado = (prepararDados(), calc(entrada));
  const fmt = reconstruir(ferramenta.formatar);
  const saida = (prepararDados(), fmt(entrada, serializado, (n, c) => Number(n).toFixed(c === undefined ? 2 : c)));
  return { direto, serializado, saida };
}

function conferirFormato(slug, saida) {
  ok(saida && saida.destaque && saida.destaque.valor, `${slug}: formatar() sem destaque`);
  ok(Array.isArray(saida.linhas) && saida.linhas.length > 0, `${slug}: formatar() sem linhas`);
}

const BASE = {
  cpu: 'cpu-ryzen-5-5600',
  placaMae: 'pm-msi-b550m-pro-vdh',
  memoria: 'mem-kingston-fury-16-ddr4-3200',
  gpu: 'gpu-msi-rtx-3060-ventus',
  cooler: 'cooler-deepcool-ak400',
  gabinete: 'gab-cm-masterbox-q300l',
  fonte: 'fonte-corsair-cx650',
  outros: 60,
  margem: 30
};

const CASOS_COMPAT = [
  {
    nome: 'Ryzen 5 5600 + B550 + DDR4: sem erro de socket nem de memória',
    entrada: { ...BASE },
    semCodigos: ['socket', 'memoria-placa', 'memoria-cpu'],
    semProblemas: true,
    semAlertas: true
  },
  {
    nome: 'Ryzen 5 5600 + B650 + DDR4: erro de memória',
    entrada: { ...BASE, placaMae: 'pm-gigabyte-b650m-ds3h' },
    codigos: ['memoria-placa', 'socket']
  },
  {
    nome: 'CPU AM5 + placa-mãe AM4: erro de socket',
    entrada: { ...BASE, cpu: 'cpu-ryzen-5-7600', memoria: 'mem-kingston-fury-32-ddr5-5600', placaMae: 'pm-gigabyte-b550m-ds3h' },
    codigos: ['socket']
  },
  {
    nome: 'GPU de 320 mm + gabinete com limite de 300 mm: erro',
    entrada: { ...BASE, gpu: 'gpu-powercolor-rx-7800-xt-red-devil', gabinete: 'gab-pichau-hx100', cooler: 'cooler-deepcool-ag400' },
    codigos: ['gpu-comprimento']
  },
  {
    nome: 'Cooler de 160 mm + gabinete com limite de 155 mm: erro',
    entrada: { ...BASE, gpu: 'nenhum', cooler: 'cooler-deepcool-ak620', gabinete: 'gab-pichau-hx100' },
    codigos: ['cooler-altura']
  },
  {
    nome: 'Consumo total de 450 W com fonte de 500 W: alerta de fonte insuficiente',
    entrada: { ...BASE, outros: 215, fonte: 'fonte-thermaltake-smart-500' },
    consumo: 450,
    alertas: ['fonte-margem']
  },
  {
    nome: 'Fonte SFX em gabinete ATX: erro de formato da fonte',
    entrada: { ...BASE, fonte: 'fonte-corsair-sf750' },
    codigos: ['fonte-formato']
  },
  {
    nome: 'Cooler sem suporte ao socket: erro',
    entrada: { ...BASE, cooler: 'cooler-noctua-nh-l9a-am5' },
    codigos: ['cooler-socket']
  },
  {
    nome: 'Placa-mãe ATX em gabinete mATX: erro de formato',
    entrada: { ...BASE, placaMae: 'pm-asus-tuf-b550-plus' },
    codigos: ['formato-placa']
  },
  {
    nome: 'CPU sem vídeo integrado e sem placa de vídeo: alerta',
    entrada: { ...BASE, gpu: 'nenhum' },
    alertas: ['sem-video']
  },
  {
    nome: 'Cooler abaixo do TDP do processador: alerta',
    entrada: { ...BASE, cpu: 'cpu-i7-14700k', placaMae: 'pm-msi-pro-z790-p', memoria: 'mem-corsair-vengeance-32-ddr5-6000', cooler: 'cooler-intel-laminar-rm1', gabinete: 'gab-nzxt-h7-flow' },
    alertas: ['cooler-tdp']
  }
];

console.log('\nFerramenta: compatibilidade');
for (const caso of CASOS_COMPAT) {
  const f = ferramentas.compatibilidade;
  if (!ok(!!f, 'ferramenta compatibilidade não encontrada')) continue;
  let resultado;
  try {
    resultado = rodar(f, caso.entrada);
  } catch (erro) {
    ok(false, `${caso.nome}: exceção ${erro.message}`);
    continue;
  }
  for (const [rotulo, r] of [['direto', resultado.direto], ['serializado', resultado.serializado]]) {
    for (const codigo of caso.codigos || []) {
      ok(temCodigo(r.problemas, codigo), `${caso.nome} (${rotulo}): esperava problema "${codigo}", obtidos [${r.problemas.map((p) => p.codigo).join(', ')}]`);
    }
    for (const codigo of caso.semCodigos || []) {
      ok(!temCodigo(r.problemas, codigo), `${caso.nome} (${rotulo}): não esperava problema "${codigo}"`);
    }
    for (const codigo of caso.alertas || []) {
      ok(temCodigo(r.alertas, codigo), `${caso.nome} (${rotulo}): esperava alerta "${codigo}", obtidos [${r.alertas.map((a) => a.codigo).join(', ')}]`);
    }
    if (caso.semProblemas) ok(r.problemas.length === 0, `${caso.nome} (${rotulo}): esperava zero problemas`);
    if (caso.semAlertas) ok(r.alertas.length === 0, `${caso.nome} (${rotulo}): esperava zero alertas, obtidos [${r.alertas.map((a) => a.codigo).join(', ')}]`);
    if (caso.consumo !== undefined) {
      ok(r.consumo === caso.consumo, `${caso.nome} (${rotulo}): consumo esperado ${caso.consumo}, obtido ${r.consumo}`);
    }
    // O resultado direto e o serializado precisam ser equivalentes.
    ok(JSON.stringify(r.problemas) === JSON.stringify(resultado.direto.problemas), `${caso.nome} (${rotulo}): problemas divergem do cálculo direto`);
  }
  conferirFormato('compatibilidade', resultado.saida);
  const nProblemas = resultado.serializado.problemas.length;
  const nAlertas = resultado.serializado.alertas.length;
  const esperado =
    nProblemas > 0
      ? nProblemas === 1
        ? '1 problema'
        : `${nProblemas} problemas`
      : nAlertas > 0
        ? `Compatível, com ${nAlertas === 1 ? '1 alerta' : nAlertas + ' alertas'}`
        : 'Compatível';
  ok(resultado.saida.destaque.valor === esperado, `${caso.nome}: destaque inesperado "${resultado.saida.destaque.valor}" (esperado "${esperado}")`);
  console.log(`  ok ${caso.nome} → ${resultado.saida.destaque.valor}`);
}

console.log('\nFerramenta: fonte');
const CASOS_FONTE = [
  {
    nome: 'Ryzen 5 5600 + RTX 3060 + 60 W, margem 30%',
    entrada: { cpu: 'cpu-ryzen-5-5600', gpu: 'gpu-msi-rtx-3060-ventus', outros: 60, margem: 30, formato: 'qualquer', certificacao: 'qualquer' },
    consumo: 295,
    recomendada: 450
  },
  {
    nome: 'Sem placa de vídeo',
    entrada: { cpu: 'cpu-ryzen-5-5600g', gpu: 'nenhum', outros: 60, margem: 30, formato: 'qualquer', certificacao: 'qualquer' },
    consumo: 125,
    recomendada: 450
  },
  {
    nome: 'Ryzen 9 9800X3D + RTX 5070, margem 30%',
    entrada: { cpu: 'cpu-ryzen-9-9800x3d', gpu: 'gpu-msi-rtx-5070-ventus', outros: 60, margem: 30, formato: 'qualquer', certificacao: 'qualquer' },
    consumo: 430,
    recomendada: 600
  },
  {
    nome: 'Filtro SFX + Gold',
    entrada: { cpu: 'cpu-ryzen-5-7600', gpu: 'gpu-msi-rtx-4060-ventus', outros: 60, margem: 30, formato: 'SFX', certificacao: '80 Plus Gold' },
    consumo: 240,
    recomendada: 450,
    candidatasSfx: true
  },
  {
    nome: 'Consumo de 450 W com margem de 30% pede 600 W',
    entrada: { cpu: 'cpu-ryzen-5-5600', gpu: 'gpu-msi-rtx-3060-ventus', outros: 215, margem: 30, formato: 'qualquer', certificacao: 'qualquer' },
    consumo: 450,
    recomendada: 600
  }
];

for (const caso of CASOS_FONTE) {
  const f = ferramentas.fonte;
  if (!ok(!!f, 'ferramenta fonte não encontrada')) continue;
  let resultado;
  try {
    resultado = rodar(f, caso.entrada);
  } catch (erro) {
    ok(false, `${caso.nome}: exceção ${erro.message}`);
    continue;
  }
  for (const [rotulo, r] of [['direto', resultado.direto], ['serializado', resultado.serializado]]) {
    ok(r.consumo === caso.consumo, `${caso.nome} (${rotulo}): consumo esperado ${caso.consumo}, obtido ${r.consumo}`);
    ok(r.recomendada === caso.recomendada, `${caso.nome} (${rotulo}): potência esperada ${caso.recomendada}, obtida ${r.recomendada}`);
    ok(r.candidatas.length > 0, `${caso.nome} (${rotulo}): nenhuma fonte candidata`);
    if (caso.candidatasSfx) {
      ok(r.candidatas.every((c) => c.formato === 'SFX'), `${caso.nome} (${rotulo}): candidata fora do formato SFX`);
    }
    ok(r.candidatas.every((c) => c.potenciaWatts >= r.necessario), `${caso.nome} (${rotulo}): candidata abaixo do mínimo`);
  }
  conferirFormato('fonte', resultado.saida);
  console.log(`  ok ${caso.nome} → ${resultado.saida.destaque.valor}`);
}

console.log('\nFerramenta: onde-comprar');
{
  const f = ferramentas['onde-comprar'];
  if (ok(!!f, 'ferramenta onde-comprar não encontrada')) {
    const resultado = rodar(f, { termo: 'placa de video rtx 4060' });
    ok(resultado.serializado.termo === 'placa de video rtx 4060', 'onde-comprar: termo normalizado incorreto');
    ok(resultado.serializado.lojas.length === 6, `onde-comprar: esperado 6 lojas, obtido ${resultado.serializado.lojas.length}`);
    ok(resultado.saida.links.length === 6, 'onde-comprar: esperado 6 links');
    ok(
      resultado.saida.links.every((l) => l.url.includes(encodeURIComponent('placa de video rtx 4060'))),
      'onde-comprar: link sem o termo de busca'
    );
    ok(resultado.saida.links.every((l) => /^https:\/\//.test(l.url)), 'onde-comprar: link que não é https');
    conferirFormato('onde-comprar', resultado.saida);
    console.log(`  ok busca por "${resultado.serializado.termo}" → ${resultado.saida.destaque.valor}`);
  }
}

// ---------------------------------------------------------------- site gerado

console.log('\nSite gerado (dist/)');
if (!existsSync(path.join(raiz, 'dist'))) {
  console.log('  aviso: dist/ ainda não gerado — rode "npm run build"');
} else {
  const obrigatorias = [
    'index.html',
    'categorias/index.html',
    'categoria/ferramentas/index.html',
    'categoria/lojas/index.html',
    'compatibilidade/index.html',
    'fonte/index.html',
    'onde-comprar/index.html',
    'como-escolher/index.html',
    'montagens/index.html',
    'comparador/index.html',
    'pecas/index.html',
    'sobre/index.html',
    'contato/index.html',
    'privacidade/index.html',
    'termos/index.html',
    'aviso-afiliados/index.html',
    'sitemap.xml',
    'robots.txt',
    'assets/calc.js',
    'assets/style.css',
    'assets/favicon.svg'
  ];
  for (const rel of obrigatorias) {
    ok(existsSync(path.join(raiz, 'dist', rel)), `dist/${rel} não foi gerado`);
  }

  for (const slug of ['compatibilidade', 'fonte', 'onde-comprar']) {
    const html = await readFile(path.join(raiz, 'dist', slug, 'index.html'), 'utf8');
    for (const termo of ['window.FERRAMENTA', 'assets/calc.js', 'id="form"', 'id="resultado"', 'window.DADOS']) {
      ok(html.includes(termo), `dist/${slug}/index.html não contém "${termo}"`);
    }
  }

  const home = await readFile(path.join(raiz, 'dist', 'index.html'), 'utf8');
  ok(home.includes('links de parceria'), 'home sem aviso de publicidade');
  ok(home.includes('Dados de referência'), 'home sem aviso de dados de referência');

  // Nenhuma página pode prometer preço ou desempenho.
  const htmls = [];
  async function listar(pasta) {
    for (const entrada of await readdir(pasta, { withFileTypes: true })) {
      const completo = path.join(pasta, entrada.name);
      if (entrada.isDirectory()) await listar(completo);
      // Arquivos de verificação do Google (copiados de public/) não são páginas do site.
      else if (entrada.name.endsWith('.html') && !/^google[0-9a-f]+\.html$/i.test(entrada.name)) htmls.push(completo);
    }
  }
  await listar(path.join(raiz, 'dist'));
  const proibidos = ['R$ ', 'melhor preço', 'preço mais baixo', 'mais barato', 'garantimos', 'o melhor desempenho'];
  for (const arquivo of htmls) {
    const html = await readFile(arquivo, 'utf8');
    for (const termo of proibidos) {
      ok(!html.includes(termo), `${path.relative(raiz, arquivo)}: contém "${termo}", que promete preço ou desempenho`);
    }
    ok(!/R\$\s?\d/.test(html), `${path.relative(raiz, arquivo)}: contém valor em reais`);
    ok(html.includes('links de parceria'), `${path.relative(raiz, arquivo)}: sem aviso de publicidade no rodapé`);
  }
  console.log(`  ok ${htmls.length} páginas HTML conferidas`);

  const { arquivos: nArquivos, totalLinks, problemas } = await verificarLinks();
  ok(problemas.length === 0, `links quebrados em dist/: ${problemas.slice(0, 10).join(' | ')}`);
  console.log(`  ok ${totalLinks} links internos em ${nArquivos} páginas, nenhum quebrado`);
}

console.log(falhas === 0 ? `\nTodos os ${total} testes passaram.` : `\n${falhas} falha(s) em ${total} verificações.`);
process.exit(falhas === 0 ? 0 : 1);
