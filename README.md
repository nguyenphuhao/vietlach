# Viết Lách cho Claude Code

Bộ skill học thuật cho Claude Code: quy trình 7 bước làm tiểu luận, làm việc ngay trong Claude Docs.

Đọc xong đề, Claude tạo một Claude Doc có sẵn khung bài và câu hỏi cho từng mục. Bạn trả lời tới đâu, ý của bạn viết đè lên câu hỏi tới đó. Claude hỏi tiếp, phản biện, tìm nguồn và đối chiếu trích dẫn; ý tưởng và quyết định là của bạn.

## Cài đặt

```bash
claude plugin marketplace add nguyenphuhao/vietlach
```

```bash
claude plugin install viet-lach@viet-lach
```

Bật connector **Claude Docs** trong Claude. Google Drive, Google Docs, web lớp và Claude in Chrome là tuỳ chọn, dùng khi tải nguồn và định dạng bản nộp. Các lệnh kiểm PDF cần thêm poppler, Python, Pillow: Claude hỏi trước khi cài, lúc cần tới.

## Tự cập nhật

Claude Code tắt tự cập nhật với marketplace ngoài, và plugin không tự bật được. Bật một lần: gõ `/plugin`, vào **Marketplaces**, chọn `viet-lach`, bật auto-update. Hoặc thêm vào `~/.claude/settings.json`:

```json
{
  "extraKnownMarketplaces": {
    "viet-lach": {
      "source": { "source": "github", "repo": "nguyenphuhao/vietlach" },
      "autoUpdate": true
    }
  }
}
```

Chưa bật thì khi bắt đầu làm bài, Claude vẫn báo nếu có bản mới. Việc này chỉ tải số phiên bản từ GitHub; đặt biến môi trường `VIET_LACH_BAN_MOI` thành chuỗi rỗng để tắt.

## Dùng

Trong Claude Code:

```text
/viet-lach:tieu-luan
```

Doc của bài có bốn tab:

| Tab | Có gì |
|---|---|
| Dàn ý | Từng mục: đề cần gì, câu hỏi, rồi ý của bạn. Luận điểm nằm trên cùng |
| Nguồn | Ý nào dựa vào nguồn nào, câu gốc, trang, đã kiểm chứng chưa |
| Ghi nhớ | Yêu cầu của đề, điều đã chốt, câu cần hỏi giảng viên, Claude đã góp gì |
| Bài viết | Từ bước 6: dàn ý thành bài, sửa bằng đề xuất ✓ ✕ |

Trả lời ngay dưới câu hỏi, comment vào một câu, hoặc nhắn trong chat đều được. Muốn comment tự gọi Claude thì dán link Doc vào chat một lần; không thì trả lời xong nhắn "xem Doc".

**Hai cách làm:** lúc bắt đầu bài, Claude hỏi bạn muốn **làm cặp với AI** (hỏi đáp từng câu) hay để **AI tự đóng nhiều vai** rồi bạn quyết định. Đổi lúc nào cũng được. Ở cách thứ hai, bạn kể một lần, trả lời vài câu quan trọng giữa chừng. Ba agent hỏi, trả lời, phản biện nhau, chỉ dùng điều bạn đã kể; chỗ thiếu để trống và hỏi lại bạn. Bạn xem lại dàn ý rồi mới chốt. Cách này tốn hạn mức hơn.

| Bước | Skill | Việc |
|---|---|---|
| 1 | `doc-de` | Đọc đề, tạo Doc có khung và câu hỏi |
| 2 | `dung-lap-luan` | Brainstorm từng phần, phản biện, chốt từng mục |
| 3 | `lay-nguon` | Tìm nguồn cho từng ý, tải toàn văn |
| 4 | `kiem-chung-trich-dan` | Đối chiếu trích dẫn theo 4 câu hỏi |
| 5 | `chup-bang-chung` | Ảnh trang gốc có tô màu |
| 6 | `sua-bai-docs` | Viết và sửa trong Doc, rồi đưa sang Google Docs hoặc Word để định dạng |
| 7 | `kiem-tra-nop` | Kiểm tra PDF trước khi nộp |

## Kiểm bằng máy

| Lệnh | Kiểm gì |
|---|---|
| `kiem-nguon` | Nguồn có trong OpenAlex, Crossref, DataCite không, thông tin có khớp không, bài có bị rút không |
| `kiem-trich` | Câu gốc có đúng nguyên văn trong PDF không, kể cả dấu âm, `<` `>` và phần bị lược; câu trong bài có lệch số, chiều, nhân quả so với câu gốc không |
| `kiem-tra-nop` | Bản PDF còn nhãn hay chỗ trống không, trích dẫn có khớp tên và năm với danh mục không |
| `so-cau` | Sửa câu có đổi số, mất trích dẫn, mất từ dè dặt, đảo ý, nói mạnh hay nhẹ hơn không |

Ba phép sau so chữ, không hiểu nghĩa: chúng chỉ ra chỗ cần đọc lại, không thay được việc đọc. `kiem-nguon` gửi tác giả, năm, tên bài, DOI tới ba dịch vụ trên, không gửi nội dung bài.

## Dữ liệu

Bài nằm trong Claude Doc ở tài khoản Claude của bạn, mặc định chỉ bạn xem được. Trên máy chỉ có `~/viet-lach/`: `bai/` (link của từng bài, ảnh trang nguồn), `rules.md` nếu bạn đã sửa quy tắc, `.venv/`. Đổi chỗ bằng biến môi trường `VIET_LACH_HOME`.

Dùng bản 0.x có website: bài cũ vẫn còn nguyên ở `~/viet-lach/data/`. Bước 0 nhắc và hỏi bạn trước khi chuyển sang Claude Doc.

Sau khi phiên bị compact, hook `SessionStart` luôn nạp lại quy tắc, cho mọi phiên đã đụng tới Viết Lách (gọi skill, chạy lệnh, hoặc có link Doc của bài), kèm link của đúng bài phiên đó đang làm. Giữ `rules.md` dưới 6.000 ký tự.

## Phát triển

Thêm marketplace bằng đường dẫn thư mục clone (`claude plugin marketplace add "$PWD"`) để Claude Code đọc file tại chỗ.

```bash
python3 scripts/validate.py
```

```bash
node --test plugins/viet-lach/tests/*.test.mjs
```
