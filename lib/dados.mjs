// Acesso à base de peças (data/pecas.json) e às lojas (config.mjs).

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afiliados, tiposPeca } from '../config.mjs';

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

export const TIPOS = Object.keys(tiposPeca);

export async function carregarPecas() {
  const bruto = JSON.parse(await readFile(path.join(raiz, 'data', 'pecas.json'), 'utf8'));
  const porId = {};
  const listas = {};
  for (const tipo of TIPOS) {
    listas[tipo] = bruto[tipo] || [];
    porId[tipo] = {};
    for (const peca of listas[tipo]) porId[tipo][peca.id] = peca;
  }
  return { bruto, listas, porId };
}

export function rotuloOpcao(tipo, peca) {
  switch (tipo) {
    case 'cpu':
      return `${peca.nome} — ${peca.socket}, ${peca.memoriaSuportada}, ${peca.tdpWatts} W`;
    case 'placaMae':
      return `${peca.nome} — ${peca.socket}, ${peca.chipset}, ${peca.memoria}, ${peca.formato}`;
    case 'memoria':
      return `${peca.nome}`;
    case 'gpu':
      return `${peca.nome} — ${peca.comprimentoMm} mm, ${peca.consumoWatts} W`;
    case 'cooler':
      return `${peca.nome} — ${peca.alturaMm} mm, até ${peca.tdpSuportadoWatts} W`;
    case 'fonte':
      return `${peca.nome} — ${peca.certificacao}, ${peca.formato}`;
    case 'gabinete':
      return `${peca.nome} — ${peca.formatosPlaca.join('/')}, placa de vídeo até ${peca.gpuMaxMm} mm`;
    case 'ssd':
      return `${peca.nome}`;
    default:
      return peca.nome;
  }
}

export function opcoes(lista, tipo, opcional = false, rotuloVazio = 'Nenhum') {
  const itens = lista
    .slice()
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
    .map((p) => ({ valor: p.id, rotulo: rotuloOpcao(tipo, p) }));
  if (opcional) itens.unshift({ valor: 'nenhum', rotulo: rotuloVazio });
  return itens;
}

// Lojas no formato que o navegador usa (sem os textos de prós e contras).
export function lojasParaCliente() {
  return afiliados.lojas.map((l) => ({ id: l.id, nome: l.nome, modelo: l.modelo }));
}

// Roda a mesma função calcular() da ferramenta no Node, com o catálogo completo.
// Serve para o build verificar as montagens prontas com a lógica real do navegador.
export function verificarComFerramenta(ferramenta, porId, selecao) {
  globalThis.DADOS = { ...porId, lojas: lojasParaCliente(), amazonTag: afiliados.amazonTag };
  return ferramenta.calcular(selecao);
}

export function nomeCurto(tipo, peca) {
  if (tipo === 'gpu' && peca.chip) return peca.chip;
  return peca.nome.replace(/^(AMD|Intel)\s+/i, '');
}

