// Gerador do site estático. Uso: node build.mjs
// Lê as ferramentas em tools/, os dados em data/ e escreve tudo em dist/.

import { readdir, mkdir, writeFile, readFile, rm, cp } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { site, categorias, tiposPeca, afiliados, AVISO_REFERENCIA } from './config.mjs';
import {
  pagina,
  paginaLegal,
  corpoFerramenta,
  corpoHome,
  corpoCategoria,
  corpoCategorias,
  scriptFerramenta,
  jsonLdFerramenta,
  esc,
  slugificar,
  absoluto,
  caminho,
  blocoAfiliados,
  blocoReferencia,
  blocoVerificacao,
  blocoCompraProduto
} from './lib/layout.mjs';
import {
  carregarPecas,
  opcoes,
  lojasParaCliente,
  verificarComFerramenta,
  nomeCurto,
  especificacoes,
  compativeis,
  TIPOS
} from './lib/dados.mjs';
import { corpoComoEscolher } from './lib/guias.mjs';

const raiz = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(raiz, 'dist');
const hoje = new Date().toISOString().slice(0, 10);

const paginas = []; // { url, prioridade }
let ferramentas = {};
let porId = {};
let listas = {};

async function escrever(caminhoRelativo, conteudo) {
  const destino = path.join(dist, caminhoRelativo);
  await mkdir(path.dirname(destino), { recursive: true });
  await writeFile(destino, conteudo, 'utf8');
}

function registrar(url, prioridade = '0.7') {
  paginas.push({ url, prioridade });
}

async function carregarFerramentas() {
  const pasta = path.join(raiz, 'tools');
  const arquivos = (await readdir(pasta)).filter((a) => a.endsWith('.mjs'));
  const lista = [];
  for (const arquivo of arquivos) {
    const mod = await import(pathToFileURL(path.join(pasta, arquivo)).href);
    lista.push(mod.default);
  }
  return lista.sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR'));
}

// Substitui os marcadores de opções ('cpu', 'placaMae', ...) pelas listas do catálogo.
function resolverCampos(ferramenta) {
  return ferramenta.campos.map((c) => {
    if (typeof c.opcoes !== 'string') return c;
    const { rotuloVazio, ...resto } = c;
    return { ...resto, opcoes: opcoes(listas[c.opcoes], c.opcoes, c.opcional, rotuloVazio) };
  });
}

// Injeta só as tabelas do catálogo que a ferramenta usa.
function dadosDaFerramenta(ferramenta) {
  const chaves = new Set(ferramenta.dadosExtras || []);
  for (const c of ferramenta.campos) {
    if (typeof c.opcoes === 'string') chaves.add(c.opcoes);
  }
  const dados = { lojas: lojasParaCliente(), amazonTag: afiliados.amazonTag };
  for (const chave of chaves) dados[chave] = porId[chave];
  return dados;
}

async function gerarFerramenta(ferramenta) {
  const canonical = absoluto(`/${ferramenta.slug}/`);
  const ferramentaFinal = { ...ferramenta, campos: resolverCampos(ferramenta) };
  const html = pagina({
    titulo: `${ferramenta.titulo} — ${site.nome}`,
    descricao: ferramenta.resumo,
    canonical,
    corpo: corpoFerramenta(ferramentaFinal, { extra: ferramenta.extra || '' }),
    dados: dadosDaFerramenta(ferramenta),
    scripts: [scriptFerramenta(ferramentaFinal)],
    jsonLd: jsonLdFerramenta(ferramenta, canonical)
  });
  await escrever(path.join(ferramenta.slug, 'index.html'), html);
  registrar(canonical, '0.9');
}

// ---------- Montagens prontas ----------

const ORDEM_PECAS = ['cpu', 'placaMae', 'memoria', 'gpu', 'cooler', 'fonte', 'gabinete', 'ssd'];

function linkVerificador(montagem) {
  const p = montagem.pecas;
  const qs = ['cpu', 'placaMae', 'memoria', 'gpu', 'cooler', 'gabinete', 'fonte']
    .map((k) => `${k}=${encodeURIComponent(p[k] || 'nenhum')}`)
    .join('&');
  return caminho('/compatibilidade/') + '?' + qs;
}

