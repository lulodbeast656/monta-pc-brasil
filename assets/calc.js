/* Lógica comum das ferramentas. Sem dependências. */
(function () {
  'use strict';

  var F = window.FERRAMENTA;
  if (!F) return;

  var form = document.getElementById('form');
  var caixa = document.getElementById('resultado');
  if (!form || !caixa) return;

  function fmt(numero, casas, tipo) {
    var n = Number(numero);
    if (!isFinite(n)) return '—';
    var texto = n.toFixed(casas === undefined ? 2 : casas);
    var partes = texto.split('.');
    partes[0] = partes[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    var saida = partes.length > 1 ? partes[0] + ',' + partes[1] : partes[0];
    return tipo === 'moeda' ? 'R$ ' + saida : saida;
  }

  function lerParametros() {
    var mapa = {};
    var busca = window.location.search.replace(/^\?/, '');
    if (!busca) return mapa;
    busca.split('&').forEach(function (par) {
      var pedacos = par.split('=');
      if (pedacos.length === 2) mapa[decodeURIComponent(pedacos[0])] = decodeURIComponent(pedacos[1].replace(/\+/g, ' '));
    });
    return mapa;
  }

  var parametros = lerParametros();
  var predefinido = window.PREDEFINIDO || {};

  function valorInicial(campo) {
    if (parametros[campo.id] !== undefined) return parametros[campo.id];
    if (predefinido[campo.id] !== undefined) return predefinido[campo.id];
    return campo.padrao;
  }

  function montarFormulario() {
    F.campos.forEach(function (campo) {
      var bloco = document.createElement('div');
      bloco.className = 'campo';

      var rotulo = document.createElement('label');
      rotulo.htmlFor = 'campo-' + campo.id;
      rotulo.textContent = campo.rotulo;
      bloco.appendChild(rotulo);

      var entrada;
      if (campo.tipo === 'select') {
        entrada = document.createElement('select');
        (campo.opcoes || []).forEach(function (op) {
          var o = document.createElement('option');
          o.value = op.valor;
          o.textContent = op.rotulo;
          entrada.appendChild(o);
        });
      } else if (campo.tipo === 'text') {
        entrada = document.createElement('input');
        entrada.type = 'text';
        if (campo.maxlength) entrada.maxLength = campo.maxlength;
        if (campo.placeholder) entrada.placeholder = campo.placeholder;
      } else {
        entrada = document.createElement('input');
        entrada.type = 'number';
        entrada.step = campo.step || 'any';
        if (campo.min !== undefined) entrada.min = campo.min;
        if (campo.max !== undefined) entrada.max = campo.max;
      }
      entrada.id = 'campo-' + campo.id;
      entrada.name = campo.id;
      entrada.value = valorInicial(campo);
      entrada.addEventListener('input', calcular);
      entrada.addEventListener('change', calcular);
      bloco.appendChild(entrada);

      if (campo.dica) {
        var dica = document.createElement('small');
        dica.textContent = campo.dica;
        bloco.appendChild(dica);
      }
      form.appendChild(bloco);
    });

    var acoes = document.createElement('div');
    acoes.className = 'acoes';
    var botao = document.createElement('button');
    botao.type = 'submit';
    botao.textContent = 'Calcular';
    acoes.appendChild(botao);
    form.appendChild(acoes);
  }

  function lerValores() {
    var valores = {};
    F.campos.forEach(function (campo) {
      var el = document.getElementById('campo-' + campo.id);
      if (!el) return;
      if (campo.tipo === 'select' || campo.tipo === 'text') valores[campo.id] = el.value;
      else valores[campo.id] = Number(el.value);
    });
    return valores;
  }

  function validar(valores) {
    var erros = [];
    F.campos.forEach(function (campo) {
      if (campo.tipo === 'select') return;
      if (campo.tipo === 'text') {
        if (!String(valores[campo.id] || '').trim()) erros.push('Preencha "' + campo.rotulo + '".');
        return;
      }
      var v = valores[campo.id];
      if (!isFinite(v)) erros.push('Informe um número em "' + campo.rotulo + '".');
      else if (campo.min !== undefined && v < campo.min) erros.push('"' + campo.rotulo + '" deve ser no mínimo ' + campo.min + '.');
      else if (campo.max !== undefined && v > campo.max) erros.push('"' + campo.rotulo + '" deve ser no máximo ' + campo.max + '.');
    });
    return erros;
  }

  function criar(tag, classe, texto) {
    var el = document.createElement(tag);
    if (classe) el.className = classe;
    if (texto !== undefined) el.textContent = texto;
    return el;
  }

  function renderizar(resultado) {
    caixa.innerHTML = '';

    var destaque = criar('div', 'destaque' + (resultado.destaque.classe ? ' ' + resultado.destaque.classe : ''));
    destaque.appendChild(criar('span', 'destaque-rotulo', resultado.destaque.rotulo));
    destaque.appendChild(criar('strong', 'destaque-valor', resultado.destaque.valor));
    caixa.appendChild(destaque);

    var lista = criar('ul', 'linhas');
    resultado.linhas.forEach(function (linha) {
      var li = criar('li');
      if (linha.classe) li.className = linha.classe;
      li.appendChild(criar('span', 'linha-rotulo', linha.rotulo));
      li.appendChild(criar('span', 'linha-valor', linha.valor));
      lista.appendChild(li);
    });
    caixa.appendChild(lista);

    (resultado.listas || []).forEach(function (bloco) {
      if (!bloco.itens || !bloco.itens.length) return;
      var secao = criar('div', 'bloco-lista ' + (bloco.classe || ''));
      if (bloco.titulo) secao.appendChild(criar('h3', null, bloco.titulo));
      var ul = criar('ul');
      bloco.itens.forEach(function (item) {
        var li = criar('li');
        li.appendChild(criar('strong', null, item.rotulo));
        if (item.valor) li.appendChild(criar('span', null, ' — ' + item.valor));
        ul.appendChild(li);
      });
      secao.appendChild(ul);
      caixa.appendChild(secao);
    });

    if (resultado.links && resultado.links.length) {
      var blocoLinks = criar('div', 'bloco-lista links-resultado');
      if (resultado.linksTitulo) blocoLinks.appendChild(criar('h3', null, resultado.linksTitulo));
      var ulLinks = criar('ul');
      resultado.links.forEach(function (item) {
        var li = criar('li');
        var a = criar('a', null, item.rotulo);
        a.href = item.url;
        a.rel = 'nofollow sponsored noopener';
        a.target = '_blank';
        li.appendChild(a);
        if (item.valor) li.appendChild(criar('span', null, ' — ' + item.valor));
        ulLinks.appendChild(li);
      });
      blocoLinks.appendChild(ulLinks);
      if (resultado.linksNota) blocoLinks.appendChild(criar('p', 'nota', resultado.linksNota));
      caixa.appendChild(blocoLinks);
    }

    if (resultado.memoria && resultado.memoria.length) {
      var det = criar('details', 'memoria');
      det.appendChild(criar('summary', null, 'Ver a memória de cálculo'));
      var ol = criar('ol');
      resultado.memoria.forEach(function (passo) {
        ol.appendChild(criar('li', null, passo));
      });
      det.appendChild(ol);
      caixa.appendChild(det);
    }

    var copiar = criar('button', 'copiar', 'Copiar resultado');
    copiar.type = 'button';
    copiar.addEventListener('click', function () {
      var texto =
        resultado.destaque.rotulo + ': ' + resultado.destaque.valor + '\n' +
        resultado.linhas.map(function (l) { return l.rotulo + ': ' + l.valor; }).join('\n');
      (resultado.listas || []).forEach(function (bloco) {
        if (!bloco.itens || !bloco.itens.length) return;
        texto += '\n' + (bloco.titulo || '') + ':';
        bloco.itens.forEach(function (item) {
          texto += '\n- ' + item.rotulo + (item.valor ? ': ' + item.valor : '');
        });
      });
      if (navigator.clipboard) {
        navigator.clipboard.writeText(texto).then(function () {
          copiar.textContent = 'Copiado!';
          setTimeout(function () { copiar.textContent = 'Copiar resultado'; }, 2000);
        });
      }
    });
    caixa.appendChild(copiar);
  }

  function calcular(evento) {
    if (evento && evento.preventDefault) evento.preventDefault();
    var valores = lerValores();
    var erros = validar(valores);
    if (erros.length) {
      caixa.innerHTML = '';
      var ul = criar('ul', 'erros');
      erros.forEach(function (e) { ul.appendChild(criar('li', null, e)); });
      caixa.appendChild(ul);
      return;
    }
    try {
      var bruto = F.calcular(valores);
      renderizar(F.formatar(valores, bruto, fmt));
    } catch (erro) {
      caixa.innerHTML = '';
      caixa.appendChild(criar('p', 'erros', 'Não foi possível calcular com esses valores. Revise os campos.'));
      if (window.console) console.error(erro);
    }
  }

  montarFormulario();
  form.addEventListener('submit', calcular);
  calcular();
})();
