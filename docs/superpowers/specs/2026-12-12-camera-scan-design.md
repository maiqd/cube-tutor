# Camera Scan (Paint it) — Design

**Date:** 2026-12-12
**Status:** Approved

## Intent

Let a learner fill the existing Paint it net from their real cube: six guided stills, one face at a time, matched against that cube’s own center colors. The net stays the place to correct mistakes, and Solve stays the path that already exists.

## Goals

- **Scan with camera** in Paint it takes a still of each face, shows the 3×3 it read, and writes the stickers it is sure about onto the net.
- The learner can retake a still before it is written, skip a face, go back, and scan a face again.
- Centers on the net stay the fixed colors they already are. The solver, the validator, and `CubeState` are unchanged. Solve runs only through the existing painted-cube path, and only when the net is complete and valid.
- Color matching is a pure function. The camera code only turns a frame into nine colors.
- English and Vietnamese copy, with Vietnamese following `docs/superpowers/specs/vi-glossary.md`.
- The frame is used to compute nine colors and then dropped. Nothing from the photo is stored or sent.

## Non-goals

- No cube-color model, no Kociemba solver, no new cube type.
- No live “lock in when you hold still” mode, and no photo of three faces at once.
- No detection of a face that is rotated in the frame. The on-screen cue is the guard; wrong cells are fixed on the net.
- No torch, zoom, or gallery upload.
- No persistence of the learned sticker colors across leaving Paint it.

## Approaches considered

1. **Six stills, center-anchored Lab match (chosen).** One face at a time. The center sticker of the face just photographed anchors the lighting, and centers accepted earlier in the visit replace the standard colors for those stickers. Small, offline, and testable with synthetic colors.
2. Calibrate all six colors before scanning. More accurate on unusual sticker shades, and an extra step on every visit.
3. A small on-device classifier. A larger download for a job with six colors and a known center.

## Learner flow

Paint it keeps two tabs. **Paint it** is the net. **Scan with camera** is enabled and opens the capture view. The “Coming soon” badge goes away.

1. The first open asks the browser for the camera. The constraint is `{ video: { facingMode: { ideal: 'environment' } }, audio: false }`, so a phone uses the rear camera when it has one and a laptop falls back to the front camera. The video element is `muted`, `autoPlay`, and `playsInline`.
2. Faces run in this order. The cue matches `position()` in `src/core/cube/cube3.ts`: row 0 of U is the back edge, row 0 of D is the front edge, and row 0 of F, R, B, and L is the top edge.

   | Step | Face | Center | Cue |
   |---|---|---|---|
   | 1 | U | yellow | Green toward the bottom of the frame |
   | 2 | F | green | Yellow toward the top of the frame |
   | 3 | R | orange | Yellow toward the top of the frame |
   | 4 | B | blue | Yellow toward the top of the frame |
   | 5 | L | red | Yellow toward the top of the frame |
   | 6 | D | white | Green toward the top of the frame |

3. A square guide sits centered on the preview. Its side is 80% of the shorter side of the video element. Six dots and a “face n of 6” label show progress. `n` is 1 through 6, and the face name is the existing `practice.painted.face.*` label (Top, Front, Right, Back, Left, Bottom).
4. **Shutter** grabs one frame and shows a 3×3 of the colors read. Empty cells are the ones left unpainted. **Retake** discards the still. **Accept** writes the colors it is sure about. **Skip** leaves that face as it already is, including stickers painted by hand. **Back** is disabled on the yellow face, including while a yellow still is up; **Retake** is how that still is discarded. On any later face, **Back** drops the current still and returns to the previous face without undoing that face’s paint.
5. Accepting a face again, later in the visit, overwrites the cells the new still assigned. A cell the new still leaves empty keeps whatever is already on the net.
6. The **Paint it** tab stays available. Choosing it closes the capture view. Accept or Skip on the white face closes it too. Closing resets the face index to yellow and drops any still that was waiting. Opening the camera again starts at yellow. The colors learned from centers already accepted stay available until the learner clears the net or leaves Paint it.
7. The net’s existing counters, validation message, Clear, and Solve gating are unchanged. Clear also drops the learned center colors.

## Color matching

`classifyFace` is pure. It takes nine RGB samples in row-major order (index 4 is the center), the expected center color, the centers already accepted, and a clipped flag per sample.

**Canonical sRGB** (0–255), the starting palette:

