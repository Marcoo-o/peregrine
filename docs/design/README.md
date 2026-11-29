# Design of the phone application

These are the prototypes the new look of the phone application was worked out in: plain HTML, no build, open `prototypes/index.html` in a browser. Each round answered a question, and the files of the earlier rounds are kept so that the road can be followed.

| Round | Files | What it decided |
|---|---|---|
| 1 | `a-kompakt`, `b-karten`, `c-charakter` | Three directions. A was too much like the old look, B looked generated, C (a head that fades into the page, rows with character) was taken on. |
| 2 | `c1-aprikose`, `c2-salbei`, `c3-meeresbrise` | Three colour worlds on C. |
| 3 | `d1-werkbank`, `d2-tagesblick`, `d3-daumenzone` | Icons instead of emoji, no mascot, a bar of actions that can be changed, grouping by time. D2 was the best. |
| 4 to 6 | `e1`..`e3`, `f1`..`f3`, `g-final` | The folders, the search and the filters. The result is `g-final`: one row of icon tabs, the bar at the bottom, the search replacing the head, parts of time that fold. |
| 7 | `index-stile-zehn.html`, `styles.css` | Ten styles on that layout, each light and dark, with its font and its shapes. Contrast was computed for every pair of colours that carries text. |
| 8 to 9 | `h-final.html`, `index.html` | The chosen font (Bricolage Grotesque), rounded squares, pictures of the senders instead of rings, and six colour worlds in the composition of "Aprikose" with colours laid over each other in the head. |

The phone application builds this in `apps/mobile/src/ui` (`stylePalettes.ts` holds the colours exactly as `styles.css` computed them). The invented profile pictures in `avatars.js` are only for the prototypes; the application takes the pictures from the contacts of the phone and does not load anything from the web.

The fonts in `prototypes/fonts` are Bricolage Grotesque, Nunito, Lexend, Inter, Source Serif 4, Fraunces, DM Sans, Plus Jakarta Sans, Manrope and Atkinson Hyperlegible Next, all under the SIL Open Font License, taken from Fontsource. The application ships only Bricolage Grotesque, in four weights.
