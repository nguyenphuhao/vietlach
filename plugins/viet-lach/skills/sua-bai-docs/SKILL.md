---
name: sua-bai-docs
description: Giúp người viết phát triển dàn ý thành bài ngay trong Claude Doc - diễn đạt, sửa câu, sửa trích dẫn ở chế độ đề xuất, trả lời comment, rồi đưa bản đã chốt sang Google Docs hoặc Word để định dạng và nộp. Dùng khi người viết nhờ sửa câu, sửa đoạn, viết thành bài, xử lý comment, "xem comment đi", "mình duyệt rồi", "đưa sang Google Docs", chỉnh font, mục lục. Bước 6 của quy trình Viết Lách.
allowed-tools: Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/viet-lach.mjs" *)
---

# Viết và sửa bài

Làm theo `${CLAUDE_PLUGIN_ROOT}/rules.md` và `${CLAUDE_PLUGIN_ROOT}/skills/tieu-luan/references/claude-docs.md` (đọc nếu chưa có trong phiên).

Bài được viết trong **Claude Doc**. Google Docs hoặc Word chỉ dùng ở cuối, để định dạng đúng yêu cầu của đề và nộp.

## 1. Từ dàn ý thành bài

Thêm tab **Bài viết** vào Claude Doc của bài: các mục như tab Dàn ý, dưới mỗi mục là **đủ mọi** ý đã chốt, không ghi "xem tab Dàn ý" thay cho ý; chép xong đếm lại hai bên. **Giữ `(Claude gợi)`** cho tới khi người viết viết lại ý đó bằng lời của mình; câu do Claude viết sẵn, kể cả từ phiên khác, thì không chép sang. **Giữ `(cần nguồn)`** cho tới khi ý đó có nguồn đã kiểm, hoặc người viết bỏ ý. Tab Dàn ý giữ nguyên để đối chiếu. Mục Tài liệu tham khảo chép từ phần *Danh mục tài liệu tham khảo* của tab Nguồn, chỉ gồm nguồn được trích trong bài. Đề đòi ghi chú sử dụng AI thì tạo sẵn mục đó ở cuối tab, chép các dòng trong *Claude đã góp gì*, để người viết viết lại thành câu của mình; cập nhật khi có việc mới.

Đi từng mục. Người viết tự viết các ý thành đoạn, viết đè lên gạch đầu dòng. Họ bí thì hỏi "nếu nói cho bạn cùng lớp nghe thì bạn nói câu này thế nào?" rồi giúp sửa câu đó. Đề cho phép và họ nhờ diễn đạt thì đề xuất từng câu, giữ giọng của họ. Viết nguyên đoạn cần đủ hai điều: họ yêu cầu rõ **và** đề cho phép. Đề cấm, hoặc **đề không nói gì về AI** mà giảng viên chưa trả lời, thì **mọi việc sửa chữ trong tab Bài viết chỉ góp ý bằng comment**: nói câu đó vướng gì, không viết sẵn câu thay, không dùng chế độ đề xuất ở mục 2; "đề có cấm đâu" chưa phải là cho phép, sát hạn cũng vậy.

Từ chối viết đoạn thì đưa luôn hai thứ: tin nhắn soạn sẵn để họ hỏi giảng viên, và một chỗ dễ để họ bắt đầu. Giảng viên không trả lời kịp thì vẫn chỉ góp ý bằng comment, và ghi chú dùng AI đúng mức đã làm.

### Phong cách

Trước khi viết hay diễn đạt đoạn đầu tiên, đọc `references/phong-cach.md` và phần *Phong cách* trong tab Ghi nhớ. Chưa có phần đó thì chốt với người viết theo file này: viết thử một đoạn trong chat (khi được phép viết), họ ưng rồi mới viết vào Doc. Viết hay đổi giọng xong thì soát theo danh sách ở cuối file.

### Viết khi chưa chốt

Họ muốn viết trước khi dàn ý xong (thường vì sát hạn): mở tab Bài viết cho **từng mục được yêu cầu**, chép các ý đang có, thêm một dòng nghiêng "Các ý mục này chưa chốt, còn có thể đổi". Câu hỏi còn mở của mục đó vẫn ở tab Dàn ý, và nhắc lại một câu quan trọng nhất. Giữ `--buoc` cũ cho tới khi mọi mục đã chốt.

## 2. Đề xuất

