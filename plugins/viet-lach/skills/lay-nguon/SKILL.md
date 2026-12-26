---
name: lay-nguon
description: Tìm và tải toàn văn bài báo, sách, báo cáo làm nguồn cho tiểu luận, ưu tiên nguồn sơ cấp, tìm ở các kho đúng ngành và Google Scholar, lưu vào thư mục nguồn của bài và ghi vào bảng Nguồn của Claude Doc. Dùng khi người viết nói "tìm nguồn", "tìm nghiên cứu về...", "tải bài này", "bài này có thật không", hoặc khi một luận cứ còn thiếu nguồn. Bước 3 của quy trình Viết Lách.
allowed-tools: Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/viet-lach.mjs" *)
---

# Lấy nguồn

Làm theo `${CLAUDE_PLUGIN_ROOT}/rules.md` (đọc nếu chưa có trong phiên).

Một nguồn chỉ được ghi vào danh sách khi đã mở được trang của nó và tên tác giả, năm, tên bài khớp. Nhớ mang máng có một nghiên cứu như vậy thì đi tìm, không ghi.

## Tìm

- **Đi từng ý một** trong tab Dàn ý, theo thứ tự trong bài, chỉ những ý có nhãn `(cần nguồn)`. Với mỗi ý: tìm, tra có thật, thêm một dòng vào bảng ở tab Nguồn, đổi nhãn thành `(Tác giả, năm)`, rồi mới sang ý kế. Người viết thấy bài đầy dần, và phiên có đứt giữa chừng cũng không mất phần đã tìm.
- Từ 4 ý cần nguồn trở lên thì chia cho subagent tìm song song: đọc `${CLAUDE_PLUGIN_ROOT}/skills/tieu-luan/references/subagent.md`. Chỉ phiên chính ghi vào Doc.
- Đếm số nguồn đề đòi. Ý có nhãn `(cần nguồn)` ít hơn số đó thì hỏi người viết còn ý nào đang dựa vào điều đọc được, hoặc tìm nguồn cho lý thuyết và cách giải thích khác. Không trích thêm cho đủ số.
- Một nguồn dùng được cho nhiều ý thì gắn cho từng ý, sau khi xem nó có thật sự ủng hộ ý đó không.
- Chưa có dàn ý được duyệt thì chỉ tìm nhanh vài bài để định hướng, rồi quay về `viet-lach:dung-lap-luan`. **Sát hạn (từ 3 ngày) thì tìm song song luôn:** gắn `(cần nguồn)` cho các ý ít khả năng đổi trước, rồi tìm cho các ý đó.
- Nguồn sơ cấp trước. Bài tổng quan dùng để lần ra bài gốc, rồi đọc bài gốc.
- **Không trích slide bài giảng, Wikipedia, blog.** Cơ sở lý thuyết trích từ sách hoặc giáo trình (kèm số trang), nhận định về thực tế trích từ báo cáo khoa học, hoặc loại nguồn mạnh của ngành (văn bản luật, tác phẩm gốc, số liệu thống kê chính thức). Slide dùng để biết giảng viên dạy khái niệm nào và lần ra sách gốc, thường ở trang tài liệu tham khảo cuối slide. Đề bắt buộc dùng tài liệu học phần thì ưu tiên giáo trình của môn; chỉ có slide thì nói với người viết, để họ hỏi giảng viên.
- Sách kinh điển chưa đọc được bản gốc thì trích giáo trình đã đọc, theo dạng "dẫn theo", không ghi như đã đọc bản gốc.
- Tìm cả nghiên cứu cho kết quả ngược (nguồn làm lung lay luận cứ thì báo người viết và quay lại bước 2, không giấu), và nghiên cứu trên mẫu gần với đề tài (cùng nước, cùng lứa tuổi).
- Báo người viết theo từng mục của bài: ý nào đã có nguồn (kèm link và một dòng "vì sao hợp"), ý nào chưa thấy. Đã có quyền `tai` thì tải luôn trong giới hạn; chưa có thì hỏi trước khi tải.

## Tìm ở đâu

Đọc `${CLAUDE_PLUGIN_ROOT}/skills/lay-nguon/references/noi-tim.md`: phần Dùng chung và đúng ngành của bài. Ở đó có link tìm sẵn, nơi nào chạy lệnh được, và loại nguồn được coi là mạnh trong ngành. Mỗi ý tìm ít nhất một nơi quốc tế và một nơi trong nước.

Kết quả tìm kiếm chỉ cho biết bài tồn tại, chưa cho biết bài ủng hộ ý đang cần. Khi trích thì ghi tạp chí hay sách gốc, không ghi nơi tìm.

## Chưa tìm thấy nguồn

