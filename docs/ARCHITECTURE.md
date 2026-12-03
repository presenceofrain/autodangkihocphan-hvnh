# Kiến trúc dự án (đọc trước khi sửa code)

Tài liệu ngắn để lần sau sửa code không phải đọc lại cả `dkhp-auto.js` (~1100 dòng).
Cấu trúc trang regist.hvnh.edu.vn: xem [SITEMAP.md](SITEMAP.md). Graph tri thức: `graphify-out/` (`GRAPH_REPORT.md`, `graph.html`).

## File

| File | Vai trò |
|---|---|
| `dkhp-auto.js` | **Nguồn duy nhất.** Bản dán Console. Xuống dòng CRLF. |
| `build-userscript.js` | Sinh `dkhp-auto.user.js` = header `==UserScript==` + `dkhp-auto.js`. Tăng `@version` khi phát hành. |
| `dkhp-auto.user.js` | File sinh, **không sửa tay**. Chạy `node build-userscript.js` sau mỗi lần sửa (test báo lỗi nếu quên). |
| `dkhp-auto.test.js` | Test Node (`node dkhp-auto.test.js`) cho các hàm thuần + kiểm tra bản TM đồng bộ + `mau-dang-ky.csv`. |
| `sim/mock-server.js` | Server giả (chặn `fetch` trong tab) mô phỏng cổng: đóng→mở, Bad Gateway, treo, lớp đầy, NKH, 2 chương trình. Ghi `S.violations` khi script gửi sai. Markup theo trang thật (crawl 2026-11-30): danh sách HP 6 cột + dòng nhóm, mã HP hậu tố A, `href="javascript:GetClassStudyUnit(id mã hóa,tên,KH|HB)"`; dòng lớp radio `name="theory"` + `btnGetChildOfThis`, giới hạn `0-N`, lớp đầy khóa radio; nút Đăng ký mang đúng `RegistType`; Kết quả 11 cột nền xen kẽ, hủy = nền đỏ; DangKy có ca `Msg:"-1"`. |
| `sim/run-sim.py` | Chạy sim qua browser-harness trên tab regist đã mở; in kết quả + vi phạm. |
| `sim/fixtures/*.html` | HTML thật đã xóa thông tin cá nhân (`home-open.html` = trang chủ lúc cổng mở; `class-list-open.html` = bảng lớp thật, có ô `{{HP}}`/`{{CNT_A0n}}`/`{{DIS_A0n}}` cho mock điền). |
| `mau-dang-ky.csv` | CSV mẫu (test đọc bản đã commit). Bản trên máy user có thể là lớp thật: **không commit**. |
| `crawl/` | Dữ liệu khảo sát có thông tin cá nhân — gitignored, không bao giờ push. `crawl/SITEMAP.md` = bản gốc của `docs/SITEMAP.md`. |

## Bố cục `dkhp-auto.js`

1. **Cấu hình** (đầu file): `WAIT_CLOSED_MS`, `RETRY_MS`, `ALLOW_CONFLICT=false`, `MAX_UNKNOWN_FAILS`, timeout.
2. **Hàm thuần** (export qua `module.exports` cho test, rồi `return` khi chạy Node):
   `parseUnitCall`, `isFull`, `typeIdsFrom` (mọi mã hình thức: radio/select `registType`, `btnRegistType_Click`, `TypeID=`; mã trang tải sẵn đứng đầu), `programsFrom`, `isGate`/`gateCookie`, `hpFromLhp`, `parseCsvTargets`,
   `interpretRegister`, `classifyFail`, `isLoginPage`, `loginError`, `portalState`, `slipName`, `sniffType`.
   Thêm hàm thuần mới → thêm vào export và viết test.
3. **Mạng**: `get()` (1 request mỗi lúc, qua lớp chống tải `passGate`, tự đăng nhập lại `login()`), `timedFetch`,
   `slowDown(why, fast)` (gateway: 1→5s, còn lại 2→30s), `markDown`/`markUp`, `cooldown`.
   `sleep()` hẹn giờ trong Web Worker (blob) + `setTimeout` dự phòng: tab ẩn thì Chrome giãn timer của trang, nhịp săn chỗ sẽ chậm.
   `pace(ms)` = nghỉ có chủ đích (cooldown, giữa 2 lượt, nhịp săn, giữa phương án lớp kèm); Turbo (ô `turbo`) chia đôi.
   Chờ khi lỗi (`slowDown`), lớp chống tải, khóa tab vẫn dùng `sleep()`: không chia đôi.
