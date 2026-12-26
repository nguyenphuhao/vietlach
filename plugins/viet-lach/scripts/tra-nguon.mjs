// Tra một nguồn trong OpenAlex, Crossref, DataCite. Chỉ gửi đi DOI, tên bài, tên tác giả, năm.
const OA = "https://api.openalex.org/works";
const CR = "https://api.crossref.org/works";
const DC = "https://api.datacite.org/dois";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const plain = (s) => String(s ?? "").normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase().replace(/<[^>]+>/g, " ").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const words = (s) => plain(String(s ?? "").replace(/^\s*(RETRACTED|WITHDRAWN)( ARTICLE)?\s*:/i, "")).split(" ").filter(Boolean);

export function sameTitle(a, b) {
  const [x, y] = [words(a), words(b)].sort((p, q) => p.length - q.length);
  if (!x.length) return false;
  const common = x.filter((w) => y.includes(w)).length;
  return common / y.length >= 0.8 || (x.length >= 4 && common === x.length); // tên thiếu phụ đề
}
const sameAuthor = (typed, record) => {
  const t = words(typed);
  return record.some((name) => words(name).some((w) => w.length > 1 && t.includes(w)));
};

/** Trả JSON; null nếu máy chủ nói rõ là không có; ném lỗi nếu không tra được. */
async function get(url, fetcher) {
  let why = "";
  for (let i = 0; i < 3; i++) {
    if (i) await wait(1200 * i);
    try {
      const r = await fetcher(url, { signal: AbortSignal.timeout(15_000) });
      if (r.status === 404) return null;
      if (r.ok) return await r.json();
      why = `HTTP ${r.status}`;
    } catch (e) { why = e.message; }
  }
  throw new Error(why);
}

const fromOA = (w) => ({ where: "OpenAlex", doi: (w.doi ?? "").replace("https://doi.org/", ""), title: w.title, authors: (w.authorships ?? []).slice(0, 3).map((a) => a.author?.display_name), year: w.publication_year, retracted: w.is_retracted === true });
const fromCR = (m) => ({
  where: "Crossref", doi: m.DOI, title: m.title?.[0], authors: (m.author ?? []).slice(0, 3).map((a) => a.family ?? a.name), year: m.issued?.["date-parts"]?.[0]?.[0],
  // Crossref chỉ khẳng định được là có bị rút; không thấy ghi thì chưa kết luận
  retracted: (m["updated-by"] ?? []).some((u) => /retract|withdraw/i.test(u.type)) || undefined,
});
const fromDC = (d) => ({ where: "DataCite", doi: d.attributes.doi, title: d.attributes.titles?.[0]?.title, authors: (d.attributes.creators ?? []).slice(0, 3).map((c) => c.familyName ?? c.name), year: d.attributes.publicationYear });

const SELECT = "select=doi,title,authorships,publication_year,is_retracted";
async function byDoi(doi, fetcher) {
  const e = encodeURIComponent(doi);
  const errors = [];
  for (const [url, map] of [[`${OA}/doi:${e}?${SELECT}`, fromOA], [`${CR}/${e}`, (j) => fromCR(j.message)], [`${DC}/${e}`, (j) => fromDC(j.data)]]) {
    try {
      const j = await get(url, fetcher);
      if (j) return { record: map(j), errors };
    } catch (x) { errors.push(`${new URL(url).hostname}: ${x.message}`); }
  }
  return { errors };
}
async function byTitle(s, fetcher) {
  const q = encodeURIComponent(`${s.title} ${s.authors}`.slice(0, 300));
  const errors = [];
  const year = Number(/\d{4}/.exec(s.year)?.[0]);
  let other; // cùng tên, cùng tác giả nhưng khác năm: thường là bản đăng lại
  for (const [url, map] of [
    [`${CR}?rows=5&query.bibliographic=${q}`, (j) => j.message.items.map(fromCR)],
    // OpenAlex mặc định giấu bài đã bị rút khỏi kết quả tìm kiếm
    [`${OA}?per_page=5&include_pulled=true&${SELECT}&search=${encodeURIComponent(s.title.replace(/[?*":()|,]/g, " ").slice(0, 200))}`, (j) => j.results.map(fromOA)],
  ]) {
    try {
      const j = await get(url, fetcher);
      const same = j ? map(j).filter((r) => sameTitle(s.title, r.title) && sameAuthor(s.authors, r.authors)) : [];
      const hit = same.find((r) => !year || !r.year || Math.abs(r.year - year) <= 1);
      if (hit) return { record: hit, errors };
      other ??= same[0];
    } catch (x) { errors.push(`${new URL(url).hostname}: ${x.message}`); }
  }
  return { record: errors.length ? undefined : other, errors };
}

/** status: khop | lech | khong_thay | chua_ro; retracted: co | khong | chua_ro */
export async function traNguon(s, fetcher = fetch) {
  const doi = s.doi.replace(/^(https?:\/\/(dx\.)?doi\.org\/|doi:\s*)/i, "").trim();
  let { record: r, errors } = doi ? await byDoi(doi, fetcher) : await byTitle(s, fetcher);
  if (!r)
    return errors.length
      ? { status: "chua_ro", retracted: "chua_ro", doi, note: `Chưa tra được (${errors.join("; ")}). Thử lại sau.` }
      : { status: "khong_thay", retracted: "chua_ro", doi, note: doi ? "DOI này không có trong OpenAlex, Crossref, DataCite. Kiểm lại DOI." : "Không thấy trong OpenAlex, Crossref. Nhiều bài tiếng Việt và sách không có ở đó: mở trang gốc để xác nhận." };

  if (r.retracted === undefined && r.doi) {
    const oa = await get(`${OA}/doi:${encodeURIComponent(r.doi)}?${SELECT}`, fetcher).catch(() => null);
    if (oa) r = { ...r, retracted: fromOA(oa).retracted };
  }
  const diff = [];
  if (!sameTitle(s.title, r.title)) diff.push(`tên bài là “${r.title}”`);
  if (r.authors.length && !sameAuthor(s.authors, r.authors)) diff.push(`tác giả là ${r.authors.join(", ")}`);
  const year = Number(/\d{4}/.exec(s.year)?.[0]);
  if (r.year && year && Math.abs(r.year - year) > 1) diff.push(`năm là ${r.year}`);
  const offByOne = r.year && year && Math.abs(r.year - year) === 1;
  return {
    status: diff.length ? "lech" : "khop",
    retracted: r.retracted === undefined ? "chua_ro" : r.retracted ? "co" : "khong",
    doi: r.doi ?? "",
    note: diff.length ? `Theo ${r.where}, ${diff.join("; ")}` : `Có trong ${r.where}${offByOne ? `, năm ghi ${r.year}: có thể là bản online và bản in` : ""}`,
  };
}
