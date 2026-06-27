// ==========================================
// Seed Data - Sample data for first-time users
// ==========================================

import { CalendarEvent, Task, Note, TimeBlock } from './types';
import { v4 as uuid } from 'uuid';
import { format, addDays, setHours, setMinutes } from 'date-fns';

function dt(dayOffset: number, hour: number, minute = 0): string {
  return setMinutes(setHours(addDays(new Date(), dayOffset), hour), minute).toISOString();
}

function dateStr(dayOffset: number): string {
  return format(addDays(new Date(), dayOffset), 'yyyy-MM-dd');
}

const now = new Date().toISOString();

export const SEED_EVENTS: CalendarEvent[] = [
  // Lịch dạy cố định Thứ 3 hàng tuần
  {
    id: uuid(), title: 'Giảng dạy - Tiết 1-3',
    description: 'Lịch giảng dạy cố định ca sáng (Tiết 1 -> Tiết 3)', category: 'teaching',
    startTime: dt(0, 7, 0), endTime: dt(0, 9, 50), isRecurring: true, recurringPattern: 'weekly',
    color: '#6366f1', reminders: [15, 30], location: 'Phòng học lý thuyết', createdAt: now, updatedAt: now,
  },
  {
    id: uuid(), title: 'Giảng dạy - Tiết 6-8',
    description: 'Lịch giảng dạy cố định ca chiều (Tiết 6 -> Tiết 8)', category: 'teaching',
    startTime: dt(0, 13, 0), endTime: dt(0, 15, 50), isRecurring: true, recurringPattern: 'weekly',
    color: '#6366f1', reminders: [15, 30], location: 'Phòng học lý thuyết/Lab', createdAt: now, updatedAt: now,
  },

  // Lịch dạy cố định Thứ 6 hàng tuần
  {
    id: uuid(), title: 'Giảng dạy - Tiết 1-5',
    description: 'Lịch giảng dạy cố định cả sáng thứ 6 (Tiết 1 -> Tiết 5)', category: 'teaching',
    startTime: dt(3, 7, 0), endTime: dt(3, 11, 30), isRecurring: true, recurringPattern: 'weekly',
    color: '#6366f1', reminders: [15, 30], location: 'Phòng học chuyên đề', createdAt: now, updatedAt: now,
  },
  {
    id: uuid(), title: 'Giảng dạy - Tiết 6-10',
    description: 'Lịch giảng dạy cố định ca chiều thứ 6 (Tiết 6 -> Tiết 10)', category: 'teaching',
    startTime: dt(3, 13, 0), endTime: dt(3, 17, 30), isRecurring: true, recurringPattern: 'weekly',
    color: '#6366f1', reminders: [15, 30], location: 'Phòng máy thực hành', createdAt: now, updatedAt: now,
  },

  // Hoạt động thể thao linh hoạt
  {
    id: uuid(), title: 'Chơi bóng rổ (Thứ 4 - Linh hoạt)',
    description: 'Chơi bóng rổ giải trí nâng cao sức khỏe (Có thể bỏ qua nếu bận việc khác)', category: 'sports',
    startTime: dt(1, 13, 0), endTime: dt(1, 15, 50), isRecurring: true, recurringPattern: 'weekly',
    color: '#14b8a6', reminders: [15], location: 'Sân bóng rổ trường', createdAt: now, updatedAt: now,
  },
  {
    id: uuid(), title: 'Chơi cầu lông (Thứ 5 - Linh hoạt)',
    description: 'Chơi cầu lông giải trí nâng cao sức khỏe (Có thể bỏ qua nếu bận việc khác)', category: 'sports',
    startTime: dt(2, 13, 0), endTime: dt(2, 15, 50), isRecurring: true, recurringPattern: 'weekly',
    color: '#14b8a6', reminders: [15], location: 'Nhà thi đấu', createdAt: now, updatedAt: now,
  },

  // Công tác gác thi học kỳ cụ thể
  {
    id: uuid(), title: 'Gác thi - 2 ca chiều (28/5/2026)',
    description: 'Nhiệm vụ gác thi học kỳ ca chiều (Ca 1 & Ca 2)', category: 'examination',
    startTime: dt(2, 13, 0), endTime: dt(2, 17, 30), isRecurring: false,
    color: '#ef4444', reminders: [30, 60], location: 'Văn phòng Hội đồng thi', createdAt: now, updatedAt: now,
  },
  {
    id: uuid(), title: 'Gác thi - 2 ca chiều (3/6/2026)',
    description: 'Nhiệm vụ gác thi học kỳ ca chiều (Ca 1 & Ca 2)', category: 'examination',
    startTime: dt(8, 13, 0), endTime: dt(8, 17, 30), isRecurring: false,
    color: '#ef4444', reminders: [30, 60], location: 'Văn phòng Hội đồng thi', createdAt: now, updatedAt: now,
  },
  {
    id: uuid(), title: 'Gác thi môn Năng khiếu (Sáng 18/6/2026)',
    description: 'Nhiệm vụ gác thi môn Năng khiếu ca sáng bắt đầu từ 6h00', category: 'examination',
    startTime: dt(23, 6, 0), endTime: dt(23, 11, 30), isRecurring: false,
    color: '#ef4444', reminders: [30, 60], location: 'Khu vực thi năng khiếu', createdAt: now, updatedAt: now,
  },
  {
    id: uuid(), title: 'Họp triển khai công tác coi thi (Chiều 18/6/2026)',
    description: 'Họp triển khai hướng dẫn công tác coi thi đợt thi Năng khiếu chiều', category: 'meetings',
    startTime: dt(23, 13, 0), endTime: dt(23, 15, 0), isRecurring: false,
    color: '#3b82f6', reminders: [15], location: 'Phòng họp lầu 2', createdAt: now, updatedAt: now,
  },
];

