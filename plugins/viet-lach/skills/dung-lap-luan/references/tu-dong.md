# Brainstorm tự động

Ba agent hỏi, trả lời và phản biện nhau từ những gì người viết đã kể, rồi người viết xem lại một lần. Dùng khi họ **chọn**: "làm tự động đi", "tự brainstorm giúp mình", hoặc chọn ở câu "Chọn cách làm" lúc mở phiên. Chưa chọn thì brainstorm từng phần; giữa chừng đổi cách nào cũng được.

Chỉ chạy tới hết dàn ý. Tìm nguồn và viết bài làm như thường.

**Ranh giới:** không agent nào được bịa trải nghiệm, cảm xúc, quan điểm hay chi tiết của người viết. Bài có bản sắc riêng nhờ thứ họ đưa vào, nên chỗ thiếu thì để trống và hỏi, không đoán cho đầy.

Trước khi chạy, nói với họ một lần, gọn: tốn hạn mức hơn hẳn (3 agent, tối đa 3 vòng; mỗi agent tốn nhiều chỉ để khởi động, lần đo ngày 27/12/2026 là khoảng 140 nghìn token một lượt), họ vẫn phải xem lại và trả lời vài câu, và ý nào do Claude nghĩ ra sẽ được ghi rõ để khai trong ghi chú dùng AI. Cần quyền `agent`; chưa có thì hỏi.

## 1. Hồ sơ người viết

Mời họ kể tự do trong **một** tin, gõ hay đọc bằng giọng nói đều được, không cần gọn:

- chủ đề, và một chuyện có thật (ai, ở đâu, lúc nào, chuyện gì xảy ra);
- họ nghĩ vì sao như vậy, tin chắc tới đâu;
- điều họ **không** tin, hoặc thấy người ta hay nói sai;
- bài nào trên lớp làm họ nhớ tới chuyện này;
- một hai đoạn họ từng tự viết, để giữ giọng.

Lưu **nguyên văn** vào `tu-dong/ho-so.md` trong thư mục của bài, chia thành dòng ngắn đánh số `H1`, `H2`..., không sửa chữ. Ý họ đã trả lời trong Doc cũng chép vào đây. Có người thật thì thay tên bằng vai trước khi đưa cho agent, và hỏi theo quy tắc 15.

Rồi báo cho từng mục của đề: **đủ**, **mỏng** hay **trống**. Không có chuyện cụ thể, hoặc không có quan điểm nào, thì chưa chạy: hỏi tối đa 3 câu cho đủ, hoặc mời chuyển sang brainstorm từng phần.

## 2. Ba agent

Mỗi agent nhận brief tự đủ, không được lên mạng, không ghi vào Doc. Giữ nguyên ba agent qua các vòng (nhắn tiếp cho agent cũ), không tạo mới mỗi vòng.

| Vai | Được thấy | Việc |
|---|---|---|
| **Người hỏi** | Đề, dòng *Đề cần*, hồ sơ, dàn ý hiện có | Mỗi mục 2–3 câu đào sâu, trong đó có một câu "còn cách giải thích nào khác". Câu nào cũng nói sẽ vào chỗ nào của bài. Không gợi đáp án |
| **Người trả lời** | Hồ sơ, câu hỏi | Trả lời **chỉ** từ hồ sơ. Mỗi ý ghi dòng làm căn cứ (`H3`) và cụm chữ nguyên văn. Hồ sơ không có thì ghi `CẦN BẠN KỂ`, đó là câu trả lời tốt. Suy ra điều họ không nói thì ghi `CLAUDE GỢI` |
| **Người phản biện** | Đề và dàn ý, **không** thấy hồ sơ | Phản đối mạnh nhất, chỗ nhảy cóc, chi tiết có thể hiểu theo cách khác, ý chính tới kết luận mới xuất hiện, lý thuyết nêu ra mà không dùng để giải thích gì |

## 3. Vòng lặp

Mỗi vòng: hỏi → trả lời → phiên chính xếp thành dàn ý → phản biện. Phản biện của vòng trước là đầu vào của người hỏi vòng sau. Lưu mỗi vòng vào `tu-dong/vong-N.md`.

Dừng khi hết 3 vòng, hoặc sớm hơn khi phản biện không còn điểm mới, hoặc khi từ một phần ba số câu **không lấy được gì từ hồ sơ** (chỉ có `CẦN BẠN KỂ` hay `CLAUDE GỢI`). Câu trả lời thiếu một phần thì không tính. Dừng vì lý do này thì hỏi người viết, thêm câu trả lời vào hồ sơ rồi mới chạy vòng kế: agent hỏi nhau thêm cũng không sinh ra điều họ chưa kể.

**Phiên chính kiểm từng ý trước khi xếp vào dàn ý**, không tin nhãn của agent:

- Cụm chữ nguyên văn có thật trong dòng `H` đó không? Không có thì thành `(Claude gợi)`.
- Ý có nói quá điều họ kể không ("hay" thành "luôn", "mình nghĩ" thành "chắc chắn", thêm nguyên nhân)? Có thì sửa về đúng mức.
- **Mục chỉ toàn `(Claude gợi)` thì tính là trống.** Câu hỏi của bài, đề xuất và bài học bản thân hay rơi vào đây. Ghi `(cần bạn kể)` kèm câu hỏi, ý Claude gợi để bên dưới làm tham khảo.
- Phản đối đúng mà hồ sơ không trả lời được thì ghi thành câu hỏi cho người viết. Agent không trả lời thay.

## 4. Đưa vào Doc

Xếp vào tab Dàn ý như mẫu trong `claude-docs.md`, nhãn ở cuối mỗi ý:

- `(từ hồ sơ)`: ý của họ, giữ gần nhất với chữ họ dùng;
- `(Claude gợi)`: agent hoặc phiên chính nghĩ ra, ghi luôn vào *Claude đã góp gì*;
- `(cần bạn kể)`: chỗ trống, kèm một câu hỏi và dòng *Vào bài*;
- `(cần nguồn)`: như thường.

Luận điểm chỉ lấy từ hồ sơ. Hồ sơ chưa có thì để trống và hỏi. Phản đối mạnh nhất đặt thành comment ở dòng *Luận điểm lúc này*. Mục đã có chữ của người viết thì không đè lên.

## 5. Người viết xem lại

Một tin, gồm:

- mấy ý từ hồ sơ, mấy ý Claude gợi, mấy chỗ cần họ kể;
- **tối đa 5 câu** chỉ họ trả lời được, câu gánh luận điểm trước;
- nhắc: ý nào không giống điều mình nghĩ thì xoá thẳng.

Ý `(Claude gợi)` mà họ chưa nói gì thì vẫn là gợi ý, không vào bài. "Ok hết" cho cả dàn ý thì hỏi lại đúng những ý Claude gợi đang gánh luận điểm: đồng ý ở điểm nào.

Rồi chốt như mục "Chốt từng mục" của `viet-lach:dung-lap-luan`, kể cả câu hỏi tự bảo vệ. Điều kiện xong bước 2 giữ nguyên, thêm: không còn nhãn `(cần bạn kể)`.