| Color | R | G | B |
|---|---|---|---|
| W | 255 | 255 | 255 |
| Y | 255 | 213 | 0 |
| O | 255 | 88 | 0 |
| R | 196 | 30 | 58 |
| G | 0 | 155 | 72 |
| B | 0 | 70 | 173 |

**Space.** Convert sRGB to CIE L\*a\*b\* with the IEC 61966-2-1 transfer function, the D65 XYZ matrix, and the CIE 1976 Lab formula at the D65 white point. Distance is Euclidean Lab (CIE76). `toLab` and `fromLab` are exported so tests build samples in Lab and turn them back into RGB.

**Margin.** `MIN_SEPARATION` is one quarter of the Lab distance between canonical red and canonical orange. A nearest color wins only when `distance(runner-up) - distance(nearest) >= MIN_SEPARATION`.

**Center.** Compare the center sample to the six canonical colors with no lighting shift. The face is usable when the center is not clipped and yellow (or whichever color this face requires) wins by at least `MIN_SEPARATION`. Otherwise `centerOk` is false and the eight stickers are all `null`.

**Lighting shift.** When the center is usable, `shift = toLab(center) - canonicalLab(expected)`. For each color C, the reference is:

- the center just sampled, when C is the expected color for this face
- otherwise the accepted sample’s Lab, with no further shift, when C was accepted earlier in the visit
- otherwise `canonicalLab(C) + shift`

The stored sample is not shifted again. Adding `shift` and then subtracting the shift that was saved with that sample cancels back to the canonical color, which would erase this cube’s own orange. The current photo’s shift applies only to colors not accepted yet.

**The other eight stickers.** A clipped sample is `null`. Otherwise assign the nearest reference when it wins by `MIN_SEPARATION`. Anything else is `null`. The returned array has length 8, in row-major order skipping the center: facelet offsets `0, 1, 2, 3, 5, 6, 7, 8`.

**Bad input.** A sample list whose length is not 9 returns `centerOk: false` and eight nulls.

Accepting a usable face stores `{ color, sample }` for that center, replacing an older entry for the same color.

## Where it lives

The core stays free of React and the DOM. `CubeState`, `validate`, the solver, and `solveFlow` stay as they are. Practice already holds the `Paint` and passes it to `StickerPainter`; the camera writes through the same `onChange`.

| Piece | Role |
|---|---|
| `src/core/cube/scan.ts` | `SCAN_FACES`, canonical colors, `toLab` / `fromLab`, `classifyFace`, `applyFaceScan` |
| `src/ui/practice/sampleFrame.ts` | Pure map from a pixel buffer plus the on-screen guide to nine `{ rgb, clipped }` samples. No React |
| `src/ui/practice/scanSession.ts` | Pure session: shutter, retake, accept, skip, back |
| `src/ui/practice/FaceScan.tsx` | Camera, guide, cue, 3×3, buttons. Stops every track on unmount |
| `src/ui/practice/StickerPainter.tsx` | Enables the camera tab, holds the session, renders `FaceScan` or the net |

`applyFaceScan(paint, face, stickers)` writes only the non-null entries through `paintSticker`, so a center never changes and a `null` does not erase a sticker already there.

`sampleFrame` reads the video frame after `object-fit: cover`. With frame size `(Fw, Fh)` and element size `(Ew, Eh)`, `scale = max(Ew / Fw, Eh / Fh)`, the crop offset is `((Fw * scale - Ew) / 2, (Fh * scale - Eh) / 2)`, and a frame pixel is `((elementX + offsetX) / scale, (elementY + offsetY) / scale)`. It splits the mapped guide square into a 3×3 and averages the central 50% of each cell. A sample is clipped when more than half of those pixels have any channel at or above 250. The only DOM call in the UI is drawing the current frame into a buffer that `sampleFrame` accepts as `{ data, width, height }`.

`scanSession` early-returns on an illegal action.

- Shutter while a still is waiting does nothing.
- Retake clears the pending still.
- Accept when the center failed, or when every sticker is `null`, does nothing. Otherwise it applies the face, upserts the observed center, and clears the pending still. Accept on the white face sets `done`.
- Skip clears the pending still without writing. Skip on the white face sets `done`.
- Back on the yellow face does nothing, even if a still is waiting. On a later face it clears the pending still and moves to the previous face.
- `done` tells the UI to close the capture view. `close` resets the face index to 0 and clears the pending still, and keeps observed centers. The UI calls `close` when `done` is set and when the learner switches to the Paint it tab.

