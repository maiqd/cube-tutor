# Orange and Red Scan — Design

**Date:** 2026-12-17
**Status:** Pending review

This spec replaces the face order and the sticker match in [Camera Scan](2026-12-12-camera-scan-design.md). The rest of that design still holds: six stills, one face at a time, centers fixed on the net, the frame dropped after sampling, and Solve only through the painted-cube path.

## Intent

Orange and red stickers are swapped, or left blank, both on the orange and red faces and on the other faces. The faces themselves are recognized. Brightness is what moves those two colors together in Lab, and four faces are scanned before this cube’s red center has been seen.

## Goals

- Orange and red stickers keep their hue when the photo is darker than the center they are matched against.
- The orange face and the red face are photographed first, so later faces match this cube’s own two hues.
- A bright sticker with only the red channel pinned stays in the match.
- A sticker that is still within the hue margin stays blank, for the learner to paint on the net.
- The center check, the session, the net, and the camera errors stay as they are.

## Non-goals

- No tap on the preview to flip a cell.
- No white-first calibration and no extra photo beyond the six faces.
- No change to `CubeState`, the solver, the validator, or the fixed centers.
- No new learner-facing copy. The existing cues already say where yellow and green go.
- No stored photo. The session still keeps one RGB sample per accepted center, in memory, until the net is cleared or the learner leaves Paint it.

## Approaches considered

1. **Hue match, orange and red first (chosen).** Brightness drops out of the sticker match. The right and left faces are scanned before the other four, so those four use this cube’s measured hues. The learner still takes six stills.
2. Hue match, keeping today’s order. The orange face, the red face, and the bottom face improve. Yellow, green, and blue are still guessed from the fixed palette.
3. Leave the Lab matcher and let a tap on the preview flip orange and red. Mistakes get cheaper to correct. The camera still swaps them and still leaves them blank.

## Learner flow

The capture view, the buttons, and the cues are unchanged. Only the order changes.

| Step | Face | Center | Cue key | Cue |
|---|---|---|---|---|
| 1 | R | orange | `practice.scan.cue.side` | Yellow center toward the top of the frame |
| 2 | L | red | `practice.scan.cue.side` | Yellow center toward the top of the frame |
| 3 | U | yellow | `practice.scan.cue.U` | Green center toward the bottom of the frame |
| 4 | F | green | `practice.scan.cue.side` | Yellow center toward the top of the frame |
| 5 | B | blue | `practice.scan.cue.side` | Yellow center toward the top of the frame |
| 6 | D | white | `practice.scan.cue.D` | Green center toward the top of the frame |

`SCAN_FACES` is this list, in this order. Back does nothing on step 1, including while an orange still is waiting. Retake is how that still is discarded. Accept or Skip on white still finishes the visit and closes the capture view. Closing resets the face index to 0, which is now orange, and drops a waiting still. Observed centers are kept.

Skipping orange or red records nothing for that color. Later faces use the fallback hue in the matching rule below.

## Color matching

`classifyFace` stays pure. It still takes nine RGB samples, the expected center, and the centers already accepted.

**Center.** Unchanged. A clipped center, or a center whose nearest canonical Lab color is not the expected one by `MIN_SEPARATION`, returns `centerOk: false` and eight nulls. `MIN_SEPARATION` stays one quarter of the Lab distance between canonical red and canonical orange. Canonical RGB values stay as they are.

**Blown-out patches.** A pixel is blown out when red, green, and blue are all at or above 250. A sample is clipped when the patch is empty, or when more than half of its pixels are blown out. A sticker whose red channel is at 250 and whose green and blue are below 250 is a color, and it enters the match. `classifyFace` still treats `clipped: true` as an empty sticker, and a clipped center still rejects the face.

**White.** Build the six Lab references the way `classifyFace` does today: the center sample for the expected color, a stored sample with no further shift, otherwise canonical Lab plus the full Lab shift from the center, including L\*. Run the existing margin test against those six. When the winner is white, the sticker is white. A null result, or any other winner, is not a white decision.

**Hue.** Otherwise the sticker takes the nearest hue among yellow, orange, red, green, and blue. Hue is `atan2(b*, a*)` in degrees, normalized to `[0, 360)`. Distance is the shortest arc, in `[0, 180]`. The winner must lead the runner-up by at least `HUE_MARGIN`. The comparison is the same strict one as Lab: a lead below the margin returns null. `HUE_MARGIN` is one quarter of the absolute shortest arc between canonical orange and canonical red.

**Hue targets**, in this precedence:

