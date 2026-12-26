---
name: chup-bang-chung
description: Tạo ảnh trang PDF của nguồn có tô vàng chỗ được trích và tô xanh chỗ cần lưu ý, để người viết nhìn tận mắt câu gốc. Dùng khi người viết nói "cho xem chỗ đó trong bài gốc", "chụp bằng chứng", "đánh dấu trong PDF", hoặc sau khi kiểm chứng trích dẫn. Bước 5 của quy trình Viết Lách.
allowed-tools: Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/viet-lach.mjs" *)
---

# Chụp bằng chứng

Làm theo `${CLAUDE_PLUGIN_ROOT}/rules.md` (đọc nếu chưa có trong phiên).

## Nguồn không phải PDF

Lệnh chụp chỉ đọc PDF có lớp chữ, nên đổi sang PDF trước:

| Nguồn | Cách đổi |
|---|---|
| Word | macOS: `textutil -convert html -encoding UTF-8 a.docx -output a.html`, rồi in HTML ra PDF bằng Chrome: `--headless=new --no-pdf-header-footer --print-to-pdf=a.pdf file:///.../a.html`. Máy khác: nhờ người viết xuất PDF từ Word |
| Google Docs | Xuất `application/pdf` bằng công cụ Google Drive |
| Trang web | In trang ra PDF, ghi ngày truy cập vào chú thích |
| Bản quét, ảnh chụp sách | Không có lớp chữ nên không tô tự động. Người viết tự tô, hoặc nhận dạng chữ trước |
| Bản chữ toàn văn (không có trang) | Không chụp. Lấy PDF gốc theo `viet-lach:lay-nguon` |

PDF tự đổi có thể ngắt trang khác bản gốc: **không dùng số trang của nó để trích**. Nguồn không có số trang ổn định thì trích theo tên mục và số đoạn.

## Tạo ảnh

Ảnh lưu vào `bang-chung/` trong thư mục của bài. `<thư mục bài>` là đường dẫn Bước 0 in ra ở dòng "Thư mục".

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/viet-lach.mjs" bang-chung \
  --pdf "/đường/dẫn/nguồn.pdf" --trang-pdf 7 --trang-in 215 \
  --vang "cụm từ được trích, chép đúng từ trang" \
  --xanh "cụm từ cần lưu ý" \
  --chu-thich "Tác giả (năm)" \
  --ra "<thư mục bài>/bang-chung/tac-gia-2020-tr215.png"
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

Mở ảnh ra xem: đúng câu, đúng trang, chữ đọc được. Rồi gắn vào Claude Doc, ngay chỗ ý được trích.

## Gắn ảnh vào Claude Doc

Đọc `guide` với `topic.uploads` của connector Claude Docs. Ba bước: tải ảnh lên Doc bằng công cụ `upload_asset` của Claude Artifacts, tạo `blob` từ mã nhận được, rồi chèn `![mô tả](blob/<mã>)`.

- **Tab Dàn ý:** thêm một mục bấm để mở ngay **dưới** ý đó, không sửa chữ của người viết:

```markdown
<details><summary>Xem bằng chứng: Tác giả (năm), tr. 215</summary>

Vàng là chỗ đỡ cho ý trên. Xanh là chỗ cần lưu ý: <nói rõ lưu ý gì>.

![Trang 215, tô vàng câu ...](blob/<mã>)

[Mở bài gốc](<link>)

</details>
```

- **Tab Bài viết:** không chèn ảnh giữa đoạn văn. Link ở phần trích dẫn trỏ tới bằng chứng trong Doc.
- **Bản nộp:** không có ảnh và dòng "Xem bằng chứng".
- Chỉ làm cho câu gánh ý quan trọng, mỗi ý một ảnh. Comment không chèn được ảnh.
- Doc sắp được chia sẻ thì nhắc người viết: người xem cũng thấy các ảnh chụp trang này.
- Đọc lại mục vừa chèn để chắc ảnh đã vào. Không tải lên được thì gửi ảnh trong phiên và nói rõ.
