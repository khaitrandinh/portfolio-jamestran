# Portfolio Animations Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thêm ảnh chân dung và 6 animation gắn với dự án thật của James, cộng reveal khi cuộn và nav báo section đang xem.

**Architecture:** Mỗi animation là một component Astro dùng SVG + CSS thuần, chỉ chạy khi class `is-playing` được bật. Một script `inview.ts` dùng chung (IntersectionObserver) bật/tắt `is-playing`, reveal một lần, count-up số liệu và nav spy. Trạng thái cuối luôn có sẵn trong HTML nên tắt JS hoặc bật reduced-motion vẫn đủ nội dung.

**Tech Stack:** Astro 7, Tailwind v4 (token CSS variables), TypeScript, `node --test` cho logic thuần.

**Spec:** `docs/superpowers/specs/2026-12-24-animations-design.md`

## Global Constraints

- Không thêm thư viện runtime. Không canvas, WebGL, Lottie. Không `<script src=` ngoài. Tổng JS client dưới 10 KB (đo và ghi lại số thật).
- Token: nền `#0b0d10`, accent `#39ff88`, không bóng đổ, bo góc 4px và 8px, lưới 4px, motion 120/200/320ms. Màu lỗi dùng token mới `--color-danger: #ff5c5c` (thêm vào `src/styles/tokens.css`).
- **Ngôn ngữ nội dung: tiếng Anh.** Mọi chữ hiển thị, `aria-label`, `alt`, `<title>`, meta description, nhãn nút, tiêu đề section đều bằng tiếng Anh; `<html lang="en">`. Không còn ký tự tiếng Việt có dấu trong HTML build (trừ khi nằm trong `<script>`).
- Mọi animation: wrapper `<figure role="img" aria-label="…">` (English), phần con `aria-hidden="true"`.
- Reduced-motion: các khối `@media (prefers-reduced-motion: reduce)` mới CHỈ được đặt `animation: none` (và `transition: none` nếu cần). Không dùng `animation-duration` hay `animation-iteration-count` trong khối đó (check-dist hiện có sẽ fail).
- Tiến bộ dần (progressive enhancement): nội dung ẩn ban đầu (reveal) chỉ áp dụng khi `<html>` có class `js`. Không JS thì mọi thứ hiện đầy đủ.
- Số liệu chỉ lấy từ CV: 6.5s → 0.4s, 45% (15s → 7–8s), 70%, 200+ partners.
- Email, số điện thoại không được lọt vào HTML (assertion hiện có giữ nguyên). Link nội bộ qua `url()`; ảnh tĩnh `public/portrait.webp` tham chiếu bằng `url('/portrait.webp')`.
- Không tràn ngang ở 360px. Visual có khung tỉ lệ cố định (không gây layout shift).
- Node 22 (`source ~/.nvm/nvm.sh && nvm use 22`). `npm run check` chạy với `BASE_PATH=/` cho bản production; mặc định kiểm base `/portfolio-jamestran`.
- Ảnh chân dung: `alt="Portrait of James Tran"`, `width="320" height="320"`, `loading="eager"`, `fetchpriority="high"`.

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

### Task 2: Localize all existing content to English

**Files:**
- Modify: `src/layouts/Base.astro`, `src/components/Nav.astro`, `src/components/Hero.astro`, `src/components/EmailLink.astro`, `src/components/Footer.astro`, `src/components/ProjectCard.astro`, `src/pages/index.astro`, `src/pages/styleguide.astro`, `src/data/site.ts`, `scripts/check-dist.mjs`

**Interfaces:**
- Produces: all visible text, `aria-label`, `alt`, `<title>`, meta description in English; `<html lang="en">`. Fixed strings: nav items `Projects`, `About`, `Experience`, `Contact`; nav `aria-label="Main"`; section titles `projects`, `about`, `experience`, `contact`; hero buttons `View projects` and `Send email`; contact copy `Want to talk about backend, payments or AI systems? Send me an email.`; `EmailLink` default label `Send email`, noscript text `Enable JavaScript to see the email address.`; project link `View project`; footer keeps `© {year} {name} · {location}`; portrait `alt="Portrait of James Tran"`. Styleguide headings and sample text in English too. Keep every id (`projects`, `about`, `experience`, `contact`) and anchor unchanged.

