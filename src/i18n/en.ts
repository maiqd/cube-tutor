import type { CoreMessageId } from '../core/messages'

/**
 * English source dictionary. Keys are the `MessageKey` type; `vi.ts` must define
 * every key here with the same `{placeholder}` names. Values are plain strings
 * (no markup): split a sentence into several keys when it needs a link or bold.
 */
export const en = {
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
  'layout.language.switch': 'Switch language to {language}',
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
  'practice.title': 'Practice',
  'practice.goal': 'Set up a cube, then let the tutor walk you through solving it with the stages you have learned.',
  'practice.setup': 'Set up a cube',
  'practice.mode.scramble': 'Scramble',
  'practice.mode.typed': 'Type moves',
  'practice.mode.twisted': 'Twist it',
  'practice.scramble.intro': 'Get a random 20-move scramble, just like a real competition scramble.',
  'practice.scramble.button': 'Scramble',
  'practice.typed.label': 'Your scramble',
  'practice.typed.placeholder': "R U R' U'",
  'practice.typed.empty': "Type a scramble first, for example R U R' U'.",
  'practice.typed.moves.one': '{n} move. Lowercase is fine.',
  'practice.typed.moves.many': '{n} moves. Lowercase is fine.',
  'practice.twisted.intro': "Twist the cube yourself: drag a face, or type letters like R U F (add ' for counter-clockwise, 2 for a half turn).",
  'practice.twisted.reset': 'Reset to solved',
  'practice.solve': 'Solve it',
  'practice.error.title': "This cube can't be solved by turning",
  'practice.error.body': 'A real cube only reaches positions you get by turning it. Try a fresh scramble instead.',
  'practice.journey.body': "Practice solves with the stages you have learned, and you haven't finished one yet. Learn the white cross on your journey first, then come back and solve this cube together.",
  'practice.journey.start': 'Start the journey',
  'practice.alreadySolved': 'This cube is already solved. Scramble it first, then ask for a walkthrough.',
  'practice.cannotStart': "The stages you have learned can't start on this cube yet: each stage builds on the one before it.",
  'practice.nextUp': 'Next up: {title}',
  'practice.walkthrough.label': 'Walkthrough',
  'practice.walkthrough.title': 'Your walkthrough',
  'player.label': 'Playback',
  'player.play': 'Play',
  'player.pause': 'Pause',
  'player.speed': 'Speed',
  'player.prevMove': 'Previous move',
  'player.nextMove': 'Next move',
  'player.moveOf': 'Move {n} of {total}',
  'practice.playback.step': 'Step',
  'practice.playback.restart': 'Start over',
  'practice.playback.change': 'Change the cube',
  'practice.status.solved': 'Solved! Every move came from a stage you have learned.',
  'practice.status.partial': 'That is as far as your learned stages go. Great work!',
  'practice.status.playing': 'Playing…',
  'practice.status.paused': 'Paused. Press Play to continue, or Step for the next goal.',
  'practice.status.ready': 'Press Play to watch, or Step through one goal at a time.',
  'practice.status.readyReduced': 'Press Play to jump to the end, or Step through one goal at a time.',
  'practice.moves.label': 'Moves',
  'practice.alreadyDone': 'Already done: nothing to do for this goal.',
  'practice.review': 'Review this stage',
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
  'path.resetButton': "Reset path",
  'path.resetConfirm': "Start over? This clears all your completed lessons.",
  'path.resetYes': "Yes, reset my path",
  'path.resetNo': "Keep my progress",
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
  'lesson.notFound.title': 'Stage not found',
  'lesson.notFound.body': "We couldn't find that stage. It may have been renamed.",
  'lesson.notFound.back': 'Back to your path',
  'lesson.completed': 'completed',
  'lesson.trail.label': 'Stage progress',
  'lesson.trail.done': 'Stage {n}, done',
  'lesson.trail.locked': 'Stage {n}, locked',
  'lesson.eyebrow': 'Stage {stage} · Lesson {n} of {count}',
  'lesson.goal': 'Goal',
  'lesson.lockedNotice': 'This stage builds on the one before it. You can look around, but we suggest you finish the previous stage first.',
  'lesson.empty': 'There are no lessons in this stage yet.',
  'lesson.nav.label': 'Lessons',
  'lesson.prev': 'Previous lesson',
  'lesson.backToPath': 'Back to your path',
  'lesson.gotItBackToPath': 'Got it, back to your path',
  'lesson.next': 'Next lesson',
  'lesson.nextTitled': 'Next lesson: {title}',
  'lesson.gotItNext': 'Got it, next lesson',
  'lesson.gotItNextTitled': 'Got it, next lesson: {title}',
  'lesson.moveOf': 'Move {n} of {total}',
  'lesson.moveCount': '{n} moves',
  'lesson.movesLabel': '{name} moves',
  'lesson.play': 'Play',
  'lesson.tryIt': 'Try it yourself',
  'lesson.visual.holdNet': "The cube laid flat: U is the top, D the bottom, F the front, B the back, L the left and R the right. The centers never move.",
  'lesson.visual.holdNetLabel': "Flat map of a solved cube with the face letters U, R, F, D, L and B",
  'lesson.visual.crossGoal': "Your goal: a white cross on the bottom face, each edge matching the center beside it.",
  'lesson.visual.crossGoalLabel': "Flat map showing a white cross on the bottom face with matching stickers on the sides",
  'lesson.visual.practiceHint': "This cube is yours to play with: drag it to turn, or press U, R, F… on the keyboard.",
  'lesson.visual.movesTitle': "Try each move",
  'lesson.visual.movesHint': "Press a move and watch the cube. A letter alone is clockwise, ' is counter-clockwise and 2 is a half turn.",
  'lesson.visual.example': "Watch {notation}",
  'lesson.visual.reset': "Reset the cube",
  'tryit.title': 'Your turn',
  'tryit.intro': "Your cube is solved and ready. Perform {notation} yourself: type the letters (add ' for counter-clockwise or 2 for a half turn) or drag a face. Any sequence that ends in the same position counts.",
  'tryit.check': 'Check my answer',
  'tryit.reset': 'Reset cube',
  'tryit.checking': 'Checking your cube...',
  'tryit.success': 'You did it! That is exactly what the {name} does. Lesson complete.',
  'tryit.retry': 'Not quite. Compare your cube with the moves above, press Reset cube, and try again. Every attempt teaches you something.',
  'tryit.noMoves': 'Your cube is still solved. Make the moves first, then check.',
  'face.U': 'top',
  'face.D': 'bottom',
  'face.L': 'left',
  'face.R': 'right',
  'face.F': 'front',
  'face.B': 'back',
  'dir.cw': 'clockwise',
  'dir.ccw': 'counter-clockwise',
  'dir.half': 'a half turn',
  'face.short.U': 'top',
  'face.short.D': 'bottom',
  'face.short.L': 'left',
  'face.short.R': 'right',
  'face.short.F': 'front',
  'face.short.B': 'back',
  'dir.short.cw': 'clockwise',
  'dir.short.ccw': 'counter-clockwise',
  'dir.short.half': 'a half turn',
  'caption.long': 'Turn the {face} layer {dir}',
  'caption.short': '{face} · {dir}',
  'hint.label': 'Hint',
  'hint.dismiss': 'Dismiss hint',
  'hint.gotIt': 'Got it',
  'hint.middleLayer': "The middle layer can't be turned here — this tutor uses face turns only (U D L R F B). Try turning an outer face.",
} as const satisfies Record<CoreMessageId, string> & Record<string, string>