"Không thấy" là kết quả hợp lệ. Không gắn tạm một bài gần giống, và subagent không được điền cho đủ. Với từng ý, làm lần lượt, có nguồn dùng được thì dừng:

1. **Đổi từ khoá.** Lời kể đời thường khác thuật ngữ: "ba mẹ mỗi người một ý" là *coparenting*, "chiều theo cho nín" là *coercion, negative reinforcement*, "ôm dỗ rồi nói chuyện" là *emotion coaching, emotion socialization*. Thử ít nhất ba cách gọi, cả tiếng Anh lẫn tiếng Việt.
2. **Tìm đủ nơi:** mọi nơi trong danh sách của ngành, Google Scholar, từng tạp chí trong nước. Thêm *meta-analysis* hay *systematic review*: một bài tổng hợp thường thay được nhiều bài lẻ.
3. **Lần theo bài đã có:** danh mục tài liệu của nó, và **Cited by**, **Related articles** trên Scholar.
4. **Tách ý.** Ý ghép nhiều vế thì tìm nguồn cho từng vế, rồi viết rõ chỗ nối là suy luận của người viết.
5. **Lên một bậc:** không có nghiên cứu cho đúng tình huống thì dùng lý thuyết trong sách cho cơ chế chung, và ghi là áp dụng.

Đã qua cả năm mà chưa có thì **đưa người viết danh sách việc tự làm**, xếp theo khả năng ra kết quả, cụ thể cho ý đó:

- Link tìm soạn sẵn trên Scholar, kèm từ khoá và loại bài cần chọn.
- Thư viện trường (cổng tạp chí thường mở được bài bị khoá), mượn sách nào, chương nào.
- Hỏi giảng viên hoặc thủ thư: soạn sẵn câu hỏi.
- Bài bị khoá: tìm bản tác giả tự đăng, hoặc viết thư xin tác giả, Claude soạn giúp.

Sát hạn mà vẫn chưa có thì đề xuất: viết lại thành quan sát của người viết, thu hẹp thành "có thể", đưa vào phần hạn chế, hoặc bỏ. Người viết chọn. Ý gánh luận điểm mà không có nguồn thì nói thẳng, và quay lại bước 2.

Ghi ở cuối tab Nguồn: ý nào chưa có, đã tìm ở đâu, từ khoá gì, ngày nào.

## Tải toàn văn

1. Thử tải trực tiếp từ nhà xuất bản hoặc kho của trường: `curl -L -o <file> <url>`, rồi `file <file>` phải ra "PDF document".
2. Shell bị chặn thì dùng Claude in Chrome: mở trang bài trong tab mới, chạy JavaScript trong chính trang đó:

```js
const r = await fetch(PDF_URL, { credentials: 'include' });
const b = await r.blob();
const head = new TextDecoder().decode(await b.slice(0, 5).arrayBuffer());
if (head !== '%PDF-') throw new Error('Không phải PDF: ' + head);
const a = document.createElement('a');
a.href = URL.createObjectURL(b);
a.download = 'ten-file.pdf';
a.click();
```

File nằm trong `~/Downloads`, có khi mang tên tạm `.com.google.Chrome.XXXX`: kiểm tra đúng file rồi mới đổi tên và chuyển đi.

Trình duyệt trong app hiện hộp thoại lưu file, Claude không bấm được: nói với người viết tên file và thư mục cần lưu.

### Bị chặn

Xem bị chặn kiểu nào rồi làm đúng kiểu đó. **Không vượt CAPTCHA, chốt chống bot, đăng nhập hay paywall; không dùng trang lậu.**

| Dấu hiệu | Cách làm |
|---|---|
| Lệnh bị 403, không kết nối được hoặc trả trang HTML | **Mở bằng trình duyệt trước khi kết luận.** Mở được thì tải như trên |
| Trình duyệt cũng ra trang "Attention Required", "Just a moment", CAPTCHA | Dừng ở trang đó. Tìm bản mở ở nơi khác: PubMed Central (`https://www.ncbi.nlm.nih.gov/research/bionlp/RESTful/pmcoa.cgi/BioC_json/<PMCID>/unicode` cho chữ toàn văn), kho lưu trữ của trường tác giả, trang tác giả tự đăng |
| 429, 5xx | Đợi, thử lại một lần. Vẫn lỗi thì để cuối lượt |
| Đòi trả tiền hoặc đăng nhập | Thư viện trường của người viết, hoặc soạn thư xin tác giả |
| Không cách nào ở trên được | Gửi người viết link trang bài và tên file cần đặt, họ tải bằng trình duyệt của mình rồi bỏ vào `nguon/` |

