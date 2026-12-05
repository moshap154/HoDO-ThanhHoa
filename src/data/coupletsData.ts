export interface CulturalCouplet {
  id: string;
  status: 'confirmed' | 'pending' | 'draft';

  // Left couplet (tả)
  left: {
    vietnamese: string;
    hanNom: string;
    phonetic: string;
    meaning: string;
    explanation: string;
  };

  // Right couplet (hữu)
  right: {
    vietnamese: string;
    hanNom: string;
    phonetic: string;
    meaning: string;
    explanation: string;
  };

  // General information
  category: 'ancestral' | 'virtue' | 'education' | 'prosperity';
  usage: string;
  culturalNote?: string;
}

export const confirmedCouplets: CulturalCouplet[] = [
  {
    id: 'do_toc_tu_duong',
    status: 'confirmed',
    category: 'ancestral',
    usage: 'Dùng cho nhà thờ họ Đỗ',
    left: {
      vietnamese: 'Tổ Đức Lưu Quang',
      hanNom: '祖德流光',
      phonetic: 'Tổ Đức Lưu Quang',
      meaning: 'Ánh sáng của đức tổ tiên',
      explanation: 'Cổ xưa, tổ tiên ta để lại đức độ sáng ngời, truyền qua các đời'
    },
    right: {
      vietnamese: 'Tôn Công Kế Thừa',
      hanNom: '宗功繼承',
      phonetic: 'Tôn Công Kế Thừa',
      meaning: 'Công đếng được kế thừa',
      explanation: 'Công ơn của tổ tiên được con cháu tiếp nối, phát huy'
    }
  }
];

export const pendingCouplets: CulturalCouplet[] = [
  {
    id: 'duc_hanh_phu_gia',
    status: 'pending',
    category: 'virtue',
    usage: 'Khuyên khích đức hạnh',
    left: {
      vietnamese: 'Hạnh Phúc Gia Đình',
      hanNom: '幸家庭',
      phonetic: 'Hạnh Phúc Gia Đình',
      meaning: 'Hạnh phúc trong gia đình',
      explanation: 'Cần xác minh nguồn gốc và độ chính xác của câu Hán'
    },
    right: {
      vietnamese: 'An Lạc Tổ Tiên',
      hanNom: '安樂祖先',
      phonetic: 'An Lạc Tổ Tiên',
      meaning: 'An lạc tổ tiên',
      explanation: 'Cần xác minh ý nghĩa văn hóa và tính chính xác'
    },
    culturalNote: 'CẦN TRƯỞNG TỘC XÁC NHẬN NỘI DUNG VĂN HÓA'
  }
];

export const draftCouplets: CulturalCouplet[] = [
  {
    id: 'van_hoa_truyen_thong',
    status: 'draft',
    category: 'education',
    usage: 'Bảo tồn văn hóa',
    left: {
      vietnamese: 'Văn Hóa Truyền Thống',
      hanNom: '文化傳統',
      phonetic: 'Văn Hóa Truyền Thống',
      meaning: 'Di sản văn hóa',
      explanation: 'Ghi chú nội dung: Chưa hoàn thiện, cần thêm nghiên cứu'
    },
    right: {
      vietnamese: 'Đạo Đức Dạy Con',
      hanNom: '道德教孫',
      phonetic: 'Đạo Đức Dạy Con',
      meaning: 'Đạo đức dạy dỗ con cháu',
      explanation: 'Ghi chú nội dung: Chưa hoàn thiện'
    },
    culturalNote: 'NỘI DUNG NHÁP - CẦN NGHIÊN CỨU THÊM'
  }
];