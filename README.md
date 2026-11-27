# Forensic Research Workbench

**A Forensic-Ready Deep Learning Framework for Attack Detection and Root-Cause Analysis in Cyber Systems**

[Live workbench](https://ish3-is.github.io/sam/) · [العربية](#منصة-البحث-الجنائي-الرقمي) · [Deployment and bilingual validation](docs/release-validation.md)

The workbench presents the completed six-model binary evaluation and the historical FINAL_REPAIRED forensic integration pilot. Use the overview to start the guided presentation or open the detection, evidence, incident, SHAP, model evaluation, dataset, and methodology workspaces.

Select **EN** or **عربي** in the header or in fullscreen presentation. The browser restores the preference across routes and reloads.

## Run locally with the research backend

From the repository root, using Python 3.11 or 3.12 and Node.js 24:

```sh
python -m pip install -r web/backend/requirements.txt
python -m uvicorn web.backend.main:app --host 127.0.0.1 --port 8000
```

In another terminal:

```sh
cd web/frontend
npm ci
npm run build
npm start -- --hostname 127.0.0.1
```

Open [the local workbench](http://127.0.0.1:3000/). For frontend iteration, use `npm run dev` instead of the build and start commands. The Next.js server proxies `/api/*` to FastAPI. Set the server-side `RESEARCH_BACKEND_ORIGIN` before building when the backend uses a different origin. The local backend requires the archived research files in their existing paths.

## Preview the GitHub Pages build

From `web/frontend`:

```sh
npm ci
npm run build:pages
npm run preview:pages
```

Open [the static preview](http://127.0.0.1:4173/sam/). The production output is in `web/frontend/out/`. The preview maps `/sam/` to that directory and serves each nested route directly. Python, SQLite, model checkpoints, and raw capture files are unnecessary for this build.

## Arabic typeface

The public build uses **The Year of The Camel** when installed on the visitor’s device and uses the browser’s Arabic system fonts otherwise. To use the original OTF files in a local build, run the following from `web/frontend`, then rebuild. The imported files are ignored by Git.

```sh
node scripts/install-camel-fonts.mjs "path/to/camel-font-folder"
```

## Deploy to GitHub Pages

1. Commit the frontend source, including `web/frontend/public/research/snapshot.json`, and `.github/workflows/deploy-pages.yml` to the referenced repository. If starting from an empty repository, initialize it on `main`. Keep the original CSVs, SQLite databases, raw flows, checkpoints, and generated build directories in the research workspace.
2. Under **Settings → Pages → Build and deployment**, choose **GitHub Actions**.
3. Push to `main` or run **Deploy research workbench** from the Actions tab. The workflow builds and uploads only `web/frontend/out/`.
4. Check the deployment URL in the workflow run. The project export uses `/sam/`. Set `RESEARCH_BASE_PATH` for a different project path before building and previewing.

The GitHub workflow follows the custom Pages build and deployment process. [GitHub Pages workflow documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

## Data and validation

- [Web architecture and data provenance](docs/web-architecture.md)
- [Testing and validation report](docs/web-validation.md)
- [Original research architecture](docs/system_architecture.md)

To regenerate the public snapshot in a complete research workspace, install the research preprocessing dependencies, including pandas, and run `python scripts/export_web_snapshot.py` from the root. Review the updated public data before committing it.

---

# منصة البحث الجنائي الرقمي

[الموقع المنشور](https://ish3-is.github.io/sam/) · [English instructions](#forensic-research-workbench)

تعرض المنصة نتائج تقييم نماذج التصنيف الثنائية الستة وتجربة التكامل الجنائي السابقة `FINAL_REPAIRED`. اختر **عربي** أو **EN** من رأس الصفحة. يسري الاختيار على أقسام البحث والعرض بملء الشاشة ويُحفظ لهذا المتصفح.

## تشغيل النسخة المحلية مع الخادم

من جذر المشروع الكامل استخدم Python 3.11 أو 3.12 وNode.js 24:

```sh
python -m pip install -r web/backend/requirements.txt
python -m uvicorn web.backend.main:app --host 127.0.0.1 --port 8000
```

في نافذة طرفية أخرى:

```sh
cd web/frontend
npm ci
npm run build
npm start -- --hostname 127.0.0.1
```

افتح [المنصة المحلية](http://127.0.0.1:3000/). يتطلب الخادم المحلي المخرجات البحثية الأصلية في مساراتها المعروفة. تحتوي نسخة GitHub العامة على لقطة بحثية منقّحة تكفي للعرض الثابت.

## تجربة النسخة الثابتة ونشرها

من المجلد `web/frontend`:

```sh
npm ci
npm run build:pages
npm run preview:pages
```

افتح [المعاينة الثابتة](http://127.0.0.1:4173/sam/). ينتج البناء ملفات الموقع في `web/frontend/out/` ويعمل العرض من دون Python أو الخادم المحلي.

في GitHub، اختر **GitHub Actions** كمصدر النشر من **Settings → Pages**. يشغّل الدفع إلى الفرع `main` إجراء **Deploy research workbench**. ويمكن تشغيل الإجراء يدويًا من تبويب **Actions**. يبقى المسار الأساسي للموقع `/sam/`.

## خط عام الإبل

يستخدم الموقع أوزان خط عام الإبل المثبّتة على جهاز الزائر عند توفرها، ثم ينتقل تلقائيًا إلى خطوط النظام العربية. لا تتضمن حزمة النشر العامة ملفات الخط.

لاستخدام النسخ الأصلية من ملفات OTF في البناء المحلي، نفّذ الأمر التالي من `web/frontend` مع تحديد مجلد الخطوط، ثم أعد البناء. تُستثنى الملفات المستوردة من Git:

```sh
node scripts/install-camel-fonts.mjs "path/to/camel-font-folder"
```

راجع [معمارية التطبيق](docs/web-architecture.md)، و[تقرير التحقق](docs/web-validation.md)، و[تقرير التعريب والإصدار](docs/release-validation.md).
