import type { MessageKey } from './index'

/** Vietnamese dictionary. Draft for owner or native-speaker review; follow docs/superpowers/specs/vi-glossary.md. */
export const vi: Record<MessageKey, string> = {
  'app.name': 'Cube Tutor',
  'locale.en': 'Tiếng Anh',
  'locale.vi': 'Tiếng Việt',
  'common.next': 'Tiếp theo',
  'common.back': 'Quay lại',
  'layout.skip': 'Bỏ qua đến nội dung',
  'layout.nav.label': 'Điều hướng chính',
  'layout.nav.home': 'Trang chủ',
  'layout.nav.path': 'Lộ trình',
  'layout.nav.practice': 'Luyện tập',
  'layout.nav.library': 'Thư viện',
  'layout.theme.switch': 'Đổi giao diện (đang dùng {theme})',
  'layout.theme.button': 'Giao diện: {theme}',
  'layout.sound': 'Âm thanh',
  'layout.sound.on': 'bật',
  'layout.sound.off': 'tắt',
  'layout.language.switch': 'Chuyển ngôn ngữ sang {language}',
  'notFound.title': 'Không tìm thấy trang',
  'notFound.body': 'Mình không tìm thấy trang này.',
  'notFound.home': 'Về trang chủ',
  'validate.stickerCount': 'Khối Rubik cần đúng 54 ô màu — có ô bị thiếu hoặc thừa.',
  'validate.colorCount': 'Mỗi màu phải có đúng 9 ô — bạn kiểm tra xem có ô nào bị tô sai màu không nhé.',
  'validate.centers': 'Các ô ở viên tâm (center) đang sai vị trí — trên khối Rubik thật, viên tâm không bao giờ di chuyển.',
  'validate.cornerColors': 'Các màu ở viên góc (corner) này không ghép thành một khối Rubik thật — bạn kiểm tra lại các ô ở từng góc nhé.',
  'validate.edgeColors': 'Các màu ở viên cạnh (edge) này không ghép thành một khối Rubik thật — bạn kiểm tra lại các ô ở từng cạnh nhé.',
  'validate.cornerTwist': 'Có một viên góc bị xoay tại chỗ — khối này không thể giải bằng cách xoay các mặt.',
  'validate.edgeFlip': 'Có một viên cạnh bị lật tại chỗ — khối này không thể giải bằng cách xoay các mặt.',
  'validate.swap': 'Có hai viên bị đổi chỗ cho nhau — khối này không thể giải bằng cách xoay các mặt.',
  'notation.invalid': 'Ký hiệu nước xoay không hợp lệ: "{token}"',
  'practice.error.badToken': '"{token}" không phải là một nước xoay. Hãy dùng các chữ U, D, L, R, F hoặc B, có thể thêm \' (ngược chiều kim đồng hồ) hoặc 2 (xoay nửa vòng).',
  'practice.error.empty': 'hãy nhập chuỗi xáo trộn trước',
  'practice.error.twistFirst': 'hãy xoay khối trước',
  'practice.title': 'Luyện tập',
  'practice.goal': 'Hãy chuẩn bị một khối Rubik, rồi để mình hướng dẫn bạn giải nó bằng các chặng bạn đã học.',
  'practice.setup': 'Chuẩn bị khối Rubik',
  'practice.mode.scramble': 'Xáo trộn',
  'practice.mode.typed': 'Nhập nước xoay',
  'practice.mode.twisted': 'Tự xoay',
  'practice.scramble.intro': 'Nhận một chuỗi xáo trộn (scramble) ngẫu nhiên gồm 20 nước xoay, giống như chuỗi xáo trộn trong cuộc thi thật.',
  'practice.scramble.button': 'Xáo trộn',
  'practice.typed.label': 'Chuỗi xáo trộn của bạn',
  'practice.typed.placeholder': "R U R' U'",
  'practice.typed.empty': "Hãy nhập chuỗi xáo trộn trước, ví dụ R U R' U'.",
  'practice.typed.moves.one': '{n} nước xoay. Gõ chữ thường cũng được.',
  'practice.typed.moves.many': '{n} nước xoay. Gõ chữ thường cũng được.',
  'practice.twisted.intro': "Bạn tự xoay khối nhé: kéo một mặt, hoặc gõ các chữ như R U F (thêm ' để xoay ngược chiều kim đồng hồ, thêm 2 để xoay nửa vòng).",
  'practice.twisted.reset': 'Đặt lại về khối đã giải',
  'practice.solve': 'Giải khối này',
  'practice.error.title': 'Khối này không thể giải bằng cách xoay các mặt',
  'practice.error.body': 'Khối Rubik thật chỉ có những vị trí tạo ra được bằng cách xoay. Bạn thử một chuỗi xáo trộn mới nhé.',
  'practice.journey.body': 'Phần Luyện tập giải bằng các chặng bạn đã học, mà bạn chưa hoàn thành chặng nào. Bạn học chữ thập trắng (white cross) trên lộ trình trước nhé, rồi quay lại đây mình cùng giải khối này.',
  'practice.journey.start': 'Bắt đầu lộ trình',
  'practice.alreadySolved': 'Khối này đã được giải rồi. Bạn xáo trộn nó trước, rồi nhờ mình hướng dẫn nhé.',
  'practice.cannotStart': 'Các chặng bạn đã học chưa thể bắt đầu trên khối này: mỗi chặng đều dựa vào chặng trước nó.',
  'practice.nextUp': 'Tiếp theo: {title}',
  'practice.walkthrough.label': 'Hướng dẫn giải',
  'practice.walkthrough.title': 'Hướng dẫn giải của bạn',
  'practice.playback.label': 'Phát lại',
  'practice.playback.play': 'Phát',
  'practice.playback.pause': 'Tạm dừng',
  'practice.playback.step': 'Từng bước',
  'practice.playback.speed': 'Tốc độ',
  'practice.playback.restart': 'Làm lại từ đầu',
  'practice.playback.change': 'Đổi khối khác',
  'practice.status.solved': 'Xong rồi! Mọi nước xoay đều đến từ các chặng bạn đã học.',
  'practice.status.partial': 'Đến đây là hết các chặng bạn đã học rồi. Bạn làm tốt lắm!',
  'practice.status.playing': 'Đang phát…',
  'practice.status.paused': 'Đã tạm dừng. Bấm Phát để xem tiếp, hoặc Từng bước để sang mục tiêu kế tiếp.',
  'practice.status.ready': 'Bấm Phát để xem, hoặc xem từng mục tiêu một bằng Từng bước.',
  'practice.status.readyReduced': 'Bấm Phát để nhảy tới cuối, hoặc xem từng mục tiêu một bằng Từng bước.',
  'practice.moves.label': 'Các nước xoay',
  'practice.alreadyDone': 'Đã xong sẵn rồi: mục tiêu này không cần xoay gì thêm.',
  'practice.review': 'Xem lại chặng này',
  'status.done': 'Xong',
  'status.here': 'Bạn đang ở đây',
  'status.inProgress': 'Đang học',
  'status.locked': 'Đã khóa',
  'home.eyebrow': 'Phương pháp cho người mới · 3x3',
  'home.tagline': 'Học giải khối Rubik, từng bước nhỏ một.',
  'home.start': 'Học giải 3x3',
  'home.continue': 'Tiếp tục',
  'home.stageLabel': 'Chặng {n} · {title}',
  'home.allDone': 'Đã xong cả {n} chặng',
  'home.practice': 'Luyện tập',
  'home.pick': 'Chọn loại khối',
  'home.soon': 'sắp có',
  'home.path.toybox': 'Lộ trình của bạn',
  'home.path.night': 'Các chặng của bạn',
  'home.progress': 'Đã xong {done}/{total} chặng',
  'home.stagesDone': 'Số chặng đã xong',
  'path.title': 'Lộ trình học của bạn',
  'path.algorithms.none': 'Không cần nhớ thuật toán nào',
  'path.algorithms.one': '1 thuật toán',
  'path.algorithms.many': '{n} thuật toán',
  'library.title': 'Thư viện thuật toán',
  'library.goal': 'Mọi thuật toán (algorithm) bạn đã học, sẵn sàng để xem lại. Các thuật toán còn lại sẽ mở khi bạn xong chặng của chúng.',
  'library.list': 'Thuật toán',
  'library.learned': 'Đã học',
  'library.unlockAt': 'Mở khóa ở chặng: {title}',
  'library.moves': 'Các nước xoay của {name}',
  'library.play': 'Phát',
  'library.playLabel': 'Phát {name}',
  'library.seeLesson': 'Xem trong bài học',
  'library.seeLessonLabel': 'Xem trong bài học: {name}',
  'solver.goal.cross': 'Làm chữ thập trắng (white cross) ở mặt dưới',
  'solver.goal.first-layer': 'Hoàn thành tầng thứ nhất bằng cách đưa bốn viên góc trắng vào đúng chỗ',
  'solver.goal.second-layer': 'Hoàn thành tầng giữa bằng cách đưa bốn viên cạnh không có màu vàng vào đúng chỗ',
  'solver.goal.yellow-cross': 'Làm chữ thập vàng (yellow cross) ở mặt trên',
  'solver.goal.orient-corners': 'Xoay đúng hướng các góc cuối để cả mặt trên thành màu vàng',
  'solver.goal.permute-corners': 'Đưa các góc và cạnh ở tầng trên về đúng chỗ để hoàn thành khối',
  'solver.note.cross':
    'Đưa từng viên cạnh trắng xuống sao cho ô trắng hướng xuống dưới và ô còn lại cùng màu với viên tâm bên cạnh. ' +
    'Làm từng viên một, đừng làm hỏng những viên bạn đã xếp xong.',
  'solver.note.cross.done':
    'Đưa từng viên cạnh trắng xuống sao cho ô trắng hướng xuống dưới và ô còn lại cùng màu với viên tâm bên cạnh. ' +
    'Làm từng viên một, đừng làm hỏng những viên bạn đã xếp xong. Chữ thập đã xong rồi, nên không cần xoay gì cả.',
  'solver.note.first-layer':
    'Xoay tầng trên để mỗi viên góc trắng nằm ngay phía trên chỗ của nó (giữa hai viên tâm cùng màu), ' +
    "rồi lặp lại right-hook (R U R' U') cho đến khi viên góc rơi vào chỗ với mặt trắng hướng xuống.",
  'solver.note.first-layer.done':
    'Xoay tầng trên để mỗi viên góc trắng nằm ngay phía trên chỗ của nó (giữa hai viên tâm cùng màu), ' +
    "rồi lặp lại right-hook (R U R' U') cho đến khi viên góc rơi vào chỗ với mặt trắng hướng xuống. Tầng thứ nhất đã xong rồi, nên không cần xoay gì cả.",
  'solver.note.second-layer':
    'Xoay tầng trên cho đến khi một viên cạnh trùng màu với viên tâm bên dưới, rồi dùng right insert ' +
    "(U R U' R' U' F' U F) nếu nó thuộc chỗ bên phải, hoặc left insert (U' L' U L U F U' F') " +
    'nếu nó thuộc chỗ bên trái. Nếu một viên cạnh đang kẹt sai chỗ ở tầng giữa, hãy ' +
    'dùng một insert để đẩy nó lên tầng trên trước, rồi đặt lại.',
  'solver.note.second-layer.done':
    'Xoay tầng trên cho đến khi một viên cạnh trùng màu với viên tâm bên dưới, rồi dùng right insert ' +
    "(U R U' R' U' F' U F) nếu nó thuộc chỗ bên phải, hoặc left insert (U' L' U L U F U' F') " +
    'nếu nó thuộc chỗ bên trái. Nếu một viên cạnh đang kẹt sai chỗ ở tầng giữa, hãy ' +
    'dùng một insert để đẩy nó lên tầng trên trước, rồi đặt lại. Tầng giữa đã xong rồi, nên không cần xoay gì cả.',
  'solver.note.yellow-cross':
    "Nhìn các ô cạnh màu vàng ở mặt trên rồi dùng F R U R' U' F'. Nếu chỉ có một chấm vàng, bạn dùng thuật toán một lần để thành chữ L hoặc đường thẳng. " +
    'Cầm khối sao cho chữ L có hai cạnh vàng chỉ về phía sau và bên trái, hoặc đường thẳng nằm ngang từ trái sang phải, rồi làm thuật toán lần nữa. ' +
    'Đường thẳng thành chữ thập ngay; chữ L sẽ thành đường thẳng trước.',
  'solver.note.yellow-cross.done':
    "Nhìn các ô cạnh màu vàng ở mặt trên rồi dùng F R U R' U' F'. Nếu chỉ có một chấm vàng, bạn dùng thuật toán một lần để thành chữ L hoặc đường thẳng. " +
    'Cầm khối sao cho chữ L có hai cạnh vàng chỉ về phía sau và bên trái, hoặc đường thẳng nằm ngang từ trái sang phải, rồi làm thuật toán lần nữa. ' +
    'Đường thẳng thành chữ thập ngay; chữ L sẽ thành đường thẳng trước. Chữ thập vàng đã có sẵn, nên không cần xoay gì cả.',
  'solver.note.orient-corners':
    'Đếm xem có bao nhiêu viên góc ở tầng trên đã có mặt vàng hướng lên. Nếu có đúng một viên, chỉ cần một thuật toán nữa là xong: ' +
    "cầm khối sao cho viên đó nằm ở góc trước bên trái rồi làm Sune (R U R' U R U2 R'), hoặc cho nó nằm ở góc trước bên phải rồi làm " +
    "Sune đối xứng (L' U' L U' L' U2 L); một trong hai cách sẽ hoàn thành mặt trên. Nếu không có viên nào hoặc có hai viên, hãy làm Sune hoặc " +
    'Sune đối xứng trước để chỉ còn đúng một viên, rồi làm tiếp.',
  'solver.note.orient-corners.done':
    'Đếm xem có bao nhiêu viên góc ở tầng trên đã có mặt vàng hướng lên. Nếu có đúng một viên, chỉ cần một thuật toán nữa là xong: ' +
    "cầm khối sao cho viên đó nằm ở góc trước bên trái rồi làm Sune (R U R' U R U2 R'), hoặc cho nó nằm ở góc trước bên phải rồi làm " +
    "Sune đối xứng (L' U' L U' L' U2 L); một trong hai cách sẽ hoàn thành mặt trên. Nếu không có viên nào hoặc có hai viên, hãy làm Sune hoặc " +
    'Sune đối xứng trước để chỉ còn đúng một viên, rồi làm tiếp. Mặt trên đã vàng hết rồi, nên không cần xoay gì cả.',
  'solver.note.permute-corners':
    'Mặt trên đã vàng hết; giờ mỗi viên ở tầng trên cần về đúng chỗ giữa hai màu bên cạnh của nó. ' +
    "Đổi chỗ ba viên góc theo vòng bằng corner-cycle. Ở đây ta làm R' F R' B2 R F' R' B2 R2, vì " +
    "cách U R U' L' U R' U' L cũng làm xoay các viên góc nó di chuyển và sẽ phá mất mặt trên màu vàng. " +
    "Đổi chỗ các viên cạnh trước, phải và trái theo vòng bằng Sune, U, Sune đối xứng, rồi U'. " +
    'Lặp lại nếu cần, sau đó xoay tầng trên để mọi thứ thẳng hàng.',
  'solver.note.permute-corners.done':
    'Mặt trên đã vàng hết; giờ mỗi viên ở tầng trên cần về đúng chỗ giữa hai màu bên cạnh của nó. ' +
    "Đổi chỗ ba viên góc theo vòng bằng corner-cycle. Ở đây ta làm R' F R' B2 R F' R' B2 R2, vì " +
    "cách U R U' L' U R' U' L cũng làm xoay các viên góc nó di chuyển và sẽ phá mất mặt trên màu vàng. " +
    "Đổi chỗ các viên cạnh trước, phải và trái theo vòng bằng Sune, U, Sune đối xứng, rồi U'. " +
    'Lặp lại nếu cần, sau đó xoay tầng trên để mọi thứ thẳng hàng. Khối đã được giải rồi, nên không cần xoay gì cả.',
  'celebration.cross': 'Bạn đã có thể làm chữ thập trắng — cố lên nào!',
  'celebration.first-layer': 'Bạn đã có thể giải xong cả tầng thứ nhất — cố lên nào!',
  'celebration.second-layer': 'Bạn đã có thể giải xong hai tầng đầu — cố lên nào!',
  'celebration.yellow-cross': 'Bạn đã có thể giải xong hai tầng đầu và làm chữ thập vàng — cố lên nào!',
  'celebration.orient-corners': 'Bạn đã có thể giải xong hai tầng đầu và làm cả mặt trên thành màu vàng — cố lên nào!',
  'lesson.notFound.title': 'Không tìm thấy chặng này',
  'lesson.notFound.body': 'Mình không tìm thấy chặng này. Có thể nó đã được đổi tên.',
  'lesson.notFound.back': 'Về lộ trình',
  'lesson.completed': 'đã xong',
  'lesson.trail.label': 'Tiến độ các chặng',
  'lesson.trail.done': 'Chặng {n}, đã xong',
  'lesson.trail.locked': 'Chặng {n}, đã khóa',
  'lesson.eyebrow': 'Chặng {stage} · Bài {n}/{count}',
  'lesson.goal': 'Mục tiêu',
  'lesson.lockedNotice': 'Chặng này xây trên chặng trước. Bạn cứ xem thử, nhưng mình khuyên bạn nên hoàn thành chặng trước đã.',
  'lesson.empty': 'Chặng này chưa có bài học nào.',
  'lesson.nav.label': 'Các bài học',
  'lesson.prev': 'Bài trước',
  'lesson.backToPath': 'Về lộ trình',
  'lesson.gotItBackToPath': 'Đã hiểu, về lộ trình',
  'lesson.next': 'Bài tiếp theo',
  'lesson.nextTitled': 'Bài tiếp theo: {title}',
  'lesson.gotItNext': 'Đã hiểu, bài tiếp theo',
  'lesson.gotItNextTitled': 'Đã hiểu, bài tiếp theo: {title}',
  'lesson.moveOf': 'Bước {n}/{total}',
  'lesson.moveCount': '{n} nước xoay',
  'lesson.movesLabel': 'Các nước xoay của {name}',
  'lesson.play': 'Xem mẫu',
  'lesson.tryIt': 'Tự thử',
  'tryit.title': 'Đến lượt bạn',
  'tryit.intro': "Khối của bạn đã được giải và sẵn sàng. Bạn tự làm {notation} nhé: gõ các chữ cái (thêm ' để xoay ngược chiều kim đồng hồ, hoặc 2 để xoay nửa vòng) hoặc kéo một mặt. Chuỗi nào cho ra cùng vị trí cuối cũng được tính.",
  'tryit.check': 'Kiểm tra',
  'tryit.reset': 'Đặt lại khối',
  'tryit.checking': 'Đang kiểm tra khối của bạn...',
  'tryit.success': 'Bạn làm được rồi! Đúng là những gì {name} làm. Bài học hoàn thành.',
  'tryit.retry': 'Chưa đúng lắm. Bạn so khối của mình với các nước xoay ở trên, bấm Đặt lại khối rồi thử lại nhé. Lần thử nào cũng giúp bạn học thêm.',
  'tryit.noMoves': 'Khối của bạn vẫn đang ở trạng thái đã giải. Hãy xoay trước, rồi mới kiểm tra nhé.',
  'face.U': 'mặt trên (U – Up)',
  'face.D': 'mặt dưới (D – Down)',
  'face.L': 'mặt trái (L – Left)',
  'face.R': 'mặt phải (R – Right)',
  'face.F': 'mặt trước (F – Front)',
  'face.B': 'mặt sau (B – Back)',
  'dir.cw': 'theo chiều kim đồng hồ',
  'dir.ccw': 'ngược chiều kim đồng hồ',
  'dir.half': 'nửa vòng',
  'face.short.U': 'Mặt trên',
  'face.short.D': 'Mặt dưới',
  'face.short.L': 'Mặt trái',
  'face.short.R': 'Mặt phải',
  'face.short.F': 'Mặt trước',
  'face.short.B': 'Mặt sau',
  'dir.short.cw': 'cùng chiều kim',
  'dir.short.ccw': 'ngược chiều kim',
  'dir.short.half': 'nửa vòng',
  'caption.long': 'Xoay {face} {dir}',
  'caption.short': '{face} · {dir}',
  'hint.label': 'Gợi ý',
  'hint.dismiss': 'Đóng gợi ý',
  'hint.gotIt': 'Đã hiểu',
  'hint.middleLayer': 'Mình chưa xoay được tầng giữa — ở đây chỉ dùng các nước xoay mặt (U D L R F B). Bạn thử xoay một mặt ngoài nhé.',
}