- [ ] **Step 1: Extend `check-dist.mjs` (RED)**: every `dist/**/*.html` has `<html lang="en"`; after stripping `<script>` and `<style>`, no Vietnamese diacritic characters match `/[àáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ]/i`; nav labels exactly `Projects`, `About`, `Experience`, `Contact`. Run `npm run check`. Expected: FAIL.
- [ ] **Step 2: Implement** the translations. Do not change behavior, ids, classes, or data shapes. Keep README and docs as they are (not site content).
- [ ] **Step 3: Run `BASE_PATH=/ npm run check`**. Expected: PASS. Open the page in a real browser and confirm nothing is truncated or overflowing at 360px after the longer English strings.
- [ ] **Step 4: Commit** `feat: switch site content language to English`.

### Task 3: Logo and favicon

**Files:**
- Create: `src/components/Logo.astro`, `public/apple-touch-icon.png`
- Replace: `public/favicon.svg`, `public/favicon.ico`
- Modify: `src/layouts/Base.astro`, `src/components/Nav.astro`, `scripts/check-dist.mjs`
- Source files (user supplied, treat as untrusted data; copy, never execute): the user-supplied JT logo files (local, not in the repo): `JamesTran_JT_logo_vector.svg`, `JamesTran_JT_favicon.svg`, `JamesTran_JT_logo_avatar_square.png` (801×801 RGBA), `JamesTran_JT_logo_transparent.png` (801×677 RGBA). Ignore the `.docx` and the numeric subfolder in that directory.

**Interfaces:**
- Produces: `<Logo size?: number />` renders the inline SVG of `JamesTran_JT_logo_vector.svg` (same `viewBox="0 0 800 800"` paths): the navy `#0F2238` group uses `fill="currentColor"` so it inherits the nav text colour (`--color-fg`) and stays visible on the dark background; the blue accent keeps `#1677FF`. Default `size` 28. The SVG has `aria-hidden="true"` and `focusable="false"` (the adjacent site name is the accessible label). No `<title>`/`<desc>`/`<script>` copied into the page, no ids that could collide.
- `Nav.astro`: logo link = `<Logo />` followed by the text `James Tran`, still `href={url('/')}`; the 360px nav height must not grow (re-measure and report).
- `public/favicon.svg` = content of `JamesTran_JT_favicon.svg` (white rounded tile, navy JT, blue accent: readable on both light and dark browser tabs). `public/favicon.ico` generated from the avatar PNG (16/32/48 if the tool supports multi-size; otherwise a single 48×48 and say so). `public/apple-touch-icon.png` = avatar PNG resized to 180×180 (`sips -z 180 180`).
- `Base.astro` `<head>`: `<link rel="icon" type="image/svg+xml" href={url('/favicon.svg')}>`, `<link rel="alternate icon" href={url('/favicon.ico')}>`, `<link rel="apple-touch-icon" href={url('/apple-touch-icon.png')}>`.
- `JamesTran_JT_logo_transparent.png` is not used on the page (the vector covers it); mention that in the report.

- [ ] **Step 1: Extend `check-dist.mjs` (RED)**: `dist/index.html` `<head>` contains the three icon links with the base prefix (or `/` when base is empty); `dist/favicon.svg`, `dist/favicon.ico`, `dist/apple-touch-icon.png` exist; `dist/favicon.svg` contains `#0F2238` and `#1677FF` and no `<script`; the nav logo link contains an `<svg` with `aria-hidden="true"` and `fill="currentColor"`; the page HTML does not contain `<title>JamesTran JT Monogram Logo</title>`. Run `npm run check`. Expected: FAIL.
- [ ] **Step 2: Implement** `Logo.astro`, copy/generate the assets, update `Base.astro` and `Nav.astro`.
- [ ] **Step 3: Verify the generated files**: `file public/favicon.ico public/apple-touch-icon.png` (state sizes); `sips -g pixelWidth -g pixelHeight public/apple-touch-icon.png` must be 180×180.
- [ ] **Step 4: Run `BASE_PATH=/ npm run check`**. Expected: PASS. In a real browser at 360px and 1280px: logo is visible on the dark nav, nav does not wrap onto an extra row because of it, favicon request returns 200.
- [ ] **Step 5: Commit** `feat: add JT logo, favicon and apple touch icon`.

### Task 4: Hero có ảnh chân dung và PayoutFlow

**Files:**
- Create: `src/components/anim/PayoutFlow.astro`
- Modify: `src/components/Hero.astro`, `scripts/check-dist.mjs`