export const SEED_TASKS: Task[] = [
  {
    id: uuid(), title: 'Cố vấn học tập (CVHT) - Đánh giá điểm rèn luyện',
    description: 'Tổ chức họp lớp và đánh giá điểm rèn luyện cấp lớp (Timeline từ 25/5 đến 31/5)',
    priority: 'high', status: 'in-progress', category: 'administrative',
    dueDate: dt(5, 23, 59), estimatedDuration: 240, energyRequired: 3,
    tags: ['cvht', 'renluyen', 'deadline'], subtasks: [
      { id: uuid(), title: 'Nhắc nhở lớp nộp tờ tự đánh giá & minh chứng', completed: true },
      { id: uuid(), title: 'Tổ chức họp lớp bình xét điểm rèn luyện trực tuyến', completed: true },
      { id: uuid(), title: 'Phê duyệt điểm rèn luyện của sinh viên trên hệ thống', completed: false },
      { id: uuid(), title: 'Xuất biên bản họp lớp và gửi nộp lên Văn phòng Khoa', completed: false },
    ],
    createdAt: now, updatedAt: now,
  },
  {
    id: uuid(), title: 'Khoa - Đánh giá điểm rèn luyện sinh viên',
    description: 'Hội đồng Khoa họp đánh giá và tổng hợp điểm rèn luyện sinh viên gửi Trường (Timeline từ 1/6 đến 8/6)',
    priority: 'high', status: 'todo', category: 'administrative',
    dueDate: dt(13, 23, 59), estimatedDuration: 180, energyRequired: 4,
    tags: ['khoa', 'renluyen', 'deadline'], subtasks: [
      { id: uuid(), title: 'Đi hò mấy lớp khác nộp biên bản họp lớp', completed: false },
      { id: uuid(), title: 'Xin lịch họp online cấp Khoa để chấm ĐRL', completed: false },
      { id: uuid(), title: 'Hò thêm một đợt nữa để các lớp nộp biên bản họp lớp đầy đủ', completed: false },
      { id: uuid(), title: 'Gom chữ ký của mấy sếp để nộp xuống Phòng CTSV', completed: false },
    ],
    createdAt: now, updatedAt: now,
  },
  {
    id: uuid(), title: 'Hoàn thành Chương sách chuyên khảo (Deadline viết sách)',
    description: 'Deadline hoàn tất viết và gửi bản thảo chương sách chuyên khảo chuyên môn',
    priority: 'critical', status: 'in-progress', category: 'research',
    dueDate: dt(2, 23, 59), estimatedDuration: 360, energyRequired: 5,
    tags: ['sach', 'vietlach', 'deadline'], subtasks: [
      { id: uuid(), title: 'Viết nháp nội dung chương chuyên môn chính', completed: true },
      { id: uuid(), title: 'Rà soát tài liệu tham khảo và định dạng chuẩn', completed: false },
      { id: uuid(), title: 'Gửi bản thảo cuối cho trưởng nhóm nghiên cứu/NXB', completed: false },
    ],
    createdAt: now, updatedAt: now,
  },
  {
    id: uuid(), title: 'Hoàn thành báo cáo NCKH cá nhân full',
    description: 'Nộp báo cáo nghiên cứu khoa học cá nhân đầy đủ (Hạn cuối tháng 6)',
    priority: 'high', status: 'in-progress', category: 'research',
    dueDate: dt(35, 23, 59), estimatedDuration: 900, energyRequired: 5,
    tags: ['nckh', 'baocao', 'deadline'], subtasks: [
      { id: uuid(), title: 'GĐ 1-3: Xây dựng mục tiêu, câu hỏi nghiên cứu & Outline Chương 1, 2, 3', completed: false },
      { id: uuid(), title: 'GĐ 4: Thu thập văn bản pháp luật hiện hành, bản án & án lệ thực tế', completed: false },
      { id: uuid(), title: 'GĐ 5: Phân tích bất cập, xung đột pháp luật & khoảng trống pháp lý', completed: false },
      { id: uuid(), title: 'GĐ 6: Viết bản thảo (Draft) phần thực trạng & giải pháp hoàn thiện', completed: false },
      { id: uuid(), title: 'GĐ 7-8: Soát lỗi Footnote trích dẫn, kiểm tra hiệu lực văn bản pháp luật', completed: false },
      { id: uuid(), title: 'GĐ 9: Định dạng mục lục, kiểm tra Turnitin & Kết xuất báo cáo hoàn chỉnh', completed: false },
    ],
    createdAt: now, updatedAt: now,
  },
  {
    id: uuid(), title: 'Viết tiểu luận tổng quan (Đang trễ - vướng NCKH SGU)',
    description: 'Tiểu luận tổng quan đang bị trễ. Dự kiến hoàn thành cuối tháng 6 hoặc cuối tháng 7 do đang tập trung giải quyết đề tài NCKH SGU.',
    priority: 'high', status: 'todo', category: 'research',
    dueDate: dt(35, 23, 59), estimatedDuration: 480, energyRequired: 4,
    tags: ['tieuluan', 'research', 'trehan'], subtasks: [
      { id: uuid(), title: 'GĐ 1-2: Lọc tài liệu (Luật, Án lệ, Bài báo Q1/Q2) & Lập Literature Matrix', completed: false },
      { id: uuid(), title: 'GĐ 3: Xây dựng Outline tiểu luận tổng quan & Mapping các luận điểm chính', completed: false },
      { id: uuid(), title: 'GĐ 5-6: Viết bản thảo chỉ rõ các khoảng trống pháp lý (Research Gaps)', completed: false },
      { id: uuid(), title: 'GĐ 7-9: Hoàn thiện footnote trích dẫn chuẩn APA & Kết xuất file nộp', completed: false },
    ],
    createdAt: now, updatedAt: now,
  },
  {
    id: uuid(), title: 'Thực hiện đề tài NCKH HUB (Sau hạn NCKH SGU)',
    description: 'Đề tài nghiên cứu khoa học cấp trường của HUB. Không nhớ rõ hạn cụ thể, chỉ nhớ thực hiện ngay sau khi nộp đề tài NCKH SGU.',
    priority: 'medium', status: 'todo', category: 'research',
    dueDate: dt(50, 23, 59), estimatedDuration: 600, energyRequired: 3,
    tags: ['nckh', 'hub', 'sau-sgu'], subtasks: [
      { id: uuid(), title: 'GĐ 1: Phân tích quyết định giao đề tài & Thống nhất Scope nghiên cứu', completed: false },
      { id: uuid(), title: 'GĐ 2: Thu thập tài liệu lý luận & Phác thảo Literature Matrix của HUB', completed: false },
      { id: uuid(), title: 'GĐ 3: Xây dựng Outline chi tiết & Chapter Roadmap trình Hội đồng HUB', completed: false },
      { id: uuid(), title: 'GĐ 4: Thiết kế công cụ & Thu thập văn bản/án lệ làm cơ sở dữ liệu pháp lý', completed: false },
      { id: uuid(), title: 'GĐ 9: Hoàn tất báo cáo tiến độ giai đoạn khởi động nộp HUB', completed: false },
    ],
    createdAt: now, updatedAt: now,
  },
];

