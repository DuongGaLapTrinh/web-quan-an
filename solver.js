// =====================================================================
// PHƯƠNG PHÁP ĐƠN HÌNH DẠNG BẢNG, HAI PHA
// Giải: max c·y  với  A·y <= b,  y >= 0
// rec = true thì lưu lại bảng đơn hình ở từng bước (dùng cho tab "Đơn hình từng bước")
// =====================================================================
function simplex(A, b, c, rec) {
  const m = A.length,
    n = c.length,
    E = 1e-9;
  // Hàng có vế phải âm: đổi dấu cả hàng và thêm biến giả (pha 1)
  const flip = b.map((v) => v < -E);
  let nA = 0;
  const artCol = [];
  flip.forEach((f, i) => {
    if (f) artCol[i] = n + m + nA++;
  });
  const W = n + m + nA;
  // Lập bảng đơn hình ban đầu: [hệ số y | biến bù s | biến giả | vế phải b]
  let T = A.map((row, i) => {
    const r = new Array(W + 1).fill(0),
      sg = flip[i] ? -1 : 1;
    for (let j = 0; j < n; j++) r[j] = sg * row[j];
    r[n + i] = flip[i] ? -1 : 1;
    if (flip[i]) r[artCol[i]] = 1;
    r[W] = sg * b[i];
    return r;
  });
  // Cơ sở ban đầu: biến bù (hoặc biến giả với hàng đã đổi dấu)
  let B = flip.map((f, i) => (f ? artCol[i] : n + i));
  const isArt = (j) => j >= n + m;
  const steps = [];
  // Tính hàng Δj = zj − cj
  function delta(cost, allowed) {
    const d = new Array(W).fill(0);
    for (let j = 0; j < W; j++) {
      let s = -cost[j];
      for (let i = 0; i < T.length; i++) s += cost[B[i]] * T[i][j];
      d[j] = s;
    }
    return d;
  }
  // Phép xoay tại hàng r, cột e
  function pivot(r, e) {
    const pr = T[r],
      pv = pr[e];
    for (let j = 0; j <= W; j++) pr[j] /= pv;
    for (let i = 0; i < T.length; i++)
      if (i !== r) {
        const f = T[i][e];
        if (Math.abs(f) > 1e-15) for (let j = 0; j <= W; j++) T[i][j] -= f * pr[j];
      }
    B[r] = e;
  }
  // Lặp đơn hình: chọn biến vào (Δ âm nhất), biến ra (tỉ số θ nhỏ nhất), rồi xoay.
  // Sau 60 vòng chuyển sang quy tắc Bland để tránh xoay vòng.
  function run(cost, allowArt, record) {
    for (let it = 0; it < 500; it++) {
      const d = delta(cost);
      let e = -1,
        best = -1e-9;
      for (let j = 0; j < W; j++) {
        if (!allowArt && isArt(j)) continue;
        if (it > 60) {
          if (d[j] < -1e-9) {
            e = j;
            break;
          }
        } else if (d[j] < best - 1e-12) {
          best = d[j];
          e = j;
        }
      }
      let r = -1,
        rmin = Infinity;
      if (e >= 0)
        for (let i = 0; i < T.length; i++) {
          const a = T[i][e];
          if (a > 1e-9) {
            const q = T[i][W] / a;
            if (q < rmin - 1e-12 || (Math.abs(q - rmin) <= 1e-12 && B[i] < B[r])) {
              rmin = q;
              r = i;
            }
          }
        }
      if (record) steps.push({ T: T.map((x) => x.slice()), B: B.slice(), d, e, r });
      if (e < 0) return 'opt';
      if (r < 0) return 'unb';
      pivot(r, e);
    }
    return 'lim';
  }
  // PHA 1: đưa các biến giả về 0. Nếu không được thì bài toán vô nghiệm.
  if (nA) {
    const c1 = new Array(W).fill(0);
    for (let j = n + m; j < W; j++) c1[j] = -1;
    run(c1, true, false);
    const inf = T.reduce((s, r, i) => s + (isArt(B[i]) ? r[W] : 0), 0);
    if (inf > 1e-7) return { ok: false };
    for (let i = T.length - 1; i >= 0; i--)
      if (isArt(B[i])) {
        let k = -1;
        for (let j = 0; j < n + m; j++)
          if (Math.abs(T[i][j]) > 1e-9) {
            k = j;
            break;
          }
        if (k >= 0) pivot(i, k);
        else {
          T.splice(i, 1);
          B.splice(i, 1);
        }
      }
  }
  // PHA 2: tối ưu hàm mục tiêu thật
  const cost = new Array(W).fill(0);
  for (let j = 0; j < n; j++) cost[j] = c[j];
  const st = run(cost, false, rec);
  if (st !== 'opt') return { ok: false };
  const d = delta(cost),
    val = new Array(W).fill(0);
  B.forEach((j, i) => (val[j] = T[i][W]));
  return { ok: true, T, B, d, val, n, m, W, steps, isArt };
}
// =====================================================================
// GIẢI MÔ HÌNH QUÁN ĂN VÀ PHÂN TÍCH ĐỘ NHẠY
// max p·x  với  G·x <= h,  lb <= x <= ub
// Đổi biến x = lb + y để bỏ giới hạn dưới, giới hạn trên thành ràng buộc y <= ub − lb.
// Trả về: nghiệm x, tổng lãi Z, giá trị đối ngẫu (lãi tăng thêm khi có thêm 1 đơn vị
// nguồn lực), khoảng vế phải, khoảng hệ số lãi giữ nguyên phương án tối ưu.
// =====================================================================
function solveLP(p, G, h, lb, ub) {
  const n = p.length,
    mr = G.length,
    A = [],
    b = [];
  for (let i = 0; i < mr; i++) {
    A.push(G[i].slice());
    b.push(h[i] - G[i].reduce((s, v, j) => s + v * lb[j], 0));
  }
  for (let j = 0; j < n; j++) {
    const r = new Array(n).fill(0);
    r[j] = 1;
    A.push(r);
    b.push(ub[j] - lb[j]);
  }
  const S = simplex(A, b, p, false);
  if (!S.ok) return { ok: false };
  const { T, B, d, val, W } = S,
    x = lb.map((l, j) => l + val[j]),
    Z = p.reduce((s, v, j) => s + v * x[j], 0);
  const rowOf = (j) => B.indexOf(j); // hàng chứa biến j trong cơ sở (−1 nếu không cơ sở)

  // Giá trị đối ngẫu u_i = Δ của biến bù hàng i; khoảng vế phải giữ nguyên cơ sở
  const dual = [],
    slack = [],
    rhsLo = [],
    rhsHi = [];
  for (let i = 0; i < mr; i++) {
    const k = n + i,
      r = rowOf(k);
    slack.push(val[k]);
    dual.push(r >= 0 ? 0 : d[k]);
    if (r >= 0) {
      rhsLo.push(h[i] - val[k]);
      rhsHi.push(Infinity);
    } else {
      let lo = -Infinity,
        hi = Infinity;
      T.forEach((row, q) => {
        const a = row[k];
        if (Math.abs(a) > 1e-9) {
          const t = -row[W] / a;
          if (a > 0) lo = Math.max(lo, t);
          else hi = Math.min(hi, t);
        }
      });
      rhsLo.push(h[i] + lo);
      rhsHi.push(h[i] + hi);
    }
  }
  // Giá trị đối ngẫu của giới hạn trên nhu cầu từng món (v_j)
  const vb = [];
  for (let j = 0; j < n; j++) {
    const k = n + mr + j;
    vb.push(rowOf(k) >= 0 ? 0 : d[k]);
  }
  // Khoảng hệ số lãi p_j giữ nguyên phương án tối ưu (độ nhạy hàm mục tiêu)
  const pLo = [],
    pHi = [];
  for (let j = 0; j < n; j++) {
    const r = rowOf(j);
    if (r < 0) {
      pLo.push(-Infinity);
      pHi.push(p[j] + d[j]);
      continue;
    }
    let lo = -Infinity,
      hi = Infinity;
    for (let k = 0; k < W; k++) {
      if (B.includes(k) || S.isArt(k)) continue;
      const a = T[r][k];
      if (Math.abs(a) < 1e-9) continue;
      const t = d[k] / a;
      if (a > 0) lo = Math.max(lo, -t);
      else hi = Math.min(hi, -t);
    }
    pLo.push(p[j] + lo);
    pHi.push(p[j] + hi);
  }
  return { ok: true, x, Z, dual, slack, rhsLo, rhsHi, vb, pLo, pHi };
}
// =====================================================================
// NGHIỆM NGUYÊN BẰNG NHÁNH VÀ CẬN
// Giải bài toán liên tục; nếu có x_k lẻ thì tách thành 2 nhánh x_k <= ⌊x_k⌋ và x_k >= ⌈x_k⌉.
// Duyệt nút có cận trên (giá trị LP) lớn nhất trước; bỏ nút có cận trên không tốt hơn
// nghiệm nguyên tốt nhất đã tìm được. Bắt đầu từ một nghiệm nguyên làm tròn để cắt nhánh sớm.
// =====================================================================
function feasibleInt(G, h, lb, ub, x) {
  for (let j = 0; j < x.length; j++) if (x[j] < lb[j] || x[j] > ub[j]) return false;
  return G.every((row, i) => row.reduce((s, a, j) => s + a * x[j], 0) <= h[i] + 1e-9);
}
function solveMILP(p, G, h, lb, ub) {
  const n = p.length;
  const val = (x) => p.reduce((s, v, j) => s + v * x[j], 0);
  // Nếu mọi hệ số lãi là số nguyên (đồng) thì tổng lãi của nghiệm nguyên cũng nguyên:
  // nút nào có cận trên < nghiệm tốt nhất + 1 thì bỏ được.
  const gap = p.every((v) => Number.isInteger(v)) ? 1 - 1e-6 : 1e-6;
  const root = solveLP(p, G, h, lb, ub);
  if (!root.ok) return null;
  let best = null;
  // Nghiệm ban đầu: làm tròn xuống nghiệm liên tục rồi thêm dần từng suất món lãi cao
  {
    const x = root.x.map((v, j) => Math.max(lb[j], Math.floor(v + 1e-9)));
    if (feasibleInt(G, h, lb, ub, x)) {
      const order = [...Array(n).keys()].sort((a, b) => p[b] - p[a]);
      let more = true;
      while (more) {
        more = false;
        for (const j of order) {
          if (p[j] <= 0) continue;
          x[j]++;
          if (feasibleInt(G, h, lb, ub, x)) more = true;
          else x[j]--;
        }
      }
      best = { x: x.slice(), Z: val(x) };
    }
  }
  // Danh sách nút chờ duyệt, ưu tiên nút có cận trên lớn nhất
  const open = [{ lb, ub, r: root }];
  let nodes = 0,
    proven = true;
  while (open.length) {
    if (++nodes > 20000) {
      proven = false;
      break;
    }
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (open[i].r.Z > open[bi].r.Z) bi = i;
    const nd = open.splice(bi, 1)[0],
      r = nd.r;
    if (best && r.Z < best.Z + gap) continue;
    let k = -1,
      f = 0;
    r.x.forEach((v, j) => {
      const g = Math.abs(v - Math.round(v));
      if (g > 1e-6 && g > f) {
        f = g;
        k = j;
      }
    });
    if (k < 0) {
      const x = r.x.map(Math.round);
      if (!best || val(x) > best.Z) best = { x, Z: val(x) };
      continue;
    }
    const u = nd.ub.slice();
    u[k] = Math.floor(r.x[k]);
    const l = nd.lb.slice();
    l[k] = Math.ceil(r.x[k]);
    for (const [a, b] of [
      [nd.lb, u],
      [l, nd.ub],
    ]) {
      const rr = solveLP(p, G, h, a, b);
      if (rr.ok && (!best || rr.Z >= best.Z + gap)) open.push({ lb: a, ub: b, r: rr });
    }
  }
  if (best) best.proven = proven;
  return best;
}
// =====================================================================
// DỮ LIỆU MÔ HÌNH (giả định có căn cứ, khớp file Gurobi quan_an_lp.py)
// =====================================================================
const MON = [
  'Cơm rang dưa bò',
  'Cơm rang cải bò',
  'Cơm rang xá xíu',
  'Cơm rang thập cẩm',
  'Bún bò',
  'Mì xào bò',
];
const NL = [
  // key, tên, đơn vị, đơn giá mặc định (đ), định mức/suất, lượng tối đa/ngày
  ['gao', 'Gạo', 'kg', 20000, [0.12, 0.12, 0.12, 0.12, 0, 0], 15],
  ['bo', 'Thịt bò', 'kg', 260000, [0.05, 0.05, 0, 0, 0.04, 0.05], 4],
  ['xx', 'Xá xíu', 'kg', 200000, [0, 0, 0.05, 0, 0, 0], 1.5],
  ['trung', 'Trứng gà', 'quả', 3200, [0, 0, 1, 1, 0, 0], 60],
  ['dua', 'Dưa chua', 'kg', 25000, [0.06, 0, 0, 0, 0, 0], 3],
  ['cai', 'Rau cải', 'kg', 25000, [0, 0.08, 0, 0, 0, 0.08], 5],
  ['rc', 'Rau củ', 'kg', 30000, [0, 0, 0.02, 0.04, 0, 0], 3],
  ['xs', 'Xúc xích', 'kg', 150000, [0, 0, 0, 0.03, 0, 0], 1.5],
  ['bun', 'Bún tươi', 'kg', 14000, [0, 0, 0, 0, 0.2, 0], 8],
  ['mi', 'Mì trứng', 'kg', 45000, [0, 0, 0, 0, 0, 0.15], 5],
  ['nd', 'Nước dùng', 'bát', 7400, [0, 0, 0, 0, 1, 0], 60],
];
// Giá bán tham chiếu ban đầu (đồng/suất)
const GIA0 = [35000, 35000, 30000, 25000, 30000, 40000];
// Chi phí phụ mỗi suất: dầu ăn + gia vị, gas (kg), vật tư tiêu hao, nước rửa
const PHU = {
  dau: [1700, 1700, 1700, 1700, 1500, 2000],
  gasKg: [0.03, 0.03, 0.03, 0.03, 0.0075, 0.03],
  vattu: 900,
  nuoc: 290,
};
// Nhu cầu tối đa và số suất tối thiểu của mỗi món
const DMAX = [30, 25, 25, 30, 30, 25],
  DMIN = 8;
