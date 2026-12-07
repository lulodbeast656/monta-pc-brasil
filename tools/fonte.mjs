// Calculadora de potência da fonte.
// Usa o objeto global DADOS (injetado na página pelo build) com o catálogo de peças e as lojas.
// REGRA: calcular() e formatar() são serializadas para o navegador; não referencie nada do módulo.

export default {
  slug: 'fonte',
  titulo: 'Calculadora de potência da fonte',
  resumo:
    'Some o consumo do processador e da placa de vídeo, aplique uma margem de segurança e veja qual potência comercial de fonte comprar — com modelos do catálogo que atendem ao cálculo.',
  categoria: 'ferramentas',
  dadosExtras: ['fonte'],
  campos: [
    { id: 'cpu', rotulo: 'Processador', tipo: 'select', opcoes: 'cpu', padrao: 'cpu-ryzen-5-5600' },
    { id: 'gpu', rotulo: 'Placa de vídeo', tipo: 'select', opcoes: 'gpu', opcional: true, rotuloVazio: 'Nenhuma', padrao: 'gpu-msi-rtx-3060-ventus', dica: 'Deixe "Nenhuma" se for usar o vídeo integrado do processador.' },
    {
      id: 'outros',
      rotulo: 'Consumo das demais peças (W)',
      tipo: 'number',
      padrao: 60,
      min: 0,
      max: 1000,
      step: 5,
      dica: 'Placa-mãe, memória, SSD, ventoinhas e periféricos. 60 W é uma média para um PC de mesa.'
    },
    { id: 'margem', rotulo: 'Margem de segurança (%)', tipo: 'number', padrao: 30, min: 0, max: 100, step: 5, dica: '30% é uma folga conservadora para picos de consumo.' },
    {
      id: 'formato',
      rotulo: 'Formato da fonte',
      tipo: 'select',
      padrao: 'qualquer',
      opcoes: [
        { valor: 'qualquer', rotulo: 'Qualquer' },
        { valor: 'ATX', rotulo: 'ATX (gabinete comum)' },
        { valor: 'SFX', rotulo: 'SFX (gabinete compacto)' }
      ]
    },
    {
      id: 'certificacao',
      rotulo: 'Certificação mínima',
      tipo: 'select',
      padrao: 'qualquer',
      opcoes: [
        { valor: 'qualquer', rotulo: 'Qualquer' },
        { valor: '80 Plus Bronze', rotulo: '80 Plus Bronze ou melhor' },
        { valor: '80 Plus Gold', rotulo: '80 Plus Gold ou melhor' },
        { valor: '80 Plus Platinum', rotulo: '80 Plus Platinum ou melhor' }
      ]
    }
  ],
  calcular(v) {
    var d = DADOS;
    var cpu = d.cpu[v.cpu];
    var gpu = v.gpu && v.gpu !== 'nenhum' ? d.gpu[v.gpu] : null;
    if (!cpu) throw new Error('Peça não encontrada no catálogo.');

    var outros = Number(v.outros) || 0;
    var margem = Number(v.margem) || 0;
    var consumo = cpu.tdpWatts + (gpu ? gpu.consumoWatts : 0) + outros;
    var necessario = consumo * (1 + margem / 100);

    var comerciais = [450, 500, 550, 600, 650, 700, 750, 850, 1000, 1200, 1600];
    var recomendada = null;
    for (var i = 0; i < comerciais.length; i++) {
      if (comerciais[i] >= necessario) { recomendada = comerciais[i]; break; }
    }
    var acimaDoCatalogo = recomendada === null;
    if (acimaDoCatalogo) recomendada = comerciais[comerciais.length - 1];

    var ordem = { '80 Plus White': 1, '80 Plus Bronze': 2, '80 Plus Gold': 3, '80 Plus Platinum': 4 };
    var minimoCert = v.certificacao === 'qualquer' ? 0 : (ordem[v.certificacao] || 0);

    var candidatas = Object.keys(d.fonte)
      .map(function (id) { return d.fonte[id]; })
      .filter(function (f) {
        if (f.potenciaWatts < necessario) return false;
        if (v.formato !== 'qualquer' && f.formato !== v.formato) return false;
        if ((ordem[f.certificacao] || 0) < minimoCert) return false;
        return true;
      })
      .sort(function (a, b) {
        if (a.potenciaWatts !== b.potenciaWatts) return a.potenciaWatts - b.potenciaWatts;
        return a.nome.localeCompare(b.nome, 'pt-BR');
      })
      .slice(0, 3);

    return {
      cpu: cpu,
      gpu: gpu,
      outros: outros,
      margem: margem,
      consumo: consumo,
      necessario: necessario,
      recomendada: recomendada,
      acimaDoCatalogo: acimaDoCatalogo,
      candidatas: candidatas
    };
  },
  formatar(v, r, fmt) {
    var lojas = DADOS.lojas || [];
    var tag = DADOS.amazonTag || '';
    function link(loja, termo) {
      var url = loja.modelo.replace('{termo}', encodeURIComponent(termo));
      if (loja.id === 'amazon' && tag) url += '&tag=' + encodeURIComponent(tag);
      return url;
    }

    var listas = [];
    if (r.acimaDoCatalogo) {
      listas.push({
        titulo: 'Potência fora do comum',
        classe: 'alertas',
        itens: [
          {
            rotulo: 'Acima de 1600 W',
            valor: 'O mínimo com margem passou de 1600 W. Confira o consumo real das peças e, se for o caso, considere duas fontes ou uma estação de trabalho.'
          }
        ]
      });
    }
    if (!r.candidatas.length) {
      listas.push({
        titulo: 'Nenhuma fonte do catálogo atende aos filtros',
        classe: 'alertas',
        itens: [
          {
            rotulo: 'Filtros restritivos',
            valor: 'Não há fonte no catálogo com essa potência, formato e certificação ao mesmo tempo. Afrouxe o filtro de certificação ou de formato.'
          }
        ]
      });
    }

    var links = [];
    r.candidatas.forEach(function (f) {
      lojas.forEach(function (loja) {
        links.push({ rotulo: f.nome + ' — ' + loja.nome, url: link(loja, f.termoBusca) });
      });
    });

    return {
      destaque: {
        rotulo: 'Potência comercial recomendada',
        valor: fmt(r.recomendada, 0) + ' W'
      },
      linhas: [
        { rotulo: 'Processador', valor: r.cpu.nome + ' — ' + r.cpu.tdpWatts + ' W' },
        { rotulo: 'Placa de vídeo', valor: r.gpu ? r.gpu.nome + ' — ' + r.gpu.consumoWatts + ' W' : 'Nenhuma — 0 W' },
        { rotulo: 'Demais peças', valor: fmt(r.outros, 0) + ' W' },
        { rotulo: 'Consumo estimado', valor: fmt(r.consumo, 0) + ' W' },
        { rotulo: 'Margem de segurança', valor: r.margem + '%' },
        { rotulo: 'Mínimo com margem', valor: fmt(r.necessario, 0) + ' W' },
        { rotulo: 'Potência comercial', valor: fmt(r.recomendada, 0) + ' W' }
      ],
      listas: listas,
      linksTitulo: r.candidatas.length ? 'Fontes do catálogo que atendem ao cálculo' : '',
      links: links,
      linksNota: 'Links de busca pelo nome da fonte. Confira preço, prazo e garantia na loja antes de comprar.',
      memoria: [
        'Consumo = ' + r.cpu.tdpWatts + ' W (processador) + ' + (r.gpu ? r.gpu.consumoWatts : 0) + ' W (placa de vídeo) + ' + r.outros + ' W (demais peças) = ' + r.consumo + ' W',
        'Mínimo com margem de ' + r.margem + '% = ' + r.consumo + ' × ' + (1 + r.margem / 100).toFixed(2).replace('.', ',') + ' = ' + fmt(r.necessario, 0) + ' W',
        'Potência comercial = menor valor de mercado acima do mínimo, entre 450, 500, 550, 600, 650, 700, 750, 850, 1000, 1200 e 1600 W'
      ]
    };
  },
  tabela: {
    titulo: 'Consumo de referência das peças mais comuns',
    colunas: ['Peça', 'Consumo típico informado pelo fabricante', 'Observação'],
    linhas: [
      ['Processador de 65 W', '65 W', 'Ryzen 5 5600, Core i5-12400F e similares'],
      ['Processador de 105 a 125 W', '105 a 125 W', 'Ryzen 7 5800X3D, Core i7-14700K e similares'],
      ['Placa de vídeo de entrada', '75 a 130 W', 'GTX 1650, RTX 3050'],
      ['Placa de vídeo intermediária', '115 a 220 W', 'RTX 4060, RX 7600, RTX 4070'],
      ['Placa de vídeo de alto desempenho', '250 a 315 W', 'RTX 5070, RX 7800 XT, RX 7900 XT'],
      ['Placa-mãe, memória, SSD e ventoinhas', '50 a 70 W somados', 'Média para um PC de mesa sem periféricos USB']
    ]
  },
  faq: [
    {
      q: 'Posso usar uma fonte menor que a recomendada?',
      a: 'Tecnicamente o PC pode ligar, mas fontes próximas do limite tendem a reiniciar a máquina em picos de carga e trabalham mais quentes. A margem existe para evitar isso.'
    },
    {
      q: 'O que significa 80 Plus Bronze, Gold e Platinum?',
      a: 'É uma certificação de eficiência energética: quanto maior o nível, menos energia a fonte desperdiça em calor. Gold é um bom equilíbrio entre custo e eficiência para a maioria dos PCs.'
    },
    {
      q: 'Fonte ATX serve em qualquer gabinete?',
      a: 'Não. Gabinetes compactos e ITX costumam exigir fonte SFX. Confira na ficha do gabinete o formato aceito.'
    },
    {
      q: 'A potência da fonte é a mesma que o PC consome?',
      a: 'Não. A potência é a capacidade máxima da fonte. Um PC que consome 300 W pode usar uma fonte de 550 W sem problema; o que muda é a eficiência e o custo.'
    },
    {
      q: 'Por que não há preço na página?',
      a: 'Porque preço de peça muda várias vezes por dia e varia entre lojas e regiões. Publicar um número desatualizado prejudica mais do que ajuda: usamos links de busca.'
    }
  ],
  produtos: [
    { nome: 'Fonte 550 W', termo: 'fonte 550w 80 plus bronze' },
    { nome: 'Fonte 650 W', termo: 'fonte 650w 80 plus bronze' },
    { nome: 'Fonte 750 W', termo: 'fonte 750w 80 plus gold' },
    { nome: 'Fonte 850 W', termo: 'fonte 850w 80 plus gold' },
    { nome: 'Fonte SFX', termo: 'fonte sfx 650w' }
  ],
  aviso:
    'O consumo informado pelos fabricantes é o valor nominal de projeto (TDP), não o consumo em todo instante. Picos reais variam conforme o modelo e a carga de trabalho.',
  fontes: ['Fichas técnicas públicas de fabricantes de processadores, placas de vídeo e fontes']
};
