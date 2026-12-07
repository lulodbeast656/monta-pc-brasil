// Configuração central do site. Troque aqui antes de publicar.

export const site = {
  nome: 'Monta PC Brasil',
  slogan: 'Escolha peças compatíveis e veja onde comprar',
  // URL final do site (sem barra no fim). Usada em canonical, sitemap e links.
  url: process.env.SITE_URL || 'https://montapcbrasil.pages.dev',
  // Subpasta quando o site é publicado em um repositório de projeto do GitHub Pages
  // (ex.: '/pc-montagem' para https://seuusuario.github.io/pc-montagem/). Vazio para domínio raiz.
  base: process.env.SITE_BASE || '',
  // E-mail de contato — placeholder: troque pelo seu antes de publicar.
  email: 'contato@exemplo.com.br',
  // Token do Google Search Console (método "tag HTML"). Preencha com o valor que
  // o Google informar em search.google.com/search-console → Verificar propriedade.
  googleVerificacao: process.env.GOOGLE_VERIFICACAO || '',
  // ID de editor do Google AdSense (formato ca-pub-0000000000000000).
  adsenseId: process.env.ADSENSE_ID || '',
  // Ano de referência exibido em algumas páginas.
  ano: 2026
};

// Programas de afiliados e lojas.
// amazonTag: preencha com a sua tag do Amazon Associados (ex.: 'montapcbr-20').
// Sem a tag os links funcionam, mas não geram comissão.
// As demais lojas exigem link gerado no painel de cada programa de afiliados.
// Os modelos abaixo usam {termo} como marcação e servem apenas como fallback de busca.
export const afiliados = {
  amazonTag: 'lulodbeast656-20',
  lojas: [
    {
      id: 'amazon',
      nome: 'Amazon',
      modelo: 'https://www.amazon.com.br/s?k={termo}',
      pros: [
        'Catálogo amplo, com muitas marcas e modelos de peças',
        'Entrega e devolução seguem regras padronizadas da plataforma',
        'O programa de afiliados aceita apenas uma tag no link, sem cadastro de produto'
      ],
      contras: [
        'Preço e estoque mudam com frequência, inclusive ao longo do dia',
        'Há vendedores terceiros: confira quem está vendendo antes de fechar',
        'O parcelamento depende do cartão e das condições do momento'
      ]
    },
    {
      id: 'mercadolivre',
      nome: 'Mercado Livre',
      modelo: 'https://lista.mercadolivre.com.br/{termo}',
      pros: [
        'Muitos vendedores e grande quantidade de anúncios por modelo',
        'Prazo e frete aparecem no próprio anúncio, conforme o seu CEP',
        'Programa de afiliados com painel próprio para gerar links'
      ],
      contras: [
        'Anúncios de terceiros: confira a reputação do vendedor e se é produto novo',
        'A garantia e o atendimento pós-venda dependem do vendedor',
        'Muitos anúncios sem nota fiscal — confirme antes de comprar'
      ]
    },
    {
      id: 'kabum',
      nome: 'Kabum',
      modelo: 'https://www.kabum.com.br/busca/{termo}',
      pros: [
        'Loja especializada em informática, com fichas técnicas detalhadas',
        'Parcelamento no cartão costuma ser oferecido nas compras',
        'Programa de afiliados próprio, com links gerados no painel'
      ],
      contras: [
        'Frete e prazo variam conforme o CEP e a modalidade escolhida',
        'Políticas de troca e garantia mudam ao longo do tempo: leia as condições atuais',
        'Estoque de alguns modelos acaba rápido'
      ]
    },
    {
      id: 'pichau',
      nome: 'Pichau',
      modelo: 'https://www.pichau.com.br/search?q={termo}',
      pros: [
        'Loja especializada em hardware, com linha ampla de peças',
        'Parcelamento no cartão costuma ser oferecido nas compras',
        'Programa de afiliados próprio, com links gerados no painel'
      ],
      contras: [
        'Preço e estoque mudam com frequência',
        'Confirme o prazo de entrega para o seu CEP antes de fechar',
        'Políticas de troca e garantia mudam ao longo do tempo: leia as condições atuais'
      ]
    },
    {
      id: 'terabyteshop',
      nome: 'TerabyteShop',
      modelo: 'https://www.terabyteshop.com.br/busca?busca={termo}',
      pros: [
        'Loja especializada em hardware, com foco em placas de vídeo e fontes',
        'Parcelamento no cartão costuma ser oferecido nas compras',
        'Programa de afiliados próprio, com links gerados no painel'
      ],
      contras: [
        'Estoque limitado em alguns modelos específicos',
        'Confirme prazo e frete no carrinho para o seu CEP',
        'Políticas de troca e garantia mudam ao longo do tempo: leia as condições atuais'
      ]
    },
    {
      id: 'shopee',
      nome: 'Shopee',
      modelo: 'https://shopee.com.br/search?keyword={termo}',
      pros: [
        'Muitos vendedores e promoções constantes',
        'Frete às vezes subsidiado em campanhas da plataforma',
        'Programa de afiliados próprio, com links gerados no painel'
      ],
      contras: [
        'Grande variação de vendedores e de procedência: confira sempre',
        'Confirme se é produto novo, com nota fiscal e garantia',
        'Prazos de entrega variam bastante conforme o vendedor e a região'
      ]
    }
  ],
  // Texto obrigatório de identificação de publicidade (CONAR / Portaria SENACON 3/2026).
  aviso:
    'Esta página contém links de parceria. Se você comprar por eles, podemos receber uma comissão, sem custo extra para você.',
  // Declaração exigida pelo Acordo Operacional do Programa de Associados Amazon.
  avisoAmazon: 'Como associado da Amazon, ganho comissões de compras qualificadas.'
};

