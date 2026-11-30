import type { AppreciationTier, TopicItem } from "../types";

export const HERO_STAGE_IMAGE = "/src/assets/images/owi_hero_stage_1796038952814.jpg";

export const TOPIK_LIST: TopicItem[] = [
  {
    id: "olahraga",
    emoji: "⚽",
    nama: "Olahraga",
    petunjuk: "Olahraga teratur bikin tubuh bugar",
    accentBg: "bg-sky-50",
    accentBorder: "border-sky-200",
    example: {
      tesis: "Menurut saya, olahraga teratur setiap hari sangat penting bagi anak SD karena membuat tubuh sehat dan bersemangat.",
      argumen1: "Pertama, olahraga melatih otot dan jantung kita agar tetap kuat sehingga tidak mudah sakit.",
      argumen2: "Selain itu, berolahraga bersama teman membuat pikiran lebih segar dan gembira saat belajar.",
      penegasan: "Dengan demikian, marilah kita membiasakan berolahraga secara rutin setiap pekan.",
    },
  },
  {
    id: "hobi",
    emoji: "🎨",
    nama: "Hobi",
    petunjuk: "Hobiku yang melatih kreativitas",
    accentBg: "bg-amber-50",
    accentBorder: "border-amber-200",
    example: {
      tesis: "Menurut saya, memiliki hobi yang positif sangat bermanfaat bagi siswa karena dapat mengasah bakat dan kreativitas.",
      argumen1: "Pertama, kegiatan seperti menggambar atau membaca melatih imajinasi dan ketelitian kita.",
      argumen2: "Selain itu, mengisi waktu luang dengan hobi membuat kita tidak bosan dan menjauhi kebiasaan malas.",
      penegasan: "Oleh karena itu, mari kita tekuni hobi yang bermanfaat setelah menyelesaikan tugas sekolah.",
    },
  },
  {
    id: "lingkungan",
    emoji: "🌳",
    nama: "Lingkungan",
    petunjuk: "Menjaga kebersihan sekolah bersama",
    accentBg: "bg-emerald-50",
    accentBorder: "border-emerald-200",
    example: {
      tesis: "Menurut saya, menjaga kebersihan lingkungan sekolah sangat perlu dilakukan karena kelas yang bersih membuat belajar lebih nyaman.",
      argumen1: "Pertama, membuang sampah pada tempatnya mencegah bau tidak sedap dan sarang penyakit.",
      argumen2: "Selain itu, menanam pohon di halaman membuat udara sekolah menjadi sejuk dan asri.",
      penegasan: "Dengan demikian, semua warga sekolah harus bekerja sama menjaga kebersihan setiap hari.",
    },
  },
  {
    id: "makanan",
    emoji: "🥗",
    nama: "Makanan Sehat",
    petunjuk: "Pentingnya makan sayur dan buah",
    accentBg: "bg-lime-50",
    accentBorder: "border-lime-200",
    example: {
      tesis: "Menurut saya, mengonsumsi makanan bergizi setiap hari sangat penting bagi pertumbuhan anak sekolah.",
      argumen1: "Pertama, sayur dan buah mengandung banyak vitamin yang menjaga daya tahan tubuh agar tetap kuat.",
      argumen2: "Selain itu, sarapan sehat membantu kita lebih fokus dan tidak mudah mengantuk di kelas.",
      penegasan: "Jadi, sebaiknya kita memilih makanan sehat dan mengurangi jajanan yang kurang bergizi.",
    },
  },
  {
    id: "teknologi",
    emoji: "💻",
    nama: "Teknologi",
    petunjuk: "Menggunakan gawai secara bijak",
    accentBg: "bg-indigo-50",
    accentBorder: "border-indigo-200",
    example: {
      tesis: "Menurut saya, teknologi digital sangat bermanfaat untuk belajar jika digunakan dengan bijak dan teratur.",
      argumen1: "Pertama, internet memudahkan kita mencari materi pelajaran dan video edukasi yang menarik.",
      argumen2: "Selain itu, membatasi waktu bermain gawai melindungi kesehatan mata dan waktu istirahat kita.",
      penegasan: "Dengan demikian, gunakanlah teknologi untuk belajar dan tetap atur waktu bersama orang tua.",
    },
  },
  {
    id: "hewan",
    emoji: "🐱",
    nama: "Hewan Peliharaan",
    petunjuk: "Merawat hewan peliharaan dengan kasih sayang",
    accentBg: "bg-rose-50",
    accentBorder: "border-rose-200",
    example: {
      tesis: "Menurut saya, merawat hewan peliharaan di rumah dapat melatih rasa tanggung jawab dan kasih sayang.",
      argumen1: "Pertama, kita belajar memberi makan dan membersihkan kandangnya secara rutin setiap hari.",
      argumen2: "Selain itu, bermain bersama hewan peliharaan membuat hati terasa senang dan tenang.",
      penegasan: "Oleh karena itu, kita harus merawat hewan peliharaan dengan penuh perhatian dan tanggung jawab.",
    },
  },
];