export const SEED_NOTES: Note[] = [
  {
    id: uuid(), title: 'Kế hoạch giải quyết Đề tài NCKH SGU & HUB',
    content: `# Kế hoạch giải quyết Đề tài NCKH SGU & HUB\n\n## 1. Ưu tiên hàng đầu: NCKH SGU\n- Do đang vướng đề tài NCKH SGU nên các công việc khác như viết tiểu luận tổng quan sẽ được dời sang cuối tháng 6 hoặc cuối tháng 7.\n- **Mục tiêu**: Hoàn tất báo cáo NCKH SGU đầy đủ trước ngày 30/6/2026.\n\n## 2. Đề tài NCKH HUB\n- **Hạn chót**: Chưa rõ hạn cụ thể, chỉ nhớ là **sau thời gian deadline của NCKH SGU**.\n- **Kế hoạch**: Sẽ bắt đầu triển khai mạnh từ đầu tháng 7 sau khi đã nộp xong báo cáo NCKH SGU.\n\n## Ghi chú\n- Phải cân bằng thời gian nghiên cứu và lịch dạy cố định thứ 3, thứ 6 hàng tuần.`,
    category: 'research', tags: ['nckh', 'planning', 'priority'], linkedTaskIds: [],
    isPinned: true, createdAt: now, updatedAt: now,
  },
  {
    id: uuid(), title: 'Quy trình Nghiên cứu Pháp lý (Legal Research Workflow)',
    content: `# Legal Research Workflow - Quy trình Nghiên cứu Pháp lý ngành Luật\n\n## Giai đoạn 1 — Khởi tạo đề tài (Research Initialization)\nMục tiêu: làm rõ đề tài, tránh nghiên cứu lan man, xác định scope.\n### Checklist\n- Chọn vấn đề pháp lý (tranh chấp hợp đồng, AI và pháp luật, dữ liệu cá nhân, quyền sở hữu trí tuệ,...)\n- Xác định vấn đề nghiên cứu, câu hỏi nghiên cứu, mục tiêu nghiên cứu.\n### Output cần có\n- Tên đề tài tạm thời, research question, scope nghiên cứu.\n\n## Giai đoạn 2 — Literature Review (Tổng quan nghiên cứu)\nĐây là giai đoạn cực kỳ quan trọng ngành Luật.\n### Workflow\n1. **Thu thập tài liệu**: Luật, nghị định, thông tư, án lệ, bài báo khoa học, luận văn, sách chuyên khảo.\n2. **Phân loại tài liệu**: Chia theo lý luận, thực tiễn, quy định pháp luật, án lệ, quan điểm học giả.\n3. **Tạo Research Note**: Mỗi tài liệu cần tóm tắt, luận điểm chính, điểm có thể trích dẫn, citation.\n### Output cần có\n- **Literature Matrix**: Bảng tổng quan tài liệu (Tài liệu | Nội dung chính | Có dùng không).\n\n## Giai đoạn 3 — Xây khung nghiên cứu (Research Structure)\n### Workflow\n1. **Xây outline**: Chương 1 (Cơ sở lý luận), Chương 2 (Thực trạng pháp luật), Chương 3 (Giải pháp hoàn thiện).\n2. **Mapping luận điểm**: Mỗi chương cần luận điểm chính, dẫn chứng, căn cứ pháp luật, học giả hỗ trợ.\n### Output\n- Outline hoàn chỉnh, chapter roadmap.\n\n## Giai đoạn 4 — Thu thập dữ liệu pháp lý (Legal Data Collection)\n### Bao gồm\n1. **Văn bản pháp luật**: Luật, nghị định, thông tư.\n2. **Án lệ / vụ việc**: Case study, bản án, thực tiễn xét xử.\n3. **So sánh pháp luật**: So sánh pháp luật Việt Nam, nước ngoài và quốc tế.\n### Output\n- Legal evidence database, citation-ready materials.\n\n## Giai đoạn 5 — Phân tích pháp lý (Legal Analysis)\nĐây là phần deep work nặng nhất.\n### Workflow\n1. **Phân tích vấn đề**: Bất cập, xung đột pháp luật, khoảng trống pháp lý.\n2. **So sánh**: Luật hiện hành, thực tiễn áp dụng, quan điểm học giả.\n3. **Đưa luận điểm cá nhân**: Tạo giá trị học thuật cốt lõi.\n### Output\n- Legal arguments, analytical conclusions.\n\n## Giai đoạn 6 — Viết bản nháp (Draft Writing)\n### Quy tắc quan trọng\n- Không viết hoàn hảo ngay từ đầu. Nguyên tắc: *Bad draft > No draft*.\n### Workflow\n- Viết theo thứ tự: Phần dễ ➔ Phần có tài liệu sẵn ➔ Phần phân tích sau.\n- Không nên: Vừa viết vừa perfectionism, vừa viết vừa format.\n### Output\n- Complete first draft.\n\n## Giai đoạn 7 — Citation & Footnote (Academic Formatting)\nNgành Luật rất nặng phần này.\n### Workflow\n- Kiểm tra: Footnote, trích dẫn, nguồn luật, án lệ, format chuẩn.\n### Output\n- Citation-complete manuscript.\n\n## Giai đoạn 8 — Chỉnh sửa học thuật (Academic Revision)\n### Kiểm tra\n- Logic luận điểm, trùng lặp, flow học thuật, tính thuyết phục.\n- Đặc biệt ngành Luật: Kiểm tra hiệu lực văn bản, cập nhật pháp luật mới, thuật ngữ pháp lý.\n### Output\n- Near-final manuscript.\n\n## Giai đoạn 9 — Finalization (Submission Preparation)\n### Checklist\n- **Nội dung**: Đầy đủ chương, kết luận, tài liệu tham khảo.\n- **Kỹ thuật**: Format, numbering, mục lục, file naming chuẩn.\n### Output\n- Final submission file.`,
    category: 'research', tags: ['legal', 'workflow', 'research'], linkedTaskIds: [],
    isPinned: true, createdAt: now, updatedAt: now,
  },
  {
    id: uuid(), title: 'Sổ tay Đánh giá ĐRL cấp Khoa',
    content: `# Sổ tay Đánh giá Điểm rèn luyện cấp Khoa\n\n## Kế hoạch thực hiện & Mốc thời gian\n- **Thời gian họp Hội đồng Khoa**: Từ 1/6/2026 đến 8/6/2026.\n- **Mục tiêu**: Họp thông qua kết quả điểm rèn luyện cấp Khoa và gửi lên Trường (Phòng CTSV) đúng hạn.\n\n## Checklist công việc cấp Khoa\n- [ ] **Hò nhắc các lớp khác**: Đôn đốc các lớp chưa hoàn thành nộp biên bản họp lớp gấp.\n- [ ] **Nhắc nhở đợt cuối**: Hò thêm một đợt nữa để đảm bảo 100% các lớp nộp đầy đủ biên bản họp lớp và danh sách điểm rèn luyện.\n- [ ] **Xin lịch họp online**: Liên hệ xin lịch họp online cấp Khoa để tiến hành chấm và thông qua điểm rèn luyện Hội đồng Khoa.\n- [ ] **Gom chữ ký các sếp**: Gom chữ ký của các sếp (Ban chủ nhiệm Khoa/Lãnh đạo Hội đồng) vào biên bản tổng hợp của Khoa.\n- [ ] **Nộp Phòng CTSV**: Gửi biên bản tổng hợp điểm rèn luyện đã ký duyệt đầy đủ xuống Phòng CTSV.`,
    category: 'meeting', tags: ['khoa', 'renluyen', 'admin'], linkedTaskIds: [],
    isPinned: false, createdAt: now, updatedAt: now,
  },
  {
    id: uuid(), title: 'Lịch phân công coi thi học kỳ',
    content: `# Lịch phân công coi thi & Họp triển khai công tác thi\n\n## Các đợt gác thi sắp tới\n- **28/05/2026 (Chiều)**: Gác thi 2 ca từ 13:00 đến 17:30.\n- **03/06/2026 (Chiều)**: Gác thi 2 ca từ 13:00 đến 17:30.\n- **18/06/2026 (Cả ngày - Năng khiếu)**:\n  - **Sáng 06:00**: Bắt đầu ca gác thi môn năng khiếu.\n  - **Chiều 13:00**: Họp triển khai công tác coi thi năng khiếu đợt tiếp theo.\n\n## Quy chế cần nhớ\n- Có mặt trước giờ thi ít nhất 15-30 phút.\n- Ký tên vào danh sách cán bộ coi thi đầy đủ.\n- Nhắc nhở sinh viên không mang thiết bị di động vào phòng thi.`,
    category: 'general', tags: ['gacthi', 'exam', 'faculty'], linkedTaskIds: [],
    isPinned: false, createdAt: now, updatedAt: now,
  },
];

