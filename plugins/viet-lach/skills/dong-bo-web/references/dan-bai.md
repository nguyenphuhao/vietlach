# Dàn bài trên website

Dàn bài là thứ người viết nhìn thấy đầu tiên. Nó đi qua ba giai đoạn, và **mỗi thay đổi nhỏ đều lên website ngay**, để họ thấy bài đang thành hình. Gọi lệnh trong cùng lượt, trước khi nhắn câu tiếp theo.

Ghi bằng công cụ `ghi` của plugin (tên đầy đủ `mcp__plugin_viet-lach_web__ghi`). Mỗi khối dưới đây là tham số của một lần gọi.

## Giai đoạn 1: khung, ngay khi biết đề

```json
{ "lenh": "put-dan-bai", "dich": "<id bài>", "du_lieu": {
  "format": "A4, Times New Roman 13, giãn dòng 1,5, APA 7 (đề, tr. 2)",
  "sections": [
    { "id": "bia", "title": "Trang bìa", "level": 0, "need": "Tên trường, môn, đề tài, người viết" },
    { "id": "co-so", "title": "2. Cơ sở lý thuyết", "level": 1, "need": "Ít nhất 02 lý thuyết phát triển (đề, mục 2)" },
    { "id": "tai-lieu", "title": "Tài liệu tham khảo", "level": 0, "need": "Ít nhất 05 nguồn học thuật (đề, tr. 2)" }
  ]
} }
```

- Tên mục, thứ tự lấy từ đề hoặc hướng dẫn trình bày. `need` ghi đề đòi gì và ở đâu trong đề.
- Đề không cho cấu trúc: dùng mở đầu, nội dung, kết luận, ghi `"format": "Khung tạm, đề không quy định"` và hỏi sau.
- `level`: 0 là phần ngoài thân bài, 1–3 là cấp tiêu đề. Chưa có ý thì để trống, **không tự điền nội dung**.
- Đề có số trang cho từng mục thì ghi vào `need`. Đề không có thì không tự chia.

## Giai đoạn 2: sau mỗi câu trả lời

Một lệnh đóng câu vừa hỏi, đưa ý vào mục, và ghi câu sắp hỏi:

```json
{ "lenh": "tra-loi", "dich": "<id bài>", "du_lieu": {
  "questionId": "ch-3",
  "answer": "<lời người viết, giữ nguyên hoặc rút gọn đúng ý>",
  "add": [{ "section": "tinh-huong", "text": "Bé đánh ba khi bị từ chối", "kind": "y", "source": "khong_can" }],
  "next": { "question": "Lúc đó ba phản ứng thế nào?", "sectionId": "phan-tich" }
} }
```

- Lệnh trả `nextQuestionId`: dùng làm `questionId` ở lượt sau. Câu hỏi chưa được ghi trước thì gửi `question` thay cho `questionId`.
- `text` ngắn, giữ từ ngữ của người viết, không thêm chi tiết họ không nói. Một câu trả lời có thể vào nhiều mục.
- `kind`: `y` là ý của họ, `goi_y` là ý Claude gợi mà họ đồng ý.
- `source`: `can` nếu ý này phải có nguồn mới đứng được (khái niệm, lý thuyết, nhận định về người khác); `khong_can` cho chuyện của chính họ.
- Không ý nào vào dàn bài thì để `add` trống, câu trả lời vẫn được ghi.
- Chuyện riêng tư (tên người thật, sức khoẻ) mà họ không muốn đưa vào bài thì không ghi vào dàn bài.

## Giai đoạn 3: dàn ý chi tiết, rồi nguồn cho từng ý

Khi đã đủ câu trả lời và luận điểm đã chốt, viết lại toàn bộ bằng `put-dan-bai`: thêm tiểu mục, xếp ý theo thứ tự trình bày, đánh dấu ý nào `source: "can"`. Giữ nguyên chữ của những ý đã có; lệnh từ chối nếu làm mất ý, và chỉ gửi `"allowLoss": true` khi người viết đã đồng ý bỏ hoặc sửa. Ý mới do Claude thêm để nối mạch là `goi_y`. Mời họ duyệt dàn ý trước khi tìm nguồn.

Rồi đi từng ý một, theo thứ tự trong bài:

```json
{ "lenh": "gan-nguon", "dich": "<id bài>", "du_lieu": { "section": "co-so", "text": "<đúng chữ của ý>", "source": "dang_tim" } }
```

Tìm xong ý đó thì ghi nguồn vào `sources`, rồi gắn: `"source": "co", "sourceIds": ["ng-3"]`. Không thấy nguồn phù hợp: `"source": "khong_thay"` và báo người viết. Lệnh in ra các ý còn thiếu nguồn. Xong một ý mới sang ý kế, không gom lại cuối buổi mới ghi.

Muốn sửa chữ của ý thì gửi `newText`. Mục đã đủ ý và người viết đồng ý: `lenh: "patch"`, `dich: "essays/<id>/outline/<mục>"`, `du_lieu: {"done": true}`.

## Bài đang làm dở mà chưa có dàn bài

Bước 0 báo `CHƯA CÓ DÀN BÀI`. Dựng khung ngay từ `assignment`, rồi đưa những gì người viết đã nói trong `state.md` và bản lập luận vào đúng mục. Không hỏi lại điều họ đã trả lời.
