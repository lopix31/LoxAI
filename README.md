# LoxAI

**Sadece bir yapay zekâ değil. Senin zekâ ortağın.**

LoxAI is a React + TypeScript + Vite single-page application. The existing chat, conversation history, markdown rendering, image flow, theme and import/export features are retained.

## GitHub Pages

The repository is configured for `https://lopix31.github.io/LoxAI/`.

- GitHub Actions uses the single workflow at `.github/workflows/deploy.yml`.
- The workflow runs `npm ci`, performs TypeScript validation and builds the Vite app.
- The `dist/` directory is deployed to GitHub Pages.
- In the repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions**.

## AI connection and security

The current project has no private server/backend. Its existing default chat/image integration calls the configured public Pollinations endpoints from the browser. The public UI no longer exposes provider, model, endpoint or API-key controls, and stored custom API credentials are cleared when settings load. This does **not** make the provider a private or guaranteed service, and a static GitHub Pages deployment cannot safely hold a private API key. A production private-key integration requires a separately hosted serverless/backend proxy with secrets stored in its environment.

## Google sign-in and cloud conversations

See [`FIREBASE_SETUP.md`](FIREBASE_SETUP.md) for Firebase Authentication, Google sign-in, Firestore rules, and GitHub Actions variable setup. The Firebase integration is optional until those values are configured. Signed-in users load and save conversations under their own Firebase UID; anonymous browser history is not automatically mixed into a signed-in account.

## Languages

The picker supports 32 locale codes. Turkish and English have full dictionaries. The other 30 locales now translate the main navigation, common chat actions, language/theme labels, and Google account actions; remaining long-form settings text and mode suggestions still use English fallback and need complete translation review.

## Development

```bash
npm ci
npm run dev
npm run build
npm run preview
```
