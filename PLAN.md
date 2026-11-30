# MVP launch checklist

## Resume

The MVP is live at https://ln167.github.io/japanese-writing-app/. The hosted build passed Chrome checks for the learner flow, progress backup, offline reopen, and installability. Touch and pen checks used emulation. Physical mobile installation remains unverified.

## Rulings

- Use React with Vite and plain CSS. React keeps pointer feedback and view state contained in components.
- Ship the 92 basic kana and three connected story chapters. These define the first release in the specification.
- Use a relative Vite base so the same build works under a GitHub Pages project path and on localhost.
- Use the MIT license for app code and original content, with separate KanjiVG terms for derived stroke data.

## Checklist

- [x] Import KanjiVG and implement handwriting.
- [x] Complete kana lessons, progress backup, and reviews.
- [x] Add the three story chapters.
- [x] Build and verify the installable offline app.
- [x] Publish to GitHub Pages and verify the hosted build.