async function gerarMontagens(montagens) {
  const ferramenta = ferramentas.compatibilidade;
  const resumo = [];

  for (const m of montagens) {
    const p = m.pecas;
    const resultado = verificarComFerramenta(ferramenta, porId, {
      cpu: p.cpu,
      placaMae: p.placaMae,
      memoria: p.memoria,
      gpu: p.gpu,
      cooler: p.cooler,
      gabinete: p.gabinete,
      fonte: p.fonte,
      outros: 60,
      margem: 30
    });

    if (resultado.problemas.length > 0) {
      const lista = resultado.problemas.map((x) => `  - ${x.titulo}: ${x.detalhe}`).join('\n');
      throw new Error(`Montagem "${m.slug}" tem problema de compatibilidade:\n${lista}`);
    }

    const itens = ORDEM_PECAS.filter((tipo) => p[tipo] && p[tipo] !== 'nenhum')
      .map((tipo) => {
        const peca = porId[tipo][p[tipo]];
        if (!peca) throw new Error(`Montagem "${m.slug}": peça ${p[tipo]} não existe no catálogo.`);
        return blocoCompraProduto(`${tiposPeca[tipo].nome}: ${peca.nome}`, peca.termoBusca);
      })
      .join('');

    const notas = (m.notas || []).map((n) => `<li>${esc(n)}</li>`).join('');

    const corpo = `
<nav class="trilha"><a href="${caminho('/')}">Início</a> › <a href="${caminho('/montagens/')}">Montagens</a> › <span>${esc(m.nome)}</span></nav>
<h1>${esc(m.nome)}</h1>
<p class="resumo">${esc(m.resumo)}</p>

<section class="bloco">
  <h2>Para quem é</h2>
  <p>${esc(m.publico)}</p>
  <p><a href="${esc(linkVerificador(m))}">Abrir esta configuração no verificador de compatibilidade</a></p>
</section>

<section class="bloco afiliados">
  <h2>Peças da configuração</h2>
  <p class="nota-afiliado">${esc(afiliados.aviso)} Não informamos preços: eles mudam várias vezes por dia. Os links abaixo são buscas pelo nome da peça.</p>
  <ul class="produtos">${itens}</ul>
</section>

${blocoVerificacao(resultado.checagens, resultado.alertas)}

<section class="bloco">
  <h2>Consumo estimado</h2>
  <p>Processador ${resultado.cpu.tdpWatts} W + placa de vídeo ${resultado.gpu ? resultado.gpu.consumoWatts : 0} W + demais peças ${resultado.outros} W = <strong>${resultado.consumo} W</strong>. Com margem de ${resultado.margem}%, o mínimo seria ${Math.ceil(resultado.necessario)} W, e a fonte escolhida tem ${resultado.fonte.potenciaWatts} W.</p>
</section>

<section class="bloco">
  <h2>Pontos de atenção desta configuração</h2>
  <ul class="lista-simples">${notas}</ul>
</section>

${blocoReferencia()}`;

    const canonical = absoluto(`/montagens/${m.slug}/`);
    await escrever(
      path.join('montagens', m.slug, 'index.html'),
      pagina({
        titulo: `${m.nome} (${m.faixa}) — peças e compatibilidade | ${site.nome}`,
        descricao: `${m.resumo} Lista de peças do catálogo, verificação de compatibilidade e links de busca nas lojas.`,
        canonical,
        corpo
      })
    );
    registrar(canonical, '0.8');
    resumo.push({ slug: m.slug, nome: m.nome, faixa: m.faixa, resumo: m.resumo });
  }

  // Índice das montagens
  const cartoes = resumo
    .map(
      (m) => `
    <li class="cartao">
      <a href="${caminho('/montagens/' + m.slug + '/')}">
        <h3>${esc(m.nome)}</h3>
        <p>${esc(m.resumo)}</p>
      </a>
    </li>`
    )
    .join('');

  const canonical = absoluto('/montagens/');
  await escrever(
    path.join('montagens', 'index.html'),
    pagina({
      titulo: `Montagens prontas por faixa — ${site.nome}`,
      descricao: 'Cinco configurações de PC montadas com peças do catálogo, com compatibilidade verificada e links de busca nas lojas.',
      canonical,
      corpo: `
<nav class="trilha"><a href="${caminho('/')}">Início</a> › <span>Montagens</span></nav>
<h1>Montagens prontas por faixa</h1>
<p class="resumo">Cinco configurações de exemplo, da entrada ao alto desempenho. Cada uma é conferida pelo mesmo verificador de compatibilidade das ferramentas do site. São exemplos de configuração, não recomendações de compra, e não há preço informado.</p>
<ul class="cartoes">${cartoes}</ul>
${blocoReferencia()}`
    })
  );
  registrar(canonical, '0.8');
  return resumo;
}

