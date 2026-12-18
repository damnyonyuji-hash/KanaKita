import { KanaGroup, KanaItem, KanaScript, LessonDef } from '../types';

export interface RawKanaDef {
  romaji: string;
  h: string;
  k: string;
  hWord: string;
  hRead: string;
  hMeaning: string;
  kWord: string;
  kRead: string;
  kMeaning: string;
  hTip: string;
  kTip: string;
  rowId: string;
  group: KanaGroup;
  colIndex: number;
}

export interface RowMeta {
  rowId: string;
  label: string;
  title: string;
  group: KanaGroup;
  hNote: string;
  kNote: string;
}

// Traditional right-to-left gojūon order for screenshot-faithful chart display
export const BASIC_ROW_ORDER_RTL = [
  'n',
  'wa',
  'ra',
  'ya',
  'ma',
  'ha',
  'na',
  'ta',
  'sa',
  'ka',
  'a',
];

// Progressive lesson order (left-to-right learning sequence)
export const BASIC_ROW_ORDER_SEQ = [
  'a',
  'ka',
  'sa',
  'ta',
  'na',
  'ha',
  'ma',
  'ya',
  'ra',
  'wa',
];

export const DAKUTEN_ROW_ORDER_SEQ = ['ga', 'za', 'da', 'ba', 'pa'];

export const YOON_ROW_ORDER_SEQ = [
  'kya',
  'sha',
  'cha',
  'nya',
  'hya',
  'mya',
  'rya',
  'gya',
  'ja',
  'bya',
  'pya',
];

export const ROW_META: Record<string, RowMeta> = {
  a: {
    rowId: 'a',
    label: 'a',
    title: 'Vokal (a–o)',
    group: 'basic',
    hNote: 'あ dan お mirip. お punya titik kecil di kanan atas.',
    kNote: 'ア meluncur seperti kapak, sedangkan イ mirip tiang dua garis.',
  },
  ka: {
    rowId: 'ka',
    label: 'ka',
    title: 'Baris ka',
    group: 'basic',
    hNote: 'き punya dua garis melintang. か memiliki goresan kecil di samping kanan.',
    kNote: 'カ mirip hiragana か namun lebih tegas dan bersudut tajam.',
  },
  sa: {
    rowId: 'sa',
    label: 'sa',
    title: 'Baris sa',
    group: 'basic',
    hNote: 'し dibaca "shi" bukan "si". Bentuknya seperti kait pancing.',
    kNote: 'シ (shi) goresannya lebih mendatar dibanding ツ (tsu).',
  },
  ta: {
    rowId: 'ta',
    label: 'ta',
    title: 'Baris ta',
    group: 'basic',
    hNote: 'ち dibaca "chi" dan つ dibaca "tsu". Perhatikan bentuk lengkungnya.',
    kNote: 'ツ (tsu) titiknya mengarah ke bawah, mirip wajah tersenyum.',
  },
  na: {
    rowId: 'na',
    label: 'na',
    title: 'Baris na',
    group: 'basic',
    hNote: 'ぬ punya simpul di ekor seperti mie (nu-dle), berbeda dengan め.',
    kNote: 'ナ berbentuk seperti tanda tambah yang kaki kirinya melengkung.',
  },
  ha: {
    rowId: 'ha',
    label: 'ha',
    title: 'Baris ha',
    group: 'basic',
    hNote: 'ふ dibaca lembut "fu" dengan bibir sedikit meniup.',
    kNote: 'フ mirip bentuk paruh atau setengah bingkai sudut siku.',
  },
  ma: {
    rowId: 'ma',
    label: 'ma',
    title: 'Baris ma',
    group: 'basic',
    hNote: 'ま memiliki dua garis horizontal di atas, sedangkan ほ hanya berbeda sisi kiri.',
    kNote: 'マ dan ム sama-sama bersudut tajam. マ terbuka di kanan atas.',
  },
  ya: {
    rowId: 'ya',
    label: 'ya',
    title: 'Baris ya',
    group: 'basic',
    hNote: 'Baris ini hanya punya 3 huruf: や, ゆ, dan よ.',
    kNote: 'ヤ mirip hiragana や tanpa garis belakang yang membulat.',
  },
  ra: {
    rowId: 'ra',
    label: 'ra',
    title: 'Baris ra',
    group: 'basic',
    hNote: 'れ punya ekor naik ke kanan, sedangkan わ melingkar halus ke dalam.',
    kNote: 'ラ berbentuk garis atap dengan kaki miring ke bawah.',
  },
  wa: {
    rowId: 'wa',
    label: 'wa',
    title: 'Baris wa & n',
    group: 'basic',
    hNote: 'を dipakai sebagai partikel "o". ん selalu menutup suku kata.',
    kNote: 'ン (n) goresannya naik dari bawah ke atas, beda dengan ソ (so).',
  },
  ga: {
    rowId: 'ga',
    label: 'ga',
    title: 'Baris ga',
    group: 'dakuten',
    hNote: 'Tambahkan tanda kutip kecil (dakuten ゛) pada baris か untuk bunyi "g".',
    kNote: 'Sama seperti hiragana, tanda ゛ mengubah k menjadi g.',
  },
  za: {
    rowId: 'za',
    label: 'za',
    title: 'Baris za',
    group: 'dakuten',
    hNote: 'じ dibaca "ji". Ini adalah bunyi "ji" yang paling sering dipakai.',
    kNote: 'ジ dibaca "ji" — sering muncul di kata serapan asing.',
  },
  da: {
    rowId: 'da',
    label: 'da',
    title: 'Baris da',
    group: 'dakuten',
    hNote: 'ぢ (ji) dan づ (zu) lebih jarang muncul dibanding じ dan ず.',
    kNote: 'ダ dan デ sangat umum dalam kata serapan bahasa Inggris.',
  },
  ba: {
    rowId: 'ba',
    label: 'ba',
    title: 'Baris ba',
    group: 'dakuten',
    hNote: 'Baris は ditambah dakuten (゛) berubah menjadi bunyi "b".',
    kNote: 'バ, ビ, ブ, ベ, ボ banyak dipakai pada nama makanan & kota asing.',
  },
  pa: {
    rowId: 'pa',
    label: 'pa',
    title: 'Baris pa',
    group: 'dakuten',
    hNote: 'Lingkaran kecil (handakuten ゜) pada baris は menghasilkan bunyi "p".',
    kNote: 'パ, ピ, プ, ペ, ポ sangat populer di kata modern seperti パン (roti).',
  },
  kya: {
    rowId: 'kya',
    label: 'kya',
    title: 'Gabungan kya',
    group: 'yoon',
    hNote: 'き diikuti ゃ, ゅ, atau ょ kecil membentuk satu suku kata cepat.',
    kNote: 'キ ditambah ャ, ュ, ョ kecil membentuk bunyi cepat kya/kyu/kyo.',
  },
  sha: {
    rowId: 'sha',
    label: 'sha',
    title: 'Gabungan sha',
    group: 'yoon',
    hNote: 'しゃ (sha), しゅ (shu), しょ (sho) diucapkan satu ketukan.',
    kNote: 'シャ, シュ, ショ sering muncul di kata serapan seperti シャワー.',
  },
  cha: {
    rowId: 'cha',
    label: 'cha',
    title: 'Gabungan cha',
    group: 'yoon',
    hNote: 'ちゃ (cha) muncul di banyak kata sehari-hari seperti おちゃ (teh).',
    kNote: 'チャ, チュ, チョ banyak dipakai untuk kata seperti チョコ.',
  },
  nya: {
    rowId: 'nya',
    label: 'nya',
    title: 'Gabungan nya',
    group: 'yoon',
    hNote: 'にゃ, にゅ, にょ berbunyi lembut seperti "nya" dalam bahasa Indonesia.',
    kNote: 'ニャ, ニュ, ニョ mudah dikenali dari huruf ニ di depan.',
  },
  hya: {
    rowId: 'hya',
    label: 'hya',
    title: 'Gabungan hya',
    group: 'yoon',
    hNote: 'ひゃく (hyaku) artinya seratus — salah satu kata paling umum.',
    kNote: 'ヒャ, ヒュ, ヒョ dibaca cepat satu suku kata.',
  },
  mya: {
    rowId: 'mya',
    label: 'mya',
    title: 'Gabungan mya',
    group: 'yoon',
    hNote: 'みゃ, みゅ, みょ dibaca rapat: mya, myu, myo.',
    kNote: 'ミャ, ミュ, ミョ sering muncul di kata seperti ミュージック.',
  },
  rya: {
    rowId: 'rya',
    label: 'rya',
    title: 'Gabungan rya',
    group: 'yoon',
    hNote: 'りょこう (ryokō) artinya perjalanan wisata.',
    kNote: 'リャ, リュ, リョ membentuk bunyi rya, ryu, ryo.',
  },
  gya: {
    rowId: 'gya',
    label: 'gya',
    title: 'Gabungan gya',
    group: 'yoon',
    hNote: 'ぎ + ゃ/ゅ/ょ kecil menghasilkan gya, gyu, gyo.',
    kNote: 'ギャ, ギュ, ギョ sering dipakai untuk bunyi g + y serapan.',
  },
  ja: {
    rowId: 'ja',
    label: 'ja',
    title: 'Gabungan ja',
    group: 'yoon',
    hNote: 'じゃ (ja), じゅ (ju), じょ (jo) sangat sering muncul di percakapan.',
    kNote: 'ジャ, ジュ, ジョ dipakai pada kata seperti ジュース (jus).',
  },
  bya: {
    rowId: 'bya',
    label: 'bya',
    title: 'Gabungan bya',
    group: 'yoon',
    hNote: 'びょういん (byōin) artinya rumah sakit.',
    kNote: 'ビャ, ビュ, ビョ dibaca satu ketukan cepat.',
  },
  pya: {
    rowId: 'pya',
    label: 'pya',
    title: 'Gabungan pya',
    group: 'yoon',
    hNote: 'ぴゃ, ぴゅ, ぴょ menggunakan handakuten lingkaran kecil.',
    kNote: 'ピャ, ピュ, ピョ dipakai di kata seperti コンピュータ.',
  },
};

