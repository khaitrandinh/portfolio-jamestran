# Portfolio James Tran — Design

## Intent
Trang portfolio tĩnh cho James Tran. Người xem: recruiter và client, lướt dưới 1 phút. Mục tiêu: được thuê hoặc được liên hệ.

## Goals
- Hướng B: dev-tech tối. Nội dung đứng trước, UI lùi lại.
- Design system dùng token (CSS variables), có trang `/styleguide`.
- Deploy GitHub Pages, sau đó gắn domain riêng.

## Non-goals
Blog, CMS, form có backend (chỉ `mailto`).

## Anti-goals
Trông như template chung chung; chữ khó đọc (contrast dưới WCAG AA); nội dung giả trông như thật.

## Constraints
- Astro + Tailwind (v4, qua `@tailwindcss/vite`), site tĩnh.
- Repo public `khaitrandinh/portfolio-jamestran`; link tạm `https://khaitrandinh.github.io/portfolio-jamestran/`.
- Nội dung chưa có: để placeholder rõ ràng ("Tên dự án 1", "email@example.com").

## Design system
- Màu: nền `#0b0d10`, chữ xám sáng, accent xanh lá neon `#39ff88`, neutral 5 bậc (đúng số bậc đang dùng).
- Font: Space Grotesk (heading), JetBrains Mono (nhãn, code), Inter (nội dung).
- Chữ thang 1.25 (12, 14, 16, 20, 24, 32, 48, 64), heading dùng `clamp()`.
- Khoảng cách lưới 4px. Bo góc 4px và 8px. Viền mảnh, không bóng đổ.
- Motion 120/200/320ms, tôn trọng `prefers-reduced-motion`.
- Breakpoint 640/1024/1280, container tối đa 1120px.

## Pages
Home: Hero, Dự án (3 thẻ), About, Kinh nghiệm, Liên hệ. Thêm `/styleguide`.

## Approaches considered
1. Astro + Tailwind (chọn): nhanh, tĩnh, Lighthouse cao.
2. Next.js export tĩnh: nặng hơn mức cần.
3. HTML/CSS thuần: nhẹ nhưng khó mở rộng component.

## Left to builder
Chọn chi tiết hiệu ứng hover, icon set, nội dung placeholder cụ thể.
