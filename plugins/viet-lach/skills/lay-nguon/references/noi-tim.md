# Danh sách nơi tìm nguồn, theo ngành

Đọc phần **Dùng chung** và ngành của bài (`nganh` trong sổ link); bài nằm giữa hai ngành thì đọc cả hai. Bước 0 in ra "Nơi tìm nguồn riêng" thì đọc thêm file đó: đó là nơi riêng của người viết, ưu tiên trước danh sách này.

Tìm được một nơi mới dùng tốt, hoặc thấy một nơi đã hỏng: ghi một dòng vào `noi-tim.md` trong thư mục dữ liệu (mặc định `~/viet-lach/`, hoặc `VIET_LACH_HOME`) (ngành, tên, link tìm, dùng cho gì, ngày thử), để lần sau khỏi dò lại.

Cột *Mở bằng*: **lệnh** là `curl` chạy được, **trình duyệt** là phải mở trong trình duyệt của phiên. `<từ khoá>` phải mã hoá URL. Trạng thái thử ngày 26/12/2026; nơi ghi *chưa thử* thì thử một lượt trước khi tin.

## Dùng chung

| Nơi | Link tìm | Mở bằng | Ghi chú |
|---|---|---|---|
| Google Scholar | `https://scholar.google.com/scholar?q=<từ khoá>` | trình duyệt | Rộng nhất, cả tiếng Việt. Vài lượt mỗi ý, gặp CAPTCHA thì dừng và gửi link cho người viết |
| VJOL, mọi tạp chí Việt Nam | `https://vjol.info.vn/index/vi/search/search/?query=<từ khoá>` | trình duyệt | Tìm trong **từng tạp chí** (thay `index` bằng mã tạp chí) ra sát hơn nhiều so với tìm chung |
| Crossref | `https://api.crossref.org/works?query=<từ khoá>&rows=10&select=title,DOI,author,issued` | lệnh | Tên bài và DOI, không có toàn văn |
| DOAJ | `https://doaj.org/api/search/articles/<từ khoá>?pageSize=10` | lệnh | Tạp chí mở, chủ yếu tiếng Anh |
| Open Library | `https://openlibrary.org/search.json?q=<tên sách>&limit=5` | lệnh | Kiểm sách có thật, đúng tác giả |
| Thư viện trường của người viết | hỏi người viết | người viết | Mở được bài và sách bị khoá |

Semantic Scholar hay từ chối vì quá lượt. CORE chặn truy cập tự động. ResearchGate: chỉ lấy bản do chính tác giả đăng.

## Tâm lý, y khoa, sức khoẻ

*Nguồn mạnh: nghiên cứu gốc, tổng quan hệ thống, phân tích gộp; sách giáo khoa cho lý thuyết.*

| Nơi | Link tìm | Mở bằng |
|---|---|---|
| PubMed | `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&retmode=json&retmax=10&sort=relevance&term=<từ khoá>` | lệnh |
| Europe PMC | `https://www.ebi.ac.uk/europepmc/webservices/rest/search?format=json&resultType=core&query=<từ khoá>` | lệnh |
| Tạp chí Tâm lý học Việt Nam (Hội Tâm lý học Việt Nam) | `https://vjol.info.vn/tctamlyVN/vi/search/search/?query=<từ khoá>` | trình duyệt |
| Tạp chí Tâm lý học (cũ, nay sáp nhập) | `https://vjol.info.vn/TLH/vi/search/search/?query=<từ khoá>` | trình duyệt |
| Tạp chí Xã hội học và Tâm lý học (từ 2025) | `https://www.vjsp.vn/index.php/tapchi/search?query=<từ khoá>` | lệnh |
| Tạp chí Tâm lý – Giáo dục | `https://vjol.info.vn/tlgd/vi/search/search/?query=<từ khoá>` | trình duyệt |
| Tạp chí Nghiên cứu Y học | `https://tapchinghiencuuyhoc.vn/index.php/tcncyh/search?query=<từ khoá>` | lệnh |

PubMed nhận `[tiab]`, `[ti]`, dấu `*`, và `free full text[sb]`. Europe PMC cho biết `isOpenAccess`, `pmcid`.

