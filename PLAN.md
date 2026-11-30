# MVP launch checklist

## Resume

The four learner screens, backup and production build are ready. GitHub Pages is configured for the public repository. Push the release, then verify the hosted app and the offline learner flow.

## Rulings

- Use React with Vite and plain CSS. React keeps pointer feedback and view state contained in components.
- Ship the 92 basic kana and three connected story chapters. These define the first release in the specification.
- Use a relative Vite base so the same build works under a GitHub Pages project path and on localhost.
- Use the MIT license for app code and original content, with separate KanjiVG terms for derived stroke data.

## Checklist

- [x] Import KanjiVG and implement handwriting.
- [x] Complete kana lessons, progress backup, and reviews.
- [x] Add the three story chapters.
- [ ] Build and verify the installable offline app.
- [ ] Publish to GitHub Pages and verify the hosted build.
