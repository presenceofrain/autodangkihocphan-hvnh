// ==UserScript==
// @name         DKHP Auto — đăng ký học phần HVNH
// @namespace    dkhp-auto
// @version      1.5.0
// @description  Tự đăng ký học phần trên regist.hvnh.edu.vn; tự mở khi vào trang và tự chạy tiếp sau khi tab tải lại
// @match        https://regist.hvnh.edu.vn/*
// @run-at       document-idle
// @noframes
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_openInTab
// @grant        window.close
// @grant        unsafeWindow
// ==/UserScript==
// FILE SINH TỰ ĐỘNG từ dkhp-auto.js bằng build-userscript.js — đừng sửa trực tiếp.
/* DKHP Auto — đăng ký học phần tự động cho regist.hvnh.edu.vn (mã nguồn mở)
 * Cách dùng: đăng nhập, mở https://regist.hvnh.edu.vn/ , F12 > Console, dán toàn bộ file này, Enter.
 * Một nút "DKHP" hiện ở góc phải dưới: bấm để mở bảng điều khiển.
 *   - Nhập Mã LHP (vd 261FIN17A03), Enter/Thêm -> vào danh sách. Nhiều lớp cùng học phần = lớp dự phòng theo thứ tự.
 *   - Hoặc nhập file CSV (cột Mã LHP), hoặc nhập mã HP rồi "Tìm lớp" (khi cổng đã mở).
 *   - Bấm "Đăng ký": chờ mở cổng -> đăng ký theo thứ tự ưu tiên -> kiểm tra kết quả.
 * Console vẫn dùng được: DKHP.start(), DKHP.stop(), DKHP.scan().
 * Script chỉ gửi 1 request mỗi lúc và có giãn cách, để không làm nghẽn server.
 *
 * Luồng của trang (khảo sát 2026-11-07):
 *   DanhSachHocPhan?typeId -> GetClassStudyUnit(id,name,registType) -> DanhSachLopHocPhan?id&registType
 *   -> form "Frm": mỗi lớp 1 radio (id = mã nội bộ lớp); nút Đăng ký: doSubmit() gom "id|" vào Hide
 *   -> GET /DangKyHocPhan/DangKy?Hide=id|&acceptConflict=false&classStudyUnitConflictId=&RegistType=KH
 *   -> JSON {State, Obj, Msg, Obj1}: State&&Obj==true = thành công; !State&&Obj==1 = trùng lịch (Obj1 = lớp trùng).
 */
