# Portfolio Animations Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thêm ảnh chân dung và 6 animation gắn với dự án thật của James, cộng reveal khi cuộn và nav báo section đang xem.

**Architecture:** Mỗi animation là một component Astro dùng SVG + CSS thuần, chỉ chạy khi class `is-playing` được bật. Một script `inview.ts` dùng chung (IntersectionObserver) bật/tắt `is-playing`, reveal một lần, count-up số liệu và nav spy. Trạng thái cuối luôn có sẵn trong HTML nên tắt JS hoặc bật reduced-motion vẫn đủ nội dung.

**Tech Stack:** Astro 7, Tailwind v4 (token CSS variables), TypeScript, `node --test` cho logic thuần.

**Spec:** `docs/superpowers/specs/2026-12-24-animations-design.md`

## Global Constraints

- Không thêm thư viện runtime. Không canvas, WebGL, Lottie. Không `<script src=` ngoài. Tổng JS client dưới 10 KB (đo và ghi lại số thật).
- Token: nền `#0b0d10`, accent `#39ff88`, không bóng đổ, bo góc 4px và 8px, lưới 4px, motion 120/200/320ms. Màu lỗi dùng token mới `--color-danger: #ff5c5c` (thêm vào `src/styles/tokens.css`).
- Mọi animation: wrapper `<figure role="img" aria-label="…">` (tiếng Việt), phần con `aria-hidden="true"`.
- Reduced-motion: các khối `@media (prefers-reduced-motion: reduce)` mới CHỈ được đặt `animation: none` (và `transition: none` nếu cần). Không dùng `animation-duration` hay `animation-iteration-count` trong khối đó (check-dist hiện có sẽ fail).
- Tiến bộ dần (progressive enhancement): nội dung ẩn ban đầu (reveal) chỉ áp dụng khi `<html>` có class `js`. Không JS thì mọi thứ hiện đầy đủ.
- Số liệu chỉ lấy từ CV: 6.5s → 0.4s, 45% (15s → 7–8s), 70%, 200+ partners.
- Email, số điện thoại không được lọt vào HTML (assertion hiện có giữ nguyên). Link nội bộ qua `url()`; ảnh tĩnh `public/portrait.webp` tham chiếu bằng `url('/portrait.webp')`.
- Không tràn ngang ở 360px. Visual có khung tỉ lệ cố định (không gây layout shift).
- Node 22 (`source ~/.nvm/nvm.sh && nvm use 22`). `npm run check` chạy với `BASE_PATH=/` cho bản production; mặc định kiểm base `/portfolio-jamestran`.
- Ảnh chân dung: `alt="Chân dung James Tran"`, `width="320" height="320"`, `loading="eager"`, `fetchpriority="high"`.

## Review Focus

1. Animation vẫn chạy khi ngoài màn hình hoặc tab ẩn (tốn pin). Mong đợi: dừng khi `is-playing` tắt.
2. Nội dung bị kẹt `opacity: 0` khi tắt JS hoặc bật reduced-motion. Mong đợi: hiện đủ.
3. Layout shift từ visual chưa có kích thước, và ảnh chân dung lazy-load làm LCP chậm.
4. SVG hoặc dải số liệu tràn ngang ở 360px.
5. Chữ trong SVG thiếu contrast AA, hoặc `aria-label` thiếu/sai nghĩa.

---

### Task 1: Hạ tầng dùng chung (inview, reveal, nav spy, token)

**Files:**
- Create: `src/scripts/inview.ts`, `src/scripts/countup.ts`, `src/scripts/countup.test.ts`
- Modify: `src/layouts/Base.astro`, `src/styles/global.css`, `src/styles/tokens.css`, `src/components/Nav.astro`, `src/components/Section.astro`, `package.json`, `scripts/check-dist.mjs`