**Interfaces:**
- Consumes: `data-play`/`is-playing` (Task 1), `url()`, `--color-danger`.
- Produces: `<PayoutFlow />` (không props). Khung `figure` có `aspect-ratio` cố định (ví dụ 16/6 desktop, 4/3 mobile), 5 bước theo thứ tự đúng: `Batch`, `2FA`, `Hold wallet`, `Split sub-orders`, `Settlement`. 3–4 chấm giao dịch chạy trái sang phải, lặp khoảng 8s; một chấm chuyển `--color-danger` at the `Hold wallet` step, dừng ngắn, retry rồi chuyển accent và đi tiếp; bước cuối hiện dấu ✓. `aria-label`: "Payout flow diagram: batch, 2FA approval, wallet hold, split into sub-orders, settlement, with automatic retry on failure".
- `Hero.astro`: hàng trên gồm chữ (role, h1 + caret, tagline, nút) và ảnh chân dung (`<img src={url('/portrait.webp')}` theo Global Constraints, tròn hoặc bo 8px, viền 1px `--color-border`); `PayoutFlow` nằm dưới. Mobile: ảnh nhỏ phía trên tên (khoảng 96px), PayoutFlow dưới cùng. Caret và các nút giữ nguyên.

- [ ] **Step 1: Mở rộng `check-dist.mjs` (RED)**: `dist/index.html` có `<img` với `alt="Portrait of James Tran"`, `width="320"`, `height="320"`, `fetchpriority="high"`, `src` bắt đầu bằng `${BASE}/portrait.webp` (hoặc `/portrait.webp` khi base rỗng) và KHÔNG có `loading="lazy"`; có `role="img"` với `aria-label` chứa `payout`; HTML chứa đủ 5 nhãn bước theo thứ tự; `dist/portrait.webp` tồn tại. Chạy `npm run check`. Expected: FAIL.
- [ ] **Step 2: Implement `PayoutFlow.astro`** (SVG, CSS `@keyframes`, chỉ chạy dưới `.is-playing`). Khối `@media (prefers-reduced-motion: reduce)` đặt `animation: none` và giữ trạng thái cuối (mọi bước xanh, chấm ở vị trí cuối). Không có JS riêng.
- [ ] **Step 3: Cập nhật `Hero.astro`** theo Interfaces. Ảnh tại `public/portrait.webp` đã có sẵn.
- [ ] **Step 4: Chạy `BASE_PATH=/ npm run check`**. Expected: PASS.
- [ ] **Step 5: Kiểm tra bằng trình duyệt thật** ở 360px và 1280px: không tràn ngang, ảnh không méo, animation dừng khi cuộn khỏi Hero, và khi bật giả lập reduced-motion thì đứng yên ở trạng thái cuối. Ghi số đo thật, và nói rõ nếu không đo được.
- [ ] **Step 6: Commit** `feat: add portrait and payout flow hero animation`.

### Task 5: MetricsStrip

**Files:**
- Create: `src/components/anim/MetricsStrip.astro`
- Modify: `src/pages/index.astro`, `scripts/check-dist.mjs`

**Interfaces:**
- Consumes: `[data-countup]` (Task 1).
- Produces: `<MetricsStrip />` đặt giữa Hero và Dự án trong `index.astro`. Bốn ô: (1) `6.5s → 0.4s` kèm thanh co lại từ 100% còn khoảng 6%, label "one analytics chart after SQL tuning"; (2) `45%` label "lower Nami Sea latency (15s → 7–8s)"; (3) `70%` label "less time spent debugging agents"; (4) `200+` label "partners in the referral system". HTML luôn chứa giá trị cuối (`0.4`, `45`, `70`, `200`) trong phần tử `data-countup`; nội dung văn bản ban đầu chính là giá trị cuối. Lưới 2×2 ở mobile, 4 cột từ 1024px.

- [ ] **Step 1: Mở rộng `check-dist.mjs` (RED)**: `dist/index.html` có đúng 4 phần tử `data-countup` với `data-to` lần lượt `0.4`, `45`, `70`, `200`; nội dung text của chúng đúng bằng giá trị cuối; có các nhãn trên. Chạy `npm run check`. Expected: FAIL.
- [ ] **Step 2: Implement `MetricsStrip.astro`** và gắn vào `index.astro`.
- [ ] **Step 3: Chạy `BASE_PATH=/ npm run check`**. Expected: PASS.
- [ ] **Step 4: Kiểm tra trình duyệt thật**: đếm lên khi cuộn tới (6.5 → 0.4 giảm dần, 0 → 45 tăng dần), tắt JS thì thấy giá trị cuối, 360px không tràn ngang.
- [ ] **Step 5: Commit** `feat: add animated metrics strip`.