4. **Đọc trang**: `typeIds()` (hình thức × chương trình → `hpLists`, `closedTypes`), `unitCandidates`, `classListDoc`,
   `readClasses`, `hidePlans` (chọn radio lớp + lớp con `tr-of-{LHP}`), `sendRegister`, `myClasses` (KetQuaDangKy).
5. **Vòng đăng ký**: `tryTarget(t, ids, mine)` cho từng mục tiêu: lớp đã ghi trước, rồi (ô `swap`, `uiState.swap !== false`)
   lớp chính khác cùng bảng lớp còn chỗ; mọi lớp đầy -> `huntN++` và lượt sau chờ `huntSec()` giây (ô `hunt`, 2–60, mặc định 3).
   `registerClass(t, doc, c)` gửi 1 lớp, trả `ok|full|conflict|retry|blocked|stop`. `start()` lặp các lượt; `exportSlip()` khi có lớp mới.
   `readClasses` coi radio bị khóa (`disabled`) là lớp đầy (trang thật khóa radio lớp đầy).
6. **Nhiều tab**: khóa `dkhp_lock` + `BroadcastChannel('dkhp')`; Bad Gateway → `openFreshTab` (TM) và tab mới "nhận lượt" (`dkhp_takeover`).
7. **Giao diện**: shadow DOM, `render()`, `notify()`, kéo thả, phím tắt; trạng thái lưu `localStorage` (`dkhp_targets`, `dkhp_ui`).
8. **Tài khoản**: mật khẩu giữ trong RAM của tab; chỉ lưu GM khi SV tick "Ghi nhớ"; chuyển qua tab mới bằng `dkhp_cred_hop`.

## Bất biến không được phá

- **Không đăng ký học phần đã có lớp** (server sẽ CHUYỂN lớp): chốt trong `tryTarget` (`mineHere`) + so mã HP với KetQua.
- `acceptConflict` luôn `false` (trùng lịch có thể thay lớp cũ). Không tự `HuyDangKy`.
- Không gửi `DangKy` mù 2 lần: hết giờ/không rõ → đọc `KetQuaDangKy/1` trước rồi mới quyết.
- `RegistType` của `DangKy` = hình thức của bảng lớp đang mở (`doc.unit.registType`), không để trống.
- id lớp/HP là base64 (`+ / =`): nối thẳng vào URL như trang làm, không `encodeURIComponent`.
- Mã HP có chữ cuối (`ENG03A`); `hpFromLhp` bỏ chữ cuối, `unitCandidates` nhận cả HP và HP+1 chữ.
- Mỗi lúc 1 request, có giãn cách. Mật khẩu sai chỉ thử 1 lần.

## Sửa code — quy trình

1. Sửa `dkhp-auto.js` (giữ CRLF: dùng Edit tool, hoặc script đọc → bỏ `\r\n` → sửa → ghi lại `\r\n`).
2. `node build-userscript.js` rồi `node dkhp-auto.test.js`.
   Nếu `mau-dang-ky.csv` trên máy đã bị sửa: `git stash`/`git show HEAD:mau-dang-ky.csv` tạm cho test, xong trả lại bản của user.
3. Sim (cần Chrome có cổng debug + tab regist mở; mock chặn mọi request, không gửi gì lên trường):
   `PYTHONIOENCODING=utf-8 browser-harness < sim/run-sim.py` và `DKHP_VARIANT=tm ...`. Kỳ vọng `0 vi phạm`.
4. Đổi hành vi với trang → cập nhật `docs/SITEMAP.md` (+ `crawl/SITEMAP.md`), mock trong `sim/mock-server.js`, README (bảng tình huống).

## Test thật trên tài khoản user

Chỉ khi user cho phép và tự đăng nhập. Trước khi chạy: đọc `KetQuaDangKy/1`, loại mọi lớp cùng học phần đã có;
chỉ thử học phần hoàn toàn mới; để nguyên lớp test cho user tự xóa. Không lưu HTML thật vào repo — chỉ vào `crawl/`,
và xóa thông tin cá nhân trước khi đưa vào `sim/fixtures/` hay graph (`crawl/.graphifyignore` loại các trang có dữ liệu tài khoản).
