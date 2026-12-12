# Fonts

OpenMetaDesign's fonts, served by the platform at `/product/fonts/` and declared in `tokens.json`
(`$extensions["org.openmetadesign"].fonts`), so that no page loads them from Google. Set by the author
on 2026-12-12: IBM Plex Sans for all text (token `font.body`), IBM Plex Mono for monospace text
(`font.mono`), Dosis only for the brand, the name with its mark (`font.display`). Fira Sans, the body
font before, and Dosis 300 (the tagline's) are gone.

- IBM Plex Sans 300, 400, 400 italic, 500, 600, 700 (`IBMPlexSans-Light`, `-Regular`, `-Italic`,
  `-Medium`, `-SemiBold`, `-Bold`): IBM's official release `@ibm/plex-sans@1.3.6`
  (github.com/IBM/plex, `ibm-plex-sans.zip`, `fonts/complete/woff2/`), unchanged, one file per weight.
- IBM Plex Mono 400 and 700 (`IBMPlexMono-Regular`, `-Bold`): IBM's official release
  `@ibm/plex-mono@2.5.0` (github.com/IBM/plex, `ibm-plex-mono.zip`, `fonts/complete/woff2/`), unchanged.
- Dosis 700: the WOFF2 files Google Fonts served in December 2026
  (`fonts.googleapis.com/css?family=Dosis:300,700`, Dosis v34), one file per subset (latin, latin-ext,
  vietnamese), with Google's `unicode-range` of each in `tokens.json`. Named `<family>-<weight>-<subset>.woff2`.
- Licence: SIL Open Font License 1.1, see `OFL-IBMPlexSans.txt`, `OFL-IBMPlexMono.txt` (IBM's
  `LICENSE.txt` of each release) and `OFL-Dosis.txt`.
- The icon font of the activity systems is in `../font/icomoon/` (CC BY 4.0, see its `LICENSE.md`).