// Categorias das ferramentas interativas.
export const categorias = {
  ferramentas: {
    nome: 'Ferramentas',
    descricao: 'Verificador de compatibilidade entre peças e calculadora de potência da fonte.'
  },
  lojas: {
    nome: 'Onde comprar',
    descricao: 'Lojas que vendem peças de computador no Brasil, com pontos fortes e pontos de atenção.'
  }
};

// Tipos de peça do catálogo, na ordem em que aparecem nas páginas.
export const tiposPeca = {
  cpu: { slug: 'cpu', nome: 'Processador', plural: 'Processadores', resumo: 'O processador define o socket da placa-mãe e o tipo de memória.' },
  placaMae: { slug: 'placa-mae', nome: 'Placa-mãe', plural: 'Placas-mãe', resumo: 'A placa-mãe liga todas as peças: socket, chipset, formato e tipo de memória.' },
  memoria: { slug: 'memoria', nome: 'Memória RAM', plural: 'Memórias RAM', resumo: 'DDR4 e DDR5 não são intercambiáveis: a placa-mãe define o tipo.' },
  gpu: { slug: 'gpu', nome: 'Placa de vídeo', plural: 'Placas de vídeo', resumo: 'Comprimento e consumo são os dois dados que mais geram incompatibilidade.' },
  cooler: { slug: 'cooler', nome: 'Cooler', plural: 'Coolers', resumo: 'A altura do cooler precisa caber no gabinete e o suporte precisa cobrir o socket.' },
  fonte: { slug: 'fonte', nome: 'Fonte', plural: 'Fontes', resumo: 'Potência, formato e certificação: o que observar antes de comprar.' },
  gabinete: { slug: 'gabinete', nome: 'Gabinete', plural: 'Gabinetes', resumo: 'O gabinete limita o tamanho da placa de vídeo, a altura do cooler e o formato da fonte.' },
  ssd: { slug: 'ssd', nome: 'SSD', plural: 'SSDs', resumo: 'SATA ou M.2 NVMe: confira os slots da placa-mãe antes de escolher.' }
};

// Aviso de referência exibido nas páginas com dados de peças.
export const AVISO_REFERENCIA =
  'Os dados desta página são de referência, montados a partir de fichas técnicas públicas. Comprimento de placa de vídeo, altura de cooler, limites de gabinete e consumo variam conforme o modelo exato e o lote. Confira sempre a ficha técnica no site do fabricante e na página do produto antes de comprar.';
