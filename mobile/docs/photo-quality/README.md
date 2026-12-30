# Photo quality check (blur and glare)

After a prescription or strip photo is picked, the app checks it on the phone and,
if it looks blurry or washed out, suggests a retake. It is advice only: **Use anyway**
dismisses it and the upload is never blocked. Nothing is sent anywhere for this check.

## How it works

`src/lib/photoCheck.ts` makes an 800 px (long edge) JPEG copy, decodes it with
`jpeg-js` (pure JavaScript, works in Expo Go) and passes grayscale pixels to
`src/lib/photoQuality.ts`:

- **Blur:** re-blur metric (Crété-Roffet et al., 2007). The photo is blurred again
  and the loss of edge contrast is measured: 0 = sharp, 1 = very blurry. It doesn't
  depend on how much writing is on the page. Flagged above **0.45**. Pictures with
  almost no detail are not judged.
- **Glare:** the image is split into a 12 × 12 grid; a tile that is more than 60 %
  blown out (≥ 250 of 255) on a page whose paper is not near-white is glare.
  Flagged at **one tile** (1/144 of the image). Clean white scans and screenshots are
  never flagged.

## Calibration (30 December 2026)

38 images built by `make_calibration_set.py` from the two fictional prescriptions:
a clean scan, photo-like versions (grey paper at two brightness levels, lighting
gradient, sensor noise), Gaussian blur of 1.5–12 px at 2400 px, and white glare
patches of three sizes. Measured at 800 px, as in the app.

| Variant | Blur score | Readable? | Flagged |
| --- | --- | --- | --- |
| Clean scan / sharp photo | 0.13–0.15 | yes | no |
| Blur 1.5 px / 3 px | 0.16–0.23 | yes | no |
| Blur 5 px | 0.35–0.39 | soft but readable | no |
| Blur 8 px | 0.52–0.59 | barely | **blurry** |
| Blur 12 px | 0.57–0.67 | no | **blurry** |
| Small glare spot | glare 0 | yes | no |
| Medium / large glare over text | glare 0.014 / 0.076 | text lost under patch | **glare** |

Result: all 16 hard-to-read images are flagged and none of the 22 readable ones.

**Limits:** the set is synthetic. Real phone photos (motion blur, uneven light,
shiny foil strips) may score differently; re-check the thresholds with the
fictional handwritten photos and on a real phone.
