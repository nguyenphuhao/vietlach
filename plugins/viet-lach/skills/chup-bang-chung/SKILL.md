---
name: chup-bang-chung
description: Tạo ảnh trang PDF của nguồn có tô vàng chỗ được trích và tô xanh chỗ cần lưu ý, để người viết nhìn tận mắt câu gốc. Dùng khi người viết nói "cho xem chỗ đó trong bài gốc", "chụp bằng chứng", "đánh dấu trong PDF", hoặc sau khi kiểm chứng trích dẫn. Bước 5 của quy trình Viết Lách.
allowed-tools: Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/viet-lach.mjs" *)
---

# Chụp bằng chứng

Làm theo `${CLAUDE_PLUGIN_ROOT}/rules.md` (đọc nếu chưa có trong phiên).

## Tạo ảnh

Ảnh lưu vào `~/viet-lach/bai/<id bài>/`.

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/viet-lach.mjs" bang-chung \
  --pdf "/đường/dẫn/nguồn.pdf" --trang-pdf 7 --trang-in 215 \
  --vang "cụm từ được trích, chép đúng từ trang" \
  --xanh "cụm từ cần lưu ý" \
  --chu-thich "Tác giả (năm)" \
  --ra "$HOME/viet-lach/bai/<id bài>/tac-gia-2020-tr215.png"
```

- `--vang` và `--xanh` lặp lại được. Mặc định cắt quanh chỗ tô; `--ca-trang` để giữ cả trang.
- Tên ảnh chỉ gồm chữ không dấu, số, `.`, `_`, `-`.
- Thiếu Pillow hoặc poppler thì xem `${CLAUDE_PLUGIN_ROOT}/skills/tieu-luan/references/cai-dat.md`.

## Khi báo KHÔNG TÌM THẤY

Script so từng từ theo đúng thứ tự PDF lưu. Xem thứ tự đó bằng `pdftotext -f N -l N -bbox-layout file.pdf -`, vì:
- bảng thường được đọc theo cột, nên một hàng nhìn liền mạch lại không liền trong PDF: tô từng ô;
- từ bị ngắt dòng bằng gạch nối thành hai từ: tách thành hai cụm;
- lớp chữ bị hỏng (`pdftotext` ra ký tự lạ dù nhìn trên màn hình vẫn đúng) hoặc trang quét không có lớp chữ: báo người viết, không tự vẽ khung áng chừng.

Không tìm thấy cũng có thể nghĩa là **câu trích không có trên trang đó**. Kiểm tra khả năng này trước khi đổi cụm từ cho khớp.

## Sau khi tạo

Mở ảnh ra xem: đúng câu, đúng trang, chữ đọc được. Đưa ảnh cho người viết xem ngay trong phiên, và ghi trang in, trang PDF vào tab Nguồn. Claude Doc nhận được ảnh tải lên thì chèn vào dưới bảng Nguồn, kèm chú thích tác giả, năm, trang.
