/**
 * So hai câu để tìm dấu hiệu nghĩa bị đổi. Chỉ so chữ, không hiểu nghĩa:
 * có cảnh báo thì đọc lại, không có cảnh báo cũng chưa phải là đúng.
 */

const CITE = /\([^()]*?(?:19|20)\d{2}[a-z]?[^()]*\)|\[\d{1,3}[^\]]*\]/g;
/** Như CITE, nhưng dạng kể "Bowlby (1969)" thì lấy cả tên đứng trước. */
const CITE_NAMED = /\p{Lu}[\p{L}'’-]*\s+\((?:19|20)\d{2}[a-z]?\)|\([^()]*?(?:19|20)\d{2}[a-z]?[^()]*\)|\[\d{1,3}[^\]]*\]/gu;
const flat = (s) => ` ${s.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
const hits = (s, words) => {
  const found = words.filter((w) => s.includes(` ${w} `));
  return found.filter((w) => !found.some((x) => x !== w && ` ${x} `.includes(` ${w} `))); // "gây ra" thì bỏ "gây"
};

const HEDGE = ["có thể", "có lẽ", "dường như", "có xu hướng", "phần nào", "có khả năng", "gợi ý", "bước đầu", "may", "might", "could", "suggest", "suggests", "appear", "appears", "tend", "tends", "likely"];
const STRONG = ["chứng minh", "khẳng định", "chắc chắn", "luôn", "luôn luôn", "hoàn toàn", "tất cả", "mọi", "duy nhất", "prove", "proves", "always", "all"];
const CAUSE = ["gây ra", "gây", "dẫn đến", "dẫn tới", "khiến", "làm giảm", "làm tăng", "quyết định", "cause", "causes", "caused", "leads to", "led to", "results in"];
const LINK = ["liên quan", "tương quan", "mối liên hệ", "associated", "association", "correlated", "correlation", "correlates", "related", "relationship", "linked"];
const NOT = ["không", "chưa", "chẳng", "not", "no", "never", "neither", "without"];
const NOT_FALSE = / không (chỉ|những|gian|khí|kể) /g;
const UP = ["tăng", "cao hơn", "nhiều hơn", "cùng chiều", "thuận", "higher", "increase", "increased", "increases", "greater", "more", "positive", "positively"];
const DOWN = ["giảm", "thấp hơn", "ít hơn", "ngược chiều", "nghịch", "lower", "decrease", "decreased", "decreases", "reduced", "less", "fewer", "negative", "negatively"];

const negations = (s) => hits(s.replace(NOT_FALSE, " "), NOT).length > 0;

/** "10.000" có thể là mười nghìn hoặc mười: giữ cả hai cách đọc, chỉ cần một cách khớp. */
function numbers(text) {
  const out = [];
  for (const m of text.replace(CITE, " ").matchAll(/(?<![\p{L}\d.,)%])([-−–]?)(\d+(?:[.,]\d+)*|[.,]\d+)(?![\p{L}])/gu)) {
    const [raw, minus, digits] = m;
    const values = [Number(digits.replace(/,/g, ".").replace(/\.(?=.*\.)/g, ""))];
    if (/^\d{1,3}([.,]\d{3})+$/.test(digits)) values.push(Number(digits.replace(/[.,]/g, "")));
    out.push({ raw, values: minus ? values.map((v) => -v) : values });
  }
  return out;
}
const missingNumbers = (from, to) => {
  const have = numbers(to).flatMap((n) => n.values);
  return [...new Set(numbers(from).filter((n) => !n.values.some((v) => have.includes(v))).map((n) => n.raw))];
};
const comparisons = (s) => (s.match(/[<>≤≥]/g) ?? []).join(" ");
const cites = (s) => new Map((s.match(CITE_NAMED) ?? []).map((c) => [flat(c), c]));

/** Cảnh báo cho một thay đổi trước → sau. */
export function changeWarnings(before, after) {
  const [a, b] = [flat(before), flat(after)];
  const out = [];
  const lost = missingNumbers(before, after);
  const added = missingNumbers(after, before);
  if (!before.trim()) {
    if (added.length && !cites(after).size) out.push(`Câu thêm có số liệu (${added.join(", ")}) nhưng không kèm trích dẫn`);
    if (hits(b, STRONG).length) out.push(`Câu thêm dùng từ mạnh: ${hits(b, STRONG).join(", ")}`);
    return out;
  }
  if (lost.length || added.length) out.push(`Số liệu đổi: ${lost.join(", ") || "(không có)"} → ${added.join(", ") || "(bỏ)"}`);
  const [ca, cb] = [cites(before), cites(after)];
  const gone = [...ca].filter(([key]) => !cb.has(key)).map(([, raw]) => raw);
  if (gone.length) out.push(`Mất trích dẫn: ${gone.join("; ")}`);
  if (!after.trim()) return out;
  const fresh = [...cb].filter(([key]) => !ca.has(key)).map(([, raw]) => raw);
  if (fresh.length) out.push(`Thêm trích dẫn: ${fresh.join("; ")}. Nguồn này đã kiểm cho đúng ý này chưa?`);
  if (comparisons(before) !== comparisons(after)) out.push(`Dấu so sánh đổi: ${comparisons(before) || "(không có)"} → ${comparisons(after) || "(bỏ)"}`);
  if (negations(a) !== negations(b)) out.push(negations(a) ? "Câu cũ có ý phủ định, câu mới thì không" : "Câu mới thêm ý phủ định");
  const [ha, hb] = [hits(a, HEDGE), hits(b, HEDGE)];
  if (ha.length && !hb.length) out.push(`Mất từ dè dặt: ${ha.join(", ")}`);
  const strong = hits(b, [...STRONG, ...CAUSE]).filter((w) => !a.includes(` ${w} `));
  if (strong.length) out.push(`Câu mới khẳng định mạnh hơn: ${strong.join(", ")}`);
  const softer = [...hits(a, [...STRONG, ...CAUSE]).filter((w) => !b.includes(` ${w} `)).map((w) => `bỏ “${w}”`), ...(ha.length ? [] : hb.map((w) => `thêm “${w}”`))];
  if (softer.length && !strong.length) out.push(`Câu mới nói nhẹ hơn (${softer.join(", ")}). Có chủ ý thì ghi trong lý do`);
  const flip = direction(a) && direction(b) && direction(a) !== direction(b);
  if (flip) out.push("Chiều tăng/giảm bị đảo");
  return out;
}

const direction = (s) => {
  const [u, d] = [hits(s, UP).length > 0, hits(s, DOWN).length > 0];
  return u === d ? null : u ? "up" : "down";
};

/** "làm trẻ hết ăn vạ", "làm điểm tăng": nhân quả không có từ nối quen thuộc. */
const MAKES = / làm (?:\p{L}+ ){0,3}?(?:hết|mất|giảm|tăng|nặng|nhẹ|tốt|xấu|kém) /u;
const GONE = ["hết", "chấm dứt", "biến mất", "không còn"];
const GONE_SOURCE = [...GONE, "stop", "stopped", "ceased", "disappeared", "eliminated"];

/** Cảnh báo khi câu trong bài đi xa hơn câu gốc của nguồn. */
export function claimWarnings(claim, quote) {
  if (!quote.trim()) return [];
  const [c, q] = [flat(claim.replace(CITE, " ")), flat(quote)];
  const out = [];
  const lost = missingNumbers(claim, quote);
  if (lost.length) out.push(`Số trong bài không có trong câu gốc: ${lost.join(", ")}`);
  const cause = hits(c, CAUSE).length ? hits(c, CAUSE) : (c.match(MAKES) ?? []).slice(0, 1).map((w) => w.trim());
  if (cause.length && !hits(q, CAUSE).length)
    out.push(`Bài viết nhân quả (${cause.join(", ")})${hits(q, LINK).length ? ", câu gốc chỉ nói có liên quan" : ", câu gốc không có từ nhân quả"}`);
  if (hits(c, STRONG).length && !hits(q, STRONG).length) out.push(`Bài dùng từ tuyệt đối, câu gốc thì không: ${hits(c, STRONG).join(", ")}`);
  if (hits(c, GONE).length && !hits(q, GONE_SOURCE).length) out.push(`Bài nói là hết hẳn (${hits(c, GONE).join(", ")}), câu gốc thì không`);
  if (negations(c) !== negations(q)) out.push("Bài và câu gốc khác nhau về ý phủ định");
  const [dc, dq] = [direction(c), direction(q)];
  if (dc && dq && dc !== dq) out.push("Bài và câu gốc khác chiều tăng/giảm");
  if (hits(q, HEDGE).length && !hits(c, HEDGE).length) out.push(`Câu gốc dè dặt (${hits(q, HEDGE).join(", ")}), bài thì không`);
  return out;
}