// ---------- Comparador ----------

async function gerarComparador(pares) {
  const paresResolvidos = pares.map((par) => {
    const a = porId[par.tipo][par.a];
    const b = porId[par.tipo][par.b];
    if (!a || !b) throw new Error(`Comparação inválida: ${par.a} × ${par.b}`);
    const slug = `${slugificar(nomeCurto(par.tipo, a))}-vs-${slugificar(nomeCurto(par.tipo, b))}`;
    return { tipo: par.tipo, a, b, slug, titulo: `${nomeCurto(par.tipo, a)} vs ${nomeCurto(par.tipo, b)}` };
  });

  const vistos = new Set();
  for (const p of paresResolvidos) {
    if (vistos.has(p.slug)) throw new Error(`Comparação repetida: ${p.slug}`);
    vistos.add(p.slug);
  }

  for (const p of paresResolvidos) {
    const base = p.a.indiceJogos;
    const outro = p.b.indiceJogos;
    const maior = Math.max(base, outro);
    const menor = Math.min(base, outro);
    const diferenca = Math.round((maior / menor - 1) * 100);
    const referencia = p.tipo === 'gpu' ? 'RTX 3060' : 'Ryzen 5 5600';
    const maisRapido = base >= outro ? p.a : p.b;
    const maisLento = base >= outro ? p.b : p.a;

    const cartao = (peca, tipo) => {
      const specs = especificacoes(tipo, peca)
        .map(([r, v]) => `<li><span>${esc(r)}</span><span>${esc(v)}</span></li>`)
        .join('');
      const largura = Math.round((peca.indiceJogos / Math.max(base, outro)) * 100);
      return `
      <div class="par-cartao">
        <h2>${esc(peca.nome)}</h2>
        <p class="nota">Índice de desempenho em jogos (estimativa): <strong>${peca.indiceJogos}</strong></p>
        <div class="barra"><span style="width:${largura}%"></span></div>
        <ul class="spec">${specs}</ul>
      </div>`;
    };

    const linhasTabela = especificacoes(p.tipo, p.a)
      .map(([rotulo], i) => {
        const va = especificacoes(p.tipo, p.a)[i][1];
        const vb = especificacoes(p.tipo, p.b)[i][1];
        return `<tr><th>${esc(rotulo)}</th><td>${esc(va)}</td><td>${esc(vb)}</td></tr>`;
      })
      .join('');

    const relacionados = paresResolvidos
      .filter((x) => x.tipo === p.tipo && x.slug !== p.slug)
      .filter((x) => x.a.id === p.a.id || x.b.id === p.a.id || x.a.id === p.b.id || x.b.id === p.b.id)
      .slice(0, 6)
      .map((x) => `<li><a href="${caminho('/comparador/' + x.slug + '/')}">${esc(x.titulo)}</a></li>`)
      .join('');

    const consumoA = p.tipo === 'cpu' ? p.a.tdpWatts : p.a.consumoWatts;
    const consumoB = p.tipo === 'cpu' ? p.b.tdpWatts : p.b.consumoWatts;
    const fraseConsumo =
      p.tipo === 'cpu'
        ? `O TDP informado por ${p.a.nome} é de ${consumoA} W e o de ${p.b.nome} é de ${consumoB} W.`
        : `O consumo informado por ${p.a.nome} é de ${consumoA} W e o de ${p.b.nome} é de ${consumoB} W.`;

    const corpo = `
<nav class="trilha"><a href="${caminho('/')}">Início</a> › <a href="${caminho('/comparador/')}">Comparador</a> › <span>${esc(p.titulo)}</span></nav>
<h1>${esc(p.titulo)}</h1>
<p class="resumo">Comparação de especificações entre ${esc(p.a.nome)} e ${esc(p.b.nome)}: ${esc(tiposPeca[p.tipo].nome.toLowerCase())}, índice de desempenho estimado e consumo.</p>

<section class="bloco">
  <div class="par">${cartao(p.a, p.tipo)}${cartao(p.b, p.tipo)}</div>
</section>

<section class="bloco">
  <h2>O que os números dizem</h2>
  <p>Segundo o índice estimado deste site, <strong>${esc(maisRapido.nome)}</strong> fica cerca de ${diferenca}% acima de <strong>${esc(maisLento.nome)}</strong> em jogos. O índice é uma estimativa de ordem de grandeza, não uma medição: o resultado real varia conforme o jogo, a resolução, as demais peças e a versão do driver.</p>
  <p>${esc(fraseConsumo)} A diferença de ${Math.abs(consumoA - consumoB)} W entra na conta da fonte: use a <a href="${caminho('/fonte/')}">calculadora de potência</a> para dimensionar.</p>
</section>

<section class="bloco">
  <h2>Especificações lado a lado</h2>
  <div class="tabela-wrap">
    <table>
      <thead><tr><th>Especificação</th><th>${esc(nomeCurto(p.tipo, p.a))}</th><th>${esc(nomeCurto(p.tipo, p.b))}</th></tr></thead>
      <tbody>${linhasTabela}</tbody>
    </table>
  </div>
  <p class="nota">O índice de desempenho usa base 100 na peça de referência da categoria (${esc(referencia)}). Dados de referência: confira a ficha técnica do fabricante.</p>
</section>

${blocoAfiliados(
  [
    { nome: p.a.nome, termo: p.a.termoBusca },
    { nome: p.b.nome, termo: p.b.termoBusca }
  ],
  'Onde comprar estas peças'
)}

${relacionados ? `<section class="bloco"><h2>Comparações relacionadas</h2><ul class="lista-simples">${relacionados}</ul></section>` : ''}

${blocoReferencia()}`;

    const canonical = absoluto(`/comparador/${p.slug}/`);
    await escrever(
      path.join('comparador', p.slug, 'index.html'),
      pagina({
        titulo: `${p.titulo} — especificações, consumo e desempenho | ${site.nome}`,
        descricao: `Comparação entre ${p.a.nome} e ${p.b.nome}: especificações, consumo e índice de desempenho estimado.`,
        canonical,
        corpo
      })
    );
    registrar(canonical, '0.7');
  }

  // Índice do comparador
  const grupos = ['cpu', 'gpu']
    .map((tipo) => {
      const itens = paresResolvidos
        .filter((x) => x.tipo === tipo)
        .map((x) => `<li><a href="${caminho('/comparador/' + x.slug + '/')}">${esc(x.titulo)}</a></li>`)
        .join('');
      return `<section class="bloco"><h2>${esc(tiposPeca[tipo].plural)}</h2><ul class="lista-simples">${itens}</ul></section>`;
    })
    .join('');

  const canonical = absoluto('/comparador/');
  await escrever(
    path.join('comparador', 'index.html'),
    pagina({
      titulo: `Comparador de peças — ${site.nome}`,
      descricao: 'Comparações diretas entre processadores e placas de vídeo: especificações, consumo e índice de desempenho estimado.',
      canonical,
      corpo: `
<nav class="trilha"><a href="${caminho('/')}">Início</a> › <span>Comparador</span></nav>
<h1>Comparador de peças</h1>
<p class="resumo">Comparações lado a lado entre os modelos mais procurados. O índice de desempenho é uma estimativa de ordem de grandeza, com base 100 na peça de referência de cada categoria — não é medição de bancada.</p>
${grupos}
${blocoReferencia()}`
    })
  );
  registrar(canonical, '0.8');

  return paresResolvidos;
}