export const CUSTOM_TOPIC_EXAMPLE = {
  tesis: "Menurut saya, topik pilihan saya ini sangat penting karena memberi banyak manfaat bagi kita semua.",
  argumen1: "Pertama, hal ini membantu kita menjadi lebih disiplin dan bersemangat karena manfaatnya terasa langsung.",
  argumen2: "Selain itu, kebiasaan baik ini juga berdampak positif bagi teman-teman dan keluarga sehingga suasana lebih menyenangkan.",
  penegasan: "Dengan demikian, marilah kita bersama-sama menerapkan hal baik ini setiap hari.",
};

export const PENANDA_TESIS = [
  "menurut saya",
  "saya berpendapat",
  "pendapat saya",
  "saya setuju",
  "saya tidak setuju",
  "hari ini saya akan membahas",
  "sangat penting",
  "penting sekali",
  "sangat bermanfaat",
  "perlu dilakukan",
  "sebaiknya",
];

export const PENANDA_ARGUMEN = [
  "pertama",
  "kedua",
  "ketiga",
  "selain itu",
  "berikutnya",
  "selanjutnya",
  "di samping itu",
  "yang terakhir",
  "alasan pertama",
  "alasan kedua",
];

export const PENANDA_ALASAN = [
  "karena",
  "sebab",
  "sehingga",
  "akibatnya",
  "contohnya",
  "misalnya",
  "manfaatnya",
  "agar",
  "supaya",
  "membuat kita",
];

export const PENANDA_PENEGASAN = [
  "oleh karena itu",
  "dengan demikian",
  "kesimpulannya",
  "dapat disimpulkan",
  "pada akhirnya",
  "intinya",
  "mari kita",
  "marilah kita",
  "jadi",
];

export const KATA_TIDAK_BAKU: Record<string, string> = {
  gak: "tidak",
  nggak: "tidak",
  enggak: "tidak",
  ndak: "tidak",
  banget: "sekali",
  kayak: "seperti",
  kaya: "seperti",
  udah: "sudah",
  uda: "sudah",
  aja: "saja",
  bikin: "membuat",
  gimana: "bagaimana",
  emang: "memang",
  cuma: "hanya",
  cuman: "hanya",
  kalo: "kalau",
  tapi: "tetapi",
  makanya: "oleh karena itu",
  karna: "karena",
  pake: "pakai",
  bilang: "mengatakan",
  gue: "saya",
  gw: "saya",
  lo: "kamu",
  lu: "kamu",
  dikasih: "diberi",
  ngomong: "berbicara",
  soalnya: "karena",
  beneran: "sungguh",
  gini: "begini",
  ntar: "nanti",
  tau: "tahu",
  pengen: "ingin",
  pingin: "ingin",
  biar: "agar",
  ngga: "tidak",
  bisa: "dapat",
  nih: "",
  sih: "",
  dong: "",
  deh: "",
};

// Kata tidak baku murni untuk highlighting & penalti (tidak termasuk "bisa" yang umum di SD)
export const KATA_TIDAK_BAKU_STRICT: Record<string, string> = Object.fromEntries(
  Object.entries(KATA_TIDAK_BAKU).filter(([k]) => k !== "bisa")
);

export const KATA_MUBAZIR = [
  "agar supaya",
  "demi untuk",
  "adalah merupakan",
  "naik ke atas",
  "turun ke bawah",
  "seperti misalnya",
  "para siswa siswa",
  "banyak sekali sekali",
];

