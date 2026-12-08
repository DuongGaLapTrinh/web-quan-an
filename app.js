{
  const $ = (id) => document.getElementById(id);
  const nf = (v, d = 0) => {
    if (Math.abs(v) < 1e-9) v = 0;
    return Number(v).toLocaleString('vi-VN', {
      minimumFractionDigits: 0,
      maximumFractionDigits: d,
    });
  };
  const vnd = (v) => nf(Math.round(v)) + ' đ';
  const DEF = {};
  NL.forEach((r) => (DEF[r[0]] = r[3]));
  const SHORT = ['Dưa bò', 'Cải bò', 'Xá xíu', 'Thập cẩm', 'Bún bò', 'Mì xào bò'];
  const UNIT = [...NL.map((r) => r[2]), 'đ', 'khách', 'phút', 'người-phút', 'lượt'];
  const GAS0 = 40000;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  // Số chạy dần tới giá trị mới (số tiền, số suất) cho chuyển động mượt
  function tween(el, to, fmt) {
    const from = typeof el._v === 'number' ? el._v : to;
    el._v = to;
    cancelAnimationFrame(el._raf);
    if (calm.matches || from === to || !isFinite(from) || !isFinite(to)) {
      el.textContent = fmt(to);
      return;
    }
    const t0 = performance.now(),
      dur = 450;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur),
        e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(from + (to - from) * e);
      if (k < 1) el._raf = requestAnimationFrame(step);
    };
    el._raf = requestAnimationFrame(step);
  }
  const dash = (el) => {
    cancelAnimationFrame(el._raf);
    el._v = undefined;
    el.textContent = '–';
  };

  // ---------- Chuyển tab (có hiệu ứng trượt theo hướng tab) ----------
  const TABS = ['mo-phong', 'don-hinh', 'thu-thach', 'ke-hoach'];
  let cur = -1;
  function route() {
    const h = location.hash.slice(1),
      t = TABS.includes(h) ? h : 'mo-phong',
      idx = TABS.indexOf(t);
    if (idx === cur) return;
    const prev = cur;
    cur = idx;
    TABS.forEach((id) => {
      $('tab-' + id).hidden = id !== t;
    });
    const sec = $('tab-' + t);
    if (prev >= 0) {
      sec.classList.remove('in-l', 'in-r');
      void sec.offsetWidth; // chạy lại hiệu ứng
      sec.classList.add(idx > prev ? 'in-r' : 'in-l');
      // Nếu đã cuộn qua phần đầu trang thì đưa thanh tab về đầu màn hình
      // Vị trí tự nhiên của thanh tab = chiều cao phần đầu trang (thanh tab đang dính nên không đo trực tiếp)
      const y = document.querySelector('.top').offsetHeight;
      if (scrollY > y) scrollTo(0, y);
    }
    document.body.classList.toggle('has-mini', t === 'mo-phong');
    document.querySelectorAll('.tabs a').forEach((a) => {
      const on = a.getAttribute('href') === '#' + t;
      a.setAttribute('aria-current', on ? 'page' : 'false');
      if (on && prev >= 0) a.scrollIntoView({ inline: 'nearest', block: 'nearest' });
    });
  }
  addEventListener('hashchange', route);
  route();

  // ---------- Tab 1: Mô phỏng ----------
  const BASE = {
    D: 110,
    theta: 0.65,
    boMax: 4,
    giaBo: 260000,
    B: 2600000,
    chao: 1,
    gia: GIA0.slice(),
  };
  let S1 = JSON.parse(JSON.stringify(BASE));
  const model = (s) =>
    buildModel({
      gia: s.gia,
      prices: { ...DEF, bo: s.giaBo },
      gas: GAS0,
      boMax: s.boMax,
      D: s.D,
      theta: s.theta,
      B: s.B,
      chao: s.chao,
    });
  const RG = [
    ['D', 'Số khách trong ngày', 40, 160, 1, (v) => v + ' khách'],
    ['theta', 'Tỉ lệ khách giờ trưa θ', 0.4, 0.9, 0.01, (v) => nf(v, 2)],
    ['boMax', 'Thịt bò nhập tối đa', 1, 8, 0.1, (v) => nf(v, 1) + ' kg'],
    ['giaBo', 'Giá thịt bò', 180000, 360000, 5000, (v) => nf(v) + ' đ/kg'],
    ['B', 'Tiền nhập hàng tối đa', 1000000, 4000000, 50000, (v) => nf(v) + ' đ'],
    ['chao', 'Số họng bếp xào', 1, 2, 1, (v) => v + ' họng'],
  ];
  const rgHTML = (id, lab, mn, mx, st) =>
    `<div class="rg"><label for="r_${id}"><span>${lab}</span><output id="o_${id}"></output></label><input type="range" id="r_${id}" min="${mn}" max="${mx}" step="${st}"></div>`;
  $('rgs').innerHTML = RG.map((r) => rgHTML(...r)).join('');
  $('rgp').innerHTML = MON.map((m, i) => rgHTML('g' + i, m, 15000, 60000, 1000)).join('');
  const PRE = [
    ['Ngày vắng (100)', { D: 100 }],
    ['Cơ sở (110)', {}],
    ['Ngày đông (120)', { D: 120 }],
    ['Bò lên 300k/kg', { giaBo: 300000 }],
    ['Bún bò 37k', { g4: 37000 }],
    ['2 họng xào, 150 khách', { chao: 2, D: 150 }],
  ];
  $('pre').innerHTML = PRE.map(
    (p, i) => `<button class="btn" type="button" data-p="${i}">${p[0]}</button>`
  ).join('');
  $('pre').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    S1 = JSON.parse(JSON.stringify(BASE));
    const o = PRE[+b.dataset.p][1];
    for (const k in o) {
      if (k[0] === 'g' && k.length === 2) S1.gia[+k[1]] = o[k];
      else S1[k] = o[k];
    }
    renderSim();
  });
  $('ctrl').addEventListener('input', (e) => {
    const id = e.target.id.slice(2);
    if (!e.target.id.startsWith('r_')) return;
    const v = +e.target.value;
    if (id[0] === 'g' && id.length === 2) S1.gia[+id[1]] = v;
    else S1[id] = v;
    renderSim();
  });
  function fmtU(v, u) {
    return u === 'đ' ? nf(v) : u === 'kg' ? nf(v, 2) : nf(v, 1);
  }
  function rangeTxt(lo, hi) {
    const f = (v) => nf(Math.round(v / 10) * 10);
    if (!isFinite(lo) && !isFinite(hi)) return 'mọi mức giá';
    if (!isFinite(lo)) return 'đến ' + f(hi);
    if (!isFinite(hi)) return 'từ ' + f(lo) + ' trở lên';
    return f(lo) + ' – ' + f(hi);
  }
  function renderSim() {
    RG.forEach(([id, , , , , fm]) => {
      $('r_' + id).value = S1[id];
      $('o_' + id).textContent = fm(S1[id]);
    });
    S1.gia.forEach((g, i) => {
      $('r_g' + i).value = g;
      $('o_g' + i).textContent = nf(g);
    });
    const M = model(S1),
      r = solveLP(M.p, M.G, M.h, M.lb, M.ub);
    if (!r.ok) {
      ['kZ', 'kP', 'kH', 'miniZ'].forEach((k) => dash($(k)));
      $('bars').innerHTML =
        '<p class="msg">Không có phương án thỏa mọi điều kiện. Mỗi món phải có ít nhất 8 suất (48 suất), nên cần đủ khách, đủ thịt bò (ít nhất 1,52 kg), đủ tiền nhập hàng và đủ thời gian xào cho 48 suất đó.</p>';
      $('meters').innerHTML = '';
      $('ranges').innerHTML = '';
      return;
    }
    const tot = r.x.reduce((a, b) => a + b, 0);
    tween($('kZ'), r.Z, vnd);
    tween($('miniZ'), r.Z, vnd);
    tween($('kP'), r.Z - F0, vnd);
    if (r.Z > 0)
      tween($('kH'), Math.ceil(F0 / (r.Z / tot)), (v) => Math.round(v) + ' suất');
    else dash($('kH'));
    const sc = Math.max(...M.ub) + 4;
    $('bars').innerHTML = r.x
      .map((x, i) => {
        const cap = x >= M.ub[i] - 1e-6;
        return `<div class="bar"><div class="nm">${SHORT[i]}<small>lãi ${nf(M.p[i])} đ/suất</small></div>
    <div class="trk"><span class="dz" style="left:${(M.lb[i] / sc) * 100}%;width:${((M.ub[i] - M.lb[i]) / sc) * 100}%"></span>
    <span class="fl${cap ? ' cap' : ''}" style="width:${(x / sc) * 100}%"></span><span class="mn" style="left:${(M.lb[i] / sc) * 100}%"></span></div>
    <div class="v">${nf(x, 1)} suất</div></div>`;
      })
      .join('');
    const show = M.name
      .map((_, i) => i)
      .filter((i) => i === 1 || i >= 11 || r.slack[i] < 1e-6);
    let h = show
      .map((i) => {
        const u = UNIT[i],
          used = M.h[i] - r.slack[i],
          full = r.slack[i] < 1e-6,
          pct = Math.min(100, (used / M.h[i]) * 100);
        let t = `${fmtU(used, u)} / ${fmtU(M.h[i], u)} ${u}`;
        if (r.dual[i] > 1e-6) {
          const per = u === 'đ' ? '1.000 đ' : '1 ' + u,
            val = u === 'đ' ? r.dual[i] * 1000 : r.dual[i];
          t += `. <b>Dùng hết: thêm ${per} thì lãi tăng ${vnd(val)}</b>`;
          if (u !== 'đ')
            t += ` (đúng khi trong khoảng ${fmtU(r.rhsLo[i], u)}–${isFinite(r.rhsHi[i]) ? fmtU(r.rhsHi[i], u) : '∞'} ${u})`;
        } else if (full) t += '. Dùng hết nhưng thêm cũng không tăng lãi';
        return `<div class="mtr${r.dual[i] > 1e-6 ? ' full' : ''}"><span>${M.name[i]}</span><div class="tk"><i style="width:${pct}%"></i></div><div class="t">${t}</div></div>`;
      })
      .join('');
    const sold = r.vb
      .map((v, i) =>
        v > 1e-6 ? `${SHORT[i]} (thêm 1 suất bán được thì lãi tăng ${vnd(v)})` : null
      )
      .filter(Boolean);
    if (sold.length)
      h += `<p class="note">Món đã bán hết nhu cầu: ${sold.join('; ')}.</p>`;
    $('meters').innerHTML = h;
    $('ranges').innerHTML =
      '<tr><th>Món</th><th>Giá đang đặt</th><th>Chi phí 1 suất</th><th>Khoảng giá giữ nguyên kết quả</th><th>Số suất</th></tr>' +
      MON.map(
        (m, i) =>
          `<tr><td>${m}</td><td>${nf(S1.gia[i])}</td><td>${nf(M.c[i])}</td><td>${rangeTxt(r.pLo[i] + M.c[i], r.pHi[i] + M.c[i])}</td><td>${nf(r.x[i], 1)}</td></tr>`
      ).join('');
  }
  // Lần vẽ đầu: các thanh mọc dần từ trái sang
  document.body.classList.add('first');
  renderSim();
  setTimeout(() => document.body.classList.remove('first'), 1400);

  // ---------- Tab 2: Đơn hình từng bước ----------
  const RA = [
    [0.05, 0.05, 0, 0, 0.04, 0.05],
    [20.99, 21.49, 20.29, 15.39, 23.59, 26.14],
    [1, 1, 1, 1, 1, 1],
    [1.95, 1.95, 1.95, 1.95, 0, 2.6],
  ];
  for (let j = 0; j < 6; j++) {
    const a = [0, 0, 0, 0, 0, 0];
    a[j] = 1;
    RA.push(a);
  }
  const RB = [2.48, 1576.88, 62, 156.8, 22, 17, 17, 22, 22, 17],
    RC = [14.01, 13.51, 9.71, 9.61, 6.41, 13.86];
  const RS = simplex(RA, RB, RC, true).steps;
  const VN = [
    ...[1, 2, 3, 4, 5, 6].map((k) => `y<sub>${k}</sub>`),
    ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((k) => `s<sub>${k}</sub>`),
  ];
  const SL = ['bò', 'tiền', 'khách', 'chảo'];
  const MEAN = (k) =>
    k < 6
      ? `số suất ${MON[k].toLowerCase()} làm thêm`
      : k === 6
        ? 'thịt bò còn dư'
        : k === 7
          ? 'tiền nhập hàng còn dư'
          : k === 8
            ? 'số khách chưa phục vụ'
            : k === 9
              ? 'phút chảo còn trống'
              : `nhu cầu ${MON[k - 10].toLowerCase()} còn lại`;
  const cb = (k) => (k < 6 ? RC[k] : 0);
  let si = 0;
  $('sDots').innerHTML = RS.map(
    (_, k) =>
      `<button class="btn dot" type="button" data-s="${k}">${k === RS.length - 1 ? 'Kết thúc' : 'Bảng ' + k}</button>`
  ).join('');
  $('sDots').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) {
      si = +b.dataset.s;
      renderStep();
    }
  });
  $('sPrev').onclick = () => {
    if (si > 0) {
      si--;
      renderStep();
    }
  };
  $('sNext').onclick = () => {
    if (si < RS.length - 1) {
      si++;
      renderStep();
    }
  };
  function renderStep() {
    const s = RS[si],
      W = 16,
      f = (v) => nf(v, 2);
    let h = `<tr><th>Cơ sở</th><th>c<sub>B</sub></th><th>b</th>${VN.map((v, j) => `<th${j === s.e ? ' class="ent"' : ''}>${v}</th>`).join('')}<th>θ</th></tr>`;
    let Zp = 0;
    s.T.forEach((row, i) => {
      const k = s.B[i];
      Zp += cb(k) * row[W];
      const th = s.e >= 0 && row[s.e] > 1e-9 ? f(row[W] / row[s.e]) : '–';
      h += `<tr${i === s.r ? ' class="lv"' : ''}><td>${VN[k]}${k >= 6 && k < 10 ? ' (' + SL[k - 6] + ')' : ''}</td><td>${f(cb(k))}</td><td>${f(row[W])}</td>${row
        .slice(0, W)
        .map(
          (v, j) =>
            `<td class="${i === s.r && j === s.e ? 'pv' : j === s.e ? 'ent' : ''}">${f(v)}</td>`
        )
        .join('')}<td>${th}</td></tr>`;
    });
    h += `<tr class="dl"><td>Δ<sub>j</sub></td><td></td><td>Z' = ${f(Zp)}</td>${s.d
      .slice(0, W)
      .map(
        (v, j) =>
          `<td class="${v < -1e-9 ? 'neg ' : ''}${j === s.e ? 'ent' : ''}">${f(v)}</td>`
      )
      .join('')}<td></td></tr>`;
    $('tab').innerHTML = h;
    const y = new Array(6).fill(0);
    s.B.forEach((k, i) => {
      if (k < 6) y[k] = s.T[i][W];
    });
    let x = `<p class="note">${si === RS.length - 1 ? 'Bảng cuối' : 'Bảng ' + si} / ${RS.length - 1} lần xoay</p>`;
    if (s.e >= 0) {
      const lv = s.B[s.r];
      x += `<p><b>Biến vào: ${VN[s.e]}</b> vì Δ = ${f(s.d[s.e])} âm nhất (${MEAN(s.e)}, lãi ${f(RC[s.e])} nghìn đ/suất).</p>
    <p><b>Biến ra: ${VN[lv]}</b> (${MEAN(lv)}) vì tỉ số θ nhỏ nhất = ${f(s.T[s.r][W] / s.T[s.r][s.e])}. Phần tử xoay = ${f(s.T[s.r][s.e])}.</p>`;
    } else x += `<p><b>Mọi Δ<sub>j</sub> ≥ 0 nên phương án đã tối ưu.</b></p>`;
    x += `<p>Phương án hiện tại: x = (${y.map((v) => nf(8 + v, 1)).join('; ')})</p><p>Tổng lãi Z = 536,88 + ${f(Zp)} =</p><p class="big">${f(536.88 + Zp)} nghìn đ</p>`;
    $('sExp').innerHTML = x;
    for (const el of [$('sExp'), $('tab')]) {
      el.classList.remove('pop');
      void el.offsetWidth;
      el.classList.add('pop');
    }
    document
      .querySelectorAll('#sDots button')
      .forEach((b, k) => b.setAttribute('aria-pressed', k === si));
    $('sPrev').disabled = si === 0;
    $('sNext').disabled = si === RS.length - 1;
  }
  renderStep();

  // ---------- Tab 3: Thử thách ----------
  const M3 = model(BASE),
    OPT3 = solveMILP(M3.p, M3.G, M3.h, M3.lb, M3.ub);
  let q3 = [18, 18, 18, 18, 18, 18];
  $('qty').innerHTML = MON.map(
    (
      m,
      i
    ) => `<div class="qty"><label for="q${i}">${m}<small>lãi ${nf(M3.p[i])} đ/suất, bán được tối đa ${M3.ub[i]} suất</small></label>
  <div class="stp"><button type="button" data-d="-1" data-i="${i}" aria-label="Bớt 1 suất">−</button><input id="q${i}" type="number" inputmode="numeric" min="0" max="60" step="1"><button type="button" data-d="1" data-i="${i}" aria-label="Thêm 1 suất">+</button></div></div>`
  ).join('');
  $('qty').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-d]');
    if (!b) return;
    const i = +b.dataset.i;
    q3[i] = Math.max(0, q3[i] + +b.dataset.d);
    renderC();
  });
  $('qty').addEventListener('input', (e) => {
    const i = +e.target.id.slice(1),
      v = Math.round(+e.target.value);
    if (e.target.value !== '' && isFinite(v)) {
      q3[i] = Math.max(0, v);
      renderC(false);
    }
  });
  $('cRand').onclick = () => {
    q3 = M3.ub.map((u, i) => 8 + Math.floor(Math.random() * (u - 7)));
    renderC();
  };
  $('cEven').onclick = () => {
    q3 = MON.map(() => 18);
    renderC();
  };
  $('cAns').onclick = () => {
    q3 = OPT3.x.slice();
    renderC();
  };
  function renderC(sync = true) {
    if (sync) q3.forEach((v, i) => ($('q' + i).value = v));
    const Z = q3.reduce((s, v, i) => s + v * M3.p[i], 0),
      rows = [];
    M3.name.forEach((nm, i) => {
      const used = M3.G[i].reduce((s, a, j) => s + a * q3[j], 0);
      rows.push([
        nm,
        fmtU(used, UNIT[i]) + ' ' + UNIT[i],
        fmtU(M3.h[i], UNIT[i]),
        used <= M3.h[i] + 1e-9,
      ]);
    });
    q3.forEach((v, i) =>
      rows.push([
        SHORT[i] + ' (8 đến ' + M3.ub[i] + ' suất)',
        v + ' suất',
        '8–' + M3.ub[i],
        v >= 8 && v <= M3.ub[i],
      ])
    );
    const bad = rows.filter((r) => !r[3]).length,
      el = $('cScore');
    if (bad) {
      el.className = 'score bad';
      el.innerHTML = `<div class="big">${bad} điều kiện bị vi phạm</div><p>Phương án chưa làm được trong thực tế. Tiền lãi nếu bỏ qua các điều kiện đó: ${vnd(Z)}.</p>`;
    } else if (Z >= OPT3.Z - 1) {
      el.className = 'score good';
      el.innerHTML = `<div class="big">${vnd(Z)}</div><p>Bằng phương án tối ưu của mô hình (số suất nguyên).</p>`;
    } else {
      el.className = 'score';
      el.innerHTML = `<div class="big">${nf((Z / OPT3.Z) * 100, 1)}% lãi tối ưu</div><p>Tiền lãi ${vnd(Z)}, kém phương án tốt nhất ${vnd(OPT3.Z - Z)} mỗi ngày (${vnd((OPT3.Z - Z) * 30)} mỗi tháng).</p>`;
    }
    $('cChk').innerHTML =
      '<tr><th>Điều kiện</th><th>Đang dùng</th><th>Giới hạn</th><th>Kết quả</th></tr>' +
      rows
        .map(
          (r) =>
            `<tr class="${r[3] ? '' : 'x'}"><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3] ? 'Đạt' : 'Vượt'}</td></tr>`
        )
        .join('');
  }
  renderC();

  // ---------- Tab 4: Kế hoạch hôm nay ----------
  const P0 = () => ({
    D: 110,
    boMax: 4,
    B: 2600000,
    gia: GIA0.slice(),
    prices: { ...DEF },
    gas: GAS0,
  });
  let S4 = P0();
  // Ô nhập dạng chữ để tự đọc số kiểu Việt Nam:
  // - Ô tiền, số khách: bỏ qua dấu chấm/phẩy/khoảng trắng ngăn cách hàng nghìn (2.600.000 → 2600000).
  // - Ô thịt bò (kg): nhận cả dấu phẩy và dấu chấm thập phân (4,5 hay 4.5 đều là 4,5 kg).
  // Ô nhập sai hoặc để trống được tô đỏ, kết quả giữ theo giá trị hợp lệ gần nhất.
  const DEC = new Set(['p_bo']);
  const inp = (id, lab) =>
    `<div><label for="${id}">${lab}</label><input id="${id}" type="text" inputmode="${DEC.has(id) ? 'decimal' : 'numeric'}" autocomplete="off" spellcheck="false"></div>`;
  $('pMain').innerHTML =
    inp('p_D', 'Số khách dự kiến') +
    inp('p_bo', 'Thịt bò mua được tối đa (kg)') +
    inp('p_B', 'Tiền nhập hàng tối đa (đ)');
  $('pSell').innerHTML = MON.map((m, i) => inp('p_g' + i, m)).join('');
  $('pBuy').innerHTML =
    NL.map((r) => inp('p_n' + r[0], `${r[1]} (đ/${r[2]})`)).join('') +
    inp('p_gas', 'Gas (đ/kg)');
  function parseNum(text, dec) {
    let t = String(text)
      .trim()
      .replace(/[\s\u00a0]/g, '');
    if (!t) return NaN;
    if (dec) {
      t = t.replace(',', '.');
      if (!/^\d+(\.\d+)?$|^\.\d+$/.test(t)) return NaN;
    } else {
      if (!/^\d{1,3}([.,]\d{3})*$|^\d+$/.test(t)) return NaN;
      t = t.replace(/[.,]/g, '');
    }
    return Number(t);
  }
  // Đọc và ghi giá trị của từng ô vào trạng thái S4
  const FIELD = (id) =>
    id === 'p_D'
      ? ['D']
      : id === 'p_bo'
        ? ['boMax']
        : id === 'p_B'
          ? ['B']
          : id === 'p_gas'
            ? ['gas']
            : id.startsWith('p_g')
              ? ['gia', +id.slice(3)]
              : ['prices', id.slice(3)];
  const getV = (id) => {
    const [a, b] = FIELD(id);
    return b === undefined ? S4[a] : S4[a][b];
  };
  const setV = (id, v) => {
    const [a, b] = FIELD(id);
    if (b === undefined) S4[a] = v;
    else S4[a][b] = v;
  };
  const show = (id) => {
    const v = getV(id);
    return DEC.has(id) ? nf(v, 2) : nf(v);
  };
  const allIds = () => [...$('pForm').querySelectorAll('input')].map((i) => i.id);
  function fill4() {
    allIds().forEach((id) => {
      $(id).value = show(id);
      $(id).removeAttribute('aria-invalid');
    });
    warn4();
  }
  function warn4() {
    const bad = [...$('pForm').querySelectorAll('input[aria-invalid="true"]')].map(
      (i) => i.previousElementSibling.textContent
    );
    const w = $('pWarn');
    w.hidden = !bad.length;
    w.textContent = bad.length
      ? `Ô chưa hợp lệ: ${bad.join(', ')}. Hãy nhập số, ví dụ 2.600.000 hoặc 4,5. Khi rời ô, giá trị sẽ trở về số trước khi sửa.`
      : '';
  }
  $('pForm').addEventListener('input', (e) => {
    const id = e.target.id,
      v = parseNum(e.target.value, DEC.has(id));
    const ok = isFinite(v) && v >= 0 && (id !== 'p_D' || Number.isInteger(v));
    if (!ok) e.target.setAttribute('aria-invalid', 'true');
    else {
      e.target.removeAttribute('aria-invalid');
      setV(id, v);
      render4();
    }
    warn4();
  });
  // Vào ô: nhớ giá trị đang dùng, để trả lại nếu rời ô khi số nhập vẫn sai
  let before = null;
  $('pForm').addEventListener('focusin', (e) => {
    if (e.target.tagName === 'INPUT') before = getV(e.target.id);
  });
  // Rời khỏi ô: hiện lại số theo kiểu Việt Nam (2.600.000; 4,5); ô sai thì trả về giá trị trước khi sửa
  $('pForm').addEventListener('focusout', (e) => {
    if (e.target.tagName !== 'INPUT') return;
    if (e.target.getAttribute('aria-invalid') === 'true' && before !== null) {
      setV(e.target.id, before);
      render4();
    }
    e.target.value = show(e.target.id);
    e.target.removeAttribute('aria-invalid');
    warn4();
  });
  $('pReset').onclick = () => {
    S4 = P0();
    fill4();
    render4();
  };
  let planTxt = '',
    planData = null;
  // export.js đọc kế hoạch hiện tại qua hàm này để tạo file Excel
  window.layKeHoach = () => planData;
  function render4() {
    const M = buildModel({
      gia: S4.gia,
      prices: S4.prices,
      gas: S4.gas,
      boMax: S4.boMax,
      D: S4.D,
      theta: 0.65,
      B: S4.B,
      chao: 1,
    });
    const best = solveMILP(M.p, M.G, M.h, M.lb, M.ub);
    if (!best) {
      ['pZ', 'pP', 'pC'].forEach((k) => dash($(k)));
      planData = null;
      $('pXls').disabled = true;
      $('pPlan').innerHTML =
        '<tr><td><p class="msg">Không lập được kế hoạch: số khách, thịt bò hoặc tiền nhập hàng chưa đủ cho 8 suất mỗi món.</p></td></tr>';
      $('pShop').innerHTML = '';
      planTxt = '';
      return;
    }
    const x = best.x,
      n = x.reduce((a, b) => a + b, 0),
      cost = x.reduce((s, v, i) => s + v * M.c[i], 0);
    tween($('pZ'), best.Z, vnd);
    tween($('pP'), best.Z - F0, vnd);
    tween($('pC'), cost, vnd);
    $('pPlan').innerHTML =
      '<tr><th>Món</th><th>Số suất</th><th>Lãi 1 suất</th><th>Tiền lãi</th></tr>' +
      x
        .map(
          (v, i) =>
            `<tr><td>${MON[i]}</td><td><b>${v}</b></td><td>${nf(M.p[i])}</td><td>${nf(v * M.p[i])}</td></tr>`
        )
        .join('') +
      `<tr><td><b>Tổng</b></td><td><b>${n}</b></td><td></td><td><b>${nf(best.Z)}</b></td></tr>`;
    const sh = [];
    NL.forEach((r) => {
      const q = r[4].reduce((s, a, i) => s + a * x[i], 0);
      if (q > 1e-9)
        sh.push([
          r[0] === 'nd' ? 'Nước dùng bún bò (nấu theo nồi)' : r[1],
          nf(q, 2) + ' ' + r[2],
          nf(S4.prices[r[0]]),
          q * S4.prices[r[0]],
        ]);
    });
    const sx = (a) => a.reduce((s, v, i) => s + v * x[i], 0),
      gk = sx(PHU.gasKg);
    // Dữ liệu có cấu trúc cho file Excel
    planData = {
      D: S4.D,
      boMax: S4.boMax,
      B: S4.B,
      gas: S4.gas,
      F0,
      theta: 0.65,
      proven: best.proven !== false,
      mon: MON.map((m, i) => ({ ten: m, x: x[i], gia: S4.gia[i], c: M.c[i] })),
      nl: NL.map((r) => ({
        ten: r[0] === 'nd' ? 'Nước dùng bún bò (nấu theo nồi)' : r[1],
        dv: r[2],
        gia: S4.prices[r[0]],
        luong: r[4].reduce((s, a, i) => s + a * x[i], 0),
      })),
      phu: [
        {
          ten: 'Dầu ăn, muối, gia vị',
          luong: null,
          dv: '',
          gia: null,
          tien: sx(PHU.dau),
        },
        { ten: 'Gas', luong: gk, dv: 'kg', gia: S4.gas },
        {
          ten: 'Giấy ăn, tăm, tương ớt, nước tương, tỏi ngâm',
          luong: n,
          dv: 'suất',
          gia: PHU.vattu,
        },
        { ten: 'Nước rửa bát', luong: n, dv: 'suất', gia: PHU.nuoc },
      ],
      cost,
      Z: best.Z,
    };
    $('pXls').disabled = false;
    sh.push(
      ['Dầu ăn, muối, gia vị', '–', '–', sx(PHU.dau)],
      ['Gas', nf(gk, 2) + ' kg', nf(S4.gas), gk * S4.gas],
      ['Giấy ăn, tăm, tương ớt, nước tương, tỏi ngâm', n + ' suất', '900', 900 * n],
      ['Nước rửa bát', n + ' suất', '290', 290 * n]
    );
    $('pShop').innerHTML =
      '<tr><th>Cần mua</th><th>Lượng</th><th>Đơn giá</th><th>Thành tiền</th></tr>' +
      sh
        .map(
          (r) =>
            `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${nf(r[3])}</td></tr>`
        )
        .join('') +
      `<tr><td><b>Tổng</b></td><td></td><td></td><td><b>${nf(cost)}</b></td></tr>`;
    planTxt =
      `KẾ HOẠCH HÔM NAY (${S4.D} khách dự kiến)\n` +
      x.map((v, i) => `- ${MON[i]}: ${v} suất`).join('\n') +
      `\nTổng: ${n} suất, lãi dự kiến ${vnd(best.Z)}, lãi thực ${vnd(best.Z - F0)}\n\nĐI CHỢ\n` +
      sh.map((r) => `- ${r[0]}: ${r[1]} (${nf(r[3])} đ)`).join('\n') +
      `\nTổng tiền đi chợ: ${vnd(cost)}`;
    // Bộ giải dừng ở 20.000 nút: khi đó báo rằng phương án chưa chắc là tốt nhất
    $('pCopied').textContent =
      best.proven === false
        ? 'Lưu ý: bài toán quá lớn, chưa chứng minh được đây là phương án tốt nhất.'
        : '';
  }
  $('pCopy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(planTxt);
      $('pCopied').textContent = 'Đã chép vào bộ nhớ tạm.';
    } catch (e) {
      $('pCopied').textContent = 'Trình duyệt chặn việc chép; hãy bôi đen bảng để chép.';
    }
  };
  fill4();
  render4();
}