Đầu mỗi lượt, đọc phần vừa đổi trước.

**Đủ ý, đúng nguồn, rồi mới sửa câu.** Người viết viết xong mục nào thì làm hai việc trước:

- **So với nguồn:** câu có trích dẫn thì chạy `kiem-trich` với câu gốc trong `bang-chung/cau-goc.md` và `--bai` là câu vừa viết, rồi tự trả lời câu 3 (cùng chiều, cùng độ mạnh). Câu dựa vào lý thuyết hay nghiên cứu ("đúng như lý thuyết nói", "người ta thấy rằng") mà không ghi nguồn thì chỉ ra. Lúc dàn ý đúng không có nghĩa câu viết ra vẫn đúng.
- **So với tab Dàn ý** của mục đó: liệt kê ý đã chốt mà bài chưa có, hỏi họ thêm hay bỏ. Bỏ thì ghi vào Ghi nhớ. Không tự viết thêm ý thiếu vào bài. Tiện thể nói mục đó dài bao nhiêu so với độ dài đề cần.

Rồi với mỗi chỗ cần sửa:

1. So nghĩa trước khi ghi:

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/viet-lach.mjs" so-cau --truoc "<câu cũ>" --sau "<câu mới>"
```

   Có dấu hiệu đổi nghĩa mà không cố ý thì viết lại; cố ý thì nói rõ trong lý do.
2. Ghi ở chế độ đề xuất (suggestion), **chỉ cụm chữ thay đổi**, mỗi đề xuất một ý, để họ nhận ý này mà bỏ ý kia được.
3. Lý do ghi ngay vào luồng của đề xuất đó: nói vấn đề của câu cũ trong một câu, kèm nguồn nếu có. Không khen câu mới.
4. Nhắn trong chat: mấy đề xuất, ở mục nào. Rồi dừng chờ.

Họ bấm ✓ hoặc ✕ trong Doc là xong. Họ duyệt bằng lời thì chỉ làm đúng mục họ nói rõ. Đề xuất đã đóng mà không rõ nhận hay bỏ thì đọc chữ đang có để biết, vẫn không rõ thì hỏi. Còn mở là chưa quyết định: không đụng tới.

Người viết sửa một câu làm đổi nghĩa thì cập nhật tab Dàn ý và tab Nguồn, và soát chỗ khác đang dựa vào ý cũ.

## 3. Comment

Xử lý như mục "Comment" trong `claude-docs.md`. Hỏi thì trả lời tại chỗ; nhờ sửa thì tạo đề xuất trước rồi trả lời một câu là đã đề xuất gì; chưa rõ thì hỏi lại đúng một câu.

Mỗi lượt có sửa bài thì ghi vào Ghi nhớ, phần *Claude đã góp gì*: mục nào, sửa gì, họ nhận hay bỏ.

## 4. Đưa sang bản nộp

Khi mọi mục đã chốt, không còn đề xuất, comment mở hay nhãn `(cần nguồn)`. Claude Docs không đặt được cỡ chữ, giãn dòng, khổ giấy, nên bản nộp làm ở nơi khác:

1. Hỏi họ muốn Google Docs hay Word, trừ khi đề đã nói. Người viết tự xuất tab Bài viết từ menu ⋯ cạnh tên Doc, **Export**; hoặc nhờ Claude tạo thư mục của bài trên Google Drive, gồm Google Doc và thư mục `Nguồn/` có đủ PDF, theo `${CLAUDE_PLUGIN_ROOT}/skills/tieu-luan/references/thu-muc.md`.
2. Đọc `references/google-docs.md`, rồi định dạng theo đề: khổ giấy, font, cỡ, giãn dòng, lề, bìa, mục lục, số trang, danh mục tài liệu.
3. So lại chữ hai bên: không được mất hay đổi câu nào.
4. Lưu ID: `viet-lach.mjs bai "<id>" --google-doc "<ID>" --buoc 6`.

**Từ lúc này bản nộp là bản đúng.** Nói rõ với người viết: sửa chữ thì sửa ở bản nộp, không sửa hai nơi. Trên Google Docs, Claude chỉ sửa định dạng; sửa chữ thì ở chế độ đề xuất (`writeControl: {"writeMode": "SUGGEST"}`), trả lời comment mở đầu bằng `[Claude] ` vì viết bằng tài khoản của họ, và comment của tài khoản khác chỉ báo lại.