(() => {
  // ====== CẤU HÌNH ======
  const WAIT_CLOSED_MS = 5000; // nhịp kiểm tra khi cổng chưa mở
  const RETRY_MS = 2500;       // nhịp thử lại khi lớp đầy / lỗi
  const ALLOW_CONFLICT = false; // true = vẫn đăng ký khi trùng lịch (như bấm OK ở hộp hỏi của trang)
  const MAX_UNKNOWN_FAILS = 5;  // lỗi không rõ nguyên nhân: thử tối đa chừng này lần mỗi lớp rồi báo và bỏ qua
  const FALLBACK_TYPE_IDS = ['1', '2']; // dùng khi không đọc được loại đăng ký từ trang
  const REQ_TIMEOUT_MS = 30000;      // GET quá chừng này coi như server treo -> chờ rồi thử lại
  const REGISTER_TIMEOUT_MS = 90000; // lệnh đăng ký: giờ cao điểm server xử lý lâu; hết giờ thì KIỂM TRA kết quả, không gửi lại mù
  // ======================

  const lastNum = (s) => { const m = String(s).match(/(\d+)(?!.*\d)/); return m ? +m[1] : NaN; };
  // GetClassStudyUnit(id, name, registType): tách đối số, tôn trọng dấu nháy (tên có thể chứa dấu phẩy, ngoặc).
  // Thiếu registType (ít hơn 3 đối số) -> null, khi đó dùng typeId đang duyệt.
  const parseUnitCall = (s) => {
    s = String(s);
    const i = s.indexOf('GetClassStudyUnit(');
    if (i < 0) return null;
    const args = [];
    let cur = '', q = null, closed = false;
    for (const ch of s.slice(i + 'GetClassStudyUnit('.length)) {
      if (q) { if (ch === q) q = null; else cur += ch; continue; }
      if (ch === "'" || ch === '"') q = ch;
      else if (ch === ',' || ch === ')') { args.push(cur.trim()); cur = ''; if (ch === ')') { closed = true; break; } }
      else cur += ch;
    }
    if (!closed || !args[0]) return null;
    return { id: args[0], registType: args.length >= 3 && args[args.length - 1] ? args[args.length - 1] : null };
  };
  // Loại lớp đi kèm lớp lý thuyết (cần chọn thêm 1 lớp loại này khi học phần có)
  const isCompanionType = (loai) => /thực hành|bài tập|thảo luận|thí nghiệm/i.test(loai || '');
  // Thông báo lỗi của server gợi ý vấn đề ở lớp đi kèm -> nên thử phương án Hide khác
  const mentionsCompanion = (msg) => /thực hành|bài tập|thảo luận|nhóm|lớp con|\bTH\b/i.test(msg || '');
  // Phân loại thông báo thất bại để quyết định bước tiếp: full = thử lớp khác/canh chỗ, transient = thử lại,
  // permanent = dừng học phần và báo ngay, unknown = thử lại có giới hạn rồi báo
  const classifyFail = (msg) => {
    const m = String(msg || '').toLowerCase();
    if (/đầy|hết chỗ|đủ số lượng|đủ sĩ số|vượt (quá )?(giới hạn|sĩ số)|không còn chỗ/.test(m)) return 'full';
    if (/bận|thử lại|quá tải|quá nhanh|vui lòng (chờ|đợi)|timeout|hết thời gian chờ|lỗi kết nối|lỗi hệ thống/.test(m)) return 'transient';
    if (/tín chỉ|tiên quyết|học trước|song hành|đã đăng ký|đã có|đã học|đã đạt|không (được phép|thuộc|nằm trong|đủ điều kiện)|hết (thời )?hạn|bị khóa|nợ học phí/.test(m)) return 'permanent';
    return 'unknown';
  };
  // Trang đăng nhập trả thẳng (không redirect) khi hết phiên
  const isLoginPage = (t) => /name=["']?password["']?/i.test(t) && /ValidateUser|Đăng nhập/i.test(t);
  // Lý do đăng nhập thất bại: trang /Login/index in lỗi trong khối .loginbox-forgot (chữ đỏ)
  const loginError = (t) => (String(t).match(/loginbox-forgot[^>]*>[\s\S]*?<span[^>]*>([\s\S]*?)<\/span>/i)?.[1] || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  // Trạng thái cổng từ HTML danh sách học phần: closed | ended | null (đang mở)
  const portalState = (t) => (/Chưa đến thời hạn/i.test(t) ? 'closed' : /(đã )?hết (thời )?hạn đăng k|kết thúc (thời gian )?đăng k/i.test(t) ? 'ended' : null);
  const isFull = (limitText, countText) => {
    const lim = lastNum(limitText), cnt = lastNum(countText);
    return Number.isFinite(lim) && Number.isFinite(cnt) && lim > 0 && cnt >= lim;
  };
  // Mã hình thức bất kỳ (KH, HB, 1, CLC, NKH-2...): mọi ký tự trừ nháy, khoảng trắng, < > & (mã đi thẳng vào URL như trang làm)
  const TYPE = String.raw`[^"'\s<>&]+`;
  const INIT_TYPE_RE = () => new RegExp(String.raw`btnRegistType_Click\(\s*(?:['"](${TYPE})['"]|(\d+))\s*\)`, 'g');
  const typeIdsFrom = (html) => {
    const ids = new Set();
    // chỉ lấy đối số là số hoặc chuỗi trong nháy — bỏ qua định nghĩa "function btnRegistType_Click(typeId)".
    // Khớp trước tiên nên hình thức trang tải sẵn (Kế hoạch) đứng đầu: học phần có ở cả 2 danh sách thì đăng ký theo Kế hoạch.
    for (const m of html.matchAll(INIT_TYPE_RE())) ids.add(m[1] || m[2]);
    // ô radio (KH, HB = Ngoài kế hoạch...), thuộc tính theo thứ tự nào cũng được; ô chọn <select name=registType> nếu trang đổi kiểu
    for (const m of html.matchAll(/<input\b[^>]*>/gi)) {
      if (!/\bname=["']?registType\b/i.test(m[0])) continue;
      const v = m[0].match(new RegExp(String.raw`\bvalue=["']?(${TYPE})`, 'i'));
      if (v) ids.add(v[1]);
    }
    for (const sel of html.matchAll(/<select\b[^>]*\bname=["']?registType\b[\s\S]*?<\/select>/gi))
      for (const o of sel[0].matchAll(new RegExp(String.raw`<option\b[^>]*\bvalue=["']?(${TYPE})`, 'gi'))) ids.add(o[1]);
    // menu "Đăng ký học phần" liệt kê mọi hình thức đang mở: /DangKyHocPhan?TypeID=KH
    for (const m of html.matchAll(new RegExp(String.raw`/DangKyHocPhan\?TypeID=(${TYPE})`, 'gi'))) ids.add(m[1]);
    return [...ids];
  };
  // Các chương trình đào tạo (ô #ddlStudyPrograms): SV học 2 ngành có 2 chương trình, mỗi chương trình 1 danh sách HP riêng
  const programsFrom = (html) => {
    const sel = String(html).match(/<select[^>]*id=["']?ddlStudyPrograms[\s\S]*?<\/select>/i)?.[0] || '';
    return [...sel.matchAll(/<option[^>]*value=["']([^"']*)["']/gi)].map((m) => m[1].replace(/&amp;/g, '&')).filter(Boolean);
  };
  const isGate = (t) => t.length < 2000 && /^\s*<script>var _\$/.test(t) && /\.cookie/.test(t);
  // Lấy chuỗi cookie mà trang chặn yêu cầu trình duyệt đặt (giải mã \xNN nếu có)
  const gateCookie = (t) => {
    const s = t.replace(/\\x([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
    const m = s.match(/cookie\s*=\s*["']([^"']+)["']/);
    return m ? m[1] : null;
  };
  // Mã LHP = kỳ (3 số) + mã HP + nhóm (chữ + số), vd 261FIN17A03 -> FIN17
  const LHP_RE = /\b\d{3}[A-Z]{2,}\d+[A-Z]\d{2,}\b/;
  const hpFromLhp = (code) => { const m = String(code).toUpperCase().match(/^\d{3}([A-Z]{2,}\d+)[A-Z]\d{2,}$/); return m ? m[1] : null; };
  // CSV: mỗi dòng = 1 lớp, thứ tự dòng = ưu tiên. Cột 1 = Mã LHP (cột 2 nếu có = mã HP). Dấu phân cách , ; hoặc tab.
  // Dòng tiêu đề / dòng trống / dòng không có chữ số ở cột 1 được bỏ qua.
  const parseCsvTargets = (text) => {
    const rows = [], skipped = [];
    String(text).replace(/^﻿/, '').split(/\r?\n/).forEach((line, i) => {
      const cells = line.split(/[,;\t]/).map((c) => c.trim().replace(/^"|"$/g, '').trim());
      if (!cells[0]) return;
      if (!/\d/.test(cells[0])) { if (i > 0) skipped.push(i + 1); return; } // tiêu đề hoặc rác
      rows.push({ lhp: cells[0].toUpperCase(), hp: (cells[1] || '').toUpperCase() });
    });
    return { rows, skipped };
  };
  // Diễn giải JSON của /DangKyHocPhan/DangKy giống btnRegist_Click + XuLyTrungLich của trang
  const interpretRegister = (d) => {
    if (!d || typeof d !== 'object') return { kind: 'error', msg: 'phản hồi không hợp lệ' };
    if (d.State) {
      if (String(d.Msg) === '-1') return { kind: 'error', msg: 'server trả -1' };
      return d.Obj == true ? { kind: 'ok', msg: d.Msg } : { kind: 'fail', msg: d.Msg }; // eslint-disable-line eqeqeq
    }
    return d.Obj == 1 ? { kind: 'conflict', msg: d.Msg, conflictId: d.Obj1 } : { kind: 'fail', msg: d.Msg }; // eslint-disable-line eqeqeq
  };
  // Nhận dạng file theo vài byte đầu (server có thể khai sai/thiếu Content-Type): [đuôi, MIME] hoặc null
  const sniffType = (u8) => {
    const at = (i, ...b) => b.every((x, j) => u8[i + j] === x);
    if (at(0, 0x89, 0x50, 0x4e, 0x47)) return ['png', 'image/png'];
    if (at(0, 0xff, 0xd8, 0xff)) return ['jpg', 'image/jpeg'];
    if (at(0, 0x47, 0x49, 0x46, 0x38)) return ['gif', 'image/gif'];
    if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return ['webp', 'image/webp'];
    if (at(0, 0x42, 0x4d) && u8.length > 14) return ['bmp', 'image/bmp'];
    if (at(0, 0x25, 0x50, 0x44, 0x46)) return ['pdf', 'application/pdf'];
    return null;
  };
  const extOfType = (t) => {
    t = String(t || '').toLowerCase();
    const img = t.match(/^image\/([\w.+-]+)/);
    if (img) return { jpeg: 'jpg', pjpeg: 'jpg', 'svg+xml': 'svg', 'x-ms-bmp': 'bmp' }[img[1]] || img[1];
    return /pdf/.test(t) ? 'pdf' : /spreadsheetml/.test(t) ? 'xlsx' : /excel/.test(t) ? 'xls'
      : /wordprocessingml/.test(t) ? 'docx' : /msword/.test(t) ? 'doc' : /html/.test(t) ? 'html' : '';
  };
  // Tên file phiếu đăng ký: theo Content-Disposition của server; đuôi theo nội dung thật (sniff) > Content-Type; không có thì .bin
  const slipName = (disp, type, date, sniffed) => {
    const ext = sniffed?.[0] || extOfType(type) || 'bin';
    const m = String(disp || '').match(/filename\*\s*=\s*(?:UTF-8'')?([^;]+)|filename\s*=\s*"?([^";]+)"?/i);
    if (m) {
      let n = (m[1] || m[2]).trim().replace(/^"|"$/g, '');
      try { n = decodeURIComponent(n); } catch {}
      return /\.\w{2,5}$/.test(n) && !/\.bin$/i.test(n) ? n : n.replace(/\.bin$/i, '') + '.' + ext;
    }
    return `phieu-dang-ky-${date}.${ext}`;
  };
  if (typeof module !== 'undefined') {
    module.exports = { lastNum, parseUnitCall, isFull, typeIdsFrom, programsFrom, isGate, gateCookie, hpFromLhp, parseCsvTargets, interpretRegister, isCompanionType, mentionsCompanion, classifyFail, isLoginPage, loginError, portalState, slipName, sniffType };
    return;
  }

  // ---------------- chạy trên trình duyệt ----------------
  if (!/regist\.hvnh\.edu\.vn$/.test(location.host)) return console.error('[DKHP] Hãy chạy trên https://regist.hvnh.edu.vn/');
  if (window.top !== window.self) return; // không chạy trong iframe (vd iframe ẩn qua lớp chống tải)
  // Bản Tampermonkey chạy trong sandbox: DKHP gắn lên trang thật để Console vẫn gọi được; GM_* để ghi nhớ tài khoản nếu SV chọn
  const W = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
  const GM = typeof GM_getValue === 'function' ? { get: GM_getValue, set: GM_setValue, del: GM_deleteValue, open: typeof GM_openInTab === 'function' ? GM_openInTab : null } : null; // eslint-disable-line no-undef
  // Chỉ 1 bản chạy trong trang: bản cũ (dán Console hay Tampermonkey) nghe sự kiện này và tự tắt
  document.dispatchEvent(new Event('dkhp:destroy'));
  if (W.DKHP?.destroy) W.DKHP.destroy();

  const STORE = 'dkhp_targets';
  const TARGETS = (() => { try { return JSON.parse(localStorage.getItem(STORE)) || []; } catch { return []; } })();
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(TARGETS.map(({ hp, lhp }) => ({ hp, lhp })))); } catch {} };
  const logLines = [];
  const log = (...a) => {
    console.log('%c[DKHP]', 'color:#0a7;font-weight:bold', ...a);
    logLines.push(new Date().toLocaleTimeString() + ' ' + a.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' '));
    if (logLines.length > 80) logLines.shift();
    renderLog();
  };
  // Tab ẩn: Chrome giãn setTimeout của trang (tới 1 lần/phút sau 5 phút ẩn) -> nhịp săn chỗ chậm hẳn. Hẹn giờ trong Worker
  // không bị giãn kiểu đó; vẫn đặt setTimeout dự phòng, cái nào xong trước thì chạy (Worker bị chặn cũng không treo).
  let timerWorker = null, timerSeq = 0;
  const timerWaits = new Map();
  try {
    timerWorker = new Worker(URL.createObjectURL(new Blob(['onmessage=(e)=>setTimeout(()=>postMessage(e.data[0]),e.data[1])'], { type: 'text/javascript' })));
    timerWorker.onmessage = (e) => timerWaits.get(e.data)?.();
    timerWorker.onerror = () => { timerWorker = null; };
  } catch {} // trang chặn Worker: chỉ dùng setTimeout
  const sleep = (ms, jitter = 500) => new Promise((resolve) => {
    const d = ms + Math.random() * jitter, id = ++timerSeq;
    const done = () => { clearTimeout(t); timerWaits.delete(id); resolve(); };
    const t = setTimeout(done, d);
    if (timerWorker) { timerWaits.set(id, done); timerWorker.postMessage([id, d]); }
  });
  // Turbo: nghỉ giữa các bước (giữa 2 request, giữa 2 lượt, nhịp săn chỗ) còn một nửa -> nhanh gấp 2. Vẫn 1 request mỗi lúc;
  // chờ khi server lỗi/quá tải (slowDown) và lớp chống tải KHÔNG giảm, để không dồn thêm tải lúc web đang sập.
  let turbo = false;
  const pace = (ms) => (turbo ? sleep(ms / 2, 250) : sleep(ms));
  let running = false;
  let killed = false; // bấm "Tắt": mọi request sau đó bị chặn ngay, kể cả giữa lượt đăng ký
  const done = new Set();
  const blocked = new Set(); // lớp không thể đăng ký trong lượt chạy này (trùng lịch) — không thử lại

  // Lớp chống tải: làm như trình duyệt — đặt cookie trang yêu cầu; nếu không đọc được thì để iframe ẩn tự chạy trang chặn
  async function passGate(t) {
    const c = gateCookie(t);
    if (c) { document.cookie = c; return; }
    await new Promise((res) => {
      const f = Object.assign(document.createElement('iframe'), { src: '/?t=' + Math.random() });
      f.style.display = 'none';
      let loads = 0;
      const end = () => { f.remove(); res(); };
      f.onload = () => { if (++loads >= 2) end(); }; // lần 1: trang chặn, lần 2: trang thật sau reload
      setTimeout(end, 8000);
      document.body.appendChild(f);
    });
  }

  // Server không phản hồi / mất mạng: chờ tăng dần (2s, 4s, ... tối đa 30s) thay vì dồn request.
  // Bad Gateway (fast): server vẫn trả lời ngay, chỉ là cổng lỗi -> thử lại nhanh (1s, 2s, 4s, tối đa 5s).
  let backoff = 0;
  async function slowDown(why, fast = false) {
    backoff = fast ? Math.min(backoff ? backoff * 2 : 1000, 5000) : Math.min(backoff ? backoff * 2 : 2000, 30000);
    log(`${why} — chờ ${backoff / 1000}s rồi thử lại`);
    await sleep(backoff);
  }
  // Lỗi buộc dừng cả lượt chạy (hết phiên mà không có tài khoản, sai mật khẩu, hết hạn đăng ký)
  const fatal = (msg) => Object.assign(new Error(msg), { fatal: true });
  // raw = tải file (phiếu đăng ký): giữ nguyên Blob, chỉ đọc thành chữ khi là HTML/chữ (để nhận ra trang đăng nhập / chống tải)
  async function timedFetch(url, opt, ms, raw = false) {
    const ac = new AbortController(), tm = setTimeout(() => ac.abort(), ms);
    try {
      const r = await fetch(url, { credentials: 'include', ...opt, signal: ac.signal });
      if (!raw) return { r, t: await r.text() };
      const b = await r.blob();
      return { r, b, t: !b.type || /html|text|json/i.test(b.type) ? await b.text() : '' };
    } finally { clearTimeout(tm); }
  }

  // Web sập / quá tải: báo 1 lần sau 3 lỗi liên tiếp, báo lại khi web sống lại. lastMs = thời gian phản hồi gần nhất (để giãn nhịp).
  let downN = 0, downSince = 0, lastMs = 0;
  function markDown(why, gateway) {
    if (!downSince) downSince = Date.now();
    if (gateway) openFreshTab(why); // Bad Gateway: mở tab mới ngay; không phản hồi thì chỉ chờ
    if (++downN === 3) notify('fail', `Web đang lỗi/quá tải (${why}) — script tự chờ và thử lại, bạn không cần làm gì`);
  }
  function markUp(ms) {
    if (downN >= 3) notify('ok', `Web hoạt động lại sau ${Math.round((Date.now() - downSince) / 1000)}s`);
    downN = 0; downSince = 0; backoff = 0; lastMs = ms;
    if (ms > 8000) log(`Server chậm: ${(ms / 1000).toFixed(1)}s cho một yêu cầu`);
  }
  // Giãn nhịp theo tốc độ server: server càng chậm càng nghỉ lâu hơn giữa các yêu cầu (0,3s..3s, + nhiễu 0..0,5s)
  const cooldown = () => pace(Math.min(3000, 300 + lastMs / 3));

  // Tài khoản để tự đăng nhập lại: CHỈ giữ trong bộ nhớ tab này (không localStorage, không log), mất khi tải lại trang / bấm Tắt
  let cred = null;
  let needDb = true; // đọc Kết quả đăng ký từ DB (/1) ở lần tới: lúc bắt đầu, sau khi đăng nhập lại, sau lệnh đăng ký không rõ kết quả
  async function login() {
    if (!cred) throw fatal('Phiên đăng nhập hết hạn — nhập tài khoản ở mục "Tài khoản" trong bảng DKHP để script tự đăng nhập lại');
    for (let i = 0; i < 4; i++) {
      if (killed) throw new Error('Script đã tắt');
      let r, t;
      try { ({ r, t } = await timedFetch('/Login/index', { method: 'POST', body: new URLSearchParams({ username: cred.u, password: cred.p }) }, REQ_TIMEOUT_MS)); }
      catch { await slowDown('Đăng nhập: server không phản hồi'); continue; }
      if (r.status === 429 || r.status >= 500) { await slowDown(`Đăng nhập: HTTP ${r.status}`); continue; }
      if (isGate(t)) { await passGate(t); await sleep(1000); continue; }
      if (isLoginPage(t)) {
        // không thử lại khi sai mật khẩu: tránh bị khóa tài khoản
        const why = loginError(t) || 'sai tên đăng nhập hoặc mật khẩu';
        cred = null; if (GM) GM.del('dkhp_cred'); renderAcc();
        throw fatal('Đăng nhập thất bại: ' + why);
      }
      needDb = true;
      log('Đã đăng nhập vào ' + cred.u);
      return;
    }
    throw new Error('Không đăng nhập được: server không phản hồi');
  }

  // GET có timeout. Web sập (5xx/429/timeout/mất mạng): khi đang chạy thì chờ tăng dần và thử lại tới khi web sống lại.
  // Hết phiên: tự đăng nhập lại nếu có tài khoản. once = lệnh không được gửi lại mù (DangKy): lỗi thì ném ra để kiểm tra kết quả trước.
  const get = async (path, { once = false, timeout = REQ_TIMEOUT_MS, raw = false } = {}) => {
    let gates = 0, fails = 0, relogged = false;
    for (;;) {
      if (killed) throw new Error('Script đã tắt');
      const t0 = Date.now();
      let r, t, b, down = '';
      try { ({ r, t, b } = await timedFetch(path + (path.includes('?') ? '&' : '?') + 't=' + Math.random(), {}, timeout, raw)); }
      catch (e) { down = e.name === 'AbortError' ? `server không phản hồi sau ${timeout / 1000}s` : 'mất kết nối tới server'; }
      if (!down && (r.status === 429 || r.status >= 500)) down = `HTTP ${r.status}`;
      const gateway = !!r && [502, 503, 504].includes(r.status);
      if (down) {
        markDown(down, gateway);
        if (once) throw new Error(`${down} — chưa rõ đã đăng ký chưa, sẽ kiểm tra Kết quả đăng ký trước khi thử lại`);
        if (!running && ++fails >= 4) throw new Error('Web đang lỗi: ' + down);
        await slowDown('Web lỗi: ' + down, gateway);
        continue;
      }
      markUp(Date.now() - t0);
      if ((r.redirected && /\/Login/i.test(r.url)) || isLoginPage(t)) {
        if (relogged) throw fatal('Đã đăng nhập lại nhưng server vẫn đưa về trang đăng nhập');
        log('Mất phiên đăng nhập — tự đăng nhập lại...');
        await login(); relogged = true;
        if (once) throw new Error('Vừa đăng nhập lại — sẽ mở lại bảng lớp rồi mới đăng ký'); // phiên mới chưa mở bảng lớp này
        continue;
      }
      if (!r.ok) throw new Error(`HTTP ${r.status} ${path.split('?')[0]}`);
      if (!isGate(t)) return raw ? { r, t, b } : t;
      if (++gates > 3) throw new Error('GATE');
      log('Gặp lớp chống tải, tự xử lý...');
      await passGate(t);
      await sleep(1000);
    }
  };
  const toDoc = (html) => new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const rowCells = (tr) => [...tr.children].map((td) => td.textContent.trim());

  // Loại đăng ký đọc từ trang chủ mới nhất (rơi về trang đang mở nếu lỗi).
  // Trả về null khi cổng chưa mở; ném lỗi khi đã hết hạn. Chỉ coi là "mở" khi danh sách HP có dòng thật
  // (typeId sai thường trả bảng rỗng mà không kèm thông báo — không được nhầm là cổng mở).
  // Giảm tải: trang chủ chỉ đọc 1 lần; khi cổng đã mở thì giữ danh sách HP (hpLists) và id bảng lớp từng HP (units),
  // mỗi lượt chỉ còn: 1 Kết quả đăng ký + mỗi học phần 1 bảng lớp + 1 lệnh đăng ký. Bộ nhớ đệm bị xóa khi không tìm thấy lớp.
  let regTypes = null, openIds = null, programs = [], typesAt = 0, initTypes = new Set();
  const hpLists = new Map(), units = new Map();
  const closedTypes = new Set(); // hình thức đăng ký đang "Chưa đến thời hạn" (vd Ngoài kế hoạch mở sau Kế hoạch)
  const resetOpen = () => { openIds = null; hpLists.clear(); listsStale = false; };
  let listsStale = false;
  async function typeIds() {
    if (openIds) return openIds;
    // trang chủ: đọc lại tối đa 10s/lần, để thấy hình thức mới mở giữa chừng (trang thêm ô radio Ngoài kế hoạch cạnh Kế hoạch)
    if (!regTypes || Date.now() - typesAt > 10000) {
      const home = await get('/').catch((e) => { if (e.fatal || killed) throw e; return document.documentElement.outerHTML; });
      typesAt = Date.now();
      const fromPage = typeIdsFrom(home);
      regTypes = fromPage.length ? fromPage : null;
      programs = programsFrom(home);
      initTypes = new Set([...home.matchAll(INIT_TYPE_RE())].map((m) => m[1] || m[2]));
    }
    const ids = regTypes || FALLBACK_TYPE_IDS;
    let ended = 0;
    closedTypes.clear();
    const hasRows = (html) => html.includes('GetClassStudyUnit') || toDoc(html).querySelector('tbody tr td:not([colspan])');
    // Làm y như trang: bấm radio hình thức (Kế hoạch / Ngoài kế hoạch...) hoặc đổi ô chương trình = GetDanhSachHP(typeId, chương trình);
    // DanhSachHocPhan?typeId chỉ là lần tải đầu của trang (btnRegistType_Click) -> chỉ dùng khi trang không có ô chương trình.
    // Đọc mọi chương trình: SV học 2 ngành có môn chỉ nằm ở chương trình thứ 2.
    for (const id of ids) {
      const parts = [];
      for (const pg of programs) parts.push(await get(`/DangKyHocPhan/GetDanhSachHP?typeId=${id}&studyProgramId=${encodeURIComponent(pg)}`));
      if (!parts.some((h) => portalState(h) || hasRows(h)) && (!programs.length || initTypes.has(id))) parts.push(await get(`/DangKyHocPhan/DanhSachHocPhan?typeId=${id}`));
      const open = parts.filter((h) => !portalState(h) && hasRows(h));
      if (open.length) hpLists.set(id, open.join(' '));
      else if (parts.some((h) => portalState(h) === 'closed')) closedTypes.add(id);
      else if (parts.length && parts.every((h) => portalState(h) === 'ended')) ended++;
    }
    if (hpLists.size) return (openIds = ids.filter((id) => hpLists.has(id)));
    if (ended && ended === ids.length) throw fatal('Đã hết thời hạn đăng ký học phần');
    return null;
  }

  // Các ứng viên (id, registType) để mở bảng lớp của học phần, theo thứ tự tin cậy:
  //  1) dòng trong danh sách HP có ô khớp ĐÚNG mã HP  2) dòng chỉ chứa mã HP  3) id = chính mã HP (endpoint nhận, đã thử id=FIN17)
  // Lấy id từ onclick hoặc href gọi GetClassStudyUnit, không giả định dạng của id.
  async function unitCandidates(hp, ids) {
    const HP = hp.toUpperCase(), exact = [], loose = [];
    for (const typeId of ids) {
      const html = hpLists.get(typeId); // typeIds() đã tải và giữ danh sách của các loại đang mở
      if (!html) continue;
      for (const el of toDoc(html).querySelectorAll('[onclick*="GetClassStudyUnit"],[href*="GetClassStudyUnit"]')) {
        const tr = el.closest('tr') || el;
        if (!tr.textContent.toUpperCase().includes(HP)) continue;
        let src = el.getAttribute('onclick') || '';
        if (!src.includes('GetClassStudyUnit')) { try { src = decodeURIComponent(el.getAttribute('href')); } catch { src = el.getAttribute('href'); } }
        const call = parseUnitCall(src);
        if (!call) continue;
        const u = { id: call.id, registType: call.registType ?? typeId, how: `danh sách HP (typeId ${typeId})` };
        // mã HP trên trang có thể thêm 1 chữ cuối: lớp 262ACT01A03 thuộc HP "ACT01A" (khóa gom lớp của script là ACT01)
        (rowCells(tr).some((c) => { c = c.toUpperCase(); return c === HP || (c.length === HP.length + 1 && c.startsWith(HP) && /[A-Z]$/.test(c)); }) ? exact : loose).push(u);
      }
    }
    const all = [...exact, ...loose, ...ids.map((typeId) => ({ id: hp, registType: typeId, how: `id = mã HP (typeId ${typeId})` }))];
    const seen = new Set();
    return all.filter((u) => { const k = u.id + '|' + u.registType; return !seen.has(k) && seen.add(k); });
  }
  // id thật là chuỗi base64 (+ / =): nối thẳng vào URL y như GetClassStudyUnit của trang, không mã hóa lại (đã kiểm chứng 2026-11-12)
  const classListUrl = (u) => `/DangKyHocPhan/DanhSachLopHocPhan?id=${u.id}&registType=${u.registType}`;

  // Mở bảng lớp với từng ứng viên; chỉ nhận bảng THẬT SỰ chứa lớp cần (wanted = null: có ít nhất 1 lớp) -> tự kiểm chứng id đúng.
  // Trả về ngay khi khớp, nên bảng vừa mở cũng là học phần server đang giữ trong phiên (bắt buộc trước khi gọi DangKy).
  async function classListDoc(hp, ids, wanted, tried = []) {
    const known = units.get(hp);
    const cands = await unitCandidates(hp, ids);
    if (known) cands.unshift(known); // id đã mở đúng ở lượt trước: thử trước, khỏi dò lại
    const seen = new Set();
    for (const u of cands) {
      const k = u.id + '|' + u.registType;
      if (seen.has(k)) continue;
      seen.add(k);
      const doc = toDoc(await get(classListUrl(u)));
      const n = readClasses(doc, wanted).length;
      tried.push(`${u.how}: id=${u.id}, registType=${u.registType} → ${n} lớp khớp`);
      if (n) { units.set(hp, u); doc.unit = u; return doc; }
      if (u === known) units.delete(hp);
      await pace(300);
    }
    // không thấy: lượt SAU đọc lại danh sách HP (có thể trang vừa đổi). Không xóa ngay: các học phần còn lại của lượt này vẫn cần
    // danh sách (id thật là chuỗi mã hóa, chỉ lấy được từ danh sách) — xóa ngay thì 1 mã sai làm hỏng mọi học phần phía sau.
    listsStale = true;
    return null;
  }

  // Đọc bảng lớp HP (mỗi bảng chỉ lấy dòng của chính nó): [{lhp, tr, full, loai}]; wanted = null -> mọi lớp
  function readClasses(root, wanted) {
    const out = [];
    const want = wanted?.map((c) => c.toUpperCase());
    for (const table of root.querySelectorAll('table')) {
      const heads = [...(table.tHead?.rows[0]?.cells || [])].map((th) => th.textContent.trim());
      const iCode = heads.findIndex((h) => /Mã LHP/i.test(h));
      const iLim = heads.findIndex((h) => /Giới hạn/i.test(h));
      const iCnt = heads.findIndex((h) => /SLĐK|Đã ĐK/i.test(h));
      const iType = heads.findIndex((h) => /^Loại/i.test(h));
      for (const tr of [...table.tBodies].flatMap((b) => [...b.rows])) {
        const c = rowCells(tr);
        const code = ((iCode >= 0 ? c[iCode] : c.join(' ').match(LHP_RE)?.[0]) || '').toUpperCase(); // dòng gộp ô (bảng lớp con) có ít ô hơn
        const lhp = want ? want.find((w) => (iCode >= 0 ? code === w : tr.textContent.toUpperCase().includes(w))) : code.match(LHP_RE)?.[0];
        if (!lhp) continue;
        const locked = !!tr.querySelector('input[type=radio]')?.disabled; // trang thật khóa radio của lớp đã đầy
        out.push({ lhp, tr, full: locked || (iLim >= 0 && iCnt >= 0 && isFull(c[iLim], c[iCnt])), loai: iType >= 0 ? c[iType] || '' : '' });
      }
    }
    return want ? out.sort((a, b) => want.indexOf(a.lhp) - want.indexOf(b.lhp)) : out;
  }

  // Các phương án Hide (như doSubmit() gom id radio đã chọn, mỗi id kèm "|"), thử lần lượt:
  //  A) lớp con trong dòng #tr-of-{id} (mở bằng btnGetChildOfThis) -> bắt buộc kèm 1 lớp con
  //  B) không có lớp con nhưng bảng có lớp loại Thực hành/Bài tập... đứng riêng -> thử kèm từng lớp đó, cuối cùng thử chỉ lớp chính
  //  C) không có gì đi kèm -> chỉ lớp chính
  // Lớp đi kèm người dùng ghi trong danh sách (cùng mã HP) được ưu tiên; lớp đầy / bị khóa bị loại. Tối đa 3 lớp đi kèm.
  function hidePlans(doc, tr, prefer = []) {
    const radio = tr.querySelector('input[type=radio]');
    if (!radio?.id) return { err: 'dòng không có radio chọn lớp' };
    if (radio.disabled) return { err: 'trang khóa lựa chọn lớp này' };
    const rid = (r) => r.tr.querySelector('input[type=radio]:not([disabled])')?.id;
    const rank = (rows) => rows.filter((r) => !r.full && rid(r))
      .sort((a, b) => (prefer.indexOf(a.lhp) + 1 || 1e9) - (prefer.indexOf(b.lhp) + 1 || 1e9));
    const main = radio.id + '|';
    const childKey = (radio.getAttribute('onclick') || '').match(/btnGetChildOfThis\(\s*['"]([^'"]+)/)?.[1] || radio.id;
    const child = doc.getElementById('tr-of-' + childKey);
    if (child) {
      const subs = rank(readClasses(child, null));
      if (!subs.length) return { err: 'không còn lớp con (thực hành) trống' };
      return { how: 'lớp con tr-of', plans: subs.slice(0, 3).map((r) => ({ hide: main + rid(r) + '|', with: r.lhp })) };
    }
    const loose = rank(readClasses(doc, null).filter((r) => isCompanionType(r.loai) && r.tr !== tr && !r.tr.parentElement.closest('[id^="tr-of-"]')));
    if (loose.length) {
      return { how: 'lớp thực hành cùng bảng', plans: [...loose.slice(0, 3).map((r) => ({ hide: main + rid(r) + '|', with: r.lhp })), { hide: main }] };
    }
    return { how: 'chỉ lớp chính', plans: [{ hide: main }] };
  }

  // URL y như btnRegist_Click của trang: Hide = id radio + "|" nối thẳng, RegistType = hình thức của bảng lớp đang mở (vd KH)
  async function sendRegister(hide, registType, acceptConflict = false, conflictId = '') {
    let t;
    try {
      t = await get(`/DangKyHocPhan/DangKy?Hide=${hide}&acceptConflict=${acceptConflict}` +
        `&classStudyUnitConflictId=${conflictId ?? ''}&RegistType=${registType ?? ''}`, { once: true, timeout: REGISTER_TIMEOUT_MS });
    } catch (e) { needDb = true; throw e; } // không rõ server đã xử lý chưa -> lượt sau đối chiếu DB trước khi gửi lại
    try { return interpretRegister(JSON.parse(t)); } catch { return { kind: 'error', msg: 'phản hồi lạ: ' + t.slice(0, 150) }; }
  }

  // Lớp đang có trong Kết quả đăng ký (đọc từ DB: /KetQuaDangKy/1), bỏ dòng "LHP hủy".
  // shortcut: nhận dòng hủy theo nền đỏ (theo chú thích "LHP hủy" của trang); nếu trang đánh dấu khác thì sửa regex này.
  // /0 = bản trên RAM (trang dùng bản này sau mỗi lần đăng ký thành công vì server tự nạp lại), /1 = đọc DB (nặng hơn, chỉ dùng khi cần).
  async function myClasses(db = false) {
    const html = await get('/DangKyHocPhan/KetQuaDangKy/' + (db ? 1 : 0));
    paintResults(html);
    const doc = toDoc(html);
    const codes = new Set();
    let text = '';
    for (const tr of doc.querySelectorAll('tbody tr')) {
      if (/background(-color)?\s*:\s*(red|#f00\b|#ff0000|rgb\(\s*255\s*,\s*0\s*,\s*0\s*\))/i.test(tr.getAttribute('style') || '')) continue;
      const s = rowCells(tr).join(' ').toUpperCase(); // ghép theo ô, để mã lớp có ranh giới từ
      text += s + '\n';
      for (const m of s.matchAll(new RegExp(LHP_RE.source, 'g'))) codes.add(m[0]);
    }
    return { codes, has: (c) => codes.has(c.toUpperCase()) || text.includes(c.toUpperCase()) };
  }
  // Cập nhật bảng "Kết quả đăng ký" của trang bằng HTML đã tải, bỏ <script> (không gọi hàm của trang: nếu server trả
  // trang chống tải, jQuery sẽ chạy window.open("/","_self") -> tab tải lại và script bị mất).
  function paintResults(html) {
    const box = document.getElementById('cnDanhSachLHPDaDangKy');
    if (!box) return;
    const doc = toDoc(html);
    doc.querySelectorAll('script').forEach((s) => s.remove());
    box.replaceChildren(...doc.body.firstChild.childNodes);
  }

  const setStatus = (t, s) => { t.status = s; render(); };
  const failed = new Map(); // học phần đã dừng hẳn -> lý do
  const tries = new Map();  // số lần thất bại không rõ nguyên nhân, theo lớp / học phần
  const warned = new Set(); // tránh báo lặp cùng một việc
  const bump = (k) => { const n = (tries.get(k) || 0) + 1; tries.set(k, n); return n; };
  function giveUp(t, reason) { failed.set(t, reason); setStatus(t, '✘ ' + reason); notify('fail', `${t.hp}: ${reason}`); }

  async function tryTarget(t, ids, mine) {
    const have = t.lhp.find((c) => mine.has(c));
    if (have) { log(`✔ Đã có lớp ${have}`); setStatus(t, '✔ ' + have); return true; }
    const other = [...mine.codes].find((c) => hpFromLhp(c) === t.hp);
    if (other) { giveUp(t, `bạn đã có lớp ${other} của học phần này, không đăng ký thêm`); return false; }

    const tried = [];
    const doc = await classListDoc(t.hp, ids, t.lhp, tried);
    if (!doc) {
      log(`"${t.hp}": không mở được bảng lớp chứa ${t.lhp.join(', ')}. Đã thử:\n  ` + (tried.join('\n  ') || 'không có ứng viên'));
      if (closedTypes.size) { waitN++; setStatus(t, `chưa thấy lớp — chờ hình thức ${[...closedTypes].join(', ')} mở cổng`); return false; }
      if (bump('hp:' + t.hp) >= MAX_UNKNOWN_FAILS) giveUp(t, `không tìm thấy lớp ${t.lhp.join(', ')} — kiểm tra lại mã lớp (lớp Ngoài kế hoạch: đợi trang có ô Ngoài kế hoạch rồi bấm Đăng ký lại)`);
      else setStatus(t, 'chưa thấy lớp, thử lại');
      return false;
    }
    // Chốt an toàn: đăng ký lớp khác của học phần đã có = server CHUYỂN lớp cũ sang lớp mới -> tuyệt đối không gửi.
    // So trên chính bảng lớp của học phần (kể cả lớp con), không dựa vào việc đoán mã HP từ mã lớp.
    const mineHere = readClasses(doc, null).find((r) => mine.codes.has(r.lhp));
    if (mineHere) { giveUp(t, `bạn đã có lớp ${mineHere.lhp} của học phần này — không đăng ký thêm (sẽ bị chuyển lớp)`); return false; }
    const found = readClasses(doc, t.lhp);
    // Lớp người dùng ghi thuộc loại đi kèm (vd Thực hành) chỉ dùng làm lớp kèm, trừ khi học phần chỉ có loại đó
    const mains = found.filter((c) => !isCompanionType(c.loai));
    const classes = (mains.length ? mains : found).filter((c) => !blocked.has(c.lhp));
    // Lớp dự phòng tự động: lớp chính khác CÙNG học phần (cùng bảng lớp này), theo thứ tự của trang. Chỉ dùng khi mọi lớp
    // người dùng ghi đã hết chỗ / trùng lịch (chốt an toàn ở trên đã loại học phần bạn đang có lớp).
    const alts = uiState.swap === false ? [] : readClasses(doc, null).filter((r) => !t.lhp.includes(r.lhp) && !blocked.has(r.lhp)
      && !isCompanionType(r.loai) && !r.tr.parentElement.closest('[id^="tr-of-"]'));
    if (!classes.length && !alts.length) { giveUp(t, `không còn lớp nào đăng ký được (${found.map((c) => c.lhp).join(', ')})`); return false; }

    // Lớp đã ghi trước; lớp dự phòng chỉ khi không lớp đã ghi nào đang chờ thử lại (lỗi chưa rõ)
    let full = 0, waiting = 0;
    for (const [i, c] of [...classes, ...alts].entries()) {
      const alt = i >= classes.length;
      if (alt && waiting) break;
      if (alt && !c.full) log(`${t.lhp.join(', ')} không đăng ký được (hết chỗ / trùng lịch) → đổi sang ${c.lhp} cùng học phần`);
      const r = await registerClass(t, doc, c);
      if (r === 'ok') return true;
      if (r === 'stop') return false;
      if (r === 'full') full++;
      else if (r === 'retry' && !alt) waiting++;
    }
    // Săn chỗ: mọi lớp có thể đăng ký đều đầy -> lượt sau (sau huntSec() giây) đọc lại bảng lớp, có chỗ là gửi ngay
    const hunted = [...classes, ...alts].filter((c) => !blocked.has(c.lhp)).map((c) => c.lhp);
    if (hunted.length && full >= hunted.length) {
      huntN++;
      setStatus(t, `đang săn chỗ ${hunted.join(', ')} — hỏi lại mỗi ${turbo ? huntSec() / 2 : huntSec()} giây`);
      if (!warned.has(t)) { warned.add(t); notify('fail', `${t.hp}: ${hunted.join(', ')} đã đầy — script đang săn chỗ, có chỗ là đăng ký ngay`); }
    }
    return false;
  }

  // Đăng ký 1 lớp trong bảng lớp đang mở. Trả về 'ok' | 'full' (đầy, săn tiếp) | 'conflict' (trùng lịch, đã bỏ lớp này)
  // | 'retry' (lỗi chưa rõ, lượt sau thử lại) | 'blocked' (bỏ lớp này) | 'stop' (dừng học phần trong lượt này)
  async function registerClass(t, doc, c) {
    if (c.full) {
      if (!warned.has('full:' + c.lhp)) { warned.add('full:' + c.lhp); log(`${c.lhp} đã đầy`); }
      return 'full';
    }
    const h = hidePlans(doc, c.tr, t.lhp);
    if (h.err) {
      log(`${c.lhp}: ${h.err}. HTML dòng:`, c.tr.outerHTML.slice(0, 600));
      if (/lớp con/.test(h.err)) return 'full';
      if (bump(c.lhp) >= MAX_UNKNOWN_FAILS) { blocked.add(c.lhp); notify('fail', `${c.lhp}: ${h.err} — bỏ qua lớp này`); return 'blocked'; }
      return 'retry';
    }
    setStatus(t, 'đang đăng ký ' + c.lhp);
    let res, hide;
    for (const [i, p] of h.plans.entries()) {
      hide = p.hide;
      log(`→ Đăng ký ${c.lhp}${p.with ? ' + ' + p.with : ''}`);
      res = await sendRegister(hide, doc.unit?.registType);
      // chỉ chuyển phương án khi server nói về lớp đi kèm; lỗi khác (đầy, hết hạn...) thì dừng ở lớp này
      if (res.kind !== 'fail' || !mentionsCompanion(res.msg) || i === h.plans.length - 1) break;
      log(`  server: ${res.msg} → thử phương án khác`);
      await pace(600);
    }
    if (res.kind === 'conflict') {
      log(`${c.lhp} trùng lịch: ${res.msg}`);
      if (!ALLOW_CONFLICT) { blocked.add(c.lhp); notify('fail', `${c.lhp} trùng lịch, đã bỏ qua lớp này: ${res.msg}`); return 'conflict'; }
      log('  ALLOW_CONFLICT = true → vẫn đăng ký');
      res = await sendRegister(hide, doc.unit?.registType, true, res.conflictId);
    }
    log(`  server: ${res.msg || res.kind}`);
    // Luôn đối chiếu Kết quả đăng ký: không phụ thuộc vào ý nghĩa chính xác của State/Obj
    if (res.kind === 'ok' || (await myClasses()).has(c.lhp)) {
      setStatus(t, '✔ ' + c.lhp);
      notify('ok', `Đã đăng ký ${c.lhp}`); fresh++;
      return 'ok';
    }
    if (res.kind === 'ok') log('  ⚠ server báo thành công nhưng Kết quả đăng ký chưa có lớp này');
    const why = classifyFail(res.msg);
    if (why === 'permanent') { giveUp(t, `${c.lhp}: ${res.msg}`); return 'stop'; }
    if (why === 'full') return 'full';
    if (why === 'transient') { setStatus(t, 'server bận, thử lại'); return 'stop'; }
    const n = bump(c.lhp);
    if (n >= MAX_UNKNOWN_FAILS) { blocked.add(c.lhp); notify('fail', `${c.lhp} thất bại ${n} lần (${res.msg || res.kind}) — bỏ qua lớp này`); return 'blocked'; }
    setStatus(t, `✘ ${c.lhp} (${n}/${MAX_UNKNOWN_FAILS}): ${res.msg || res.kind}`);
    return 'retry';
  }

  let fresh = 0; // số lớp vừa đăng ký được trong lượt này
  let waitN = 0;  // số học phần đang chờ hình thức chưa mở trong lượt này
  let huntN = 0;  // số học phần đang săn chỗ (mọi lớp đầy) trong lượt này
  // nhịp săn chỗ (giây) do người dùng chọn; tối thiểu 2s để không dội server
  const huntSec = () => Math.min(60, Math.max(2, Math.round(+uiState.huntSec) || 3));
  const pending = () => TARGETS.filter((t) => !done.has(t) && !failed.has(t));

  // Khóa chống chạy trùng ở nhiều tab (mỗi tab gửi request riêng -> gấp đôi tải, có thể đăng ký trùng)
  // Chủ khóa còn sống thì trả lời "pong" qua BroadcastChannel; khóa của bản đã chết (tab vừa tải lại) thì không ai trả lời
  // -> nhận khóa ngay, không phải đợi 60s. Tab nhân bản (Duplicate) vẫn bị chặn vì tab gốc còn trả lời.
  const LOCK = 'dkhp_lock', tabId = Math.random().toString(36).slice(2);
  const bc = (() => { try { return new BroadcastChannel('dkhp'); } catch { return null; } })();
  // looping: vòng đăng ký còn chạy (kể cả lúc đã bấm dừng nhưng request cuối chưa về) -> tab khác chưa được nhận khóa
  let looping = false, handedOff = false;
  if (bc) bc.onmessage = (e) => {
    if (e.data === 'ping' && looping) bc.postMessage('pong');
    if (e.data === 'takeover' && running) {
      running = false; handedOff = true; render();
      log('Tab mới đã vào được trang — chuyển lượt đăng ký sang tab đó, tab này dừng sau request đang dở');
    }
  };
  // Web lỗi kéo dài (chỉ bản Tampermonkey: tab mới tự có script): mở thêm 1 tab vào trang chủ. Tab mới tải được thì báo
  // "takeover" -> tab này dừng sau request đang dở, tab mới đợi khóa rồi chạy tiếp (đọc lại Kết quả DB trước, không đăng ký trùng).
  // Tab mới không tải nổi (không có script) -> không ai báo, tab này cứ tự thử lại như cũ. Tối đa 1 tab mới / phút;
  // tab do script mở mà bị tab mới hơn nhận lượt thì tự đóng -> không chồng tab (tab gốc của SV giữ nguyên).
  const TAKE = 'dkhp_takeover', NEWTAB_GAP_MS = 60000;
  function openFreshTab(why) {
    if (!GM?.open || !running || Date.now() - GM.get('dkhp_newtab_at', 0) < NEWTAB_GAP_MS) return;
    GM.set('dkhp_newtab_at', Date.now());
    passCred(cred);
    GM.set(TAKE, Date.now());
    try { GM.open(location.origin + '/', { active: true, insert: true, setParent: true }); } catch (e) { return log('Không mở được tab mới: ' + e.message); }
    log(`Web lỗi (${why}) — đã mở thêm tab mới; tab đó vào được trang thì chạy tiếp ở đó, tab này tự dừng`);
  }
  const holderAlive = () => new Promise((res) => {
    if (!bc) return res(false);
    const on = (e) => { if (e.data === 'pong') end(true); };
    const end = (v) => { bc.removeEventListener('message', on); clearTimeout(tm); res(v); };
    const tm = setTimeout(() => end(false), 700);
    bc.addEventListener('message', on);
    bc.postMessage('ping');
  });
  async function lockFree() {
    let l = null;
    try { l = JSON.parse(localStorage.getItem(LOCK) || 'null'); } catch {}
    if (!l || l.id === tabId || Date.now() - l.at > 60000) return true;
    return !(await holderAlive());
  }
  // RUN (sessionStorage: riêng từng tab, còn sau khi tải lại) = tab này đang giữa lượt đăng ký -> bản mới tự chạy tiếp
  const RUN = 'dkhp_run';
  const ss = (fn) => { try { return fn(sessionStorage); } catch { return null; } };
  const holdLock = () => {
    try { localStorage.setItem(LOCK, JSON.stringify({ id: tabId, at: Date.now() })); } catch {}
    ss((s) => s.setItem(RUN, String(Date.now())));
  };
  const dropLock = () => {
    try { if (JSON.parse(localStorage.getItem(LOCK) || 'null')?.id === tabId) localStorage.removeItem(LOCK); } catch {}
    ss((s) => s.removeItem(RUN));
  };

  async function start() {
    if (running || looping) return log('Đang chạy rồi');
    if (!TARGETS.length) return notify('fail', 'Danh sách trống — hãy thêm mã lớp trước');
    if (!(await lockFree())) return notify('fail', 'Script đang chạy ở một tab khác. Dừng tab đó (hoặc đợi 1 phút) rồi bấm lại.');
    if (running) return; // đã có lệnh chạy khác trong lúc chờ kiểm tra khóa
    if (onLoginPage && !cred) return notify('fail', 'Bạn đang ở trang đăng nhập: nhập tên đăng nhập + mật khẩu ở mục "Tài khoản" rồi bấm Đăng nhập');
    try { if (window.Notification?.permission === 'default') Notification.requestPermission(); } catch {}
    running = looping = true;
    [done, blocked, failed, tries, warned].forEach((s) => s.clear()); fresh = 0;
    resetOpen(); units.clear(); needDb = true;
    holdLock(); render();
    log('Bắt đầu.');
    let fatalStop = false;
    while (running && pending().length) {
      holdLock();
      try {
        if (listsStale) resetOpen();
        waitN = huntN = 0;
        const ids = await typeIds();
        if (!ids) { log('Chưa mở cổng đăng ký, chờ...'); pending().forEach((t) => setStatus(t, 'chờ mở cổng')); await sleep(WAIT_CLOSED_MS); continue; }
        const mine = await myClasses(needDb); // 1 lần cho cả lượt, không phải mỗi học phần 1 lần
        needDb = false;
        for (const t of pending()) {
          if (!running) break;
          holdLock();
          try {
            if (await tryTarget(t, ids, mine)) done.add(t);
          } catch (e) {
            if (e.message === 'GATE' || e.fatal) throw e;
            log(`${t.hp}: lỗi ${e.message}`); setStatus(t, 'lỗi, thử lại'); // lỗi 1 học phần không chặn các học phần khác
            if (needDb) break; // lệnh đăng ký chưa rõ kết quả / vừa đăng nhập lại: đọc lại Kết quả từ DB rồi mới làm tiếp
          }
          await cooldown();
        }
      } catch (e) {
        if (e.message === 'GATE') {
          log('Lớp chống tải chưa qua được, đợi 10 giây rồi thử lại');
          if (!warned.has('gate')) { warned.add('gate'); notify('fail', 'Bị lớp chống tải chặn — script vẫn tự thử lại. Nếu kéo dài, bấm F5 rồi dán lại script.'); }
          await sleep(10000); continue;
        }
        if (e.fatal) { notify('fail', e.message + '. Script đã dừng.'); fatalStop = true; break; }
        log('Lỗi:', e.message);
      }
      // mọi học phần còn lại đều đang chờ hình thức chưa mở -> giãn nhịp như lúc chờ mở cổng; chỉ còn săn chỗ -> theo nhịp săn
      const left = pending().length;
      if (running && left) await pace(waitN >= left ? WAIT_CLOSED_MS : huntN && huntN + waitN >= left ? huntSec() * 1000 : RETRY_MS);
    }
    const stoppedByUser = !running;
    running = looping = false; dropLock(); render();
    if (handedOff && takeover) setTimeout(() => window.close(), 3000); // shortcut: chỉ đóng được khi có @grant window.close (bản Tampermonkey)
    log('Tổng kết:\n' + TARGETS.map((t) => `${done.has(t) ? '✔' : '✘'} ${t.hp}: ${failed.get(t) || t.status || ''}`).join('\n'));
    if (stoppedByUser || fatalStop) return; // dừng vì lỗi đã báo lý do; không báo thêm "thành công 0/9" gây hiểu nhầm
    const bad = TARGETS.filter((t) => !done.has(t));
    notify(bad.length ? 'fail' : 'ok', `Kết thúc: thành công ${done.size}/${TARGETS.length} học phần.` +
      (bad.length ? ` Chưa đăng ký được: ${bad.map((t) => t.hp).join(', ')} (xem lý do trong bảng).` : ''));
    if (uiState.autoSlip && fresh && !killed) await exportSlip(); // chỉ khi lượt này có lớp mới: tránh tải phiếu trùng
  }

  // Xuất phiếu đăng ký = link "Xuất phiếu đăng ký" của trang (GET /DangKyHocPhan/InKetQuaDangKy), tải qua get() để
  // tự qua lớp chống tải / tự đăng nhập lại, rồi lưu file về máy (thư mục Tải xuống).
  async function exportSlip() {
    try {
      log('Đang tải phiếu đăng ký...');
      const { r, b } = await get('/DangKyHocPhan/InKetQuaDangKy', { raw: true, timeout: REGISTER_TIMEOUT_MS });
      if (r.redirected && !/InKetQuaDangKy/i.test(r.url)) throw new Error('server không trả phiếu, chuyển về ' + new URL(r.url).pathname);
      if (!b.size) throw new Error('file rỗng');
      const sniffed = sniffType(new Uint8Array(await b.slice(0, 16).arrayBuffer()));
      const file = sniffed && b.type !== sniffed[1] ? new Blob([b], { type: sniffed[1] }) : b;
      const name = slipName(r.headers.get('content-disposition'), b.type, new Date().toISOString().slice(0, 10), sniffed);
      log(`Phiếu: ${b.size} byte, loại ${b.type || '(server không ghi)'}${sniffed ? ', nội dung thật: ' + sniffed[0] : ''}`);
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: name });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      notify('ok', `Đã xuất phiếu đăng ký: ${name} (xem thư mục Tải xuống)`);
    } catch (e) { notify('fail', 'Không xuất được phiếu đăng ký: ' + e.message); }
  }
  const stop = () => { if (running) { running = false; log('Đã dừng'); } dropLock(); render(); };

  async function scan() {
    try {
      const ids = await typeIds();
      if (!ids) return log('Chưa mở cổng đăng ký');
      log('Loại đăng ký:', ids);
      // Báo cáo cấu trúc thật để kiểm chứng lần đầu cổng mở (id học phần, radio, lớp đi kèm, Hide dự kiến)
      const report = [`DKHP báo cáo ${new Date().toLocaleString()} — loại đăng ký: ${ids.join(', ')}`];
      for (const t of TARGETS) {
        const tried = [];
        const doc = await classListDoc(t.hp, ids, t.lhp, tried);
        report.push(`\n[${t.hp}] cần: ${t.lhp.join(', ')}`, ...tried.map((x) => '  thử ' + x));
        if (!doc) { log(t.hp, '→ không mở được bảng lớp chứa lớp cần'); continue; }
        const radios = [...doc.querySelectorAll('input[type=radio]')];
        report.push(`  bảng lớp: ${radios.length} radio, name: ${[...new Set(radios.map((r) => r.name))].join(',') || '(trống)'}, ` +
          `dòng tr-of: ${doc.querySelectorAll('[id^="tr-of-"]').length}, loại: ${[...new Set(readClasses(doc, null).map((r) => r.loai))].join(', ')}`);
        for (const r of readClasses(doc, t.lhp)) {
          const h = hidePlans(doc, r.tr, t.lhp);
          const plan = h.err ? '⚠ ' + h.err : `${h.how}: ` + h.plans.map((p) => 'Hide=' + p.hide).join(' hoặc ');
          log(` ${r.lhp} [${r.loai || '?'}]${r.full ? ' (đầy)' : ''} ${plan}`);
          report.push(`  ${r.lhp} [${r.loai}]${r.full ? ' (đầy)' : ''} ${plan}`, `    ô: ${rowCells(r.tr).join(' | ')}`, `    html: ${r.tr.outerHTML.replace(/\s+/g, ' ').slice(0, 400)}`);
        }
        await sleep(800);
      }
      const text = report.join('\n');
      W.DKHP.report = text;
      console.log(text);
      try { await navigator.clipboard.writeText(text); log('Đã sao chép báo cáo vào clipboard — dán gửi người phát triển nếu có lỗi.'); }
      catch { log('Báo cáo đã in ở Console (gõ DKHP.report để xem lại).'); }
    } catch (e) { log(e.message === 'GATE' ? 'Lớp chống tải chưa qua được, thử lại sau ít giây.' : 'Lỗi: ' + e.message); }
  }

  // Tìm mọi lớp của 1 học phần để người dùng chọn
  async function browse(hp) {
    try {
      const ids = await typeIds();
      if (!ids) return log('Chưa mở cổng đăng ký — chưa tìm lớp được, hãy nhập mã lớp trực tiếp'), [];
      const doc = await classListDoc(hp, ids, null);
      if (!doc) return log(`Không tìm thấy lớp nào của học phần "${hp}"`), [];
      return readClasses(doc, null).map((r) => ({ lhp: r.lhp, full: r.full, info: rowCells(r.tr).filter(Boolean).join(' | ') }));
    } catch (e) { log('Lỗi: ' + e.message); return []; }
  }

  function addClass(code, hpHint) {
    const lhp = String(code).trim().toUpperCase();
    if (!lhp) return false;
    const hp = hpFromLhp(lhp) || String(hpHint || '').trim().toUpperCase();
    if (!hp) { log(`"${lhp}" không đúng dạng mã lớp (vd 261FIN17A03) — hãy nhập thêm mã HP`); return false; }
    let t = TARGETS.find((x) => x.hp === hp);
    if (!t) TARGETS.push((t = { hp, lhp: [] }));
    if (!t.lhp.includes(lhp)) t.lhp.push(lhp);
    done.delete(t); save(); render();
    return true;
  }
  async function importCsv(file) {
    if (!file) return;
    if (running) return log('Đang chạy — bấm Dừng trước khi nhập file');
    try {
      const { rows, skipped } = parseCsvTargets(await file.text());
      const ok = rows.filter((r) => addClass(r.lhp, r.hp)).length;
      log(`Nhập "${file.name}": thêm ${ok}/${rows.length} lớp` + (skipped.length ? `, bỏ qua dòng ${skipped.join(', ')}` : ''));
    } catch (e) { log('Không đọc được file: ' + e.message); }
  }
  function clearAll() {
    if (running) return log('Đang chạy — bấm Dừng trước');
    TARGETS.splice(0); done.clear(); save(); render(); log('Đã xóa danh sách');
  }
  function removeClass(t, lhp) {
    t.lhp = t.lhp.filter((c) => c !== lhp);
    if (!t.lhp.length) TARGETS.splice(TARGETS.indexOf(t), 1);
    save(); render();
  }
  function moveUp(t) {
    const i = TARGETS.indexOf(t);
    if (i > 0) { TARGETS.splice(i, 1); TARGETS.splice(i - 1, 0, t); save(); render(); }
  }

  // ---------------- giao diện (shadow DOM để không đụng CSS của trang) ----------------
  const host = document.createElement('div');
  host.id = 'dkhp-host';
  document.body.appendChild(host);
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `
<style>
  :host { all: initial; }
  * { box-sizing: border-box; font: 13px/1.4 system-ui, -apple-system, "Segoe UI", sans-serif; }
  .fab { position: fixed; right: 16px; bottom: 60px; z-index: 2147483647; background: #0A314F; color: #fff; border: 0;
         border-radius: 22px; padding: 10px 16px; font-weight: 600; cursor: pointer; box-shadow: 0 4px 14px rgba(0,0,0,.25); }
  .panel { position: fixed; right: 16px; bottom: 108px; z-index: 2147483647; width: min(380px, calc(100vw - 32px));
           max-height: calc(100vh - 140px); display: flex; flex-direction: column; background: #fff; color: #1d2733;
           border-radius: 10px; box-shadow: 0 8px 30px rgba(0,0,0,.25); overflow: hidden; }
  .panel[hidden] { display: none; }
  header { background: #0A314F; color: #fff; padding: 10px 12px; display: flex; justify-content: space-between; align-items: center; font-weight: 600; }
  header { cursor: move; user-select: none; touch-action: none; }
  header .hbtn { display: flex; gap: 4px; }
  header button { background: rgba(255,255,255,.1); border: 1px solid rgba(255,255,255,.3); color: #fff; font-size: 12px; font-weight: 600;
                  cursor: pointer; height: 26px; padding: 0 8px; border-radius: 6px; white-space: nowrap; }
  header button:hover, header button:focus-visible { background: rgba(255,255,255,.25); outline: none; }
  header button.kill { background: #b3261e; border-color: #b3261e; }
  header button.kill:hover, header button.kill:focus-visible { background: #d2382f; }
  .panel.min .body { display: none; }
  .panel.dragging { opacity: .92; box-shadow: 0 12px 40px rgba(0,0,0,.35); }
  .body { padding: 10px 12px; overflow: auto; display: flex; flex-direction: column; gap: 8px; }
  .row { display: flex; gap: 6px; }
  input { flex: 1; min-width: 0; padding: 7px 8px; border: 1px solid #c5ced8; border-radius: 6px; text-transform: uppercase; }
  input:focus { outline: 2px solid #2b7bd6; outline-offset: -1px; }
  input.plain { text-transform: none; }
  .acc { border: 1px solid #e1e6eb; border-radius: 8px; padding: 6px 8px; display: flex; flex-direction: column; gap: 6px; }
  .acc[open] > :not(summary) { margin-top: 6px; }
  .acc summary { cursor: pointer; font-weight: 600; color: #50606f; }
  .accst { font-weight: 400; }
  .accst.need { color: #b3261e; font-weight: 600; }
  .hint { color: #7a8794; font-size: 12px; }
  .chk { display: flex; align-items: center; gap: 6px; cursor: pointer; font-size: 12px; color: #33414e; }
  .chk[hidden] { display: none; }
  .chk input { flex: none; width: 16px; height: 16px; margin: 0; }
  .chk input.num { width: 56px; height: auto; padding: 3px 6px; }
  .grow { flex: 1; }
  button.b { padding: 7px 10px; border: 1px solid #c5ced8; background: #f4f7fa; border-radius: 6px; cursor: pointer; white-space: nowrap; }
  button.b:hover { background: #e6edf4; }
  .file { flex: 1; text-align: center; padding: 7px 10px; border: 1px dashed #8fa1b3; background: #f4f7fa; border-radius: 6px; cursor: pointer; }
  .file:hover, .file:focus { background: #e6edf4; outline: none; }
  .drop { outline: 2px dashed #2b7bd6; outline-offset: -4px; }
  button.go { background: #0a7d4d; border-color: #0a7d4d; color: #fff; font-weight: 600; flex: 1; }
  button.go:disabled { opacity: .5; cursor: default; }
  button.stop { background: #b3261e; border-color: #b3261e; color: #fff; }
  .label { font-weight: 600; color: #50606f; font-size: 12px; text-transform: uppercase; letter-spacing: .03em; }
  .empty { color: #7a8794; font-style: italic; }
  #list { display: flex; flex-direction: column; gap: 6px; max-height: 28vh; overflow: auto; flex-shrink: 0; }
  .item { border: 1px solid #e1e6eb; border-radius: 8px; padding: 6px 8px; }
  .item .top { display: flex; align-items: center; gap: 6px; }
  .item .hp { font-weight: 700; }
  .item .st { flex: 1; color: #50606f; font-size: 12px; text-align: right; }
  .chips { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px; }
  .chip { background: #eef3f8; border-radius: 12px; padding: 2px 4px 2px 8px; display: inline-flex; align-items: center; gap: 2px; }
  .x { background: none; border: 0; cursor: pointer; color: #7a8794; padding: 0 4px; font-size: 13px; }
  .x:hover { color: #b3261e; }
  .res { display: flex; flex-direction: column; gap: 4px; max-height: 160px; overflow: auto; }
  .res button { text-align: left; border: 1px solid #e1e6eb; background: #fff; border-radius: 6px; padding: 5px 7px; cursor: pointer; }
  .res button:hover { background: #eef3f8; }
  .res .full { color: #b3261e; }
  .alerts { border-radius: 8px; padding: 8px 10px; display: flex; flex-direction: column; gap: 4px; }
  .alerts[hidden] { display: none; }
  .alerts.fail { background: #fdecea; border: 1px solid #f1aeb5; color: #7a1c14; }
  .alerts.ok { background: #e7f6ee; border: 1px solid #9fd8b8; color: #0b5132; }
  .alerts .a-head { display: flex; justify-content: space-between; align-items: center; font-weight: 700; }
  .alerts .a-line { font-size: 12px; }
  .alerts .a-line.fail::before { content: "⚠ "; }
  .alerts .a-line.ok::before { content: "✔ "; }
  .log { background: #0f1720; color: #b7f5c9; font: 11px/1.45 ui-monospace, Consolas, monospace; border-radius: 6px; padding: 6px 8px;
         height: 130px; overflow: auto; white-space: pre-wrap; word-break: break-word; }
</style>
<button class="fab" id="fab" aria-expanded="false" aria-controls="panel">DKHP</button>
<section class="panel" id="panel" hidden role="dialog" aria-label="Đăng ký học phần tự động">
  <header id="bar" title="Kéo để di chuyển">
    <span>DKHP Auto</span>
    <span class="hbtn">
      <button id="min" title="Chỉ giữ thanh tiêu đề">– Thu nhỏ</button>
      <button id="close" title="Ẩn bảng, bấm nút DKHP để hiện lại. Script vẫn chạy.">Ẩn</button>
      <button id="kill" class="kill" title="Dừng mọi việc và gỡ script khỏi trang. Danh sách lớp vẫn được lưu.">⏻ Tắt</button>
    </span>
  </header>
  <div class="body">
    <div class="alerts" id="alerts" hidden role="alert"></div>
    <details class="acc" id="acc">
      <summary>Tài khoản <span id="accst" class="accst"></span></summary>
      <div class="hint" id="acchint">Để script tự đăng nhập lại khi mất phiên / web sập rồi sống lại.</div>
      <div class="row">
        <input class="plain" id="user" placeholder="Tên đăng nhập" aria-label="Tên đăng nhập" autocomplete="username">
        <input class="plain" id="pass" type="password" placeholder="Mật khẩu" aria-label="Mật khẩu" autocomplete="current-password">
      </div>
      <div class="row">
        <button class="b" id="login">Đăng nhập</button>
        <button class="b" id="forget">Xóa tài khoản</button>
      </div>
      <label class="chk" id="rememberRow" hidden><input type="checkbox" id="remember"> Ghi nhớ trên máy này để tự đăng nhập cả sau khi tải lại trang (không dùng trên máy chung)</label>
      <div class="hint" id="acchint2">Chỉ giữ trong bộ nhớ của tab này, không lưu vào máy; tải lại trang hoặc bấm Tắt là mất.</div>
    </details>
    <div class="label">Thêm lớp</div>
    <div class="row">
      <input id="lhp" placeholder="Mã LHP, vd 261FIN17A03" aria-label="Mã lớp học phần">
      <button class="b" id="add">Thêm</button>
    </div>
    <div class="row">
      <input id="hp" placeholder="Mã HP, vd FIN17" aria-label="Mã học phần">
      <button class="b" id="find">Tìm lớp</button>
    </div>
    <div class="row">
      <label class="b file" tabindex="0">Nhập từ file CSV<input type="file" id="csv" accept=".csv,.txt,text/csv,text/plain" hidden></label>
      <button class="b" id="clear">Xóa hết</button>
    </div>
    <div class="res" id="res"></div>
    <div class="label">Danh sách đăng ký (trên xuống = ưu tiên)</div>
    <div id="list"></div>
    <div class="row">
      <button class="b go" id="go">▶ Đăng ký</button>
      <button class="b stop" id="stop">■ Dừng</button>
      <button class="b" id="scan">Xem thử</button>
    </div>
    <label class="chk"><input type="checkbox" id="swap"> Lớp đã chọn đầy → tự đổi sang lớp khác cùng học phần</label>
    <label class="chk">Lớp đầy thì săn chỗ: hỏi lại mỗi <input type="number" id="hunt" class="num" min="2" max="60" step="1" aria-label="Số giây giữa 2 lần hỏi lại"> giây</label>
    <label class="chk"><input type="checkbox" id="turbo"> ⚡ Turbo: đăng ký nhanh gấp 2 (nghỉ giữa các lần gửi còn một nửa)</label>
    <div class="row">
      <label class="chk grow"><input type="checkbox" id="autoslip"> Tự xuất phiếu đăng ký khi chạy xong</label>
      <button class="b" id="slip">Xuất phiếu</button>
    </div>
    <div class="log" id="log" aria-live="polite"></div>
  </div>
</section>`;
  const $$ = (id) => root.getElementById(id);
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

  function render() {
    const list = $$('list');
    if (!list) return;
    list.replaceChildren(...(TARGETS.length ? TARGETS.map((t, i) => {
      const up = el('button', { className: 'x', textContent: '↑', title: 'Ưu tiên lên', disabled: i === 0, onclick: () => moveUp(t) });
      const chips = t.lhp.map((c, j) => el('span', { className: 'chip' }, `${j + 1}. ${c}`,
        el('button', { className: 'x', textContent: '✕', title: 'Xóa ' + c, onclick: () => removeClass(t, c) })));
      return el('div', { className: 'item' },
        el('div', { className: 'top' }, el('span', { className: 'hp', textContent: t.hp }), el('span', { className: 'st', textContent: t.status || '' }), up),
        el('div', { className: 'chips' }, ...chips));
    }) : [el('div', { className: 'empty', textContent: 'Chưa có lớp nào' })]));
    $$('go').disabled = running;
    $$('go').textContent = running ? 'Đang chạy...' : '▶ Đăng ký';
  }
  function renderLog() {
    const box = $$('log');
    if (!box) return;
    box.textContent = logLines.join('\n');
    box.scrollTop = box.scrollHeight;
  }

  // Báo ngay cho người dùng: banner trong bảng (tự mở bảng), tiêu đề tab, thông báo trình duyệt, tiếng bíp
  const origTitle = document.title;
  const alerts = [];
  function notify(kind, msg) {
    log((kind === 'ok' ? '✔ ' : '⚠ ') + msg);
    if (killed) return; // đã Tắt: yêu cầu đang gửi dở vẫn có thể trả kết quả — chỉ ghi Console, không đụng tiêu đề/thông báo
    alerts.push({ kind, msg: `${new Date().toLocaleTimeString()} ${msg}` });
    if (alerts.length > 6) alerts.shift();
    renderAlerts();
    toggle(true);
    if (uiState.min) setMin(false); // có thông báo thì mở rộng bảng để thấy ngay
    document.title = (alerts.some((a) => a.kind === 'fail') ? '⚠ ' : '✔ ') + 'DKHP — ' + origTitle;
    try { if (window.Notification?.permission === 'granted') new Notification('DKHP Auto', { body: msg }); } catch {}
    beep(kind === 'ok' ? 880 : 330);
  }
  function renderAlerts() {
    const box = $$('alerts');
    if (!box) return;
    box.hidden = !alerts.length;
    box.className = 'alerts ' + (alerts.some((a) => a.kind === 'fail') ? 'fail' : 'ok');
    const clear = el('button', { className: 'x', textContent: 'Đã xem ✕', onclick: () => { alerts.splice(0); document.title = origTitle; renderAlerts(); } });
    box.replaceChildren(el('div', { className: 'a-head' }, el('span', { textContent: 'Thông báo' }), clear),
      ...alerts.map((a) => el('div', { className: 'a-line ' + a.kind, textContent: a.msg })));
  }
  function beep(freq) {
    try {
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain();
      o.frequency.value = freq; g.gain.value = 0.08;
      o.connect(g); g.connect(ac.destination);
      o.onended = () => ac.close();
      o.start(); o.stop(ac.currentTime + 0.25);
    } catch {}
  }

  const toggle = (open) => {
    $$('panel').hidden = !open;
    $$('fab').setAttribute('aria-expanded', String(open));
    if (open) { placePanel(); if (!uiState.min) $$('lhp').focus(); }
  };
  $$('fab').onclick = () => toggle($$('panel').hidden);
  $$('close').onclick = () => toggle(false);

  // ---- Cửa sổ: kéo thả, thu nhỏ, phím tắt; nhớ vị trí + trạng thái giữa các lần dán ----
  const UI_KEY = 'dkhp_ui';
  const uiState = (() => { try { return JSON.parse(localStorage.getItem(UI_KEY)) || {}; } catch { return {}; } })();
  const saveUi = () => { try { localStorage.setItem(UI_KEY, JSON.stringify(uiState)); } catch {} };
  const panelEl = $$('panel'), bar = $$('bar');
  // Giữ bảng trong màn hình (luôn thấy được thanh tiêu đề để kéo lại)
  function placePanel() {
    if (uiState.x == null || panelEl.hidden) return;
    const w = panelEl.offsetWidth;
    uiState.x = Math.min(Math.max(0, uiState.x), Math.max(0, innerWidth - w));
    uiState.y = Math.min(Math.max(0, uiState.y), Math.max(0, innerHeight - bar.offsetHeight));
    Object.assign(panelEl.style, { left: uiState.x + 'px', top: uiState.y + 'px', right: 'auto', bottom: 'auto', maxHeight: `calc(100vh - ${uiState.y + 16}px)` });
  }
  function setMin(m) {
    uiState.min = m;
    panelEl.classList.toggle('min', m);
    $$('min').textContent = m ? '▢ Mở rộng' : '– Thu nhỏ';
    $$('min').title = m ? 'Hiện lại toàn bộ bảng' : 'Chỉ giữ thanh tiêu đề';
    saveUi();
  }
  bar.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('button')) return;
    const r = panelEl.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    bar.setPointerCapture(e.pointerId);
    panelEl.classList.add('dragging');
    const move = (ev) => { uiState.x = ev.clientX - dx; uiState.y = ev.clientY - dy; placePanel(); };
    const up = () => {
      panelEl.classList.remove('dragging');
      bar.removeEventListener('pointermove', move); bar.removeEventListener('pointerup', up); bar.removeEventListener('pointercancel', up);
      saveUi();
    };
    bar.addEventListener('pointermove', move); bar.addEventListener('pointerup', up); bar.addEventListener('pointercancel', up);
  });
  $$('min').onclick = () => setMin(!uiState.min);
  window.addEventListener('resize', placePanel);
  const addFromInput = () => {
    String($$('lhp').value).split(/[\s,;]+/).filter(Boolean).forEach((c) => addClass(c, $$('hp').value));
    $$('lhp').value = '';
  };
  $$('add').onclick = addFromInput;
  $$('lhp').onkeydown = (e) => { if (e.key === 'Enter') addFromInput(); };
  const findFromInput = async () => {
    const hp = String($$('hp').value).trim().toUpperCase();
    if (!hp) return log('Nhập mã HP để tìm lớp');
    $$('res').replaceChildren(el('div', { className: 'empty', textContent: 'Đang tìm...' }));
    const rows = await browse(hp);
    $$('res').replaceChildren(...(rows.length ? rows.map((r) => el('button', {
      className: r.full ? 'full' : '', title: r.info, textContent: `+ ${r.lhp}${r.full ? ' (đầy)' : ''} — ${r.info}`,
      onclick: () => addClass(r.lhp, hp),
    })) : [el('div', { className: 'empty', textContent: 'Không có lớp để chọn' })]));
  };
  $$('find').onclick = findFromInput;
  $$('hp').onkeydown = (e) => { if (e.key === 'Enter') findFromInput(); };
  $$('csv').onchange = (e) => { importCsv(e.target.files[0]); e.target.value = ''; };
  root.querySelector('.file').onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $$('csv').click(); } };
  // Kéo thả file CSV vào panel
  const panel = $$('panel');
  panel.ondragover = (e) => { e.preventDefault(); panel.classList.add('drop'); };
  panel.ondragleave = () => panel.classList.remove('drop');
  panel.ondrop = (e) => { e.preventDefault(); panel.classList.remove('drop'); importCsv(e.dataTransfer.files[0]); };
  $$('clear').onclick = clearAll;
  $$('go').onclick = () => start();
  $$('stop').onclick = stop;
  $$('scan').onclick = () => scan();

  // ---- Tài khoản: bắt buộc khi dán ở trang đăng nhập, không bắt buộc ở trang đăng ký (dùng để tự đăng nhập lại) ----
  const onLoginPage = isLoginPage(document.documentElement.outerHTML);
  const HOP = 'dkhp_cred_hop';
  const takeAt = GM?.get(TAKE, 0) || 0; // tab này được mở vì web lỗi ở tab cũ (đọc 1 lần rồi xóa)
  if (takeAt) GM.del(TAKE);
  const takeover = Date.now() - takeAt < 120000;
  function renderAcc() {
    const st = $$('accst');
    if (!st) return;
    st.textContent = cred ? `✔ ${cred.u}` : onLoginPage ? '— bắt buộc' : '(không bắt buộc)';
    st.className = 'accst' + (!cred && onLoginPage ? ' need' : '');
  }
  async function doLogin() {
    const u = $$('user').value.trim(), p = $$('pass').value;
    if (!u || !p) return log('Nhập đủ tên đăng nhập và mật khẩu');
    cred = { u, p };
    $$('pass').value = '';
    renderAcc();
    const keep = () => { if (GM) { if ($$('remember').checked) GM.set('dkhp_cred', cred); else GM.del('dkhp_cred'); } };
    if (running) { keep(); return log('Đã ghi nhớ tài khoản — sẽ dùng khi mất phiên'); } // đang chạy: không chen request đăng nhập vào giữa lượt
    $$('login').disabled = true;
    try {
      await login(); keep();
      if (onLoginPage) return enterSite(); // đăng nhập ở trang /Login: vào luôn trang đăng ký như bấm nút của trang
      notify('ok', 'Đăng nhập thành công — script sẽ tự đăng nhập lại nếu mất phiên'); $$('acc').open = false;
    } catch (e) { notify('fail', e.message); }
    finally { $$('login').disabled = false; renderAcc(); }
  }
  $$('login').onclick = doLogin;
  $$('pass').onkeydown = (e) => { if (e.key === 'Enter') doLogin(); };
  $$('forget').onclick = () => {
    cred = null; if (GM) GM.del('dkhp_cred');
    $$('user').value = $$('pass').value = ''; $$('remember').checked = false;
    renderAcc(); log('Đã xóa tài khoản khỏi bộ nhớ' + (GM ? ' và khỏi máy' : ''));
  };
  // Chỉ bản Tampermonkey mới có kho riêng (trang trường không đọc được) để ghi nhớ mật khẩu khi SV chọn
  if (GM) {
    $$('rememberRow').hidden = false;
    $$('acchint2').textContent = 'Mặc định chỉ giữ trong bộ nhớ tab. Tích ô trên thì lưu trong kho riêng của Tampermonkey; bấm Xóa tài khoản để xóa.';
    const saved = GM.get('dkhp_cred', null);
    if (saved?.u && saved?.p) { cred = saved; $$('user').value = saved.u; $$('remember').checked = true; }
    // Tài khoản chuyển từ trang đăng nhập / tab cũ sang (đọc 1 lần rồi xóa). Vẫn ở trang đăng nhập = đăng nhập sai -> bỏ
    // (trừ tab mở thay tab cũ: tab mới rơi vào trang đăng nhập vì mất phiên, script tự đăng nhập lại bằng tài khoản này).
    const hop = GM.get(HOP, null);
    GM.del(HOP);
    if (hop?.u && hop?.p && Date.now() - hop.at < 120000 && (!onLoginPage || takeover)) {
      cred = { u: hop.u, p: hop.p }; $$('user').value = hop.u;
      log('Đã nhận tài khoản ' + hop.u + ' từ lần đăng nhập vừa rồi — script sẽ tự đăng nhập lại nếu mất phiên');
    }
  }
  // Sang trang khác thì bản Tampermonkey mất bộ nhớ: gửi tài khoản qua kho GM (trang web không đọc được), trang sau đọc 1 lần
  function passCred(c) {
    if (!GM || !c) return;
    if (GM.get('dkhp_cred', null)) GM.set('dkhp_cred', c); // đang bật Ghi nhớ -> cập nhật mật khẩu mới
    GM.set(HOP, { u: c.u, p: c.p, at: Date.now() });
  }
  function enterSite() {
    if (!GM) { // bản Console: chuyển trang là mất script -> ở lại, script vẫn làm việc ngầm được
      notify('ok', 'Đăng nhập thành công. Bản Console không tự chuyển trang (chuyển trang là mất script) — bấm Đăng ký ngay tại đây được; muốn xem trang đăng ký thì mở trang chủ rồi dán lại script.');
      return;
    }
    passCred(cred);
    log('Đăng nhập thành công — đang mở trang đăng ký...');
    location.assign('/');
  }
  // SV đăng nhập bằng form của chính trang /Login: bản Tampermonkey nhớ tài khoản đó cho trang kế tiếp
  const onSiteLogin = (e) => {
    const f = e.target;
    const u = f?.querySelector?.('[name=username]')?.value?.trim(), p = f?.querySelector?.('[name=password]')?.value;
    if (u && p) { cred = { u, p }; passCred(cred); }
  };
  if (onLoginPage && GM) document.addEventListener('submit', onSiteLogin, true);
  $$('swap').checked = uiState.swap !== false;
  $$('swap').onchange = (e) => { uiState.swap = e.target.checked; saveUi(); };
  $$('hunt').value = huntSec();
  $$('hunt').onchange = (e) => { uiState.huntSec = e.target.value; e.target.value = huntSec(); saveUi(); };
  $$('turbo').checked = turbo = !!uiState.turbo;
  $$('turbo').onchange = (e) => { uiState.turbo = turbo = e.target.checked; saveUi(); log(turbo ? '⚡ Bật Turbo: nhanh gấp 2' : 'Tắt Turbo'); };
  $$('autoslip').checked = !!uiState.autoSlip;
  $$('autoslip').onchange = (e) => { uiState.autoSlip = e.target.checked; saveUi(); };
  $$('slip').onclick = async () => { $$('slip').disabled = true; try { await exportSlip(); } finally { $$('slip').disabled = false; } };
  if (onLoginPage) {
    $$('acc').open = true;
    $$('acchint').textContent = 'Bạn đang ở trang đăng nhập: nhập tài khoản rồi bấm Đăng nhập. Trang vẫn hiện ô đăng nhập — không sao, script làm việc ngầm.';
  }
  renderAcc();
  // giữ khóa tab trong lúc chờ yêu cầu lâu (lệnh đăng ký có thể mất tới REGISTER_TIMEOUT_MS)
  const lockTimer = setInterval(() => { if (looping) holdLock(); }, 15000); // looping: cả lúc đã dừng mà request cuối chưa về

  // Tắt hẳn: chặn mọi request kế tiếp, nhả khóa tab, gỡ giao diện. Danh sách lớp trong localStorage giữ nguyên.
  // Đang chạy mà lỡ F5 / đóng tab / bấm link khác: trình duyệt hỏi "Rời khỏi trang?" trước
  const onLeave = (e) => { if (running) { e.preventDefault(); e.returnValue = ''; } };
  window.addEventListener('beforeunload', onLeave);

  // Tắt hẳn: chặn mọi request kế tiếp, nhả khóa tab, gỡ giao diện. Danh sách lớp trong localStorage giữ nguyên.
  const destroy = () => {
    killed = true; running = false; cred = null; clearInterval(lockTimer); dropLock(); document.title = origTitle; host.remove();
    window.removeEventListener('resize', placePanel);
    window.removeEventListener('beforeunload', onLeave);
    document.removeEventListener('dkhp:destroy', destroy);
    document.removeEventListener('submit', onSiteLogin, true);
    try { bc?.close(); } catch {}
    try { timerWorker?.terminate(); } catch {}
    if (W.DKHP?.destroy === destroy) delete W.DKHP;
  };
  document.addEventListener('dkhp:destroy', destroy);
  $$('kill').onclick = () => { destroy(); console.log('%c[DKHP]', 'color:#0a7;font-weight:bold', 'Đã tắt hẳn script. Dán lại script để mở lại.'); };

  render();
  W.DKHP = { start, stop, scan, exportSlip, TARGETS, add: addClass, destroy };
  setMin(!!uiState.min);
  toggle(true);
  log('Sẵn sàng. Nhập mã lớp rồi bấm "Đăng ký". Kéo thanh tiêu đề để di chuyển; nút Thu nhỏ / Ẩn / Tắt ở góc phải.');
  // Tab vừa tải lại giữa lượt đăng ký (cờ RUN còn mới) -> tự chạy tiếp; bản Tampermonkey tự chạy nên không cần dán lại
  const runAt = +ss((s) => s.getItem(RUN)) || 0;
  if (takeover) {
    log('Tab này được mở vì web lỗi ở tab cũ — nhận lượt đăng ký...');
    bc?.postMessage('takeover');
    (async () => { // đợi tab cũ xong request đang dở (lệnh đăng ký có thể tới REGISTER_TIMEOUT_MS) rồi mới chạy
      for (let i = 0; i < 120 && !killed; i++) { if (await lockFree()) return start(); await sleep(1000); }
      if (!killed) log('Tab cũ vẫn đang chạy — tab này không chạy để tránh đăng ký trùng');
    })();
  } else if (runAt && Date.now() - runAt < 30 * 60000) {
    log('Trang vừa tải lại giữa lượt đăng ký — tự chạy tiếp...');
    setTimeout(() => { if (!killed) start(); }, 1500);
  }
})();
