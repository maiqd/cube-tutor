import type { CurriculumText } from '../types'

/** Vietnamese curriculum text. Follows docs/superpowers/specs/vi-glossary.md. */
export const beginnerVi: CurriculumText = {
  stages: {
    "notation": { title: "Làm quen với Rubik", goal: "Cầm khối Rubik đúng chuẩn và biết cách đọc ký hiệu xoay (notation)." },
    "cross": { title: "Chữ thập trắng", goal: "Tạo chữ thập trắng (white cross) ở mặt dưới, đồng thời khớp màu các cạnh với tâm mặt bên." },
    "first-layer": { title: "Góc tầng một", goal: "Đưa 4 viên góc trắng về đúng vị trí để hoàn thành tầng thứ nhất (first layer)." },
    "second-layer": { title: "Cạnh tầng hai", goal: "Lắp nốt 4 viên cạnh ở tầng giữa để hoàn thành tầng thứ hai (second layer)." },
    "yellow-cross": { title: "Chữ thập vàng", goal: "Tạo hình chữ thập vàng (yellow cross) ở mặt trên." },
    "orient-corners": { title: "Xoay góc tầng cuối", goal: "Dùng công thức Sune xoay cả 4 viên góc tầng trên sao cho mặt vàng hướng hết lên trên." },
    "permute-corners": { title: "Hoán vị góc cuối", goal: "Đưa các góc và cạnh tầng trên về đúng vị trí (permute corners) để hoàn thành khối Rubik." },
  },
  lessons: {
    "notation-hold": {
      title: "Cách cầm Rubik",
      body: "Hãy cầm khối Rubik sao cho viên tâm (center) màu trắng hướng xuống đáy và tâm màu vàng hướng lên trên. Bạn sẽ giữ nguyên tư thế này trong suốt quá trình giải mà không cần lật ngược khối Rubik. Các viên tâm luôn cố định dù bạn xoay thế nào, nên chúng chính là mốc chuẩn để định hướng màu của mỗi mặt: xanh lá ở trước, xanh dương ở sau, cam bên phải và đỏ bên trái.",
    },
    "notation-moves": {
      title: "Cách đọc ký hiệu xoay",
      body: "Mỗi chữ cái đại diện cho một mặt của khối Rubik: U là mặt trên (Up), D là mặt dưới (Down), L là mặt trái (Left), R là mặt phải (Right), F là mặt trước (Front) và B là mặt sau (Back). Chữ cái đứng một mình nghĩa là xoay mặt đó 90° theo chiều kim đồng hồ (clockwise) khi nhìn thẳng vào mặt đó. Có thêm dấu ' (đọc là \"phẩy\", tiếng Anh gọi là prime) là xoay ngược chiều kim đồng hồ (counter-clockwise), còn số 2 là xoay nửa vòng 180°. Ví dụ, R U R' nghĩa là: xoay mặt phải theo chiều kim đồng hồ, xoay mặt trên theo chiều kim đồng hồ, rồi trả mặt phải ngược lại. Rất dễ làm quen đúng không nào!",
    },
    "cross-build": {
      title: "Tạo chữ thập trắng",
      body: "Hãy tìm 4 viên cạnh (edge) có màu trắng và đưa chúng xuống mặt đáy để tạo thành hình dấu cộng quanh tâm trắng — gọi là chữ thập trắng (white cross). Lưu ý quan trọng: màu còn lại trên mỗi viên cạnh cũng phải trùng với màu tâm của mặt bên tương ứng (ví dụ viên cạnh trắng – xanh lá phải nằm ngay giữa tâm trắng và tâm xanh lá). Ở bước này chưa cần dùng công thức (algorithm) nào cả: bạn hãy quan sát, suy luận và tự thử xoay. Cứ thoải mái thử nghiệm, mỗi lần xoay sẽ giúp bạn hiểu quy luật di chuyển của khối Rubik hơn! Gợi ý — phương pháp \"hoa cúc\" (Daisy): trước tiên hãy đưa cả 4 viên cạnh trắng lên mặt trên (U) quanh tâm vàng (xoay U trước để chừa chỗ trống, rồi đưa viên cạnh lên 90° từ tầng giữa hoặc 180° từ tầng đáy; nếu mặt trắng hướng ra hông, xoay F, xoay U chừa chỗ, rồi xoay R hoặc L'). Sau đó xoay U để khớp màu bên của từng viên với tâm tương ứng và xoay mặt đó 180° (ví dụ F2) để đưa xuống đáy.",
    },
    "first-layer-right-hook": {
      title: "Công thức Right hook",
      body: "Đưa một viên góc (corner) có màu trắng lên tầng trên, đặt ngay phía trên vị trí mà nó cần vào ở tầng đáy. Sau đó lặp lại tổ hợp 4 bước R U R' U' (Right hook) cho đến khi viên góc vào đúng chỗ với mặt trắng hướng xuống dưới. Tùy hướng ban đầu của viên góc, bạn có thể cần lặp lại 1, 3 hoặc 5 lần — đừng dừng lại giữa chừng nhé! Lúc đang xoay dở, khối Rubik trông có vẻ rối hơn nhưng cứ yên tâm hoàn thành hết cụm R U R' U' theo đúng chu kỳ.",
    },
    "second-layer-right": {
      title: "Đưa viên cạnh sang phải",
      body: "Tìm ở tầng trên một viên cạnh không có màu vàng, rồi xoay mặt trên U sao cho màu mặt trước của viên cạnh trùng với tâm mặt trước. Nếu màu ở mặt trên của viên cạnh trùng với màu tâm bên phải, bạn hãy dùng công thức U R U' R' U' F' U F để đưa viên cạnh đó xuống khe bên phải của tầng giữa (middle layer).",
    },
    "second-layer-left": {
      title: "Đưa viên cạnh sang trái",
      body: "Ngược lại, nếu viên cạnh cần lắp xuống khe bên trái, bạn hãy dùng công thức đối xứng: U' F' U F U R U' R'. Nguyên lý hoàn toàn giống nhau, chỉ đổi chiều thực hiện. Mẹo nhỏ: nếu gặp một viên cạnh đang nằm sai vị trí hoặc bị ngược chiều ngay ở tầng giữa, hãy áp dụng bất kỳ một trong hai công thức một lần để đẩy viên đó lên tầng trên, sau đó đưa vào lại như bình thường.",
    },
    "yellow-cross-cases": {
      title: "Chấm tròn, chữ L và đường thẳng",
      body: "Hãy nhìn các viên cạnh màu vàng ở mặt trên (tạm thời bỏ qua 4 viên góc). Bạn sẽ gặp một trong ba dạng: một chấm lẻ (dot — chỉ có tâm vàng), hình chữ L (hai cạnh vàng kề nhau), hoặc đường thẳng (line — hai cạnh vàng đối diện nhau). Nếu là chữ L, hãy cầm Rubik sao cho chữ L nằm ở góc sau bên trái; nếu là đường thẳng, đặt nó nằm ngang từ trái sang phải, rồi thực hiện công thức F R U R' U' F'. Từ chấm tròn làm một lần sẽ ra chữ L, thêm một lần thành đường thẳng, và làm thêm một lần nữa sẽ hoàn thành chữ thập vàng (yellow cross).",
    },
    "orient-corners-sune": {
      title: "Công thức Sune",
      body: "Sune là một công thức cực kỳ kinh điển của người chơi Rubik: R U R' U R U2 R'. Công thức này giúp lật các viên góc tầng trên để hướng thêm mặt vàng lên trên mà không làm xáo trộn hai tầng đầu đã giải xong. Nếu trên mặt đỉnh đang có đúng 1 viên góc lật vàng, hãy xoay mặt trên U để đưa góc đó về vị trí phía trước bên trái rồi làm Sune. Cứ lặp lại cho đến khi cả 4 góc đều hướng mặt vàng lên trên. Trong lúc xoay, hai tầng dưới sẽ tạm thời tách ra nhưng sẽ tự động khớp lại nguyên vẹn ngay khi bạn kết thúc công thức.",
    },
    "orient-corners-mirror": {
      title: "Công thức Mirror sune",
      body: "Đôi khi thế Rubik trên mặt đỉnh lại đối xứng ngược lại. Bạn hãy xoay mặt trên U đưa viên góc vàng duy nhất về phía trước bên phải, rồi thực hiện Mirror sune (công thức Sune đối xứng): L' U' L U' L' U2 L. Công thức này hoạt động tương tự Sune nhưng thao tác bên tay trái, và cũng giữ nguyên vẹn hai tầng đầu sau khi hoàn tất. Thấy trường hợp nào thuận lợi hơn thì bạn áp dụng công thức đó nhé!",
    },
    "permute-corners-cycle": {
      title: "Hoán vị góc với Corner cycle",
      body: "Khi mặt trên đã phủ kín màu vàng, bước tiếp theo là đưa các viên góc về đúng vị trí khớp màu với các mặt bên. Công thức Corner cycle R' F R' B2 R F' R' B2 R2 sẽ đổi chỗ vòng tròn 3 viên góc tầng trên mà không làm lệch mặt vàng của chúng, đồng thời giữ nguyên vị trí các viên cạnh. Hãy kết hợp xoay mặt trên U để canh vị trí và lặp lại công thức cho đến khi cả 4 góc đều về đúng chỗ.",
    },
    "permute-corners-edges": {
      title: "Đưa các cạnh cuối về đích",
      body: "Bước cuối cùng là sắp xếp nốt các viên cạnh tầng trên về đúng mặt màu của chúng. Thật tuyệt là bạn không cần học thêm công thức mới nào cả: tổ hợp Sune và Mirror sune bạn vừa học vốn có tác dụng hoán vị các cạnh tầng trên khi kết hợp với nhau. Phối hợp chúng cùng Corner cycle và các bước chỉnh mặt U, toàn bộ khối Rubik sẽ khớp màu hoàn chỉnh. Chúc mừng bạn đã nắm trọn phương pháp giải khối Rubik 3x3!",
    },
  },
  algorithms: {
    "right-hook": { name: "Right hook", description: "Lặp lại cụm 4 bước xoay này để đưa viên góc trắng vào đúng vị trí ở tầng đáy." },
    "second-layer-right": { name: "Edge to the right", description: "Đưa viên cạnh từ tầng trên xuống khe bên phải của tầng giữa." },
    "second-layer-left": { name: "Edge to the left", description: "Công thức đối xứng: đưa viên cạnh từ tầng trên xuống khe bên trái của tầng giữa." },
    "yellow-cross": { name: "Yellow cross", description: "Lật các viên cạnh vàng lên mặt trên qua từng trường hợp (chấm tròn, chữ L, đường thẳng)." },
    "sune": { name: "Sune", description: "Xoay lật các viên góc tầng trên để hướng mặt vàng lên đỉnh mà vẫn bảo toàn hai tầng đầu." },
    "sune-mirror": { name: "Mirror sune", description: "Phiên bản tay trái đối xứng của Sune, dùng khi góc vàng nằm ở phía ngược lại." },
    "corner-cycle": { name: "Corner cycle", description: "Đổi chỗ vòng tròn 3 viên góc tầng trên mà không làm lệch mặt vàng, giúp đưa các góc về đúng vị trí." },
  },
}
