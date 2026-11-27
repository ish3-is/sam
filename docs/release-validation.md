# Release validation | التحقق من الإصدار

This release adds Arabic and English to the existing application. The language switcher persists its setting in browser storage, sets the HTML language and direction, and stays available during fullscreen presentation. Model identifiers, provenance filenames, hashes, addresses, and numeric readings retain their original values.

يضيف الإصدار التعريب إلى التطبيق الحالي ويحفظ اختيار اللغة في المتصفح. يعمل التبديل أثناء العرض بملء الشاشة، ويحتفظ التطبيق بمعرّفات النماذج وأسماء الملفات والبصمات وعناوين الاتصال والقيم العددية الأصلية.

## Font provenance

The supplied ExtraBold OTF belongs to the HadiType family **The Year of The Camel**. The seven available original OTF styles report weights 100, 200, 300, 400, 500, 800 and 900. Local installation registers the original files at those weights. The public build uses an installed copy where available, with system Arabic as the fallback. The Ministry archive contains the seven fonts and gives no web redistribution terms. Public bundling requires permission covering public web embedding. [Ministry distribution](https://engage.moc.gov.sa/e/fonts/camel-year-fonts/?lang=ar) · [HadiType font licenses](https://www.haditypefoundry.com/page/font-licences)

تسجّل المنصة ملفات OTF الأصلية بأوزانها الفعلية في المعاينة المحلية. يستخدم الإصدار العام الخط المثبّت لدى الزائر إن توفر، ثم يستخدم خط النظام العربي. يتطلب إرفاق ملفات الخط في الموقع العام إذنًا يغطي التضمين على الويب.

## Evidence

The full read-only integrity audit checked 16,670 records against the recorded SQLite digests and found 16,670 matches.

أعاد التدقيق حساب بصمات السجلات الـ16,670 دون كتابة على الأرشيف، فطابقت جميعها البصمات المسجّلة.

## Changed files by area

- Localization catalog and browser preference in `web/frontend/src/lib/ar.json` and `locale.ts`.
- Module, navigation, loading, error, and presentation strings in the research components and App Router entry points.
- Logical spacing, direction, Arabic typography, and the language control in `web/frontend/src/app/globals.css`.
- Original OTF support in `web/frontend/next.config.mjs`, `src/app/layout.tsx`, and `scripts/install-camel-fonts.mjs`.
- Publication and documentation in `.github/workflows/deploy-pages.yml`, `.gitignore`, `.gitattributes`, `README.md`, and this report.

The initial public commit also contains the existing frontend, read-only backend, SQLite schema, snapshot exporter and its source dependencies, and backend tests. The public evidence snapshot is the sole research-data artifact in the repository.

## Local verification

- Production static build, TypeScript, and ESLint passed.
- Microsoft Edge and Playwright opened all 20 routes in Arabic and all 20 in English. Checks covered RTL sidebar and drawer, five viewport widths, translated metrics, filters and dialogs, language persistence, nested route reloads, and switching languages in fullscreen without losing the current slide.
- The public-style static preview made zero API calls. The Git index audit excluded original datasets, payloads, SQLite databases, secrets, and font binaries.
- All 46 backend regression tests passed.
- Both the local production server and the static preview loaded the original OTFs. The browser confirmed all seven font faces and the Arabic SHA-256 match for `EVT-000001` against FastAPI.

## Published deployment

- Application commit: `7226c61ef5a1749fa69ea1d51a920b5925dc6611` on `main`. [Commit](https://github.com/ish3-is/sam/commit/7226c61ef5a1749fa69ea1d51a920b5925dc6611)
- GitHub Actions installed dependencies, linted, built the production site, uploaded the `github-pages` artifact, and deployed successfully. [Run 45999885766](https://github.com/ish3-is/sam/actions/runs/45999885766)
- Direct requests returned HTTP 200 for the home page, the example nested incident route and the sanitized snapshot. Playwright repeated the 20 Arabic and 20 English route checks on the live site. It verified language persistence, page refreshes, RTL navigation, charts and dialogs, five display widths, and language switching in fullscreen. The test saw no browser errors, failed asset responses, localhost requests, or API requests. [Public workbench](https://ish3-is.github.io/sam/)

نُشر الإصدار على GitHub Pages بنجاح. وشمل التحقق على الموقع العام المسارات العشرين بكلتا اللغتين، والمسارات الفرعية بعد إعادة التحميل، واتجاه الواجهة، والمخططات، والنوافذ الحوارية، وتبديل اللغة أثناء العرض بملء الشاشة.

## Cinematic presentation

The `/sam/presentation/` route now has nine bilingual scenes. The opening and detector flow use finite visual sequences. The model comparison uses TEST metrics from the three archived seeds, and the evidence workflow reveals an actual stored digest. The incident timeline shows archived per-minute counts and the public event sample. SI-RC hypotheses are labeled as rule-based. The SHAP plot shows signed model-logit contributions from the archived representative flows. The closing scene reports the historical 1D-CNN pilot with labels for the weak recall.

Local validation covered all nine scenes in both languages at 1440, 1280, 768, 390 and 320 pixels. Playwright checked archived chart values and the digest, arrows and Space, Home and End, rapid jumps, autoplay and pause, language switching inside fullscreen, refresh, and reduced motion. The production static export and ESLint passed, and all 46 backend tests passed.

GitHub Actions built, uploaded and deployed application commit `549f05d41713671812e64a5b307cde1790e605c2`. The public route returned HTTP 200 and passed the same Playwright suite across all nine scenes, both languages, and five viewport widths. The browser made zero API requests and reported no failed assets or runtime errors. [Live presentation](https://ish3-is.github.io/sam/presentation/) · [Deployment run](https://github.com/ish3-is/sam/actions/runs/46002337242)
