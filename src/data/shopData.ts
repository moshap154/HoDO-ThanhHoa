// Virtual Shop Data - Mock Items for Development

export interface ShopItem {
  id: string;
  name: string;
  nameVi: string;
  category: 'incense' | 'offerings' | 'memorial' | 'education' | 'cultural';
  description: string;
  descriptionVi: string;
  price: number; // Virtual currency units
  image?: string;
  quantity: number; // Available stock
  maxPerPurchase: number;
  isActive: boolean;
  tags: string[];
  culturalSignificance?: string;
}

export interface Transaction {
  id: string;
  userId: string;
  itemId: string;
  itemName: string;
  quantity: number;
  pricePerUnit: number;
  totalAmount: number;
  timestamp: string;
  status: 'pending' | 'completed' | 'failed';
  paymentMethod: 'virtual_currency' | 'offline';
  orderNumber: string;
}

export interface UserVirtualBalance {
  userId: string;
  balance: number;
  earned: number; // Total earned from contributions
  spent: number; // Total spent
  lastUpdated: string;
  transactions: Transaction[];
}

// Mock shop items - All using virtual currency only
export const SHOP_ITEMS: ShopItem[] = [
  // Incense Category
  {
    id: 'incense_basic',
    name: 'Basic Incense Set',
    nameVi: 'Bộ hương cơ bản',
    category: 'incense',
    description: 'Traditional incense set for ancestral worship',
    descriptionVi: 'Bộ hương truyền thống thờ cúng tổ tiên',
    price: 1000,
    quantity: 999,
    maxPerPurchase: 10,
    isActive: true,
    tags: ['traditional', 'basic', 'worship'],
    culturalSignificance: 'Loại hương truyền thống được sử dụng trong các nghi lễ thờ cúng tổ tiên'
  },
  {
    id: 'incense_premium',
    name: 'Premium Incense Set',
    nameVi: 'Bộ hương cao cấp',
    category: 'incense',
    description: 'High-quality incense with sandalwood fragrance',
    descriptionVi: 'Hương cao cấp với mùi hương trầm hương',
    price: 2500,
    quantity: 500,
    maxPerPurchase: 5,
    isActive: true,
    tags: ['premium', 'sandalwood', 'fragrant'],
    culturalSignificance: 'Hương thơm cao cấp dành cho các dịp đặc biệt như giỗ Tổ, lễ Tết'
  },

  // Offerings Category
  {
    id: 'offerings_fruits',
    name: 'Traditional Fruit Set',
    nameVi: 'Mâm ngũ quả truyền thống',
    category: 'offerings',
    description: 'Traditional five-fruit offering set',
    descriptionVi: 'Bộ mâm ngũ quả truyền thống',
    price: 3000,
    quantity: 200,
    maxPerPurchase: 3,
    isActive: true,
    tags: ['traditional', 'fruits', 'offering'],
    culturalSignificance: 'Mâm ngũ quả thể hiện lòng thành kính với tổ tiên, mỗi loại quả mang ý nghĩa riêng'
  },
  {
    id: 'offerings_flowers',
    name: 'Floral Offering Set',
    nameVi: 'Bộ hoa cúng truyền thống',
    category: 'offerings',
    description: 'Traditional flower arrangement for ancestral worship',
    descriptionVi: 'Bộ hoa cúng trang trọng, gồm hoa huệ, hoa cúc, hoa hồng',
    price: 1500,
    quantity: 300,
    maxPerPurchase: 5,
    isActive: true,
    tags: ['flowers', 'traditional', 'arrangement']
  },

  // Memorial Category
  {
    id: 'memorial_tablet',
    name: 'Memorial Tablet',
    nameVi: 'Bài vị gia tiên',
    category: 'memorial',
    description: 'Traditional wooden memorial tablet for ancestral worship',
    descriptionVi: 'Bài vị gia tiên bằng gỗ được chạm thủ công tinh xảo',
    price: 5000,
    quantity: 100,
    maxPerPurchase: 1,
    isActive: true,
    tags: ['memorial', 'wooden', 'traditional'],
    culturalSignificance: 'Bài vị là nơi thờ cúng tổ tiên, thể hiện lòng thành kính và sự tri ân'
  },
  {
    id: 'memorial_photo_frame',
    name: 'Ancestral Photo Frame',
    nameVi: 'Khung ảnh gia tiên',
    category: 'memorial',
    description: 'Decorative frame for ancestral photos',
    descriptionVi: 'Khung ảnh trang trí để ảnh gia tiên',
    price: 800,
    quantity: 500,
    maxPerPurchase: 5,
    isActive: true,
    tags: ['photo', 'frame', 'decorative']
  },

  // Education Category
  {
    id: 'education_book',
    name: 'Ancestral History Book',
    nameVi: 'Sử gia phả chi tiết',
    category: 'education',
    description: 'Complete family history and genealogy book',
    descriptionVi: 'Cuốn sách ghi chép đầy đủ lịch sử gia phả và nguồn gốc họ tộc',
    price: 10000,
    quantity: 50,
    maxPerPurchase: 1,
    isActive: true,
    tags: ['history', 'genealogy', 'book'],
    culturalSignificance: 'Giữ gìn và truyền lại lịch sử gia tộc cho các thế hệ sau'
  },
  {
    id: 'education_course',
    name: 'Traditional Culture Course',
    nameVi: 'Khóa học văn hóa truyền thống',
    category: 'education',
    description: 'Online course on Vietnamese ancestral traditions',
    descriptionVi: 'Khóa học trực tuyến về văn hóa thờ cúng tổ tiên của Việt Nam',
    price: 5000,
    quantity: 999,
    maxPerPurchase: 1,
    isActive: true,
    tags: ['education', 'culture', 'online']
  },

  // Cultural Category
  {
    id: 'cultural_calligraphy',
    name: 'Ancestral Blessing Calligraphy',
    nameVi: 'Thư pháp phúc tổ tiên',
    category: 'cultural',
    description: 'Handwritten calligraphy with ancestral blessings',
    descriptionVi: 'Thư pháp tay viết nội dung chúc phúc tổ tiên',
    price: 3000,
    quantity: 200,
    maxPerPurchase: 2,
    isActive: true,
    tags: ['calligraphy', 'blessing', 'handwritten'],
    culturalSignificance: 'Thư pháp truyền thống mang ý nghĩa may mắn, phúc lộc cho gia đình'
  },
  {
    id: 'cultural_music',
    name: 'Ancestral Music Collection',
    nameVi: 'Bộ nhạc tổ tiên',
    category: 'cultural',
    description: 'Traditional music for ancestral ceremonies',
    descriptionVi: 'Bộ nhạc truyền thống dùng trong các lễ cúng tổ tiên',
    price: 2000,
    quantity: 300,
    maxPerPurchase: 3,
    isActive: true,
    tags: ['music', 'traditional', 'ceremony']
  }
];