const RAW_KANA: RawKanaDef[] = [
  // Basic 46
  { romaji: 'a', h: 'あ', k: 'ア', hWord: 'あさ', hRead: 'asa', hMeaning: 'pagi', kWord: 'アイス', kRead: 'aisu', kMeaning: 'es krim', hTip: 'Mirip huruf "a" yang melingkar lembut.', kTip: 'Bentuk garis atas dan lengkungan seperti huruf A miring.', rowId: 'a', group: 'basic', colIndex: 0 },
  { romaji: 'i', h: 'い', k: 'イ', hWord: 'いぬ', hRead: 'inu', hMeaning: 'anjing', kWord: 'イス', kRead: 'isu', kMeaning: 'kursi', hTip: 'Dua garis berdiri sejajar seperti dua huruf "i".', kTip: 'Atap miring dengan satu tiang tegak.', rowId: 'a', group: 'basic', colIndex: 1 },
  { romaji: 'u', h: 'う', k: 'ウ', hWord: 'うみ', hRead: 'umi', hMeaning: 'laut', kWord: 'ウサギ', kRead: 'usagi', kMeaning: 'kelinci', hTip: 'Seperti huruf "u" yang miring ke kanan dengan topi kecil.', kTip: 'Memiliki garis pendek vertikal di tengah atas.', rowId: 'a', group: 'basic', colIndex: 2 },
  { romaji: 'e', h: 'え', k: 'エ', hWord: 'えき', hRead: 'eki', hMeaning: 'stasiun', kWord: 'エアコン', kRead: 'eakon', kMeaning: 'AC / pendingin', hTip: 'Seperti burung eksotis sedang berlari.', kTip: 'Sama persis seperti huruf kapital "I" yang lebar.', rowId: 'a', group: 'basic', colIndex: 3 },
  { romaji: 'o', h: 'お', k: 'オ', hWord: 'おちゃ', hRead: 'ocha', hMeaning: 'teh', kWord: 'オレンジ', kRead: 'orenji', kMeaning: 'jeruk', hTip: 'Mirip あ, tapi punya titik kecil terpisah di kanan atas.', kTip: 'Seperti tanda plus dengan kaki melengkung ke kiri.', rowId: 'a', group: 'basic', colIndex: 4 },

  { romaji: 'ka', h: 'か', k: 'カ', hWord: 'かお', hRead: 'kao', hMeaning: 'wajah', kWord: 'カメラ', kRead: 'kamera', kMeaning: 'kamera', hTip: 'Seperti bilah pemotong dengan percikan di kanan.', kTip: 'Mirip か tetapi lebih tajam dan tanpa titik samping.', rowId: 'ka', group: 'basic', colIndex: 0 },
  { romaji: 'ki', h: 'き', k: 'キ', hWord: 'きく', hRead: 'kiku', hMeaning: 'mendengar', kWord: 'キー', kRead: 'kī', kMeaning: 'kunci', hTip: 'Bayangkan sebuah kunci (key) kuno dengan dua gigi.', kTip: 'Dua garis horizontal memotong satu tiang miring.', rowId: 'ka', group: 'basic', colIndex: 1 },
  { romaji: 'ku', h: 'く', k: 'ク', hWord: 'くち', hRead: 'kuchi', hMeaning: 'mulut', kWord: 'クラス', kRead: 'kurasu', kMeaning: 'kelas', hTip: 'Bentuknya seperti paruh burung yang berbunyi "ku".', kTip: 'Mirip sudut tajam ke kiri dengan topi pendek.', rowId: 'ka', group: 'basic', colIndex: 2 },
  { romaji: 'ke', h: 'け', k: 'ケ', hWord: 'けさ', hRead: 'kesa', hMeaning: 'pagi ini', kWord: 'ケーキ', kRead: 'kēki', kMeaning: 'kue', hTip: 'Seperti tong kayu (keg) yang dilihat dari samping.', kTip: 'Terlihat seperti huruf K yang disederhanakan.', rowId: 'ka', group: 'basic', colIndex: 3 },
  { romaji: 'ko', h: 'こ', k: 'コ', hWord: 'こえ', hRead: 'koe', hMeaning: 'suara', kWord: 'コーヒー', kRead: 'kōhī', kMeaning: 'kopi', hTip: 'Dua garis melengkung seperti dua ekor ikan koi.', kTip: 'Sudut kanan kotak terbuka ke kiri.', rowId: 'ka', group: 'basic', colIndex: 4 },

  { romaji: 'sa', h: 'さ', k: 'サ', hWord: 'さかな', hRead: 'sakana', hMeaning: 'ikan', kWord: 'サラダ', kRead: 'sarada', kMeaning: 'salad', hTip: 'Mirip き tetapi hanya punya satu garis melintang.', kTip: 'Seperti pagar dengan dua tiang vertikal berbeda panjang.', rowId: 'sa', group: 'basic', colIndex: 0 },
  { romaji: 'shi', h: 'し', k: 'シ', hWord: 'しろ', hRead: 'shiro', hMeaning: 'putih', kWord: 'シャツ', kRead: 'shatsu', kMeaning: 'kemeja', hTip: 'Berbentuk seperti kail pancing atau senyum miring.', kTip: 'Dua titik tersusun vertikal dan ekor naik ke kanan atas.', rowId: 'sa', group: 'basic', colIndex: 1 },
  { romaji: 'su', h: 'す', k: 'ス', hWord: 'すし', hRead: 'sushi', hMeaning: 'sushi', kWord: 'スープ', kRead: 'sūpu', kMeaning: 'sup', hTip: 'Punya simpul kecil di tengah lalu turun ke bawah.', kTip: 'Seperti orang meluncur (slide) ke kanan bawah.', rowId: 'sa', group: 'basic', colIndex: 2 },
  { romaji: 'se', h: 'せ', k: 'セ', hWord: 'せかい', hRead: 'sekai', hMeaning: 'dunia', kWord: 'セーター', kRead: 'sētā', kMeaning: 'sweter', hTip: 'Seperti mulut terbuka lebar mengucapkan "se".', kTip: 'Mirip hiragana せ dengan garis lebih kaku.', rowId: 'sa', group: 'basic', colIndex: 3 },
  { romaji: 'so', h: 'そ', k: 'ソ', hWord: 'そら', hRead: 'sora', hMeaning: 'langit', kWord: 'ソファ', kRead: 'sofa', kMeaning: 'sofa', hTip: 'Satu goresan zig-zag seperti huruf Z lalu melengkung.', kTip: 'Satu titik kiri atas dan garis panjang turun dari kanan.', rowId: 'sa', group: 'basic', colIndex: 4 },

  { romaji: 'ta', h: 'た', k: 'タ', hWord: 'たべる', hRead: 'taberu', hMeaning: 'makan', kWord: 'タオル', kRead: 'taoru', kMeaning: 'handuk', hTip: 'Sisi kiri mirip huruf "t", sisi kanan mirip こ.', kTip: 'Mirip potongan ujung panah mengarah ke kanan atas.', rowId: 'ta', group: 'basic', colIndex: 0 },
  { romaji: 'chi', h: 'ち', k: 'チ', hWord: 'ちず', hRead: 'chizu', hMeaning: 'peta', kWord: 'チーズ', kRead: 'chīzu', kMeaning: 'keju', hTip: 'Bentuknya mirip angka 5 dengan garis atas miring.', kTip: 'Seperti tanda centang panjang dengan topi pendek.', rowId: 'ta', group: 'basic', colIndex: 1 },
  { romaji: 'tsu', h: 'つ', k: 'ツ', hWord: 'つき', hRead: 'tsuki', hMeaning: 'bulan', kWord: 'ツアー', kRead: 'tsuā', kMeaning: 'tur wisata', hTip: 'Seperti ombak tsunami besar melengkung ke bawah.', kTip: 'Dua titik berjajar datar dan garis panjang turun ke kiri.', rowId: 'ta', group: 'basic', colIndex: 2 },
  { romaji: 'te', h: 'て', k: 'テ', hWord: 'てがみ', hRead: 'tegami', hMeaning: 'surat', kWord: 'テレビ', kRead: 'terebi', kMeaning: 'televisi', hTip: 'Seperti huruf T dengan ekor melengkung ke bawah.', kTip: 'Mirip tiang listrik sederhana berbentuk huruf T.', rowId: 'ta', group: 'basic', colIndex: 3 },
  { romaji: 'to', h: 'と', k: 'ト', hWord: 'とり', hRead: 'tori', hMeaning: 'burung', kWord: 'トイレ', kRead: 'toire', kMeaning: 'toilet', hTip: 'Mirip jari kaki (toe) dengan satu duri kecil.', kTip: 'Garis tegak dengan satu cabang miring ke kanan.', rowId: 'ta', group: 'basic', colIndex: 4 },

  { romaji: 'na', h: 'な', k: 'ナ', hWord: 'なつ', hRead: 'natsu', hMeaning: 'musim panas', kWord: 'ナイフ', kRead: 'naifu', kMeaning: 'pisau', hTip: 'Bagian kiri tanda +, kanan ada titik dan simpul kecil.', kTip: 'Sederhana: garis horizontal dan garis melengkung turun.', rowId: 'na', group: 'basic', colIndex: 0 },
  { romaji: 'ni', h: 'に', k: 'ニ', hWord: 'にく', hRead: 'niku', hMeaning: 'daging', kWord: 'ニュース', kRead: 'nyūsu', kMeaning: 'berita', hTip: 'Sisi kiri tegak, sisi kanan seperti こ kecil.', kTip: 'Dua garis horizontal saja — seperti angka dua (ni).', rowId: 'na', group: 'basic', colIndex: 1 },
  { romaji: 'nu', h: 'ぬ', k: 'ヌ', hWord: 'ぬの', hRead: 'nuno', hMeaning: 'kain', kWord: 'ヌードル', kRead: 'nūdoru', kMeaning: 'mi', hTip: 'Ada simpul bulat di ujung kanan seperti gulungan mi.', kTip: 'Seperti dua garis menyilang tajam di bagian bawah.', rowId: 'na', group: 'basic', colIndex: 2 },
  { romaji: 'ne', h: 'ね', k: 'ネ', hWord: 'ねこ', hRead: 'neko', hMeaning: 'kucing', kWord: 'ネクタイ', kRead: 'nekutai', kMeaning: 'dasi', hTip: 'Mirip ekor kucing yang melingkar di ujung kanan.', kTip: 'Punya atap miring, tiang tegak, dan kaki di kanan.', rowId: 'na', group: 'basic', colIndex: 3 },
  { romaji: 'no', h: 'の', k: 'ノ', hWord: 'のみもの', hRead: 'nomimono', hMeaning: 'minuman', kWord: 'ノート', kRead: 'nōto', kMeaning: 'buku catatan', hTip: 'Satu lingkaran lembut seperti tanda dilarang (NO).', kTip: 'Satu garis miring saja dari kanan atas ke kiri bawah.', rowId: 'na', group: 'basic', colIndex: 4 },

  { romaji: 'ha', h: 'は', k: 'ハ', hWord: 'はな', hRead: 'hana', hMeaning: 'bunga', kWord: 'ハンバーガー', kRead: 'hanbāgā', kMeaning: 'burger', hTip: 'Mirip huruf H dengan simpul kecil di kanan bawah.', kTip: 'Dua garis terbuka ke bawah seperti huruf A tanpa palang.', rowId: 'ha', group: 'basic', colIndex: 0 },
  { romaji: 'hi', h: 'ひ', k: 'ヒ', hWord: 'ひと', hRead: 'hito', hMeaning: 'orang', kWord: 'ヒーター', kRead: 'hītā', kMeaning: 'pemanas', hTip: 'Seperti senyum lebar "hi hi hi".', kTip: 'Mirip kursi kecil dilihat dari samping.', rowId: 'ha', group: 'basic', colIndex: 1 },
  { romaji: 'fu', h: 'ふ', k: 'フ', hWord: 'ふゆ', hRead: 'fuyu', hMeaning: 'musim dingin', kWord: 'フルーツ', kRead: 'furūtsu', kMeaning: 'buah', hTip: 'Puncaknya mirip Gunung Fuji dengan dua awan di samping.', kTip: 'Sudut sederhana seperti paruh atau angka 7 lembut.', rowId: 'ha', group: 'basic', colIndex: 2 },
  { romaji: 'he', h: 'へ', k: 'ヘ', hWord: 'へや', hRead: 'heya', hMeaning: 'kamar', kWord: 'ヘルメット', kRead: 'herumetto', kMeaning: 'helm', hTip: 'Berbentuk puncak gunung kecil — hampir sama di hiragana & katakana!', kTip: 'Hampir identik dengan hiragana へ namun lebih runcing.', rowId: 'ha', group: 'basic', colIndex: 3 },
  { romaji: 'ho', h: 'ほ', k: 'ホ', hWord: 'ほし', hRead: 'hoshi', hMeaning: 'bintang', kWord: 'ホテル', kRead: 'hoteru', kMeaning: 'hotel', hTip: 'Mirip は tetapi punya garis ekstra di atas.', kTip: 'Seperti tiang lampu dengan dua kaki diagonal kecil.', rowId: 'ha', group: 'basic', colIndex: 4 },

  { romaji: 'ma', h: 'ま', k: 'マ', hWord: 'まち', hRead: 'machi', hMeaning: 'kota', kWord: 'マップ', kRead: 'mappu', kMeaning: 'peta', hTip: 'Dua garis horizontal memotong tiang dengan simpul di bawah.', kTip: 'Satu garis mendatar ke kanan lalu menyapu ke kiri bawah.', rowId: 'ma', group: 'basic', colIndex: 0 },
  { romaji: 'mi', h: 'み', k: 'ミ', hWord: 'みず', hRead: 'mizu', hMeaning: 'air', kWord: 'ミルク', kRead: 'miruku', kMeaning: 'susu', hTip: 'Terlihat seperti angka 21 yang disambung.', kTip: 'Tiga garis miring sejajar seperti cakar kucing.', rowId: 'ma', group: 'basic', colIndex: 1 },
  { romaji: 'mu', h: 'む', k: 'ム', hWord: 'むし', hRead: 'mushi', hMeaning: 'serangga', kWord: 'ムーン', kRead: 'mūn', kMeaning: 'bulan', hTip: 'Mirip kepala sapi yang mengeluarkan bunyi "mu".', kTip: 'Seperti segitiga terbuka di kiri.', rowId: 'ma', group: 'basic', colIndex: 2 },
  { romaji: 'me', h: 'め', k: 'メ', hWord: 'めがね', hRead: 'megane', hMeaning: 'kacamata', kWord: 'メニュー', kRead: 'menyū', kMeaning: 'menu', hTip: 'Mirip ぬ tetapi tanpa simpul kecil di ujung kanan.', kTip: 'Tanda silang (X) yang garis kirinya sedikit lebih pendek.', rowId: 'ma', group: 'basic', colIndex: 3 },
  { romaji: 'mo', h: 'も', k: 'モ', hWord: 'もり', hRead: 'mori', hMeaning: 'hutan', kWord: 'モニター', kRead: 'monitā', kMeaning: 'monitor', hTip: 'Seperti kail し dengan dua cacing melintang.', kTip: 'Dua garis horizontal di atas lengkungan sudut bawah.', rowId: 'ma', group: 'basic', colIndex: 4 },

  { romaji: 'ya', h: 'や', k: 'ヤ', hWord: 'やま', hRead: 'yama', hMeaning: 'gunung', kWord: 'ヤシ', kRead: 'yashi', kMeaning: 'kelapa', hTip: 'Seperti kepala yak bertanduk satu di atas.', kTip: 'Versi tajam dan ringkas dari hiragana や.', rowId: 'ya', group: 'basic', colIndex: 0 },
  { romaji: 'yu', h: 'ゆ', k: 'ユ', hWord: 'ゆき', hRead: 'yuki', hMeaning: 'salju', kWord: 'ユニフォーム', kRead: 'yunifōmu', kMeaning: 'seragam', hTip: 'Mirip ikan berenang ke kiri di dalam kolam.', kTip: 'Seperti angka 1 di bawah bingkai terbuka kiri.', rowId: 'ya', group: 'basic', colIndex: 2 },
  { romaji: 'yo', h: 'よ', k: 'ヨ', hWord: 'よる', hRead: 'yoru', hMeaning: 'malam', kWord: 'ヨーグルト', kRead: 'yōguruto', kMeaning: 'yogurt', hTip: 'Seperti yo-yo menggantung dengan tali pendek di atas.', kTip: 'Seperti huruf E kapital yang dibalik menghadap ke kiri.', rowId: 'ya', group: 'basic', colIndex: 4 },

  { romaji: 'ra', h: 'ら', k: 'ラ', hWord: 'らいねん', hRead: 'rainen', hMeaning: 'tahun depan', kWord: 'ラーメン', kRead: 'rāmen', kMeaning: 'ramen', hTip: 'Mirip angka 5 yang melengkung lembut.', kTip: 'Garis pendek datar di atas dengan sudut miring di bawah.', rowId: 'ra', group: 'basic', colIndex: 0 },
  { romaji: 'ri', h: 'り', k: 'リ', hWord: 'りんご', hRead: 'ringo', hMeaning: 'apel', kWord: 'リボン', kRead: 'ribon', kMeaning: 'pita', hTip: 'Dua alang-alang berdiri di tepi sungai (river).', kTip: 'Hampir sama dengan り, garis kanannya lebih lurus.', rowId: 'ra', group: 'basic', colIndex: 1 },
  { romaji: 'ru', h: 'る', k: 'ル', hWord: 'るす', hRead: 'rusu', hMeaning: 'tidak di rumah', kWord: 'ルール', kRead: 'rūru', kMeaning: 'aturan', hTip: 'Seperti angka 3 dengan simpul kecil di ujung bawah.', kTip: 'Dua garis berdiri, garis kanan melengkung keluar.', rowId: 'ra', group: 'basic', colIndex: 2 },
  { romaji: 're', h: 'れ', k: 'レ', hWord: 'れきし', hRead: 'rekishi', hMeaning: 'sejarah', kWord: 'レモン', kRead: 'remon', kMeaning: 'lemon', hTip: 'Ujung kanannya menendang keluar, berbeda dengan わ.', kTip: 'Satu garis vertikal yang menukik naik ke kanan.', rowId: 'ra', group: 'basic', colIndex: 3 },
  { romaji: 'ro', h: 'ろ', k: 'ロ', hWord: 'ろく', hRead: 'roku', hMeaning: 'enam', kWord: 'ロボット', kRead: 'robotto', kMeaning: 'robot', hTip: 'Sama seperti る tetapi tanpa simpul di bawahnya.', kTip: 'Bentuk kotak sempurna seperti mulut robot.', rowId: 'ra', group: 'basic', colIndex: 4 },

  { romaji: 'wa', h: 'わ', k: 'ワ', hWord: 'わたし', hRead: 'watashi', hMeaning: 'saya', kWord: 'ワイン', kRead: 'wain', kMeaning: 'anggur', hTip: 'Ujung kanannya melengkung masuk lembut, beda dengan れ.', kTip: 'Seperti sudut tajam terbuka ke kiri bawah.', rowId: 'wa', group: 'basic', colIndex: 0 },
  { romaji: 'wo', h: 'を', k: 'ヲ', hWord: 'みずをのむ', hRead: 'mizu wo nomu', hMeaning: 'minum air', kWord: 'ヲ', kRead: 'wo', kMeaning: 'partikel (jarang)', hTip: 'Sering diucapkan "o" dan dipakai sebagai partikel objek.', kTip: 'Dua garis horizontal atas dan satu lengkungan turun.', rowId: 'wa', group: 'basic', colIndex: 3 },
  { romaji: 'n', h: 'ん', k: 'ン', hWord: 'ほん', hRead: 'hon', hMeaning: 'buku', kWord: 'パン', kRead: 'pan', kMeaning: 'roti', hTip: 'Persis seperti huruf kecil "n" miring di ujung kata.', kTip: 'Satu titik pendek dan goresan panjang menyapu KE ATAS.', rowId: 'wa', group: 'basic', colIndex: 4 },

  // Dakuten & Handakuten (25)
  { romaji: 'ga', h: 'が', k: 'ガ', hWord: 'がっこう', hRead: 'gakkō', hMeaning: 'sekolah', kWord: 'ガラス', kRead: 'garasu', kMeaning: 'kaca', hTip: 'か ditambah tanda ゛ menjadi "ga".', kTip: 'カ ditambah ゛ menjadi "ga".', rowId: 'ga', group: 'dakuten', colIndex: 0 },
  { romaji: 'gi', h: 'ぎ', k: 'ギ', hWord: 'ぎんこう', hRead: 'ginkō', hMeaning: 'bank', kWord: 'ギター', kRead: 'gitā', kMeaning: 'gitar', hTip: 'き + ゛ dibaca "gi".', kTip: 'キ + ゛ dibaca "gi".', rowId: 'ga', group: 'dakuten', colIndex: 1 },
  { romaji: 'gu', h: 'ぐ', k: 'グ', hWord: 'ぐあい', hRead: 'guai', hMeaning: 'kondisi', kWord: 'グループ', kRead: 'gurūpu', kMeaning: 'grup', hTip: 'く + ゛ dibaca "gu".', kTip: 'ク + ゛ dibaca "gu".', rowId: 'ga', group: 'dakuten', colIndex: 2 },
  { romaji: 'ge', h: 'げ', k: 'ゲ', hWord: 'げんき', hRead: 'genki', hMeaning: 'sehat / ceria', kWord: 'ゲーム', kRead: 'gēmu', kMeaning: 'gim', hTip: 'け + ゛ dibaca "ge".', kTip: 'ケ + ゛ dibaca "ge".', rowId: 'ga', group: 'dakuten', colIndex: 3 },
  { romaji: 'go', h: 'ご', k: 'ゴ', hWord: 'ごはん', hRead: 'gohan', hMeaning: 'nasi / makan', kWord: 'ゴルフ', kRead: 'gorufu', kMeaning: 'golf', hTip: 'こ + ゛ dibaca "go".', kTip: 'コ + ゛ dibaca "go".', rowId: 'ga', group: 'dakuten', colIndex: 4 },

  { romaji: 'za', h: 'ざ', k: 'ザ', hWord: 'ざっし', hRead: 'zasshi', hMeaning: 'majalah', kWord: 'デザート', kRead: 'dezāto', kMeaning: 'pencuci mulut', hTip: 'さ + ゛ menjadi "za".', kTip: 'サ + ゛ menjadi "za".', rowId: 'za', group: 'dakuten', colIndex: 0 },
  { romaji: 'ji', h: 'じ', k: 'ジ', hWord: 'じかん', hRead: 'jikan', hMeaning: 'waktu', kWord: 'ジーンズ', kRead: 'jīnzu', kMeaning: 'jins', hTip: 'し + ゛ dibaca "ji".', kTip: 'シ + ゛ dibaca "ji".', rowId: 'za', group: 'dakuten', colIndex: 1 },
  { romaji: 'zu', h: 'ず', k: 'ズ', hWord: 'ちず', hRead: 'chizu', hMeaning: 'peta', kWord: 'チーズ', kRead: 'chīzu', kMeaning: 'keju', hTip: 'す + ゛ dibaca "zu".', kTip: 'ス + ゛ dibaca "zu".', rowId: 'za', group: 'dakuten', colIndex: 2 },
  { romaji: 'ze', h: 'ぜ', k: 'ゼ', hWord: 'ぜろ', hRead: 'zero', hMeaning: 'nol', kWord: 'ゼリー', kRead: 'zerī', kMeaning: 'jeli', hTip: 'せ + ゛ dibaca "ze".', kTip: 'セ + ゛ dibaca "ze".', rowId: 'za', group: 'dakuten', colIndex: 3 },
  { romaji: 'zo', h: 'ぞ', k: 'ゾ', hWord: 'ぞう', hRead: 'zō', hMeaning: 'gajah', kWord: 'ゾンビ', kRead: 'zonbi', kMeaning: 'zombi', hTip: 'そ + ゛ dibaca "zo".', kTip: 'ソ + ゛ dibaca "zo".', rowId: 'za', group: 'dakuten', colIndex: 4 },

  { romaji: 'da', h: 'だ', k: 'ダ', hWord: 'だいがく', hRead: 'daigaku', hMeaning: 'universitas', kWord: 'ダンス', kRead: 'dansu', kMeaning: 'tari', hTip: 'た + ゛ menjadi "da".', kTip: 'タ + ゛ menjadi "da".', rowId: 'da', group: 'dakuten', colIndex: 0 },
  { romaji: 'di', h: 'ぢ', k: 'ヂ', hWord: 'はなぢ', hRead: 'hanaji', hMeaning: 'mimisan', kWord: 'ヂ', kRead: 'ji / di', kMeaning: 'varian ji', hTip: 'ち + ゛ berbunyi "ji" (jarang dipakai).', kTip: 'チ + ゛ berbunyi "ji" (jarang dipakai).', rowId: 'da', group: 'dakuten', colIndex: 1 },
  { romaji: 'du', h: 'づ', k: 'ヅ', hWord: 'つづく', hRead: 'tsuzuku', hMeaning: 'berlanjut', kWord: 'ヅ', kRead: 'zu / du', kMeaning: 'varian zu', hTip: 'つ + ゛ berbunyi "zu" (dipakai di kata つづく).', kTip: 'ツ + ゛ berbunyi "zu".', rowId: 'da', group: 'dakuten', colIndex: 2 },
  { romaji: 'de', h: 'で', k: 'デ', hWord: 'でんしゃ', hRead: 'densha', hMeaning: 'kereta', kWord: 'ドア', kRead: 'doa', kMeaning: 'pintu', hTip: 'て + ゛ menjadi "de".', kTip: 'テ + ゛ menjadi "de".', rowId: 'da', group: 'dakuten', colIndex: 3 },
  { romaji: 'do', h: 'ど', k: 'ド', hWord: 'どこ', hRead: 'doko', hMeaning: 'di mana', kWord: 'ドラマ', kRead: 'dorama', kMeaning: 'drama', hTip: 'と + ゛ menjadi "do".', kTip: 'ト + ゛ menjadi "do".', rowId: 'da', group: 'dakuten', colIndex: 4 },

  { romaji: 'ba', h: 'ば', k: 'バ', hWord: 'ばなな', hRead: 'banana', hMeaning: 'pisang', kWord: 'バス', kRead: 'basu', kMeaning: 'bus', hTip: 'は + ゛ menjadi "ba".', kTip: 'ハ + ゛ menjadi "ba".', rowId: 'ba', group: 'dakuten', colIndex: 0 },
  { romaji: 'bi', h: 'び', k: 'ビ', hWord: 'びょういん', hRead: 'byōin', hMeaning: 'rumah sakit', kWord: 'ビール', kRead: 'bīru', kMeaning: 'bir', hTip: 'ひ + ゛ menjadi "bi".', kTip: 'ヒ + ゛ menjadi "bi".', rowId: 'ba', group: 'dakuten', colIndex: 1 },
  { romaji: 'bu', h: 'ぶ', k: 'ブ', hWord: 'ぶた', hRead: 'buta', hMeaning: 'babi', kWord: 'ブログ', kRead: 'burogu', kMeaning: 'blog', hTip: 'ふ + ゛ menjadi "bu".', kTip: 'フ + ゛ menjadi "bu".', rowId: 'ba', group: 'dakuten', colIndex: 2 },
  { romaji: 'be', h: 'べ', k: 'ベ', hWord: 'べんきょう', hRead: 'benkyō', hMeaning: 'belajar', kWord: 'ベッド', kRead: 'beddo', kMeaning: 'tempat tidur', hTip: 'へ + ゛ menjadi "be".', kTip: 'ヘ + ゛ menjadi "be".', rowId: 'ba', group: 'dakuten', colIndex: 3 },
  { romaji: 'bo', h: 'ぼ', k: 'ボ', hWord: 'ぼうし', hRead: 'bōshi', hMeaning: 'topi', kWord: 'ボール', kRead: 'bōru', kMeaning: 'bola', hTip: 'ほ + ゛ menjadi "bo".', kTip: 'ホ + ゛ menjadi "bo".', rowId: 'ba', group: 'dakuten', colIndex: 4 },

  { romaji: 'pa', h: 'ぱ', k: 'パ', hWord: 'ぱんだ', hRead: 'panda', hMeaning: 'panda', kWord: 'パン', kRead: 'pan', kMeaning: 'roti', hTip: 'は + ゜ (lingkaran kecil) menjadi "pa".', kTip: 'ハ + ゜ menjadi "pa".', rowId: 'pa', group: 'dakuten', colIndex: 0 },
  { romaji: 'pi', h: 'ぴ', k: 'ピ', hWord: 'ぴあの', hRead: 'piano', hMeaning: 'piano', kWord: 'ピザ', kRead: 'piza', kMeaning: 'piza', hTip: 'ひ + ゜ menjadi "pi".', kTip: 'ヒ + ゜ menjadi "pi".', rowId: 'pa', group: 'dakuten', colIndex: 1 },
  { romaji: 'pu', h: 'ぷ', k: 'プ', hWord: 'てんぷら', hRead: 'tenpura', hMeaning: 'tempura', kWord: 'プール', kRead: 'pūru', kMeaning: 'kolam renang', hTip: 'ふ + ゜ menjadi "pu".', kTip: 'フ + ゜ menjadi "pu".', rowId: 'pa', group: 'dakuten', colIndex: 2 },
  { romaji: 'pe', h: 'ぺ', k: 'ペ', hWord: 'ぺんぎん', hRead: 'pengin', hMeaning: 'penguin', kWord: 'ペン', kRead: 'pen', kMeaning: 'pulpen', hTip: 'へ + ゜ menjadi "pe".', kTip: 'ヘ + ゜ menjadi "pe".', rowId: 'pa', group: 'dakuten', colIndex: 3 },
  { romaji: 'po', h: 'ぽ', k: 'ポ', hWord: 'さんぽ', hRead: 'sanpo', hMeaning: 'jalan-jalan', kWord: 'ポスト', kRead: 'posuto', kMeaning: 'kotak pos', hTip: 'ほ + ゜ menjadi "po".', kTip: 'ホ + ゜ menjadi "po".', rowId: 'pa', group: 'dakuten', colIndex: 4 },

  // Yōon (33)
  { romaji: 'kya', h: 'きゃ', k: 'キャ', hWord: 'きゃく', hRead: 'kyaku', hMeaning: 'tamu', kWord: 'キャンプ', kRead: 'kyanpu', kMeaning: 'berkemah', hTip: 'き + ゃ kecil = satu ketukan "kya".', kTip: 'キ + ャ kecil = "kya".', rowId: 'kya', group: 'yoon', colIndex: 0 },
  { romaji: 'kyu', h: 'きゅ', k: 'キュ', hWord: 'きゅうり', hRead: 'kyūri', hMeaning: 'mentimun', kWord: 'キュート', kRead: 'kyūto', kMeaning: 'imut', hTip: 'き + ゅ kecil = "kyu".', kTip: 'キ + ュ kecil = "kyu".', rowId: 'kya', group: 'yoon', colIndex: 1 },
  { romaji: 'kyo', h: 'きょ', k: 'キョ', hWord: 'きょう', hRead: 'kyō', hMeaning: 'hari ini', kWord: 'キョウト', kRead: 'kyōto', kMeaning: 'Kyoto', hTip: 'き + ょ kecil = "kyo".', kTip: 'キ + ョ kecil = "kyo".', rowId: 'kya', group: 'yoon', colIndex: 2 },

  { romaji: 'sha', h: 'しゃ', k: 'シャ', hWord: 'しゃしん', hRead: 'shashin', hMeaning: 'foto', kWord: 'シャワー', kRead: 'shawā', kMeaning: 'pancuran / shower', hTip: 'し + ゃ kecil = "sha".', kTip: 'シ + ャ kecil = "sha".', rowId: 'sha', group: 'yoon', colIndex: 0 },
  { romaji: 'shu', h: 'しゅ', k: 'シュ', hWord: 'しゅみ', hRead: 'shumi', hMeaning: 'hobi', kWord: 'シューズ', kRead: 'shūzu', kMeaning: 'sepatu', hTip: 'し + ゅ kecil = "shu".', kTip: 'シ + ュ kecil = "shu".', rowId: 'sha', group: 'yoon', colIndex: 1 },
  { romaji: 'sho', h: 'しょ', k: 'ショ', hWord: 'しょくどう', hRead: 'shokudō', hMeaning: 'kantin', kWord: 'ショック', kRead: 'shokku', kMeaning: 'kaget', hTip: 'し + ょ kecil = "sho".', kTip: 'シ + ョ kecil = "sho".', rowId: 'sha', group: 'yoon', colIndex: 2 },

  { romaji: 'cha', h: 'ちゃ', k: 'チャ', hWord: 'おちゃ', hRead: 'ocha', hMeaning: 'teh', kWord: 'チャンス', kRead: 'chansu', kMeaning: 'peluang', hTip: 'ち + ゃ kecil = "cha".', kTip: 'チ + ャ kecil = "cha".', rowId: 'cha', group: 'yoon', colIndex: 0 },
  { romaji: 'chu', h: 'ちゅ', k: 'チュ', hWord: 'ちゅうごく', hRead: 'chūgoku', hMeaning: 'Tiongkok', kWord: 'チューリップ', kRead: 'chūrippu', kMeaning: 'bunga tulip', hTip: 'ち + ゅ kecil = "chu".', kTip: 'チ + ュ kecil = "chu".', rowId: 'cha', group: 'yoon', colIndex: 1 },
  { romaji: 'cho', h: 'ちょ', k: 'チョ', hWord: 'ちょっと', hRead: 'chotto', hMeaning: 'sebentar / sedikit', kWord: 'チョコ', kRead: 'choko', kMeaning: 'cokelat', hTip: 'ち + ょ kecil = "cho".', kTip: 'チ + ョ kecil = "cho".', rowId: 'cha', group: 'yoon', colIndex: 2 },

  { romaji: 'nya', h: 'にゃ', k: 'ニャ', hWord: 'にゃん', hRead: 'nyan', hMeaning: 'meong', kWord: 'ニャー', kRead: 'nyā', kMeaning: 'meong', hTip: 'に + ゃ kecil = "nya".', kTip: 'ニ + ャ kecil = "nya".', rowId: 'nya', group: 'yoon', colIndex: 0 },
  { romaji: 'nyu', h: 'にゅ', k: 'ニュ', hWord: 'ぎゅうにゅう', hRead: 'gyūnyū', hMeaning: 'susu sapi', kWord: 'ニュース', kRead: 'nyūsu', kMeaning: 'berita', hTip: 'に + ゅ kecil = "nyu".', kTip: 'ニ + ュ kecil = "nyu".', rowId: 'nya', group: 'yoon', colIndex: 1 },
  { romaji: 'nyo', h: 'にょ', k: 'ニョ', hWord: 'にょうぼう', hRead: 'nyōbō', hMeaning: 'istri', kWord: 'ニョッキ', kRead: 'nyokki', kMeaning: 'gnocchi', hTip: 'に + ょ kecil = "nyo".', kTip: 'ニ + ョ kecil = "nyo".', rowId: 'nya', group: 'yoon', colIndex: 2 },

  { romaji: 'hya', h: 'ひゃ', k: 'ヒャ', hWord: 'ひゃく', hRead: 'hyaku', hMeaning: 'seratus', kWord: 'ヒャク', kRead: 'hyaku', kMeaning: 'seratus', hTip: 'ひ + ゃ kecil = "hya".', kTip: 'ヒ + ャ kecil = "hya".', rowId: 'hya', group: 'yoon', colIndex: 0 },
  { romaji: 'hyu', h: 'ひゅ', k: 'ヒュ', hWord: 'ひゅー', hRead: 'hyū', hMeaning: 'desir angin', kWord: 'ヒューズ', kRead: 'hyūzu', kMeaning: 'sekring', hTip: 'ひ + ゅ kecil = "hyu".', kTip: 'ヒ + ュ kecil = "hyu".', rowId: 'hya', group: 'yoon', colIndex: 1 },
  { romaji: 'hyo', h: 'ひょ', k: 'ヒョ', hWord: 'ひょう', hRead: 'hyō', hMeaning: 'macan tutul', kWord: 'ヒョウ', kRead: 'hyō', kMeaning: 'tabel / bagan', hTip: 'ひ + ょ kecil = "hyo".', kTip: 'ヒ + ョ kecil = "hyo".', rowId: 'hya', group: 'yoon', colIndex: 2 },

  { romaji: 'mya', h: 'みゃ', k: 'ミャ', hWord: 'みゃく', hRead: 'myaku', hMeaning: 'denyut nadi', kWord: 'ミャンマー', kRead: 'myanmā', kMeaning: 'Myanmar', hTip: 'み + ゃ kecil = "mya".', kTip: 'ミ + ャ kecil = "mya".', rowId: 'mya', group: 'yoon', colIndex: 0 },
  { romaji: 'myu', h: 'みゅ', k: 'ミュ', hWord: 'みゅー', hRead: 'myū', hMeaning: 'bunyi myu', kWord: 'ミュージック', kRead: 'myūjikku', kMeaning: 'musik', hTip: 'み + ゅ kecil = "myu".', kTip: 'ミ + ュ kecil = "myu".', rowId: 'mya', group: 'yoon', colIndex: 1 },
  { romaji: 'myo', h: 'みょ', k: 'ミョ', hWord: 'みょうじ', hRead: 'myōji', hMeaning: 'nama keluarga', kWord: 'ミョーガ', kRead: 'myōga', kMeaning: 'jahe Jepang', hTip: 'み + ょ kecil = "myo".', kTip: 'ミ + ョ kecil = "myo".', rowId: 'mya', group: 'yoon', colIndex: 2 },

  { romaji: 'rya', h: 'りゃ', k: 'リャ', hWord: 'りゃくご', hRead: 'ryakugo', hMeaning: 'singkatan', kWord: 'リャク', kRead: 'ryaku', kMeaning: 'singkat', hTip: 'り + ゃ kecil = "rya".', kTip: 'リ + ャ kecil = "rya".', rowId: 'rya', group: 'yoon', colIndex: 0 },
  { romaji: 'ryu', h: 'りゅ', k: 'リュ', hWord: 'りゅう', hRead: 'ryū', hMeaning: 'naga', kWord: 'リュック', kRead: 'ryukku', kMeaning: 'ransel', hTip: 'り + ゅ kecil = "ryu".', kTip: 'リ + ュ kecil = "ryu".', rowId: 'rya', group: 'yoon', colIndex: 1 },
  { romaji: 'ryo', h: 'りょ', k: 'リョ', hWord: 'りょこう', hRead: 'ryokō', hMeaning: 'perjalanan', kWord: 'リョコウ', kRead: 'ryokō', kMeaning: 'wisata', hTip: 'り + ょ kecil = "ryo".', kTip: 'リ + ョ kecil = "ryo".', rowId: 'rya', group: 'yoon', colIndex: 2 },

  { romaji: 'gya', h: 'ぎゃ', k: 'ギャ', hWord: 'ぎゃく', hRead: 'gyaku', hMeaning: 'kebalikan', kWord: 'ギャグ', kRead: 'gyagu', kMeaning: 'lelucon', hTip: 'ぎ + ゃ kecil = "gya".', kTip: 'ギ + ャ kecil = "gya".', rowId: 'gya', group: 'yoon', colIndex: 0 },
  { romaji: 'gyu', h: 'ぎゅ', k: 'ギュ', hWord: 'ぎゅうどん', hRead: 'gyūdon', hMeaning: 'nasi sapi', kWord: 'ギューッ', kRead: 'gyū', kMeaning: 'memeluk erat', hTip: 'ぎ + ゅ kecil = "gyu".', kTip: 'ギ + ュ kecil = "gyu".', rowId: 'gya', group: 'yoon', colIndex: 1 },
  { romaji: 'gyo', h: 'ぎょ', k: 'ギョ', hWord: 'ぎょうざ', hRead: 'gyōza', hMeaning: 'gyoza / pangsit', kWord: 'ギョウザ', kRead: 'gyōza', kMeaning: 'gyoza', hTip: 'ぎ + ょ kecil = "gyo".', kTip: 'ギ + ョ kecil = "gyo".', rowId: 'gya', group: 'yoon', colIndex: 2 },

  { romaji: 'ja', h: 'じゃ', k: 'ジャ', hWord: 'じゃがいも', hRead: 'jagaimo', hMeaning: 'kentang', kWord: 'ジャム', kRead: 'jamu', kMeaning: 'selai', hTip: 'じ + ゃ kecil = "ja".', kTip: 'ジ + ャ kecil = "ja".', rowId: 'ja', group: 'yoon', colIndex: 0 },
  { romaji: 'ju', h: 'じゅ', k: 'ジュ', hWord: 'じゅぎょう', hRead: 'jugyō', hMeaning: 'pelajaran kelas', kWord: 'ジュース', kRead: 'jūsu', kMeaning: 'jus', hTip: 'じ + ゅ kecil = "ju".', kTip: 'ジ + ュ kecil = "ju".', rowId: 'ja', group: 'yoon', colIndex: 1 },
  { romaji: 'jo', h: 'じょ', k: 'ジョ', hWord: 'じょせい', hRead: 'josei', hMeaning: 'perempuan', kWord: 'ジョギング', kRead: 'jogingu', kMeaning: 'joging', hTip: 'じ + ょ kecil = "jo".', kTip: 'ジ + ョ kecil = "jo".', rowId: 'ja', group: 'yoon', colIndex: 2 },

  { romaji: 'bya', h: 'びゃ', k: 'ビャ', hWord: 'さんびゃく', hRead: 'sanbyaku', hMeaning: 'tiga ratus', kWord: 'ビャク', kRead: 'byaku', kMeaning: 'ratusan', hTip: 'び + ゃ kecil = "bya".', kTip: 'ビ + ャ kecil = "bya".', rowId: 'bya', group: 'yoon', colIndex: 0 },
  { romaji: 'byu', h: 'びゅ', k: 'ビュ', hWord: 'びゅーっと', hRead: 'byūtto', hMeaning: 'melesat cepat', kWord: 'ビュー', kRead: 'byū', kMeaning: 'pemandangan', hTip: 'び + ゅ kecil = "byu".', kTip: 'ビ + ュ kecil = "byu".', rowId: 'bya', group: 'yoon', colIndex: 1 },
  { romaji: 'byo', h: 'びょ', k: 'ビョ', hWord: 'びょういん', hRead: 'byōin', hMeaning: 'rumah sakit', kWord: 'ビョウ', kRead: 'byō', kMeaning: 'detik', hTip: 'び + ょ kecil = "byo".', kTip: 'ビ + ョ kecil = "byo".', rowId: 'bya', group: 'yoon', colIndex: 2 },

  { romaji: 'pya', h: 'ぴゃ', k: 'ピャ', hWord: 'ろっぴゃく', hRead: 'roppyaku', hMeaning: 'enam ratus', kWord: 'ピャク', kRead: 'pyaku', kMeaning: 'ratusan', hTip: 'ぴ + ゃ kecil = "pya".', kTip: 'ピ + ャ kecil = "pya".', rowId: 'pya', group: 'yoon', colIndex: 0 },
  { romaji: 'pyu', h: 'ぴゅ', k: 'ピュ', hWord: 'ぴゅあ', hRead: 'pyua', hMeaning: 'murni', kWord: 'ピューター', kRead: 'pyūtā', kMeaning: 'timah putih', hTip: 'ぴ + ゅ kecil = "pyu".', kTip: 'ピ + ュ kecil = "pyu".', rowId: 'pya', group: 'yoon', colIndex: 1 },
  { romaji: 'pyo', h: 'ぴょ', k: 'ピョ', hWord: 'はっぴょう', hRead: 'happyō', hMeaning: 'presentasi', kWord: 'ピョン', kRead: 'pyon', kMeaning: 'lompat', hTip: 'ぴ + ょ kecil = "pyo".', kTip: 'ピ + ョ kecil = "pyo".', rowId: 'pya', group: 'yoon', colIndex: 2 },
];

