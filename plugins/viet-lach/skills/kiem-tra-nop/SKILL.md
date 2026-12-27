---
name: kiem-tra-nop
description: Kiểm tra tiểu luận trước khi nộp - xuất PDF, đếm trang, đếm chữ từng mục, tìm placeholder còn sót, khớp trích dẫn với danh mục tài liệu, kiểm mục lục và ghi chú sử dụng AI. Dùng khi người viết nói "chuẩn bị nộp", "kiểm tra lần cuối", "bài mấy trang rồi", "đủ chữ chưa", "xuất PDF". Bước 7 của quy trình Viết Lách.
allowed-tools: Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/viet-lach.mjs" *)
---

# Kiểm tra trước nộp

Làm theo `${CLAUDE_PLUGIN_ROOT}/rules.md` (đọc nếu chưa có trong phiên).

## 1. Xuất và đo

Người viết đưa PDF thì kiểm file đó, và hỏi nó xuất từ đâu (Claude Doc, Google Docs hay Word) để biết sửa ở đâu. Bản nộp ở Google Docs thì xuất bằng `download_file_content` của Google Drive (`application/pdf`); ở Word thì nhờ người viết xuất. Kiểm trên PDF, vì đó là thứ người chấm thấy.

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/viet-lach.mjs" kiem-tra-nop \
  --pdf bai.pdf --muc "1. MỞ ĐẦU" --muc "2. CƠ SỞ LÝ LUẬN" --danh-muc "TÀI LIỆU THAM KHẢO"
