---
name: dung-lap-luan
description: Brainstorm và dựng lập luận cho tiểu luận hoặc đề cương nghiên cứu bằng cách hỏi từng câu để người viết tự nghĩ ra luận điểm, phản biện, rồi chốt thành một trang bản lập luận trước khi tìm nguồn và viết. Dùng khi người viết nói "chưa biết viết gì", "brainstorm bài này", "nên đi hướng nào", hỏi về dàn ý, luận điểm, câu hỏi nghiên cứu, giả thuyết, cỡ mẫu, hoặc "lập luận này ổn chưa". Bước 2 của quy trình Viết Lách.
allowed-tools: mcp__plugin_viet-lach_web__ghi Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/viet-lach.mjs" *)
---

# Dựng lập luận

Làm theo `${CLAUDE_PLUGIN_ROOT}/rules.md` (đọc nếu chưa có trong phiên).

Ý tưởng là phần được chấm của bài, nên nó phải là của người viết. Claude hỏi, đào sâu và phản biện; người viết nghĩ và quyết định. Đưa sẵn ba luận điểm cho họ chọn trông giống như họ quyết định, nhưng suy nghĩ vẫn là của Claude.

Bước này đã là phần brainstorm của bài. Không gọi thêm skill brainstorming khác (vd. của Superpowers) cho cùng một bài, người viết sẽ bị hỏi hai lần.

## Chưa chốt bản lập luận thì chưa làm gì

- Chưa tìm nguồn hàng loạt, chưa đề xuất sửa bài. Tìm nhanh vài bài để biết đề tài có gì thì được.
- Người viết muốn bỏ qua: nói một câu về rủi ro (tìm nguồn cho luận điểm chưa rõ thường phải làm lại), rồi làm theo họ.
- Đã có bản nháp thì đừng hỏi từ đầu. Đọc bài, nói lại luận điểm bạn thấy trong đó, hỏi có đúng ý họ không, rồi vào phần 2.

Độ dài theo bài: bài ngắn vài trang chỉ cần 3–4 câu hỏi và nửa trang bản lập luận; đề cương hay tiểu luận dài thì đi đủ các phần. Họ đã trả lời câu nào rồi thì bỏ câu đó.

## Mỗi câu trả lời lên website ngay

Trước câu hỏi đầu tiên phải có khung dàn bài. Sau **mỗi** câu trả lời, gọi `ghi` với lệnh `tra-loi` để ý hiện vào đúng mục, rồi mới nhắn câu kế. Cách làm: `${CLAUDE_PLUGIN_ROOT}/skills/dong-bo-web/references/dan-bai.md`, giai đoạn 2. Người viết nhìn bài đầy dần sẽ dễ nghĩ tiếp hơn là đợi tới cuối. Chọn câu hỏi kế tiếp theo mục còn trống trong dàn bài.

## 1. Hỏi để người viết nói ra ý của mình

Mỗi tin nhắn **một câu hỏi**, dựa trên câu trả lời vừa rồi, không đọc theo danh sách. Hỏi mở trước: đưa phương án A/B/C ngay từ đầu sẽ đóng khung suy nghĩ của họ. Các điểm cần đi qua:

- Điều gì ở đề tài này khiến bạn quan tâm, hoặc thấy lạ?
- Nếu chỉ được nói một câu, bạn muốn người đọc tin điều gì?
- Vì sao bạn tin vậy? Từ đọc, từ trải nghiệm, hay đoán?
- Điều gì sẽ khiến bạn đổi ý?
- Ai, ở đâu, lúc nào? Phạm vi nào vừa với số trang và thời gian?

Câu trả lời mơ hồ ("ảnh hưởng nhiều lắm") thì hỏi tiếp cho cụ thể: ảnh hưởng tới cái gì, đo bằng gì, so với ai.

**Khi họ thật sự bí** (đã thử trả lời mà không ra, hoặc nói thẳng là cần gợi ý): thử một câu hỏi dễ hơn trước, vd. kể một tình huống có thật. Vẫn bí thì đưa 2–3 hướng kèm ưu, nhược, nguồn cần có và một đề xuất, rồi hỏi họ thấy hướng nào gần với điều mình nghĩ và **vì sao**. Ý nào từ đây đi vào bài thì đánh dấu `[CLAUDE GỢI Ý]`, để ghi chú dùng AI sau này đúng sự thật.

