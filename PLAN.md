# MVP launch checklist

## Resume

Practice now uses side-by-side word pads, menu-based navigation and settings, and paged stories. Chrome verified no required scrolling on desktop, two phone portrait sizes and a short landscape size.

The local app now combines Learn and Write. Chrome verified direct kana and word selection, navigation in both directions, and Guided progress after reload.

Write now includes 77 two- and three-kana prompts covering all 92 basic kana. All 20 lessons are selectable in Learn. Both changes passed hosted Chrome checks, including emulated mobile touch for word practice.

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

### Rulings

- Use the 46 basic kana per script from the existing stroke dataset.
- Keep the current stroke modes and tolerance setting for words. Show a separate pad for each kana.
- Use short phrases for を and ヲ so learners can practice the particle in context.

### Checklist

- [x] Add two- and three-kana terms that cover each script.
- [x] Add word exercises to Write and verify practice on desktop and mobile layouts.
- [x] Publish and verify word practice and the Learn dropdown on GitHub Pages.

## Unified practice

- [x] Combine kana and word exercises under Learn.
- [x] Let learners select items directly and move in either direction.
- [x] Verify that guided progress and recall still work in the local app.

Keep Learn as the entry point. Keep Guided as the default for kana, and allow free navigation and separate Trace, Practice and Recall modes. Lesson and script lists help organize the available items.

## No-scroll practice

- [x] Put navigation, settings and practice setup behind Menu.
- [x] Fit all word pads next to each other on phones.
- [x] Present stories in pages. Verify Learn, Stories, Review and settings on short and wide screens.