// Pares [rótulo, valor] para exibir as especificações de uma peça.
export function especificacoes(tipo, p) {
  switch (tipo) {
    case 'cpu':
      return [
        ['Marca', p.marca],
        ['Socket', p.socket],
        ['TDP informado', p.tdpWatts + ' W'],
        ['Memória suportada', p.memoriaSuportada === 'ambos' ? 'DDR4 ou DDR5' : p.memoriaSuportada],
        ['Vídeo integrado', p.videoIntegrado ? 'Sim' : 'Não'],
        ['Índice de desempenho em jogos (estimativa)', String(p.indiceJogos)]
      ];
    case 'placaMae':
      return [
        ['Marca', p.marca],
        ['Socket', p.socket],
        ['Chipset', p.chipset],
        ['Memória', p.memoria],
        ['Formato', p.formato],
        ['Slots M.2', String(p.slotsM2)]
      ];
    case 'memoria':
      return [
        ['Marca', p.marca],
        ['Tipo', p.tipo],
        ['Capacidade total', p.capacidadeGB + ' GB'],
        ['Pentes no kit', String(p.pentes)],
        ['Frequência', p.frequenciaMHz + ' MHz']
      ];
    case 'gpu':
      return [
        ['Marca', p.marca],
        ['Chip', p.chip],
        ['Comprimento', p.comprimentoMm + ' mm'],
        ['Consumo informado', p.consumoWatts + ' W'],
        ['Slots ocupados', String(p.slotsOcupados)],
        ['Índice de desempenho em jogos (estimativa)', String(p.indiceJogos)]
      ];
    case 'cooler':
      return [
        ['Marca', p.marca],
        ['Altura', p.alturaMm + ' mm'],
        ['Sockets suportados', p.sockets.join(', ')],
        ['TDP suportado', p.tdpSuportadoWatts + ' W']
      ];
    case 'fonte':
      return [
        ['Marca', p.marca],
        ['Potência', p.potenciaWatts + ' W'],
        ['Formato', p.formato],
        ['Certificação', p.certificacao]
      ];
    case 'gabinete':
      return [
        ['Marca', p.marca],
        ['Formatos de placa-mãe', p.formatosPlaca.join(', ')],
        ['Placa de vídeo até', p.gpuMaxMm + ' mm'],
        ['Cooler até', p.coolerMaxMm + ' mm'],
        ['Formato da fonte', p.fonteFormato]
      ];
    case 'ssd':
      return [
        ['Marca', p.marca],
        ['Formato', p.formato],
        ['Capacidade', p.capacidadeGB + ' GB'],
        ['Interface', p.pcieGen ? 'PCIe ' + p.pcieGen + '.0' : 'SATA III']
      ];
    default:
      return [['Nome', p.nome]];
  }
}

// Peças do catálogo que se encaixam com a peça informada (apenas o eixo principal de compatibilidade).
export function compativeis(tipo, p, listas) {
  const out = [];
  if (tipo === 'cpu') {
    out.push({ titulo: 'Placas-mãe com socket ' + p.socket, itens: listas.placaMae.filter((x) => x.socket === p.socket) });
    out.push({
      titulo: 'Coolers com suporte a ' + p.socket,
      itens: listas.cooler.filter((x) => x.sockets.includes(p.socket))
    });
  }
  if (tipo === 'placaMae') {
    out.push({ titulo: 'Processadores com socket ' + p.socket, itens: listas.cpu.filter((x) => x.socket === p.socket) });
    out.push({ titulo: 'Memórias ' + p.memoria, itens: listas.memoria.filter((x) => x.tipo === p.memoria) });
    out.push({
      titulo: 'Gabinetes que aceitam ' + p.formato,
      itens: listas.gabinete.filter((x) => x.formatosPlaca.includes(p.formato))
    });
  }
  if (tipo === 'memoria') {
    out.push({
      titulo: 'Placas-mãe que aceitam ' + p.tipo,
      itens: listas.placaMae.filter((x) => x.memoria === p.tipo)
    });
  }
  if (tipo === 'gpu') {
    out.push({
      titulo: 'Gabinetes que comportam ' + p.comprimentoMm + ' mm',
      itens: listas.gabinete.filter((x) => x.gpuMaxMm >= p.comprimentoMm)
    });
  }
  if (tipo === 'cooler') {
    out.push({
      titulo: 'Gabinetes que comportam ' + p.alturaMm + ' mm de altura',
      itens: listas.gabinete.filter((x) => x.coolerMaxMm >= p.alturaMm)
    });
    out.push({
      titulo: 'Processadores com socket suportado',
      itens: listas.cpu.filter((x) => p.sockets.includes(x.socket))
    });
  }
  if (tipo === 'fonte') {
    out.push({
      titulo: 'Gabinetes que aceitam fonte ' + p.formato,
      itens: listas.gabinete.filter((x) => x.fonteFormato === p.formato)
    });
  }
  if (tipo === 'gabinete') {
    out.push({
      titulo: 'Placas-mãe com formato aceito',
      itens: listas.placaMae.filter((x) => p.formatosPlaca.includes(x.formato))
    });
    out.push({
      titulo: 'Placas de vídeo que cabem',
      itens: listas.gpu.filter((x) => x.comprimentoMm <= p.gpuMaxMm)
    });
    out.push({
      titulo: 'Coolers que cabem',
      itens: listas.cooler.filter((x) => x.alturaMm <= p.coolerMaxMm)
    });
    out.push({
      titulo: 'Fontes no formato ' + p.fonteFormato,
      itens: listas.fonte.filter((x) => x.formato === p.fonteFormato)
    });
  }
  return out;
}
