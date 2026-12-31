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
    "notation-hold": { title: "Holding the cube", body: "Keep yellow on top and white on bottom throughout the solve — any of the four side faces can be your Front (F) face." },
    "notation-moves": { title: "Reading moves", body: "Each letter (U, D, L, R, F, B) turns that face relative to how you are currently holding the cube — e.g. R U R' turns right clockwise, top clockwise, right back." },
    "cross-build": { title: "Building the white cross", body: "Place the four white edges around the white bottom center so each edge's other color matches its side center." },
    "first-layer-right-hook": { title: "The right hook", body: "Drop each white corner into its bottom front-right slot by repeating the four-move Right hook R U R' U' until white faces down." },
    "second-layer-right": { title: "Edge to the right", body: "Slip a non-yellow top edge into the front-right middle slot with U R U' R' U' F' U F." },
    "second-layer-left": { title: "Edge to the left", body: "Use the mirror sequence U' F' U F U R U' R' when the top edge matches the right center and needs to drop to its left." },
    "yellow-cross-cases": { title: "Dot, L, and line", body: "Turn the top yellow edges face-up one step at a time (Dot → L → Line → Cross) using F R U R' U' F'." },
    "orient-corners-sune": { title: "The sune", body: "Twist three top corners clockwise with R U R' U R U2 R' to turn the whole top face yellow while keeping the first two layers safe." },
    "orient-corners-mirror": { title: "The mirror sune", body: "Use the left-hand mirror L' U' L U' L' U2 L to twist three top corners counter-clockwise in one shot." },
    "permute-corners-cycle": { title: "The corner cycle", body: "Cycle three top corners into their matching side colors without twisting yellow using R' F R' B2 R F' R' B2 R2." },
    "permute-corners-edges": { title: "Placing the top edges", body: "Finish the cube by combining Sune and Mirror sune to cycle the last three top edges into place." },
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