// ---------- Catálogo de peças ----------

const MAX_ITENS = 12;

function listaCompativeis(tipo, peca) {
  const blocos = compativeis(tipo, peca, listas);
  if (!blocos.length) return '';
  const html = blocos
    .map((bloco) => {
      if (!bloco.itens.length) return '';
      const itens = bloco.itens
        .slice(0, MAX_ITENS)
        .map((x) => `<li><a href="${caminho('/pecas/' + x.id + '/')}">${esc(x.nome)}</a></li>`)
        .join('');
      const resto = bloco.itens.length > MAX_ITENS ? `<p class="nota">e mais ${bloco.itens.length - MAX_ITENS} modelos no catálogo.</p>` : '';
      return `<h3>${esc(bloco.titulo)}</h3><ul class="lista-simples">${itens}</ul>${resto}`;
    })
    .join('');
  if (!html) return '';
  return `
<section class="bloco">
  <h2>Peças compatíveis no catálogo</h2>
  <p class="nota">Listagem apenas pelo critério principal de compatibilidade (socket, tipo de memória, formato ou medida). Use o <a href="${caminho('/compatibilidade/')}">verificador de compatibilidade</a> para conferir a configuração completa.</p>
  ${html}
</section>`;
}

async function gerarPecas() {
  const contagem = {};
  for (const tipo of TIPOS) contagem[tipo] = listas[tipo].length;

  // Índice geral
  const itensIndice = TIPOS.map((tipo) => {
    const t = tiposPeca[tipo];
    return `<li><a href="${caminho('/pecas/' + t.slug + '/')}">${esc(t.plural)}</a> — ${contagem[tipo]} modelos. ${esc(t.resumo)}</li>`;
  }).join('');

  let canonical = absoluto('/pecas/');
  await escrever(
    path.join('pecas', 'index.html'),
    pagina({
      titulo: `Catálogo de peças — ${site.nome}`,
      descricao: 'Catálogo de referência de processadores, placas-mãe, memórias, placas de vídeo, coolers, fontes, gabinetes e SSDs vendidos no Brasil.',
      canonical,
      corpo: `
<nav class="trilha"><a href="${caminho('/')}">Início</a> › <span>Peças</span></nav>
<h1>Catálogo de peças</h1>
<p class="resumo">${Object.values(contagem).reduce((a, b) => a + b, 0)} modelos de referência, com as especificações que importam para a compatibilidade. Nenhum preço é informado: os links de compra são buscas pelo nome da peça.</p>
<ul class="lista-simples">${itensIndice}</ul>
${blocoReferencia()}`
    })
  );
  registrar(canonical, '0.8');

  for (const tipo of TIPOS) {
    const t = tiposPeca[tipo];
    const linhas = listas[tipo]
      .slice()
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
      .map((peca) => {
        const resumo = especificacoes(tipo, peca)
          .slice(1, 5)
          .map(([, v]) => esc(v))
          .join(' · ');
        return `<tr><td><a href="${caminho('/pecas/' + peca.id + '/')}">${esc(peca.nome)}</a></td><td>${resumo}</td></tr>`;
      })
      .join('');

    canonical = absoluto(`/pecas/${t.slug}/`);
    await escrever(
      path.join('pecas', t.slug, 'index.html'),
      pagina({
        titulo: `${t.plural} — especificações e onde comprar | ${site.nome}`,
        descricao: `${t.plural} do catálogo de referência: ${t.resumo}`,
        canonical,
        corpo: `
<nav class="trilha"><a href="${caminho('/')}">Início</a> › <a href="${caminho('/pecas/')}">Peças</a> › <span>${esc(t.plural)}</span></nav>
<h1>${esc(t.plural)}</h1>
<p class="resumo">${esc(t.resumo)}</p>
<div class="tabela-wrap">
  <table>
    <thead><tr><th>Modelo</th><th>Especificações</th></tr></thead>
    <tbody>${linhas}</tbody>
  </table>
</div>
${blocoReferencia()}`
      })
    );
    registrar(canonical, '0.7');

    // Uma página por peça
    for (const peca of listas[tipo]) {
      const specs = especificacoes(tipo, peca)
        .map(([r, v]) => `<li><span>${esc(r)}</span><span>${esc(v)}</span></li>`)
        .join('');

      const campoVerificador = { cpu: 'cpu', placaMae: 'placaMae', memoria: 'memoria', gpu: 'gpu', cooler: 'cooler', fonte: 'fonte', gabinete: 'gabinete' }[tipo];
      const linkTeste = campoVerificador
        ? `<p><a href="${caminho('/compatibilidade/') + '?' + campoVerificador + '=' + encodeURIComponent(peca.id)}">Testar esta peça no verificador de compatibilidade</a></p>`
        : '';
      const notaSsd =
        tipo === 'ssd'
          ? `<section class="bloco"><h2>Compatibilidade</h2><p>${
              peca.formato === 'M.2 NVMe'
                ? 'Este SSD precisa de um slot M.2 livre na placa-mãe. Todas as placas-mãe deste catálogo têm ao menos um slot M.2.'
                : 'Este SSD usa porta SATA e cabo de alimentação: funciona em qualquer placa-mãe com porta SATA disponível.'
            }</p></section>`
          : '';

      canonical = absoluto(`/pecas/${peca.id}/`);
      await escrever(
        path.join('pecas', peca.id, 'index.html'),
        pagina({
          titulo: `${peca.nome} — especificações e onde comprar | ${site.nome}`,
          descricao: `${peca.nome}: especificações de referência e links de busca nas lojas. ${t.nome} do catálogo do ${site.nome}.`,
          canonical,
          corpo: `
<nav class="trilha"><a href="${caminho('/')}">Início</a> › <a href="${caminho('/pecas/')}">Peças</a> › <a href="${caminho('/pecas/' + t.slug + '/')}">${esc(t.plural)}</a> › <span>${esc(peca.nome)}</span></nav>
<h1>${esc(peca.nome)}</h1>
<p class="resumo">${esc(t.nome)} do catálogo de referência do ${esc(site.nome)}. Dados de referência: confira a ficha técnica do fabricante antes de comprar.</p>

<section class="bloco">
  <h2>Especificações</h2>
  <ul class="spec">${specs}</ul>
  ${linkTeste}
</section>

${notaSsd}
${tipo === 'ssd' ? '' : listaCompativeis(tipo, peca)}

${blocoAfiliados([{ nome: peca.nome, termo: peca.termoBusca }], 'Onde comprar ' + peca.nome)}

${blocoReferencia()}`
        })
      );
      registrar(canonical, '0.6');
    }
  }

  return contagem;
}

