// Página "onde comprar": as lojas que vendem peças no Brasil e links de busca.
// Usa o objeto global DADOS (injetado na página pelo build) com a lista de lojas.
// REGRA: calcular() e formatar() são serializadas para o navegador; não referencie nada do módulo.

import { blocoLojas } from '../lib/layout.mjs';

export default {
  slug: 'onde-comprar',
  titulo: 'Onde comprar peças de computador no Brasil',
  resumo:
    'Digite o nome da peça e receba links de busca nas principais lojas de informática do Brasil, com os pontos fortes e os pontos de atenção de cada uma.',
  categoria: 'lojas',
  extra: blocoLojas(),
  campos: [
    {
      id: 'termo',
      rotulo: 'O que você procura',
      tipo: 'text',
      padrao: 'placa de video rtx 4060',
      maxlength: 120,
      placeholder: 'ex.: ryzen 5 5600, fonte 650w, memoria ddr5 32gb',
      dica: 'Use o nome do modelo. Nomes genéricos demais trazem resultados de peças erradas.'
    }
  ],
  calcular(v) {
    var termo = String(v.termo || '').replace(/\s+/g, ' ').trim();
    if (!termo) throw new Error('Informe o que você procura.');
    var lojas = DADOS.lojas || [];
    return { termo: termo, lojas: lojas };
  },
  formatar(v, r, fmt) {
    var tag = DADOS.amazonTag || '';
    function link(loja, termo) {
      var url = loja.modelo.replace('{termo}', encodeURIComponent(termo));
      if (loja.id === 'amazon' && tag) url += '&tag=' + encodeURIComponent(tag);
      return url;
    }

    return {
      destaque: {
        rotulo: 'Busca por "' + r.termo + '"',
        valor: r.lojas.length + ' lojas'
      },
      linhas: r.lojas.map(function (loja) {
        return { rotulo: loja.nome, valor: 'link de busca' };
      }),
      listas: [],
      linksTitulo: 'Abrir a busca em cada loja',
      links: r.lojas.map(function (loja) {
        return { rotulo: loja.nome, url: link(loja, r.termo), valor: 'buscar "' + r.termo + '"' };
      }),
      linksNota: 'Links de busca, não de produto específico. Confira o modelo exato, o preço, o frete, o prazo e a garantia antes de fechar a compra.',
      memoria: [
        'Cada link abre a página de resultados da loja para o termo "' + r.termo + '".',
        'Os links não apontam para um produto específico: a oferta, o preço e o estoque são definidos pela loja e mudam sem aviso.'
      ]
    };
  },
  tabela: {
    titulo: 'O que conferir antes de fechar a compra',
    colunas: ['Item', 'Por que olhar'],
    linhas: [
      ['Modelo exato', 'O mesmo chip tem versões de vários fabricantes, com medidas e consumo diferentes'],
      ['Nota fiscal', 'Sem nota fiscal a garantia e o suporte ficam comprometidos'],
      ['Prazo e frete para o seu CEP', 'O prazo varia muito entre lojas, vendedores e regiões'],
      ['Condições de parcelamento', 'Juros e número de parcelas mudam com frequência'],
      ['Política de troca e garantia', 'Cada loja tem regras próprias; leia as condições atuais'],
      ['Reputação do vendedor', 'Em marketplaces, quem vende importa tanto quanto a loja']
    ]
  },
  faq: [
    {
      q: 'Por que os links são de busca e não de produto?',
      a: 'Porque estoque e preço mudam várias vezes por dia. Um link de produto que sai de linha deixa o visitante numa página vazia; o link de busca sempre leva a uma lista atualizada.'
    },
    {
      q: 'Qual é a melhor loja?',
      a: 'Depende da peça, do seu CEP e do que você prioriza: prazo, parcelamento ou preço. A tabela de pontos fortes e de atenção desta página ajuda a decidir, mas confira sempre as condições atuais.'
    },
    {
      q: 'As lojas desta página pagam comissão?',
      a: 'Algumas sim, por meio de programas de afiliados. A comissão não muda a ordem nem o conteúdo das análises, e não interfere nas verificações de compatibilidade.'
    },
    {
      q: 'Posso confiar em qualquer anúncio de marketplace?',
      a: 'Não. Em marketplaces há vendedores de todos os perfis. Confira a reputação, se o produto é novo, se tem nota fiscal e qual é a garantia oferecida pelo vendedor.'
    }
  ],
  produtos: [
    { nome: 'Processador', termo: 'processador ryzen 5 5600' },
    { nome: 'Placa-mãe', termo: 'placa mae b550m' },
    { nome: 'Memória RAM', termo: 'memoria ram 16gb ddr4' },
    { nome: 'Placa de vídeo', termo: 'placa de video rtx 4060' },
    { nome: 'Cooler', termo: 'cooler processador tower' },
    { nome: 'Fonte', termo: 'fonte 650w' },
    { nome: 'Gabinete', termo: 'gabinete gamer atx' },
    { nome: 'SSD', termo: 'ssd nvme 1tb' }
  ],
  aviso:
    'As observações sobre as lojas são gerais e mudam com frequência. Antes de comprar, confira no site da loja as condições atuais de frete, prazo, parcelamento, troca e garantia.',
  fontes: ['Informações públicas das próprias lojas', 'Regras dos programas de afiliados de cada loja']
};