export const ALL_KANA: KanaItem[] = RAW_KANA.flatMap((raw) => [
  {
    id: `hiragana:${raw.romaji}:${raw.h}`,
    char: raw.h,
    romaji: raw.romaji,
    script: 'hiragana' as KanaScript,
    group: raw.group,
    rowId: raw.rowId,
    colIndex: raw.colIndex,
    exampleWord: raw.hWord,
    exampleReading: raw.hRead,
    exampleMeaning: raw.hMeaning,
    tip: raw.hTip,
  },
  {
    id: `katakana:${raw.romaji}:${raw.k}`,
    char: raw.k,
    romaji: raw.romaji,
    script: 'katakana' as KanaScript,
    group: raw.group,
    rowId: raw.rowId,
    colIndex: raw.colIndex,
    exampleWord: raw.kWord,
    exampleReading: raw.kRead,
    exampleMeaning: raw.kMeaning,
    tip: raw.kTip,
  },
]);

export function getKanaByScript(script: KanaScript): KanaItem[] {
  return ALL_KANA.filter((k) => k.script === script);
}

export function getKanaByRow(script: KanaScript, rowId: string): KanaItem[] {
  if (rowId === 'n') {
    return ALL_KANA.filter((k) => k.script === script && k.romaji === 'n');
  }
  return ALL_KANA.filter((k) => k.script === script && k.rowId === rowId);
}

