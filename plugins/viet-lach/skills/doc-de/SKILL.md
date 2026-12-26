---
name: doc-de
description: Đọc đề tiểu luận, yêu cầu, hạn nộp, thang điểm, bài mẫu và slide giảng viên, rồi tạo ngay Claude Doc có khung bài và câu hỏi brainstorm cho từng mục. Dùng khi người viết đưa đề bài, hỏi "đề yêu cầu gì", "hạn nộp khi nào", "trình bày thế nào", hoặc bắt đầu một bài mới. Bước 1 của quy trình Viết Lách.
allowed-tools: Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/viet-lach.mjs" *)
---

# Đọc đề

Làm theo `${CLAUDE_PLUGIN_ROOT}/rules.md` (đọc nếu chưa có trong phiên).

## Chuẩn bị thư mục

Biết tên bài là tạo thư mục trước, chưa cần link Doc: `node "${CLAUDE_PLUGIN_ROOT}/scripts/viet-lach.mjs" bai "<id>" --ten "<tên bài>" --nganh "<ngành>" --buoc 1`. Đề và slide để ở `de/`; file có sẵn trên máy thì chép vào, giữ nguyên bản gốc. Cấu trúc: `${CLAUDE_PLUGIN_ROOT}/skills/tieu-luan/references/thu-muc.md`.

## Tìm tài liệu

Nếu phiên có MCP của web lớp, tìm công cụ theo tên cuối: `han_nop`, `mon_hoc`, `tim_tai_lieu`, `doc_tai_lieu`, `tai_tai_lieu`. Lấy: đề, hướng dẫn trình bày, bài mẫu, slide liên quan. Không có MCP thì xin người viết đưa file.

Đọc hết từng tài liệu. Bản chữ trích thiếu hoặc lỗi thì tải file gốc về đọc. Phần không đọc được thì nói rõ trang nào.

## Rút ra từ đề

1. **Yêu cầu bắt buộc:** mỗi dòng kèm vị trí (tài liệu, trang/mục). Gồm nội dung, cấu trúc, độ dài, chuẩn trích dẫn, trình bày, cách nộp.
2. **Hạn nộp**, và nguồn của hạn đó. Hai nơi ghi khác nhau thì nêu cả hai.
3. **Quy định về dùng AI**, chép nguyên văn, rồi đối chiếu với việc Claude sắp làm. Không thấy thì ghi "đề không nói", không suy ra là được phép. Ghi vào Ghi nhớ một dòng *Claude được làm gì trong bài này* theo bảng ở `viet-lach:tieu-luan`, mục "Phạm vi dùng AI".
4. **Chỗ đề mâu thuẫn, thiếu hoặc có lỗi:** soạn sẵn thành câu hỏi gửi giảng viên, dùng "Thưa thầy/cô" khi chưa biết xưng hô.
5. **Khác biệt giữa bài mẫu và đề:** đề được ưu tiên, bài mẫu chỉ để tham khảo.

Không đoán tiêu chí chấm. Suy ra từ thang điểm thì ghi rõ là suy ra.

## Đề có khảo sát

Đề yêu cầu cỡ mẫu thì đọc `${CLAUDE_PLUGIN_ROOT}/skills/dung-lap-luan/references/co-mau.md`.

## Tạo Claude Doc ngay

Đọc xong đề là tạo Doc liền, trong cùng lượt: khung theo đúng cấu trúc của đề, dòng *Đề cần* và câu hỏi brainstorm cho từng mục. Cách làm: `${CLAUDE_PLUGIN_ROOT}/skills/tieu-luan/references/claude-docs.md`. Năm phần kết quả ở trên nằm trong tab Ghi nhớ.

Gửi link kèm tối đa ba điều cần biết ngay: hạn nộp, chỗ đề mâu thuẫn, câu cần hỏi giảng viên. Rồi mời họ trả lời câu nào dễ nhất trước.
