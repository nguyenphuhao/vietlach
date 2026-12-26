# Viết Lách cho Claude Code

Bộ skill học thuật cho Claude Code: quy trình 7 bước làm tiểu luận, kèm website để duyệt từng thay đổi trong bài.

Claude đọc đề, tìm nguồn, đối chiếu trích dẫn và **đề xuất** sửa bài. Đề xuất hiện ngay trong Google Doc ở chế độ Suggesting và trên website kèm lý do, bằng chứng. Người viết duyệt ở nơi nào cũng được; chữ gốc giữ nguyên tới khi được chấp nhận.

```
plugins/viet-lach/       # gốc plugin
  skills/                # 10 skill
  rules.md               # quy tắc gốc
  hooks/  scripts/
  web/                   # website Next.js chạy trên máy

~/viet-lach/             # tài liệu của bạn, chỉ nằm trên máy bạn
  data/  rules.md  .venv/
```

## Cài đặt (macOS)

```bash
claude plugin marketplace add nguyenphuhao/vietlach
```

```bash
claude plugin install viet-lach@viet-lach
```

Mở phiên Claude Code mới rồi gõ lệnh dưới. Skill kiểm tra Node (≥ 20.9), pnpm, poppler, qpdf, Python, hỏi trước khi cài thứ còn thiếu, rồi cài website:

```text
/viet-lach:cai-dat
```

Sau mỗi lần cập nhật plugin, chạy lại `/viet-lach:cai-dat`. Tài liệu trong `~/viet-lach/` không bị ảnh hưởng.

Google Docs, Google Drive, web lớp và Claude in Chrome là các kết nối riêng, bật trong Claude trước khi dùng.

**Phát triển plugin:** thêm marketplace bằng đường dẫn thư mục clone (`claude plugin marketplace add "$PWD"`), khi đó Claude Code đọc file tại chỗ.

## Dùng

Trong Claude Code:

```text
/viet-lach:tieu-luan
```

Skill tự bật website ở http://localhost:3939, nhắc bài đang ở đâu rồi làm tiếp.

Khung dàn bài lên website ngay khi đọc xong đề. Mỗi câu bạn trả lời được đưa vào đúng mục; đủ ý thì thành dàn ý chi tiết, rồi Claude tìm nguồn cho từng ý và gắn vào ngay.

Có Google Doc rồi thì website hiện bài như trang Google Docs, thẻ duyệt nằm ở lề phải cạnh chỗ sửa; Bằng chứng, Nguồn, Tiến độ mở ở cột bên cạnh. Duyệt trên website thì quyết định được đưa vào Google Doc khi Claude làm tiếp, vì website không tự gọi Google.

Lần đầu, Claude Code hỏi cho phép công cụ `ghi` của plugin: chọn luôn cho phép thì các câu trả lời sau tự lên website. Công cụ này chỉ ghi vào dữ liệu bài trên máy bạn và không bấm Duyệt thay bạn được.

Phím tắt: `A` duyệt, `E` trả lời để Claude sửa lại, `R` bác, `U` hoàn tác, `J`/`K` chuyển đề xuất.

| Bước | Skill | Việc |
|---|---|---|
| 1 | `doc-de` | Đọc đề, hạn nộp, quy định |
| 2 | `dung-lap-luan` | Hỏi từng câu để bạn tự ra luận điểm, phản biện, chốt bản lập luận một trang |
| 3 | `lay-nguon` | Tìm và tải toàn văn |
| 4 | `kiem-chung-trich-dan` | Đối chiếu trích dẫn theo 4 câu hỏi |
| 5 | `chup-bang-chung` | Ảnh trang gốc có tô màu |
| 6 | `sua-bai-docs` | Đề xuất trong Doc, chờ duyệt, chấp nhận hoặc bác |
| 7 | `kiem-tra-nop` | Kiểm tra trước khi nộp |
| | `cai-dat`, `dong-bo-web` | Hỗ trợ |

## Ba phép kiểm bằng máy

| Lệnh | Kiểm gì |
|---|---|
| `kiem-nguon` | Nguồn có trong OpenAlex, Crossref, DataCite không, thông tin có khớp không, bài có bị rút không |
| `kiem-trich` | Câu gốc có đúng nguyên văn trong PDF không; câu trong bài có lệch số, chiều, nhân quả so với câu gốc không |
| tự chạy khi đề xuất sửa | Trước và sau có đổi số, mất trích dẫn, mất từ dè dặt, đảo ý không |

Hai phép sau so chữ, không hiểu nghĩa: chúng chỉ ra chỗ cần đọc lại, không thay được việc đọc. `kiem-nguon` gửi DOI, tên bài, tác giả, năm tới ba dịch vụ trên; nội dung bài của bạn không được gửi đi.

## Dữ liệu

```
~/viet-lach/data/
  essays.json          # { activeEssayId, essays: [id] }
  <id bài>/
    essay.json         # môn, đề, docId, hạn nộp, bước hiện tại, quy định dùng AI
    state.md           # trạng thái để nạp lại sau compact
    dan-bai.json       # dàn bài: mục, ý, nguồn của từng ý
    lap-luan.md        # bản lập luận
    document.json      # bản sao Google Doc và trạng thái các đề xuất
    changes.json       # thay đổi: before, after, reason, status, note, decidedVia, revisionOf, suggestionId
    sources.json       # nguồn
    evidence.json      # câu trích, 4 câu hỏi, ảnh
    evidence/          # ảnh PNG
    questions.json     # câu hỏi đang mở
```

Skill và website đều ghi qua API của website, xếp hàng từng lần ghi, nên không đè lên nhau. Schema nằm ở `plugins/viet-lach/web/lib/schema.ts`. Tự sao lưu `~/viet-lach/` nếu muốn giữ lâu dài. Đổi chỗ lưu bằng biến môi trường `VIET_LACH_HOME`.

## Sau khi phiên bị compact

Hook `SessionStart` nạp lại `rules.md` và `state.md` cho những phiên đã dùng skill `viet-lach`. Phần nạp vào tối đa 10.000 ký tự, nên giữ `rules.md` dưới 6.000 và `state.md` dưới 2.500.

## Kiểm thử

```bash
cd plugins/viet-lach/web && pnpm test
```
