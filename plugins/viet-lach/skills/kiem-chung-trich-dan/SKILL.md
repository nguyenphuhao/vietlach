---
name: kiem-chung-trich-dan
description: Đối chiếu từng câu trích dẫn trong bài với toàn văn nguồn gốc theo 4 câu hỏi (khái niệm, mẫu, chiều và độ mạnh, sơ cấp hay thứ cấp), ghi trang in và trang PDF. Dùng khi người viết hỏi "trích thế này đúng chưa", "kiểm tra trích dẫn", "nguồn có nói vậy không", "khoảng trống nghiên cứu", hoặc trước khi nộp bài. Bước 4 của quy trình Viết Lách.
allowed-tools: Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/viet-lach.mjs" *)
---

# Kiểm chứng trích dẫn

Làm theo `${CLAUDE_PLUGIN_ROOT}/rules.md` (đọc nếu chưa có trong phiên).

## Cách làm

Nguồn là slide, Wikipedia hay blog thì không kiểm tiếp: quay về bước 3 tìm sách hoặc báo cáo khoa học thay.

Từ 4 nguồn trở lên thì chia cho subagent đọc toàn văn, để PDF không chiếm chỗ trong phiên chính: đọc `${CLAUDE_PLUGIN_ROOT}/skills/tieu-luan/references/subagent.md`. Kết quả của agent phải kiểm lại bằng máy trước khi ghi vào Doc. Agent đã tìm nguồn ở bước 3 không kiểm nguồn của chính nó.