export function getKanaByGroup(script: KanaScript, group: KanaGroup): KanaItem[] {
  return ALL_KANA.filter((k) => k.script === script && k.group === group);
}

export function getRowOrderForGroup(group: KanaGroup): string[] {
  if (group === 'basic') return BASIC_ROW_ORDER_SEQ;
  if (group === 'dakuten') return DAKUTEN_ROW_ORDER_SEQ;
  return YOON_ROW_ORDER_SEQ;
}

// Build complete progressive lessons list
function buildLessons(): LessonDef[] {
  const lessons: LessonDef[] = [];
  const scripts: KanaScript[] = ['hiragana', 'katakana'];

  scripts.forEach((script) => {
    let order = 1;
    const allRows = [
      ...BASIC_ROW_ORDER_SEQ,
      ...DAKUTEN_ROW_ORDER_SEQ,
      ...YOON_ROW_ORDER_SEQ,
    ];
    allRows.forEach((rowId) => {
      const meta = ROW_META[rowId];
      lessons.push({
        id: `${script}:${meta.group}:${rowId}`,
        script,
        group: meta.group,
        rowId,
        order: order++,
        title: meta.title,
        shortLabel: meta.label,
        questionCount: meta.group === 'basic' ? 17 : 12,
        note: script === 'hiragana' ? meta.hNote : meta.kNote,
      });
    });
  });

  return lessons;
}