// ---------- Páginas fixas ----------

async function gerarFixas(listaFerramentas) {
  // Home
  await escrever(
    'index.html',
    pagina({
      titulo: `${site.nome} — ${site.slogan}`,
      descricao:
        'Monte seu PC com peças compatíveis: verifique socket, memória, formato, comprimento e potência da fonte, e veja onde comprar cada peça no Brasil.',
      canonical: absoluto('/'),
      corpo: corpoHome(listaFerramentas, resumoMontagens, paresComparador, contagemPecas)
    })
  );
  registrar(absoluto('/'), '1.0');

  // Categorias (índice + uma página por categoria de ferramenta)
  const canonicalCategorias = absoluto('/categorias/');
  await escrever(
    path.join('categorias', 'index.html'),
    pagina({
      titulo: `Categorias — ${site.nome}`,
      descricao: 'Ferramentas, catálogo de peças, comparador, montagens prontas e guias do ' + site.nome + '.',
      canonical: canonicalCategorias,
      corpo: corpoCategorias(listaFerramentas)
    })
  );
  registrar(canonicalCategorias, '0.5');

  for (const [chave, cat] of Object.entries(categorias)) {
    const lista = listaFerramentas.filter((f) => f.categoria === chave);
    if (lista.length === 0) continue;
    const canonical = absoluto(`/categoria/${chave}/`);
    await escrever(
      path.join('categoria', chave, 'index.html'),
      pagina({
        titulo: `${cat.nome} — ${site.nome}`,
        descricao: cat.descricao,
        canonical,
        corpo: corpoCategoria(chave, lista)
      })
    );
    registrar(canonical, '0.8');
  }

  // Guia de compatibilidade
  const canonicalGuia = absoluto('/como-escolher/');
  await escrever(
    path.join('como-escolher', 'index.html'),
    pagina({
      titulo: `Como escolher peças compatíveis para montar um PC | ${site.nome}`,
      descricao:
        'Guia de compatibilidade para montar um PC: socket, tipo de memória, formato da placa-mãe, comprimento da placa de vídeo, altura do cooler e potência da fonte.',
      canonical: canonicalGuia,
      corpo: corpoComoEscolher()
    })
  );
  registrar(canonicalGuia, '0.8');

  // Páginas legais
  for (const chave of ['sobre', 'contato', 'privacidade', 'termos', 'aviso-afiliados']) {
    const canonical = absoluto(`/${chave}/`);
    await escrever(path.join(chave, 'index.html'), paginaLegal(chave, canonical));
    registrar(canonical, '0.3');
  }
}

