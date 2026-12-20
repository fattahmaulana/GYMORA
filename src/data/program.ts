export type Muscle =
  | 'chest' | 'delt_front' | 'delt_side' | 'delt_rear' | 'triceps' | 'biceps'
  | 'forearms' | 'upper_back' | 'lats' | 'lower_back' | 'core' | 'glutes';

export type Category = 'Bahu' | 'Lengan' | 'Punggung' | 'Dada';

export interface Exercise {
  id: string;
  name: string;
  short: string;
  sets: number;
  reps: [number, number];
  repNote?: string;
  perSide?: boolean;
  hold?: string;
  level: 'Mudah' | 'Sedang' | 'Menantang';
  tags: Category[];
  primary: Muscle[];
  secondary: Muscle[];
  equipment: string;
  steps: string[];
  mistakes: string[];
  easier: string;
  harder: string;
  tips: string[];
}

export const MUSCLE_LABEL: Record<Muscle, string> = {
  chest: 'Dada',
  delt_front: 'Bahu depan',
  delt_side: 'Bahu samping',
  delt_rear: 'Bahu belakang',
  triceps: 'Triseps',
  biceps: 'Biseps',
  forearms: 'Lengan bawah',
  upper_back: 'Punggung atas',
  lats: 'Lat (sayap punggung)',
  lower_back: 'Punggung bawah',
  core: 'Perut',
  glutes: 'Bokong',
};

