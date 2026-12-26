# Cài đặt (macOS)

Chỉ cần khi một lệnh báo thiếu. Quy trình brainstorm không cần cài gì ngoài Node.

Cài phần mềm là thay đổi máy của người dùng: in đúng lệnh sẽ chạy, nói nó cài gì, và chờ đồng ý.

| Thiếu | Dùng cho | Lệnh |
|---|---|---|
| Node ≥ 20.9 | mọi lệnh | `brew install node` (đang dùng nvm, fnm, volta thì cài qua công cụ đó) |
| poppler (`pdftotext`, `pdftoppm`) | `kiem-trich`, `bang-chung`, `kiem-tra-nop` | `brew install poppler` |
| qpdf | nén PDF quá lớn | `brew install qpdf` |
| Python 3 | các lệnh đọc PDF | `brew install python` |
| Pillow | `bang-chung` | `node "${CLAUDE_PLUGIN_ROOT}/scripts/viet-lach.mjs" cai-dat` |

Chưa có Homebrew thì người dùng tự cài theo https://brew.sh, vì cần mật khẩu máy.

Connector cần bật trong Claude: **Claude Docs** (bắt buộc), Google Drive (lưu PDF nguồn), Google Docs (khâu định dạng), web lớp và Claude in Chrome (nếu có).

Trên máy chỉ có `~/viet-lach/`: `bai/` giữ link của từng bài, `rules.md` nếu họ đã sửa quy tắc, `.venv/`. Đổi chỗ bằng biến môi trường `VIET_LACH_HOME`.
