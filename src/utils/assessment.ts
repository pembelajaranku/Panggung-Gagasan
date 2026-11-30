import {
  CUSTOM_TOPIC_EXAMPLE,
  KATA_MUBAZIR,
  KATA_TIDAK_BAKU_STRICT,
  PENANDA_ALASAN,
  PENANDA_ARGUMEN,
  PENANDA_PENEGASAN,
  PENANDA_TESIS,
  TOPIK_LIST,
} from "../data/curriculum";
import type {
  AssessmentResult,
  LampResult,
  LampStatus,
  NonStandardMatch,
  TranscriptToken,
} from "../types";

function normalisasi(t: string): string {
  return t
    .toLowerCase()
    .replace(/[^\w\sàáâãäåèéêëìíîïòóôõöùúûüñç]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function cariPosisi(teks: string, penanda: string) {
  const escaped = penanda.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
  const re = new RegExp(`\\b${escaped}\\b`, "i");
  const match = re.exec(teks);
  if (!match) {
    return { ada: false, relatif: 0, absolut: -1, teksDitemukan: "" };
  }
  const rel = teks.length ? match.index / teks.length : 0;
  return {
    ada: true,
    relatif: rel,
    absolut: match.index,
    teksDitemukan: match[0],
  };
}

function hitungKemunculan(teks: string, daftar: string[]): number {
  let n = 0;
  for (const p of daftar) {
    const escaped = p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
    const re = new RegExp(`\\b${escaped}\\b`, "g");
    const m = teks.match(re);
    if (m) n += m.length;
  }
  return n;
}

function getTopicExample(topicName: string) {
  const found = TOPIK_LIST.find((t) => t.nama === topicName);
  return found ? found.example : CUSTOM_TOPIC_EXAMPLE;
}

export function buildColorizedTokens(raw: string): TranscriptToken[] {
  if (!raw.trim()) return [];

  const words = raw.split(/(\s+)/);
  const tokens: TranscriptToken[] = [];

  for (const part of words) {
    if (!part) continue;
    if (/^\s+$/.test(part)) {
      tokens.push({ text: part, kind: "normal" });
      continue;
    }
    const clean = part.toLowerCase().replace(/^[^\w]+|[^\w]+$/g, "");
    if (clean && KATA_TIDAK_BAKU_STRICT[clean] !== undefined) {
      tokens.push({
        text: part,
        kind: "bad",
        suggestion: KATA_TIDAK_BAKU_STRICT[clean] || "hapus kata sisipan",
      });
      continue;
    }

    const low = part.toLowerCase();
    if (
      PENANDA_TESIS.some((p) => p.split(" ").includes(clean) && ["menurut", "berpendapat", "setuju", "penting", "bermanfaat"].includes(clean))
    ) {
      tokens.push({ text: part, kind: "thesis" });
    } else if (
      PENANDA_ARGUMEN.some((p) => p.split(" ").includes(clean) && ["pertama", "kedua", "ketiga", "selain", "berikutnya", "selanjutnya"].includes(clean)) ||
      PENANDA_ALASAN.some((p) => p === clean)
    ) {
      tokens.push({ text: part, kind: "arg" });
    } else if (
      ["kesimpulannya", "demikian", "jadi", "marilah", "disimpulkan"].includes(clean) ||
      low.startsWith("kesimpulan")
    ) {
      tokens.push({ text: part, kind: "close" });
    } else {
      tokens.push({ text: part, kind: "normal" });
    }
  }

  return tokens;
}

export function evaluatePresentation(
  rawTranscript: string,
  durationSeconds: number,
  topicName: string
): AssessmentResult {
  const raw = rawTranscript.trim();
  const teks = normalisasi(raw);
  const kata = teks.split(/\s+/).filter(Boolean);
  const jumlahKata = kata.length;
  const ex = getTopicExample(topicName);

  // ---- 1. TESIS ----
  let tesisStatus: LampStatus = "no";
  let tesisDetail = "Di bagian awal ucapan, Owi belum mendengar kalimat pendapat utamamu.";
  let tesisPosisi = null as ReturnType<typeof cariPosisi> | null;

  for (const p of PENANDA_TESIS) {
    const pos = cariPosisi(teks, p);
    if (pos.ada) {
      tesisPosisi = pos;
      break;
    }
  }

  if (tesisPosisi && jumlahKata >= 5) {
    if (tesisPosisi.relatif <= 0.35) {
      tesisStatus = "ok";
      tesisDetail = `Mantap! Penanda pendapat ditemukan di awal: “${tesisPosisi.teksDitemukan}”.`;
    } else {
      tesisStatus = "half";
      tesisDetail = `Kamu sudah menyebut “${tesisPosisi.teksDitemukan}”, tetapi posisinya agak di tengah (${Math.round(tesisPosisi.relatif * 100)}%). Pindahkan ke kalimat pertama ya!`;
    }
  } else {
    const kataPendapat = ["saya", "aku", "menurut", "pendapat", "setuju"];
    if (kataPendapat.some((k) => kata.includes(k)) && jumlahKata >= 5) {
      tesisStatus = "half";
      tesisDetail =
        "Sudah ada kata pendapat, tetapi belum memakai kalimat pembuka tesis yang jelas di awal.";
    }
  }

  // ---- 2. ARGUMEN BERALASAN ----
  const nArgumen = hitungKemunculan(teks, PENANDA_ARGUMEN);
  const nAlasan = hitungKemunculan(teks, PENANDA_ALASAN);
  let argumenStatus: LampStatus = "no";
  let argumenDetail =
    "Belum terdengar dua alasan pendukung. Coba pakai kata 'Pertama...' dan 'Selain itu...' disertai kata 'karena'.";

  if (nArgumen >= 2 && nAlasan >= 1 && jumlahKata >= 15) {
    argumenStatus = "ok";
    argumenDetail = `Keren! Ada ${nArgumen} penanda urutan argumen dan ${nAlasan} kata alasan/contoh.`;
  } else if (nArgumen >= 1 || nAlasan >= 1) {
    argumenStatus = "half";
    argumenDetail = `Baru ditemukan ${nArgumen} penanda argumen dan ${nAlasan} kata alasan. Tambahkan satu argumen beralasan lagi ya!`;
  }

  // ---- 3. PENEGASAN ULANG ----
  let penegasanStatus: LampStatus = "no";
  let penegasanDetail =
    "Di bagian akhir, belum ada kalimat penutup yang menegaskan kembali pendapatmu.";
  let penegasanPosisi = null as ReturnType<typeof cariPosisi> | null;

  for (const p of PENANDA_PENEGASAN) {
    const pos = cariPosisi(teks, p);
    if (pos.ada) {
      penegasanPosisi = pos;
      break;
    }
  }

  if (penegasanPosisi && jumlahKata >= 8) {
    if (penegasanPosisi.relatif >= 0.58) {
      penegasanStatus = "ok";
      penegasanDetail = `Bagus! Penutup ditemukan di bagian akhir: “${penegasanPosisi.teksDitemukan}”.`;
    } else {
      penegasanStatus = "half";
      penegasanDetail = `Kata penutup “${penegasanPosisi.teksDitemukan}” muncul terlalu awal (${Math.round(penegasanPosisi.relatif * 100)}%). Letakkan di kalimat paling akhir ya!`;
    }
  }

  // ---- 4. KALIMAT EFEKTIF ----
  let mubazirCount = 0;
  const temuanMubazir: string[] = [];
  for (const m of KATA_MUBAZIR) {
    const re = new RegExp(`\\b${m.replace(/\s+/g, "\\s+")}\\b`, "g");
    const found = teks.match(re);
    if (found) {
      mubazirCount += found.length;
      temuanMubazir.push(m);
    }
  }
  for (let i = 1; i < kata.length; i++) {
    if (kata[i] === kata[i - 1] && kata[i].length > 2) {
      mubazirCount++;
      temuanMubazir.push(`${kata[i]} ${kata[i]}`);
    }
  }

  let efektifStatus: LampStatus = "ok";
  let efektifDetail = "Kalimatmu jelas, hemat kata, dan tidak berbelit-belit!";
  if (jumlahKata < 10) {
    efektifStatus = "half";
    efektifDetail =
      "Ucapanmu masih terlalu singkat (kurang dari 10 kata). Ucapkan minimal 3 kalimat lengkap agar keefektifan kalimat terlihat jelas.";
  } else if (mubazirCount === 2) {
    efektifStatus = "half";
    efektifDetail = `Ada 2 kata/frasa berulang atau mubazir (${temuanMubazir.slice(0, 2).join(", ")}). Yuk ringkas supaya lebih padat!`;
  } else if (mubazirCount >= 3) {
    efektifStatus = "no";
    efektifDetail = `Ditemukan ${mubazirCount} pengulangan atau frasa mubazir (${temuanMubazir.slice(0, 3).join(", ")}). Coba ucapkan lebih ringkas ya.`;
  } else if (mubazirCount === 1) {
    efektifStatus = "ok";
    efektifDetail = `Kalimatmu sudah cukup efektif (hanya 1 pengulangan kecil: “${temuanMubazir[0]}”).`;
  }

  // ---- 5. BAHASA BAKU ----
  let tidakBakuCount = 0;
  const kataPerbaikan: NonStandardMatch[] = [];
  for (const [wrong, correct] of Object.entries(KATA_TIDAK_BAKU_STRICT)) {
    const re = new RegExp(`\\b${wrong}\\b`, "g");
    const found = teks.match(re);
    if (found) {
      tidakBakuCount += found.length;
      kataPerbaikan.push({
        wrong,
        correct: correct || "(tidak perlu diucapkan)",
      });
    }
  }

  let bakuStatus: LampStatus = "ok";
  let bakuDetail = "Hebat! Kosakata yang kamu gunakan sudah baku dan sopan.";
  if (jumlahKata < 10) {
    bakuStatus = "half";
    bakuDetail =
      "Ucapan masih terlalu singkat untuk menilai penggunaan bahasa baku secara menyeluruh. Coba tambah beberapa kalimat lagi ya!";
  } else if (tidakBakuCount === 1 || tidakBakuCount === 2) {
    bakuStatus = "half";
    bakuDetail = `Ada ${tidakBakuCount} kata tidak baku yang masih terdengar. Yuk ganti dengan padanan bakunya!`;
  } else if (tidakBakuCount >= 3) {
    bakuStatus = "no";
    bakuDetail = `Ditemukan ${tidakBakuCount} kata tidak baku dalam ucapanmu. Perhatikan kartu perbaikan di bawah ini ya.`;
  }

  const lamps: LampResult[] = [
    {
      key: "tesis",
      index: 1,
      label: "Tesis di awal",
      status: tesisStatus,
      detail: tesisDetail,
      saran:
        tesisStatus === "ok"
          ? "Pendapat utamamu sudah jelas sejak kalimat pertama!"
          : "Mulai presentasimu langsung dengan kalimat pendapat: “Menurut saya, ... sangat penting karena ...”",
      scaffoldingSteps: [
        "1. Ucapkan pendapatmu di kalimat PALING PERTAMA (jangan tunggu di tengah).",
        "2. Gunakan pembuka: “Menurut saya, ...” atau “Saya berpendapat bahwa ...”.",
        "3. Sebutkan alasan singkatnya dengan kata “karena ...”.",
      ],
      contohKalimat: ex.tesis,
      kataPerbaikan: [],
    },
    {
      key: "argumen",
      index: 2,
      label: "Argumen beralasan",
      status: argumenStatus,
      detail: argumenDetail,
      saran:
        argumenStatus === "ok"
          ? "Dua argumen beralasanmu sangat meyakinkan!"
          : "Susun 2 alasan berurutan memakai kata “Pertama, ... karena ...” lalu “Selain itu, ... sehingga ...”.",
      scaffoldingSteps: [
        "1. Awali alasan ke-1 dengan kata “Pertama, ...” lalu jelaskan sebabnya (“karena ...”).",
        "2. Awali alasan ke-2 dengan kata “Selain itu, ...” atau “Kedua, ...”.",
        "3. Berikan contoh nyata atau akibat baiknya memakai kata “sehingga ...” atau “contohnya ...”.",
      ],
      contohKalimat: `${ex.argumen1} ${ex.argumen2}`,
      kataPerbaikan: [],
    },
    {
      key: "penegasan",
      index: 3,
      label: "Penegasan ulang",
      status: penegasanStatus,
      detail: penegasanDetail,
      saran:
        penegasanStatus === "ok"
          ? "Kalimat penutupmu merangkum pendapat dengan mantap!"
          : "Tutup presentasi di kalimat TERAKHIR dengan: “Dengan demikian, ...” atau “Oleh karena itu, mari kita ...”.",
      scaffoldingSteps: [
        "1. Simpan kalimat penutup di bagian PALING AKHIR ucapanmu.",
        "2. Mulai dengan penanda: “Dengan demikian, ...” atau “Oleh karena itu, ...”.",
        "3. Ulangi inti pendapatmu atau beri ajakan positif.",
      ],
      contohKalimat: ex.penegasan,
      kataPerbaikan: [],
    },
    {
      key: "efektif",
      index: 4,
      label: "Kalimat efektif",
      status: efektifStatus,
      detail: efektifDetail,
      saran:
        efektifStatus === "ok"
          ? "Kalimatmu ringkas dan mudah dipahami!"
          : "Hindari menggabungkan dua kata bermakna sama seperti 'agar supaya' atau mengulang kata berdekatan.",
      scaffoldingSteps: [
        "1. Bicara dengan kalimat lengkap minimal 3–4 kalimat (pembuka, 2 alasan, penutup).",
        "2. Pilih salah satu kata saja: pakai “agar” (jangan “agar supaya”), pakai “untuk” (jangan “demi untuk”).",
        "3. Tarik napas sejenak di antara kalimat agar tidak mengulang kata yang sama berturut-turut.",
      ],
      contohKalimat: `${ex.tesis} ${ex.penegasan}`,
      kataPerbaikan: temuanMubazir.map((m) => ({
        wrong: m,
        correct: m.includes("agar")
          ? "agar"
          : m.includes("demi")
          ? "untuk"
          : m.includes("adalah")
          ? "adalah"
          : m.split(" ")[0],
      })),
    },
    {
      key: "baku",
      index: 5,
      label: "Bahasa baku",
      status: bakuStatus,
      detail: bakuDetail,
      saran:
        bakuStatus === "ok"
          ? "Pilihan katamu sudah baku sekali!"
          : "Ganti kata santai sehari-hari (seperti 'gak', 'udah', 'bikin', 'tapi') menjadi kata baku saat presentasi.",
      scaffoldingSteps: [
        "1. Ingat 4 kata kunci baku: tidak (bukan gak/nggak), sudah (bukan udah), tetapi (bukan tapi), karena (bukan karna).",
        "2. Ganti kata 'bikin' menjadi 'membuat', dan 'kayak' menjadi 'seperti'.",
        "3. Latih membaca kalimat contoh di bawah ini dengan suara lantang sebelum merekam lagi.",
      ],
      contohKalimat: `${ex.tesis} ${ex.argumen1}`,
      kataPerbaikan,
    },
  ];

  const scoreMap: Record<LampStatus, number> = { ok: 1, half: 0.5, no: 0 };
  const total = lamps.reduce((acc, l) => acc + scoreMap[l.status], 0);
  const metCount = lamps.filter((l) => l.status === "ok").length;
  const halfCount = lamps.filter((l) => l.status === "half").length;

  let prioritas = 0;
  for (const target of ["no", "half", "ok"] as LampStatus[]) {
    const idx = lamps.findIndex((l) => l.status === target);
    if (idx !== -1) {
      prioritas = idx;
      break;
    }
  }

  return {
    tanggal: new Date().toLocaleString("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
    }),
    transkrip: raw,
    jumlahKata,
    durasi: durationSeconds,
    lamps,
    total,
    metCount,
    halfCount,
    prioritas,
    tokens: buildColorizedTokens(raw),
  };
}