export const SEED_TIME_BLOCKS: TimeBlock[] = [
  // Thứ 3 (Hôm nay)
  {
    id: uuid(), type: 'teaching', title: 'Giảng dạy cố định - Tiết 1-3',
    startTime: dt(0, 7, 0), endTime: dt(0, 9, 50), date: dateStr(0),
    energyLevel: 4, isCompleted: true, createdAt: now,
  },
  {
    id: uuid(), type: 'recovery', title: 'Nghỉ trưa & Hồi phục',
    startTime: dt(0, 12, 0), endTime: dt(0, 13, 0), date: dateStr(0),
    energyLevel: 2, isCompleted: false, createdAt: now,
  },
  {
    id: uuid(), type: 'teaching', title: 'Giảng dạy cố định - Tiết 6-8',
    startTime: dt(0, 13, 0), endTime: dt(0, 15, 50), date: dateStr(0),
    energyLevel: 4, isCompleted: false, createdAt: now,
  },
  {
    id: uuid(), type: 'admin-work', title: 'CVHT - Đánh giá ĐRL lớp',
    startTime: dt(0, 16, 0), endTime: dt(0, 17, 30), date: dateStr(0),
    energyLevel: 2, isCompleted: false, createdAt: now,
  },

  // Thứ 4 (Ngày mai)
  {
    id: uuid(), type: 'deep-work', title: 'Tập trung viết sách chuyên khảo',
    startTime: dt(1, 8, 0), endTime: dt(1, 11, 30), date: dateStr(1),
    energyLevel: 5, isCompleted: false, createdAt: now,
  },
  {
    id: uuid(), type: 'recovery', title: 'Nghỉ trưa & Hồi phục',
    startTime: dt(1, 12, 0), endTime: dt(1, 13, 0), date: dateStr(1),
    energyLevel: 2, isCompleted: false, createdAt: now,
  },
  {
    id: uuid(), type: 'recovery', title: 'Thể thao - Bóng rổ (Linh hoạt)',
    startTime: dt(1, 13, 0), endTime: dt(1, 15, 50), date: dateStr(1),
    energyLevel: 3, isCompleted: false, createdAt: now,
  },
  {
    id: uuid(), type: 'light-work', title: 'Hành chính & Trả lời email',
    startTime: dt(1, 16, 0), endTime: dt(1, 17, 0), date: dateStr(1),
    energyLevel: 2, isCompleted: false, createdAt: now,
  },

  // Thứ 5 (Ngày kia)
  {
    id: uuid(), type: 'deep-work', title: 'Hoàn thiện sách chuyên khảo',
    startTime: dt(2, 8, 0), endTime: dt(2, 11, 30), date: dateStr(2),
    energyLevel: 5, isCompleted: false, createdAt: now,
  },
  {
    id: uuid(), type: 'recovery', title: 'Nghỉ trưa & Hồi phục',
    startTime: dt(2, 12, 0), endTime: dt(2, 13, 0), date: dateStr(2),
    energyLevel: 2, isCompleted: false, createdAt: now,
  },
  {
    id: uuid(), type: 'meetings', title: 'Coi thi học kỳ - Ca 1 & 2 Chiều',
    startTime: dt(2, 13, 0), endTime: dt(2, 17, 30), date: dateStr(2),
    energyLevel: 3, isCompleted: false, createdAt: now,
  },
];

export function seedDataIfEmpty(force = false): void {
  if (typeof window === 'undefined') return;

  const hasData = localStorage.getItem('qltg_events');

  // Tuyệt đối KHÔNG ghi đè nếu đã có dữ liệu trong máy người dùng, trừ khi họ nhấn nút reset ép buộc (force === true)
  if (hasData && !force) return;

  localStorage.setItem('qltg_events', JSON.stringify(SEED_EVENTS));
  localStorage.setItem('qltg_tasks', JSON.stringify(SEED_TASKS));
  localStorage.setItem('qltg_notes', JSON.stringify(SEED_NOTES));
  localStorage.setItem('qltg_time_blocks', JSON.stringify(SEED_TIME_BLOCKS));
  localStorage.setItem('qltg_seeded_user_data_2026_v7', 'true');
  localStorage.setItem('qltg_stats', JSON.stringify({
    tasksCompletedToday: 0,
    tasksCompletedThisWeek: 0,
    currentStreak: 0,
    longestStreak: 0,
    deepWorkHoursToday: 0,
    deepWorkHoursThisWeek: 0,
    workloadBalanceScore: 100,
    burnoutRiskLevel: 'low',
  }));
}