let resumoMontagens = [];
let paresComparador = [];
let contagemPecas = {};

async function main() {
  console.log('Gerando site em dist/ ...');
  await rm(dist, { recursive: true, force: true });
  await mkdir(dist, { recursive: true });

  const listaFerramentas = await carregarFerramentas();
  for (const f of listaFerramentas) ferramentas[f.slug] = f;
  if (!ferramentas.compatibilidade) {
    throw new Error('tools/compatibilidade.mjs é obrigatório: o build verifica as montagens com ele.');
  }

  const { listas: ls, porId: pi } = await carregarPecas();
  listas = ls;
  porId = pi;

  const totalPecas = TIPOS.reduce((s, t) => s + listas[t].length, 0);
  console.log(`  catálogo: ${totalPecas} peças (${TIPOS.map((t) => `${t}: ${listas[t].length}`).join(', ')})`);

  for (const ferramenta of listaFerramentas) await gerarFerramenta(ferramenta);

  const { montagens } = JSON.parse(await readFile(path.join(raiz, 'data', 'montagens.json'), 'utf8'));
  resumoMontagens = await gerarMontagens(montagens);
  console.log(`  montagens: ${resumoMontagens.length} configurações verificadas sem problema`);

  const { pares } = JSON.parse(await readFile(path.join(raiz, 'data', 'comparacoes.json'), 'utf8'));
  paresComparador = await gerarComparador(pares);
  console.log(`  comparador: ${paresComparador.length} pares`);

  contagemPecas = await gerarPecas();

  await gerarFixas(listaFerramentas);

  // Sitemap e robots
  const itens = paginas
    .map(
      (p) =>
        `  <url>\n    <loc>${esc(p.url)}</loc>\n    <lastmod>${hoje}</lastmod>\n    <priority>${p.prioridade}</priority>\n  </url>`
    )
    .join('\n');
  await escrever(
    'sitemap.xml',
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${itens}\n</urlset>\n`
  );
  await escrever('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${absoluto('/sitemap.xml')}\n`);

  // Assets
  await cp(path.join(raiz, 'assets'), path.join(dist, 'assets'), { recursive: true });

  // Arquivos soltos na raiz (ex.: googleXXXX.html para verificação do Search Console)
  const publico = path.join(raiz, 'public');
  if (existsSync(publico)) {
    await cp(publico, dist, {
      recursive: true,
      filter: (origem) => !path.basename(origem).startsWith('.')
    });
    console.log('Arquivos de public/ copiados para a raiz do site.');
  }

  console.log(`Pronto: ${paginas.length} páginas em dist/`);
  console.log(`Aviso de referência ativo: ${AVISO_REFERENCIA.slice(0, 60)}...`);
}

main().catch((erro) => {
  console.error('Falha ao gerar o site:', erro);
  process.exit(1);
});
