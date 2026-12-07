// Conteúdo em texto das páginas fixas (guia de compatibilidade).

import { site, tiposPeca } from '../config.mjs';
import { esc, caminho } from './layout.mjs';

export function corpoComoEscolher() {
  const tipos = Object.entries(tiposPeca)
    .map(
      ([chave, t]) =>
        `<li><a href="${caminho('/pecas/' + t.slug + '/')}">${esc(t.plural)}</a> — ${esc(t.resumo)}</li>`
    )
    .join('');

  return `
<nav class="trilha"><a href="${caminho('/')}">Início</a> › <span>Como escolher</span></nav>
<article class="guia">
  <h1>Como escolher peças compatíveis para montar um PC</h1>
  <p class="resumo">Um guia direto para quem está montando o primeiro computador: quais especificações precisam bater entre as peças e onde conferir cada uma.</p>

  <h2>A ordem de decisão que evita retrabalho</h2>
  <p>Quase todo erro de compatibilidade nasce da mesma situação: escolher uma peça isolada, sem saber o que as outras exigem. Uma ordem que funciona bem é decidir de dentro para fora.</p>
  <ol>
    <li><strong>Processador.</strong> Ele define o socket da placa-mãe e, junto com ela, o tipo de memória.</li>
    <li><strong>Placa-mãe.</strong> Precisa ter o mesmo socket do processador e o mesmo tipo de memória que você vai comprar.</li>
    <li><strong>Memória.</strong> DDR4 e DDR5 têm entalhes diferentes: não existe adaptador.</li>
    <li><strong>Placa de vídeo.</strong> Olhe o comprimento, que é a medida que mais reprova uma montagem.</li>
    <li><strong>Cooler.</strong> Precisa ter suporte ao socket e caber na altura do gabinete.</li>
    <li><strong>Gabinete.</strong> Ele limita o formato da placa-mãe, o comprimento da placa de vídeo, a altura do cooler e o formato da fonte.</li>
    <li><strong>Fonte.</strong> Por último, porque a potência depende de todas as peças anteriores.</li>
    <li><strong>SSD.</strong> Confira quantos slots M.2 a placa-mãe tem.</li>
  </ol>
  <p>Se você inverter a ordem e começar pelo gabinete ou pela placa de vídeo, é bem mais fácil descobrir tarde demais que a peça não cabe.</p>

  <h2>Socket: o encaixe entre processador e placa-mãe</h2>
  <p>Socket é o nome do soquete da placa-mãe. Um processador AM5 só instala em uma placa-mãe AM5; um processador LGA1700 só instala em uma placa-mãe LGA1700. Não existe adaptador, e tentar forçar o encaixe danifica os contatos.</p>
  <ul>
    <li><strong>AM4</strong> — plataforma AMD com memória DDR4. Ainda muito vendida no Brasil por causa do custo.</li>
    <li><strong>AM5</strong> — plataforma AMD atual, só com memória DDR5.</li>
    <li><strong>LGA1700</strong> — plataforma Intel das gerações 12, 13 e 14. Placas-mãe existem em versões DDR4 e DDR5.</li>
    <li><strong>LGA1200</strong> — plataforma Intel das gerações 10 e 11, com memória DDR4.</li>
  </ul>
  <p>Onde conferir: na página do processador, o campo "Socket" ou "Soquete"; na página da placa-mãe, o mesmo campo. Os dois precisam ser idênticos.</p>

  <h2>Memória: DDR4 e DDR5 não se misturam</h2>
  <p>Uma placa-mãe aceita um único tipo de memória. Há placas LGA1700 vendidas em duas versões, uma DDR4 e outra DDR5, com nomes quase iguais — o sufixo no nome do modelo é o que diferencia. Leia o nome completo antes de comprar.</p>
  <ul>
    <li>A memória precisa ser do tipo aceito pela placa-mãe.</li>
    <li>O processador também precisa trabalhar com aquele tipo. Nos modelos Intel das gerações 12 a 14 isso depende da placa-mãe escolhida.</li>
    <li>Dois pentes costumam render mais que um, porque ativam o dual channel. Um kit de 16 GB em 2×8 GB costuma ser melhor que um pente de 16 GB.</li>
    <li>A frequência importa menos do que o tipo: 3200 MHz em DDR4 e 5600 MHz em DDR5 já atendem bem a maioria dos casos.</li>
  </ul>

  <h2>Placa de vídeo: comprimento, slots e consumo</h2>
  <p>O mesmo chip é vendido por vários fabricantes em modelos com tamanhos bem diferentes. Um RTX 4060, por exemplo, existe em versões de menos de 200 mm e de mais de 300 mm. Por isso a medida que você precisa conferir é a do modelo exato, não a do chip.</p>
  <ul>
    <li><strong>Comprimento.</strong> Compare com o limite do gabinete. Modelos de três ventoinhas frequentemente passam de 300 mm.</li>
    <li><strong>Slots ocupados.</strong> Placas de dois slots são o padrão; modelos de três slots são mais espessos e podem bloquear slots vizinhos ou não caber em gabinetes estreitos.</li>
    <li><strong>Consumo.</strong> Entra na conta da fonte. Placas de alto desempenho pedem fontes maiores e, às vezes, conectores de energia específicos.</li>
  </ul>

  <h2>Cooler: altura e suporte ao socket</h2>
  <p>Coolers de torre são altos, e gabinetes compactos têm limite de altura. A folga costuma ser de poucos milímetros, então confira sempre.</p>
  <ul>
    <li>A altura do cooler precisa ser menor ou igual ao limite do gabinete.</li>
    <li>O cooler precisa ter kit de fixação para o socket do seu processador. Um cooler antigo pode não ter suporte a plataformas novas.</li>
    <li>Processadores vendidos em caixa fechada costumam vir com cooler; os vendidos sem cooler precisam de um cooler à parte.</li>
    <li>O cooler também precisa dar conta do TDP do processador. Um cooler pequeno em um processador de 125 W funciona, mas perde desempenho em cargas longas.</li>
  </ul>
  <p>Refrigeração líquida não entra nesta verificação de altura: para ela, o que importa é o tamanho do radiador suportado pelo gabinete.</p>

  <h2>Gabinete: o limite físico da montagem</h2>
  <p>O gabinete é a peça que mais limita o que você pode instalar. Antes de escolher, confira quatro coisas:</p>
  <ul>
    <li><strong>Formatos de placa-mãe aceitos.</strong> ATX, mATX e ITX. Uma placa ATX não cabe em um gabinete mATX.</li>
    <li><strong>Comprimento máximo de placa de vídeo.</strong> Compare com o modelo exato que você quer.</li>
    <li><strong>Altura máxima do cooler.</strong> Compare com o cooler escolhido.</li>
    <li><strong>Formato da fonte.</strong> Gabinetes ITX e alguns compactos exigem fonte SFX em vez de ATX.</li>
  </ul>
  <p>Gabinetes com frente e topo vazados costumam ajudar na temperatura, mas isso depende também das ventoinhas e do cabo management. É um detalhe de qualidade, não de compatibilidade.</p>

  <h2>Fonte: potência, formato e certificação</h2>
  <p>A potência da fonte é a capacidade máxima dela, não o consumo do PC. Um computador que consome 300 W pode usar uma fonte de 550 W sem nenhum problema.</p>
  <ul>
    <li>Some o consumo do processador, da placa de vídeo e das demais peças, e aplique uma margem. 30% é uma folga conservadora para os picos de consumo.</li>
    <li>Fonte no limite reinicia o computador em momentos de carga alta, e trabalhar assim encurta a vida útil.</li>
    <li>Fonte muito acima do necessário também não é ideal: a eficiência é melhor entre 40% e 80% da carga.</li>
    <li>A certificação 80 Plus indica eficiência energética. Bronze atende bem a maioria; Gold é um bom equilíbrio para configurações mais caras.</li>
    <li>Confirme o formato aceito pelo gabinete: ATX ou SFX.</li>
  </ul>

  <h2>SSD: SATA ou M.2 NVMe</h2>
  <p>SSDs SATA usam um cabo de dados e um de energia, e cabem em qualquer placa-mãe com porta SATA. SSDs M.2 NVMe encaixam direto na placa-mãe e são bem mais rápidos, mas dependem de um slot M.2 livre.</p>
  <ul>
    <li>Confira quantos slots M.2 a placa-mãe tem antes de comprar vários SSDs NVMe.</li>
    <li>A geração PCIe do SSD é a do próprio SSD; a placa-mãe precisa suportar aquela geração para aproveitar toda a velocidade, mas o SSD funciona em geração menor.</li>
    <li>Para uso geral, um SSD NVMe de 1 TB já resolve bem. SSDs SATA continuam sendo uma boa opção para armazenamento extra.</li>
  </ul>

  <h2>Erros comuns em montagens de primeira viagem</h2>
  <ul>
    <li>Comprar memória do tipo errado para a placa-mãe — o erro mais frequente.</li>
    <li>Escolher a placa de vídeo pelo chip e não pelo modelo, e descobrir que ela não cabe no gabinete.</li>
    <li>Esquecer que o processador não tem vídeo integrado e que, sem placa de vídeo, o PC não mostra imagem.</li>
    <li>Comprar um cooler alto demais para um gabinete compacto.</li>
    <li>Escolher uma fonte SFX para um gabinete ATX, ou uma ATX para um gabinete ITX.</li>
    <li>Dimensionar a fonte no limite, sem margem para os picos de consumo.</li>
    <li>Não conferir se a placa-mãe tem saída de vídeo quando se pretende usar o vídeo integrado.</li>
  </ul>

  <h2>Como usar as ferramentas deste site</h2>
  <p>O <a href="${caminho('/compatibilidade/')}">verificador de compatibilidade</a> confere socket, tipo de memória, formato da placa-mãe, comprimento da placa de vídeo, altura do cooler, formato da fonte, suporte do cooler ao socket e potência da fonte. A <a href="${caminho('/fonte/')}">calculadora de fonte</a> soma o consumo e recomenda uma potência comercial. A página <a href="${caminho('/onde-comprar/')}">onde comprar</a> reúne as lojas e o que conferir em cada uma.</p>
  <p>As <a href="${caminho('/montagens/')}">montagens prontas</a> são exemplos de configuração que passam pelo mesmo verificador, e o <a href="${caminho('/comparador/')}">comparador</a> mostra lado a lado as especificações de processadores e placas de vídeo.</p>

  <h2>Catálogo de peças</h2>
  <ul class="lista-simples">${tipos}</ul>

  <h2>O que sempre conferir antes de comprar</h2>
  <ul>
    <li>A ficha técnica do produto exato, no site do fabricante e na página da loja.</li>
    <li>O manual da placa-mãe, principalmente para slots, conectores e atualização de BIOS.</li>
    <li>O manual do gabinete, para as medidas máximas reais.</li>
    <li>As condições de garantia, nota fiscal e prazo de entrega da loja.</li>
  </ul>
  <p>Nenhuma ferramenta substitui essa leitura. As informações do ${esc(site.nome)} são de referência e podem não refletir mudanças recentes de linha, lote ou revisão de produto.</p>
</article>`;
}
