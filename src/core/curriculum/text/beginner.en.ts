import type { CurriculumText } from '../types'

export const beginnerEn: CurriculumText = {
  stages: {
    "notation": { title: "Meet the cube", goal: "Hold the cube the right way and read move notation." },
    "cross": { title: "The white cross", goal: "Build a white cross on the bottom face, with each edge matching its side center." },
    "first-layer": { title: "First-layer corners", goal: "Finish the whole bottom layer by placing the four white corners." },
    "second-layer": { title: "Second-layer edges", goal: "Fill in the middle layer so the first two layers are complete." },
    "yellow-cross": { title: "The yellow cross", goal: "Make a yellow cross on the top face." },
    "orient-corners": { title: "Orient last corners", goal: "Turn all four top corners so yellow faces up." },
    "permute-corners": { title: "Permute last corners", goal: "Move the top corners and edges to their correct places to finish the cube." },
  },
  lessons: {
    "notation-hold": { title: "Holding the cube", body: "Hold the cube with the white center on the bottom and the yellow center on top. Keep it that way for the whole method: we never flip it. The centers never move, so they are your landmarks. Green is in front, blue behind, orange on the right and red on the left." },
    "notation-moves": { title: "Reading moves", body: "Each letter is a face: U (up), D (down), L (left), R (right), F (front), B (back). A letter alone means a quarter turn clockwise, looking straight at that face. A ' (prime) means counter-clockwise, and a 2 means a half turn. So R U R' is: right face clockwise, up face clockwise, right face back. You have got this!" },
    "cross-build": { title: "Building the white cross", body: "Find the four white edge pieces and bring them to the bottom so they form a plus sign around the white center. Each edge's other color must match the center on its side, for example the white-green edge sits between white and green. There is no memorized algorithm here: look, think, and try turns. It is a puzzle, and every attempt teaches you something. Suggestion — the Daisy method: first bring all four white edges to the top (U) around the yellow center (turn U first to make room, then bring each edge up 90° from the middle or 180° from the bottom; if white faces the side, use F, U to make room, then R or L'). Then match each top edge's side color to its center with U and turn that side 180° (like F2) to drop it to the bottom." },
    "first-layer-right-hook": { title: "The right hook", body: "Put a white corner on the top layer, directly above the slot where it belongs. Then repeat R U R' U' until the white sticker faces down. Sometimes it takes two, three, or even five repeats, so do not stop early! The cube may look messier halfway through. Trust the hook, and finish the whole cycle." },
    "second-layer-right": { title: "Edge to the right", body: "Turn the top until an edge's front sticker matches the front center, and the edge has no yellow on it. If its top sticker matches the color on the right, use U R U' R' U' F' U F to slip it into the middle layer on the right." },
    "second-layer-left": { title: "Edge to the left", body: "When the edge needs to go to the left instead, use the mirror image: U' F' U F U R U' R'. Same idea, opposite direction. If an edge is stuck in the middle layer in the wrong place, use either algorithm once to pop it out, then insert it properly." },
    "yellow-cross-cases": { title: "Dot, L, and line", body: "Look at the yellow edges on top. You will see one of three patterns: a dot (only the center is yellow), an L shape (two yellow edges that touch), or a line (two yellow edges opposite each other). For the line, hold it left to right. For the L, hold it in the back left corner. Then do F R U R' U' F'. A dot needs the algorithm to become an L, an L needs it to become a line, and a line needs it once more to finish the cross. Do not worry about the corners yet." },
    "orient-corners-sune": { title: "The sune", body: "Sune is a famous little algorithm: R U R' U R U2 R'. It twists the top corners to bring more yellow to the top while keeping the first two layers intact. If only one corner has yellow on top, turn the top until that corner sits at the front left, then do it. Repeat until yellow faces up on all four corners. The first two layers may look scrambled halfway through, but each run of Sune puts them back when it finishes." },
    "orient-corners-mirror": { title: "The mirror sune", body: "Sometimes the pattern is the other way around. Turn the top until the single yellow-up corner sits at the front right, then do the mirror sune: L' U' L U' L' U2 L. It does the same job in the opposite direction, and like Sune it puts the first two layers back when it finishes. Pick whichever matches what you see on top, and never fear the twist." },
    "permute-corners-cycle": { title: "The corner cycle", body: "With all the yellow facing up, the last job is to put the pieces in the right places. The corner cycle R' F R' B2 R F' R' B2 R2 cycles three top corners without twisting any, and it leaves the top edges where they are. Repeat it, turning the top between goes, until the corners are in the correct places." },
    "permute-corners-edges": { title: "Placing the top edges", body: "This last stage also places the top edges. For that you reuse the sune family you already know, sune and mirror sune, which shuffle the top edges as they work. Alternate them with the corner cycle and U turns, and the cube settles into its solved state. You just learned a complete way to solve the cube." },
  },
  algorithms: {
    "right-hook": { name: "Right hook", description: "Repeat this four-move hook to drop a white corner into its slot in the bottom layer." },
    "second-layer-right": { name: "Edge to the right", description: "Moves a top-layer edge into the middle layer, sending it to the right." },
    "second-layer-left": { name: "Edge to the left", description: "The mirror image: moves a top-layer edge into the middle layer, sending it to the left." },
    "yellow-cross": { name: "Yellow cross", description: "Turns the yellow edges on top to face up, one case at a time (dot, L, line)." },
    "sune": { name: "Sune", description: "Twists yellow corners so more yellow faces up, while keeping the two bottom layers safe." },
    "sune-mirror": { name: "Mirror sune", description: "The left-handed twin of Sune, for when the cube is set up the other way around." },
    "corner-cycle": { name: "Corner cycle", description: "Cycles three top corners without twisting any, so the last corners can reach their homes." },
  },
}