1. Đọc bài, lập danh sách mọi câu có trích dẫn, kể cả câu nêu số liệu mà không trích.
2. Với từng câu, mở **toàn văn** nguồn và tìm đúng đoạn làm căn cứ. Tóm tắt (abstract) không đủ: phần kết quả thường kèm điều kiện mà tóm tắt bỏ qua.
   **Chép câu làm căn cứ nguyên văn**, đúng ngôn ngữ của nguồn, ít nhất 5 từ. Chép từ toàn văn, không viết lại theo trí nhớ. Lược bớt thì dùng `...`, nhưng không lược từ làm đổi nghĩa (*not*, *only*, *may*, *không*, *chỉ*, *trừ khi*) và không ghép các câu ở xa nhau. Câu người viết tự chép cũng phải kiểm như vậy. Căn cứ là số trong bảng thì ghi bảng, hàng, cột và dùng ảnh ở bước 5.

   Kiểm bằng máy:

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/viet-lach.mjs" kiem-trich --pdf "/đường/dẫn/nguồn.pdf" --cau "<câu gốc>" --bai "<câu trong bài>"
```

   - KHÔNG THẤY TRONG PDF: câu gốc đang sai, hoặc nhầm file. Đọc lại nguồn; không sửa câu gốc cho tới khi khớp mà không nhìn trang.
   - KHÁC DẤU: chữ khớp nhưng dấu âm, dấu thập phân, `%` hoặc `<` `>` khác bản gốc. Nhìn trang rồi chép lại cho đúng; dấu sai là số liệu sai.
   - KHỚP TỪNG ĐOẠN, CÓ LƯỢC: đọc phần đã lược mà lệnh in ra. Lược mất từ làm đổi nghĩa thì chép lại cả câu.
   - CHƯA RÕ: làm theo lý do lệnh in ra. PDF quét hoặc hỏng lớp chữ thì nhìn trang bằng mắt và nói rõ là kiểm bằng mắt.
   - Có dấu hiệu ở phần "so với câu gốc": bài đang nói khác câu gốc về số, chiều, nhân quả, phủ định hoặc mức chắc chắn. Đây là dấu hiệu từ việc so chữ, có thể báo nhầm, và **không có cảnh báo cũng chưa phải là đúng**. Bốn câu hỏi dưới đây vẫn phải tự trả lời.

3. Trả lời 4 câu hỏi, mỗi câu một kết quả và một ghi chú ngắn. Bảng viết cho nghiên cứu có mẫu; ngành khác thì câu 2 đổi thành: văn bản luật còn hiệu lực và đúng phạm vi không, đúng bản in của tác phẩm không, đúng phiên bản và điều kiện thử nghiệm không:

| | Câu hỏi | Bẫy hay gặp |
|---|---|---|
| 1 | Cùng khái niệm? | "Áp lực học tập" không phải "kiệt sức"; "kỳ vọng" không phải "kiểm soát" |
| 2 | Cùng đối tượng, cùng loại mẫu? | Sinh viên thay cho học sinh, nước khác, mẫu lâm sàng |
| 3 | Cùng chiều và độ mạnh? | Tương quan thô còn, mô hình đã hiệu chỉnh thì mất; viết "gây ra" cho nghiên cứu cắt ngang |
| 4 | Sơ cấp hay thứ cấp? | Trích con số mà bài này lấy lại từ bài khác |

   Kết quả là *đạt*, *lưu ý*, *không đạt* hoặc *chưa kiểm*. Chưa có toàn văn thì là chưa kiểm, không đoán.

4. Câu gốc lấy từ phần kết quả hoặc thân bài, không lấy từ tóm tắt. Mới đọc một phần bài thì nguồn ở bảng "chưa đọc đủ", ghi đã đọc trang nào. Lưu câu gốc vào `bang-chung/cau-goc.md` trong thư mục của bài: nguồn, trang in, trang PDF, câu gốc nguyên văn. Bảng Nguồn chỉ ghi diễn ý, mà bước 7 phải chạy lại `kiem-trich` với đúng câu này.
5. Ghi cả **trang in** (số in trên giấy, dùng để trích) và **trang PDF** (để mở nhanh).

## Khi nguồn nói ngược ý của bài

Không lờ đi, không chỉ đi tìm nguồn thuận cho đủ. Trước hết xem có ngược thật không: nguồn có đo **cùng một thứ**, trên **cùng đối tượng** không, và nói về **xu hướng chung** hay về đúng trường hợp trong bài? Rồi đề xuất một trong bốn cách, kèm lý do:

| Tình huống | Cách xử lý |
|---|---|
| Nguồn nói chuyện khác, chỉ trông giống | Giữ ý, viết rõ khác ở đâu |
| Nguồn đúng một phần | Thu hẹp ý: thêm điều kiện, "có thể", "trong trường hợp này" |
| Hai cách giải thích đều đứng được | Nêu cả hai, chỉ ra chi tiết nào trong bài nghiêng về bên nào, và điều chưa đủ cơ sở kết luận |
| Nguồn mạnh, bài không có chi tiết nào đỡ | Bỏ ý, hoặc chuyển sang phần hạn chế |

Đặt comment ở đúng ý đó: nguồn nói gì, và **một câu hỏi về chi tiết chỉ người viết biết** để chọn. Người viết quyết định. Nguồn ngược vẫn ở lại bảng Nguồn, và được nêu trong bài nếu ý được giữ. Ý bị đổi là ý gánh luận điểm thì quay lại `viet-lach:dung-lap-luan`, mục "Quay lại khi nguồn nói khác".

## Câu "khoảng trống nghiên cứu"

"Chưa có nghiên cứu nào..." là câu dễ sai nhất. Tìm lại bằng cả tiếng Việt và tiếng Anh, ghi đã tìm ở đâu, từ khoá gì, ngày nào. Thường nên viết hẹp lại: "trong phạm vi tài liệu người viết tiếp cận được...".

## Kết quả

Báo người viết theo thứ tự nặng trước: câu không đạt, câu cần lưu ý, câu chưa kiểm được, rồi số câu đạt. Mỗi câu có vấn đề kèm đoạn gốc và vị trí.

Ghi vào tab Nguồn của Claude Doc: cột *Nói gì, trang nào*, và cột *Viết tới mức nào* gồm giới hạn cùng câu nào trong bốn câu có vấn đề. Câu không đạt thì đặt thêm comment ở đúng ý đó trong tab Dàn ý. Muốn sửa câu trong bài thì qua `viet-lach:sua-bai-docs`, không sửa ngay ở bước này.