export const LESSONS: LessonDef[] = buildLessons();

export function getLessonById(lessonId: string): LessonDef {
  return LESSONS.find((l) => l.id === lessonId) || LESSONS[0];
}

export function getLessonsByScriptAndGroup(
  script: KanaScript,
  group: KanaGroup
): LessonDef[] {
  return LESSONS.filter((l) => l.script === script && l.group === group);
}

// Visually similar pairs to make drills sharper and more realistic
export const CONFUSABLE_ROMAJI: Record<string, string[]> = {
  a: ['o', 'e', 'i'],
  o: ['a', 'u', 'e'],
  i: ['u', 'e', 'ri'],
  u: ['o', 'e', 'tsu'],
  e: ['i', 'a', 'o'],
  ka: ['ke', 'ko', 'ga'],
  ki: ['sa', 'chi', 'gi'],
  ku: ['he', 'tsu', 'gu'],
  ke: ['ha', 're', 'ka'],
  ko: ['ni', 'e', 'go'],
  sa: ['ki', 'chi', 'za'],
  shi: ['tsu', 'so', 'ji'],
  su: ['mu', 'ru', 'zu'],
  se: ['sa', 'ke', 'ze'],
  so: ['n', 'shi', 'zo'],
  ta: ['na', 'ni', 'da'],
  chi: ['sa', 'ki', 'ra'],
  tsu: ['shi', 'so', 'u'],
  te: ['to', 'de', 'he'],
  to: ['te', 'do', 'ko'],
  na: ['ta', 'ha', 'ni'],
  ni: ['ko', 'ta', 'mi'],
  nu: ['me', 'ne', 'ru'],
  ne: ['re', 'wa', 'nu'],
  no: ['me', 'nu', 'a'],
  ha: ['ho', 'ma', 'ba'],
  hi: ['he', 'bi', 'pi'],
  fu: ['bu', 'pu', 'u'],
  he: ['ku', 'be', 'pe'],
  ho: ['ha', 'ma', 'bo'],
  ma: ['ho', 'ha', 'mo'],
  mi: ['ya', 'mu', 'ni'],
  mu: ['su', 'ma', 'me'],
  me: ['nu', 'no', 'ma'],
  mo: ['ma', 'ho', 'yo'],
  ya: ['yu', 'yo', 'ka'],
  yu: ['ya', 'yo', 'mi'],
  yo: ['ya', 'yu', 'mo'],
  ra: ['chi', 'ru', 'ro'],
  ri: ['i', 're', 'ru'],
  ru: ['ro', 'ra', 're'],
  re: ['wa', 'ne', 'ri'],
  ro: ['ru', 'ra', 'ko'],
  wa: ['re', 'ne', 'wo'],
  wo: ['o', 'wa', 'a'],
  n: ['so', 'shi', 'no'],
};

