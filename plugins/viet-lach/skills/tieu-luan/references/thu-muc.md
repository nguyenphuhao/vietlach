# Thư mục của bài

Có **trước khi brainstorm**, để đề, nguồn và bản nộp có chỗ sẵn. Bản đang viết vẫn là Claude Doc.

## Trên máy

`viet-lach.mjs bai "<id>" --ten "<tên bài>"` tự tạo, và in ra đường dẫn:

```
~/viet-lach/bai/<id>/      (máy đặt VIET_LACH_HOME thì ở đó; theo đường dẫn lệnh in ra)
  de/        đề, hướng dẫn trình bày, bài mẫu, slide
  nguon/     PDF nguồn: Tác giả - Năm - Tên bài.pdf
  bang-chung/ ảnh trang nguồn đã tô màu
  bai-nop/   bản Word, PDF đã xuất
```

Người viết tự tải được bài nào thì bỏ vào `nguon/`. Đầu bước 3 và bước 4 xem thư mục này có file mới không: đọc trang đầu để biết bài gì, đổi tên theo mẫu, tra `kiem-nguon`, rồi thêm vào bảng Nguồn.

## Trên Google Drive

Tạo khi đưa bài sang Google Docs, hoặc sớm hơn nếu người viết muốn. Đã có quyền `drive` thì làm rồi báo lại. Chưa có thì nói sẽ tạo thư mục tên gì, tải lên file nào, và hỏi:

```
<Tên bài>/
  <Tên bài>        Google Doc, bản để định dạng và nộp
  Nguồn/           các PDF trong nguon/
```

1. Sổ link đã có `drive` thì dùng lại, không tạo thư mục thứ hai. Chưa có thì tạo bằng `create_file` của Google Drive (loại `application/vnd.google-apps.folder`), rồi lưu ngay: `viet-lach.mjs bai "<id>" --drive "<ID thư mục bài>" --sources "<ID thư mục Nguồn>"`.
2. Google Doc tạo thẳng trong thư mục bài (`parentId`). Doc đã có từ trước ở nơi khác thì hỏi họ có chuyển vào không.
3. Tải PDF lên `Nguồn/` với `disableConversionToGoogleType: true`. Công cụ nhận tham chiếu file thì truyền `base64Content` dạng `sha256:<hex>:<đường dẫn tuyệt đối>`; không thì theo mô tả của công cụ trong phiên. File quá lớn: `qpdf --compress-streams=y --object-streams=generate vao.pdf ra.pdf`.
4. **Đồng bộ lần sau:** liệt kê file đang có trong `Nguồn/` rồi chỉ tải file còn thiếu, so theo tên. Không xoá và không ghi đè gì trên Drive khi họ chưa yêu cầu.
5. Báo lại: đã tải mấy file, file nào không tải được, link thư mục.

Thư mục để **riêng tư**. Nhiều PDF có bản quyền nên không đặt chia sẻ công khai. Người viết muốn gửi giảng viên thì nhắc họ một câu, và để họ tự bật chia sẻ.

`de/` không tải lên, trừ khi họ muốn.
