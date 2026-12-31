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
      body: "Giữ cố định mặt vàng ở trên và mặt trắng ở đáy trong suốt quá trình giải — mặt bên nào cũng có thể làm mặt trước (F).",
    },
    "notation-moves": {
      title: "Cách đọc ký hiệu xoay",
      body: "Mỗi chữ cái (U, D, L, R, F, B) đại diện cho một mặt theo đúng hướng bạn đang cầm khối Rubik — ví dụ R U R' xoay mặt phải lên, mặt trên sang trái rồi trả mặt phải xuống.",
    },
    "cross-build": {
      title: "Tạo chữ thập trắng",
      body: "Đưa 4 viên cạnh (edge) màu trắng xuống quanh tâm trắng ở đáy sao cho màu còn lại khớp với tâm mặt bên tương ứng.",
    },
    "first-layer-right-hook": {
      title: "Công thức Right hook",
      body: "Đưa từng viên góc (corner) màu trắng vào khe đáy trước – phải bằng cách lặp lại tổ hợp 4 bước Right hook R U R' U' cho đến khi mặt trắng úp xuống đáy.",
    },
    "second-layer-right": {
      title: "Đưa viên cạnh sang phải",
      body: "Đưa một viên cạnh không có màu vàng từ tầng trên xuống khe giữa trước – phải bằng công thức U R U' R' U' F' U F.",
    },
    "second-layer-left": {
      title: "Đưa viên cạnh sang trái",
      body: "Dùng công thức đối xứng U' F' U F U R U' R' khi viên cạnh tầng trên khớp tâm bên phải và cần lắp sang khe bên trái nó.",
    },
    "yellow-cross-cases": {
      title: "Chấm tròn, chữ L và đường thẳng",
      body: "Lật các viên cạnh vàng lên mặt trên qua từng nấc (Chấm tròn → Chữ L → Đường thẳng → Chữ thập vàng) bằng công thức F R U R' U' F'.",
    },
    "orient-corners-sune": {
      title: "Công thức Sune",
      body: "Xoay xoắn 3 viên góc tầng trên cùng chiều kim bằng Sune R U R' U R U2 R' để phủ kín màu vàng mặt đỉnh mà vẫn bảo toàn hai tầng đầu.",
    },
    "orient-corners-mirror": {
      title: "Công thức Mirror sune",
      body: "Dùng bản đối xứng tay trái Mirror sune L' U' L U' L' U2 L để xoay xoắn 3 viên góc ngược chiều kim chỉ trong một lượt.",
    },
    "permute-corners-cycle": {
      title: "Hoán vị góc với Corner cycle",
      body: "Đổi chỗ vòng tròn 3 viên góc tầng trên về đúng màu mặt bên mà không làm lệch mặt vàng bằng công thức Corner cycle R' F R' B2 R F' R' B2 R2.",
    },
    "permute-corners-edges": {
      title: "Đưa các cạnh cuối về đích",
      body: "Hoàn thành khối Rubik bằng cách ghép Sune và Mirror sune để đổi vòng tròn 3 viên cạnh cuối cùng về đúng chỗ.",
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
