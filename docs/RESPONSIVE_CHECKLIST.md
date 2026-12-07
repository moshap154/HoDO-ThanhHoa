# Responsive Testing Checklist

## Mobile Testing (< 640px)

### Navigation
- [ ] Mobile menu toggle visible and functional
- [ ] Hamburger icon changes to X when open
- [ ] Navigation items stack vertically
- [ ] Touch targets minimum 44px × 44px

### Layout
- [ ] Content scrolls properly
- [ ] No horizontal scroll on main content
- [ ] Font sizes readable (minimum 16px for body)
- [ ] Images scale correctly

### Forms & Inputs
- [ ] Form fields full width
- [ ] Large touch targets for buttons
- [ ] Keyboard doesn't obscure fields
- [ ] Proper focus indicators

### Performance
- [ ] Fast initial load
- [ ] Smooth scrolling
- [ ] No content layout shifts

## Tablet Testing (640px - 1024px)

### Layout
- [ ] Grid layouts adjust columns
- [ ] Navigation responsive but desktop-style
- [ ] Images scale properly
- [ ] Spacing adjusts for tablet

### Components
- [ ] Cards/tablets responsive
- [ ] Modal/dialogs centered
- [ ] Navigation items accessible
- [ ] Touch targets adequate

## Desktop Testing (> 1024px)

### Layout
- [ ] Full-width layouts
- [ ] Multi-column content
- [ ] Proper spacing and margins
- [ ] Fixed header/footer

### Navigation
- [ ] Horizontal navigation visible
- [ ] Dropdown menus functional
- [ ] Search bar accessible
- [ ] Breadcrumb trails visible

### Performance
- [ ] Fast load times
- [ ] Smooth animations
- [ ] Efficient resource usage

## Cross-Device Testing

### Consistency
- [ ] Colors and branding consistent
- [ ] Typography scales appropriately
- [ ] Spacing maintains hierarchy
- [ ] Interactive elements behave similarly

### Accessibility
- [ ] ARIA labels present
- [ ] Keyboard navigation works
- [ ] Screen reader friendly
- [ ] High contrast mode supported

### Browser Testing
- [ ] Chrome
- [ ] Safari
- [ ] Firefox
- [ ] Edge

## Performance Metrics
- [ ] First Contentful Paint < 1.5s
- [ ] Largest Contentful Paint < 2.5s
- [ ] First Input Delay < 100ms
- [ ] Cumulative Layout Shift < 0.1

## Testing Tools
- [ ] Chrome DevTools Device Mode
- [ ] Lighthouse audit
- [ ] WebPageTest.org
- [ ] BrowserStack (if available)

## Notes
- Test on actual devices when possible
- Check both portrait and landscape orientations
- Test with slow network conditions
- Verify accessibility with keyboard only