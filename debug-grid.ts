import { commonResponsiveClasses } from './src/utils/responsive';

const gridClasses = Object.keys(commonResponsiveClasses)
  .filter(key => key.includes('grid'))
  .map(key => commonResponsiveClasses[key as keyof typeof commonResponsiveClasses]);

console.log('Grid classes:', gridClasses);
console.log('All keys:', Object.keys(commonResponsiveClasses));