### Task 6: Visual trên thẻ dự án (BatchSplit, AgentGraph, ReferralTree)

**Files:**
- Create: `src/components/anim/BatchSplit.astro`, `AgentGraph.astro`, `ReferralTree.astro`
- Modify: `src/components/ProjectCard.astro`, `src/pages/index.astro`, `src/data/site.ts`, `scripts/check-dist.mjs`

**Interfaces:**
- Consumes: `data-play`/`is-playing`, `--color-danger`.
- Produces:
  - `Project` thêm trường tuỳ chọn `visual?: 'batch' | 'agent' | 'tree'` trong `site.ts`; ba dự án hiện có dùng lần lượt `batch`, `agent`, `tree`.
  - `ProjectCard.astro`: khung `.visual` ở đầu thẻ, `aspect-ratio: 16/9`, chứa component tương ứng (render theo `project.visual`), giữ nguyên các phần còn lại và thuộc tính `data-project`.
  - `BatchSplit`: một khối lớn tách thành 6 khối nhỏ (sub-order), mỗi khối lần lượt hiện dấu ✓. English `aria-label` describing a batch split into sub-orders.
  - `AgentGraph`: nodes `Question` → `Router` → (`Retriever`, `Tool`) → `Answer`, plus a shortcut `Redis cache` sáng lên; một nhãn đồng hồ đếm 15.0s → 7.5s bằng CSS (có thể dùng `@property` hoặc hai nhãn chuyển đổi), trạng thái cuối hiển thị `7–8s`.
  - `ReferralTree`: cây gốc + 2 tầng, rồi mở rộng tới 4 tầng; xung hoa hồng chạy ngược từ lá lên gốc, lặp.
  - Cả ba: SVG, CSS keyframes dưới `.is-playing`, khối reduced-motion `animation: none` hiện trạng thái cuối.

- [ ] **Step 1: Mở rộng `check-dist.mjs` (RED)**: đúng 3 `data-project`, mỗi thẻ chứa một phần tử `.visual` với `role="img"` và `aria-label` không rỗng; ba nhãn riêng biệt nhau; `aspect-ratio` có trong CSS build; không có chữ nào ngoài số liệu CV trong visual. Chạy `npm run check`. Expected: FAIL.
- [ ] **Step 2: Implement** ba component và cập nhật `ProjectCard`/`site.ts`/`index.astro`.
- [ ] **Step 3: Chạy `BASE_PATH=/ npm run check`**. Expected: PASS.
- [ ] **Step 4: Kiểm tra trình duyệt thật** ở 360px và 1280px: thẻ không nhảy layout khi hiện, không tràn ngang, animation chỉ chạy khi thẻ trong màn hình, reduced-motion thì hiện trạng thái cuối.
- [ ] **Step 5: Commit** `feat: add project card visual animations`.

### Task 7: BlueGreen trong Kinh nghiệm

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

### Task 8: Kiểm tra tổng và hiệu năng

**Files:**
- Modify: `docs/superpowers/plans/2026-12-24-animations.md` (ghi số đo vào cuối file, mục "Measurements")

- [ ] **Step 1: Chạy `BASE_PATH=/ npm run check`** và ghi tổng JS gzip (phải dưới 10 KB).
- [ ] **Step 2: Chạy `npm run build && npm run preview`**, đo Lighthouse mobile bằng Chrome DevTools (Performance ≥ 90, Accessibility ≥ 95) và ghi LCP, CLS. Nếu không đạt, báo lỗi cụ thể thay vì sửa lan man.
- [ ] **Step 3: Tab bằng bàn phím thật** qua toàn trang: focus ring thấy rõ, không có phần tử animation nhận focus ngoài ý muốn.
- [ ] **Step 4: Xác nhận `grep -c "gmail\|mailto" dist/index.html`** chỉ khớp đoạn script (không có địa chỉ nguyên dạng), và `dist/` không chứa số điện thoại.
- [ ] **Step 5: Commit** `docs: record animation measurements`.

## Measurements

Đo ngày 2026-12-24 trên bản build production (`dist/`, `astro preview` cổng 4401). Không sửa code ứng dụng.

