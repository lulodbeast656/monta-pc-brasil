// Verificador de compatibilidade entre peças.
// Usa o objeto global DADOS (injetado na página pelo build) com o catálogo de peças e as lojas.
// REGRA: calcular() e formatar() são serializadas para o navegador; não referencie nada do módulo.

export default {
  slug: 'compatibilidade',
  titulo: 'Verificador de compatibilidade de peças',
  resumo:
    'Escolha processador, placa-mãe, memória, placa de vídeo, cooler, gabinete e fonte e veja na hora se tudo encaixa: socket, tipo de memória, formato, comprimento, altura e potência.',
  categoria: 'ferramentas',
  campos: [
    { id: 'cpu', rotulo: 'Processador', tipo: 'select', opcoes: 'cpu', padrao: 'cpu-ryzen-5-5600' },
    { id: 'placaMae', rotulo: 'Placa-mãe', tipo: 'select', opcoes: 'placaMae', padrao: 'pm-msi-b550m-pro-vdh' },
    { id: 'memoria', rotulo: 'Memória RAM', tipo: 'select', opcoes: 'memoria', padrao: 'mem-kingston-fury-16-ddr4-3200' },
    { id: 'gpu', rotulo: 'Placa de vídeo', tipo: 'select', opcoes: 'gpu', opcional: true, rotuloVazio: 'Nenhuma', padrao: 'gpu-msi-rtx-3060-ventus', dica: 'Deixe "Nenhuma" se o processador tiver vídeo integrado e você não for jogar.' },
    { id: 'cooler', rotulo: 'Cooler do processador', tipo: 'select', opcoes: 'cooler', opcional: true, rotuloVazio: 'Nenhum', padrao: 'cooler-deepcool-ak400' },
    { id: 'gabinete', rotulo: 'Gabinete', tipo: 'select', opcoes: 'gabinete', padrao: 'gab-cm-masterbox-q300l' },
    { id: 'fonte', rotulo: 'Fonte', tipo: 'select', opcoes: 'fonte', padrao: 'fonte-corsair-cx650' },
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
    { id: 'margem', rotulo: 'Margem da fonte (%)', tipo: 'number', padrao: 30, min: 0, max: 100, step: 5, dica: 'Folga para picos de consumo e para a fonte não trabalhar no limite.' }
  ],
  calcular(v) {
    var d = DADOS;
    var cpu = d.cpu[v.cpu];
    var pm = d.placaMae[v.placaMae];
    var mem = d.memoria[v.memoria];
    var gpu = v.gpu && v.gpu !== 'nenhum' ? d.gpu[v.gpu] : null;
    var cooler = v.cooler && v.cooler !== 'nenhum' ? d.cooler[v.cooler] : null;
    var gab = d.gabinete[v.gabinete];
    var fonte = d.fonte[v.fonte];
    if (!cpu || !pm || !mem || !gab || !fonte) {
      throw new Error('Peça não encontrada no catálogo.');
    }

    var outros = Number(v.outros) || 0;
    var margem = Number(v.margem) || 0;
    var problemas = [];
    var alertas = [];
    var checagens = [];

    function checar(codigo, rotulo, ok, detalheOk, detalheErro) {
      checagens.push({ codigo: codigo, rotulo: rotulo, ok: ok, detalhe: ok ? detalheOk : detalheErro });
      if (!ok) problemas.push({ codigo: codigo, titulo: rotulo, detalhe: detalheErro });
    }

    checar(
      'socket',
      'Socket do processador × placa-mãe',
      cpu.socket === pm.socket,
      'Os dois usam ' + cpu.socket + '.',
      cpu.nome + ' usa socket ' + cpu.socket + ', mas ' + pm.nome + ' usa ' + pm.socket + '. São encaixes diferentes e não se conectam.'
    );

    checar(
      'memoria-placa',
      'Tipo de memória × placa-mãe',
      mem.tipo === pm.memoria,
      'Os dois trabalham com ' + mem.tipo + '.',
      mem.nome + ' é ' + mem.tipo + ', mas ' + pm.nome + ' aceita apenas ' + pm.memoria + '. Os entalhes dos pentes são diferentes.'
    );

    var cpuAceita = cpu.memoriaSuportada === 'ambos' || cpu.memoriaSuportada === mem.tipo;
    checar(
      'memoria-cpu',
      'Tipo de memória × processador',
      cpuAceita,
      cpu.nome + ' trabalha com ' + mem.tipo + '.',
      cpu.nome + ' não trabalha com ' + mem.tipo + ' (suporta ' + cpu.memoriaSuportada + ').'
    );

    var formatos = gab.formatosPlaca.join(', ');
    checar(
      'formato-placa',
      'Formato da placa-mãe × gabinete',
      gab.formatosPlaca.indexOf(pm.formato) >= 0,
      pm.formato + ' está entre os formatos aceitos por ' + gab.nome + '.',
      pm.nome + ' é ' + pm.formato + ', e ' + gab.nome + ' aceita apenas ' + formatos + '.'
    );

    if (gpu) {
      checar(
        'gpu-comprimento',
        'Comprimento da placa de vídeo × gabinete',
        gpu.comprimentoMm <= gab.gpuMaxMm,
        gpu.comprimentoMm + ' mm cabe nos ' + gab.gpuMaxMm + ' mm de ' + gab.nome + '.',
        gpu.nome + ' mede ' + gpu.comprimentoMm + ' mm e ' + gab.nome + ' aceita no máximo ' + gab.gpuMaxMm + ' mm. Faltam ' + (gpu.comprimentoMm - gab.gpuMaxMm) + ' mm.'
      );
    }

    if (cooler) {
      checar(
        'cooler-altura',
        'Altura do cooler × gabinete',
        cooler.alturaMm <= gab.coolerMaxMm,
        cooler.alturaMm + ' mm cabe nos ' + gab.coolerMaxMm + ' mm de ' + gab.nome + '.',
        cooler.nome + ' tem ' + cooler.alturaMm + ' mm de altura e ' + gab.nome + ' aceita no máximo ' + gab.coolerMaxMm + ' mm. Faltam ' + (cooler.alturaMm - gab.coolerMaxMm) + ' mm.'
      );
      checar(
        'cooler-socket',
        'Cooler × socket do processador',
        cooler.sockets.indexOf(cpu.socket) >= 0,
        cooler.nome + ' tem suporte para ' + cpu.socket + '.',
        cooler.nome + ' não tem suporte para ' + cpu.socket + ' (suporta ' + cooler.sockets.join(', ') + ').'
      );
    }

    checar(
      'fonte-formato',
      'Formato da fonte × gabinete',
      fonte.formato === gab.fonteFormato,
      'Os dois usam ' + fonte.formato + '.',
      fonte.nome + ' é ' + fonte.formato + ', mas ' + gab.nome + ' só aceita fonte ' + gab.fonteFormato + '.'
    );

    var consumo = cpu.tdpWatts + (gpu ? gpu.consumoWatts : 0) + outros;
    var necessario = consumo * (1 + margem / 100);

    if (consumo > fonte.potenciaWatts) {
      checar(
        'fonte-potencia',
        'Consumo total × potência da fonte',
        false,
        '',
        'O consumo estimado é de ' + consumo + ' W e ' + fonte.nome + ' entrega ' + fonte.potenciaWatts + ' W. A fonte não dá conta nem sem margem.'
      );
    } else {
      checar(
        'fonte-potencia',
        'Consumo total × potência da fonte',
        true,
        'Consumo de ' + consumo + ' W dentro dos ' + fonte.potenciaWatts + ' W de ' + fonte.nome + '.',
        ''
      );
      if (necessario > fonte.potenciaWatts) {
        alertas.push({
          codigo: 'fonte-margem',
          titulo: 'Fonte apertada para a margem escolhida',
          detalhe:
            'Com ' + margem + '% de margem o mínimo seria ' + Math.ceil(necessario) + ' W, e ' + fonte.nome + ' tem ' + fonte.potenciaWatts + ' W. A fonte liga o PC, mas trabalha perto do limite em picos de carga. Considere uma fonte maior.'
        });
      }
    }

    if (fonte.potenciaWatts > consumo * 3) {
      alertas.push({
        codigo: 'fonte-sobre',
        titulo: 'Fonte muito acima do necessário',
        detalhe:
          fonte.nome + ' tem ' + fonte.potenciaWatts + ' W para um consumo estimado de ' + consumo + ' W. Fontes rendem melhor entre 40% e 80% da carga; acima disso você paga por potência que não usa.'
      });
    }

    if (cooler && cooler.tdpSuportadoWatts < cpu.tdpWatts) {
      alertas.push({
        codigo: 'cooler-tdp',
        titulo: 'Cooler abaixo do TDP do processador',
        detalhe:
          cooler.nome + ' é dimensionado para ' + cooler.tdpSuportadoWatts + ' W e ' + cpu.nome + ' tem TDP de ' + cpu.tdpWatts + ' W. Pode funcionar, mas tende a perder desempenho sob carga longa.'
      });
    }

    if (!gpu && !cpu.videoIntegrado) {
      alertas.push({
        codigo: 'sem-video',
        titulo: 'Sem saída de vídeo',
        detalhe:
          cpu.nome + ' não tem vídeo integrado e nenhuma placa de vídeo foi selecionada. O PC liga, mas não mostra imagem.'
      });
    }

    if (!cooler) {
      alertas.push({
        codigo: 'sem-cooler',
        titulo: 'Cooler não informado',
        detalhe:
          'Não é possível conferir altura no gabinete nem suporte ao socket. Processadores vendidos sem cooler na caixa precisam de um cooler à parte.'
      });
    }

    return {
      cpu: cpu,
      placaMae: pm,
      memoria: mem,
      gpu: gpu,
      cooler: cooler,
      gabinete: gab,
      fonte: fonte,
      outros: outros,
      margem: margem,
      consumo: consumo,
      necessario: necessario,
      checagens: checagens,
      problemas: problemas,
      alertas: alertas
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

    var total = r.problemas.length;
    var nAlertas = r.alertas.length;
    var destaque;
    if (total > 0) {
      destaque = {
        rotulo: 'Resultado da verificação',
        valor: total + (total === 1 ? ' problema' : ' problemas'),
        classe: 'erro'
      };
    } else if (nAlertas > 0) {
      destaque = {
        rotulo: 'Resultado da verificação',
        valor: 'Compatível, com ' + (nAlertas === 1 ? '1 alerta' : nAlertas + ' alertas'),
        classe: 'ok'
      };
    } else {
      destaque = { rotulo: 'Resultado da verificação', valor: 'Compatível', classe: 'ok' };
    }

    var linhas = r.checagens.map(function (c) {
      return {
        rotulo: c.rotulo,
        valor: c.ok ? 'OK' : 'Não encaixa',
        classe: c.ok ? 'ok' : 'erro'
      };
    });

    var listas = [];
    if (r.problemas.length) {
      listas.push({
        titulo: 'Problemas que impedem a montagem',
        classe: 'problemas',
        itens: r.problemas.map(function (p) { return { rotulo: p.titulo, valor: p.detalhe }; })
      });
    }
    if (r.alertas.length) {
      listas.push({
        titulo: 'Alertas (não impedem, mas merecem atenção)',
        classe: 'alertas',
        itens: r.alertas.map(function (a) { return { rotulo: a.titulo, valor: a.detalhe }; })
      });
    }

    var pecas = [r.cpu, r.placaMae, r.memoria, r.gpu, r.cooler, r.gabinete, r.fonte].filter(Boolean);
    var links = [];
    pecas.forEach(function (peca) {
      lojas.forEach(function (loja) {
        links.push({ rotulo: peca.nome + ' — ' + loja.nome, url: link(loja, peca.termoBusca) });
      });
    });

    return {
      destaque: destaque,
      linhas: linhas.concat([
        { rotulo: 'Consumo estimado', valor: fmt(r.consumo, 0) + ' W' },
        { rotulo: 'Mínimo com margem de ' + r.margem + '%', valor: fmt(r.necessario, 0) + ' W' },
        { rotulo: 'Potência da fonte escolhida', valor: fmt(r.fonte.potenciaWatts, 0) + ' W' }
      ]),
      listas: listas,
      linksTitulo: 'Onde comprar estas peças',
      links: links,
      linksNota: 'Links de busca pelo nome da peça. Confira modelo, preço, prazo e garantia na loja antes de comprar.',
      memoria: r.checagens.map(function (c) {
        return c.rotulo + ': ' + c.detalhe;
      }).concat([
        'Consumo = ' + r.cpu.tdpWatts + ' W (processador) + ' + (r.gpu ? r.gpu.consumoWatts : 0) + ' W (placa de vídeo) + ' + r.outros + ' W (demais peças) = ' + r.consumo + ' W',
        'Mínimo com margem = ' + r.consumo + ' × ' + (1 + r.margem / 100).toFixed(2).replace('.', ',') + ' = ' + fmt(r.necessario, 0) + ' W'
      ])
    };
  },
  tabela: {
    titulo: 'O que cada verificação confere',
    colunas: ['Verificação', 'O que é comparado', 'Por que importa'],
    linhas: [
      ['Socket', 'Socket do processador e da placa-mãe', 'O soquete precisa ser o mesmo; não existe adaptador de socket'],
      ['Tipo de memória', 'DDR4 ou DDR5 na memória, na placa-mãe e no processador', 'Os entalhes são diferentes e não existe pente adaptador'],
      ['Formato da placa-mãe', 'ATX, mATX ou ITX contra os formatos aceitos pelo gabinete', 'Uma placa ATX não cabe em um gabinete mATX'],
      ['Comprimento da placa de vídeo', 'Comprimento da placa contra o limite do gabinete', 'Modelos de três ventoinhas costumam passar de 300 mm'],
      ['Altura do cooler', 'Altura do cooler contra o limite do gabinete', 'Coolers de torre altos não cabem em gabinetes compactos'],
      ['Formato da fonte', 'ATX ou SFX contra o formato aceito pelo gabinete', 'Gabinetes ITX costumam pedir fonte SFX'],
      ['Cooler × socket', 'Sockets suportados pelo cooler contra o socket do processador', 'O kit de fixação precisa servir no soquete'],
      ['Potência da fonte', 'Consumo estimado com margem contra a potência da fonte', 'Fonte subdimensionada reinicia o PC em picos de carga']
    ]
  },
  faq: [
    {
      q: 'A ferramenta garante que o PC vai funcionar?',
      a: 'Não. Ela confere as especificações que mais geram incompatibilidade, com base no catálogo de referência. Detalhes como o número de slots de memória, o espaçamento entre eles e a posição dos conectores de energia mudam de modelo para modelo: leia o manual da placa-mãe e do gabinete.'
    },
    {
      q: 'Por que a margem da fonte é de 30%?',
      a: 'Porque processadores e placas de vídeo modernas têm picos de consumo acima do valor nominal, e fontes rendem melhor e vivem mais quando não operam no limite. A margem é editável.'
    },
    {
      q: 'Meu processador não tem vídeo integrado e não escolhi placa de vídeo. O que acontece?',
      a: 'O PC liga, mas não aparece imagem. A ferramenta mostra um alerta nesse caso. Se a placa-mãe tiver saída de vídeo, ela só funciona com processadores que têm vídeo integrado.'
    },
    {
      q: 'O comprimento da placa de vídeo é sempre o mesmo para um mesmo chip?',
      a: 'Não. Um mesmo chip, como o RTX 4060, é vendido em modelos de vários fabricantes, com comprimentos que variam de menos de 200 mm a mais de 300 mm. O valor do catálogo é do modelo listado: confira o do modelo que você quer.'
    },
    {
      q: 'Coolers líquidos também são verificados?',
      a: 'O catálogo traz apenas coolers a ar, porque a verificação de altura não se aplica a radiadores. Para refrigeração líquida, confira na ficha do gabinete o tamanho de radiador suportado.'
    }
  ],
  produtos: [
    { nome: 'Processador', termo: 'processador ryzen 5 5600' },
    { nome: 'Placa-mãe', termo: 'placa mae b550m' },
    { nome: 'Memória RAM', termo: 'memoria ram 16gb ddr4 3200' },
    { nome: 'Placa de vídeo', termo: 'placa de video rtx 4060' },
    { nome: 'Cooler de processador', termo: 'cooler processador tower 120mm' },
    { nome: 'Fonte', termo: 'fonte 650w 80 plus bronze' },
    { nome: 'Gabinete', termo: 'gabinete gamer atx airflow' },
    { nome: 'SSD', termo: 'ssd nvme 1tb' }
  ],
  aviso:
    'As medidas e os limites usados aqui são de referência. Comprimento de placa de vídeo, altura de cooler e limites de gabinete variam conforme o modelo exato: confira a ficha técnica do produto antes de comprar.',
  fontes: ['Fichas técnicas públicas de fabricantes de processadores, placas-mãe, placas de vídeo, coolers, fontes e gabinetes']
};