export const APPRECIATION_TIERS: Record<number, AppreciationTier> = {
  0: {
    metCount: 0,
    title: "Pemberani di Panggung!",
    subtitle: "Terima kasih sudah berani mencoba berbicara!",
    cheerfulMessage:
      "Owi bangga kamu sudah berani menekan tombol rekam! Belum ada lampu hijau penuh tidak apa-apa—yuk kita susun satu per satu bersama Owi di bawah ini.",
    imagePath: null,
    imageAlt: "Owi menyemangati siswa untuk mencoba lagi",
    bannerBg: "bg-amber-50 border-amber-200",
    accentColor: "text-amber-800",
    starsCount: 0,
    hasConfetti: false,
  },
  1: {
    metCount: 1,
    title: "Tunas Pemberani!",
    subtitle: "1 Indikator Berhasil Dinyalakan!",
    cheerfulMessage:
      "Yey! Satu lampu hijau pertamamu sudah menyala! Ini langkah awal yang keren sekali—ayo tambah satu lagi di latihan berikutnya!",
    imagePath: "/src/assets/images/owi_reward_1_1796038954195.jpg",
    imageAlt: "Owi memberi jempol di samping tunas hijau yang bercahaya",
    bannerBg: "bg-emerald-50 border-emerald-200",
    accentColor: "text-emerald-800",
    starsCount: 1,
    hasConfetti: true,
  },
  2: {
    metCount: 2,
    title: "Bintang Berkembang!",
    subtitle: "2 Indikator Berhasil Dinyalakan!",
    cheerfulMessage:
      "Asyik! Dua indikator sudah berhasil kamu kuasai! Suaramu makin mantap dan percaya diri di panggung gagasan!",
    imagePath: "/src/assets/images/owi_reward_2_1796038954985.jpg",
    imageAlt: "Owi bertepuk tangan gembira dengan dua bintang emas",
    bannerBg: "bg-sky-50 border-sky-200",
    accentColor: "text-sky-900",
    starsCount: 2,
    hasConfetti: true,
  },
  3: {
    metCount: 3,
    title: "Pembicara Tangguh!",
    subtitle: "3 Indikator Berhasil Dinyalakan!",
    cheerfulMessage:
      "Hebat sekali! Kamu sudah berhasil memenuhi tiga kriteria penting dan presentasimu sudah tuntas! Yuk lengkapi sisanya supaya makin juara!",
    imagePath: "/src/assets/images/owi_reward_3_1796038955071.jpg",
    imageAlt: "Owi memakai medali pita di podium dengan tiga bintang",
    bannerBg: "bg-orange-50 border-orange-200",
    accentColor: "text-orange-900",
    starsCount: 3,
    hasConfetti: true,
  },
  4: {
    metCount: 4,
    title: "Bintang Panggung!",
    subtitle: "4 Indikator Berhasil Dinyalakan!",
    cheerfulMessage:
      "Luar biasa! Empat dari lima indikator menyala hijau cerah! Kamu tinggal satu langkah lagi menuju skor sempurna!",
    imagePath: "/src/assets/images/owi_reward_4_1796038954818.jpg",
    imageAlt: "Owi melompat gembira dikelilingi balon, konfeti, dan empat bintang",
    bannerBg: "bg-yellow-50 border-yellow-300",
    accentColor: "text-amber-900",
    starsCount: 4,
    hasConfetti: true,
  },
  5: {
    metCount: 5,
    title: "Juara Panggung Gagasan!",
    subtitle: "5 dari 5 Indikator Sempurna!",
    cheerfulMessage:
      "WAH, SEMPURNA! Semua lima lampu penilaian menyala hijau! Pendapatmu runtut, beralasan kuat, efektif, dan berbahasa baku!",
    imagePath: "/src/assets/images/owi_reward_5_1796038956445.jpg",
    imageAlt: "Owi bermahkota memegang piala emas di panggung perayaan",
    bannerBg: "bg-violet-50 border-violet-300",
    accentColor: "text-violet-900",
    starsCount: 5,
    hasConfetti: true,
  },
};
