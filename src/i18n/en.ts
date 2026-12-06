import type { CoreMessageId } from '../core/messages'

/**
 * English source dictionary. Keys are the `MessageKey` type; `vi.ts` must define
 * every key here with the same `{placeholder}` names. Values are plain strings
 * (no markup): split a sentence into several keys when it needs a link or bold.
 */
export const en = {
  'app.name': 'Cube Tutor',
  'locale.en': 'English',
  'locale.vi': 'Vietnamese',
  'common.next': 'Next',
  'common.back': 'Back',
  'layout.skip': 'Skip to content',
  'layout.nav.label': 'Main',
  'layout.nav.home': 'Home',
  'layout.nav.path': 'Path',
  'layout.nav.practice': 'Practice',
  'layout.nav.library': 'Library',
  'layout.theme.switch': 'Switch theme (currently {theme})',
  'layout.theme.button': 'Theme: {theme}',
  'layout.sound': 'Sound',
  'layout.sound.on': 'on',
  'layout.sound.off': 'off',
  'notFound.title': 'Page not found',
  'notFound.body': "We couldn't find that page.",
  'notFound.home': 'Back to home',
  'validate.stickerCount': 'A cube needs exactly 54 stickers — some are missing or extra.',
  'validate.colorCount': 'Each color should appear on exactly 9 stickers — check for a mis-colored sticker.',
  'validate.centers': 'The center stickers are in the wrong places — centers never move on a real cube.',
  'validate.cornerColors': "Those corner colors don't form a real cube — check the stickers on each corner.",
  'validate.edgeColors': "Those edge colors don't form a real cube — check the stickers on each edge.",
  'validate.cornerTwist': "One corner is twisted in place — this cube can't be solved by turning.",
  'validate.edgeFlip': "One edge is flipped in place — this cube can't be solved by turning.",
  'validate.swap': "Two pieces are swapped — this cube can't be solved by turning.",
  'notation.invalid': 'Invalid move notation: "{token}"',
  'practice.error.badToken': '"{token}" is not a move. Use the letters U, D, L, R, F or B, optionally followed by \' (counter-clockwise) or 2 (half turn).',
  'practice.error.empty': 'type a scramble first',
  'practice.error.twistFirst': 'twist the cube first',
  'status.done': 'Done',
  'status.here': "You're here",
  'status.inProgress': 'In progress',
  'status.locked': 'Locked',
  'home.eyebrow': 'Beginner method · 3x3',
  'home.tagline': 'Learn to solve the cube, one small step at a time.',
  'home.start': 'Learn the 3x3',
  'home.continue': 'Continue',
  'home.stageLabel': 'Stage {n} · {title}',
  'home.allDone': 'All {n} stages done',
  'home.practice': 'Practice',
  'home.pick': 'Pick your puzzle',
  'home.soon': 'soon',
  'home.path.toybox': 'Your path',
  'home.path.night': 'Your splits',
  'home.progress': '{done} of {total} stages done',
  'home.stagesDone': 'Stages done',
  'path.title': 'Your learning path',
  'path.algorithms.none': 'No algorithms to memorize',
  'path.algorithms.one': '1 algorithm',
  'path.algorithms.many': '{n} algorithms',
  'library.title': 'Algorithm library',
  'library.goal': 'Every algorithm you have learned, ready to replay. The rest unlock as you finish their stage.',
  'library.list': 'Algorithms',
  'library.learned': 'Learned',
  'library.unlockAt': 'Unlock at stage: {title}',
  'library.moves': '{name} moves',
  'library.play': 'Play',
  'library.playLabel': 'Play {name}',
  'library.seeLesson': 'See it in a lesson',
  'library.seeLessonLabel': 'See it in a lesson: {name}',
  'solver.goal.cross': 'Make the white cross on the bottom',
  'solver.goal.first-layer': 'Finish the white layer by placing the four white corners',
  'solver.goal.second-layer': 'Complete the middle layer by placing the four edge pieces that have no yellow',
  'solver.goal.yellow-cross': 'Make a yellow cross on top',
  'solver.goal.orient-corners': 'Turn the whole top face yellow',
  'solver.goal.permute-corners': 'Move the top corners and edges into their places to finish the cube',
  'solver.note.cross':
    'Bring each white edge down so its white sticker faces the bottom and its other color matches the center beside it. ' +
    'Place them one at a time without undoing the edges you already finished.',
  'solver.note.cross.done':
    'Bring each white edge down so its white sticker faces the bottom and its other color matches the center beside it. ' +
    'Place them one at a time without undoing the edges you already finished. The cross is already built, so there is nothing to move.',
  'solver.note.first-layer':
    'Turn the top layer to line each white corner up above its slot (between its two matching centers), ' +
    "then repeat the right-hook (R U R' U') until the corner drops in with white facing down.",
  'solver.note.first-layer.done':
    'Turn the top layer to line each white corner up above its slot (between its two matching centers), ' +
    "then repeat the right-hook (R U R' U') until the corner drops in with white facing down. The first layer is already complete, so there is nothing to move.",
  'solver.note.second-layer':
    'Turn the top layer until an edge matches the center below it, then use the right insert ' +
    "(U R U' R' U' F' U F) if it belongs in the slot to its right, or the left insert (U' L' U L U F U' F') " +
    'if it belongs to its left. An edge that is stuck in the middle layer in the wrong spot is first ' +
    'popped up to the top layer with an insert, then placed again.',
  'solver.note.second-layer.done':
    'Turn the top layer until an edge matches the center below it, then use the right insert ' +
    "(U R U' R' U' F' U F) if it belongs in the slot to its right, or the left insert (U' L' U L U F U' F') " +
    'if it belongs to its left. An edge that is stuck in the middle layer in the wrong spot is first ' +
    'popped up to the top layer with an insert, then placed again. The middle layer is already complete, so there is nothing to move.',
  'solver.note.yellow-cross':
    "Look at the yellow edge stickers on top and use F R U R' U' F'. A dot needs the algorithm once to become an L or a line. " +
    'Hold an L so its two yellow edges point to the back and the left, or a line so it runs left to right, then do the algorithm again. ' +
    'A line turns into the cross straight away; an L turns into a line first.',
  'solver.note.yellow-cross.done':
    "Look at the yellow edge stickers on top and use F R U R' U' F'. A dot needs the algorithm once to become an L or a line. " +
    'Hold an L so its two yellow edges point to the back and the left, or a line so it runs left to right, then do the algorithm again. ' +
    'A line turns into the cross straight away; an L turns into a line first. The yellow cross is already there, so there is nothing to move.',
  'solver.note.orient-corners':
    'Count the top corners that already show yellow on top. With exactly one, you are one algorithm away: ' +
    "hold that corner at the front left and do the sune (R U R' U R U2 R'), or hold it at the front right and do " +
    "the mirror sune (L' U' L U' L' U2 L); one of the two finishes the top. With none or two, first do a sune or " +
    'mirror sune to get down to exactly one, then finish.',
  'solver.note.orient-corners.done':
    'Count the top corners that already show yellow on top. With exactly one, you are one algorithm away: ' +
    "hold that corner at the front left and do the sune (R U R' U R U2 R'), or hold it at the front right and do " +
    "the mirror sune (L' U' L U' L' U2 L); one of the two finishes the top. With none or two, first do a sune or " +
    'mirror sune to get down to exactly one, then finish. The top face is already all yellow, so there is nothing to move.',
  'solver.note.permute-corners':
    'The top is all yellow; now each top piece has to reach the spot between its matching side colors. ' +
    "Cycle three corners with the corner-cycle. Here it is done as R' F R' B2 R F' R' B2 R2, because the " +
    "U R U' L' U R' U' L version also twists the corners it moves and would undo the yellow top. " +
    "Cycle the front, right and left edges with a sune, U, the mirror sune, then U'. " +
    'Repeat as needed, then turn the top layer to line everything up.',
  'solver.note.permute-corners.done':
    'The top is all yellow; now each top piece has to reach the spot between its matching side colors. ' +
    "Cycle three corners with the corner-cycle. Here it is done as R' F R' B2 R F' R' B2 R2, because the " +
    "U R U' L' U R' U' L version also twists the corners it moves and would undo the yellow top. " +
    "Cycle the front, right and left edges with a sune, U, the mirror sune, then U'. " +
    'Repeat as needed, then turn the top layer to line everything up. The cube is already solved, so there is nothing to move.',
  'celebration.cross': 'You can make the white cross — keep going!',
  'celebration.first-layer': 'You can solve the whole first layer — keep going!',
  'celebration.second-layer': 'You can solve the first two layers — keep going!',
  'celebration.yellow-cross': 'You can solve the first two layers and make the yellow cross — keep going!',
  'celebration.orient-corners': 'You can solve the first two layers and turn the whole top yellow — keep going!',
} as const satisfies Record<CoreMessageId, string> & Record<string, string>