export const EXERCISES: Exercise[] = [
  {
    id: 'pushup', name: 'Push-up', short: 'Dorong badan dari lantai',
    sets: 3, reps: [8, 12], level: 'Sedang', tags: ['Dada', 'Lengan', 'Bahu'],
    primary: ['chest', 'delt_front', 'triceps'], secondary: ['core'],
    equipment: 'Tanpa alat',
    steps: [
      'Tangan di lantai sedikit lebih lebar dari bahu. Jari menghadap depan.',
      'Badan lurus dari kepala sampai tumit. Kencangkan perut dan bokong.',
      'Turunkan dada selama 2 detik sampai hampir menyentuh lantai.',
      'Dorong naik dalam 1 detik. Hembuskan napas saat mendorong.',
    ],
    mistakes: ['Pinggul turun atau terlalu naik.', 'Siku melebar 90 derajat ke samping.', 'Turun hanya setengah jalan.'],
    easier: 'Push-up lutut, atau tangan bertumpu di meja.',
    harder: 'Kaki dinaikkan ke kursi, atau turun 3 detik.',
    tips: ['Siku sekitar 45 derajat dari badan.', 'Pandangan ke lantai sedikit di depan tangan.'],
  },
  {
    id: 'pike', name: 'Pike push-up', short: 'Push-up dengan pinggul tinggi',
    sets: 3, reps: [6, 10], level: 'Menantang', tags: ['Bahu', 'Lengan'],
    primary: ['delt_front', 'delt_side'], secondary: ['triceps', 'upper_back'],
    equipment: 'Tanpa alat',
    steps: [
      'Mulai dari posisi push-up, lalu angkat pinggul tinggi. Badan membentuk V terbalik.',
      'Kaki dan tangan selebar bahu. Kaki boleh sedikit ditekuk.',
      'Tekuk siku. Turunkan kepala ke lantai di depan tangan.',
      'Dorong kembali sampai lengan lurus.',
    ],
    mistakes: ['Kepala jatuh lurus di antara tangan.', 'Pinggul turun selama gerakan.', 'Gerak terlalu cepat.'],
    easier: 'Kurangi jarak turun, atau tangan di atas bangku rendah.',
    harder: 'Kaki di atas kursi (elevated pike).',
    tips: ['Ini gerakan utama untuk bahu tanpa alat.', 'Pakai alas yang tidak licin.'],
  },
  {
    id: 'dips', name: 'Dips kursi', short: 'Turun naik bertumpu di kursi',
    sets: 3, reps: [8, 12], level: 'Sedang', tags: ['Lengan'],
    primary: ['triceps'], secondary: ['delt_front', 'chest'],
    equipment: 'Kursi kokoh',
    steps: [
      'Duduk di tepi kursi. Tangan di samping pinggul, jari ke depan.',
      'Geser pinggul ke depan kursi. Kaki ditekuk, tumit di lantai.',
      'Tekuk siku ke belakang sampai lengan atas sejajar lantai.',
      'Dorong naik sampai lengan lurus.',
    ],
    mistakes: ['Siku membuka ke samping.', 'Turun terlalu dalam sampai bahu sakit.', 'Kursi bergeser.'],
    easier: 'Kaki lebih dekat ke kursi, lutut ditekuk lebih banyak.',
    harder: 'Kaki diluruskan, atau kaki di kursi kedua.',
    tips: ['Sandarkan kursi ke dinding agar tidak bergeser.', 'Triseps sekitar dua pertiga ukuran lengan atas.'],
  },
  {
    id: 'inverted_row', name: 'Inverted row', short: 'Tarik badan di bawah meja',
    sets: 3, reps: [8, 12], level: 'Sedang', tags: ['Punggung', 'Lengan'],
    primary: ['upper_back', 'lats'], secondary: ['biceps', 'delt_rear'],
    equipment: 'Meja kokoh',
    steps: [
      'Berbaring di bawah meja yang kuat. Pegang tepi meja selebar bahu.',
      'Badan lurus, tumit di lantai.',
      'Tarik dada ke arah meja. Rapatkan tulang belikat.',
      'Turunkan pelan dalam 2 detik.',
    ],
    mistakes: ['Pinggul turun.', 'Menarik dengan leher.', 'Meja goyang atau licin.'],
    easier: 'Tekuk lutut dan kaki lebih dekat.',
    harder: 'Luruskan kaki penuh, tahan 1 detik di atas.',
    tips: ['Cek dulu meja tidak terbalik saat ditarik.', 'Gerakan ini membuat punggung tampak lebih lebar.'],
  },
  {
    id: 'backpack_row', name: 'Row ransel satu tangan', short: 'Tarik ransel berisi buku',
    sets: 3, reps: [10, 12], perSide: true, level: 'Mudah', tags: ['Punggung', 'Lengan'],
    primary: ['lats', 'upper_back'], secondary: ['biceps', 'delt_rear'],
    equipment: 'Ransel + buku',
    steps: [
      'Satu tangan dan satu lutut bertumpu di kursi. Punggung datar.',
      'Tangan lain memegang ransel, lengan lurus ke bawah.',
      'Tarik siku ke arah pinggang, bukan ke arah telinga.',
      'Turunkan pelan. Selesaikan satu sisi, lalu ganti.',
    ],
    mistakes: ['Badan memutar untuk mengangkat.', 'Punggung melengkung.', 'Menarik ke dada.'],
    easier: 'Kurangi buku di ransel.',
    harder: 'Tambah buku, atau tahan 2 detik di atas.',
    tips: ['Ikat tali ransel agar beban tidak berayun.'],
  },
  {
    id: 'lateral_raise', name: 'Lateral raise', short: 'Angkat botol ke samping',
    sets: 3, reps: [12, 15], level: 'Mudah', tags: ['Bahu'],
    primary: ['delt_side'], secondary: ['delt_front', 'upper_back'],
    equipment: 'Botol air 1,5 L',
    steps: [
      'Berdiri tegak. Pegang botol di tiap tangan di samping badan.',
      'Siku sedikit ditekuk dan tetap terkunci di sudut itu.',
      'Angkat lengan ke samping sampai setinggi bahu.',
      'Turunkan pelan dalam 2 detik.',
    ],
    mistakes: ['Mengayun badan.', 'Mengangkat lebih tinggi dari bahu.', 'Bahu naik ke telinga.'],
    easier: 'Botol lebih kecil atau setengah isi.',
    harder: 'Tahan 1 detik di atas, atau pakai ransel.',
    tips: ['Ini otot pembentuk bahu lebar.', 'Bayangkan mendorong botol ke dinding samping.'],
  },
  {
    id: 'ytw', name: 'Y-T-W tengkurap', short: 'Angkat lengan bentuk huruf',
    sets: 2, reps: [10, 10], repNote: 'tiap huruf', level: 'Mudah', tags: ['Bahu', 'Punggung'],
    primary: ['delt_rear', 'upper_back'], secondary: ['lower_back'],
    equipment: 'Tanpa alat',
    steps: [
      'Tengkurap, dahi di atas handuk terlipat.',
      'Y: angkat lengan lurus ke depan-atas membentuk huruf Y. Tahan 1 detik.',
      'T: lengan lurus ke samping. Angkat dan tahan 1 detik.',
      'W: tekuk siku, tarik siku ke arah pinggang. Tahan 1 detik.',
    ],
    mistakes: ['Mengangkat kepala terlalu tinggi.', 'Gerak cepat tanpa jeda.'],
    easier: 'Kurangi ulangan per huruf.',
    harder: 'Pegang botol kecil.',
    tips: ['Bagus untuk postur bahu yang membungkuk.'],
  },
  {
    id: 'curl', name: 'Biceps curl', short: 'Tekuk siku dengan beban',
    sets: 3, reps: [10, 15], level: 'Mudah', tags: ['Lengan'],
    primary: ['biceps'], secondary: ['forearms'],
    equipment: 'Ransel atau botol',
    steps: [
      'Berdiri tegak. Pegang ransel di pegangan atas atau botol di tiap tangan.',
      'Siku menempel di samping badan.',
      'Tekuk siku, angkat beban ke arah bahu.',
      'Turunkan pelan dalam 2 detik sampai lengan hampir lurus.',
    ],
    mistakes: ['Siku maju ke depan.', 'Mengayun punggung.', 'Turun terlalu cepat.'],
    easier: 'Beban lebih ringan.',
    harder: 'Tambah buku, atau turun 3 detik.',
    tips: ['Putar telapak tangan menghadap atas saat naik.'],
  },
  {
    id: 'superman', name: 'Superman', short: 'Angkat dada dan kaki',
    sets: 3, reps: [12, 12], hold: 'tahan 2 detik', level: 'Mudah', tags: ['Punggung'],
    primary: ['lower_back', 'glutes'], secondary: ['upper_back'],
    equipment: 'Tanpa alat',
    steps: [
      'Tengkurap, lengan lurus ke depan.',
      'Angkat dada, lengan, dan kaki bersamaan.',
      'Tahan 2 detik di atas.',
      'Turunkan pelan.',
    ],
    mistakes: ['Mendongak terlalu jauh.', 'Menyentak naik.'],
    easier: 'Angkat lengan saja, lalu kaki saja, bergantian.',
    harder: 'Tahan 4 detik.',
    tips: ['Punggung bawah yang kuat membantu postur tegak.'],
  },
];