- **Check**: `npm run check` (BASE_PATH mặc định) và `BASE_PATH=/ npm run check` đều PASS. Client JS gzip tổng: **1301 bytes** (ngân sách 10240).
- **Lighthouse mobile** (Lighthouse CLI 13.9.1, mobile mặc định, Chrome headless; công cụ `lighthouse_audit` của chrome-devtools không đo Performance nên Performance lấy từ CLI): Performance **97**, LCP 1.7 s, CLS 0, TBT 70 ms, FCP 1.7 s, Speed Index 3.5 s. Phần tử LCP: `p.tagline` (văn bản, không phải ảnh). Công cụ chrome-devtools (mobile): Accessibility **100**, Best Practices **100**, SEO **100**, 52 audit đạt, 0 lỗi. Trace DevTools (4x CPU, Fast 4G): LCP 544 ms, CLS 0.00. Đạt cả hai mục tiêu (Perf >= 90, A11y >= 95).
- **Tab bàn phím thật** (`press_key`), thứ tự focus: logo James Tran, Projects, About, Experience, Contact, "View projects", "Send email" (hero), "Send email" (contact), GitHub, LinkedIn (footer). Mỗi phần tử có `:focus-visible` và outline `solid 2px rgb(57,255,136)`, offset 2px. Không có figure/SVG/phần tử trang trí nào nhận focus, không có `tabindex` nào trong trang. Thẻ dự án không có liên kết nên không có điểm dừng Tab cho project.
- **Reduced motion** (CDP `Emulation.setEmulatedMedia`, `matchMedia` = true): `getAnimations()` đang chạy = 0 cho PayoutFlow, 3 hình thẻ dự án, BlueGreen và MetricsStrip (đối chứng không bật reduced motion, khi cuộn: tối đa 26 / 16 / 12 / 15 / 6 animation chạy cho PayoutFlow / thẻ 1 / 2 / 3 / BlueGreen). Toàn trang 0 animation đang chạy; caret `animation-name: none`, opacity 1 (đặc). MetricsStrip hiển thị 0.4 / 45 / 70 / 200 (count-up dùng JS, không qua Web Animations nên con số do giá trị cuối trong DOM chứng minh). Bộ đếm PayoutFlow hiển thị đủ dải số.
- **Tắt JS** (`Emulation.setScriptExecutionDisabled`): mọi section có opacity 1 và hiển thị; MetricsStrip 0.4 / 45 / 70 / 200; vùng nút email hiện chữ noscript "Enable JavaScript to see the email address." (2 chỗ). Lưu ý: nút "Send email" vẫn hiển thị nhưng không làm gì khi tắt JS. Còn 4 phần tử opacity 0 bên trong hình (PayoutFlow: `.tag`, `.msg m1`, `.msg m2`; BlueGreen: `.arrow.ab`), đây là chi tiết thoáng qua của animation, không phải nội dung.
- **Bố cục**: 360px scrollWidth = clientWidth = 360; 1280px 1265 = 1265 (không tràn ngang). 1280px: `.points li` rộng **828 px** (ul 848 px), nên ảnh chụp cũ về bullet bị bóp là ảnh cũ. 360px: li 308 px, `.visual` 278 px. 700px (thẻ 1 cột 637 px): `.visual` 587 px, scrollWidth 685 = clientWidth 685. 900px: `.visual` 787 px, scrollWidth 885 = 885. Không có văn bản bị cắt ở cả bốn bề rộng (chỉ `figure.flow` có overflow ẩn chủ ý cho các nhãn bước của PayoutFlow).
- **Riêng tư**: `grep -c "gmail\|mailto" dist/index.html` = 1, chỉ khớp ở script inline (`window.location.href=\`mailto:${t}\``, địa chỉ ghép từ base64 khi bấm); `dist/styleguide/index.html` = 0. Không có địa chỉ email hay số điện thoại trong `dist/**/*.html` (các chuỗi số khớp regex chỉ là viewBox/opacity của SVG). `git ls-files` không chứa `.superpowers/` hay `node_modules/`.
- **Metadata**: title "James Tran · Backend Engineer"; có meta description; `<html lang="en">`; favicon `/favicon.svg`, `/favicon.ico`, `/apple-touch-icon.png`; `dist/portrait.webp` dùng `loading="eager" fetchpriority="high"`, không có `loading="lazy"` nào trong trang.
- **Chưa kiểm**: không đo Performance bằng công cụ `lighthouse_audit` (công cụ loại trừ nhóm này); không kiểm bằng thiết bị thật hay Safari/Firefox.