export const PRAISE_CORRECT = [
  { jp: 'その調子！', id: 'Pertahankan!' },
  { jp: 'すごい！', id: 'Hebat!' },
  { jp: '完璧！', id: 'Sempurna!' },
  { jp: 'バッチリ！', id: 'Tepat sekali!' },
  { jp: 'やった！', id: 'Berhasil!' },
  { jp: 'ナイス！', id: 'Bagus banget!' },
];

export const PRAISE_WRONG = [
  { jp: 'おしい！', id: 'Hampir tepat!' },
  { jp: 'もう一度！', id: 'Kita coba lagi nanti.' },
  { jp: '大丈夫！', id: 'Tidak apa-apa, pelan-pelan saja.' },
];

// Roadmap preview for upcoming curriculum stages beyond Kana
export const UPCOMING_STAGES = [
  {
    id: 'stage-vocab',
    number: 5,
    title: 'Kosakata Harian',
    subtitle: 'Salam, angka, waktu, makanan, dan benda sekitar',
    itemCount: '120 kata',
  },
  {
    id: 'stage-grammar',
    number: 6,
    title: 'Partikel & Pola Kalimat',
    subtitle: 'Memahami は, が, を, に, で dan kalimat dasar',
    itemCount: '18 pola',
  },
  {
    id: 'stage-kanji',
    number: 7,
    title: 'Kanji Dasar JLPT N5',
    subtitle: '100 kanji pertama lengkap dengan bacaan & contoh',
    itemCount: '100 kanji',
  },
];