// Phút chảo xào và người-phút công lao động cho 1 suất
const TCHAO = [3, 3, 3, 3, 0, 4],
  SCONG = [6, 6, 6, 6, 4, 7];
// Chi phí cố định mỗi ngày: mặt bằng + lương + loa thanh toán + điện
const F0 = 12e6 / 30 + 4e6 / 30 + 60000 / 30 + 51000;
// Chi phí biến đổi c_i của 1 suất món i
function chiPhi(prices, gas) {
  return MON.map((_, i) =>
    Math.round(
      NL.reduce((s, r) => s + r[4][i] * prices[r[0]], 0) +
        PHU.dau[i] +
        PHU.gasKg[i] * gas +
        PHU.vattu +
        PHU.nuoc
    )
  );
}
// Lập mô hình: 11 ràng buộc nguyên liệu (R1–R11), tiền nhập hàng, tổng khách,
// chảo xào, nhân lực, chỗ ngồi giờ trưa; giới hạn 8 <= x_i <= d_i
// o = { gia[6], prices{}, gas, boMax, D, theta, B, chao }
function buildModel(o) {
  const c = chiPhi(o.prices, o.gas),
    p = o.gia.map((g, i) => g - c[i]);
  const G = [],
    h = [],
    name = [];
  NL.forEach((r) => {
    G.push(r[4].slice());
    h.push(r[0] === 'bo' ? o.boMax : r[5]);
    name.push(r[1]);
  });
  G.push(c.slice());
  h.push(o.B);
  name.push('Tiền nhập hàng');
  G.push(MON.map(() => 1));
  h.push(o.D);
  name.push('Tổng số khách');
  G.push(TCHAO.map((t) => o.theta * t));
  h.push(240 * o.chao);
  name.push('Chảo xào giờ trưa');
  G.push(SCONG.map((t) => o.theta * t));
  h.push(720);
  name.push('Nhân lực giờ trưa');
  G.push(MON.map(() => o.theta));
  h.push((20 * 240) / 25);
  name.push('Chỗ ngồi giờ trưa');
  return { c, p, G, h, name, lb: MON.map(() => DMIN), ub: DMAX.slice() };
}
if (typeof module !== 'undefined')
  module.exports = { simplex, solveLP, solveMILP, buildModel, NL, GIA0 };
