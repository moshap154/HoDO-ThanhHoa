# Gia phả số dòng họ Đỗ Tự Huy - Thanh Hóa

## 📱 Responsive Design

Ứng dụng được thiết kế để hoạt động tốt trên mọi thiết bị:

### Breakpoints
- **Mobile**: < 640px ( phones )
- **Tablet**: 640px - 1024px ( tablets )
- **Desktop**: > 1024px ( desktops, laptops )

### Features
- 🔄 **Adaptive Layout**: Tự động điều chỉnh bố cục theo kích thước màn hình
- 🎯 **Touch Support**: Hỗ trợ thao tác chạm trên thiết bị di động
- 📐 **Responsive Typography**: Font size điều chỉnh theo viewport
- 🖼️ **Image Optimization**: Tự động lazy loading, responsive images
- ⚡ **Performance**: Code splitting cho load time tối ưu

### Testing
Chạy responsive tests:
```bash
npm test -- responsive-utils.test.ts
```

Manual testing:
1. Mở DevTools
2. Toggle device mode
3. Test các breakpoints: 390px, 768px, 1024px, 1440px
4. Kiểm tra:
   - Navigation menu
   - Component layout
   - Text readability
   - Touch interactions

### Best Practices
- Sử dụng Tailwind CSS responsive classes
- Mobile-first approach
- Touch-friendly targets (minimum 44px)
- Performance optimization with lazy loading

## 🏗️ Architecture

### Progressive Refactoring
- App.tsx: Đang được tách nhỏ thành các custom hooks
- ProfileDrawer: Đã tạo ProfileDrawerV2 với state management
- Components: Sử dụng Suspense cho code splitting

### Component Structure
```
src/
├── components/
│   ├── profile/          # Profile components
│   ├── ancestral-hall/   # Game components
│   └── ...
├── hooks/               # Custom hooks
├── utils/               # Utilities
└── types/              # TypeScript definitions
```

### State Management
- Custom hooks for reusable logic
- React Context for global state
- Local storage for offline support

## 🚀 Development

### Scripts
```bash
npm run dev      # Development server
npm run build    # Production build
npm run lint     # TypeScript checking
npm run test     # Test runner
```

### Technologies
- React 19
- TypeScript
- TailwindCSS
- Vite
- Firebase
- Vitest

## 🔒 Security

- Authentication: Firebase Auth
- Authorization: Role-based access control
- Data Privacy: PII filtering for guests
- Input Validation: Client & server-side

## 📊 Performance

- Bundle size: ~1.98MB (gzip: 564KB)
- Code splitting: Lazy loading heavy components
- Caching: Service Worker for PWA
- Optimization: Tree shaking, minification

## 📝 Documentation

- [MASTER_PROMPT.md](docs/MASTER_PROMPT.md) - Project guidelines
- [PRODUCT_REQUIREMENTS.md](docs/PRODUCT_REQUIREMENTS.md) - Requirements
- [BACKLOG.md](docs/BACKLOG.md) - Tasks and priorities
- [NHATKY.md](docs/NHATKY.md) - Daily progress logs