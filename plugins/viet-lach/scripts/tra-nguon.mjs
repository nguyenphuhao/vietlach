// Tra một nguồn trong OpenAlex, Crossref, DataCite. Chỉ gửi đi DOI, tên bài, tên tác giả, năm.
const OA = "https://api.openalex.org/works";
const CR = "https://api.crossref.org/works";
const DC = "https://api.datacite.org/dois";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const plain = (s) => String(s ?? "").normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase().replace(/<[^>]+>/g, " ").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const words = (s) => plain(String(s ?? "").replace(/^\s*(RETRACTED|WITHDRAWN)( ARTICLE)?\s*:/i, "")).split(" ").filter(Boolean);

/** Cùng tên khi trùng gần hết chữ, hoặc một bên chỉ thiếu phụ đề. Chung một cụm từ thì chưa phải cùng bài. */
export function sameTitle(a, b) {
  const [short, long] = [a, b].sort((p, q) => words(p).length - words(q).length);
  const [x, y] = [words(short), words(long)];
  if (!x.length) return false;
  if (x.filter((w) => y.includes(w)).length / y.length >= 0.8) return true;
  const main = String(long).replace(/<[^>]+>/g, " ").split(/\s*[:.?!–—]\s+|\s+-\s+/).map(words).find((w) => w.length);
  return x.length >= 4 && x.join(" ") === main.join(" ");
}
/** Tách chuỗi tác giả thành từng người. "Bowlby, J." là một người; "et al.", "cộng sự" thì bỏ. */
export function people(typed) {
  const out = [];
  for (const raw of typed.replace(/\bet al\b\.?|(và |& )?(cộng sự|cs\.)|…|\.{3}/giu, " ").split(/[,;&]|\s(?:và|and)\s/iu)) {
    const w = words(raw);
    if (!w.length) continue;
    const initials = w.every((x) => x.length === 1) || /^\s*\p{Lu}{2,3}\s*$/u.test(raw);
    if (initials && out.length) out.at(-1).push(...w.join(""));
    else out.push(w);
  }
  return out;
}
/** Cùng một người khi có từ chung và không bên nào có tên mà bên kia trái lại; chữ viết tắt khớp với tên đầy đủ. */
function samePerson(person, name) {
  const left = words(name);
  const rest = [];
  let full = 0;
  for (const w of [...person].sort((a, b) => b.length - a.length)) {
    const i = left.includes(w) ? left.indexOf(w) : left.findIndex((x) => (w.length === 1 || x.length === 1) && x[0] === w[0]);
    if (i < 0) { rest.push(w); continue; }
    if (w.length > 1 && left[i].length > 1) full++;
    left.splice(i, 1);
  }
  return full > 0 && !(rest.length && left.length);
}
const strangers = (typed, record) => people(typed).filter((p) => !record.some((name) => samePerson(p, name)));
const sameAuthor = (typed, record) => strangers(typed, record).length < people(typed).length;

/** Năm của số báo theo Crossref, khi khác năm đăng online. undefined: không có bản in; null: chưa tra được. */
async function issueYear(doi, fetcher) {
  try {
    const m = (await get(`${CR}/${encodeURIComponent(doi)}`, fetcher))?.message;
    return (m?.["published-print"] ?? m?.["journal-issue"]?.["published-print"])?.["date-parts"]?.[0]?.[0];
  } catch { return null; }
}

/** Trả JSON; null nếu máy chủ nói rõ là không có; ném lỗi nếu không tra được. */
async function get(url, fetcher) {
  let why = "";
  for (let i = 0; i < 3; i++) {
    if (i && fetcher === fetch) await wait(1200 * i);
    try {
      const r = await fetcher(url, { signal: AbortSignal.timeout(15_000) });
      if (r.status === 404) return null;
      if (r.ok) return await r.json();
      why = `HTTP ${r.status}`;
    } catch (e) { why = e.message; }
  }
  throw new Error(why);
}

