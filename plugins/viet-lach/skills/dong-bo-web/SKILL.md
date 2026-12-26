---
name: dong-bo-web
description: Đọc và ghi dữ liệu của website duyệt tiểu luận - tạo bài, ghi thay đổi, nguồn, bằng chứng, câu hỏi, trạng thái, và lấy quyết định duyệt của người viết. Dùng mỗi khi một skill viet-lach cần lưu kết quả, khi người viết nói "đưa lên web", "mình duyệt xong rồi", "cập nhật trạng thái", và trước mọi lần sửa Google Doc.
allowed-tools: mcp__plugin_viet-lach_web__ghi Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/viet-lach.mjs" *)
---

# Đồng bộ với website

Dàn bài và câu trả lời của người viết: xem `references/dan-bai.md`.

Chỉ đọc và ghi qua API. **Không sửa tay file JSON trong thư mục dữ liệu**: website có thể đang ghi cùng lúc, và API còn chặn những bước sai như áp dụng thứ chưa duyệt.

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/viet-lach.mjs" start
```

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/viet-lach.mjs" get "essays/<id>/changes?status=approved"
```

**Ghi** bằng công cụ `ghi` của plugin (`mcp__plugin_viet-lach_web__ghi`), không gửi JSON qua Bash: Claude Code sẽ phải hỏi quyền người dùng từng lần.

```json
{ "lenh": "post", "dich": "essays/<id>/changes", "du_lieu": { "section": "1. Mở đầu", "location": "đoạn 2, câu 1", "before": "...", "after": "...", "reason": "...", "sourceIds": ["ng-1"], "evidenceIds": ["bc-1"] } }
```

Công cụ không có trong phiên thì mới dùng Bash với heredoc có nháy: `node ".../viet-lach.mjs" post "essays/<id>/changes" <<'JSON'`. API báo lỗi thì đọc lời báo và sửa dữ liệu, không bỏ qua.

## Đường dẫn

| Đường dẫn | Lệnh | Trường |
|---|---|---|
| `essays` | get, post | `id` (chữ thường, gạch ngang), `title`, `subject`, `assignment`, `docId`, `driveSourcesFolderId`, `dueDate` (YYYY-MM-DD), `step` (1–7), `aiPolicy` |
| `essays/<id>` | get, patch | như trên, trừ `id` |
| `essays/<id>/activate` | post `{}` | chuyển sang làm bài này |
| `essays/<id>/sources` | get, post | `authors`, `year`, `title`, `venue`, `doi`, `url`, `driveFileId`, `primary`, `fullTextRead`, `citedIn[]` |
| `essays/<id>/evidence` | get, post | `sourceId`, `claimInEssay`, `quote` (câu gốc nguyên văn), `images[{path, printedPage, pdfPage, caption}]`, `checks{concept, population, direction, primary}` mỗi mục `{result, note}`, `verdict` |
| `essays/<id>/changes` | get, post | `section`, `location`, `before`, `after`, `reason`, `sourceIds[]`, `evidenceIds[]`, `revisionOf` |
| `essays/<id>/argument` | get | Bản lập luận. Ghi bằng lệnh `put-lap-luan`, xem `viet-lach:dung-lap-luan` |
| `essays/<id>/document` | get | Lần đồng bộ gần nhất và việc cần làm trong Doc. Ghi bằng lệnh `dong-bo-doc`, xem `viet-lach:sua-bai-docs` |
| `essays/<id>/questions` | get, post | `question`, `context`, `askedTo` (`nguoi-viet`, `giang-vien`), `status` (`open`, `answered`), `answer`, `sectionId` |
| `essays/<id>/outline` | get | Dàn bài. Ghi bằng `put-dan-bai`, `tra-loi`, `gan-nguon` |

Sửa một mục: `patch essays/<id>/<loại>/<id mục>` với những trường cần đổi. `docId` và các ID Drive chỉ là ID, không phải cả link. `lookup`, `quoteCheck` do lệnh `kiem-nguon`, `kiem-trich` ghi, và `warnings` do website tính: không tự điền. Ghi theo thứ tự nguồn → bằng chứng → thay đổi, vì mục sau trỏ tới ID của mục trước.

## Trạng thái của một thay đổi

```
pending ──> approved ──> applied
   ├──────> rejected
   └──────> needs_revision ──> (mục mới có revisionOf)
```

- Người viết là người quyết định, trên website hoặc trong Google Docs. Mục có đề xuất trong Doc tự chuyển sang `applied` hay `rejected` khi chạy `dong-bo-doc`; API từ chối chuyển tay. Mục không có đề xuất thì sau khi sửa và đọc lại Doc mới `patch` với `{"status":"applied"}`.
- Người viết duyệt trong chat: `{"status":"approved","decidedVia":"chat","note":"<nguyên văn lời họ>"}`. Không bao giờ dùng `decidedVia: "web"`: giá trị đó chỉ dành cho nút bấm trên website, còn `docs` do website tự ghi.
- Nội dung một mục không sửa được sau khi tạo. Muốn đổi thì tạo mục mới.

## state.md

Viết lại toàn bộ sau mỗi bước và mỗi quyết định. Giữ dưới 2.500 ký tự: hook nạp lại sau compact chỉ có chỗ cho chừng đó. Chi tiết đã nằm trong `changes`, `sources` thì chỉ ghi ID.

Ghi bằng `ghi` với `lenh: "put-state"`, `dich` là ID bài, `van_ban` theo mẫu:

```markdown
# <tên bài ngắn>
- Bước hiện tại: 4/7 - kiểm chứng trích dẫn (đã xong ng-1 đến ng-4)
- Google Doc: <docId>, revisionId gần nhất: <...>
- Sources: <folderId>

## Đã chốt (kèm ngày)
- ...

## Việc còn lại, theo thứ tự
1. ...

## Câu hỏi đang mở
- ch-2: ...

## Lưu ý dễ quên
- ...
```