// Mock user balance
export const MOCK_USER_BALANCE: UserVirtualBalance = {
  userId: 'user1',
  balance: 15000,
  earned: 20000,
  spent: 5000,
  lastUpdated: new Date().toISOString(),
  transactions: [
    {
      id: 'txn_001',
      userId: 'user1',
      itemId: 'contribution_donation',
      itemName: 'Đóng góp tu bổ nhà thờ',
      quantity: 1,
      pricePerUnit: 5000,
      totalAmount: 5000,
      timestamp: '2024-12-01T10:00:00Z',
      status: 'completed',
      paymentMethod: 'virtual_currency',
      orderNumber: 'ORD20241201001'
    },
    {
      id: 'txn_002',
      userId: 'user1',
      itemId: 'incense_basic',
      itemName: 'Basic Incense Set',
      quantity: 2,
      pricePerUnit: 1000,
      totalAmount: 2000,
      timestamp: '2024-12-02T14:30:00Z',
      status: 'completed',
      paymentMethod: 'virtual_currency',
      orderNumber: 'ORD20241202001'
    }
  ]
};

// Contribution activities that earn virtual currency
export const CONTRIBUTION_ACTIVITIES = [
  {
    id: 'update_profile',
    name: 'Cập nhật thông tin cá nhân',
    nameVi: 'Cập nhật thông tin cá nhân',
    reward: 500,
    description: 'Hoàn thành hồ sơ cá nhân đầy đủ'
  },
  {
    id: 'add_relative',
    name: 'Thêm thông tin thân nhân',
    nameVi: 'Thêm thông tin thân nhân',
    reward: 1000,
    description: 'Thêm thông tin vợ/chồng, con cái'
  },
  {
    id: 'verify_information',
    name: 'Xác minh thông tin gia phả',
    nameVi: 'Xác minh thông tin gia phả',
    reward: 2000,
    description: 'Cung cấp bằng chứng xác minh thông tin'
  },
  {
    id: 'contribution_donation',
    name: 'Quyên góp tu bổ nhà thờ',
    nameVi: 'Quyên góp tu bổ nhà thờ',
    reward: 5000,
    description: 'Đóng góp công đức cho tu bổ nhà thờ họ'
  },
  {
    id: 'organize_event',
    name: 'Tổ chức sự kiện họ tộc',
    nameVi: 'Tổ chức sự kiện họ tộc',
    reward: 3000,
    description: 'Tổ chức lễ họp, giỗ Tết chung'
  }
];