Bản chữ không có số trang: đọc để hiểu thì được, trích nguyên văn thì phải có số trang từ PDF, hoặc trích theo mục và đoạn đúng chuẩn trích dẫn của bài. Không có toàn văn thì ghi "mới đọc tóm tắt", và không dùng làm căn cứ cho luận điểm.

## Lưu

- Lưu vào `nguon/` trong thư mục của bài, tên `Tác giả - Năm - Tên bài.pdf`. Bài đã có thư mục trên Google Drive thì tải thêm lên `Nguồn/`. Cả hai: `${CLAUDE_PLUGIN_ROOT}/skills/tieu-luan/references/thu-muc.md`.
- Trong bảng Nguồn, ghi link, DOI, sơ cấp hay thứ cấp, và **đã đọc tới đâu**: toàn văn, tóm tắt, hay mới tải.

## Danh mục tài liệu

Nguồn vào bảng "đã đọc toàn văn" thì ghi luôn mục đầy đủ ở phần *Danh mục tài liệu tham khảo* của tab Nguồn, đừng để tới lúc nộp mới gom.

1. Lấy đủ tác giả, năm, tên bài, tên tạp chí, tập, số, trang hoặc số bài, DOI từ **trang bài hoặc trang đầu PDF**; Crossref (`https://api.crossref.org/works/<DOI>`) để đối chiếu. Thiếu thông tin nào thì ghi "thiếu", không đoán.
2. Năm: lấy năm của số báo, không lấy năm đăng online. Năm trong bài và trong danh mục phải giống nhau.
3. Mở thử từng DOI. Có bài in DOI chưa đăng ký, bấm vào ra lỗi 404: khi đó dùng link trang bài. Ra 403 hay 503 là nhà xuất bản chặn lệnh, chưa phải DOI hỏng: xem `https://doi.org/api/handles/<DOI>`, `responseCode` 1 là có đăng ký, 100 là không. Link hay năm sai thì sửa cả dòng trong bảng Nguồn.
4. Theo đúng chuẩn của đề (APA, IEEE, Chicago, chuẩn của trường). Không chắc thì tra trang chính thức của chuẩn đó, không mở được thì nói là chưa kiểm. Mẫu APA 7 cho bài báo: `Họ, T. (năm). Tên bài viết thường. *Tên Tạp Chí*, *tập*(số), trang đầu–trang cuối. https://doi.org/...`; tạp chí đánh số bài thì thay trang bằng `Article 394`. Trường có cách ghi riêng cho tên người Việt thì theo trường; không có thì giữ nguyên họ tên đầy đủ và nói với người viết.
5. Chỉ chuyển sang bài nguồn thật sự được trích. Tab Bài viết có mục Tài liệu tham khảo chép từ đây, không gõ lại.

## Tra nguồn có thật không

Trước khi đưa nguồn vào bảng, và lần nữa trước khi nộp:

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/viet-lach.mjs" kiem-nguon --tac-gia "Bowlby, J." --nam 1969 --ten "Attachment and loss" --doi ""
```

Lệnh tra OpenAlex, Crossref, DataCite. Nó gửi đi DOI, tên bài, tác giả, năm, không gửi nội dung bài của người viết.

| Kết quả | Làm gì |
|---|---|
| KHỚP | Đọc tên bài lệnh in ra, đúng bài mình cần thì dùng được. Lệnh báo số báo ra năm khác thì ghi theo năm đó. Lệnh tìm ra DOI mà nguồn chưa ghi thì hỏi người viết có thêm không |
| LỆCH chỉ ở năm, sách hay tác phẩm cũ | Thường là bản in lại. Trích theo bản đã đọc, APA ghi cả hai năm (1959/2017). Không tự đổi năm |
| LỆCH THÔNG TIN | Mở trang gốc, xem DOI sai hay phần ghi sai, rồi sửa nguồn và tra lại. "Không thấy" một tác giả nghĩa là tên đó không có trong bản ghi: có thể ghi nhầm người, hoặc bản ghi thiếu |
| KHÔNG THẤY | **Chưa phải là bịa**: nhiều bài tiếng Việt, sách, báo cáo không có trong ba nơi này. Phải mở được trang gốc hoặc bản PDF. Không mở được gì thì không dùng |
| CHƯA RÕ | Lỗi mạng hoặc máy chủ quá tải. Chạy lại sau, không coi là đạt |
| BÀI ĐÃ BỊ RÚT | Báo người viết ngay và đề xuất nguồn thay. Chỉ giữ khi bài viết nói về chính việc bị rút |

"Chưa rõ có bị rút không" nghĩa là chưa biết, không phải là không.

Tên tác giả ghi đúng như in trên bài: bài tiếng Việt giữ dấu, bài tiếng Anh giữ cách viết không dấu.
