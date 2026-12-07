# Phân tích Tách nhỏ App.tsx và ProfileDrawer.tsx

## Hiện trạng

### App.tsx (3061 dòng)
- **Số lượng useState/useEffect/useCallback**: 98
- **Số lượng tab conditionals**: 7 (dashboard, tree, directory, ancestral_hall, rituals, proposals, heritage, settings)
- **Vấn đề**: 
  - Component duy nhất quản lý toàn bộ state của ứng dụng
  - Xử lý authentication, navigation, data loading, tab rendering, user actions
  - State quá lớn và khó maintain

### ProfileDrawer.tsx (2896 dòng)
- **Số lượng useState/useEffect/useMemo**: 22
- **Vấn đề**:
  - Component đơn cỡ lớn xử lý nhiều tab riêng biệt
  - Nhiều state inline editing độc lập
  - Logic QR code generation và print preview phức tạp

## Đề xuất Refactoring

### 1. App.tsx - Tách thành các hooks và providers

#### A. App Provider (giữ nguyên file chính)
```typescript
// src/hooks/useAppProvider.ts (mới)
export function useAppProvider() {
  // Authentication state
  // Navigation state
  // Global state management
}
```

#### B. Tab Components Container
```typescript
// src/components/TabContainer.tsx (mới)
export function TabContainer() {
  return (
    <main>
      {activeTab === 'dashboard' && <DashboardPage />}
      {activeTab === 'tree' && <TreeExplorer />}
      // ... các tab khác
    </main>
  );
}
```

#### C. Tách state hooks thành custom hooks
```typescript
// src/hooks/useAuthState.ts
// src/hooks/useDatasetState.ts
// src/hooks/useProposalState.ts
// src/hooks/useAncestralHallState.ts
// src/hooks/useSystemState.ts
```

### 2. ProfileDrawer.tsx - Tách thành các Tab Components

#### A. Profile Container (giữ nguyên giao diện)
```typescript
// src/components/ProfileDrawer/index.tsx (refactor)
export function ProfileDrawer({ ...props }) {
  const { activeTab, setActiveTab } = useProfileTabState();
  
  return (
    <div className="profile-drawer">
      <ProfileTabs activeTab={activeTab} onSelectTab={setActiveTab} />
      <ProfileContent activeTab={activeTab} {...props} />
    </div>
  );
}
```

#### B. Tab Components riêng biệt
```typescript
// src/components/ProfileDrawer/tabs/
- IdentityTab.tsx
- BioTab.tsx
- RelativesTab.tsx
- LegacyTab.tsx
- MediaTab.tsx
- SettingsTab.tsx
```

#### C. Tách state và logic
```typescript
// src/hooks/useProfileTabState.ts
// src/hooks/useQRCodeGeneration.ts
// src/hooks/usePrintPreview.ts
// src/hooks/useProfileEditing.ts
```

## Lợi ích dự kiến

### 1. Maintainability
- Code dễ hiểu và sửa lỗi
- Tách biệt trách nhiệm theo tính năng
- Test đơn vị dễ dàng hơn

### 2. Performance
- Tối ưu re-render bằng useMemo và useCallback
- Component nhỏ load nhanh hơn
- State quản lý hiệu quả

### 3. Scalability
- Dễ dàng thêm mới tab
- Component có thể tái sử dụng
- Logic tập trung vào domain riêng

## Rủi ro và Giải pháp

### Rủi ro 1: Breaking changes hiện tại
- **Giải pháp**: 
  - Giữ giao tiếp API cũ
  - Migration từng bước
  - Test unit đầy đủ

### Rủi ro 2: Performance regression
- **Giải pháp**:
  - Benchmark trước/sau refactor
  - Tối ưu memoization
  - React.memo cho component không thay đổi

### Rủi ro 3: State management phức tạp
- **Giải pháp**:
  - Sử dụng useReducer cho state phức tạp
  - Context API chia sẻ state
  - Local state cho component nhỏ

## Test bảo vệ hành vi

### 1. Component tests
```typescript
// Test cho App.tsx refactored
describe('App Provider', () => {
  test('authentication flow works', () => { ... });
  test('tab navigation works', () => { ... });
});

// Test cho ProfileDrawer refactored
describe('ProfileDrawer', () => {
  test('active tab switching works', () => { ... });
  test('QR generation works', () => { ... });
});
```

### 2. Integration tests
```typescript
// Test toàn luồng ứng dụng
test('user can navigate between tabs', () => {
  // Test từng bước trong luồng
});
```

### 3. Snapshot tests
```typescript
// Test UI không thay đổi không mong muốn
test('App renders correctly', () => {
  expect(wrapper).toMatchSnapshot();
});
```

## Kế hoạch triển khai

### Giai đoạn 1: Tách state hooks (2-3 ngày)
1. Tạo custom hooks cho mỗi domain state
2. Di chuyển state từ App.tsx vào hooks
3. Viết test cho từng hook

### Giai đoạn 2: Tách ProfileDrawer (3-4 ngày)
1. Tạo các Tab components
2. Tách QR và print preview logic
3. Test từng tab riêng biệt

### Giai đoạn 3: Tách App container (3-4 ngày)
1. Tạo TabContainer component
2. Tách Authentication logic
3. Integration test toàn bộ

### Giai đoạn 4: Optimization (1-2 ngày)
1. Performance tuning
2. Cleanup unused code
3. Final testing

## Quyết định

**Kết luận**: Có nên refactor?
- ✅ **Nên**: Component quá lớn (3000+ dòng), nhiều state hooks (98), khó maintain
- ✅ **Lợi ích lớn**: Maintainability, testability, scalability
- ⚠️ **Rủi ro thấp**: Có test bảo vệ, migration step-by-step

**Khuyến nghị**: Thực hiện refactor theo kế hoạch trên, tập trung vào:
1. Tách state hooks trước
2. Tách ProfileDrawer thành các tab components
3. Giữ compatibility với existing code
4. Test unit và integration đầy đủ