Shutter, Retake, Accept, Skip, and Back are buttons. The video element is `aria-hidden`; the cue and the 3×3 carry the meaning. Each result cell exposes its color, or “empty”, to the screen reader. The 3×3 appears at once, with no new animation. `prefers-reduced-motion` needs nothing further because the scan adds no authored motion.

New learner-facing strings live in `src/i18n/en.ts` and `src/i18n/vi.ts` under these keys: `practice.scan.permissionDenied`, `practice.scan.unavailable`, `practice.scan.progress`, `practice.scan.cue.U`, `practice.scan.cue.side`, `practice.scan.cue.D`, `practice.scan.shutter`, `practice.scan.retake`, `practice.scan.accept`, `practice.scan.skip`, `practice.scan.back`, `practice.scan.wrongFace`, `practice.scan.unreadable`, `practice.scan.cell`. The four side faces share `practice.scan.cue.side`. `practice.scan.progress` takes `{n}` and `{face}`. `practice.scan.cell` takes `{color}`; an empty cell passes the existing `practice.painted.empty` string as `{color}`. `practice.scan.wrongFace` shows when the center check failed. `practice.scan.unreadable` shows when the center is good and every sticker is null. The classifier returns data, so there is no new `Msg` key. Vietnamese uses “khối Rubik” or “Rubik”, “mặt”, and “viên tâm”, and does not translate face letters. The existing `practice.painted.camera` label stays. `practice.painted.comingSoon` is no longer shown on this control.

## When the camera or the still fails

- `NotAllowedError` shows a permission-denied message and leaves the learner on the net. The scan control can be tried again.
- A missing `getUserMedia`, `NotFoundError`, `NotReadableError`, `SecurityError`, or any other failure shows one camera-unavailable message and leaves the learner on the net.
- The stream is stopped when `FaceScan` unmounts, including when the learner leaves Paint it or switches Practice mode.
- A face turned sideways can still be accepted, because the center color is right. Stickers that land in the wrong cells are corrected on the net. Solve stays disabled until `validate` passes.

## Tests

**`scan.ts`**

- Nine canonical colors on the yellow face, each RGB channel shifted by (−20, −10, +15) and clamped to 0–255: `centerOk` and all eight stickers match the unshifted face. Tests build every Lab sample through this module’s `toLab` / `fromLab`.
- Center sample is canonical blue when yellow was requested: `centerOk` is false.
- A sample at the Lab midpoint of the shift-adjusted red and orange references is `null`. The other samples, sitting on references, are assigned.
- A stored orange built at 70% of the Lab segment from canonical orange to canonical red: a sample at that stored orange classifies as orange, and a sample at canonical red classifies as red. The same orange sample with an empty observed list classifies as red.
- A clipped center is `centerOk: false` even when its RGB is the expected canonical color. A clipped edge sample is `null`.
- A sample list that is not length 9 is `centerOk: false`.
- `applyFaceScan` does not change the center facelet, skips `null`, and overwrites a cell that has a color.

**`sampleFrame.ts`**

- A synthetic image of nine solid cells returns those colors, and the central-50% window ignores a contrasting rim.
- Under `object-fit: cover`, the guide’s center cell samples the center of the frame when the frame is wider than the element.
- A patch with more than half its pixels at channel 250 or above is clipped. A patch at 249 is not.

**`scanSession.ts`**

- Shutter, then a second shutter, keeps the first still.
- Retake clears it.
- Accept with a failed center, or with eight nulls, leaves the paint unchanged.
- Accept with some colors writes only those colors, stores the center, and advances.
- Skip on a hand-painted face leaves the paint unchanged and advances.
- Back from the second face returns to the first and does not undo the first face’s paint. Back on the yellow face leaves the session unchanged, including while a still is waiting.
- Accept or Skip on the last face sets `done` and keeps observed centers. `close` then sets face index 0 and clears the pending still.

**UI**

- The camera control is enabled and has no “Coming soon” description.
- A rejected `getUserMedia` shows the permission message and the net.
- A stubbed classification: Accept updates the net, the center facelet is unchanged, and an unsure cell stays as it was.
- Both locale dictionaries contain the new keys with the same placeholders.

**Playwright** (`e2e/painter.spec.ts`)

- Stub `navigator.mediaDevices.getUserMedia` with a stream whose frames are a generated yellow face. Accept that face. The net shows those eight stickers and the yellow center is still the fixed center. No real camera in CI.

## Docs

When this is implemented, update the Camera Input bullet in `README.md` so it points here and no longer says the control is “Coming soon”.
