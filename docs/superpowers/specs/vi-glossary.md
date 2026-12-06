# Vietnamese glossary (Cube Tutor)

> Draft for owner or native-speaker review.

All Vietnamese copy (`src/i18n/vi.ts`, the Vietnamese curriculum text, solver messages) follows this table. Style rules come from the design spec (`2026-12-06-vietnamese-i18n-design.md`, "Vietnamese style"): address the learner as "bạn", keep sentences short and friendly, and prefer everyday words over formal Sino-Vietnamese ones.

## The terms rule

Keep the standard English term visible so the learner can search for it. Either:

1. **Leave it in English** for names and symbols: Sune, the notation letters (U R F D L B, `'`, `2`), algorithm names; or
2. **Write the Vietnamese first, then the English in parentheses** the first time the term appears in each lesson (or on each screen where it matters). Later mentions in the same lesson use the Vietnamese alone.

Move letters are never translated. A face name is written with its letter wherever a move is explained: "mặt trên (U – Up)".

**Worked example 1 (first use in a lesson, then later use):**

- English: "Build the white cross. The white cross is four white edges around the white center."
- Vietnamese: "Hãy làm chữ thập trắng (white cross). Chữ thập trắng gồm bốn viên cạnh trắng nằm quanh viên tâm trắng."

**Worked example 2 (an algorithm and a move, with the name kept in English):**

- English: "Use the Sune algorithm: R U R' U R U2 R'. R means turn the right face clockwise."
- Vietnamese: "Dùng thuật toán (algorithm) Sune: R U R' U R U2 R'. R nghĩa là xoay mặt phải (R – Right) theo chiều kim đồng hồ."

## Terms