## Giáo dục

*Nguồn mạnh: nghiên cứu ở lớp học, văn bản chương trình, giáo trình.*

| Nơi | Link tìm | Mở bằng |
|---|---|---|
| ERIC | `https://api.ies.ed.gov/eric/?format=json&rows=10&search=<từ khoá>` | lệnh |
| Tạp chí Giáo dục | `https://tcgd.tapchigiaoduc.edu.vn/index.php/tapchi/search?query=<từ khoá>` | lệnh |
| Tạp chí Khoa học ĐH Sư phạm TP.HCM | `https://journal.hcmue.edu.vn/index.php/hcmuejos/search?query=<từ khoá>` | lệnh |
| Tạp chí Khoa học và Giáo dục (Huế) | `https://tckhgd.dhsphue.edu.vn/index.php/jse/search?query=<từ khoá>` | lệnh |
| HNUE Journal of Science | `https://hnuejs.edu.vn` | trình duyệt, *chưa thử tìm* |

## Kinh tế, kinh doanh, quản lý

*Nguồn mạnh: bài tạp chí, working paper có tên tổ chức, số liệu thống kê chính thức. Số liệu phải ghi năm và nơi công bố.*

| Nơi | Link tìm | Mở bằng |
|---|---|---|
| RePEc / IDEAS | `https://ideas.repec.org/cgi-bin/htsearch2?q=<từ khoá>` | lệnh |
| World Bank, tài liệu | `https://search.worldbank.org/api/v3/wds?format=json&rows=10&qterm=<từ khoá>` | lệnh |
| Cục Thống kê Việt Nam | `https://www.nso.gov.vn` | lệnh |
| SSRN, báo cáo thường niên của doanh nghiệp | tìm qua Google Scholar, trang doanh nghiệp | *chưa thử* |

## Luật, chính sách công

*Nguồn mạnh: chính văn bản luật (số hiệu, điều, khoản, còn hiệu lực hay không), bản án, rồi mới tới bài bình luận.*

| Nơi | Link tìm | Mở bằng |
|---|---|---|
| Cơ sở dữ liệu quốc gia về văn bản pháp luật | `https://vbpl.vn` | trình duyệt (lệnh bị chặn), *chưa thử tìm* |
| Công bố bản án | `https://congbobanan.toaan.gov.vn` | *chưa thử* |
| Tạp chí luật | VJOL, tìm theo từng tạp chí | trình duyệt |

## Công nghệ thông tin, kỹ thuật, khoa học tự nhiên

*Nguồn mạnh: bài hội nghị và tạp chí đã phản biện, tiêu chuẩn, tài liệu chính thức của công nghệ. Bài arXiv chưa phản biện thì ghi rõ là bản thảo.*

| Nơi | Link tìm | Mở bằng |
|---|---|---|
| arXiv | `https://export.arxiv.org/api/query?max_results=10&search_query=all:<từ khoá>` | lệnh |
| DBLP | `https://dblp.org/search?q=<từ khoá>` | trình duyệt (lệnh bị chặn), *chưa thử tìm* |
| IEEE Xplore, ACM Digital Library | qua Google Scholar hoặc thư viện trường | *chưa thử* |

## Văn học, lịch sử, xã hội học, truyền thông

*Nguồn mạnh: chính tác phẩm, tư liệu gốc (ghi bản in, trang), rồi tới công trình nghiên cứu. Bài báo chí là đối tượng phân tích, không phải căn cứ học thuật.*

| Nơi | Link tìm | Mở bằng |
|---|---|---|
| Tạp chí Xã hội học và Tâm lý học | `https://www.vjsp.vn/index.php/tapchi/search?query=<từ khoá>` | lệnh |
| Tạp chí chuyên ngành trong nước | VJOL, tìm theo từng tạp chí | trình duyệt |
| JSTOR, Project MUSE | qua Google Scholar hoặc thư viện trường | *chưa thử* |

## Ngành chưa có ở đây

Dùng phần Dùng chung, rồi hỏi người viết hai điều: thầy cô hay dẫn tạp chí nào, và danh mục cuối giáo trình có những tên nào. Ghi lại vào file `noi-tim.md` đó.
