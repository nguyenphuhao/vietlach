# Hướng dẫn cho Claude khi làm việc trong repo này

- Repo công khai chứa plugin `viet-lach` (Viết Lách) ở `plugins/viet-lach/`: skill, quy tắc, hook và script.
- Skill nằm ở `plugins/viet-lach/skills/<ten-skill>/SKILL.md`. Sau khi thêm/sửa skill: chạy `python3 scripts/validate.py` và phải pass.
- Sửa script hoặc hook: chạy `node --test plugins/viet-lach/tests/*.test.mjs` và phải pass.
- "Doc" trong skill nghĩa là Claude Doc. Cấu trúc Doc và cách viết đè nằm ở một chỗ: `skills/tieu-luan/references/claude-docs.md`; skill khác trỏ tới, không chép lại.
- Plugin phải chạy được khi cài thẳng từ repo. Tài liệu người dùng nằm ở `~/viet-lach/`, không bao giờ đưa vào repo.
- Sửa plugin thì tăng `version` trong `plugins/viet-lach/.claude-plugin/plugin.json`.
- Viết cho người viết ở mọi trường: không đưa tên trường, môn học, giảng viên, ID tài liệu hay thông tin cá nhân vào repo.
- Sửa quy trình (bước, điều kiện qua bước, phép kiểm, nhãn, ranh giới) thì cập nhật luôn workflow design trên Claude Design trong cùng lượt, chưa cập nhật là chưa xong. Không đưa link design vào repo; không biết link thì hỏi.