export const WARMUP = [
  'Putar bahu 15 kali ke depan, 15 kali ke belakang',
  'Putar lengan besar 10 kali tiap arah',
  'Jalan di tempat 1 menit',
  'Push-up dinding 10 kali',
  'Cat-cow 10 kali',
];

// 0 = Minggu ... 6 = Sabtu
export type DayType = 'latihan' | 'jalan' | 'istirahat';
export const SCHEDULE: Record<number, DayType> = {
  0: 'istirahat', 1: 'latihan', 2: 'istirahat', 3: 'latihan', 4: 'istirahat', 5: 'latihan', 6: 'jalan',
};
export const DAY_SHORT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export interface Meal { id: string; name: string; time: string; items: string; kcal: number; protein: number; }
export const MEALS: Meal[] = [
  { id: 'm1', name: 'Sarapan', time: '07.00', items: 'Nasi 200 g, 2 telur dadar, 2 tempe goreng', kcal: 650, protein: 28 },
  { id: 'm2', name: 'Selingan pagi', time: '10.00', items: '2 pisang, 1 genggam kacang tanah', kcal: 380, protein: 9 },
  { id: 'm3', name: 'Makan siang', time: '13.00', items: 'Nasi 250 g, ikan atau ayam, 2 tahu, sayur santan', kcal: 800, protein: 35 },
  { id: 'm4', name: 'Sore', time: '16.00', items: 'Ubi rebus, segelas susu', kcal: 280, protein: 9 },
  { id: 'm5', name: 'Makan malam', time: '19.00', items: 'Nasi 250 g, 1 telur, tempe atau tahu, sayur', kcal: 620, protein: 21 },
];
export const KCAL_TARGET = 2700;
export const PROTEIN_TARGET = 90;

export const SWAPS: { from: string; to: string; note: string }[] = [
  { from: 'Ayam', to: '2 telur atau ikan tongkol', note: 'Protein mirip, lebih murah' },
  { from: 'Susu', to: 'Kacang hijau rebus', note: 'Kalori dan protein tetap masuk' },
  { from: 'Daging', to: 'Tempe 100 g', note: 'Sekitar 19 g protein' },
  { from: 'Camilan kemasan', to: 'Pisang + kacang tanah', note: 'Padat kalori, murah' },
  { from: 'Kurang kalori', to: '+1 sdm minyak atau santan', note: 'Sekitar +120 kkal' },
];

export const SYMPTOMS = ['Mata bengkak', 'Napas sesak', 'Gatal', 'Bentol di kulit', 'Pusing', 'Lainnya'];
