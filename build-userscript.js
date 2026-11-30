// Sinh bản Tampermonkey (dkhp-auto.user.js) từ bản Console (dkhp-auto.js): chỉ thêm khối khai báo ==UserScript==.
// Sửa code ở dkhp-auto.js rồi chạy: node build-userscript.js   (test sẽ báo lỗi nếu quên chạy)
const fs = require('fs');
const HEADER = `// ==UserScript==
// @name         DKHP Auto — đăng ký học phần HVNH
// @namespace    dkhp-auto
// @version      1.4.0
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
`;
const build = () => HEADER + fs.readFileSync(__dirname + '/dkhp-auto.js', 'utf8');
module.exports = { build };
if (require.main === module) {
  fs.writeFileSync(__dirname + '/dkhp-auto.user.js', build());
  console.log('Đã ghi dkhp-auto.user.js');
}
