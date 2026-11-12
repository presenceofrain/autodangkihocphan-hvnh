# Hướng dẫn cho agent

Trước khi sửa code, đọc `docs/ARCHITECTURE.md` (bố cục `dkhp-auto.js`, bất biến an toàn, quy trình build/test/sim)
và `docs/SITEMAP.md` (cấu trúc trang regist.hvnh.edu.vn) thay vì đọc cả file script.

- `crawl/` và `mau-dang-ky.csv` trên máy có dữ liệu cá nhân: không commit.
- Sửa `dkhp-auto.js` xong: `node build-userscript.js && node dkhp-auto.test.js`.
