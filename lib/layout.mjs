// Montagem das páginas HTML. Sem dependências externas.

import { site, afiliados, categorias, tiposPeca, AVISO_REFERENCIA } from '../config.mjs';

export function esc(texto) {
  return String(texto ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function slugificar(texto) {
  return String(texto)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Caminho interno com a subpasta de publicação (quando houver).
export function caminho(interno) {
  return site.base + interno;
}

// URL absoluta para canonical, sitemap e Open Graph.
export function absoluto(interno) {
  return site.url + site.base + interno;
}

// Link de busca de uma loja para um termo. Na Amazon a tag de afiliado é
// acrescentada direto na URL; nas demais lojas o link de busca é só fallback.
export function linkLoja(loja, termo) {
  const url = loja.modelo.replace('{termo}', encodeURIComponent(termo));
  if (loja.id === 'amazon' && afiliados.amazonTag) {
    return url + '&tag=' + encodeURIComponent(afiliados.amazonTag);
  }
  return url;
}

// Lista enxuta de lojas para os blocos de compra das páginas.
export function lojas() {
  return afiliados.lojas;
}

export function cabecalho() {
  const links = Object.entries(categorias)
    .map(([chave, c]) => `<a href="${caminho('/categoria/' + chave + '/')}">${esc(c.nome)}</a>`)
    .join('');
  return `
<header class="topo">
  <div class="container topo-inner">
    <a class="marca" href="${caminho('/')}">${esc(site.nome)}</a>
    <nav class="menu">${links}<a href="${caminho('/pecas/')}">Peças</a><a href="${caminho('/comparador/')}">Comparador</a><a href="${caminho('/montagens/')}">Montagens</a><a href="${caminho('/como-escolher/')}">Como escolher</a><a href="${caminho('/sobre/')}">Sobre</a></nav>
  </div>
</header>`;
}

export function rodape() {
  return `
<footer class="rodape">
  <div class="container">
    <p class="aviso-afiliado">${esc(afiliados.aviso)}</p>
    ${afiliados.avisoAmazon ? `<p class="aviso-afiliado">${esc(afiliados.avisoAmazon)}</p>` : ''}
    <nav class="menu-rodape">
      <a href="${caminho('/categorias/')}">Categorias</a>
      <a href="${caminho('/pecas/')}">Peças</a>
      <a href="${caminho('/comparador/')}">Comparador</a>
      <a href="${caminho('/montagens/')}">Montagens</a>
      <a href="${caminho('/como-escolher/')}">Como escolher</a>
      <a href="${caminho('/onde-comprar/')}">Onde comprar</a>
      <a href="${caminho('/sobre/')}">Sobre</a>
      <a href="${caminho('/contato/')}">Contato</a>
      <a href="${caminho('/privacidade/')}">Privacidade</a>
      <a href="${caminho('/termos/')}">Termos de uso</a>
      <a href="${caminho('/aviso-afiliados/')}">Aviso de afiliados</a>
    </nav>
    <p class="direitos">© ${new Date().getFullYear()} ${esc(site.nome)}. As informações são de referência e não substituem a ficha técnica do fabricante nem o auxílio de um técnico.</p>
  </div>
</footer>`;
}

export function pagina({ titulo, descricao, canonical, corpo, scripts = [], dados = null, jsonLd = [] }) {
  const ld = jsonLd
    .filter(Boolean)
    .map((bloco) => `<script type="application/ld+json">${JSON.stringify(bloco)}</script>`)
    .join('\n');
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(descricao)}">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(descricao)}">
<meta property="og:url" content="${esc(canonical)}">
<link rel="icon" href="${caminho('/assets/favicon.svg')}" type="image/svg+xml">
${site.googleVerificacao ? `<meta name="google-site-verification" content="${esc(site.googleVerificacao)}">` : ''}
${site.adsenseId ? `<meta name="google-adsense-account" content="${esc(site.adsenseId)}">` : ''}
<link rel="stylesheet" href="${caminho('/assets/style.css')}">
${ld}
</head>
<body>
${cabecalho()}
<main class="container">
${corpo}
</main>
${rodape()}
${dados ? `<script>window.DADOS = ${JSON.stringify(dados)};</script>` : ''}
${scripts.join('\n')}
</body>
</html>
`;
}

// Bloco de compra: um produto, todas as lojas.
export function blocoCompraProduto(nome, termo) {
  const links = lojas()
    .map(
      (l) =>
        `<a rel="nofollow sponsored noopener" target="_blank" href="${esc(linkLoja(l, termo))}">${esc(l.nome)}</a>`
    )
    .join('');
  return `
  <li class="produto">
    <span class="produto-nome">${esc(nome)}</span>
    <span class="produto-links">${links}</span>
  </li>`;
}

export function blocoAfiliados(produtos, titulo = 'Onde comprar') {
  if (!produtos || produtos.length === 0) return '';
  const itens = produtos.map((p) => blocoCompraProduto(p.nome, p.termo)).join('');
  return `
<section class="bloco afiliados">
  <h2>${esc(titulo)}</h2>
  <p class="nota-afiliado">${esc(afiliados.aviso)} Os links abaixo são buscas pelo nome da peça: confira o modelo exato, o preço e o prazo na loja antes de fechar a compra.</p>
  <ul class="produtos">${itens}</ul>
</section>`;
}

// Bloco completo com prós e contras de cada loja.
export function blocoLojas() {
  const itens = lojas()
    .map((l) => {
      const pros = l.pros.map((p) => `<li>${esc(p)}</li>`).join('');
      const contras = l.contras.map((p) => `<li>${esc(p)}</li>`).join('');
      return `
    <article class="loja" id="loja-${esc(l.id)}">
      <h3>${esc(l.nome)}</h3>
      <div class="loja-colunas">
        <div>
          <h4>Pontos fortes</h4>
          <ul class="pros">${pros}</ul>
        </div>
        <div>
          <h4>Pontos de atenção</h4>
          <ul class="contras">${contras}</ul>
        </div>
      </div>
    </article>`;
    })
    .join('');
  return `
<section class="bloco">
  <h2>As lojas</h2>
  <p class="nota">As observações abaixo são gerais e mudam com frequência. Antes de comprar, confira na própria loja as condições atuais de frete, prazo, parcelamento, troca e garantia para o seu CEP.</p>
  ${itens}
</section>`;
}

export function blocoTabela(tabela) {
  if (!tabela) return '';
  const cab = tabela.colunas.map((c) => `<th>${esc(c)}</th>`).join('');
  const linhas = tabela.linhas
    .map((l) => `<tr>${l.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`)
    .join('');
  return `
<section class="bloco">
  <h2>${esc(tabela.titulo)}</h2>
  <div class="tabela-wrap">
    <table>
      <thead><tr>${cab}</tr></thead>
      <tbody>${linhas}</tbody>
    </table>
  </div>
</section>`;
}

export function blocoFaq(faq) {
  if (!faq || faq.length === 0) return '';
  const itens = faq
    .map((f) => `<details class="faq"><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`)
    .join('');
  return `
<section class="bloco">
  <h2>Perguntas frequentes</h2>
  ${itens}
</section>`;
}

export function blocoAviso(aviso, fontes) {
  if (!aviso && (!fontes || fontes.length === 0)) return '';
  const listaFontes = (fontes || []).map((f) => `<li>${esc(f)}</li>`).join('');
  return `
<section class="bloco aviso">
  ${aviso ? `<p><strong>Atenção:</strong> ${esc(aviso)}</p>` : ''}
  ${listaFontes ? `<p class="fontes">Fontes: <ul>${listaFontes}</ul></p>` : ''}
</section>`;
}

// Tabela de resultado da verificação de compatibilidade (usada nas montagens prontas).
export function blocoVerificacao(checagens, alertas = []) {
  const linhas = checagens
    .map(
      (c) =>
        `<tr><td>${esc(c.rotulo)}</td><td>${c.ok ? '<span class="selo">OK</span>' : '<span class="selo erro">Não encaixa</span>'}</td><td>${esc(c.detalhe)}</td></tr>`
    )
    .join('');
  const listaAlertas = alertas.length
    ? `<h3>Alertas</h3><ul class="lista-simples">${alertas
        .map((a) => `<li><strong>${esc(a.titulo)}</strong> — ${esc(a.detalhe)}</li>`)
        .join('')}</ul>`
    : '';
  return `
<section class="bloco">
  <h2>Verificação de compatibilidade</h2>
  <p class="nota">Esta montagem foi conferida pelo mesmo verificador de compatibilidade das ferramentas do site, com os dados do catálogo. Confira a ficha técnica de cada peça antes de comprar.</p>
  <div class="tabela-wrap">
    <table>
      <thead><tr><th>Verificação</th><th>Resultado</th><th>Detalhe</th></tr></thead>
      <tbody>${linhas}</tbody>
    </table>
  </div>
  ${listaAlertas}
</section>`;
}

export function blocoReferencia() {
  return `
<section class="bloco aviso">
  <p><strong>Dados de referência:</strong> ${esc(AVISO_REFERENCIA)}</p>
</section>`;
}

export function scriptFerramenta(ferramenta, predefinido = null) {
  const campos = JSON.stringify(ferramenta.campos);
  const calcular = 'function ' + ferramenta.calcular.toString();
  const formatar = 'function ' + ferramenta.formatar.toString();
  const pre = predefinido ? `window.PREDEFINIDO = ${JSON.stringify(predefinido)};` : '';
  return `<script>
${pre}
window.FERRAMENTA = {
  slug: ${JSON.stringify(ferramenta.slug)},
  campos: ${campos},
  calcular: ${calcular},
  formatar: ${formatar}
};
</script>
<script src="${caminho('/assets/calc.js')}"></script>`;
}

export function corpoFerramenta(ferramenta, { tituloH1, introducao, extra = '', semAvisoReferencia = false } = {}) {
  const h1 = tituloH1 || ferramenta.titulo;
  const intro = introducao || ferramenta.resumo;
  return `
<article class="ferramenta">
  <nav class="trilha"><a href="${caminho('/')}">Início</a> › <a href="${caminho('/categoria/' + ferramenta.categoria + '/')}">${esc(categorias[ferramenta.categoria].nome)}</a> › <span>${esc(h1)}</span></nav>
  <h1>${esc(h1)}</h1>
  <p class="resumo">${esc(intro)}</p>

  <div class="painel">
    <form id="form" class="form" novalidate></form>
    <div class="resultado" id="resultado" aria-live="polite"></div>
  </div>

  ${extra}
  ${blocoAfiliados(ferramenta.produtos)}
  ${blocoTabela(ferramenta.tabela)}
  ${blocoFaq(ferramenta.faq)}
  ${blocoAviso(ferramenta.aviso, ferramenta.fontes)}
  ${semAvisoReferencia ? '' : blocoReferencia()}
</article>`;
}

export function jsonLdFerramenta(ferramenta, canonical, tituloH1) {
  const app = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: tituloH1 || ferramenta.titulo,
    url: canonical,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Web',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'BRL' }
  };
  const faq =
    ferramenta.faq && ferramenta.faq.length
      ? {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: ferramenta.faq.map((f) => ({
            '@type': 'Question',
            name: f.q,
            acceptedAnswer: { '@type': 'Answer', text: f.a }
          }))
        }
      : null;
  return [app, faq];
}

export function corpoHome(ferramentas, montagens, pares, contagemPecas) {
  const cartoes = ferramentas
    .map(
      (f) => `
    <li class="cartao">
      <a href="${caminho('/' + f.slug + '/')}">
        <h3>${esc(f.titulo)}</h3>
        <p>${esc(f.resumo)}</p>
      </a>
    </li>`
    )
    .join('');

  const listaMontagens = montagens
    .map(
      (m) =>
        `<li><a href="${caminho('/montagens/' + m.slug + '/')}">${esc(m.nome)}</a> — ${esc(m.resumo)}</li>`
    )
    .join('');

  const listaPares = pares
    .slice(0, 12)
    .map((p) => `<li><a href="${caminho('/comparador/' + p.slug + '/')}">${esc(p.titulo)}</a></li>`)
    .join('');

  const listaTipos = Object.entries(tiposPeca)
    .map(
      ([chave, t]) =>
        `<li><a href="${caminho('/pecas/' + t.slug + '/')}">${esc(t.plural)}</a> — ${contagemPecas[chave] || 0} modelos</li>`
    )
    .join('');

  return `
<section class="hero">
  <h1>${esc(site.nome)}</h1>
  <p>${esc(site.slogan)}. Confira se processador, placa-mãe, memória, placa de vídeo, cooler, gabinete e fonte encaixam entre si — e veja em quais lojas procurar cada peça.</p>
</section>

<section class="bloco">
  <h2>Ferramentas</h2>
  <ul class="cartoes">${cartoes}</ul>
</section>

<section class="bloco">
  <h2>Montagens prontas por faixa</h2>
  <p>Cinco configurações montadas com peças do nosso catálogo. Cada uma passa pela mesma verificação de compatibilidade das ferramentas.</p>
  <ul class="lista-simples">${listaMontagens}</ul>
  <p><a href="${caminho('/montagens/')}">Ver todas as montagens</a></p>
</section>

<section class="bloco">
  <h2>Comparador de peças</h2>
  <p>Comparações diretas entre os modelos mais procurados, com especificações, consumo e índice de desempenho relativo.</p>
  <ul class="lista-simples">${listaPares}</ul>
  <p><a href="${caminho('/comparador/')}">Ver todas as comparações</a></p>
</section>

<section class="bloco">
  <h2>Catálogo de peças</h2>
  <p>${esc(site.nome)} mantém uma base de referência com peças vendidas no Brasil, com as especificações que importam para a compatibilidade.</p>
  <ul class="lista-simples">${listaTipos}</ul>
  <p><a href="${caminho('/pecas/')}">Ver o catálogo completo</a> · <a href="${caminho('/como-escolher/')}">Guia de compatibilidade</a></p>
</section>

${blocoReferencia()}`;
}

export function corpoCategoria(chave, ferramentas) {
  const cat = categorias[chave];
  const cartoes = ferramentas
    .map(
      (f) =>
        `<li class="cartao"><a href="${caminho('/' + f.slug + '/')}"><h3>${esc(f.titulo)}</h3><p>${esc(f.resumo)}</p></a></li>`
    )
    .join('');
  return `
<nav class="trilha"><a href="${caminho('/')}">Início</a> › <a href="${caminho('/categorias/')}">Categorias</a> › <span>${esc(cat.nome)}</span></nav>
<h1>${esc(cat.nome)}</h1>
<p class="resumo">${esc(cat.descricao)}</p>
<ul class="cartoes">${cartoes}</ul>`;
}

export function corpoCategorias(ferramentas) {
  const itens = Object.entries(categorias)
    .map(([chave, cat]) => {
      const lista = ferramentas.filter((f) => f.categoria === chave);
      const links = lista
        .map((f) => `<li><a href="${caminho('/' + f.slug + '/')}">${esc(f.titulo)}</a> — ${esc(f.resumo)}</li>`)
        .join('');
      return `
    <section class="bloco">
      <h2><a href="${caminho('/categoria/' + chave + '/')}">${esc(cat.nome)}</a></h2>
      <p>${esc(cat.descricao)}</p>
      <ul class="lista-simples">${links}</ul>
    </section>`;
    })
    .join('');

  const hubs = [
    ['/pecas/', 'Catálogo de peças', 'Uma página por peça, com especificações e links de busca nas lojas.'],
    ['/comparador/', 'Comparador', 'Comparações diretas entre processadores e placas de vídeo.'],
    ['/montagens/', 'Montagens prontas', 'Cinco configurações por faixa, com compatibilidade verificada.'],
    ['/como-escolher/', 'Como escolher', 'Guia de compatibilidade em texto, para quem está montando o primeiro PC.'],
    ['/onde-comprar/', 'Onde comprar', 'As lojas que vendem peças no Brasil, com pontos fortes e de atenção.']
  ]
    .map(
      ([href, titulo, texto]) =>
        `<li><a href="${caminho(href)}">${esc(titulo)}</a> — ${esc(texto)}</li>`
    )
    .join('');

  return `
<nav class="trilha"><a href="${caminho('/')}">Início</a> › <span>Categorias</span></nav>
<h1>Categorias</h1>
<p class="resumo">Tudo o que o ${esc(site.nome)} publica, organizado por assunto.</p>
${itens}
<section class="bloco">
  <h2>Guias e páginas de dados</h2>
  <ul class="lista-simples">${hubs}</ul>
</section>`;
}

const LEGAIS = {
  sobre: {
    titulo: 'Sobre o ' + site.nome,
    texto: `
<p>O ${esc(site.nome)} ajuda quem está montando ou upgrading um computador a escolher peças que encaixam entre si e a encontrar onde comprá-las. Tudo roda no próprio navegador: os dados que você informa não são enviados para nenhum servidor.</p>
<p>A base de peças é mantida à mão, com modelos vendidos no Brasil, e traz apenas os campos que importam para a compatibilidade: socket, tipo de memória, formato, comprimento, altura, potência e consumo. Não publicamos preços, porque eles mudam várias vezes por dia e um número desatualizado engana mais do que ajuda.</p>
<p>As verificações são conservadoras e baseadas nas especificações informadas pelos fabricantes. Elas não substituem a leitura da ficha técnica do produto exato que você vai comprar.</p>`
  },
  contato: {
    titulo: 'Contato',
    texto: `
<p>Dúvidas, correções ou sugestões de novas peças e ferramentas: <strong>${esc(site.email)}</strong>.</p>
<p>Se encontrou uma especificação errada, informe o modelo exato da peça e, se possível, o link da ficha técnica do fabricante para que possamos conferir e corrigir.</p>`
  },
  privacidade: {
    titulo: 'Política de privacidade',
    texto: `
<p>As ferramentas funcionam localmente no seu navegador. As peças selecionadas e os valores digitados não são enviados a nenhum servidor e não são armazenados.</p>
<p>Este site não usa cookies de rastreamento próprio. As páginas exibem links para lojas e programas de afiliados; ao clicar, você sai do site e passa a navegar sob as políticas de privacidade da loja escolhida.</p>
<p>Se você entrar em contato por e-mail, os dados informados serão usados apenas para responder à mensagem, conforme a Lei Geral de Proteção de Dados (Lei 13.709/2018).</p>`
  },
  termos: {
    titulo: 'Termos de uso',
    texto: `
<p>As informações deste site são de referência e baseadas em especificações públicas de fabricantes. Elas não substituem a ficha técnica do produto, o manual da placa-mãe, o manual do gabinete nem o auxílio de um técnico habilitado.</p>
<p>O uso das informações é de responsabilidade do usuário. Antes de comprar, confira as especificações do produto exato, a compatibilidade informada pelo fabricante e as condições de garantia da loja.</p>
<p>Não nos responsabilizamos por compras feitas com base nestas informações, por incompatibilidades não detectadas pelas ferramentas, nem por danos a equipamentos decorrentes de montagem incorreta.</p>
<p>Não prometemos desempenho, preço nem disponibilidade de nenhum produto. Os índices de desempenho são estimativas de ordem de grandeza, não medições de bancada.</p>
<p><strong>Direitos autorais:</strong> o código, as fórmulas, os textos e a base de peças deste site são protegidos por licença proprietária. É proibido copiar, modificar, revender ou reutilizar o conteúdo, no todo ou em parte, sem autorização por escrito do autor.</p>`
  },
  'aviso-afiliados': {
    titulo: 'Aviso de afiliados',
    texto: `
<p>Algumas páginas deste site contêm links de parceria para lojas de informática. Se você comprar um produto por esses links, podemos receber uma comissão, sem nenhum custo adicional para você.</p>
<p>${esc(afiliados.aviso)}</p>
<p>As comissões não influenciam as verificações de compatibilidade nem a ordem das peças listadas: a base de peças é organizada por especificação técnica, e não por comissão. A escolha da loja e do produto é sempre do visitante.</p>
<p>Os links publicados são, em geral, buscas pelo nome da peça. Preços, estoque, frete, prazo, parcelamento e garantia são definidos pelas lojas e mudam sem aviso. Confira tudo no site da loja antes de fechar a compra.</p>`
  }
};

export function paginaLegal(chave, canonical) {
  const item = LEGAIS[chave];
  return pagina({
    titulo: item.titulo + ' | ' + site.nome,
    descricao: item.titulo + ' — ' + site.slogan,
    canonical,
    corpo: `<article class="legal"><h1>${esc(item.titulo)}</h1>${item.texto}</article>`
  });
}