```

Lấy tiêu đề mục từ Doc, chép đúng nguyên văn. Con số lấy từ kết quả script, không ước lượng. Script hiểu kiểu tác giả–năm và kiểu đánh số [1]. Mục đứng sau danh mục tài liệu (phụ lục, ghi chú AI) cũng khai bằng `--muc`. Phần khớp trích dẫn là gợi ý, có thể báo nhầm **và bỏ sót**: xem lại từng mục nó báo, rồi tự đọc mọi trích dẫn trong bài, so tên và từng năm với danh mục.

## 2. Đối chiếu với đề

Dùng *Yêu cầu của đề* trong tab Ghi nhớ của Claude Doc. Số trang tính phần nào (có gồm bìa, mục lục, danh mục không) thì theo đề; đề không nói thì báo cả hai cách tính.

- [ ] Mọi ý trong tab Dàn ý đã vào bài, hoặc người viết đã quyết định bỏ
- [ ] Bài viết đúng luận điểm đã chốt, có trả lời phản đối mạnh nhất hoặc nêu nó ở phần hạn chế
- [ ] Độ dài, cấu trúc, các mục bắt buộc
- [ ] Trang bìa, font, cỡ chữ, giãn dòng, lề, đánh số trang
- [ ] Mục lục khớp tiêu đề và số trang trong PDF
- [ ] Không còn placeholder, chữ đỏ, comment chưa xử lý, nhãn `(cần nguồn)` `(Claude gợi)` `(từ hồ sơ)` `(cần bạn kể)`, dòng *Đề cần*, *Vào bài* hay câu hỏi của Claude. Xoá nhãn `(cần nguồn)` mà không thêm nguồn thì vẫn là chưa đạt
- [ ] Người thật trong bài không bị nhận ra qua tên, nơi ở, trường, nghề, ảnh, tên file, hay quan hệ với tên người viết trên bìa; hoặc họ đã đồng ý
- [ ] Trích dẫn và danh mục khớp hai chiều
- [ ] Mở từng link và DOI trong danh mục: đều ra đúng bài
- [ ] Chạy lại `kiem-nguon` cho từng nguồn: không còn nguồn bị rút, lệch thông tin hoặc chưa rõ; nguồn "không thấy" đã được xác nhận bằng trang gốc
- [ ] Chạy lại `kiem-trich` với `--bai` là **câu cuối cùng trong PDF**, vì bước 4 kiểm khi mới có dàn ý. Câu gốc lấy từ `bang-chung/cau-goc.md`, thiếu thì mở PDF tìm lại. Mọi câu gốc đã khớp nguyên văn hoặc ghi rõ là kiểm bằng mắt; cảnh báo còn lại đã được đọc và giải thích
- [ ] Mọi câu trích đã qua `viet-lach:kiem-chung-trich-dan`, không còn "chưa kiểm" hay "không đạt". Bài chưa qua bước 4 thì làm ngay cho các câu trong PDF
- [ ] Không còn đề xuất đang mở trong Claude Doc và bản nộp (kể cả của người khác), không còn comment chờ trả lời
- [ ] Tên file và cách nộp đúng yêu cầu

Xem PDF bằng mắt (dựng ảnh từng trang bằng `pdftoppm`) để thấy bảng vỡ, tiêu đề rơi cuối trang.

**Một lượt đọc độc lập.** Phiên đã cùng viết và sửa bài thì dễ bỏ sót lỗi của chính mình. Bài nào cũng mời lượt này: giao cho **đúng một** subagent mới đọc PDF như một giảng viên khó tính, chỉ đưa đề và bài, và nhận về tối đa 7 chỗ yếu nhất. Chạy khi PDF gần như bản cuối, đã sửa hết lỗi mà script báo, và còn đủ giờ để sửa tiếp. Nói trước là tốn thêm hạn mức. Đã có quyền `agent` thì làm luôn; chưa có thì hỏi riêng cho lượt này. Bài có người thật thì chỉ đưa bản đã ẩn danh. Lượt này xét lập luận, không thay việc đối chiếu nguồn. Không làm thì báo cáo ghi "chưa có ai đọc độc lập" ở *Chưa kiểm được*. Cách giao và cách nhận kết quả: `${CLAUDE_PLUGIN_ROOT}/skills/tieu-luan/references/subagent.md`, mục "Lượt đọc độc lập". Người viết quyết định sửa chỗ nào.

## 3. Ghi chú sử dụng AI

So ghi chú trong bài với những gì đã làm thật: phần *Claude đã góp gì* trong tab Ghi nhớ, và các ý còn nhãn `(Claude gợi)` trong tab Dàn ý. Bài chưa có ghi chú, hoặc ghi chú nói nhẹ hơn thực tế, thì báo người viết và đề xuất câu đúng. Đề không có quy định thì nhắc hỏi giảng viên.

## 4. Báo cáo

Dòng đầu: nộp được chưa. Rồi **Phải sửa** (nặng trước, mỗi lỗi kèm vị trí và cách sửa), **Chưa kiểm được** (kèm lý do), cuối cùng gộp các mục đạt trong một dòng. Không nhắc một lỗi hai lần. Không đọc được *Claude đã góp gì* thì nói vậy, không suy ra. Sửa theo mục 5. Người viết tự đọc lại toàn bài và tự nộp.

## 5. Sửa lỗi: nhất quán mà không bịa

Chỉ sửa bằng thứ đã có: lời người viết kể, câu gốc trong nguồn, dàn ý đã chốt. Không có gì để sửa thì hạ mức chắc chắn hoặc bỏ ý, không viết thêm cho kín.

Lỗi do agent hay script báo thì mở đúng chỗ đó xem trước. Báo nhầm thì giữ nguyên bài và nói vì sao. Rồi phân loại:

| Lỗi | Sửa bằng | Không được |
|---|---|---|
| Thiếu hoặc sai chi tiết trong chuyện kể | Hỏi người viết. Không nhớ thì nói là không nhớ, hoặc bỏ | Đoán cho hợp mạch |
| Câu trích nói quá nguồn | Mở lại câu gốc, viết về đúng mức | Tìm nguồn khác chỉ để giữ câu cũ |
| Ý chưa có nguồn | Tìm nguồn rồi kiểm như bước 4, ghi là suy luận của người viết, hoặc bỏ | Gắn tạm bài gần giống, hay chỉ xoá nhãn |
| Lập luận nhảy cóc | Thu hẹp ý, hoặc chuyển sang phần hạn chế | Thêm câu nối nghe hợp lý mà không có căn cứ |
| Hai chỗ nói khác nhau | Theo điều người viết chốt sau cùng trong Ghi nhớ. Không rõ thì hỏi | Tự chọn một bên |
| Câu chữ, định dạng | Theo *Phong cách* trong Ghi nhớ | Tiện tay viết lại cả đoạn |

Làm theo thứ tự:

1. **Gom hết lỗi rồi mới sửa**, lỗi luận điểm trước, câu chữ sau. Luận điểm không đứng được thì quay lại `viet-lach:dung-lap-luan`.
2. **Lần theo ý.** Tìm mọi chỗ trong bài dùng cùng ý, con số, tên gọi hay chi tiết đó: mở đầu, phân tích, đề xuất, kết luận, tiêu đề, danh mục. Kê ra cho người viết, đổi một chỗ thì soát đủ các chỗ kia.
3. **Đổi ít chữ nhất**, qua `viet-lach:sua-bai-docs`: "trước → sau", kèm căn cứ là câu gốc hay lời kể nào. Người viết duyệt rồi mới vào bài. Đề không cho Claude sửa chữ thì chỉ nói câu đó vướng gì.
4. **Kiểm phần vừa sửa:** câu có trích dẫn thì chạy lại `kiem-trich`, rồi soát theo danh sách cuối `${CLAUDE_PLUGIN_ROOT}/skills/sua-bai-docs/references/phong-cach.md`. Tab Dàn ý, Ghi nhớ và ghi chú dùng AI cập nhật theo.
5. Xuất lại PDF, chạy lại script từ đầu.

**Sát giờ nộp:** không thêm ý mới, không thêm nguồn chưa kiểm. Hạ mức hoặc cắt là an toàn nhất. Lỗi chưa kịp sửa thì nói rõ với người viết, không giấu.
