# Graph Report - crawl  (2026-11-30)

## Corpus Check
- 1 files · ~7,905 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 120 nodes · 215 edges · 11 communities (7 shown, 4 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 15 edges (avg confidence: 0.94)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Tiện ích functionapp.js
- Hàm đăng ký PSC cũ
- Săn chỗ, đổi lớp & lệnh DangKy
- Hình thức & danh sách HP
- Đăng ký nguyện vọng
- Kết quả & Hủy
- Chương trình đào tạo
- Đăng nhập & phiên
- Danh sách HP mở lớp
- Trang thời khóa biểu
- Tra cứu học phần

## God Nodes (most connected - your core abstractions)
1. `DialogAlert()` - 23 edges
2. `ProgressHide()` - 23 edges
3. `ProgressShow()` - 20 edges
4. `DanhSachHocPhanDaDangKi()` - 8 edges
5. `GET /DangKyHocPhan/DangKy?Hide=&acceptConflict=&classStudyUnitConflictId=&RegistType=` - 8 edges
6. `GET /DangKyHocPhan/GetDanhSachHP?typeId=&studyProgramId=` - 7 edges
7. `Trang / Đăng ký học phần` - 7 edges
8. `XoaHocPhan()` - 6 edges
9. `dkhp-auto.js dùng luồng này (hình thức × chương trình, chốt an toàn)` - 6 edges
10. `GET /DangKyHocPhan/DanhSachLopHocPhan?id=&registType=` - 6 edges

## Surprising Connections (you probably didn't know these)
- `doSubmit() → #chk_hidden → btnRegist_Click` --references--> `doSubmit()`  [INFERRED]
  SITEMAP.md → functionapp.js
- `GET /DangKyHocPhan/HuyDangKy?id= → {Msg}` --references--> `ConfirmDelete()`  [INFERRED]
  SITEMAP.md → functionapp.js
- `GET /DangKyHocPhan/DanhSachLopHocPhan?id=&registType=` --references--> `/DangKyHocPhan/DanhSachLopHocPhan`  [INFERRED]
  SITEMAP.md → home.html
- `GET /DangKyHocPhan/GetDanhSachHP?typeId=&studyProgramId=` --references--> `/DangKyHocPhan/GetDanhSachHP`  [INFERRED]
  SITEMAP.md → home.html
- `GET /DangKyHocPhan/GetDanhSachHP?typeId=&studyProgramId=` --references--> `GetDanhSachHP`  [INFERRED]
  SITEMAP.md → home.html

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Wishlist Registration Flow** — dangkynguyenvong_hienthiketquadangkynguyenvong, dangkynguyenvong_luudangkynguyenvong, dangkynguyenvong_xoadangkynguyenvong [INFERRED 0.90]
- **Luồng đăng ký học phần (hình thức → chương trình → HP → lớp → DangKy → Kết quả)** — sitemap_registtype_radio, sitemap_getdanhsachhp, sitemap_getclassstudyunit, sitemap_danhsachlophocphan, sitemap_dangky_endpoint, sitemap_ketquadangky [EXTRACTED 1.00]

## Communities (11 total, 4 thin omitted)

### Community 0 - "Tiện ích functionapp.js"
Cohesion: 0.08
Nodes (8): DangKyGhiDanh(), GetThoiKhoaBieu(), KetQuaGhiDanh(), LoadWeek(), StudentStudyProgram_GhiDanh(), XacNhanDangKyGhiDanh(), XacNhanXoaGhiDanh(), XoaGhiDanh()

### Community 1 - "Hàm đăng ký PSC cũ"
Cohesion: 0.19
Nodes (27): AjaxChonHocPhanDangKiLai(), AjaxDangKiHocPhan(), AjaxDangKiHocPhanCaiThien_(), AjaxDangKiHocPhanHocLai(), AjaxDangKiHocPhanTre(), AjaxDanhSachLopTheoKeHoach(), AnhiendsChon(), DanhSachHocPhanDaDangKi() (+19 more)

### Community 2 - "Săn chỗ, đổi lớp & lệnh DangKy"
Cohesion: 0.14
Nodes (20): /DangKyHocPhan/DanhSachLopHocPhan, doSubmit(), GetClassStudyUnit, id base64 có + / = nối thẳng vào URL, btnGetChildOfThis(mã LHP), Bảng lớp (radio theory, disabled khi đầy, lớp con tr-of-{LHP}), Script trong response bảng lớp: btnRegist_Click, XuLyTrungLich, btnGetChildOfThis, URL DangKy, GET /DangKyHocPhan/DangKy?Hide=&acceptConflict=&classStudyUnitConflictId=&RegistType= (+12 more)

### Community 3 - "Hình thức & danh sách HP"
Cohesion: 0.14
Nodes (18): /DangKyHocPhan/DanhSachHocPhan, /DangKyHocPhan/GetDanhSachHP, btnRegistType_Click, GetDanhSachHP, Anti-load gate (cookie C3VK, 300s), btnRegistType_Click('KH') lúc tải đầu, Crawl lại 2026-11-12 (chỉ đọc): cấu trúc khớp, functionapp.js không đổi, GET /DangKyHocPhan/DanhSachHocPhan?typeId= (+10 more)

### Community 4 - "Đăng ký nguyện vọng"
Cohesion: 0.29
Nodes (8): HienThiKetQuaDangKyNguyenVong, LuuDangKyNguyenVong, XoaDangKyNguyenVong, /DangKyNguyenVong/KetQuaDangKyNguyenVong, /DangKyNguyenVong/LuuDangKyNguyenVong, /DangKyNguyenVong/XoaDangKyNguyenVong, KetQua/Luu/XoaDangKyNguyenVong (CurriculumID, ScheduleStudyUnitID), /DangKyNguyenVong

### Community 5 - "Kết quả & Hủy"
Cohesion: 0.38
Nodes (7): ConfirmDelete, /DangKyHocPhan/HuyDangKy, /DangKyHocPhan/KetQuaDangKy, ConfirmDelete(), GetClassStudyUnitRegisted, GET /DangKyHocPhan/HuyDangKy?id= → {Msg}, GET /DangKyHocPhan/KetQuaDangKy/{0=cache,1=DB}

### Community 6 - "Chương trình đào tạo"
Cohesion: 0.67
Nodes (3): XemHPChuaTichLuy, /ChuongTrinhDaoTao/XemHocPhanChuaTichLuy, /ChuongTrinhDaoTao

## Knowledge Gaps
- **18 isolated node(s):** `/DangKyNguyenVong/XoaDangKyNguyenVong`, `XemHPChuaTichLuy`, `id base64 có + / = nối thẳng vào URL`, `jQuery EasyUI $.messager.confirm`, `Mã LHP: kỳ + mã HP (chữ cuối) + nhóm (262ENG03A01)` (+13 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 39 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `doSubmit()` connect `Săn chỗ, đổi lớp & lệnh DangKy` to `Tiện ích functionapp.js`?**
  _High betweenness centrality (0.307) - this node is a cross-community bridge._
- **What connects `/DangKyNguyenVong/XoaDangKyNguyenVong`, `XemHPChuaTichLuy`, `id base64 có + / = nối thẳng vào URL` to the rest of the system?**
  _18 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Tiện ích functionapp.js` be split into smaller, more focused modules?**
  _Cohesion score 0.08275862068965517 - nodes in this community are weakly interconnected._
- **Why does `GET /DangKyHocPhan/DangKy?Hide=&acceptConflict=&classStudyUnitConflictId=&RegistType=` connect `Săn chỗ, đổi lớp & lệnh DangKy` to `Kết quả & Hủy`?**
  _High betweenness centrality (0.208) - this node is a cross-community bridge._
- **Should `Săn chỗ, đổi lớp & lệnh DangKy` be split into smaller, more focused modules?**
  _Cohesion score 0.13852813852813853 - nodes in this community are weakly interconnected._
- **Should `Hình thức & danh sách HP` be split into smaller, more focused modules?**
  _Cohesion score 0.13725490196078433 - nodes in this community are weakly interconnected._