// Giả lập server regist.hvnh.edu.vn ở trạng thái CỔNG MỞ, dựng từ HTML thật đã crawl (tpl).
// Thay window.fetch trong tab: mọi request cùng origin đều do mock trả lời, request lạ bị ghi vào violations.
// Dùng bởi sim/run-sim.py. Không gửi gì lên server thật.
window.__installMock = (tpl) => {
  const realFetch = window.__realFetch || (window.__realFetch = window.fetch.bind(window));
  const S = (window.__sim = { reqs: [], violations: [], closedPolls: 2, gateOnce: true, registered: [], lastList: '', is63Busy: true,
    err503: 1, engLoads: 0,
    // tình huống mới: tài khoản thật của mock, mất phiên sau N request, web sập (502) liên tiếp, 1 request treo,
    // lệnh đăng ký ENG03 được server xử lý nhưng trả 502 (không được gửi lại mù)
    creds: { u: 'sv_test', p: 'pw_test' }, loggedIn: true, expireAt: 30, downAt: 12, downLeft: 3, hangOnce: true, engAmbiguous: true,
    logins: [], getCount: 0,
    // Ngoài kế hoạch (HB): ô radio cạnh "Kế hoạch" (như trang thật), danh sách "Chưa đến thời hạn" tới GET thứ nkhOpenAt
    nkhOpenAt: 40, programReqs: [],
    // săn chỗ / đổi lớp (bảng lớp THẬT class-list-open.html): HNT07A02 đầy tới lần tải thứ huntOpenAt; ONE03 chỉ có 1 lớp
    huntLoads: [], huntOpenAt: 4, oneLoads: 0, fullCodes: new Set(), turboLoads: [], // TRB08 = HNT07 nhưng chạy với Turbo
    // Kết quả đăng ký có sẵn: 1 lớp đã HỦY (nền đỏ, không được tính) + 1 lớp khác của học phần LAW09
    preRows: '<tr style="background-color:red"><td>Lý thuyết</td><td class="hidden-xs">261POL01A01</td><td>hủy</td></tr>' +
      '<tr style="background-color:"><td>Lý thuyết</td><td class="hidden-xs">261LAW09A01</td><td>x</td></tr>' });
  const radio = (id) => `<input type="radio" name="rdoLHP" id="${id}" />`;
  const row = (id, code, lim, cnt, extra = '', loai = 'Lý thuyết') =>
    `<tr><td>${radio(id)}</td><td>${loai}</td><td class="hidden-xs">${code}</td><td class="hidden-xs">K28CNTC</td>` +
    `<td class="hidden-xs">${lim}</td><td class="hidden-xs">${cnt}</td><td>TS. A</td><td>Thứ 2, ca 1${extra}</td><td>1.200.000</td><td></td></tr>`;
  const classes = {
    SU_FIN17:
      row('C_FIN17A03', '261FIN17A03', 80, 80) + // đầy
      // như trang thật (2026-11-12): radio gọi btnGetChildOfThis('<mã LHP>'), dòng lớp con có id tr-of-<mã LHP>
      row('C_FIN17A05', '261FIN17A05', 80, 60).replace('id="C_FIN17A05"', `id="C_FIN17A05" onclick="btnGetChildOfThis('261FIN17A05')"`) +
      `<tr id="tr-of-261FIN17A05" style="display:none"><td colspan="10"><table><thead><tr><th>Chọn</th><th>Loại</th><th>Mã LHP</th><th>Giới hạn</th><th>SLĐK</th></tr></thead><tbody>
        <tr><td>${radio('C_FIN17T01')}</td><td>Thực hành</td><td>261FIN17T01</td><td>40</td><td>40</td></tr>
        <tr><td>${radio('C_FIN17T02')}</td><td>Thực hành</td><td>261FIN17T02</td><td>40</td><td>12</td></tr></tbody></table></td></tr>` +
      row('C_FIN17A07', '261FIN17A07', 80, 10),
    SU_LAW02: row('C_LAW02A07', '261LAW02A07', '0-80', 30),
    IS63: row('C_IS63A03', '261IS63A03', 80, 79), // không có trong danh sách HP -> script phải dùng id = mã HP
    SU_DECOY: row('C_D1', '261ACT01Z09', 80, 1), // dòng mồi khớp đúng mã HP nhưng không chứa lớp cần
    MKT05: row('C_MKT05A01', '261MKT05A01', 80, 5),   // server: vượt tín chỉ -> dừng ngay, báo
    ECO01: row('C_ECO01A02', '261ECO01A02', 80, 5),   // server: lỗi không rõ mãi -> thử 5 lần rồi báo
    POL01: row('C_POL01A01', '261POL01A01', 80, 5),   // đang có dòng HỦY trong kết quả -> vẫn phải đăng ký
    LAW09: row('C_LAW09A02', '261LAW09A02', 80, 5),   // đã có 261LAW09A01 -> không được gửi đăng ký
    // lớp thực hành đứng riêng cùng bảng (không có tr-of); server bắt buộc kèm 1 lớp thực hành
    'Enc+MKT10/A==': row('C_MKT10A01', '261MKT10A01', 60, 60) + row('C_MKT10A02', '261MKT10A02', 60, 30), // NKH: A01 đầy
    'Enc+DS05/A==': row('C_DS05A01', '261DS05A01', 50, 10), // HP của chương trình thứ 2 (ngành 2)
    SU_ACT01: row('C_ACT01A03', '261ACT01A03', 80, 20) + row('C_ACT01T01', '261ACT01T01', 40, 10, '', 'Thực hành') +
      row('C_ACT01T02', '261ACT01T02', 40, 5, '', 'Thực hành'),
  };
  const gate = '<script>var _$daewqwskl=["\\x64\\x6f\\x63\\x75\\x6d\\x65\\x6e\\x74"];window.open("/", "_self");window[_$daewqwskl[0]].cookie="C3VK=simtest; path=/; max-age=300;"</script>\n';
  const hpList = `<fieldset><div id="DanhSachLop"><table class="table table-hover"><thead><tr><th>STT</th><th>Mã học phần</th><th>Tên học phần</th><th>STC</th><th>Số lượng LHP</th></tr></thead><tbody>
    <tr><td>1</td><td>FIN17</td><td><a href="javascript:void(0)" onclick="GetClassStudyUnit('SU_FIN17','Ngân hàng, thương mại','1')">Ngân hàng thương mại</a></td><td>3</td><td>3</td></tr>
    <tr><td>2</td><td>LAW02</td><td><a href="javascript:void(0)" onclick="GetClassStudyUnit('SU_LAW02','Luật kinh tế','1')">Luật kinh tế</a></td><td>3</td><td>1</td></tr>
    <tr><td>3</td><td>ACT01</td><td><a href="javascript:void(0)" onclick="GetClassStudyUnit('SU_DECOY','Nguyên lý kế toán (khóa cũ)','1')">Nguyên lý kế toán (khóa cũ)</a></td><td>3</td><td>1</td></tr>
    <tr><td>4</td><td>ACT01</td><td><a href="javascript:GetClassStudyUnit('SU_ACT01','Nguyên lý kế toán, (CLC)')">Nguyên lý kế toán</a></td><td>3</td><td>3</td></tr>
    </tbody></table></div></fieldset>`.replace(/,'1'\)/g, ",'KH')");
  const hpRow = (code, id, name, type) => `<fieldset><legend><b>${type === 'HB' ? 'Ngoài kế hoạch' : 'Kế hoạch'}</b></legend><div id="DanhSachLop"><table class="table table-hover"><thead><tr><th>STT</th><th>Mã học phần</th><th>Tên học phần</th><th>STC</th><th>Số lượng LHP</th><th></th></tr></thead><tbody>
    <tr><td>1</td><td>${code}</td><td>${name}</td><td>3.0</td><td>2</td><td><a href="javascript:GetClassStudyUnit('${id}','${name}','${type}')"><b>[Đăng ký]</b></a></td></tr></tbody></table></div></fieldset>`;
  const nkhList = hpRow('MKT10A', 'Enc+MKT10/A==', 'Marketing căn bản', 'HB');
  const prog2List = hpRow('DS05A', 'Enc+DS05/A==', 'Học máy', 'KH');
  const nkhOpen = () => S.getCount >= S.nkhOpenAt;
  // dựng theo trang /Login/index thật
  const loginPage = (err) => `<!DOCTYPE html><html><head><title>Đăng nhập</title></head><body><form method="post">
    <input type="text" class="form-control" required placeholder="Tên đăng nhập" name="username" id="username" />
    <input type="password" class="form-control" required placeholder="Mật khẩu" name="password" id="password" onkeypress="searchKeyPress(event);" />
    <div class="loginbox-forgot"><span style="color:red">${err}</span></div>
    <input type="submit" class="btn btn-primary btn-block" value="Đăng nhập" onclick="ValidateUser()" /></form></body></html>`;
  // trang chủ lúc cổng mở (HTML thật đã xóa thông tin cá nhân) + ô radio Ngoài kế hoạch (value HB) đứng TRƯỚC Kế hoạch như trang thật (crawl 2026-11-30)
  const homePage = () => tpl.homeOpen.replace(/<input[^>]*name="registType"/,
    (m) => '<input name="registType" style="padding:0px!important;height:12px !important" type="radio" id="HB" value="HB" onclick="GetDanhSachHP()"> <span style="margin-right:10px">Ngoài kế hoạch</span> ' + m);
  // Bảng lớp thật: SLĐK theo cnt; lớp đầy (SLĐK >= giới hạn trên) thì radio bị khóa như trang thật. only = chỉ giữ các nhóm này
  const realTable = (hp, cnt, only) => {
    let t = tpl.classListOpen.replace(/\{\{HP\}\}/g, hp);
    if (only) t = t.replace(/<tbody>[\s\S]*<\/tbody>/, (b) => b.replace(/<tr>[\s\S]*?<\/tr>/g, (r) => (only.some((g) => r.includes(hp + g)) ? r : '')));
    for (const g of ['A01', 'A02', 'A03', 'A04']) {
      const n = cnt[g] ?? 0, isFull = n >= (g === 'A04' ? 70 : 50);
      if (isFull) S.fullCodes.add(hp + g); else S.fullCodes.delete(hp + g);
      t = t.replace(`{{CNT_${g}}}`, n).replace(`{{DIS_${g}}}`, isFull ? 'disabled' : '');
    }
    return t;
  };
  const json = (o) => new Response(JSON.stringify(o), { status: 200, headers: { 'Content-Type': 'application/json' } });
  const html = (t, status = 200) => new Response(t, { status, headers: { 'Content-Type': 'text/html' } });

  function register(q) {
    const hide = q.get('Hide') || '', accept = q.get('acceptConflict');
    if (accept !== 'false') S.violations.push('acceptConflict=' + accept + ' (không được tự chấp nhận trùng lịch)');
    if (!q.get('RegistType')) S.violations.push('DangKy thiếu RegistType (trang thật gửi hình thức đăng ký, vd KH)');
    if (q.get('RegistType') && q.get('RegistType') !== S.lastType) S.violations.push(`RegistType=${q.get('RegistType')} khác hình thức bảng lớp đang mở (${S.lastType})`);
    const ids = hide.split('|').filter(Boolean).map((id) => id.replace(/ /g, '+')); // '+' trong query bị đọc thành dấu cách
    const list = S.lastBody || '';
    if (!ids.length || ids.some((id) => !list.includes(`id="${id}"`))) return json({ State: false, Obj: 0, Msg: 'Bạn chưa mở danh sách lớp của học phần này' });
    const real = ids[0].match(/^Xq7k\+(261[A-Z]+\d+A0\d)\/Q==$/);
    if (real) {
      const code = real[1];
      if (S.fullCodes.has(code)) { S.violations.push('gửi đăng ký lớp đang đầy ' + code); return json({ State: true, Obj: false, Msg: 'Lớp học phần đã đủ số lượng' }); }
      if (/^261(HNT07|TRB08)A0[34]$/.test(code)) S.violations.push('đã tắt đổi lớp nhưng vẫn đổi sang ' + code);
      if (/^261OWN04/.test(code)) S.violations.push('đăng ký ' + code + ' dù đã có lớp 261OWN04A02 (sẽ bị chuyển lớp)');
      S.registered.push(code);
      return json({ State: true, Obj: true, Msg: 'Đăng ký thành công.' });
    }
    if (ids.includes('C_FIN17A03')) S.violations.push('gửi đăng ký lớp đã đầy 261FIN17A03');
    if (ids[0] === 'C_FIN17A05') {
      if (ids[1] !== 'C_FIN17T02') return json({ State: true, Obj: false, Msg: 'Chưa chọn lớp thực hành còn chỗ' });
      S.registered.push('261FIN17A05', '261FIN17T02');
      return json({ State: true, Obj: true, Msg: 'Đăng ký thành công 261FIN17A05' });
    }
    if (ids[0] === 'C_LAW02A07') return json({ State: false, Obj: 1, Msg: 'Lớp 261LAW02A07 trùng lịch với 261IS63A03. Bạn có muốn đăng ký?', Obj1: 'C_IS63A03' });
    if (ids[0] === 'C_ACT01A03') {
      if (ids.length === 1) return json({ State: true, Obj: false, Msg: 'Bạn phải chọn thêm lớp thực hành' });
      if (ids[1] === 'C_ACT01T02') return json({ State: true, Obj: false, Msg: 'Lớp thực hành 261ACT01T02 vừa hết chỗ' });
      S.registered.push('261ACT01A03', '261ACT01T01');
      return json({ State: true, Obj: true, Msg: 'Đăng ký thành công 261ACT01A03 + 261ACT01T01' });
    }
    if (ids[0] === 'C_MKT10A01') S.violations.push('gửi đăng ký lớp đã đầy 261MKT10A01');
    if (ids[0] === 'C_MKT10A02') { S.registered.push('261MKT10A02'); return json({ State: true, Obj: true, Msg: 'Đăng ký thành công.' }); }
    if (ids[0] === 'C_DS05A01') { S.registered.push('261DS05A01'); return json({ State: true, Obj: true, Msg: 'Đăng ký thành công.' }); }
    if (ids[0] === 'C_MKT05A01') return json({ State: true, Obj: false, Msg: 'Vượt quá số tín chỉ tối đa cho phép' });
    if (ids[0] === 'C_ECO01A02') return json({ State: true, Obj: false, Msg: 'Đăng ký thất bại' });
    if (ids[0] === 'C_LAW09A02') { S.violations.push('gửi đăng ký LAW09 dù đã có lớp khác của học phần'); return json({ State: true, Obj: false, Msg: 'Bạn đã đăng ký học phần này' }); }
    if (ids[0] === 'C_POL01A01') { S.registered.push('261POL01A01'); return json({ State: true, Obj: true, Msg: 'Đăng ký thành công 261POL01A01' }); }
    if (ids[0] === 'C_ENG03A01') {
      if (S.engLoads <= 2) S.violations.push('gửi đăng ký ENG03 khi lớp còn đầy');
      if (S.registered.includes('261ENG03A01')) { S.violations.push('gửi lại đăng ký ENG03 dù đã đăng ký (gửi lại mù)'); return json({ State: true, Obj: false, Msg: 'Bạn đã đăng ký học phần này' }); }
      S.registered.push('261ENG03A01');
      if (S.engAmbiguous) { S.engAmbiguous = false; return html('<h1>502 Bad Gateway</h1>', 502); } // đã xử lý nhưng proxy trả 502
      return json({ State: true, Obj: true, Msg: 'Đăng ký thành công 261ENG03A01' });
    }
    if (ids[0] === 'C_IS63A03') {
      if (S.is63Busy) { S.is63Busy = false; return json({ State: true, Obj: false, Msg: 'Hệ thống đang bận, vui lòng thử lại' }); }
      S.registered.push('261IS63A03');
      return json({ State: true, Obj: true, Msg: 'Đăng ký thành công 261IS63A03' });
    }
    return json({ State: true, Obj: false, Msg: 'Không xác định' });
  }

  window.fetch = async (input, init) => {
    const url = new URL(typeof input === 'string' ? input : input.url, location.href);
    if (url.origin !== location.origin) return realFetch(input, init);
    const p = url.pathname, q = url.searchParams, method = (init && init.method) || 'GET';
    S.reqs.push((method === 'POST' ? 'POST ' : '') + p + (q.get('Hide') ? ' Hide=' + q.get('Hide') : '') + (q.get('id') ? ' id=' + q.get('id') : ''));
    await new Promise((r) => setTimeout(r, 60));
    if (p === '/Login/index' && method === 'POST') {
      const b = new URLSearchParams(String(init.body || ''));
      const ok = b.get('username') === S.creds.u && b.get('password') === S.creds.p;
      S.logins.push(ok);
      if (!ok) return html(loginPage('Tên đăng nhập hoặc mật khẩu không đúng'));
      S.loggedIn = true;
      return html(homePage()); // như redirect về trang chủ
    }
    if (!S.loggedIn) return html(loginPage('')); // hết phiên: server trả thẳng trang đăng nhập
    if (p !== '/DangKyHocPhan/DangKy') {
      S.getCount++;
      if (S.getCount === S.expireAt) { S.loggedIn = false; return html(loginPage('')); }
      if (S.getCount >= S.downAt && S.downLeft > 0) { S.downLeft--; return html('<h1>502 Bad Gateway</h1>', 502); }
      if (S.hangOnce && p === '/DangKyHocPhan/DanhSachLopHocPhan' && q.get('id') === 'POL01') {
        S.hangOnce = false; // treo tới khi script tự hủy (timeout)
        return new Promise((_, rej) => init.signal.addEventListener('abort', () => rej(new DOMException('aborted', 'AbortError'))));
      }
    }
    if (p === '/') {
      if (S.gateOnce) { S.gateOnce = false; return html(gate); }
      return html(homePage());
    }
    const typeId = q.get('typeId');
    if (p === '/DangKyHocPhan/DanhSachHocPhan' || p === '/DangKyHocPhan/GetDanhSachHP') {
      if (!['KH', 'HB'].includes(typeId)) S.violations.push('typeId lạ: ' + typeId);
      // trang chỉ gọi DanhSachHocPhan lúc tải đầu (btnRegistType_Click('KH')); ô radio gọi GetDanhSachHP(typeId, chương trình)
      if (p === '/DangKyHocPhan/DanhSachHocPhan') {
        if (typeId === 'HB') { S.violations.push('gọi DanhSachHocPhan cho NKH (trang không gọi)'); return html('not found', 404); }
        return html(S.closedPolls-- > 0 ? tpl.closedHP : hpList);
      }
      const pg = q.get('studyProgramId');
      S.programReqs.push(typeId + ':' + pg);
      if (!['25XXX00', '25YYY00 - N2'].includes(pg)) S.violations.push('studyProgramId sai: ' + pg);
      if (typeId === 'HB') return html(nkhOpen() ? (pg === '25XXX00' ? nkhList : hpRow('', '', '', 'HB').replace(/<tbody>[\s\S]*<\/tbody>/, '<tbody></tbody>')) : tpl.closedHP);
      if (S.closedPolls > 0) { S.closedPolls--; return html(tpl.closedHP); } // cổng đóng rồi mở
      return html(pg === '25YYY00 - N2' ? prog2List : hpList);
    }
    if (p === '/DangKyHocPhan/DanhSachLopHocPhan') {
      if (S.err503 > 0) { S.err503--; return html('Service Unavailable', 503); } // server quá tải 1 lần
      S.lastList = (q.get('id') || '').replace(/ /g, '+');
      S.lastType = q.get('registType');
      if (S.lastList === 'SU_ACT01' && q.get('registType') !== 'KH') S.violations.push('registType sai cho SU_ACT01: ' + q.get('registType'));
      if (S.lastList === 'Enc+MKT10/A==' && q.get('registType') !== 'HB') S.violations.push('registType sai cho MKT10A: ' + q.get('registType'));
      const hunt = { HNT07: () => (S.huntLoads.push(Date.now()), realTable('261HNT07', { A01: 50, A02: S.huntLoads.length >= S.huntOpenAt ? 49 : 50, A03: 20, A04: 30 })),
        TRB08: () => (S.turboLoads.push(Date.now()), realTable('261TRB08', { A01: 50, A02: S.turboLoads.length >= S.huntOpenAt ? 49 : 50, A03: 20, A04: 30 })),
        SWP05: () => realTable('261SWP05', { A01: 50, A02: 50, A03: 40, A04: 10 }),
        OWN04: () => realTable('261OWN04', { A01: 50, A02: 30, A03: 10, A04: 5 }),
        ONE03: () => realTable('261ONE03', { A01: ++S.oneLoads >= 3 ? 48 : 50 }, ['A01']) }[S.lastList];
      if (hunt) { S.lastBody = hunt(); return html(S.lastBody); }
      let body = classes[S.lastList] || '';
      if (S.lastList === 'ENG03') body = row('C_ENG03A01', '261ENG03A01', 40, ++S.engLoads <= 2 ? 40 : 39); // đầy 2 lần đầu, sau đó trống 1 chỗ
      S.lastBody = body;
      return html(tpl.classList.replace(/<tbody>\s*<\/tbody>/, '<tbody>' + body + '</tbody>'));
    }
    if (p === '/DangKyHocPhan/DangKy') return register(q);
    if (p.startsWith('/DangKyHocPhan/KetQuaDangKy')) {
      const rows = S.registered.map((c) => `<tr><td>Lý thuyết</td><td class="hidden-xs">${c}</td><td>x</td></tr>`).join('');
      return html(tpl.ketqua.replace(/<tbody>[\s\S]*?<\/tbody>/, '<tbody>' + S.preRows + rows + '</tbody>'));
    }
    if (p === '/DangKyHocPhan/InKetQuaDangKy') { // phiếu đăng ký: file tải về
      return new Response(new Blob(['%PDF-1.4 phieu dang ky (sim)'], { type: 'application/pdf' }),
        { status: 200, headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': 'attachment; filename="PhieuDangKy_sim.pdf"' } });
    }
    S.violations.push('request ngoài kịch bản: ' + p);
    return html('not found', 404);
  };
  window.__uninstallMock = () => { window.fetch = realFetch; };
};