**Interfaces:**
- Produces:
  - `countup.ts`: `export function formatCount(from: number, to: number, t: number, decimals: number): string` (t trong [0,1], ease-out cubic, kẹp ngoài khoảng, trả chuỗi `toFixed(decimals)`; t=1 luôn trả đúng `to`).
  - `inview.ts`: `export function initInView(root?: ParentNode): void`. Quy ước thuộc tính: `[data-play]` bật/tắt class `is-playing` khi hiện ≥25% (tắt khi rời màn hình hoặc `document.hidden`); `[data-reveal]` thêm class `is-revealed` đúng một lần; `[data-countup]` có `data-from`, `data-to`, `data-decimals`, `data-suffix?`, chạy count-up một lần khi hiện (bỏ qua nếu `prefers-reduced-motion`); `Nav` link `a[href^="#"]` nhận `aria-current="true"` khi section tương ứng đang được xem.
  - `Base.astro` thêm script inline trong `<head>` đặt `document.documentElement.classList.add('js')`, và import `../scripts/inview` ở cuối body rồi gọi `initInView()`.
  - CSS: `.js [data-reveal]:not(.is-revealed) { opacity: 0; transform: translateY(16px) }`, transition 320ms; trong reduced-motion thì `[data-reveal]` luôn `opacity:1; transform:none`.
  - `Section.astro` gắn `data-reveal` vào wrapper của section.
  - `package.json`: script `"test": "node --test src/scripts/"`, và `"check": "npm run test && astro build && node scripts/check-dist.mjs"`.

- [ ] **Step 1: Viết `src/scripts/countup.test.ts` (node:test)**: `formatCount(6.5, 0.4, 0, 1) === '6.5'`; `formatCount(6.5, 0.4, 1, 1) === '0.4'`; `formatCount(0, 45, 1, 0) === '45'`; t=0.5 nằm giữa from và to (strict); t<0 hoặc >1 bị kẹp (`formatCount(0, 100, 2, 0) === '100'`, `formatCount(0, 100, -1, 0) === '0'`).
- [ ] **Step 2: Chạy `node --test src/scripts/`**. Expected: FAIL (module chưa có).
- [ ] **Step 3: Implement `formatCount`** trong `countup.ts` (ease-out cubic `1 - (1 - t)^3`).
- [ ] **Step 4: Chạy lại test**. Expected: PASS.
- [ ] **Step 5: Mở rộng `check-dist.mjs`** (RED trước): `dist/index.html` có `class` chứa `js` được đặt bằng script inline trong `<head>`; CSS build chứa `.is-revealed`; không có `<script src="http` (ngoài); tổng kích thước các file `dist/_astro/*.js` (gzip, dùng `zlib.gzipSync`) nhỏ hơn 10240 byte và in con số ra; khối reduced-motion không chứa `animation-duration`/`animation-iteration-count` (đã có). Chạy `npm run check`. Expected: FAIL.
- [ ] **Step 6: Implement** `inview.ts`, Base/Section/Nav/CSS/token như Interfaces. Nav link có `aria-current` style accent.
- [ ] **Step 7: Chạy `BASE_PATH=/ npm run check`**. Expected: PASS. Mở trang bằng trình duyệt thật, xác nhận: tắt JS (DevTools) thì mọi section vẫn hiện; cuộn thì section reveal một lần; nav đổi `aria-current`.
- [ ] **Step 8: Commit** `feat: add shared in-view, reveal and nav spy infrastructure`.

### Task 2: Hero có ảnh chân dung và PayoutFlow

**Files:**
- Create: `src/components/anim/PayoutFlow.astro`
- Modify: `src/components/Hero.astro`, `scripts/check-dist.mjs`

**Interfaces:**
- Consumes: `data-play`/`is-playing` (Task 1), `url()`, `--color-danger`.
- Produces: `<PayoutFlow />` (không props). Khung `figure` có `aspect-ratio` cố định (ví dụ 16/6 desktop, 4/3 mobile), 5 bước theo thứ tự đúng: `Batch`, `2FA`, `Giữ ví`, `Tách sub-order`, `Settlement`. 3–4 chấm giao dịch chạy trái sang phải, lặp khoảng 8s; một chấm chuyển `--color-danger` tại bước `Giữ ví`, dừng ngắn, retry rồi chuyển accent và đi tiếp; bước cuối hiện dấu ✓. `aria-label`: "Sơ đồ luồng payout: batch, duyệt 2FA, giữ ví, tách sub-order, settlement, có tự động thử lại khi lỗi".
- `Hero.astro`: hàng trên gồm chữ (role, h1 + caret, tagline, nút) và ảnh chân dung (`<img src={url('/portrait.webp')}` theo Global Constraints, tròn hoặc bo 8px, viền 1px `--color-border`); `PayoutFlow` nằm dưới. Mobile: ảnh nhỏ phía trên tên (khoảng 96px), PayoutFlow dưới cùng. Caret và các nút giữ nguyên.