| English term | Vietnamese | How it appears in copy |
|---|---|---|
| cube | khối Rubik | "khối Rubik" on first use; "khối" alone afterwards. "Rubik" alone is also fine in casual lines ("Xoay Rubik nào!"). |
| layer | tầng | "tầng (layer)" on first use. |
| face | mặt | "mặt (face)" on first use; with a letter when naming a face (see face names below). |
| edge | viên cạnh | "viên cạnh (edge)" on first use; "cạnh" alone when the context is clear. |
| corner | viên góc | "viên góc (corner)" on first use; "góc" alone when the context is clear. |
| center | viên tâm | "viên tâm (center)" on first use; "tâm" alone afterwards. |
| algorithm | thuật toán | "thuật toán (algorithm)" on first use. Algorithm names stay in English. |
| move | nước xoay | "nước xoay" for one turn in a sequence ("20 nước xoay", "Các nước xoay của Sune"). Not "bước xoay": "bước" is kept for a step of a walkthrough. |
| beginner method | phương pháp cho người mới | Matches the home eyebrow ("Phương pháp cho người mới · 3x3"). |
| notation | ký hiệu | "ký hiệu (notation)" on first use. The letters themselves are never translated. |
| clockwise | theo chiều kim đồng hồ | "xoay theo chiều kim đồng hồ (clockwise)" on first use; "xuôi chiều kim đồng hồ" is an accepted variant. |
| counter-clockwise | ngược chiều kim đồng hồ | "xoay ngược chiều kim đồng hồ (counter-clockwise)" on first use. With the prime mark: "R' (đọc là \"R phẩy\")". |
| half turn | xoay nửa vòng | "xoay nửa vòng (half turn)" on first use; "R2 = xoay mặt phải hai lần". |
| scramble | xáo trộn / chuỗi xáo trộn | Verb: "xáo trộn khối (scramble)". Noun (the move list): "chuỗi xáo trộn (scramble)". |
| solve | giải | "giải khối Rubik" (verb); "lời giải" (a solution). The "Solve it" button reads "Giải khối này" (no pronoun: the app speaks as "mình", so "Giải giúp mình" would read as the learner speaking). |
| white cross | chữ thập trắng | "chữ thập trắng (white cross)" on first use. |
| first layer | tầng thứ nhất | "tầng thứ nhất (first layer)" on first use; "tầng một" in short labels. |
| second layer | tầng thứ hai | "tầng thứ hai (second layer)" on first use; "tầng hai" in short labels. |
| middle layer | tầng giữa | "tầng giữa (middle layer)" when describing where an edge goes; same layer as the second layer. |
| first two layers | hai tầng đầu | "hai tầng đầu" (no English needed); never "tầng trắng" for the first layer. |
| yellow cross | chữ thập vàng | "chữ thập vàng (yellow cross)" on first use. |
| orient last corners | xoay đúng hướng các góc cuối | "xoay đúng hướng các góc cuối (orient last corners)": the corners are in place, now turn them so yellow faces up. |
| permute last corners | đưa các góc cuối về đúng chỗ | "đưa các góc cuối về đúng chỗ (permute last corners)": move each corner to its home spot. |
| (3-)cycle | đổi chỗ theo vòng | "đổi chỗ ba viên góc theo vòng" (plainer than "hoán vị vòng"). The algorithm name Corner cycle stays in English. |
| stage titles | (short forms) | Stage titles appear in nav tiles and links, so they use short forms: "Chữ thập trắng", "Góc tầng một", "Cạnh tầng hai", "Chữ thập vàng", "Xoay góc cuối", "Đặt góc cuối". The longer forms above are for prose and stage goals. |
| Sune | Sune | Left in English. "thuật toán Sune" is fine. |
| mirror Sune | Sune đối xứng | "Sune đối xứng (mirror Sune)"; "Anti-Sune" may also be mentioned in parentheses if the lesson names it. |
| hold the cube | cầm khối | "cầm khối sao cho mặt trắng ở dưới (hold the cube)"; the hold instruction is always explicit about white on the bottom. |
| stage | chặng | "chặng" in the learning path ("Chặng 2: Tầng thứ nhất"). |
| lesson | bài học | "bài học"; "bài" alone in short labels ("Bài 3"). |
| practice | luyện tập | Nav label "Luyện tập"; the screen title may add "(Practice)" next to it. |
| library | thư viện | Nav label "Thư viện"; "thư viện thuật toán" (algorithm library) in headings. |
| home | trang chủ | Nav label "Trang chủ". |
| path | lộ trình | Nav label "Lộ trình" (the learning path). |
| hint | gợi ý | "Gợi ý" for hint buttons and labels. |
| sound | âm thanh | Nav toggle "Âm thanh", state "bật" / "tắt". |
| theme | giao diện | "Giao diện: Toy Box". The theme names Toy Box and Night Session are never translated. |

## Face names

Use these wherever a move is explained. The letter is the move letter and never changes.

| English term | Vietnamese | How it appears in copy |
|---|---|---|
| Up (U) | mặt trên | "mặt trên (U – Up)" |
| Down (D) | mặt dưới | "mặt dưới (D – Down)" |
| Front (F) | mặt trước | "mặt trước (F – Front)" |
| Back (B) | mặt sau | "mặt sau (B – Back)" |
| Right (R) | mặt phải | "mặt phải (R – Right)" |
| Left (L) | mặt trái | "mặt trái (L – Left)" |

## Colours (for reference)

trắng (white), vàng (yellow), xanh lá (green), xanh dương (blue), cam (orange), đỏ (red). Colours are plain words and do not need the English in parentheses.

## Open questions for the reviewer

- "chặng" vs "giai đoạn" for *stage*: "chặng" is chosen as the plainer, more journey-like word; "giai đoạn" is more formal.
- "viên cạnh / viên góc / viên tâm" vs "cạnh / góc / tâm" alone: the "viên" (piece) form is clearer for a first-timer, since "cạnh" and "góc" also mean geometric edge and angle.
- Wording of the "Solve it" button: "Giải khối này" replaced the placeholder "Giải giúp mình" to keep the app's "mình" voice consistent.
- Algorithm names stay in English as the app names them (Right hook, Edge to the right, Edge to the left, Yellow cross, Sune, Mirror sune, Corner cycle), with a Vietnamese description beside them.
- Night Session short move captions drop the face letter ("Mặt trên · cùng chiều kim"); the long caption keeps "mặt trên (U – Up)".