const fromOA = (w) => ({ where: "OpenAlex", doi: (w.doi ?? "").replace("https://doi.org/", ""), title: w.title, authors: (w.authorships ?? []).map((a) => a.author?.display_name).filter(Boolean), year: w.publication_year, retracted: w.is_retracted === true });
const fromCR = (m) => ({
  where: "Crossref", doi: m.DOI, title: m.title?.[0], authors: (m.author ?? []).map((a) => a.name ?? [a.given, a.family].filter(Boolean).join(" ")).filter(Boolean), year: m.issued?.["date-parts"]?.[0]?.[0],
  // Crossref chỉ khẳng định được là có bị rút; không thấy ghi thì chưa kết luận
  retracted: (m["updated-by"] ?? []).some((u) => /retract|withdraw/i.test(u.type)) || undefined,
});
const fromDC = (d) => ({ where: "DataCite", doi: d.attributes.doi, title: d.attributes.titles?.[0]?.title, authors: (d.attributes.creators ?? []).map((c) => c.name ?? c.familyName).filter(Boolean), year: d.attributes.publicationYear });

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
  let stranger; // cùng tên, cùng năm nhưng khác tác giả: có thể ghi sai tác giả
  const sameYear = (r) => !year || !r.year || Math.abs(r.year - year) <= 1;
  for (const [url, map] of [
    [`${CR}?rows=5&query.bibliographic=${q}`, (j) => j.message.items.map(fromCR)],
    // OpenAlex mặc định giấu bài đã bị rút khỏi kết quả tìm kiếm
    [`${OA}?per_page=5&include_pulled=true&${SELECT}&search=${encodeURIComponent(s.title.replace(/[?*":()|,]/g, " ").slice(0, 200))}`, (j) => j.results.map(fromOA)],
  ]) {
    try {
      const j = await get(url, fetcher);
      const titled = j ? map(j).filter((r) => sameTitle(s.title, r.title)) : [];
      const same = titled.filter((r) => sameAuthor(s.authors, r.authors));
      const hit = same.find(sameYear);
      if (hit) return { record: hit, errors };
      other ??= same[0];
      if (words(s.title).length >= 4) stranger ??= titled.find((r) => r.authors.length && sameYear(r));
    } catch (x) { errors.push(`${new URL(url).hostname}: ${x.message}`); }
  }
  return { record: errors.length ? undefined : other ?? stranger, errors };
}

/** status: khop | lech | khong_thay | chua_ro; retracted: co | khong | chua_ro */
export async function traNguon(s, fetcher = fetch) {
  const doi = s.doi.replace(/^(https?:\/\/(dx\.)?doi\.org\/|doi:\s*)/i, "").trim();
  let { record: r, errors } = doi ? await byDoi(doi, fetcher) : await byTitle(s, fetcher);
  if (!r)
    return errors.length
      ? { status: "chua_ro", retracted: "chua_ro", doi, note: `Chưa tra được (${errors.join("; ")}). Thử lại sau.` }
      : { status: "khong_thay", retracted: "chua_ro", doi, note: doi ? `DOI này không có trong OpenAlex, Crossref, DataCite: gõ sai, hoặc tạp chí in DOI mà chưa đăng ký. Mở https://doi.org/${doi}; ra lỗi thì dùng link trang bài.` : "Không thấy trong OpenAlex, Crossref. Nhiều bài tiếng Việt và sách không có ở đó: mở trang gốc để xác nhận." };

  if (r.retracted === undefined && r.doi) {
    const oa = await get(`${OA}/doi:${encodeURIComponent(r.doi)}?${SELECT}`, fetcher).catch(() => null);
    if (oa) r = { ...r, retracted: fromOA(oa).retracted };
  }
  const diff = [];
  if (!sameTitle(s.title, r.title)) diff.push(`tên bài là “${r.title}”`);
  const unknown = r.authors.length ? strangers(s.authors, r.authors) : [];
  const names = r.authors.slice(0, 6).join(", ") + (r.authors.length > 6 ? ` và ${r.authors.length - 6} người nữa` : "");
  if (unknown.length) diff.push(`tác giả là ${names} (không thấy: ${unknown.map((p) => p.join(" ")).join("; ")})`);
  const year = Number(/\d{4}/.exec(s.year)?.[0]);
  if (r.year && year && Math.abs(r.year - year) > 1) diff.push(`năm là ${r.year}${r.year > year ? " (tác phẩm cũ thì có thể là bản in lại: ghi theo bản đã đọc, đừng tự đổi năm)" : ""}`);
  const offByOne = r.year && year && Math.abs(r.year - year) === 1;
  const printed = !diff.length && r.doi ? await issueYear(r.doi, fetcher) : undefined;
  const yearNote = printed === null ? ", chưa tra được năm của số báo: xem trang bài" : printed && year && printed !== year ? `, nhưng SỐ BÁO RA NĂM ${printed}: danh mục và trong bài ghi năm này` : offByOne && !printed ? `, năm ghi ${r.year}: có thể là bản online và bản in, xem năm của số báo` : "";
  return {
    status: diff.length ? "lech" : "khop",
    retracted: r.retracted === undefined ? "chua_ro" : r.retracted ? "co" : "khong",
    doi: r.doi ?? "",
    note: diff.length ? `Theo ${r.where}, ${diff.join("; ")}` : `Có trong ${r.where}, tên bài “${r.title}”${yearNote}${r.authors.length ? "" : ". Nơi này không ghi tác giả: mở trang gốc để đối chiếu"}`,
  };
}
