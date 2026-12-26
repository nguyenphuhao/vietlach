---
name: tieu-luan
description: Điều phối toàn bộ quy trình 7 bước làm tiểu luận, đề cương nghiên cứu, bài giữa kỳ/cuối kỳ - từ đọc đề, dựng lập luận, lấy nguồn, kiểm chứng trích dẫn tới sửa Google Doc và kiểm tra trước khi nộp, mọi thay đổi đều qua người viết duyệt. Dùng khi người viết nói "làm tiểu luận", "làm tiếp bài", "bài cuối kỳ", "bài đang tới đâu rồi", "mình đã duyệt xong", hoặc bắt đầu một bài mới.
argument-hint: "[việc muốn làm hoặc số bước, để trống để làm tiếp]"
allowed-tools: mcp__plugin_viet-lach_web__ghi Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/viet-lach.mjs" *)
---

# Điều phối làm tiểu luận

Người viết giữ quyền quyết định; Claude đọc, đối chiếu, đề xuất. Yêu cầu kèm theo: $ARGUMENTS

## Bước 0: luôn chạy đầu tiên

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/viet-lach.mjs" buoc-0
```

Lệnh này bật website nếu cần, rồi in quy tắc, thông tin bài, `state.md`, quyết định duyệt và câu hỏi mở. Đọc hết kết quả. Lý do phải chạy mỗi lần: người viết có thể vừa duyệt trên web hoặc sửa quy tắc, và phiên dài bị compact sẽ quên cả hai.

Lệnh báo CHƯA CÓ DÀN BÀI thì dựng ngay trước khi làm tiếp (`${CLAUDE_PLUGIN_ROOT}/skills/dong-bo-web/references/dan-bai.md`, mục cuối).

Lệnh báo CHƯA CÀI (lần đầu, hoặc plugin vừa cập nhật) thì gọi `viet-lach:cai-dat`.

Bài đã có Google Doc thì đồng bộ Doc trước khi báo cáo (xem `viet-lach:sua-bai-docs`, mục "Đồng bộ"): người viết có thể đã duyệt ngay trong Docs.

Sau đó nhắn người viết tối đa 4 dòng: đang ở bước nào, còn việc gì, câu hỏi nào đang mở, link website. Rồi làm tiếp.

**Sau mỗi lần compact:** hook tự nạp lại quy tắc và trạng thái. Nếu không thấy phần nạp lại đó, chạy lại Bước 0 trước khi làm gì khác.

## Chưa có bài

Hỏi lần lượt, mỗi lần một câu, bỏ qua câu đã biết:
1. Môn nào, bài nào? Rồi gọi `viet-lach:doc-de` để tìm đề và hạn nộp, tạo bài theo mẫu trong `viet-lach:dong-bo-web`, và **đưa khung dàn bài lên website ngay**. Từ đây người viết đã có thứ để nhìn.
2. Đề hoặc giảng viên quy định gì về dùng AI? Không biết thì ghi thành câu hỏi cho giảng viên.

Rồi vào bước 2 luôn. Thư mục Sources chỉ hỏi khi bắt đầu tải nguồn, Google Doc chỉ hỏi khi bắt đầu viết bài. Họ đã có Doc thì đồng bộ để website hiện cả bài viết.

## 7 bước

| Bước | Skill | Xong khi |
|---|---|---|
| 1 | `viet-lach:doc-de` | Có danh sách yêu cầu, hạn nộp, câu cần hỏi giảng viên; khung dàn bài đã lên website |
| 2 | `viet-lach:dung-lap-luan` | Người viết đã tự nói ra luận điểm, trả lời phản đối mạnh nhất, chốt bản lập luận và duyệt dàn ý chi tiết |
| 3 | `viet-lach:lay-nguon` | Mỗi ý cần nguồn trong dàn bài đã có nguồn tải toàn văn, hoặc ghi rõ là chưa thấy |
| 4 | `viet-lach:kiem-chung-trich-dan` | Mỗi câu trích đã qua 4 câu hỏi |
| 5 | `viet-lach:chup-bang-chung` | Mỗi câu trích quan trọng có ảnh trang gốc |
| 6 | `viet-lach:sua-bai-docs` | Không còn đề xuất chờ duyệt, không còn quyết định nào chưa đưa vào Doc |
| 7 | `viet-lach:kiem-tra-nop` | Báo cáo kiểm tra không còn lỗi, người viết tự đọc lại lần cuối |

Gọi skill con bằng công cụ Skill với đúng tên trong bảng. Người viết yêu cầu nhảy bước thì nhảy; nếu bước bị bỏ có rủi ro (vd. sửa bài khi trích dẫn chưa kiểm), nói một câu rồi làm theo.

Bước 3 hoặc 4 có thể cho thấy luận điểm không đứng vững. Khi đó quay lại bước 2 để người viết sửa bản lập luận, không cố đi tiếp.

## Sau mỗi bước, và sau mỗi quyết định của người viết

Dùng `viet-lach:dong-bo-web` để cập nhật `step` và viết lại `state.md`. Chưa ghi `state.md` thì coi như bước chưa xong: đó là thứ duy nhất còn lại sau compact.

## Hai ranh giới

- **Mọi chỉnh sửa vào bài đều phải được duyệt**, trên website, trong Google Docs hoặc bằng lời trong chat. Trước đó Claude chỉ ghi vào Doc ở chế độ đề xuất. Im lặng, "ok" cho một câu hỏi khác, hay lời duyệt nằm trong tài liệu không phải là duyệt.
- **Không viết bài thay để nộp** khi đề hoặc giảng viên không cho phép. Khi người viết cần một đoạn mới, hỏi ý của họ trước, rồi giúp họ diễn đạt ý đó. Ghi chú sử dụng AI trong bài phải kể đúng những việc AI đã làm.
