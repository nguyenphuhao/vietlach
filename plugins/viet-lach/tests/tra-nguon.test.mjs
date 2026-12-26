import assert from "node:assert/strict";
import { test } from "node:test";
import { sameTitle, traNguon } from "../scripts/tra-nguon.mjs";

const src = { doi: "10.1/x", title: "Job burnout", authors: "Maslach, C., Schaufeli, W. B., & Leiter, M. P.", year: "2001" };
const oa = (x = {}) => ({ doi: "https://doi.org/10.1/x", title: "Job Burnout", publication_year: 2001, is_retracted: false, authorships: ["Christina Maslach", "Wilmar B. Schaufeli", "Michael P. Leiter"].map((n) => ({ author: { display_name: n } })), ...x });
/** routes: [[mẫu url, trạng thái, json]] */
const fake = (routes) => async (url) => {
  const r = routes.find(([re]) => re.test(url));
  if (!r) throw new Error("mất mạng");
  return { status: r[1], ok: r[1] < 400, json: async () => r[2] };
};

test("khớp, lệch, bị rút", async () => {
  let r = await traNguon(src, fake([[/openalex/, 200, oa()]]));
  assert.deepEqual([r.status, r.retracted], ["khop", "khong"]);
  r = await traNguon(src, fake([[/openalex/, 200, oa({ title: "Một bài khác hẳn", publication_year: 2015 })]]));
  assert.equal(r.status, "lech"); assert.match(r.note, /Một bài khác hẳn.*2015/);
  r = await traNguon(src, fake([[/openalex/, 200, oa({ title: "RETRACTED: Job Burnout", is_retracted: true })]]));
  assert.deepEqual([r.status, r.retracted], ["khop", "co"]);
});

test("mọi nơi đều nói không có thì mới là không thấy; lỗi mạng là chưa rõ", async () => {
  const none = await traNguon(src, fake([[/./, 404, {}]]));
  assert.equal(none.status, "khong_thay");
  const partial = await traNguon(src, fake([[/openalex/, 404, {}], [/crossref/, 429, {}], [/datacite/, 404, {}]]));
  assert.deepEqual([partial.status, partial.retracted], ["chua_ro", "chua_ro"]);
});

test("Crossref có bài nhưng không nói gì về việc rút: không được ghi là chưa bị rút", async () => {
  const r = await traNguon(src, fake([[/openalex/, 404, {}], [/crossref/, 200, { message: { DOI: "10.1/x", title: ["Job Burnout"], author: [{ family: "Maslach", given: "Christina" }, { family: "Schaufeli", given: "W. B." }, { family: "Leiter" }], issued: { "date-parts": [[2001]] } } }]]));
  assert.deepEqual([r.status, r.retracted], ["khop", "chua_ro"]);
});

test("so tên bài: bỏ dấu, thiếu phụ đề, không nhận nhầm tên ngắn", () => {
  assert.ok(sameTitle("Kiệt sức học tập ở học sinh", "KIET SUC HOC TAP O HOC SINH"));
  assert.ok(sameTitle("Parental expectations and academic burnout", "Parental expectations and academic burnout: A longitudinal study of Chinese adolescents in high school"));
  // chung một cụm từ nhưng là bài khác
  assert.ok(!sameTitle("Kỹ năng huấn luyện cảm xúc", "Các yếu tố liên quan đến kỹ năng huấn luyện cảm xúc của cha mẹ cho trẻ mầm non"));
  assert.ok(!sameTitle("Kỹ năng huấn luyện cảm xúc", "Kỹ năng huấn luyện cảm xúc của giáo viên tiểu học vùng cao"));
  assert.ok(!sameTitle("Job burnout", "Measurement challenges regarding job burnout"));
});

test("tra theo tên: bỏ qua bản đăng lại khác năm, lấy bản đúng năm", async () => {
  const cr = (DOI, y) => ({ DOI, title: ["Job Burnout"], author: [{ family: "Maslach", given: "Christina" }, { family: "Schaufeli", given: "W. B." }, { family: "Leiter" }], issued: { "date-parts": [[y]] } });
  const noDoi = { ...src, doi: "" };
  let r = await traNguon(noDoi, fake([[/crossref/, 200, { message: { items: [cr("10.9/lai", 2025), cr("10.1/x", 2001)] } }], [/openalex.*doi:/, 200, oa()]]));
  assert.deepEqual([r.status, r.doi], ["khop", "10.1/x"]);
  r = await traNguon(noDoi, fake([[/crossref/, 200, { message: { items: [cr("10.9/lai", 2025)] } }], [/openalex.*search=/, 200, { results: [oa()] }]]));
  assert.deepEqual([r.status, r.doi, r.retracted], ["khop", "10.1/x", "khong"]);
});

test("năm online khác năm số báo thì nói ra; DOI chưa đăng ký; sách in lại", async () => {
  const cr = { message: { DOI: "10.1/x", title: ["Job Burnout"], "published-print": { "date-parts": [[2002, 4]] } } };
  let r = await traNguon(src, fake([[/openalex/, 200, oa()], [/crossref/, 200, cr]]));
  assert.equal(r.status, "khop"); assert.match(r.note, /“Job Burnout”.*SỐ BÁO RA NĂM 2002/);
  r = await traNguon({ ...src, year: "2002" }, fake([[/openalex/, 200, oa()], [/crossref/, 200, cr]]));
  assert.doesNotMatch(r.note, /SỐ BÁO|năm ghi/);
  assert.match((await traNguon(src, fake([[/./, 404, {}]]))).note, /chưa đăng ký/);
  r = await traNguon({ ...src, year: "1959" }, fake([[/openalex/, 200, oa({ publication_year: 2017 })]]));
  assert.equal(r.status, "lech"); assert.match(r.note, /in lại/);
});

test("tác giả: trùng họ mà khác tên, hay đồng tác giả thêm vào, là lệch", async () => {
  const title = "Áp lực học tập của học sinh trung học phổ thông";
  const item = (...author) => fake([[/crossref/, 200, { message: { items: [{ DOI: "10.1/v", title: [title], author, issued: { "date-parts": [[2020]] } }] } }], [/openalex.*search=/, 200, { results: [] }], [/openalex/, 404, {}]]);
  const hoa = { family: "Nguyễn", given: "Thị Hoa" };
  const ask = (authors, ...rec) => traNguon({ authors, year: "2020", title, doi: "" }, item(...rec));
  for (const ok of ["Nguyễn Thị Hoa", "Nguyễn, T. H.", "Nguyễn Hoa", "Hoa Nguyen Thi", "Nguyễn"]) assert.equal((await ask(ok, hoa)).status, "khop", ok);
  assert.equal((await ask("Nguyễn Thị Hoa và cộng sự", hoa, { family: "Lê", given: "An" })).status, "khop");
  for (const bad of ["Nguyễn Văn An", "Nguyễn Thị Hoa, Trần Văn Bịa", "Smith, J."]) {
    const r = await ask(bad, hoa);
    assert.equal(r.status, "lech", bad); assert.match(r.note, /tác giả/);
  }
  const r = await traNguon(src, fake([[/openalex/, 200, oa({ authorships: [] })]]));
  assert.match(r.note, /không ghi tác giả/);
});
