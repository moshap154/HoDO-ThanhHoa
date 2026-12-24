// Simple test to verify responsive.ts compiles
import { getCurrentBreakpoint, breakpoints } from './src/utils/responsive';

console.log('Testing responsive utilities...');
console.log('Breakpoints:', breakpoints);
console.log('Current breakpoint for 1024px:', getCurrentBreakpoint(1024));
console.log('Test passed!');