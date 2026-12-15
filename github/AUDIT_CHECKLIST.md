# ToolGlobe Pro audit checklist

## Before committing a new tool
- [ ] Files 1 to 4 exist at the exact paths (case-sensitive)
- [ ] Guide line added as the LAST item in its category array
- [ ] extra-tool-map.tsx has both the dynamic line and the map line
- [ ] lib/tools/extra.ts committed LAST (import line and array entry)
- [ ] metaTitle is at most 44 characters, no spaced hyphen, unique
- [ ] Icon is one of the 36 allowed names
- [ ] 8 to 9 FAQs, 5 how-to steps, no text copied from another tool
- [ ] No raw pipes in new tool code (use ?? and ternaries)

## After the build is green
- [ ] Actions run is green (registry, TypeScript, build)
- [ ] Page opens in incognito Android Chrome at 360 px, no sideways scroll
- [ ] Load example works inside the input card and in the sticky bar
- [ ] Undo, two-tap Reset, Copy buttons work
- [ ] Reload keeps saved settings; Reset clears them
- [ ] Dark mode readable; rotate screen; Back button
- [ ] Page count and sitemap count match the expected numbers

## SEO and content
- [ ] Not a duplicate of an existing tool, no competing keyword
- [ ] Natural wording, no keyword stuffing, no ranking promises
- [ ] Honest limits visible on the page

## What automation cannot catch
- Whether the page renders and behaves correctly in a real browser
- Layout and touch-target problems at 360 px
- Print and PDF behaviour, file reading on Android
- Wrong maths (unless expected cases are run, phase 2)
- Overlap or cannibalisation with other tools
- Subtle chat-transfer damage (a changed digit or word)
- Consent and ad behaviour, Vercel environment variables
- Google indexing and ranking
