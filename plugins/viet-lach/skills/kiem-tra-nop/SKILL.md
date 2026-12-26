---
name: kiem-tra-nop
description: Kiểm tra tiểu luận trước khi nộp - xuất PDF, đếm trang, đếm chữ từng mục, tìm placeholder còn sót, khớp trích dẫn với danh mục tài liệu, kiểm mục lục và ghi chú sử dụng AI. Dùng khi người viết nói "chuẩn bị nộp", "kiểm tra lần cuối", "bài mấy trang rồi", "đủ chữ chưa", "xuất PDF". Bước 7 của quy trình Viết Lách.
allowed-tools: mcp__plugin_viet-lach_web__ghi Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/viet-lach.mjs" *)
---

# Kiểm tra trước nộp

Làm theo `${CLAUDE_PLUGIN_ROOT}/rules.md` (đọc nếu chưa có trong phiên).

## 1. Xuất và đo

Xuất PDF từ Google Doc bằng `download_file_content` của Google Drive (`application/pdf`). Kiểm trên PDF, vì đó là thứ người chấm thấy.

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/viet-lach.mjs" kiem-tra-nop \
  --pdf bai.pdf --muc "1. MỞ ĐẦU" --muc "2. CƠ SỞ LÝ LUẬN" --danh-muc "TÀI LIỆU THAM KHẢO"
```

Lấy tiêu đề mục từ Doc, chép đúng nguyên văn. Con số lấy từ kết quả script, không ước lượng. Script hiểu kiểu tác giả–năm và kiểu đánh số [1]. Mục đứng sau danh mục tài liệu (phụ lục, ghi chú AI) cũng khai bằng `--muc`. Phần khớp trích dẫn là gợi ý: mở bài xem lại từng mục nó báo.

## 2. Đối chiếu với đề

Dùng danh sách yêu cầu từ `viet-lach:doc-de`. Số trang tính phần nào (có gồm bìa, mục lục, danh mục không) thì theo đề; đề không nói thì báo cả hai cách tính.

- [ ] Mọi ý trong dàn bài đã vào bài, hoặc người viết đã quyết định bỏ
- [ ] Bài viết đúng luận điểm trong bản lập luận đã chốt, có trả lời phản đối mạnh nhất hoặc nêu nó ở phần hạn chế
- [ ] Độ dài, cấu trúc, các mục bắt buộc
- [ ] Trang bìa, font, cỡ chữ, giãn dòng, lề, đánh số trang
- [ ] Mục lục khớp tiêu đề và số trang trong PDF
- [ ] Không còn placeholder, chữ đỏ, comment chưa xử lý
- [ ] Trích dẫn và danh mục khớp hai chiều
- [ ] Chạy lại `kiem-nguon`: không còn nguồn bị rút, lệch thông tin hoặc chưa rõ; nguồn "không thấy" đã được xác nhận bằng trang gốc
- [ ] Mọi `quote` đã khớp nguyên văn hoặc ghi rõ là kiểm bằng mắt; cảnh báo còn lại đã được đọc và giải thích
- [ ] Mọi câu trích đã qua `viet-lach:kiem-chung-trich-dan`, không còn `chua_kiem` hay `khong_dat`
- [ ] Không còn đề xuất đang mở trong Google Doc (kể cả của người khác), không còn mục `pending` hoặc `approved` trên website
- [ ] Tên file và cách nộp đúng yêu cầu

Xem PDF bằng mắt (dựng ảnh từng trang bằng `pdftoppm`) để thấy bảng vỡ, tiêu đề rơi cuối trang.

## 3. Ghi chú sử dụng AI

So ghi chú trong bài với những gì đã làm thật: lịch sử `changes` trên website cho biết bao nhiêu câu do AI đề xuất và đã áp dụng. Các ý đánh dấu `[CLAUDE GỢI Ý]` trong bản lập luận cũng phải được kể tới. Ghi chú nói nhẹ hơn thực tế thì báo người viết và đề xuất câu đúng. Đề không có quy định thì nhắc hỏi giảng viên.

## 4. Báo cáo

Mỗi mục một dòng: **đạt**, **chưa đạt** (kèm vị trí) hoặc **chưa kiểm được** (kèm lý do). Sửa gì cũng qua `viet-lach:sua-bai-docs`, rồi xuất lại PDF và kiểm lại từ đầu. Người viết tự đọc lại toàn bài và tự nộp.
