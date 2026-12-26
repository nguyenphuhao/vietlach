---
name: kiem-chung-trich-dan
description: Đối chiếu từng câu trích dẫn trong bài với toàn văn nguồn gốc theo 4 câu hỏi (khái niệm, mẫu, chiều và độ mạnh, sơ cấp hay thứ cấp), ghi trang in và trang PDF. Dùng khi người viết hỏi "trích thế này đúng chưa", "kiểm tra trích dẫn", "nguồn có nói vậy không", "khoảng trống nghiên cứu", hoặc trước khi nộp bài. Bước 4 của quy trình Viết Lách.
allowed-tools: mcp__plugin_viet-lach_web__ghi Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/viet-lach.mjs" *)
---

# Kiểm chứng trích dẫn

Làm theo `${CLAUDE_PLUGIN_ROOT}/rules.md` (đọc nếu chưa có trong phiên).

## Cách làm

1. Đọc bài, lập danh sách mọi câu có trích dẫn, kể cả câu nêu số liệu mà không trích.
2. Với từng câu, mở **toàn văn** nguồn và tìm đúng đoạn làm căn cứ. Tóm tắt (abstract) không đủ: phần kết quả thường kèm điều kiện mà tóm tắt bỏ qua.
   **Chép câu làm căn cứ nguyên văn vào `quote`**, đúng ngôn ngữ của nguồn, ít nhất 5 từ. Chép từ toàn văn, không viết lại theo trí nhớ. Lược bớt thì dùng `...`. Căn cứ là số trong bảng thì để `quote` trống và dùng ảnh ở bước 5.

   Ghi vào `evidence` rồi kiểm bằng máy:

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/viet-lach.mjs" kiem-trich "<id bài>" bc-1 "/đường/dẫn/nguồn.pdf"
```

   - KHÔNG THẤY TRONG PDF: câu gốc đang sai, hoặc nhầm file. Đọc lại nguồn; không sửa câu gốc cho tới khi khớp mà không nhìn trang.
   - CHƯA RÕ: PDF quét hoặc hỏng lớp chữ. Nhìn trang bằng mắt và nói rõ là kiểm bằng mắt.
   - "Cần đọc lại": bài đang nói khác câu gốc về số, chiều, nhân quả, phủ định hoặc mức chắc chắn. Đây là dấu hiệu từ việc so chữ, có thể báo nhầm, và **không có cảnh báo cũng chưa phải là đúng**. Bốn câu hỏi dưới đây vẫn phải tự trả lời.

3. Trả lời 4 câu hỏi, mỗi câu có `result` và `note`:

| Khoá | Câu hỏi | Bẫy hay gặp |
|---|---|---|
| `concept` | Cùng khái niệm? | "Áp lực học tập" không phải "kiệt sức"; "kỳ vọng" không phải "kiểm soát" |
| `population` | Cùng đối tượng, cùng loại mẫu? | Sinh viên thay cho học sinh, nước khác, mẫu lâm sàng |
| `direction` | Cùng chiều và độ mạnh? | Tương quan thô còn, mô hình đã hiệu chỉnh thì mất; viết "gây ra" cho nghiên cứu cắt ngang |
| `primary` | Sơ cấp hay thứ cấp? | Trích con số mà bài này lấy lại từ bài khác |

   `result` là `dat`, `luu_y`, `khong_dat` hoặc `chua_kiem`. Chưa có toàn văn thì là `chua_kiem`, không đoán.

4. Ghi cả **trang in** (số in trên giấy, dùng để trích) và **trang PDF** (để mở nhanh).

Nguồn không ủng hộ một luận cứ trong bản lập luận thì đó là việc của bước 2, không phải của câu chữ: quay lại `viet-lach:dung-lap-luan`, phần 6.

## Câu "khoảng trống nghiên cứu"

"Chưa có nghiên cứu nào..." là câu dễ sai nhất. Tìm lại bằng cả tiếng Việt và tiếng Anh, ghi đã tìm ở đâu, từ khoá gì, ngày nào. Thường nên viết hẹp lại: "trong phạm vi tài liệu người viết tiếp cận được...".

## Kết quả

Báo người viết theo thứ tự nặng trước: câu không đạt, câu cần lưu ý, câu chưa kiểm được, rồi số câu đạt. Mỗi câu có vấn đề kèm đoạn gốc và vị trí.

Ghi từng câu vào `evidence` (dùng `viet-lach:dong-bo-web`), cập nhật `citedIn` của nguồn. Muốn sửa câu trong bài thì qua `viet-lach:sua-bai-docs`, không sửa ngay ở bước này.
