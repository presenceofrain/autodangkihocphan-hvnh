# DKHP Auto — Công cụ đăng ký học phần HVNH

Script mã nguồn mở, miễn phí, giúp sinh viên Học viện Ngân hàng tự động đăng ký học phần trên
[regist.hvnh.edu.vn](https://regist.hvnh.edu.vn/). Bạn chỉ cần chuẩn bị danh sách **Mã LHP**, script sẽ
chờ cổng mở rồi tự đăng ký theo thứ tự ưu tiên của bạn.

- Không cần cài đặt gì, chạy ngay trên trình duyệt (Chrome, Edge, Cốc Cốc, Firefox).
- Không gửi mật khẩu hay dữ liệu của bạn đi đâu cả. Script chỉ chạy trong tab đang đăng nhập của bạn.
- Gửi tối đa 1 yêu cầu mỗi lúc và có giãn cách, nên không làm nghẽn web trường.

> **Lưu ý:** Đây là công cụ không chính thức. Hãy đọc quy chế đăng ký học phần của Học viện trước khi dùng
> và luôn tự kiểm tra lại **Kết quả đăng ký** trên trang sau khi chạy xong.

---

## 1. Chuẩn bị danh sách lớp

Bạn chỉ cần **Mã LHP** (mã lớp học phần), ví dụ `261FIN17A03`. Mã này xem ở mục **Tra cứu học phần**
hoặc trong thông báo/kế hoạch học tập của khoa.

Có 2 cách nhập:

**Cách 1: gõ trực tiếp** trong bảng điều khiển của script (xem bước 3).

**Cách 2: dùng file CSV** khi bạn đăng ký nhiều lớp:

1. Tải file mẫu [`mau-dang-ky.csv`](mau-dang-ky.csv), mở bằng Excel hoặc Google Sheets.
2. Giữ dòng tiêu đề `Mã LHP`. Từ dòng 2, mỗi dòng ghi **một** Mã LHP:

   | Mã LHP |
   |---|
   | 261FIN17A03 |
   | 261FIN17A05 |
   | 261LAW02A07 |
   | 261IS63A03 |

3. Lưu lại dưới dạng **CSV** (Excel: *File > Save As > CSV UTF-8*).

**Thứ tự dòng là thứ tự ưu tiên.** Nếu có nhiều lớp của **cùng một học phần** (ví dụ `261FIN17A03` và
`261FIN17A05` đều là học phần FIN17), lớp viết sau là **lớp dự phòng**: lớp đầu đầy thì script tự thử
lớp tiếp theo. Mỗi học phần chỉ đăng ký 1 lớp.

## 2. Mở script trong trình duyệt

1. Mở [regist.hvnh.edu.vn](https://regist.hvnh.edu.vn/). Đã đăng nhập thì ở lại **trang chủ Đăng ký học phần**; chưa đăng nhập
   (hoặc web sập không vào được) thì dán script ngay ở **trang đăng nhập** và nhập tài khoản trong bảng của script.
2. Mở file [`dkhp-auto.js`](dkhp-auto.js), bấm **Ctrl+A** rồi **Ctrl+C** để sao chép toàn bộ nội dung.
3. Trên trang đăng ký, bấm **F12** (hoặc **Ctrl+Shift+J**), chọn tab **Console**.
4. Dán (**Ctrl+V**) rồi bấm **Enter**.
   - Chrome/Edge có thể chặn và yêu cầu bạn gõ `allow pasting` (hoặc `cho phép dán`), Enter, rồi dán lại.
5. Góc phải dưới màn hình sẽ hiện nút **DKHP** và bảng điều khiển.

> Chỉ dán script tải từ nguồn bạn tin cậy. Script này mở mã nguồn, bạn có thể đọc hết trước khi dùng.

### Cách B (khuyên dùng): cài bằng Tampermonkey — tự chạy lại khi tải lại trang

Dán vào Console thì **tải lại trang (F5) là mất script**. Cài bằng tiện ích thì script tự mở mỗi khi vào trang đăng ký,
và nếu tab tải lại **giữa lúc đang đăng ký**, script tự chạy tiếp.

1. Cài tiện ích **Tampermonkey** (hoặc Violentmonkey) từ Chrome Web Store / Edge Add-ons / Firefox Add-ons.
2. Chrome/Edge bản mới: vào `chrome://extensions` (hoặc `edge://extensions`), bấm **Chi tiết** ở Tampermonkey, bật
   **Cho phép tập lệnh người dùng** (*Allow User Scripts*). Có bản cần bật thêm **Chế độ dành cho nhà phát triển** ở góc phải trên.
3. Mở file [`dkhp-auto.user.js`](dkhp-auto.user.js) (bản dành riêng cho Tampermonkey). Nếu xem trên GitHub, bấm **Raw**:
   Tampermonkey tự hiện trang cài đặt, bấm **Cài đặt**. Hoặc làm tay: biểu tượng Tampermonkey → **Tạo tập lệnh mới**
   (*Create a new script*), xóa hết nội dung mẫu, dán toàn bộ `dkhp-auto.user.js`, bấm **Lưu** (Ctrl+S).
4. Mở / tải lại [regist.hvnh.edu.vn](https://regist.hvnh.edu.vn/): bảng DKHP tự hiện.

Khi chạy bằng Tampermonkey, mục **Tài khoản** có thêm ô **Ghi nhớ trên máy này**: tích ô này thì script tự đăng nhập lại
được cả sau khi tải lại trang (mật khẩu lưu trong kho riêng của Tampermonkey, trang web không đọc được). Không tích thì
mật khẩu chỉ nằm trong bộ nhớ tab như bản Console. **Không tích trên máy dùng chung**; bấm **Xóa tài khoản** để xóa.
Ở **trang đăng nhập**, bản Tampermonkey làm thêm:

- Bạn đăng nhập bằng **form của trang** như bình thường: script nhớ tài khoản vừa gõ và chuyển sang trang đăng ký
  (qua kho riêng của Tampermonkey, đọc 1 lần rồi xóa), nên vào trang là script đã sẵn tài khoản để tự đăng nhập lại khi mất phiên.
  Gõ sai mật khẩu (vẫn ở trang đăng nhập) thì bỏ qua.
- Bạn bấm **Đăng nhập** trong bảng DKHP: script đăng nhập rồi **tự vào trang đăng ký**.

Gỡ script: Tampermonkey → Bảng điều khiển → xóa "DKHP Auto".

## 3. Dùng bảng điều khiển

| Thao tác | Cách làm |
|---|---|
| Tài khoản | Mở mục **Tài khoản**, nhập tên đăng nhập + mật khẩu, bấm **Đăng nhập**. **Bắt buộc** khi dán script ở trang đăng nhập; ở trang đăng ký thì không bắt buộc nhưng nên nhập để script **tự đăng nhập lại** khi mất phiên. Mật khẩu chỉ nằm trong bộ nhớ của tab, không lưu vào máy (trừ khi bạn tích **Ghi nhớ** ở bản Tampermonkey), không gửi đi đâu ngoài trang đăng nhập của trường; tải lại trang hoặc bấm Tắt là mất. Sai mật khẩu thì script chỉ thử 1 lần rồi báo (tránh bị khóa tài khoản). |
| Thêm lớp | Gõ Mã LHP vào ô đầu tiên, bấm **Enter** hoặc **Thêm**. Dán nhiều mã cùng lúc cũng được (cách nhau bằng dấu cách hoặc dấu phẩy). |
| Nhập file CSV | Bấm **Nhập từ file CSV** hoặc kéo thả file vào bảng. File được **cộng thêm** vào danh sách hiện có. |
| Tìm lớp theo học phần | Gõ mã học phần (vd `FIN17`), bấm **Tìm lớp** rồi bấm vào lớp muốn thêm. Chỉ dùng được khi cổng đã mở. |
| Đổi ưu tiên | Bấm **↑** để đưa học phần lên trên. |
| Xóa | Bấm **✕** cạnh từng lớp, hoặc **Xóa hết**. |
| Kiểm tra trước | Bấm **Xem thử**: script tìm lớp, báo cách sẽ đăng ký (kèm lớp thực hành nào) nhưng **không** đăng ký. Một báo cáo chi tiết được tự sao chép vào clipboard; gõ `DKHP.report` trong Console để xem lại. |
| Chạy | Bấm **▶ Đăng ký**. |
| Xuất phiếu đăng ký | Bấm **Xuất phiếu** bất cứ lúc nào (giống link *Xuất phiếu đăng ký* của trang): phiếu là **ảnh JPG** (`phieu-dang-ky-<ngày>.jpg`), lưu vào thư mục **Tải xuống**. Tích **Tự xuất phiếu đăng ký khi chạy xong** để script tự tải phiếu khi kết thúc lượt chạy (nếu đăng ký được ít nhất 1 học phần). Lựa chọn này được nhớ. |
| Dừng | Bấm **■ Dừng**. |
| Di chuyển bảng | Giữ chuột vào thanh tiêu đề **DKHP Auto** rồi kéo. Bảng luôn nằm trong màn hình. |
| Thu nhỏ / mở rộng | Bấm nút **– Thu nhỏ** trên thanh tiêu đề (đổi thành **▢ Mở rộng**). |
| Ẩn/hiện bảng | Bấm nút **Ẩn** trên thanh tiêu đề; bấm nút **DKHP** ở góc màn hình để hiện lại. Script vẫn chạy khi ẩn. |
| Tắt hẳn script | Bấm nút đỏ **⏻ Tắt**: dừng ngay mọi việc (không gửi thêm yêu cầu nào, kể cả đang giữa lượt đăng ký) và gỡ bảng khỏi trang. Danh sách lớp vẫn được lưu; dán lại script để mở lại. Yêu cầu đã gửi đi trước lúc bấm vẫn có thể đăng ký thành công, nên hãy xem lại **Kết quả đăng ký**. |

Danh sách lớp, vị trí bảng và trạng thái thu nhỏ được lưu trong trình duyệt. Khi có thông báo mới, bảng tự hiện và mở rộng.
Tải lại trang (F5) rồi dán lại script thì danh sách vẫn còn.

## 4. Khi bấm "Đăng ký", script làm gì?

1. Nếu cổng **chưa mở**, script kiểm tra lại khoảng mỗi 5 giây. Bạn có thể bấm chạy trước giờ mở cổng.
2. Khi cổng mở, với từng học phần theo thứ tự ưu tiên:
   - Nếu đã có lớp trong **Kết quả đăng ký**, script bỏ qua học phần đó.
   - Nếu lớp đã **đầy** (số đã đăng ký ≥ giới hạn, hoặc trang khóa ô chọn lớp), script chuyển sang lớp dự phòng.
   - **Tự đổi lớp** (ô *Lớp đã chọn đầy → tự đổi sang lớp khác cùng học phần*, bật sẵn): mọi lớp bạn ghi của học phần đều đầy
     hoặc trùng lịch thì script đăng ký lớp **khác cùng học phần** còn chỗ (theo thứ tự trên trang). Bỏ tích nếu chỉ muốn đúng lớp đã ghi.
   - **Săn chỗ**: không còn lớp nào có chỗ (kể cả khi học phần chỉ có 1 lớp) thì script đọc lại bảng lớp theo nhịp ô
     *hỏi lại mỗi … giây* (mặc định 3, tối thiểu 2), thấy chỗ trống là gửi đăng ký ngay, tới khi được thì thôi.
     Để tab ở nền (mở tab khác) vẫn giữ đúng nhịp này; chỉ cần không đóng tab và không cho máy ngủ.
   - **⚡ Turbo** (ô tích, mặc định tắt): mọi khoảng nghỉ giữa các lần gửi, giữa các lượt và nhịp săn chỗ còn một nửa,
     nên đăng ký nhanh khoảng gấp 2. Vẫn chỉ 1 yêu cầu mỗi lúc; khi web lỗi/quá tải script vẫn chờ như thường.
   - Nếu còn chỗ, script gửi đúng yêu cầu như nút **Đăng ký** của trang, rồi kiểm tra lại kết quả.
   - Nếu lớp có **lớp thực hành** đi kèm, script tự chọn lớp thực hành còn chỗ. Muốn chọn lớp thực hành cụ thể,
     ghi thêm Mã LHP của lớp thực hành đó vào danh sách (cùng học phần), script sẽ ưu tiên nó; hết chỗ thì tự chọn lớp khác.
   - Nếu lớp **trùng lịch**, script **không** đăng ký và bỏ qua lớp đó (chuyển sang lớp dự phòng nếu có).
     Muốn vẫn đăng ký khi trùng lịch: sửa `ALLOW_CONFLICT = true` ở đầu file script trước khi dán.
3. Học phần chưa đăng ký được sẽ được thử lại khoảng mỗi 2,5 giây, cho đến khi xong hoặc bạn bấm Dừng.

Trạng thái từng học phần hiện ngay trên bảng (`chờ mở cổng`, `đầy`, `✔ 261FIN17A03`...). Ô log màu đen
cuối bảng ghi chi tiết mọi bước.

### Khi không đăng ký được, script báo ngay

Mỗi khi đăng ký thành công hoặc gặp vấn đề, script: hiện **khung Thông báo** đầu bảng (tự mở bảng), đổi tiêu đề
tab thành `⚠ DKHP` hoặc `✔ DKHP`, phát tiếng bíp, và gửi **thông báo trình duyệt** (trình duyệt sẽ hỏi quyền khi
bạn bấm Đăng ký lần đầu — hãy chọn *Cho phép* để được báo cả khi đang ở tab khác).

| Tình huống | Script làm gì |
|---|---|
| Mọi lớp của học phần đều đầy | Báo 1 lần, rồi **săn chỗ**: hỏi lại theo nhịp đã chọn, có chỗ là đăng ký ngay |
| Lớp đã ghi đầy, lớp khác cùng học phần còn chỗ | Ô *tự đổi lớp* bật: đăng ký lớp còn chỗ đó; tắt: săn đúng lớp đã ghi |
| Bad Gateway (502/503/504), quá tải | Không dừng: thử lại nhanh (1, 2, 4, tối đa 5 giây). **Bản Tampermonkey** mở thêm 1 tab mới vào trang chủ **ngay lần lỗi đầu**: tab mới vào được thì chạy tiếp ở đó (tự nhận tài khoản, đọc lại Kết quả đăng ký trước), tab cũ tự dừng; tab mới không vào được thì tab cũ cứ chạy. Tối đa 1 tab mới / phút; tab do script mở mà bị tab mới hơn thay thì tự đóng (tab gốc của bạn giữ nguyên) |
| Web không phản hồi (treo quá 30 giây), mất mạng | Không mở tab mới, chỉ chờ lâu dần (2, 4, 8... tối đa 30 giây) rồi thử lại cho tới khi web sống lại. Báo 1 lần khi web lỗi liên tục và báo khi web hoạt động lại |
| Mất phiên đăng nhập (hết hạn, web khởi động lại) | Có tài khoản: tự đăng nhập lại ngầm rồi chạy tiếp. Không có: dừng và nhắc nhập tài khoản |
| Lệnh đăng ký bị lỗi/treo giữa chừng (không biết server đã nhận chưa) | **Không gửi lại ngay** (tránh đăng ký trùng): đọc Kết quả đăng ký trước, đã có lớp thì coi là thành công, chưa có mới thử lại |
| Trùng lịch | Bỏ qua lớp đó, báo, chuyển lớp dự phòng |
| Vượt tín chỉ, thiếu tiên quyết, đã đăng ký, không đủ điều kiện | **Dừng học phần đó ngay** và báo lý do |
| Bạn đã có lớp khác của cùng học phần | Không đăng ký thêm, báo |
| Không tìm thấy mã lớp / lỗi không rõ | Thử tối đa 5 lần rồi báo |
| Sai mật khẩu, hết thời hạn đăng ký | Dừng script và báo |
| Lớp thuộc hình thức chưa mở (vd **Ngoài kế hoạch** mở sau Kế hoạch) | Không bỏ cuộc: chờ (bảng ghi "chờ hình thức … mở cổng"), tự thấy hình thức mới trong menu trang (đọc lại tối đa 10 giây/lần) rồi đăng ký với đúng hình thức đó |
| Bạn học 2 ngành (2 chương trình đào tạo) | Script đọc danh sách học phần của **mọi** chương trình trong ô "Chương trình đào tạo", không chỉ chương trình mặc định |
| Script đang chạy ở tab khác | Từ chối chạy để tránh đăng ký trùng |

Khi chạy xong, khung Thông báo và log có **bảng tổng kết** từng học phần: ✔ thành công hoặc ✘ kèm lý do.

**Hãy để tab mở và máy không ngủ trong lúc chạy.** Web sập không làm script dừng (script nằm trong tab, chỉ chờ server).
Khi đang chạy mà bấm F5, đóng tab hay bấm link khác, trình duyệt sẽ hỏi **"Rời khỏi trang?"** — chọn *Hủy* để tiếp tục.
Nếu tab vẫn bị tải lại:

- Bản **Tampermonkey**: script tự mở lại và **tự chạy tiếp** (nếu bị đẩy về trang đăng nhập thì cần tài khoản đã ghi nhớ, không thì nhập lại ở mục Tài khoản).
- Bản **Console**: dán lại script, script tự chạy tiếp (danh sách lớp vẫn còn). Đóng tab thì phải bấm Đăng ký lại.

**Đăng ký từng lớp một, không gộp nhiều học phần trong một lệnh**: trang cũng chỉ cho chọn lớp của một học phần mỗi lần
(lớp chính + lớp thực hành đi kèm), nên script làm đúng như vậy. Mỗi lượt script đọc Kết quả đăng ký 1 lần, rồi với mỗi học phần
chỉ mở bảng lớp và gửi lệnh đăng ký, nghỉ giữa các học phần lâu hơn khi server phản hồi chậm.

## 5. Xử lý sự cố

| Hiện tượng | Cách xử lý |
|---|---|
| Console báo `Hãy chạy trên https://regist.hvnh.edu.vn/` | Bạn đang dán ở trang khác. Mở đúng trang đăng ký rồi dán lại. |
| Không dán được vào Console | Gõ `allow pasting`, Enter, rồi dán lại. |
| Log báo *Phiên đăng nhập hết hạn* | Nhập tài khoản ở mục **Tài khoản** của bảng rồi bấm Đăng ký lại (không cần tải lại trang). |
| Log báo *Đăng nhập thất bại* | Kiểm tra lại tên đăng nhập / mật khẩu (thử đăng nhập tay trên trang). Script không tự thử lại để tránh khóa tài khoản. |
| Log báo *không đúng dạng mã lớp* | Kiểm tra lại Mã LHP (dạng `261FIN17A03`), không có khoảng trắng hay ký tự lạ. |
| Log báo *Không tìm thấy học phần* | Học phần không có trong danh sách được mở cho bạn, hoặc mã sai. Thử **Tìm lớp** để xem. |
| Log báo *Không thấy nút đăng ký trong dòng* | Giao diện trang có thể đã đổi. Gửi log (có kèm HTML dòng) cho người phát triển. |
| File CSV mở ra bị lỗi font | Không ảnh hưởng: script chỉ đọc Mã LHP. Nếu muốn hiển thị đẹp, lưu bằng *CSV UTF-8*. |

## 6. Dành cho người phát triển

- `dkhp-auto.js`: toàn bộ script (một file, không phụ thuộc thư viện ngoài, dùng jQuery có sẵn của trang).
- `dkhp-auto.user.js`: bản Tampermonkey, **sinh tự động** từ `dkhp-auto.js` (chỉ thêm khối `==UserScript==`).
  Sửa code ở `dkhp-auto.js` rồi chạy `node build-userscript.js`; test báo lỗi nếu hai file lệch nhau.
- `dkhp-auto.test.js`: kiểm tra các hàm xử lý dữ liệu. Chạy: `node dkhp-auto.test.js`.
- Bố cục code, bất biến an toàn, quy trình sửa/test: `docs/ARCHITECTURE.md` (đọc trước khi sửa).
- Kiến trúc trang và các endpoint đã khảo sát: `docs/SITEMAP.md`; sơ đồ: `graphify-out/graph.html`.
- Luồng đăng ký của trang: `DanhSachHocPhan` → `DanhSachLopHocPhan` (form có radio từng lớp) →
  `GET /DangKyHocPhan/DangKy?Hide={id}|&acceptConflict=false&classStudyUnitConflictId=&RegistType={loại}` → JSON `{State, Obj, Msg, Obj1}`.
- Đã kiểm chứng trên cổng thật (HK02 2026-2027, 2026-11-12): loại đăng ký là chuỗi (`KH` = Kế hoạch); id học phần và id
  radio lớp là chuỗi mã hóa base64 (có `+ / =`), script nối thẳng vào URL y như trang; mã HP trên trang có chữ cuối
  (`ACT01A`, lớp `262ACT01A03`); lớp con nằm trong dòng `tr-of-{mã LHP}` (radio gọi `btnGetChildOfThis('{mã LHP}')`);
  học phần đã đăng ký không còn trong danh sách HP. Đăng ký thành công trả `Msg: "Đăng ký thành công."`.
- Hình thức đăng ký: radio `registType` trên trang (`HB` = Ngoài kế hoạch, `KH` = Kế hoạch; `HB` thấy lần đầu 2026-11-30).
  Danh sách HP theo chương trình: `GET /DangKyHocPhan/GetDanhSachHP?typeId={loại}&studyProgramId={giá trị ô #ddlStudyPrograms}`.
  Ngoài kế hoạch (`HB`) dùng chung module với Kế hoạch (`GetDanhSachHP`/`DanhSachLopHocPhan`/`DangKy` với `RegistType=HB`),
  đã kiểm chứng trên trang thật; `sim/` giả lập đúng radio `HB` đứng trước `KH`. Các endpoint `DangKiNgoaiKeHoach/...` trong
  `functionapp.js` là của bộ PSC dùng chung, trên HVNH trả 404.
- **Chốt an toàn:** đăng ký lớp khác của học phần đã có thì server *chuyển lớp*. Script không gửi nếu Kết quả đăng ký đã có
  bất kỳ lớp nào của học phần đó (so theo mã và theo chính bảng lớp của học phần).
  Thành công: trang `alert(Msg)`, ẩn bảng lớp, tải `KetQuaDangKy/0` (bản RAM, server tự nạp lại khi đăng ký thành công) — không chuyển trang.
  Script dùng `/0` mỗi lượt và chỉ đọc `/1` (DB) khi lệnh đăng ký không rõ kết quả hoặc vừa đăng nhập lại.
- Đăng nhập: `POST /Login/index` (form `username`, `password`; không captcha, không token). Sai thì trả lại trang đăng nhập, lỗi trong `.loginbox-forgot span`.
- `sim/`: giả lập server ở trạng thái cổng mở (dựng từ HTML thật), chặn mọi request trong tab. Kịch bản: lớp đầy,
  lớp thực hành (lớp con và lớp riêng cùng bảng), trùng lịch, server bận, HTTP 503, lỗi vĩnh viễn, lỗi không rõ lặp lại,
  đã có lớp khác cùng học phần, dòng "LHP hủy", lớp đầy rồi trống chỗ, id học phần mồi, học phần không có trong danh sách,
  lớp chống tải, cổng đóng rồi mở, chạy trùng tab, mất phiên rồi tự đăng nhập lại, web trả 502 liên tục, request treo (timeout),
  lệnh đăng ký đã xử lý nhưng trả 502 (không được gửi lại), sai mật khẩu, dán ở trang đăng nhập, tự xuất phiếu (PDF giả),
  tab tải lại giữa lượt (tự chạy tiếp, khóa của bản đã chết được nhận lại ngay), hỏi trước khi rời trang khi đang chạy,
  săn chỗ theo nhịp người dùng chọn và tự đổi lớp cùng học phần (trên bảng lớp thật `sim/fixtures/class-list-open.html`),
  web lỗi -> mở tab mới, tab mới nhận lượt và tab cũ tự dừng (bản Tampermonkey), mã lớp không tồn tại đứng trước
  không làm hỏng các học phần sau, Ngoài kế hoạch mở muộn (id mã hóa có `+ / =`), học phần chỉ có ở chương trình thứ 2.
  Trang chủ lúc cổng mở dựng từ HTML thật: `sim/fixtures/home-open.html` (đã xóa MSSV, họ tên, mã chương trình, lớp đã đăng ký).
- Xuất phiếu: `GET /DangKyHocPhan/InKetQuaDangKy` (link có thuộc tính `download`) trả **ảnh JPEG** (`image/jpeg`, ~110 KB,
  815×650, không có `Content-Disposition`; đã kiểm chứng 2026-11-07). Script đặt đuôi theo nội dung thật (nhận dạng byte đầu)
  rồi mới tới `Content-Type`.
- Chống chạy trùng: khóa `dkhp_lock` trong localStorage + hỏi qua `BroadcastChannel('dkhp')`; cờ đang chạy `dkhp_run` trong
  sessionStorage (riêng từng tab, còn sau khi tải lại).
- Mở tab mới khi web lỗi (chỉ bản Tampermonkey, `GM_openInTab`): ngay khi gặp 502/503/504, tab cũ ghi cờ `dkhp_takeover` + tài khoản
  vào kho GM rồi mở tab `/`. Script ở tab mới đọc cờ (1 lần), gửi `takeover` qua `BroadcastChannel`; tab cũ dừng sau request
  đang dở và nhả khóa (tab do script mở thì tự đóng, `@grant window.close`), tab mới đợi khóa trống rồi chạy. Bản Console không làm được (tab mới không có script).
  Chạy trên tab đã đăng nhập: `browser-harness < sim/run-sim.py` (bản Console) hoặc
  `DKHP_VARIANT=tm browser-harness < sim/run-sim.py` (bản Tampermonkey, chạy trong vỏ giả lập `GM_*`/`unsafeWindow`).
- Hai điểm chưa thấy dữ liệu thật được xử lý bằng cách thử nhiều cách và tự kiểm chứng:
  - **id học phần** (`unitCandidates` + `classListDoc`): lấy id từ onclick/href `GetClassStudyUnit` (dòng khớp đúng mã HP trước,
    rồi dòng chứa mã HP, cuối cùng id = mã HP), chỉ nhận bảng lớp thật sự chứa lớp cần.
  - **lớp thực hành** (`hidePlans`): lớp con trong `#tr-of-{id}`, hoặc lớp loại Thực hành/Bài tập cùng bảng, hoặc chỉ lớp chính;
    server báo lỗi về lớp đi kèm thì chuyển phương án kế tiếp.
- Lần mở cổng đầu tiên, hãy bấm **Xem thử** và gửi lại báo cáo trong clipboard để xác nhận cấu trúc thật.
