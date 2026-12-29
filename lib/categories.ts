export const CATEGORIES = [
  { id: "food", label: "Ăn uống", color: "var(--c-food)" },
  { id: "market", label: "Chợ, siêu thị", color: "var(--c-market)" },
  { id: "home", label: "Nhà cửa, hoá đơn", color: "var(--c-home)" },
  { id: "kids", label: "Con cái", color: "var(--c-kids)" },
  { id: "transport", label: "Đi lại", color: "var(--c-transport)" },
  { id: "family", label: "Hiếu hỉ, thờ cúng", color: "var(--c-family)" },
  { id: "health", label: "Sức khoẻ", color: "var(--c-health)" },
  { id: "other", label: "Khác", color: "var(--c-other)" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];

// Different spellings of the same purchase, collected under one item for reports.
const ITEMS: Record<CategoryId, Record<string, string[]>> = {
  food: {
    "Cà phê": ["cà phê", "caphe", "cafe", "cà fe", "cf", "coffee", "highlands", "highland", "bạc xỉu"],
    "Trà sữa, nước uống": ["trà sữa", "trà đá", "trà chanh", "trà", "nước mía", "sinh tố", "nước ngọt", "nước uống"],
    "Bánh kẹo, ăn vặt": ["bánh kẹo", "bánh", "kẹo", "ăn vặt", "chè", "kem", "snack"],
    "Ăn sáng": ["ăn sáng", "bánh mì", "xôi", "đồ ăn sáng"],
    "Ăn ngoài": ["ăn", "ăn trưa", "ăn tối", "ăn uống", "phở", "bún", "cơm", "cơm trưa", "lẩu", "nướng", "pizza", "kfc", "nhà hàng", "đồ ăn", "shopeefood", "grabfood"],
    "Bia rượu, nhậu": ["nhậu", "bia", "rượu"],
  },
  market: {
    "Siêu thị": ["bigc", "big c", "winmart", "vinmart", "coopmart", "lotte", "aeon", "siêu thị", "bách hoá xanh"],
    "Đi chợ": ["đi chợ", "chợ", "thức ăn", "thực phẩm"],
    "Rau, đậu": ["đậu", "đậu phụ", "rau", "rau củ"],
    "Thịt, cá, trứng": ["thịt", "cá", "trứng", "tôm", "gà", "sườn"],
    "Gạo, gia vị": ["gạo", "mắm", "nước mắm", "dầu ăn", "gia vị", "mì tôm"],
    "Hoa quả": ["hoa quả", "trái cây"],
    "Sữa": ["sữa", "sữa chua"],
  },
  home: {
    "Tiền điện": ["tiền điện", "điện"],
    "Tiền nước": ["tiền nước"],
    "Điện nước": ["điện nước"],
    "Internet, điện thoại": ["internet", "wifi", "tiền mạng", "điện thoại", "nạp thẻ", "4g", "5g"],
    "Gas": ["gas"],
    "Tiền nhà": ["tiền nhà", "thuê nhà", "chung cư", "phí dịch vụ"],
    "Đồ gia dụng": ["đồ gia dụng", "đồ dùng", "bột giặt", "nước giặt", "nước rửa bát", "giấy vệ sinh"],
  },
  kids: {
    "Học phí": ["học phí", "tiền học", "học thêm"],
    "Bỉm sữa": ["bỉm", "tã", "sữa bột", "bỉm sữa"],
    "Đồ chơi": ["đồ chơi"],
    "Chi cho con": ["cho con"],
  },
  transport: {
    "Xăng": ["xăng", "đổ xăng", "xăng xe"],
    "Taxi, xe công nghệ": ["grab", "taxi", "xanh sm"],
    "Gửi xe": ["gửi xe", "vé xe", "đỗ xe"],
    "Sửa, rửa xe": ["sửa xe", "rửa xe", "thay dầu", "bảo dưỡng xe"],
    "Vé tàu xe, cầu đường": ["vé tàu", "vé máy bay", "vetc", "cầu đường", "xe khách"],
  },
  family: {
    "Thờ cúng": ["thắp hương", "hương hoa", "cúng", "lễ", "vàng mã", "giỗ"],
    "Cưới hỏi": ["đám cưới", "mừng cưới", "cưới"],
    "Tang lễ, thăm hỏi": ["đám ma", "phúng viếng", "đám tang", "thăm ốm"],
    "Biếu, lì xì": ["biếu", "lì xì", "mừng tuổi", "quà"],
  },
  health: {
    "Thuốc": ["thuốc", "nhà thuốc"],
    "Khám chữa bệnh": ["khám", "bệnh viện", "nha khoa", "khám răng"],
    "Bảo hiểm": ["bảo hiểm"],
  },
  other: {
    "Quần áo, giày dép": ["quần áo", "quần", "áo", "giày", "dép", "váy"],
    "Mua online": ["shopee", "lazada", "tiktok shop"],
    "Cắt tóc": ["cắt tóc", "gội đầu"],
  },
};

const FILLERS = [
  "mua", "đi", "trả", "tiền", "cho", "ở", "tại", "thêm", "hết", "nữa", "cái", "và", "với",
  "thanh", "toán", "chuyển", "khoản", "ck", "sáng", "trưa", "chiều", "tối", "nay", "hôm", "qua",
];

export type Rule = { phrase: string; category: string };
type Word = { phrase: string; category: CategoryId; item: string };

export const isCategory = (id: string) => CATEGORIES.some((c) => c.id === id);

const clean = (s: string) =>
  s.normalize("NFC").toLowerCase().replace(/[^\p{L}\d]+/gu, " ").trim();

export const stripTones = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").replace(/Đ/g, "D");

export const rulePhrase = (note: string) => stripTones(clean(note));

const WORDS: Word[] = CATEGORIES.flatMap((c) =>
  Object.entries(ITEMS[c.id]).flatMap(([item, words]) =>
    words.map((phrase) => ({ phrase, category: c.id, item })),
  ),
);
const PLAIN_FILLERS = FILLERS.map(stripTones);

const has = (text: string, phrase: string) => ` ${text} `.includes(` ${phrase} `);

const longest = <T extends { phrase: string }>(list: T[]): T | undefined =>
  [...list].sort((a, b) => b.phrase.length - a.phrase.length)[0];

// Notes often mix toned and toneless words ("uống ca phe").
function hasLoose(text: string, phrase: string) {
  const typed = text.split(" ");
  const want = phrase.split(" ");
  return typed.some((_, i) =>
    want.every((w, j) => typed[i + j] === w || (typed[i + j] !== undefined && typed[i + j] === stripTones(w))),
  );
}

function findWord(text: string): Word | undefined {
  const toned = stripTones(text) !== text;
  // In a toned note a lone "cho" is not "chợ", so single words must match exactly.
  return longest(
    WORDS.filter((w) => (toned && !w.phrase.includes(" ") ? has(text, w.phrase) : hasLoose(text, w.phrase))),
  );
}

/** Null means there is no note yet; a note nobody recognises goes to "other". */
export function guessCategory(note: string, learned: Rule[] = []): string | null {
  const text = clean(note);
  if (!text) return null;
  const mine = longest(learned.filter((r) => has(stripTones(text), r.phrase)));
  return mine?.category ?? findWord(text)?.category ?? "other";
}

/** The report item a note belongs to, so differently worded notes add up together. */
export function itemOf(note: string): { key: string; label: string } {
  const text = clean(note);
  if (!text) return { key: "-", label: "Chưa ghi chú" };
  const known = findWord(text);
  if (known) return { key: rulePhrase(known.item), label: known.item };
  const fillers = stripTones(text) === text ? PLAIN_FILLERS : FILLERS;
  const core = text.split(" ").filter((t) => !fillers.includes(t)).join(" ") || text;
  return { key: stripTones(core), label: core[0].toUpperCase() + core.slice(1) };
}
