# Hướng dẫn cho Claude khi làm việc trong repo này

- Repo công khai chứa plugin `viet-lach` (Viết Lách) ở `plugins/viet-lach/`: skill, quy tắc, hook, script và website.
- Skill nằm ở `plugins/viet-lach/skills/<ten-skill>/SKILL.md`. Sau khi thêm/sửa skill: chạy `python3 scripts/validate.py` và phải pass.
- Sửa website hoặc script: chạy `pnpm test` trong `plugins/viet-lach/web/` và phải pass.
- Plugin phải chạy được khi cài thẳng từ repo. Tài liệu người dùng nằm ở `~/viet-lach/`, không bao giờ đưa vào repo.
- Sửa plugin thì tăng `version` trong `plugins/viet-lach/.claude-plugin/plugin.json`.
- Viết cho người viết ở mọi trường: không đưa tên trường, môn học, giảng viên, ID tài liệu hay thông tin cá nhân vào repo.
