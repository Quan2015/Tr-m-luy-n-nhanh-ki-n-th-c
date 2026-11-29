import { AppData, Question, Subject, Topic } from '../types';
import {
  createDailyQuestsForDate,
  createDefaultAchievementProgress,
  createDefaultProfile,
} from '../utils/gamificationEngine';

export const DATA_SCHEMA_VERSION = 2;

export function createSampleData(): AppData {
  const baseDate = '2026-09-01T08:00:00.000Z';

  const subjects: Subject[] = [
    {
      id: 'sub_lich_su',
      name: 'Lịch sử',
      description: 'Kiến thức lịch sử thế giới và các nền văn minh tiêu biểu.',
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: 'sub_khoa_hoc',
      name: 'Khoa học tự nhiên',
      description: 'Vật lý, Hóa học, Sinh học và các hiện tượng tự nhiên phổ thông.',
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: 'sub_tieng_anh',
      name: 'Tiếng Anh',
      description: 'Từ vựng cốt lõi, cấu trúc ngữ pháp và cách dùng trong bài kiểm tra.',
      createdAt: baseDate,
      updatedAt: baseDate,
    },
  ];

  const topics: Topic[] = [
    {
      id: 'top_van_minh_co_dai',
      subjectId: 'sub_lich_su',
      name: 'Văn minh cổ đại',
      description:
        'Ôn tập các nền văn minh lớn thời cổ đại: Ai Cập, Lưỡng Hà, Ấn Độ, Trung Hoa, Hy Lạp và La Mã.',
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: 'top_kham_pha_tu_nhien',
      subjectId: 'sub_khoa_hoc',
      name: 'Khám phá thế giới tự nhiên',
      description:
        'Kiến thức nền tảng về hệ Mặt Trời, sinh học tế bào, vật chất và các hiện tượng vật lý thường gặp.',
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: 'top_vocab_grammar',
      subjectId: 'sub_tieng_anh',
      name: 'Vocabulary & Grammar',
      description:
        'Các thì cơ bản, câu điều kiện, giới từ, cụm động từ và từ vựng học thuật hay xuất hiện trong đề thi.',
      createdAt: baseDate,
      updatedAt: baseDate,
    },
  ];

  const questions: Question[] = [
    // BỘ 1: LỊCH SỬ – VĂN MINH CỔ ĐẠI (10 câu)
    {
      id: 'q_ls_01',
      topicId: 'top_van_minh_co_dai',
      content: 'Nền văn minh Ai Cập cổ đại hình thành và phát triển gắn liền với lưu vực con sông nào?',
      options: {
        A: 'Sông Nin',
        B: 'Sông Ấn và sông Hằng',
        C: 'Sông Ti-grơ và sông Ơ-phrát',
        D: 'Sông Hoàng Hà',
      },
      correctAnswer: 'A',
      explanation:
        'Sông Nin hằng năm bồi đắp phù sa màu mỡ, tạo điều kiện cho nông nghiệp phát triển, giúp hình thành nền văn minh Ai Cập cổ đại.',
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: 'q_ls_02',
      topicId: 'top_van_minh_co_dai',
      content: 'Cư dân Ai Cập cổ đại đã dùng nguyên liệu nào phổ biến nhất để viết chữ tượng hình?',
      options: {
        A: 'Thẻ tre',
        B: 'Giấy làm từ cây cói Pa-pi-rút',
        C: 'Đất sét nung',
        D: 'Lá cọ khô',
      },
      correctAnswer: 'B',
      explanation:
        'Người Ai Cập cổ đại ép thân cây cói Pa-pi-rút mọc ven sông Nin thành những tấm giấy mỏng để ghi chép bằng chữ tượng hình.',
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: 'q_ls_03',
      topicId: 'top_van_minh_co_dai',
      content: 'Bộ luật thành văn cổ xưa nổi tiếng nhất của vùng Lưỡng Hà cổ đại là bộ luật nào?',
      options: {
        A: 'Luật 12 bảng',
        B: 'Bộ luật Ma-nu',
        C: 'Bộ luật Ha-mu-ra-bi',
        D: 'Bộ luật Justinian',
      },
      correctAnswer: 'C',
      explanation:
        'Bộ luật Ha-mu-ra-bi của vương quốc Ba-bi-lon (Lưỡng Hà cổ đại) được khắc trên bia đá, quy định chi tiết nhiều mặt của đời sống xã hội.',
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: 'q_ls_04',
      topicId: 'top_van_minh_co_dai',
      content: 'Cư dân Ấn Độ cổ đại đã có đóng góp quan trọng nào cho toán học thế giới hiện nay?',
      options: {
        A: 'Sáng tạo hệ đếm thập phân và số 0',
        B: 'Sáng tạo hệ đếm cơ số 60',
        C: 'Phát minh định lý Py-ta-go',
        D: 'Sáng tạo chữ số La Mã',
      },
      correctAnswer: 'A',
      explanation:
        'Người Ấn Độ cổ đại sáng tạo ra hệ thống chữ số từ 0 đến 9 (đặc biệt là số 0), sau này truyền sang Ả Rập và phổ biến toàn cầu.',
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: 'q_ls_05',
      topicId: 'top_van_minh_co_dai',
      content: 'Tứ đại phát minh nổi tiếng của Trung Hoa cổ – trung đại bao gồm những thành tựu nào?',
      options: {
        A: 'Giấy, kỹ thuật in, la bàn, thuốc súng',
        B: 'Giấy, đồng hồ nước, la bàn, kính thiên văn',
        C: 'Tơ lụa, thuốc súng, xe ngựa, chữ giáp cốt',
        D: 'Kỹ thuật in, la bàn, bàn tính, gốm sứ',
      },
      correctAnswer: 'A',
      explanation:
        'Bốn phát minh lớn có ảnh hưởng sâu rộng đến lịch sử nhân loại của Trung Hoa là: kỹ thuật làm giấy, kỹ thuật in, la bàn và thuốc súng.',
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: 'q_ls_06',
      topicId: 'top_van_minh_co_dai',
      content: 'Đền Pác-tê-nông (Parthenon) là công trình kiến trúc kiệt xuất thuộc nền văn minh nào?',
      options: {
        A: 'La Mã cổ đại',
        B: 'Hy Lạp cổ đại',
        C: 'Ai Cập cổ đại',
        D: 'Lưỡng Hà cổ đại',
      },
      correctAnswer: 'B',
      explanation:
        'Đền Pác-tê-nông được xây dựng trên đồi Acropolis ở thành bang A-ten (Hy Lạp cổ đại) để thờ nữ thần Athena.',
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: 'q_ls_07',
      topicId: 'top_van_minh_co_dai',
      content: 'Đấu trường Cô-li-dê (Colosseum) là biểu tượng kiến trúc nổi tiếng của nền văn minh nào?',
      options: {
        A: 'Hy Lạp cổ đại',
        B: 'Ba Tư cổ đại',
        C: 'La Mã cổ đại',
        D: 'Ấn Độ cổ đại',
      },
      correctAnswer: 'C',
      explanation:
        'Đấu trường Cô-li-dê được xây dựng tại thành Rô-ma vào thế kỷ I sau Công nguyên, thể hiện trình độ xây dựng mái vòm và bê tông của người La Mã.',
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: 'q_ls_08',
      topicId: 'top_van_minh_co_dai',
      content: 'Chữ viết đầu tiên của người Lưỡng Hà cổ đại có tên gọi là gì?',
      options: {
        A: 'Chữ hình nêm (chữ tiết hình)',
        B: 'Chữ giáp cốt',
        C: 'Chữ Phạn (Sanskrit)',
        D: 'Chữ cái La-tinh',
      },
      correctAnswer: 'A',
      explanation:
        'Người Xu-me ở Lưỡng Hà dùng que vót nhọn ấn lên bảng đất sét ướt, tạo nên các nét giống hình chiếc nêm nên gọi là chữ hình nêm.',
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: 'q_ls_09',
      topicId: 'top_van_minh_co_dai',
      content: 'Thể chế dân chủ cổ đại điển hình gắn liền với thành bang nào ở Hy Lạp?',
      options: {
        A: 'Xpác (Sparta)',
        B: 'A-ten (Athens)',
        C: 'Tơ-roa (Troy)',
        D: 'Cô-rin-tô (Corinth)',
      },
      correctAnswer: 'B',
      explanation:
        'Thành bang A-ten phát triển mô hình dân chủ chủ nô điển hình, nơi công dân tự do trực tiếp tham gia Đại hội nhân dân quyết định việc chung.',
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: 'q_ls_10',
      topicId: 'top_van_minh_co_dai',
      content: 'Kim tự tháp Kê-ốp (Khufu) ở Ai Cập được xây dựng chủ yếu với mục đích gì?',
      options: {
        A: 'Đài quan sát thiên văn',
        B: 'Cung điện của Pha-ra-ông',
        C: 'Lăng mộ của Pha-ra-ông',
        D: 'Kho dự trữ lương thực',
      },
      correctAnswer: 'C',
      explanation:
        'Người Ai Cập cổ đại tin vào sự bất tử của linh hồn nên xây dựng các kim tự tháp đồ sộ làm lăng mộ an táng các Pha-ra-ông.',
      createdAt: baseDate,
      updatedAt: baseDate,
    },

    // BỘ 2: KHOA HỌC – KHÁM PHÁ THẾ GIỚI TỰ NHIÊN (10 câu)
    {
      id: 'q_kh_01',
      topicId: 'top_kham_pha_tu_nhien',
      content: 'Khí nào chiếm tỷ lệ thể tích lớn nhất trong khí quyển Trái Đất?',
      options: {
        A: 'Khí Ô-xy (O₂)',
        B: 'Khí Ni-tơ (N₂)',
        C: 'Khí Các-bon đi-ô-xít (CO₂)',
        D: 'Khí Ác-gông (Ar)',
      },
      correctAnswer: 'B',
      explanation:
        'Khí quyển Trái Đất gồm khoảng 78% khí Ni-tơ, khoảng 21% khí Ô-xy và khoảng 1% các khí khác như Argon, CO₂ và hơi nước.',
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: 'q_kh_02',
      topicId: 'top_kham_pha_tu_nhien',
      content: 'Bào quan nào trong tế bào thực vật trực tiếp thực hiện quá trình quang hợp?',
      options: {
        A: 'Ti thể',
        B: 'Lục lạp',
        C: 'Không bào',
        D: 'Nhân tế bào',
      },
      correctAnswer: 'B',
      explanation:
        'Lục lạp chứa sắc tố diệp lục giúp hấp thụ năng lượng ánh sáng mặt trời để chuyển hóa nước và CO₂ thành chất hữu cơ và khí O₂.',
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: 'q_kh_03',
      topicId: 'top_kham_pha_tu_nhien',
      content: 'Ở áp suất khí quyển tiêu chuẩn (1 atm), nước tinh khiết sôi ở nhiệt độ bao nhiêu?',
      options: {
        A: '90°C',
        B: '95°C',
        C: '100°C',
        D: '105°C',
      },
      correctAnswer: 'C',
      explanation:
        'Ở áp suất tiêu chuẩn 1 atm (tại mực nước biển), nước tinh khiết đóng băng ở 0°C và sôi ở 100°C.',
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: 'q_kh_04',
      topicId: 'top_kham_pha_tu_nhien',
      content: 'Hành tinh nào có kích thước lớn nhất trong Hệ Mặt Trời?',
      options: {
        A: 'Sao Thổ (Saturn)',
        B: 'Sao Mộc (Jupiter)',
        C: 'Sao Hải Vương (Neptune)',
        D: 'Sao Hỏa (Mars)',
      },
      correctAnswer: 'B',
      explanation:
        'Sao Mộc là hành tinh khí khổng lồ lớn nhất Hệ Mặt Trời, có đường kính gấp khoảng 11 lần đường kính Trái Đất.',
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: 'q_kh_05',
      topicId: 'top_kham_pha_tu_nhien',
      content: 'Đơn vị đo lực trong Hệ đo lường quốc tế (SI) là gì?',
      options: {
        A: 'Jun (J)',
        B: 'Oát (W)',
        C: 'Niu-tơn (N)',
        D: 'Pát-xcan (Pa)',
      },
      correctAnswer: 'C',
      explanation:
        'Lực được đo bằng Niu-tơn (ký hiệu N), đặt theo tên nhà vật lý Isaac Newton. Jun đo công/năng lượng, Oát đo công suất, Pát-xcan đo áp suất.',
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: 'q_kh_06',
      topicId: 'top_kham_pha_tu_nhien',
      content: 'Hiện tượng nước bay hơi, ngưng tụ thành mây rồi rơi xuống thành mưa gọi là gì?',
      options: {
        A: 'Sự thẩm thấu',
        B: 'Vòng tuần hoàn của nước',
        C: 'Hiệu ứng nhà kính',
        D: 'Sự đối lưu nhiệt',
      },
      correctAnswer: 'B',
      explanation:
        'Vòng tuần hoàn nước mô tả sự luân chuyển liên tục của nước giữa đại dương, khí quyển và đất liền qua các quá trình bay hơi, ngưng tụ và giáng thủy.',
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: 'q_kh_07',
      topicId: 'top_kham_pha_tu_nhien',
      content: 'Ánh sáng truyền đi nhanh nhất trong môi trường nào sau đây?',
      options: {
        A: 'Nước tinh khiết',
        B: 'Thủy tinh trong suốt',
        C: 'Chân không',
        D: 'Không khí ẩm',
      },
      correctAnswer: 'C',
      explanation:
        'Trong chân không, ánh sáng đạt vận tốc lớn nhất khoảng 300.000 km/s. Khi đi vào môi trường vật chất như nước hay thủy tinh, vận tốc ánh sáng giảm đi.',
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: 'q_kh_08',
      topicId: 'top_kham_pha_tu_nhien',
      content: 'Loại tế bào máu nào có chức năng chính là vận chuyển khí ô-xy từ phổi đến các cơ quan?',
      options: {
        A: 'Bạch cầu',
        B: 'Hồng cầu',
        C: 'Tiểu cầu',
        D: 'Huyết tương',
      },
      correctAnswer: 'B',
      explanation:
        'Hồng cầu chứa huyết sắc tố hemoglobin có khả năng kết hợp thuận nghịch với ô-xy để đưa ô-xy từ phổi tới các mô trong cơ thể.',
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: 'q_kh_09',
      topicId: 'top_kham_pha_tu_nhien',
      content: 'Kim loại nào tồn tại ở thể lỏng trong điều kiện nhiệt độ phòng (khoảng 25°C)?',
      options: {
        A: 'Nhôm (Al)',
        B: 'Đồng (Cu)',
        C: 'Thủy ngân (Hg)',
        D: 'Kẽm (Zn)',
      },
      correctAnswer: 'C',
      explanation:
        'Thủy ngân (Hg) có nhiệt độ nóng chảy là -38,8°C nên ở nhiệt độ phòng nó là kim loại duy nhất ở trạng thái lỏng.',
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: 'q_kh_10',
      topicId: 'top_kham_pha_tu_nhien',
      content: 'Vì sao chúng ta thường nhìn thấy tia chớp trước khi nghe thấy tiếng sấm?',
      options: {
        A: 'Vì tia chớp luôn xảy ra trước tiếng sấm vài giây',
        B: 'Vì tốc độ ánh sáng lớn hơn rất nhiều so với tốc độ âm thanh',
        C: 'Vì mắt người phản xạ nhanh hơn tai người',
        D: 'Vì mây cản trở âm thanh không cho truyền xuống đất',
      },
      correctAnswer: 'B',
      explanation:
        'Tia chớp và tiếng sấm phát sinh gần như đồng thời, nhưng tốc độ ánh sáng (~300.000 km/s) nhanh hơn rất nhiều so với tốc độ âm thanh trong không khí (~340 m/s).',
      createdAt: baseDate,
      updatedAt: baseDate,
    },

    // BỘ 3: TIẾNG ANH – VOCABULARY & GRAMMAR (10 câu)
    {
      id: 'q_en_01',
      topicId: 'top_vocab_grammar',
      content: 'Chọn đáp án đúng hoàn thành câu: "She ____ to school by bicycle every morning."',
      options: {
        A: 'go',
        B: 'goes',
        C: 'going',
        D: 'went',
      },
      correctAnswer: 'B',
      explanation:
        'Trạng từ "every morning" diễn tả thói quen ở hiện tại đơn. Chủ ngữ số ít "She" nên động từ "go" thêm "-es" thành "goes".',
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: 'q_en_02',
      topicId: 'top_vocab_grammar',
      content: 'Chọn đáp án đúng cho câu điều kiện loại 1: "If it rains tomorrow, we ____ at home."',
      options: {
        A: 'stay',
        B: 'stayed',
        C: 'will stay',
        D: 'would stay',
      },
      correctAnswer: 'C',
      explanation:
        'Câu điều kiện loại 1 diễn tả sự việc có thể xảy ra ở tương lai: If + S + V(hiện tại đơn), S + will + V(nguyên thể).',
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: 'q_en_03',
      topicId: 'top_vocab_grammar',
      content: 'Chọn từ gần nghĩa nhất (synonym) với từ "enormous":',
      options: {
        A: 'Tiny',
        B: 'Huge',
        C: 'Fragile',
        D: 'Ordinary',
      },
      correctAnswer: 'B',
      explanation:
        '"Enormous" có nghĩa là to lớn, khổng lồ, đồng nghĩa với "Huge". ("Tiny" = nhỏ bé, "Fragile" = dễ vỡ, "Ordinary" = bình thường).',
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: 'q_en_04',
      topicId: 'top_vocab_grammar',
      content: 'Chọn giới từ phù hợp: "My sister is very interested ____ learning astronomy."',
      options: {
        A: 'on',
        B: 'at',
        C: 'in',
        D: 'for',
      },
      correctAnswer: 'C',
      explanation:
        'Cấu trúc cố định "be interested in + V-ing/Noun" mang nghĩa hứng thú, quan tâm đến việc gì đó.',
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: 'q_en_05',
      topicId: 'top_vocab_grammar',
      content: 'Chọn dạng đúng của động từ: "They ____ their science project since last Monday."',
      options: {
        A: 'have worked on',
        B: 'worked on',
        C: 'work on',
        D: 'are working on',
      },
      correctAnswer: 'A',
      explanation:
        'Cụm thời gian "since last Monday" là dấu hiệu của thì hiện tại hoàn thành (have/has + V3/ed), diễn tả hành động bắt đầu trong quá khứ và kéo dài đến hiện tại.',
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: 'q_en_06',
      topicId: 'top_vocab_grammar',
      content: 'Cụm động từ "give up" trong câu "Never give up on your goals" có nghĩa là gì?',
      options: {
        A: 'Tiếp tục cố gắng',
        B: 'Từ bỏ',
        C: 'Trì hoãn',
        D: 'Chăm sóc',
      },
      correctAnswer: 'B',
      explanation:
        '"Give up" là cụm động từ phổ biến có nghĩa là từ bỏ, đầu hàng trước một việc gì đó.',
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: 'q_en_07',
      topicId: 'top_vocab_grammar',
      content: 'Chọn đáp án đúng cho câu bị động: "This historic bridge ____ in 1925."',
      options: {
        A: 'built',
        B: 'is built',
        C: 'was built',
        D: 'has built',
      },
      correctAnswer: 'C',
      explanation:
        'Có mốc thời gian xác định trong quá khứ "in 1925" và chủ ngữ vật "This historic bridge" nên dùng bị động quá khứ đơn: was/were + V3/ed.',
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: 'q_en_08',
      topicId: 'top_vocab_grammar',
      content: 'Chọn đáp án đúng: "Nam is ____ student in our study group."',
      options: {
        A: 'the more careful',
        B: 'the most careful',
        C: 'most careful',
        D: 'carefullest',
      },
      correctAnswer: 'B',
      explanation:
        '"Careful" là tính từ dài (2 âm tiết kết thúc bằng -ful) nên so sánh nhất dùng cấu trúc "the most + tính từ dài".',
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: 'q_en_09',
      topicId: 'top_vocab_grammar',
      content: 'Chọn từ thích hợp điền vào chỗ trống: "Could you please ____ the lights before leaving?"',
      options: {
        A: 'turn off',
        B: 'turn up',
        C: 'take off',
        D: 'look after',
      },
      correctAnswer: 'A',
      explanation:
        '"Turn off" nghĩa là tắt (đèn, thiết bị điện). "Turn up" = xuất hiện/vặn to, "Take off" = cất cánh/cởi ra, "Look after" = chăm sóc.',
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: 'q_en_10',
      topicId: 'top_vocab_grammar',
      content: 'Chọn từ trái nghĩa (antonym) với từ "accurate":',
      options: {
        A: 'Exact',
        B: 'Correct',
        C: 'Inaccurate',
        D: 'Careful',
      },
      correctAnswer: 'C',
      explanation:
        '"Accurate" nghĩa là chính xác; thêm tiền tố phủ định "in-" tạo thành "inaccurate" (không chính xác).',
      createdAt: baseDate,
      updatedAt: baseDate,
    },
  ];

  return {
    version: DATA_SCHEMA_VERSION,
    subjects,
    topics,
    questions,
    questionStats: {},
    sessionHistory: [],
    appSettings: {
      defaultQuestionCount: 10,
      defaultTimeLimit: 0,
    },
    profile: createDefaultProfile(),
    xp: 0,
    level: 1,
    streak: { current: 0, longest: 0, lastStudyDate: null },
    studyCalendar: {},
    achievements: {},
    achievementProgress: createDefaultAchievementProgress(),
    dailyQuests: createDailyQuestsForDate(),
    personalRecords: {
      bestSessionCorrect: 0,
      longestSessionSeconds: 0,
      longestStreak: 0,
      highestAccuracy: 0,
      bestCombo: 0,
    },
  };
}