1. The expected color of this face uses the hue of the center sample just taken, including when that color was already stored from an earlier still.
2. A color already accepted uses the hue of the stored RGB sample. L\* is ignored.
3. When the center is orange and red is not stored, red’s hue is the center hue plus the signed gap. When the center is red and orange is not stored, orange’s hue is the center hue minus that gap. The gap is the signed shortest angle from canonical orange’s hue to canonical red’s hue, in `(-180, 180]`. It is about −25°, so adding it to an orange center moves toward red, and subtracting it from a red center moves toward orange. The orange center’s own distance from canonical orange is not added to red.
4. Any other missing color uses the hue of its canonical `a*` and `b*` after adding the center’s `Δa*` and `Δb*` against the canonical color of this face. L\* is not part of that shift.

Skipping orange or red leaves that color on rule 3 when the current center is the other of the pair, and on rule 4 otherwise.

A sticker inside the margin, and a blown-out sticker, stay null. The learner paints those cells on the net.

## Where it lives

| Piece | Change |
|---|---|
| `src/core/cube/scan.ts` | `SCAN_FACES` order. `classifyFace` keeps the Lab center check, decides white as above, and decides the other five colors by hue. |
| `src/ui/practice/sampleFrame.ts` | A pixel is blown out only when all three channels are at or above 250. |
| `src/ui/practice/scanSession.ts` | No rule change. The first face is whatever `SCAN_FACES[0]` is, and the last face is still white. |
| `src/ui/practice/FaceScan.tsx` | No copy change. Cues already follow the face. Back stays disabled at index 0. |

`applyFaceScan`, the session fields, and the observed-center RGB are unchanged.

## When a still fails

- A center that loses the Lab check still shows `practice.scan.wrongFace`.
- A face whose eight stickers are all null still shows `practice.scan.unreadable`, and Accept does nothing.
- Permission denied and a missing camera still leave the learner on the net.
- A blank cell is corrected on the net. Solve stays disabled until the net is complete and valid.

## Tests

**`scan.test.ts`**

- `SCAN_FACES` is R, L, U, F, B, D with centers O, R, Y, G, B, W.
- These stay: the Lab round-trip of canonical red, the uniformly shifted yellow face, a blue center rejected when yellow was requested, the Lab midpoint of red and orange staying empty, a stored odd orange (70% of the Lab segment from canonical orange to canonical red) classifying as orange while canonical red stays red, a clipped center rejecting the face, a sample list whose length is not 9, and `applyFaceScan` leaving the center facelet alone.
- Darken canonical orange by decoding each channel with the IEC 61966-2-1 transfer, multiplying the linear value by 1/4, encoding, and rounding to 8-bit. On a canonical yellow center with an empty observed list, that sample is orange. Its hue is within 2° of canonical orange. Against the six canonical Lab colors it is nearer red than orange by at least `MIN_SEPARATION`, which is the case the Lab matcher gets wrong.
- The same construction at 1/2 brightness, on a canonical yellow center, is orange both with a stored canonical orange and with an empty observed list.
- On an orange center with no stored red, build three samples with `fromLab`. Each sample uses the center’s L\* and chroma, with `a* = C·cos θ` and `b* = C·sin θ`, at the center hue, at the center hue plus the signed gap, and halfway along that signed gap. After the round-trip, each hue is within 1° of the requested hue. They classify as orange, red, and null.

**`sampleFrame.test.ts`**

- A patch at `[250, 10, 10]` is not clipped. A patch at `[250, 250, 250]` is clipped. A patch at `[249, 249, 249]` is not.

**`scanSession.test.ts`**

- Accepting the first still writes sticker result 0 to facelet 9 (right face, top-left) and stores `{ color: 'O', sample }`. The right center, facelet 13, stays orange. Facelet 0 stays unpainted.
- Back at index 0 still returns the same session, including while a still is waiting. The test name describes that face as orange.
- Accept or Skip at index 5 still sets `done` and the accepted center is white.

**`FaceScan.test.tsx`**

- The grabbed center is canonical orange. One right-face cell is a confident color and one is clipped. Accept writes the confident color onto the right face, leaves a hand-painted sticker on the clipped right-face cell, and leaves facelet 13 orange.

**`e2e/painter.spec.ts`**

- The stub stream is a solid field of canonical orange, `rgb(255, 88, 0)`. Accepting the first still fills the right-face stickers with orange. The right center stays the fixed orange center and its button stays disabled.

## Docs

When this is implemented, add this spec to the Camera Input bullet in `README.md`, next to the existing camera-scan link.