- [ ] **Step 1: Mở rộng `check-dist.mjs` (RED)**: `dist/index.html` có `<img` với `alt="Chân dung James Tran"`, `width="320"`, `height="320"`, `fetchpriority="high"`, `src` bắt đầu bằng `${BASE}/portrait.webp` (hoặc `/portrait.webp` khi base rỗng) và KHÔNG có `loading="lazy"`; có `role="img"` với `aria-label` chứa `payout`; HTML chứa đủ 5 nhãn bước theo thứ tự; `dist/portrait.webp` tồn tại. Chạy `npm run check`. Expected: FAIL.
- [ ] **Step 2: Implement `PayoutFlow.astro`** (SVG, CSS `@keyframes`, chỉ chạy dưới `.is-playing`). Khối `@media (prefers-reduced-motion: reduce)` đặt `animation: none` và giữ trạng thái cuối (mọi bước xanh, chấm ở vị trí cuối). Không có JS riêng.
- [ ] **Step 3: Cập nhật `Hero.astro`** theo Interfaces. Ảnh tại `public/portrait.webp` đã có sẵn.
- [ ] **Step 4: Chạy `BASE_PATH=/ npm run check`**. Expected: PASS.
- [ ] **Step 5: Kiểm tra bằng trình duyệt thật** ở 360px và 1280px: không tràn ngang, ảnh không méo, animation dừng khi cuộn khỏi Hero, và khi bật giả lập reduced-motion thì đứng yên ở trạng thái cuối. Ghi số đo thật, và nói rõ nếu không đo được.
- [ ] **Step 6: Commit** `feat: add portrait and payout flow hero animation`.

### Task 3: MetricsStrip

**Files:**
- Create: `src/components/anim/MetricsStrip.astro`
- Modify: `src/pages/index.astro`, `scripts/check-dist.mjs`

**Interfaces:**
- Consumes: `[data-countup]` (Task 1).
- Produces: `<MetricsStrip />` đặt giữa Hero và Dự án trong `index.astro`. Bốn ô: (1) `6.5s → 0.4s` kèm thanh co lại từ 100% còn khoảng 6%, nhãn "một biểu đồ analytics sau khi tối ưu SQL"; (2) `45%` nhãn "giảm latency Nami Sea (15s → 7–8s)"; (3) `70%` nhãn "giảm thời gian debug agent"; (4) `200+` nhãn "partners trong hệ thống referral". HTML luôn chứa giá trị cuối (`0.4`, `45`, `70`, `200`) trong phần tử `data-countup`; nội dung văn bản ban đầu chính là giá trị cuối. Lưới 2×2 ở mobile, 4 cột từ 1024px.

- [ ] **Step 1: Mở rộng `check-dist.mjs` (RED)**: `dist/index.html` có đúng 4 phần tử `data-countup` với `data-to` lần lượt `0.4`, `45`, `70`, `200`; nội dung text của chúng đúng bằng giá trị cuối; có các nhãn trên. Chạy `npm run check`. Expected: FAIL.
- [ ] **Step 2: Implement `MetricsStrip.astro`** và gắn vào `index.astro`.
- [ ] **Step 3: Chạy `BASE_PATH=/ npm run check`**. Expected: PASS.
- [ ] **Step 4: Kiểm tra trình duyệt thật**: đếm lên khi cuộn tới (6.5 → 0.4 giảm dần, 0 → 45 tăng dần), tắt JS thì thấy giá trị cuối, 360px không tràn ngang.
- [ ] **Step 5: Commit** `feat: add animated metrics strip`.

### Task 4: Visual trên thẻ dự án (BatchSplit, AgentGraph, ReferralTree)

**Files:**
- Create: `src/components/anim/BatchSplit.astro`, `AgentGraph.astro`, `ReferralTree.astro`
- Modify: `src/components/ProjectCard.astro`, `src/pages/index.astro`, `src/data/site.ts`, `scripts/check-dist.mjs`

