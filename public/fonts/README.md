# Fonts

OpenMetaDesign's fonts, served by the platform at `/product/fonts/` and declared in `tokens.json`
(`$extensions["org.openmetadesign"].fonts`), so that no page loads them from Google.

- Dosis 300 and 700, Fira Sans 300, 400 and 500: the WOFF2 files Google Fonts served in December 2026
  (`fonts.googleapis.com/css?family=Dosis:300,700` and `...?family=Fira+Sans:300,400,500`, Dosis v34,
  Fira Sans v18), one file per weight and subset (cyrillic, greek, latin, latin-ext, vietnamese...),
  with Google's `unicode-range` of each in `tokens.json`. Named `<family>-<weight>-<subset>.woff2`.
- Licence: SIL Open Font License 1.1, see `OFL-Dosis.txt` and `OFL-FiraSans.txt`.
- The icon font of the activity systems is in `../font/icomoon/` (CC BY 4.0, see its `LICENSE.md`).
