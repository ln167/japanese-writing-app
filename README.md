# Kana Trail

Kana Trail is a free, offline-capable Japanese learning app for beginners. Learn the 46 basic hiragana and 46 basic katakana, practice stroke order and recall, and read the three chapters of *The Blue Key*. The review queue schedules writing, reading, and vocabulary separately.

[Open Kana Trail](https://ln167.github.io/japanese-writing-app/).

## Use it

Open the site once while online and wait for **Ready offline**. On iPhone or iPad, use **Share → Add to Home Screen** in Safari. On Android or desktop, use the browser’s install option when available.

Progress stays in this browser. In **Settings**, use **Export JSON** to save a copy or **Restore from JSON** to load one. Pronunciation uses a Japanese voice installed on the device.

## Develop

Run these commands with Node.js 22.12+.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

Use the production preview to test the service worker. The build generates the worker and its asset list. The GitHub Actions workflow deploys `dist` to GitHub Pages when `main` changes. For a fork, choose **GitHub Actions** as the source under **Settings → Pages**.

Regenerate the checked-in kana data with `node scripts/import-kanjivg.mjs`.

## Licenses

App code and original learning content use the MIT License. The ordered kana stroke paths are adapted from KanjiVG by Ulrich Apel under CC BY-SA 3.0. See [stroke data credits](public/kanjivg-license.txt).