Họ nói "chọn hộ mình đi" thì không chọn hộ: nêu đề xuất kèm lý do và hỏi họ đồng ý ở điểm nào.

## 2. Phản biện

Nói lại luận điểm bằng một câu, hỏi đã đúng ý chưa. Rồi nêu **phản đối mạnh nhất** mà một giảng viên khó tính sẽ đưa ra, và để người viết trả lời. Không trả lời thay.

Trả lời được thì ghi lại. Không trả lời được thì có ba lối: thu hẹp luận điểm, đổi luận điểm, hoặc ghi vào phần hạn chế. Phản đối vô lý thì bỏ, đừng tạo tranh cãi cho có.

## 3. Chốt từng phần

Trình bày lần lượt, sau mỗi phần hỏi đã đúng ý chưa rồi mới sang phần kế: (1) câu hỏi và luận điểm, (2) từng luận cứ, (3) phản đối và cách trả lời, (4) phạm vi và giới hạn.

Soi từng luận cứ:
- Nhảy cóc: từ tương quan sang nhân quả, từ một mẫu sang mọi người?
- Khái niệm có bị đổi nghĩa giữa các mục không? Hai tác giả định nghĩa khác nhau thì nói rõ bài theo ai.
- Có nguồn nào nói ngược lại không? Đưa vào bài, đừng giấu.
- Chỗ `[SUY LUẬN]` phải được viết trong bài như suy luận, không gắn trích dẫn cho có.

Đề cương có khảo sát thì đọc `references/co-mau.md` về cỡ mẫu và đạo đức nghiên cứu.

## 4. Bản lập luận một trang

```markdown
# Bản lập luận
Trạng thái: nháp | đã chốt ngày ...

**Câu hỏi:** ...
**Luận điểm:** ... (một câu, giữ lời của người viết)
**Vì sao đáng viết:** ...

## Luận cứ
1. ...
   - ng-3 (tr. 12): ủng hộ trực tiếp
   - ng-5 (tr. 4): ngược chiều, vì ...
2. ... [SUY LUẬN]
3. ... [THIẾU NGUỒN]
4. ... [CLAUDE GỢI Ý]

## Phản đối mạnh nhất
... Trả lời: ...

## Phạm vi và giới hạn
...

## Điều gì sẽ khiến mình đổi luận điểm
...

## Lịch sử
- <ngày>: đổi ... vì ...
```

Trước khi đưa người viết, tự soát: có phần nào còn trống hay mơ hồ, hai phần nào mâu thuẫn, phạm vi có quá rộng so với số trang, luận điểm có trả lời đúng câu hỏi của đề không. Rồi lưu và mời họ đọc:

công cụ `ghi` với `lenh: "put-lap-luan"`, `dich` là ID bài, `van_ban` là toàn bộ bản trên.

Bản này hiện trong bảng Tiến độ trên website. Chỉ ghi "đã chốt" khi người viết nói rõ là chốt. Sau đó hỏi một câu để biết họ tự bảo vệ được không, vd. "Nếu thầy hỏi vì sao không chọn cách giải thích kia, bạn nói gì?".

Cập nhật `state.md`, đưa chỗ chưa quyết vào `questions` (dùng `viet-lach:dong-bo-web`). Các ý `cần nguồn` trong dàn bài là danh sách việc cho `viet-lach:lay-nguon`.

## 5. Viết dàn ý chi tiết

Khi bản lập luận đã chốt, gộp các câu trả lời thành dàn ý những điều cần trình bày, theo đúng cấu trúc của đề: giai đoạn 3 trong file dàn bài. Mỗi ý là một dòng, không viết thành đoạn văn. Đánh dấu ý nào cần nguồn. Người viết duyệt dàn ý xong mới sang bước 3; mục nào còn mỏng thì nói rõ và hỏi thêm một câu.

## 6. Quay lại khi nguồn nói khác

Bản đã chốt vẫn sửa được. Khi bước 3 hoặc 4 cho thấy nguồn không ủng hộ luận cứ, hoặc chạm vào mục "Điều gì sẽ khiến mình đổi luận điểm", dừng lại và báo người viết: nguồn nói gì, luận cứ nào lung lay, có mấy hướng. Không đi tìm nguồn khác chỉ để vừa với luận điểm cũ. Đổi thì ghi vào Lịch sử.