**Interfaces:**
- Consumes: `data-play`/`is-playing`, `--color-danger`.
- Produces:
  - `Project` thêm trường tuỳ chọn `visual?: 'batch' | 'agent' | 'tree'` trong `site.ts`; ba dự án hiện có dùng lần lượt `batch`, `agent`, `tree`.
  - `ProjectCard.astro`: khung `.visual` ở đầu thẻ, `aspect-ratio: 16/9`, chứa component tương ứng (render theo `project.visual`), giữ nguyên các phần còn lại và thuộc tính `data-project`.
  - `BatchSplit`: một khối lớn tách thành 6 khối nhỏ (sub-order), mỗi khối lần lượt hiện dấu ✓. `aria-label` mô tả tách batch thành các sub-order.
  - `AgentGraph`: nodes `Câu hỏi` → `Router` → (`Retriever`, `Tool`) → `Trả lời`, cộng đường tắt `Cache Redis` sáng lên; một nhãn đồng hồ đếm 15.0s → 7.5s bằng CSS (có thể dùng `@property` hoặc hai nhãn chuyển đổi), trạng thái cuối hiển thị `7–8s`.
  - `ReferralTree`: cây gốc + 2 tầng, rồi mở rộng tới 4 tầng; xung hoa hồng chạy ngược từ lá lên gốc, lặp.
  - Cả ba: SVG, CSS keyframes dưới `.is-playing`, khối reduced-motion `animation: none` hiện trạng thái cuối.

- [ ] **Step 1: Mở rộng `check-dist.mjs` (RED)**: đúng 3 `data-project`, mỗi thẻ chứa một phần tử `.visual` với `role="img"` và `aria-label` không rỗng; ba nhãn riêng biệt nhau; `aspect-ratio` có trong CSS build; không có chữ nào ngoài số liệu CV trong visual. Chạy `npm run check`. Expected: FAIL.
- [ ] **Step 2: Implement** ba component và cập nhật `ProjectCard`/`site.ts`/`index.astro`.
- [ ] **Step 3: Chạy `BASE_PATH=/ npm run check`**. Expected: PASS.
- [ ] **Step 4: Kiểm tra trình duyệt thật** ở 360px và 1280px: thẻ không nhảy layout khi hiện, không tràn ngang, animation chỉ chạy khi thẻ trong màn hình, reduced-motion thì hiện trạng thái cuối.
- [ ] **Step 5: Commit** `feat: add project card visual animations`.

### Task 5: BlueGreen trong Kinh nghiệm

**Files:**
- Create: `src/components/anim/BlueGreen.astro`
- Modify: `src/pages/index.astro`, `scripts/check-dist.mjs`

**Interfaces:**
- Consumes: `data-play`/`is-playing`.
- Produces: `<BlueGreen />` đặt trong mục HD Fintech của phần Kinh nghiệm (sau danh sách gạch đầu dòng hoặc cạnh nó trên desktop). Hai khối `blue` và `green`, mũi tên traffic chuyển sang khối mới không có khoảng trống, lặp khoảng 6s; chú thích "blue-green, zero-downtime deploys". Khung có `aspect-ratio` cố định. `aria-label` mô tả chuyển traffic blue-green không gián đoạn.

- [ ] **Step 1: Mở rộng `check-dist.mjs` (RED)**: `dist/index.html` có `role="img"` với `aria-label` chứa `blue-green`, nằm trong phần tử `#experience`. Chạy `npm run check`. Expected: FAIL.
- [ ] **Step 2: Implement `BlueGreen.astro`** và gắn vào `index.astro`.
- [ ] **Step 3: Chạy `BASE_PATH=/ npm run check`**. Expected: PASS.
- [ ] **Step 4: Kiểm tra trình duyệt thật**: 360px không tràn ngang, reduced-motion hiện trạng thái cuối (traffic ở khối green).
- [ ] **Step 5: Commit** `feat: add blue-green deploy animation`.

### Task 6: Kiểm tra tổng và hiệu năng

**Files:**
- Modify: `docs/superpowers/plans/2026-12-24-animations.md` (ghi số đo vào cuối file, mục "Measurements")

- [ ] **Step 1: Chạy `BASE_PATH=/ npm run check`** và ghi tổng JS gzip (phải dưới 10 KB).
- [ ] **Step 2: Chạy `npm run build && npm run preview`**, đo Lighthouse mobile bằng Chrome DevTools (Performance ≥ 90, Accessibility ≥ 95) và ghi LCP, CLS. Nếu không đạt, báo lỗi cụ thể thay vì sửa lan man.
- [ ] **Step 3: Tab bằng bàn phím thật** qua toàn trang: focus ring thấy rõ, không có phần tử animation nhận focus ngoài ý muốn.
- [ ] **Step 4: Xác nhận `grep -c "gmail\|mailto" dist/index.html`** chỉ khớp đoạn script (không có địa chỉ nguyên dạng), và `dist/` không chứa số điện thoại.
- [ ] **Step 5: Commit** `docs: record animation measurements`.

## Measurements

(điền ở Task 6)
