# Portfolio Animations — Design

## Intent
Làm trang portfolio sống động hơn bằng animation bám đúng các dự án James đã làm (payout, referral, multi-agent AI, số liệu tối ưu). Người xem (recruiter, client) nhìn là hiểu James làm gì, trong vài giây.

## Language
Nội dung site bằng tiếng Anh (theo yêu cầu James): chữ hiển thị, `aria-label`, `alt`, title, meta, `<html lang="en">`. Tài liệu nội bộ (spec, plan, README) giữ tiếng Việt.

## Goals
- 5 animation gắn với dự án thật + hiệu ứng reveal khi cuộn + nav báo section đang xem.
- Nhẹ: không thêm thư viện, SVG + CSS + một ít TypeScript.
- Tôn trọng `prefers-reduced-motion`: hiện trạng thái cuối, đứng yên.
- Hoạt động khi tắt JS: số liệu và sơ đồ vẫn hiện đủ (trạng thái cuối).

## Ảnh chân dung (bổ sung theo yêu cầu James)
- Dùng `public/portrait.webp` (crop vuông 640px từ ảnh người dùng, đã bỏ metadata).
- Đặt trong Hero, hình tròn hoặc bo 8px, viền mảnh accent, `alt="Portrait of James Tran"`, `width`/`height` cố định để không nhảy layout, `loading="eager"`, `fetchpriority="high"` (đây là ảnh LCP của trang).
- Desktop: cạnh khối chữ, PayoutFlow nằm dưới hàng chữ+ảnh; mobile: ảnh nhỏ phía trên tên.

## Non-goals
Canvas/WebGL/Three.js, Lottie, thư viện animation, video, âm thanh, tuỳ chỉnh bởi người xem.

## Anti-goals
Hiệu ứng gây rối khi đọc nội dung; làm tụt hiệu năng hoặc gây tràn ngang ở 360px; số liệu không có trong CV.

## Constraints
- Giữ nguyên design system (token, màu nền `#0b0d10`, accent `#39ff88`, không bóng đổ, bo góc 4/8px).
- Chỉ dùng số liệu từ CV: 6.5s → 0.4s, 45% (15s → 7–8s), 70%, 200+ partners, 4 tier VIP.
- Mọi animation: `role="img"` + `aria-label` mô tả bằng tiếng Anh; phần trang trí `aria-hidden`.
- Reduced-motion: `animation: none` cho phần tử animation, caret vẫn theo luật đã chốt (đứng yên).
- Tạm dừng khi ngoài màn hình (`IntersectionObserver` bật/tắt class `is-playing`).
- Không tràn ngang ở 360px; mobile-first.
- Link nội bộ qua `url()`; không để email/số điện thoại lọt vào HTML (check hiện có giữ nguyên).

## Các animation
1. **Hero · PayoutFlow (HD Fintech).** Pipeline 5 bước: `Batch` → `2FA` → `Hold wallet` → `Split sub-orders` → `Settlement`. Các chấm giao dịch chạy qua; một chấm lỗi (đỏ), tự retry rồi xanh. Vòng lặp khoảng 8s. Desktop: bên phải chữ; mobile: xếp dọc dưới chữ. Reduced-motion: sơ đồ tĩnh, mọi bước xanh.
2. **Thẻ "Batch Payout & Settlement" · BatchSplit.** Một khối lớn tách thành nhiều sub-order nhỏ rồi mỗi cái gắn dấu ✓.
3. **Thẻ "Nami Sea" · AgentGraph.** Câu hỏi → router → các agent (retriever, tool) → trả lời; đường tắt cache Redis sáng lên; đồng hồ 15s → 7.5s.
4. **Thẻ "Community Partner" · ReferralTree.** Cây 2 tầng rồi 4 tầng mọc dần; xung hoa hồng chạy ngược từ lá lên gốc.
5. **MetricsStrip (dải số liệu sau Hero).** Bốn ô: `6.5s → 0.4s` (thanh co lại), `45%` giảm latency, `70%` giảm thời gian debug, `200+` partners. Đếm lên khi cuộn tới; HTML đã chứa giá trị cuối.
6. **Kinh nghiệm · BlueGreen.** Hai khối blue/green, luồng traffic chuyển sang khối mới không có khoảng trống (lặp ~6s). Đặt cạnh mục HD Fintech.
7. **Chung.** Reveal khi cuộn (`opacity` + `translateY(16px)`, 320ms, một lần) cho Section và card; nav đánh dấu section đang xem (`aria-current`).

## Cấu trúc code (builder có thể điều chỉnh tên)
- `src/components/anim/`: `PayoutFlow.astro`, `BatchSplit.astro`, `AgentGraph.astro`, `ReferralTree.astro`, `BlueGreen.astro`, `MetricsStrip.astro`.
- `src/scripts/inview.ts`: một observer dùng chung (toggle `is-playing`, reveal một lần) và count-up.
- `ProjectCard` nhận slot `visual` (khung tỉ lệ cố định để không nhảy layout).
- CSS animation đặt cạnh từng component, dùng token cho màu, thời lượng, easing.

## Kiểm tra (mở rộng `scripts/check-dist.mjs`)
- Mỗi animation có `role="img"` và `aria-label`.
- Khối reduced-motion trong CSS build đặt `animation:none` cho các class animation mới.
- HTML chứa giá trị cuối của MetricsStrip (`0.4`, `45%`, `70%`, `200+`).
- Không có `<script src=` ngoài, tổng JS client dưới 10 KB (ghi rõ số đo).
- Giữ nguyên các assertion cũ (caret, email, anchor, scroll-padding).
- Đo thủ công bằng trình duyệt thật: không tràn ngang ở 360px, Lighthouse Performance ≥ 90 trên mobile.

## Approaches considered
1. SVG + CSS thuần + script nhỏ (chọn): nhẹ, hợp trang tĩnh, dễ giữ accessibility.
2. Canvas/Three.js: đẹp hơn nhưng nặng thêm hàng trăm KB, khó accessibility.
3. Lottie: cần công cụ ngoài, khó sửa nội dung.

## Left to builder
Hình dạng SVG chi tiết, easing và độ trễ từng bước, cách chia component, chi tiết bố cục Hero hai cột.
