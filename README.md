# Monta PC Brasil — compatibilidade de peças e onde comprar

Site estático, em português do Brasil, sem dependências npm. Ajuda a escolher peças de computador que encaixam entre si e mostra em quais lojas procurar cada uma.

## O que tem aqui

| Pasta | Conteúdo |
|---|---|
| `tools/` | Uma ferramenta por arquivo: `compatibilidade`, `fonte`, `onde-comprar` |
| `lib/layout.mjs` | Montagem das páginas (cabeçalho, rodapé, blocos, JSON-LD) |
| `lib/dados.mjs` | Leitura da base de peças, opções dos campos e listas de compatibilidade |
| `lib/guias.mjs` | Texto da página "Como escolher" |
| `build.mjs` | Gera o site completo em `dist/` |
| `data/pecas.json` | Base de peças curada à mão |
| `data/montagens.json` | As 5 montagens prontas |
| `data/comparacoes.json` | Os pares do comparador |
| `scripts/testar.mjs` | Testa a base, as ferramentas e o site gerado |
| `scripts/verificar-links.mjs` | Confere que nenhum `href` interno está quebrado em `dist/` |
| `scripts/servir.mjs` | Servidor local para conferir o resultado |
| `public/` | Arquivos soltos copiados para a raiz do site (ex.: verificação do Search Console) |
| `dist/` | Site pronto para publicar |

## Como rodar

```powershell
cd D:\tiktok\pc-montagem
node build.mjs              # gera dist/
node scripts/testar.mjs     # confere base, ferramentas e dist/
node scripts/servir.mjs     # abre em http://localhost:4173
```

Não há `npm install`: o projeto usa só módulos nativos do Node.

## Como adicionar uma ferramenta

1. Copie `tools/fonte.mjs` para `tools/minha-ferramenta.mjs`.
2. Ajuste `slug`, `titulo`, `resumo`, `categoria`, `campos`, `calcular`, `formatar`, `tabela`, `faq`, `produtos`, `aviso` e `fontes`.
3. **Regra importante:** `calcular()` e `formatar()` são serializadas para o navegador. Elas não podem usar nada de fora delas — só os parâmetros (`v`, `r`, `fmt`) e objetos globais como `DADOS`.
4. Para um campo `select` preenchido pelo catálogo, use `opcoes: 'cpu'` (ou `placaMae`, `memoria`, `gpu`, `cooler`, `fonte`, `gabinete`, `ssd`) e, se o campo for opcional, `opcional: true` e `rotuloVazio`.
5. Se a ferramenta precisar de uma tabela do catálogo que não aparece em nenhum campo, liste em `dadosExtras`.
6. Rode `node build.mjs` e `node scripts/testar.mjs`.

O `formatar` recebe `fmt(numero, casas, 'moeda')` e pode devolver também `listas` (blocos de problemas e alertas), `links` (links de compra) e `memoria`.

## Como adicionar peças

Edite `data/pecas.json`. Cada peça precisa de `id`, `nome`, `marca`, `termoBusca` e dos campos de compatibilidade do seu tipo. Regras:

- `id` único em todo o catálogo e com prefixo do tipo (`cpu-`, `pm-`, `mem-`, `gpu-`, `fonte-`, `gab-`, `cooler-`, `ssd-`).
- **Nunca** informe preço. Os testes falham se aparecer qualquer campo de preço.
- `termoBusca` é o texto usado para montar os links de busca nas lojas: escreva como o produto é procurado de verdade.
- Os campos `indiceJogos` (CPU e GPU) são estimativas de ordem de grandeza, com base 100 na peça de referência da categoria. Não são medições.

## Links de afiliado — o que trocar

Hoje **todos** os links de compra são links de busca, que funcionam sem cadastro. Para monetizar, troque o modelo de cada loja em `config.mjs` → `afiliados.lojas[].modelo` pelo link gerado no painel do programa de afiliados correspondente, mantendo a marcação `{termo}`:

| Loja | Programa | O que trocar |
|---|---|---|
| Amazon | Amazon Associados | basta preencher `afiliados.amazonTag`; a tag é acrescentada automaticamente |
| Mercado Livre | Programa de afiliados do Mercado Livre | `modelo` da loja `mercadolivre` |
| Kabum | Programa de afiliados Kabum | `modelo` da loja `kabum` |
| Pichau | Programa de afiliados Pichau | `modelo` da loja `pichau` |
| TerabyteShop | Programa de afiliados TerabyteShop | `modelo` da loja `terabyteshop` |
| Shopee | Programa de afiliados Shopee | `modelo` da loja `shopee` |

Os padrões de URL de busca usados como fallback (`/busca/`, `/search?q=`, `?busca=`) mudam de tempos em tempos: confira se cada um ainda abre a página de resultados da loja antes de publicar.

## Publicação no GitHub Pages (custo zero)

1. Crie um repositório **público** no GitHub e envie esta pasta.
2. No repositório: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Em **Settings → Secrets and variables → Actions → Variables**, crie:

| Variável | Valor |
|---|---|
| `SITE_URL` | `https://<seuusuario>.github.io` |
| `SITE_BASE` | `/<nome-do-repo>` — deixe vazio se o repositório se chamar `<seuusuario>.github.io` |

4. O workflow `.github/workflows/pages.yml` gera o site, roda os testes e publica a cada push.

Sem essas variáveis o site publica com a URL padrão de `config.mjs`. Para testar localmente com subpasta:

```powershell
$env:SITE_URL="https://seuusuario.github.io"; $env:SITE_BASE="/pc-montagem"; node build.mjs
```

## Avisos e honestidade

- Todas as páginas de peças, montagens e comparador exibem um aviso de que os dados são de referência e que o usuário deve conferir a ficha técnica no site do fabricante.
- Todas as páginas exibem o aviso de publicidade no rodapé, e os blocos de compra repetem o aviso junto aos links.
- Nenhum preço é publicado. O `scripts/testar.mjs` falha se alguma página contiver valor em reais ou expressões que prometam preço ou desempenho.
- O índice de desempenho do comparador é uma estimativa, não uma medição, e isso está escrito na página.

## Licença

Proprietária: todos os direitos reservados. Ninguém pode copiar, modificar, revender ou reutilizar o código, os textos ou a base de peças sem autorização por escrito. Os detalhes estão em `LICENSE`.

## Limites

As ferramentas conferem as especificações que mais geram incompatibilidade. Elas não substituem a ficha técnica do produto exato, o manual da placa-mãe, o manual do gabinete nem o auxílio de um técnico. Refrigeração líquida, número de slots de memória e conectores de energia de placas de vídeo não são verificados.
