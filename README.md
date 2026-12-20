# YayaTV Studio

A free, browser-based kids video studio: idea → AI script → animated preview with narration and music → video and thumbnail download.

## Run on your computer
```
npm install
npm run dev
```
Open the link it shows. Without the AI service, the app uses a demo script.

## Put it online (free)

### 1. Get a free Gemini API key
1. Open https://aistudio.google.com and sign in with your Google account.
2. Click **Get API key** in the left menu, then **Create API key**.
3. Copy the key and keep it private. Do not paste it into the website code or GitHub.
Free-tier limits apply and can change. Check the AI Studio page for current limits.

### 2. Deploy the proxy (Cloudflare Worker, free)
1. Sign up at https://dash.cloudflare.com (free).
2. Go to **Workers & Pages → Create → Create Worker**, name it (for example `yayatv-script`), and deploy the default code.
3. Click **Edit code**, replace everything with the contents of `worker/worker.js`, and **Deploy**.
4. Go to the Worker's **Settings → Variables and Secrets** and add:
   - `GEMINI_API_KEY` (type **Secret**): your Gemini key
   - `ALLOWED_ORIGIN` (text): `https://YOUR-GITHUB-USERNAME.github.io` (no slash at the end)
   - Optional `GEMINI_MODEL` (text): for example `gemini-2.0-flash`. If the model name changes, use the one shown in AI Studio.
5. Copy the Worker URL, for example `https://yayatv-script.YOUR-NAME.workers.dev`.

### 3. Publish on GitHub Pages (free)
1. Create a new repository on GitHub, for example `yayatv-studio`. Upload all files in this folder (or use git).
2. Go to **Settings → Pages**, and under **Build and deployment** choose **Source: GitHub Actions**.
3. Go to **Settings → Secrets and variables → Actions → Variables**, click **New repository variable**, name it `WORKER_URL`, and paste the Worker URL.
4. Push to the `main` branch. The **Actions** tab builds and deploys the site.
5. Your link is `https://YOUR-GITHUB-USERNAME.github.io/yayatv-studio/`. Share it with anyone.

## Notes
- Each visitor gets a limited number of free scripts per day (set in `worker/worker.js`). This protects your free key.
- The voice uses the browser's built-in speech. It works in Chrome, Edge, and Safari, but the voices differ by device.
- The recorded video includes the animation and music. The browser voice is not captured in the recording. To include narration in the file, a voice engine that can be recorded is needed.
- Recording works best in Google Chrome.
