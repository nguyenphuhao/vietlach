import assert from "node:assert/strict";
import { test } from "node:test";
import { changeWarnings, claimWarnings } from "../scripts/doi-nghia.mjs";

const has = (list, re) => assert.ok(list.some((w) => re.test(w)), `thiếu ${re}: ${JSON.stringify(list)}`);

test("bắt được khi sửa câu làm đổi nghĩa", () => {
  has(changeWarnings("Mẫu gồm 200 sinh viên.", "Mẫu gồm 214 sinh viên."), /200 → 214/);
  has(changeWarnings("Có tương quan (Lee, 2020).", "Có tương quan."), /Mất trích dẫn: \(Lee, 2020\)/);
  has(changeWarnings("Thiếu ngủ có thể làm giảm tập trung.", "Thiếu ngủ làm giảm tập trung."), /Mất từ dè dặt: có thể/);
  has(changeWarnings("Áp lực có liên quan đến kiệt sức.", "Áp lực gây ra kiệt sức."), /mạnh hơn: gây ra/);
  has(changeWarnings("Kết quả không có ý nghĩa thống kê.", "Kết quả có ý nghĩa thống kê."), /phủ định/);
  has(changeWarnings("Nhóm can thiệp có điểm cao hơn.", "Nhóm can thiệp có điểm thấp hơn."), /đảo/);
  has(changeWarnings("Mất ngủ gây ra điểm thấp ở mọi sinh viên.", "Mất ngủ có liên quan đến điểm thấp ở một nhóm sinh viên."), /nhẹ hơn.*mọi.*gây ra/);
  has(changeWarnings("Thiếu ngủ làm giảm tập trung.", "Thiếu ngủ có thể làm giảm tập trung."), /nhẹ hơn.*có thể/);
  has(changeWarnings("", "Có 45% học sinh thấy mệt."), /không kèm trích dẫn/);
});

test("không báo nhầm khi sửa bình thường", () => {
  for (const [a, b] of [
    ["Vì vậy đề tài tìm hiểu mối liên hệ này.", "Vì vậy, đề tài tìm hiểu mối liên hệ này."],
    ["Có 10.000 học sinh, điểm trung bình 0,5.", "Khảo sát có 10,000 học sinh và điểm trung bình là 0.5."],
    ["Không chỉ học sinh mà phụ huynh cũng lo.", "Cả học sinh và phụ huynh đều lo."],
    ["(Tác giả A, 2021)", "(Tác giả A, 2021)."],
    ["", "Người tham gia được giải thích mục đích nghiên cứu trước khi trả lời."],
    ["đoạn thừa", ""],
  ]) assert.deepEqual(changeWarnings(a, b), [], `${a} → ${b}`);
});

test("bài nói quá câu gốc, kể cả khi câu gốc tiếng Anh", () => {
  const drop = "when mothers reported more consistent discipline, observed child tantrum severity decreased over time";
  has(claimWarnings("Kỷ luật nhất quán làm trẻ hết ăn vạ (Mo, 2023).", drop), /nhân quả \(làm trẻ hết\)/);
  has(claimWarnings("Kỷ luật nhất quán làm trẻ hết ăn vạ (Mo, 2023).", drop), /hết hẳn/);
  assert.deepEqual(claimWarnings("Kỷ luật nhất quán đi cùng mức ăn vạ giảm dần (Mo, 2023).", drop), []);
  has(claimWarnings("Kỳ vọng của cha mẹ gây ra kiệt sức (Lee, 2020).", "Parental expectations were associated with burnout."), /nhân quả.*liên quan/);
  has(claimWarnings("Có 45% học sinh kiệt sức.", "In total, 35% of students reported burnout."), /45/);
  has(claimWarnings("Kỳ vọng cao làm tăng kiệt sức.", "Higher support reduced burnout. "), /nhân quả/);
  has(claimWarnings("Hai yếu tố có liên quan.", "The two factors were not related."), /phủ định/);
  has(claimWarnings("Nhóm này có điểm cao hơn.", "This group scored lower."), /chiều/);
  has(claimWarnings("Học sinh luôn mệt.", "Students reported fatigue."), /tuyệt đối.*luôn/);
  has(claimWarnings("Hỗ trợ giúp học sinh đỡ mệt.", "Support may help students."), /dè dặt/);
  assert.deepEqual(claimWarnings("Kỳ vọng có liên quan đến kiệt sức, r = 0,20 (Lee, 2020).", "Expectations were related to burnout (r = .20)."), []);
  assert.deepEqual(claimWarnings("bất kỳ", ""), []);
});

test("dấu của con số, dấu so sánh và trích dẫn thêm hay đổi", () => {
  has(changeWarnings("Hệ số r = -0,30.", "Hệ số r = 0,30."), /Số liệu đổi: -0,30 → 0,30/);
  has(changeWarnings("Kết quả p > 0,05.", "Kết quả p < 0,05."), /Dấu so sánh đổi/);
  has(changeWarnings("Học sinh ngủ ít.", "Học sinh ngủ ít (Lê, 2021)."), /Thêm trích dẫn: \(Lê, 2021\)/);
  has(changeWarnings("Bowlby (1969) nói vậy.", "Ainsworth (1969) nói vậy."), /Mất trích dẫn: Bowlby \(1969\)/);
  has(claimWarnings("Tương quan r = 0,30.", "The correlation was r = -.30."), /0,30/);
  assert.deepEqual(changeWarnings("Khảo sát năm 2019-2020, r = −0,30.", "Khảo sát năm 2019–2020, r = -0.30."), []);
});
