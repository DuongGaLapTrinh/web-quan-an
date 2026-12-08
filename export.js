// =====================================================================
// XUẤT KẾ HOẠCH RA FILE EXCEL (.xlsx) VÀ XEM TRƯỚC NGAY TRÊN WEB
// - Tạo file bằng thư viện ExcelJS (file exceljs.min.js đi kèm, chỉ tải khi cần).
// - Bản xem trước được dựng bằng cách ĐỌC LẠI chính file .xlsx vừa tạo,
//   nên những gì thấy trên web đúng là nội dung file sẽ tải về.
// - Tải file: trên trang Claude dùng quyền "downloads"; khi mở file index.html
//   trên máy thì tải trực tiếp qua trình duyệt.
// =====================================================================
{
  const $ = (id) => document.getElementById(id);
  const LIB = 'exceljs.min.js';
  const MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  const RED = 'FFB8141F',
    PINK = 'FFFBE1E2',
    GREY = 'FFF7F3F2',
    LINE = 'FFE4DCDA';

  // ---------- Nạp thư viện khi cần ----------
  let libP = null;
  function loadLib() {
    if (window.ExcelJS) return Promise.resolve();
    if (!libP)
      libP = new Promise((res, rej) => {
        const s = document.createElement('script');
        s.src = LIB;
        s.onload = res;
        s.onerror = () => {
          libP = null;
          rej(new Error('Không tải được thư viện Excel'));
        };
        document.head.appendChild(s);
      });
    return libP;
  }

  // ---------- Quyền tải file trên trang Claude ----------
  // claude.use chỉ có khi trang chạy trên claude.ai; mở file trên máy thì tải trực tiếp.
  const dlP =
    window.claude && typeof window.claude.use === 'function'
      ? window.claude.use('downloads').catch(() => null)
      : null;

  // ---------- Ngày theo giờ máy người xem ----------
  const today = () => {
    const d = new Date(),
      p = (n) => String(n).padStart(2, '0');
    return {
      vn: `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`,
      file: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`,
    };
  };

  // ---------- Tạo workbook ----------
  function buildWorkbook(k) {
    const wb = new ExcelJS.Workbook();
    wb.creator = 'Tối ưu quán ăn sinh viên';
    wb.created = new Date();
    const day = today();
    const money = '#,##0',
      qty = '#,##0.00';
    const thin = { style: 'thin', color: { argb: LINE } };
    const box = { top: thin, left: thin, bottom: thin, right: thin };
    const head = (row) =>
      row.eachCell((c) => {
        c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: RED } };
        c.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
        c.border = box;
      });
    const body = (row, fmts) =>
      row.eachCell({ includeEmpty: true }, (c, j) => {
        c.border = box;
        if (fmts[j - 1]) c.numFmt = fmts[j - 1];
      });
    const total = (row) =>
      row.eachCell({ includeEmpty: true }, (c) => {
        c.font = { bold: true };
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PINK } };
        c.border = box;
      });

    // ===== Trang 1: Kế hoạch =====
    const a = wb.addWorksheet('Kế hoạch', { views: [{ state: 'frozen', ySplit: 7 }] });
    a.columns = [
      { width: 26 },
      { width: 11 },
      { width: 14 },
      { width: 16 },
      { width: 14 },
      { width: 16 },
    ];
    a.mergeCells('A1:F1');
    a.getCell('A1').value = 'KẾ HOẠCH NẤU VÀ ĐI CHỢ HÔM NAY';
    a.getCell('A1').font = { bold: true, size: 15, color: { argb: RED } };
    a.getRow(1).height = 24;
    const info = [
      ['Ngày lập', day.vn, null],
      ['Số khách dự kiến', k.D, '#,##0'],
      ['Thịt bò mua được tối đa (kg)', k.boMax, '#,##0.0'],
      ['Tiền nhập hàng tối đa (đ)', k.B, money],
    ];
    info.forEach(([t, v, f], i) => {
      const r = a.getRow(2 + i);
      r.getCell(1).value = t;
      r.getCell(1).font = { color: { argb: 'FF6B5F5C' } };
      r.getCell(2).value = v;
      r.getCell(2).font = { bold: true };
      r.getCell(2).alignment = { horizontal: 'left' };
      if (f) r.getCell(2).numFmt = f;
    });
    // Hàng 7: tiêu đề bảng (hàng 6 để trống)
    const hr = a.getRow(7);
    hr.values = [
      'Món',
      'Số suất',
      'Giá bán (đ)',
      'Chi phí 1 suất (đ)',
      'Lãi 1 suất (đ)',
      'Tiền lãi (đ)',
    ];
    head(hr);
    hr.height = 32;
    k.mon.forEach((m, i) => {
      const r = 8 + i,
        lai = m.gia - m.c;
      const row = a.getRow(r);
      row.values = [
        m.ten,
        m.x,
        m.gia,
        m.c,
        { formula: `C${r}-D${r}`, result: lai },
        { formula: `B${r}*E${r}`, result: m.x * lai },
      ];
      body(row, [null, '#,##0', money, money, money, money]);
    });
    const last = 7 + k.mon.length,
      tr = last + 1,
      soSuat = k.mon.reduce((s, m) => s + m.x, 0);
    const tRow = a.getRow(tr);
    tRow.values = [
      'Tổng',
      { formula: `SUM(B8:B${last})`, result: soSuat },
      null,
      null,
      null,
      { formula: `SUM(F8:F${last})`, result: k.Z },
    ];
    total(tRow);
    tRow.getCell(2).numFmt = '#,##0';
    tRow.getCell(6).numFmt = money;

    const sumRow = (r, label, v, bold) => {
      const row = a.getRow(r);
      a.mergeCells(`A${r}:E${r}`);
      row.getCell(1).value = label;
      row.getCell(6).value = v;
      row.getCell(6).numFmt = money;
      row.getCell(1).font = { bold: !!bold };
      row.getCell(6).font = { bold: !!bold, color: bold ? { argb: RED } : undefined };
      row.getCell(6).border = box;
    };
    // Hàng tổng của trang "Đi chợ": 1 hàng tiêu đề + các mặt hàng, rồi đến hàng tổng
    const shopTotalRow = 2 + k.nl.filter((n) => n.luong > 1e-9).length + k.phu.length;
    sumRow(
      tr + 2,
      'Chi phí cố định trong ngày (mặt bằng, lương, điện, loa)',
      Math.round(k.F0)
    );
    sumRow(
      tr + 3,
      'Lãi thực trong ngày = Tổng tiền lãi − Chi phí cố định',
      {
        formula: `F${tr}-F${tr + 2}`,
        result: k.Z - Math.round(k.F0),
      },
      true
    );
    sumRow(tr + 4, 'Tiền đi chợ (xem trang "Đi chợ")', {
      formula: `'Đi chợ'!E${shopTotalRow}`,
      result: k.cost,
    });
    a.getCell(`A${tr + 6}`).value = k.proven
      ? 'Phương án tối ưu của mô hình quy hoạch tuyến tính với số suất nguyên (nhánh và cận).'
      : 'Lưu ý: bài toán quá lớn, chưa chứng minh được đây là phương án tốt nhất.';
    a.getCell(`A${tr + 6}`).font = { italic: true, color: { argb: 'FF6B5F5C' } };

    // ===== Trang 2: Đi chợ =====
    const b = wb.addWorksheet('Đi chợ', { views: [{ state: 'frozen', ySplit: 1 }] });
    b.columns = [
      { width: 42 },
      { width: 12 },
      { width: 9 },
      { width: 14 },
      { width: 16 },
    ];
    head(b.addRow(['Cần mua', 'Lượng', 'Đơn vị', 'Đơn giá (đ)', 'Thành tiền (đ)']));
    b.getRow(1).height = 28;
    const items = [...k.nl.filter((n) => n.luong > 1e-9), ...k.phu];
    items.forEach((it, i) => {
      const r = 2 + i,
        row = b.getRow(r);
      const tien = it.tien != null ? it.tien : it.luong * it.gia;
      row.values = [
        it.ten,
        it.luong == null ? null : Math.round(it.luong * 100) / 100,
        it.dv,
        it.gia,
        it.gia == null
          ? Math.round(tien)
          : {
              formula: `B${r}*D${r}`,
              result: (Math.round(it.luong * 100) / 100) * it.gia,
            },
      ];
      body(row, [null, qty, null, money, money]);
    });
    const bt = 2 + items.length,
      sumShop = items.reduce(
        (s, it) =>
          s +
          (it.gia == null
            ? Math.round(it.tien)
            : (Math.round(it.luong * 100) / 100) * it.gia),
        0
      );
    const btRow = b.getRow(bt);
    btRow.values = [
      'Tổng tiền đi chợ',
      null,
      null,
      null,
      { formula: `SUM(E2:E${bt - 1})`, result: sumShop },
    ];
    total(btRow);
    btRow.getCell(5).numFmt = money;

    // ===== Trang 3: Thông số =====
    const c = wb.addWorksheet('Thông số');
    c.columns = [{ width: 40 }, { width: 12 }, { width: 16 }];
    head(c.addRow(['Nguyên liệu', 'Đơn vị', 'Đơn giá (đ)']));
    k.nl.forEach((n) => body(c.addRow([n.ten, n.dv, n.gia]), [null, null, money]));
    body(c.addRow(['Gas', 'kg', k.gas]), [null, null, money]);
    c.addRow([]);
    head(c.addRow(['Chi phí cố định', 'Theo', 'Đồng/ngày']));
    [
      ['Mặt bằng (12.000.000 đ/tháng)', 'ngày', Math.round(12e6 / 30)],
      ['Lương 2 nhân viên (4.000.000 đ/tháng)', 'ngày', Math.round(4e6 / 30)],
      ['Loa báo thanh toán (60.000 đ/tháng)', 'ngày', 2000],
      ['Điện', 'ngày', 51000],
    ].forEach((r) => body(c.addRow(r), [null, null, money]));
    const fStart = c.rowCount - 3;
    const fRow = c.addRow([
      'Tổng chi phí cố định',
      null,
      {
        formula: `SUM(C${fStart}:C${fStart + 3})`,
        result: Math.round(12e6 / 30) + Math.round(4e6 / 30) + 2000 + 51000,
      },
    ]);
    total(fRow);
    fRow.getCell(3).numFmt = money;
    c.addRow([]);
    c.addRow(['Tỉ lệ khách giờ trưa θ', null, k.theta]).getCell(3).numFmt = '0.00';
    c.addRow([]);
    const note = c.addRow([
      'Số liệu là giả định có căn cứ theo mặt bằng giá Hà Nội; cần thay bằng số liệu thực tế của quán.',
    ]);
    note.getCell(1).font = { italic: true, color: { argb: 'FF6B5F5C' } };
    return wb;
  }

  // ---------- Dựng bản xem trước từ chính file .xlsx ----------
  const colName = (n) => {
    let s = '';
    for (; n > 0; n = Math.floor((n - 1) / 26))
      s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
    return s;
  };
  const esc = (v) =>
    String(v).replace(
      /[&<>"']/g,
      (ch) =>
        ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]
    );
  function showVal(cell) {
    let v = cell.value;
    if (v && typeof v === 'object' && 'formula' in v) v = v.result;
    if (v == null) return '';
    if (typeof v === 'number') {
      const f = cell.numFmt || '';
      const d = f.includes('0.00')
        ? 2
        : f.includes('0.0')
          ? 1
          : f === '0.00'
            ? 2
            : Number.isInteger(v)
              ? 0
              : 2;
      return v.toLocaleString('vi-VN', {
        minimumFractionDigits: f.includes('.0') ? d : 0,
        maximumFractionDigits: d,
      });
    }
    if (v instanceof Date) return v.toLocaleDateString('vi-VN');
    return String(v);
  }
  function sheetHTML(ws) {
    const nCol = Math.max(ws.columnCount, 1),
      nRow = ws.rowCount;
    const merges = {},
      hidden = new Set();
    (ws.model.merges || []).forEach((m) => {
      const [s, e] = m.split(':'),
        p = (x) => [x.replace(/\d+/g, ''), +x.replace(/\D+/g, '')];
      const [c1, r1] = p(s),
        [c2, r2] = p(e);
      const n1 = ws.getColumn(c1).number,
        n2 = ws.getColumn(c2).number;
      merges[`${r1}:${n1}`] = n2 - n1 + 1;
      for (let r = r1; r <= r2; r++)
        for (let q = n1; q <= n2; q++) if (r !== r1 || q !== n1) hidden.add(`${r}:${q}`);
    });
    let h = '<table class="xl-t"><colgroup><col class="rn">';
    for (let j = 1; j <= nCol; j++)
      h += `<col style="width:${Math.round((ws.getColumn(j).width || 10) * 7.2)}px">`;
    h += '</colgroup><thead><tr><th class="rn"></th>';
    for (let j = 1; j <= nCol; j++) h += `<th>${colName(j)}</th>`;
    h += '</tr></thead><tbody>';
    for (let r = 1; r <= nRow; r++) {
      const row = ws.getRow(r);
      h += `<tr><th class="rn">${r}</th>`;
      for (let j = 1; j <= nCol; j++) {
        if (hidden.has(`${r}:${j}`)) continue;
        const cell = row.getCell(j),
          span = merges[`${r}:${j}`],
          v = cell.value;
        const isF = v && typeof v === 'object' && 'formula' in v;
        const fill = cell.fill && cell.fill.fgColor && cell.fill.fgColor.argb;
        const cls = [];
        if (cell.font && cell.font.bold) cls.push('b');
        if (cell.font && cell.font.italic) cls.push('i');
        if (fill === RED) cls.push('hd');
        else if (fill === PINK) cls.push('tt');
        const num = typeof v === 'number' || (isF && typeof v.result === 'number');
        if (num) cls.push('n');
        if (cell.font && cell.font.color && cell.font.color.argb === RED) cls.push('red');
        const ref = colName(j) + r;
        const fx = isF ? '=' + v.formula : v == null ? '' : showVal(cell);
        h += `<td${span ? ` colspan="${span}"` : ''} class="${cls.join(' ')}" data-ref="${ref}" data-fx="${esc(fx)}">${esc(showVal(cell))}</td>`;
      }
      h += '</tr>';
    }
    return h + '</tbody></table>';
  }

  // ---------- Hộp xem trước ----------
  const xl = $('xl');
  let buf = null,
    fname = '',
    sheets = [],
    lastFocus = null;
  function openBox() {
    lastFocus = document.activeElement;
    xl.hidden = false;
    document.documentElement.classList.add('lock');
    requestAnimationFrame(() => xl.classList.add('on'));
    xl.querySelector('.btn.icon').focus({ preventScroll: true });
  }
  function closeBox() {
    xl.classList.remove('on');
    document.documentElement.classList.remove('lock');
    const done = () => {
      xl.hidden = true;
      if (lastFocus) lastFocus.focus({ preventScroll: true });
    };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) done();
    else setTimeout(done, 260);
  }
  xl.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) closeBox();
    const td = e.target.closest('td[data-ref]');
    if (td) {
      xl.querySelectorAll('td.sel').forEach((t) => t.classList.remove('sel'));
      td.classList.add('sel');
      $('xlFx').textContent = `${td.dataset.ref}: ${td.dataset.fx || '(ô trống)'}`;
    }
  });
  document.addEventListener('keydown', (e) => {
    if (xl.hidden) return;
    if (e.key === 'Escape') closeBox();
    if (e.key === 'Tab') {
      // Giữ phím Tab trong hộp thoại
      const f = [...xl.querySelectorAll('button:not([disabled]),[tabindex="0"]')];
      if (!f.length) return;
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) {
        f[f.length - 1].focus();
        e.preventDefault();
      } else if (!e.shiftKey && i === f.length - 1) {
        f[0].focus();
        e.preventDefault();
      }
    }
  });
  function showSheet(i) {
    $('xlTabs')
      .querySelectorAll('button')
      .forEach((b, k) => b.setAttribute('aria-selected', k === i));
    const g = $('xlGrid');
    g.innerHTML = sheets[i].html;
    g.scrollTo(0, 0);
    g.classList.remove('pop');
    void g.offsetWidth;
    g.classList.add('pop');
    $('xlFx').textContent = 'Chạm vào một ô để xem công thức';
  }
  $('xlTabs').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) showSheet(+b.dataset.i);
  });

  $('pXls').addEventListener('click', async () => {
    const k = window.layKeHoach && window.layKeHoach();
    if (!k) return;
    buf = null;
    $('xlSave').disabled = true;
    $('xlMsg').textContent = '';
    $('xlTabs').innerHTML = '';
    $('xlGrid').innerHTML = '<p class="note xl-wait">Đang tạo file Excel…</p>';
    fname = `Ke_hoach_quan_an_${today().file}.xlsx`;
    $('xlName').textContent = fname;
    openBox();
    try {
      await loadLib();
      const out = await buildWorkbook(k).xlsx.writeBuffer();
      buf = out;
      // Đọc lại chính file vừa tạo để xem trước
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(out.slice(0));
      sheets = wb.worksheets.map((ws) => ({ name: ws.name, html: sheetHTML(ws) }));
      $('xlTabs').innerHTML = sheets
        .map(
          (s, i) =>
            `<button type="button" role="tab" data-i="${i}">${esc(s.name)}</button>`
        )
        .join('');
      showSheet(0);
      $('xlName').textContent =
        `${fname} · ${(out.byteLength / 1024).toFixed(1).replace('.', ',')} KB · ${sheets.length} trang tính`;
      const dl = dlP ? await dlP : undefined;
      if (dlP && !dl) {
        $('xlMsg').textContent =
          'Trang này chưa được phép tải file. Hãy mở bản index.html trên máy để tải.';
      } else $('xlSave').disabled = false;
    } catch (err) {
      $('xlGrid').innerHTML =
        `<p class="msg">${esc(err.message || 'Không tạo được file Excel.')}</p>`;
    }
  });

  $('xlSave').addEventListener('click', async () => {
    if (!buf) return;
    const blob = new Blob([buf], { type: MIME });
    const msg = $('xlMsg');
    if (dlP) {
      const dl = await dlP;
      if (!dl) return;
      try {
        const r = await dl.save({ filename: fname, data: blob });
        msg.textContent =
          r && r.status === 'delivered' ? 'Đã gửi file.' : 'Đã lưu file Excel.';
      } catch (e) {
        const code = e && e.code;
        msg.textContent =
          code === 'declined'
            ? 'Bạn đã huỷ tải file.'
            : code === 'rate_limited'
              ? 'Đang có một hộp thoại tải khác, thử lại sau giây lát.'
              : code === 'host_unavailable'
                ? 'Ứng dụng này chưa lưu được file. Hãy mở trang trên trình duyệt hoặc máy tính.'
                : 'Không tải được file ở đây.';
        if (code === 'host_unavailable' || code === 'unavailable')
          $('xlSave').disabled = true;
      }
    } else {
      // Mở index.html trên máy: tải trực tiếp
      const url = URL.createObjectURL(blob),
        a = document.createElement('a');
      a.href = url;
      a.download = fname;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        URL.revokeObjectURL(url);
        a.remove();
      }, 2000);
      msg.textContent = 'Đã tải file Excel.';
    }
  });
}
