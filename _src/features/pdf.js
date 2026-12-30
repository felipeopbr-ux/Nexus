(function () {
  'use strict';
  var $ = function (id) {
    return document.getElementById(id);
  };
  var PW = 794,
    PH = 1123,
    MG = 40,
    SEG = PH - MG * 2,
    A4W = 595.28,
    A4H = 841.89,
    KEY = 'ff_pdf_opts_v3';
  var MN = [
    'Janeiro',
    'Fevereiro',
    'Março',
    'Abril',
    'Maio',
    'Junho',
    'Julho',
    'Agosto',
    'Setembro',
    'Outubro',
    'Novembro',
    'Dezembro'
  ];
  var OPTS = [
    ['g', 'Gráficos'],
    ['c', 'Comparar com período anterior'],
    ['a', 'Contas e cofrinhos'],
    ['l', 'Lista de movimentações']
  ];
  var layout = null,
    timer = null,
    seq = 0,
    libP = null,
    busy = false;
  function loadOpts() {
    var d = { g: 1, c: 1, a: 1, l: 1 };
    try {
      var o = JSON.parse(volatileUI.getItem(KEY));
      if (o)
        OPTS.forEach(function (x) {
          if (x[0] in o) d[x[0]] = o[x[0]];
        });
    } catch (e) {}
    return d;
  }
  function readOp() {
    var o = {};
    OPTS.forEach(function (x) {
      var i = $('pvo_' + x[0]);
      o[x[0]] = !!(i && i.checked);
    });
    return o;
  }
  function period() {
    var m = $('pvM').value;
    return { m: m === 'all' ? 'all' : Number(m), y: Number($('pvY').value) };
  }
  function html() {
    var p = period();
    return window.__pdfHtml(readOp(), p.m, p.y);
  }
  function fileName() {
    var p = period();
    return (
      'relatorio_' +
      window
        .__pdfLabel(p.m, p.y)
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '_') +
      '.pdf'
    );
  }
  function cuts(doc) {
    var win = doc.defaultView,
      H = Math.ceil(Math.max(doc.body.scrollHeight, doc.documentElement.scrollHeight));
    var top = function (el) {
      return el.getBoundingClientRect().top + win.scrollY;
    };
    var cand = [].slice
      .call(doc.querySelectorAll('section,tr,.cards,.grid2,.head'))
      .filter(function (el) {
        return el.matches('.grid2') || !el.closest('.grid2');
      })
      .map(top)
      .filter(function (v) {
        return v > 1;
      })
      .sort(function (a, b) {
        return a - b;
      });
    var forced = [].slice.call(doc.querySelectorAll('.break')).map(top);
    var heads = [].slice.call(doc.querySelectorAll('h2')).map(function (e) {
      var r = e.getBoundingClientRect();
      return { t: r.top + win.scrollY, b: r.bottom + win.scrollY };
    });
    var tb = doc.querySelector('section.lst tbody'),
      h2 = doc.querySelector('section.lst h2');
    var Hn = function () {
      return Math.ceil(doc.body.getBoundingClientRect().bottom + win.scrollY);
    };
    if (tb)
      [].slice
        .call(tb.rows)
        .reverse()
        .forEach(function (r) {
          tb.appendChild(r);
        });
    while (Hn() > SEG && tb && tb.rows.length > 0) {
      tb.deleteRow(tb.rows.length - 1);
    }
    if (tb && h2) {
      if (!tb.rows.length) h2.parentNode.remove();
      else h2.firstChild.nodeValue = 'Últimas movimentações (' + tb.rows.length + ')';
    }
    var tg = [].slice.call(doc.querySelectorAll('section')).filter(function (x) {
      return /Maiores gastos/.test(x.textContent.slice(0, 40));
    })[0];
    while (Hn() > SEG && tg && tg.querySelectorAll('tr').length > 3) {
      var q = tg.querySelectorAll('tr');
      q[q.length - 1].remove();
    }
    var ft = doc.querySelector('.foot');
    if (Hn() > SEG && ft) ft.remove();
    H = Hn();
    if (H <= SEG + 40) return { starts: [0], H: Math.min(H, SEG) };
    var starts = [0],
      start = 0,
      guard = 0;
    while (H - start > SEG && guard++ < 200) {
      var lim = start + SEG,
        cut = lim;
      var f = forced.filter(function (v) {
        return v > start + 20 && v <= lim;
      })[0];
      if (f) cut = f;
      else {
        var c = cand.filter(function (v) {
          return v > start + SEG * 0.45 && v <= lim + 0.5;
        });
        if (c.length) cut = c[c.length - 1];
        heads.forEach(function (h) {
          if (h.t < cut && h.b > cut - 70 && h.t > start + 100) cut = h.t;
        });
      }
      if (cut <= start + 50) cut = lim;
      cut = Math.round(cut);
      starts.push(cut);
      start = cut;
    }
    return { starts: starts, H: H };
  }
  function fit() {
    var v = $('pvView'),
      w = $('pvWrap'),
      pa = $('pvPaper');
    if (!v || !w) return;
    var sc = Math.min(1, (v.clientWidth - 24) / PW);
    pa.style.transform = 'scale(' + sc + ')';
    w.style.width = Math.round(PW * sc) + 'px';
    w.style.height = Math.round((((layout && layout.H) || PH) + 80) * sc) + 'px';
  }
  function refresh() {
    var my = ++seq,
      fr = $('pvFrame');
    if (!fr) return;
    $('pvLoad').style.display = 'flex';
    $('pvLoad').textContent = 'Montando a pré-visualização…';
    var h;
    try {
      h = html();
    } catch (e) {
      console.error(e);
      $('pvLoad').textContent = 'Erro ao montar o relatório.';
      return;
    }
    fr.onload = function () {
      if (my !== seq) return;
      var doc = fr.contentDocument,
        c = cuts(doc);
      fr.style.height = c.H + 'px';
      layout = c;
      doc.body.style.position = 'relative';
      c.starts.slice(1).forEach(function (y, i) {
        var d = doc.createElement('div');
        d.style.cssText =
          'position:absolute;left:0;right:0;top:' +
          y +
          'px;border-top:2px dashed #8793ab;z-index:9;pointer-events:none';
        d.innerHTML =
          '<span style="position:absolute;right:8px;top:2px;font:700 9px Arial;color:#8793ab;background:#fff;padding:0 4px">Página ' +
          (i + 2) +
          '</span>';
        doc.body.appendChild(d);
      });
      $('pvPages').textContent = c.starts.length + (c.starts.length === 1 ? ' página' : ' páginas');
      $('pvLoad').style.display = 'none';
      fit();
    };
    fr.srcdoc = h;
  }
  function later() {
    clearTimeout(timer);
    timer = setTimeout(refresh, 250);
  }
  function onKey(e) {
    if (e.key === 'Escape' && !busy) close();
  }
  function close() {
    var o = $('pvOv');
    if (o) o.remove();
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', fit);
    clearTimeout(timer);
    layout = null;
    seq++;
  }
  window.exportPDF = function () {
    close();
    var now = new Date(),
      fmEl = $('filterMonth'),
      fyEl = $('filterYear');
    var fm = fmEl ? fmEl.value : String(now.getMonth()),
      fy = (fyEl && Number(fyEl.value)) || now.getFullYear();
    var ys = {};
    ys[now.getFullYear()] = 1;
    ys[fy] = 1;
    (appState.transactions || []).forEach(function (t) {
      var y = parseInt(String(t.date).slice(0, 4), 10);
      if (y > 1990 && y < 2100) ys[y] = 1;
    });
    var years = Object.keys(ys)
        .map(Number)
        .sort(function (a, b) {
          return b - a;
        }),
      op = loadOpts();
    var o = document.createElement('div');
    o.id = 'pvOv';
    o.setAttribute('role', 'dialog');
    o.setAttribute('aria-modal', 'true');
    o.innerHTML =
      '<div class="pv-head"><div class="pv-title"><i class="fa-solid fa-file-pdf"></i><span>Relatório em PDF</span><span class="pv-badge" id="pvPages">…</span></div><button id="pvX" aria-label="Fechar" class="pv-x"><i class="fa-solid fa-xmark"></i></button></div>' +
      '<div class="pv-main"><div class="pv-side"><div><h4>Período</h4><div class="pv-two"><select id="pvM" aria-label="Mês"><option value="all">Ano inteiro</option>' +
      MN.map(function (n, i) {
        return '<option value="' + i + '"' + (String(i) === fm ? ' selected' : '') + '>' + n + '</option>';
      }).join('') +
      '</select><select id="pvY" aria-label="Ano">' +
      years
        .map(function (y) {
          return '<option' + (y === fy ? ' selected' : '') + '>' + y + '</option>';
        })
        .join('') +
      '</select></div></div>' +
      '<div><h4>Incluir</h4>' +
      OPTS.map(function (x) {
        return (
          '<label class="pv-sw"><span>' +
          x[1] +
          '</span><input type="checkbox" id="pvo_' +
          x[0] +
          '"' +
          (op[x[0]] ? ' checked' : '') +
          '><i></i></label>'
        );
      }).join('') +
      '</div>' +
      '<div class="pv-act"><button class="pv-btn p" id="pvDl"><i class="fa-solid fa-download" style="margin-right:.4rem"></i>Baixar PDF</button><button class="pv-btn" id="pvPrint"><i class="fa-solid fa-print" style="margin-right:.4rem"></i>Imprimir</button></div></div>' +
      '<div class="pv-view" id="pvView"><div class="pv-wrap" id="pvWrap"><div class="pv-paper" id="pvPaper" style="width:' +
      PW +
      'px"><iframe id="pvFrame" title="Pré-visualização do relatório" style="width:' +
      PW +
      'px;height:' +
      PH +
      'px"></iframe></div><div class="pv-load" id="pvLoad">Montando a pré-visualização…</div></div></div></div>';
    document.body.appendChild(o);
    $('pvX').onclick = close;
    $('pvPrint').onclick = printIt;
    $('pvDl').onclick = download;
    o.addEventListener('change', function () {
      try {
        volatileUI.setItem(KEY, JSON.stringify(readOp()));
      } catch (e) {}
      later();
    });
    window.addEventListener('resize', fit);
    document.addEventListener('keydown', onKey);
    refresh();
  };
  function printIt() {
    var fr = document.createElement('iframe');
    fr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    fr.setAttribute('aria-hidden', 'true');
    fr.onload = function () {
      try {
        fr.contentWindow.focus();
        fr.contentWindow.print();
      } catch (e) {
        showToast('Não foi possível abrir a impressão.', 'error');
      }
      setTimeout(function () {
        fr.remove();
      }, 60000);
    };
    document.body.appendChild(fr);
    fr.srcdoc = html();
  }
  function script(src) {
    return new Promise(function (ok, no) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = ok;
      s.onerror = function () {
        s.remove();
        no(new Error('lib'));
      };
      document.head.appendChild(s);
    });
  }
  function libs() {
    if (window.html2canvas && window.jspdf) return Promise.resolve();
    if (!libP)
      libP = Promise.all([
        window.html2canvas ? 0 : script('./assets/html2canvas-1.4.1.js'),
        window.jspdf ? 0 : script('./assets/jspdf-4.2.1.js')
      ]).catch(function (e) {
        libP = null;
        throw e;
      });
    return libP;
  }
  function setBtn(t) {
    var b = $('pvDl'),
      p = $('pvPrint');
    if (!b) return;
    b.disabled = p.disabled = !!t;
    b.innerHTML =
      '<i class="fa-solid ' +
      (t ? 'fa-spinner fa-spin' : 'fa-download') +
      '" style="margin-right:.4rem"></i>' +
      (t || 'Baixar PDF');
  }
  async function download() {
    if (busy) return;
    busy = true;
    var fr = null;
    try {
      setBtn('Preparando…');
      await libs();
      var p = period(),
        label = window.__pdfLabel(p.m, p.y);
      fr = document.createElement('iframe');
      fr.setAttribute('aria-hidden', 'true');
      fr.style.cssText = 'position:fixed;left:-10000px;top:0;width:' + PW + 'px;height:' + PH + 'px;border:0';
      document.body.appendChild(fr);
      await new Promise(function (ok) {
        fr.onload = ok;
        fr.srcdoc = html();
      });
      var doc = fr.contentDocument;
      if (doc.fonts && doc.fonts.ready) await doc.fonts.ready;
      var c = cuts(doc),
        n = c.starts.length,
        K = A4W / PW;
      var pdf = new window.jspdf.jsPDF({ unit: 'pt', format: 'a4', compress: true });
      pdf.setProperties({
        title: 'Relatório financeiro - ' + label,
        subject: 'Finanças Pessoais',
        creator: 'Finanças Pessoais'
      });
      for (var i = 0; i < n; i++) {
        setBtn('Página ' + (i + 1) + ' de ' + n + '…');
        var y0 = c.starts[i],
          h = Math.max(1, (i + 1 < n ? c.starts[i + 1] : c.H) - y0);
        var cv = await window.html2canvas(doc.body, {
          scale: 2,
          backgroundColor: '#ffffff',
          x: 0,
          y: y0,
          width: PW,
          height: h,
          windowWidth: PW,
          windowHeight: c.H,
          scrollX: 0,
          scrollY: 0,
          logging: false
        });
        if (i) pdf.addPage();
        pdf.addImage(cv.toDataURL('image/jpeg', 0.93), 'JPEG', 0, MG * K, PW * K, h * K, undefined, 'FAST');
        pdf.setFontSize(8);
        pdf.setTextColor(150, 156, 168);
        pdf.text('Relatório financeiro · ' + label, 36, A4H - 18);
        pdf.text('Página ' + (i + 1) + ' de ' + n, A4W - 36, A4H - 18, { align: 'right' });
      }
      var name = fileName();
      pdf.save(name);
      showToast('PDF baixado: ' + name);
    } catch (e) {
      console.error(e);
      showToast(
        'Não consegui gerar o PDF direto (precisa de internet na primeira vez). Use "Imprimir" e escolha Salvar como PDF.',
        'error'
      );
    } finally {
      if (fr) fr.remove();
      busy = false;
      setBtn('');
    }
  }
})();
