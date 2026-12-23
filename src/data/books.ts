export type BookCategory = 'natural' | 'core' | 'social' | 'tech';

export interface ChapterItem {
  num: string;
  title: string;
  pages: string;
  interactive?: boolean;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface SpreadContent {
  id: string;
  number: string;
  shortTitle: string;
  chapterLabel: string;
  title: string;
  lead: string;
  sections: {
    heading: string;
    body: string;
    formula?: { expr: string; note: string };
    bullets?: string[];
  }[];
  quiz: QuizQuestion;
  labType: 'thermal-states' | 'brownian-diffusion';
}

export interface BookSpec {
  id: string;
  title: string;
  spineTitle: string;
  subtitle: string;
  eyebrow: string;
  grade: string;
  category: BookCategory;
  live: boolean;
  themeColor: string;
  coverBg: string;
  coverInk: string;
  accentColor: string;
  spineColor: string;
  fontFamily: string;
  thickness: number; // px for CSS 3D shelf
  width: number;     // px for CSS 3D shelf
  height: number;    // px for CSS 3D shelf
  description: string;
  chapters: ChapterItem[];
  spreads: SpreadContent[];
  artKind: 'physics' | 'chemistry' | 'math' | 'biology' | 'literature' | 'english' | 'informatics' | 'history';
}

export const BOOKS: BookSpec[] = [
  {
    id: 'vat-li',
    title: 'Vật Lí',
    spineTitle: 'VẬT LÍ 12',
    subtitle: 'Cấu tạo chất · Nhiệt học · Thí nghiệm 3D trực tiếp',
    eyebrow: 'KHOA HỌC TỰ NHIÊN · LỚP 12',
    grade: 'KHOA HỌC TỰ NHIÊN · 2026',
    category: 'natural',
    live: true,
    themeColor: '#163853',
    coverBg: '#163853',
    coverInk: '#f4efe4',
    accentColor: '#d97a41',
    spineColor: '#10293e',
    fontFamily: "'Fraunces', serif",
    thickness: 52,
    width: 248,
    height: 356,
    description:
      'Cuốn sách giáo khoa tương tác 3D biến các hiện tượng nhiệt học và chuyển động phân tử thành phòng thí nghiệm sống ngay trên trang giấy. Học sinh tự tay tăng nhiệt độ, nhỏ giọt mực và quan sát sự chuyển thể theo thời gian thực.',
    chapters: [
      { num: '01', title: 'Cấu tạo chất & Chuyển thể Rắn – Lỏng – Khí', pages: 'Tr. 01', interactive: true },
      { num: '02', title: 'Chuyển động nhiệt, Khuếch tán & Hiệu ứng Brown', pages: 'Tr. 02', interactive: true },
      { num: '03', title: 'Nội năng & Định luật I Nhiệt động lực học', pages: 'Sắp ra mắt' },
      { num: '04', title: 'Nhiệt dung riêng & Nhiệt nóng chảy riêng', pages: 'Sắp ra mắt' },
      { num: '05', title: 'Mô hình động học phân tử chất khí lí tưởng', pages: 'Sắp ra mắt' },
      { num: '06', title: 'Từ trường & Cảm ứng điện từ không gian 3D', pages: 'Sắp ra mắt' },
    ],
    artKind: 'physics',
    spreads: [
      {
        id: 'thermal-states',
        number: '01',
        shortTitle: 'Cấu tạo chất',
        chapterLabel: 'CHƯƠNG I · VẬT LÍ NHIỆT',
        title: 'Cấu tạo chất & Sự chuyển thể',
        lead: 'Mọi vật chất đều được cấu tạo từ các hạt phân tử chuyển động không ngừng. Khoảng cách và lực tương tác giữa chúng quyết định trạng thái rắn, lỏng hay khí.',
        sections: [
          {
            heading: '1. Mô hình động học phân tử',
            body: 'Các phân tử chuyển động hỗn loạn không ngừng; nhiệt độ càng cao thì tốc độ chuyển động nhiệt trung bình càng lớn. Đồng thời giữa chúng tồn tại cả lực hút và lực đẩy phụ thuộc vào khoảng cách r.',
            formula: {
              expr: 'E_đ = (3/2) · k_B · T',
              note: 'Động năng tịnh tiến trung bình tỉ lệ thuận với nhiệt độ tuyệt đối T (K).',
            },
          },
          {
            heading: '2. Ba thể cơ bản của vật chất',
            body: 'Thử kéo thanh nhiệt độ hoặc nhấn “Đun −20 → 140 °C” ở trang bên phải để quan sát mạng tinh thể tan chảy và hóa hơi trực tiếp:',
            bullets: [
              'Thể rắn (t < 0 °C): Phân tử sắp xếp trật tự, dao động quanh vị trí cân bằng cố định.',
              'Thể lỏng (0 – 100 °C): Liên kết yếu hơn, các phân tử trượt lên nhau, có thể tích riêng nhưng không có hình dạng riêng.',
              'Thể khí (t ≥ 100 °C): Lực tương tác rất yếu, phân tử chuyển động hỗn loạn va chạm mạnh vào thành bình.',
            ],
          },
        ],
        quiz: {
          id: 'q-thermal-1',
          question: 'Khi tăng nhiệt độ của khối nước đá từ −20 °C lên 120 °C, điều gì xảy ra với cấu trúc phân tử?',
          options: [
            'Mạng tinh thể rắn bị phá vỡ ở 0 °C, và lực liên kết bị thắng hoàn toàn khi hóa hơi ở 100 °C.',
            'Kích thước bản thân mỗi phân tử nước nở to dần theo nhiệt độ.',
            'Các phân tử ngừng dao động ở 0 °C rồi mới bắt đầu chuyển động lại ở 100 °C.',
          ],
          correctIndex: 0,
          explanation:
            'Chính xác! Nhiệt năng làm tăng biên độ dao động, phá vỡ trật tự tinh thể tại 0 °C (nóng chảy) và giúp phân tử thoát khỏi lực hút chất lỏng tại 100 °C (sôi/hóa hơi).',
        },
        labType: 'thermal-states',
      },
      {
        id: 'brownian-diffusion',
        number: '02',
        shortTitle: 'Khuếch tán & Brown',
        chapterLabel: 'CHƯƠNG I · VẬT LÍ NHIỆT',
        title: 'Chuyển động nhiệt & Khuếch tán',
        lead: 'Vì sao giọt mực tan nhanh trong nước nóng hơn nhiều so với nước lạnh? Câu trả lời nằm ở cường độ va chạm vi mô không ngừng của các phân tử dung môi.',
        sections: [
          {
            heading: '1. Hiện tượng khuếch tán theo nhiệt độ',
            body: 'Khuếch tán là sự tự hòa lẫn vào nhau của các chất do chuyển động nhiệt hỗn loạn. Ở 70 °C, các phân tử nước có động năng lớn hơn hẳn 20 °C nên xô đẩy các hạt mực lan tỏa nhanh gấp nhiều lần.',
            formula: {
              expr: 'D = (k_B · T) / (6π · η · r)',
              note: 'Hệ số khuếch tán Einstein–Stokes tăng mạnh khi nhiệt độ T tăng và độ nhớt η giảm.',
            },
          },
          {
            heading: '2. Quan sát chuyển động Brown',
            body: 'Nhấn nút “Nhỏ giọt mực” ở mô hình 3D bên phải để đồng thời thả mực vào cốc 20 °C và cốc 70 °C, sau đó soi kính hiển vi để xem quỹ đạo zíc-zắc của hạt phấn hoa.',
            bullets: [
              'Quỹ đạo của hạt nhỏ lơ lửng là đường gấp khúc bất quy tắc không bao giờ dừng.',
              'Nguyên nhân là do số phân tử nước va chạm vào các phía của hạt không cân bằng nhau tại từng khoảnh khắc.',
            ],
          },
        ],
        quiz: {
          id: 'q-brown-1',
          question: 'Nếu tăng nhiệt độ của nước trong cốc thí nghiệm từ 20 °C lên 70 °C thì quỹ đạo chuyển động Brown thay đổi thế nào?',
          options: [
            'Hạt vẫn chuyển động hỗn loạn nhưng nhanh hơn và đổi hướng dồn dập hơn.',
            'Hạt chuyển sang chuyển động thẳng đều hướng lên mặt thoáng.',
            'Hạt đứng yên hơn do lực đẩy Ác-si-mét tăng.',
          ],
          correctIndex: 0,
          explanation:
            'Đúng rồi! Nhiệt độ cao làm các phân tử nước chuyển động nhanh và va chạm mạnh hơn vào hạt lơ lửng, khiến chuyển động Brown trở nên dữ dội hơn.',
        },
        labType: 'brownian-diffusion',
      },
    ],
  },
  {
    id: 'hoa-hoc',
    title: 'Hóa Học',
    spineTitle: 'HÓA HỌC 12',
    subtitle: 'Liên kết phân tử · Este – Lipit · Phản ứng hữu cơ 3D',
    eyebrow: 'KHOA HỌC TỰ NHIÊN · LỚP 12',
    grade: 'SẮP RA MẮT · MẪU KỆ',
    category: 'natural',
    live: false,
    themeColor: '#4a2352',
    coverBg: '#4a2352',
    coverInk: '#f6efe7',
    accentColor: '#e09a52',
    spineColor: '#36183c',
    fontFamily: "'Playfair Display', serif",
    thickness: 48,
    width: 242,
    height: 350,
    description:
      'Khám phá hình học phân tử lai hóa sp³, cơ chế phản ứng xà phòng hóa và pin điện hóa Galvani qua mô hình tương tác nguyên tử trực quan.',
    chapters: [
      { num: '01', title: 'Ester – Lipid & Phản ứng thủy phân 3D', pages: 'Sắp ra mắt' },
      { num: '02', title: 'Carbohydrate & Cấu trúc vòng Glucose', pages: 'Sắp ra mắt' },
      { num: '03', title: 'Pin điện hóa & Thế điện cực chuẩn', pages: 'Sắp ra mắt' },
    ],
    artKind: 'chemistry',
    spreads: [],
  },
  {
    id: 'toan-hoc',
    title: 'Toán Học',
    spineTitle: 'TOÁN HỌC 12',
    subtitle: 'Hình học không gian Oxyz · Giải tích & Khảo sát hàm số',
    eyebrow: 'MÔN CỐT LÕI · LỚP 12',
    grade: 'SẮP RA MẮT · MẪU KỆ',
    category: 'core',
    live: false,
    themeColor: '#7b2c24',
    coverBg: '#7b2c24',
    coverInk: '#f7f1e6',
    accentColor: '#dfb15b',
    spineColor: '#5c1f19',
    fontFamily: "'Fraunces', serif",
    thickness: 56,
    width: 250,
    height: 360,
    description:
      'Xoay trực tiếp khối đa diện, mặt cầu, thiết diện trong hệ tọa độ Oxyz và kéo tham số m để nhìn đồ thị hàm số biến thiên theo thời gian thực.',
    chapters: [
      { num: '01', title: 'Ứng dụng đạo hàm khảo sát hàm số', pages: 'Sắp ra mắt' },
      { num: '02', title: 'Vectơ và Hệ tọa độ trong không gian Oxyz', pages: 'Sắp ra mắt' },
      { num: '03', title: 'Nguyên hàm – Tích phân & Thể tích khối tròn xoay', pages: 'Sắp ra mắt' },
    ],
    artKind: 'math',
    spreads: [],
  },
  {
    id: 'sinh-hoc',
    title: 'Sinh Học',
    spineTitle: 'SINH HỌC 12',
    subtitle: 'Chuỗi xoắn kép ADN · Di truyền phân tử & Tế bào 3D',
    eyebrow: 'KHOA HỌC TỰ NHIÊN · LỚP 12',
    grade: 'SẮP RA MẮT · MẪU KỆ',
    category: 'natural',
    live: false,
    themeColor: '#1e4a3b',
    coverBg: '#1e4a3b',
    coverInk: '#f2f0e6',
    accentColor: '#a7c977',
    spineColor: '#15362b',
    fontFamily: "'Playfair Display', serif",
    thickness: 46,
    width: 240,
    height: 348,
    description:
      'Quan sát quá trình nhân đôi ADN, phiên mã mARN và dịch mã tại Ribosome ngay trên mô hình sinh học không gian 3D sắc nét.',
    chapters: [
      { num: '01', title: 'Cơ chế nhân đôi ADN & Phiên mã', pages: 'Sắp ra mắt' },
      { num: '02', title: 'Đột biến gen & Cấu trúc nhiễm sắc thể', pages: 'Sắp ra mắt' },
    ],
    artKind: 'biology',
    spreads: [],
  },
  {
    id: 'ngu-van',
    title: 'Ngữ Văn',
    spineTitle: 'NGỮ VĂN 12',
    subtitle: 'Văn học hiện đại · Tác phẩm kinh điển & Tư liệu đọc sâu',
    eyebrow: 'MÔN CỐT LÕI · LỚP 12',
    grade: 'SẮP RA MẮT · MẪU KỆ',
    category: 'core',
    live: false,
    themeColor: '#5c242b',
    coverBg: '#5c242b',
    coverInk: '#f5ecdf',
    accentColor: '#d9b98b',
    spineColor: '#43191f',
    fontFamily: "'Playfair Display', serif",
    thickness: 50,
    width: 244,
    height: 352,
    description:
      'Ấn bản đọc sâu với bản đồ không gian bối cảnh lịch sử, phân tích lớp nghĩa tương tác và giọng đọc diễn cảm tích hợp sẵn.',
    chapters: [
      { num: '01', title: 'Khả năng lớn lao của tiểu thuyết', pages: 'Sắp ra mắt' },
      { num: '02', title: 'Những thế giới thơ & Nhịp điệu hình tượng', pages: 'Sắp ra mắt' },
    ],
    artKind: 'literature',
    spreads: [],
  },
  {
    id: 'tieng-anh',
    title: 'Tiếng Anh',
    spineTitle: 'ENGLISH 12',
    subtitle: 'Academic Reading · Pronunciation Studio & Context Cards',
    eyebrow: 'NGOẠI NGỮ · IELTS & THPT',
    grade: 'SẮP RA MẮT · MẪU KỆ',
    category: 'tech',
    live: false,
    themeColor: '#8c611b',
    coverBg: '#8c611b',
    coverInk: '#faf5ea',
    accentColor: '#1d3e53',
    spineColor: '#694711',
    fontFamily: "'Space Grotesk', sans-serif",
    thickness: 44,
    width: 238,
    height: 346,
    description:
      'Học từ vựng theo ngữ cảnh trực quan, luyện phát âm chuẩn IPA và giải bài đọc hiểu tương tác ngay trên từng trang sách mở.',
    chapters: [
      { num: '01', title: 'Life Stories We Admire', pages: 'Sắp ra mắt' },
      { num: '02', title: 'A Multicultural World', pages: 'Sắp ra mắt' },
    ],
    artKind: 'english',
    spreads: [],
  },
  {
    id: 'tin-hoc',
    title: 'Tin Học',
    spineTitle: 'TIN HỌC 12',
    subtitle: 'Cấu trúc dữ liệu · Mạng máy tính & Trí tuệ nhân tạo',
    eyebrow: 'CÔNG NGHỆ · LỚP 12',
    grade: 'SẮP RA MẮT · MẪU KỆ',
    category: 'tech',
    live: false,
    themeColor: '#193d44',
    coverBg: '#193d44',
    coverInk: '#eef5f3',
    accentColor: '#56c2b6',
    spineColor: '#10292e',
    fontFamily: "'Chakra Petch', sans-serif",
    thickness: 46,
    width: 242,
    height: 350,
    description:
      'Trực quan hóa thuật toán tìm kiếm, cây nhị phân và luồng gói tin TCP/IP trong không gian 3D sinh động.',
    chapters: [
      { num: '01', title: 'Máy tính và Xã hội tri thức', pages: 'Sắp ra mắt' },
      { num: '02', title: 'Mạng máy tính & Giao thức truyền tin', pages: 'Sắp ra mắt' },
    ],
    artKind: 'informatics',
    spreads: [],
  },
  {
    id: 'lich-su',
    title: 'Lịch Sử',
    spineTitle: 'LỊCH SỬ 12',
    subtitle: 'Dòng thời gian không gian · Bản đồ chiến dịch & Tư liệu',
    eyebrow: 'KHOA HỌC XÃ HỘI · LỚP 12',
    grade: 'SẮP RA MẮT · MẪU KỆ',
    category: 'social',
    live: false,
    themeColor: '#523923',
    coverBg: '#523923',
    coverInk: '#f4ece0',
    accentColor: '#cfa35a',
    spineColor: '#3b2818',
    fontFamily: "'Fraunces', serif",
    thickness: 48,
    width: 244,
    height: 352,
    description:
      'Lần theo dòng lịch sử hiện đại qua bản đồ địa hình 3D nổi, mốc thời gian tương tác và hệ thống tư liệu ảnh gốc.',
    chapters: [
      { num: '01', title: 'Thế giới trong và sau Chiến tranh lạnh', pages: 'Sắp ra mắt' },
      { num: '02', title: 'ASEAN: Những chặng đường lịch sử', pages: 'Sắp ra mắt' },
    ],
    artKind: 'history',
    spreads: [],
  },
];
