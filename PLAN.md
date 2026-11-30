# MVP launch checklist

## Resume

The current work adds 77 handwriting prompts under Write. The Learn dropdown fix has shipped and passed hosted checks. Desktop and emulated mobile checks passed for the word exercises. Publish the feature and verify the live site.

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
## Word handwriting practice

### Resume

The Learn dropdown fix is committed. The word bank and drawing flow passed local checks. Publish and verify them on GitHub Pages.

### Rulings

- Use the 46 basic kana per script from the existing stroke dataset.
- Keep the current stroke modes and tolerance setting for words. Show a separate pad for each kana.
- Use short phrases for を and ヲ so learners can practice the particle in context.

### Checklist

- [x] Add two- and three-kana terms that cover each script.
- [x] Add word exercises to Write and verify practice on desktop and mobile layouts.
- [ ] Publish and verify word practice and the Learn dropdown on GitHub Pages.
