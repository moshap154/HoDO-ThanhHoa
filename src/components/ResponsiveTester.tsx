import React, { useState, useEffect } from 'react';
import {
  ScreenSize,
  DeviceType,
  DEVICE_SCENARIOS,
  BREAKPOINTS,
  isElementVisible,
  RESPONSIVE_ISSUES
} from '../utils/responsiveTesting';
import { Smartphone, Tablet, Monitor, AlertCircle, CheckCircle } from 'lucide-react';

interface ResponsiveTesterProps {
  enabled?: boolean;
}

interface TestResult {
  device: DeviceType;
  passed: boolean;
  issues: string[];
  visibleElements: string[];
  timestamp: number;
}

const ResponsiveTester: React.FC<ResponsiveTesterProps> = ({ enabled = false }) => {
  const [currentDevice, setCurrentDevice] = useState<DeviceType>('desktop');
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  // Key elements to test for responsiveness
  const testElements = [
    { id: 'header', name: 'Header Navigation' },
    { id: 'main-content', name: 'Main Content Area' },
    { id: 'sidebar', name: 'Sidebar (if present)' },
    { id: 'family-tree', name: 'Family Tree View' },
    { id: 'member-profile', name: 'Member Profile Card' },
    { id: 'controls', name: 'Action Controls' },
  ];

  const runTests = async () => {
    if (!enabled) return;

    setIsRunning(true);
    const results: TestResult[] = [];

    // Test each device scenario
    for (const [deviceType, scenario] of Object.entries(DEVICE_SCENARIOS)) {
      const device = deviceType as DeviceType;

      // Simulate viewport change (in real implementation, you might use viewport units or actual device testing)
      const viewport = {
        width: scenario.width,
        height: scenario.height,
      };

      const issues: string[] = [];
      const visibleElements: string[] = [];

      // Check each test element
      testElements.forEach(element => {
        const domElement = document.getElementById(element.id);
        if (domElement) {
          const visibility = isElementVisible(domElement, viewport);
          visibleElements.push(`${element.name}: ${visibility.intersectionRatio.toFixed(2)} visible`);

          // Check for common responsive issues
          if (device === 'mobile') {
            if (visibility.intersectionRatio < 0.8) {
              issues.push(`${element.name}: Poor visibility on mobile`);
            }
          }
        } else {
          issues.push(`${element.name}: Element not found`);
        }
      });

      // Add device-specific issues
      const deviceIssues = RESPONSIVE_ISSUES[device];
      deviceIssues.forEach(issue => {
        // Check for actual issues based on current implementation
        if (device === 'mobile' && scenario.width < BREAKPOINTS.mobile) {
          issues.push(issue);
        }
      });

      results.push({
        device,
        passed: issues.length === 0,
        issues,
        visibleElements,
        timestamp: Date.now(),
      });

      // Add small delay between tests
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    setTestResults(results);
    setIsRunning(false);
  };

  const currentScenario = DEVICE_SCENARIOS[currentDevice];

  if (!enabled) {
    return null;
  }

  return (
    <div className="fixed top-4 right-4 bg-white dark:bg-stone-800 rounded-lg shadow-lg p-4 z-50 border border-stone-200 dark:border-stone-700">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <Monitor className="w-5 h-5" />
          Responsive Tester
        </h3>
        <button
          onClick={runTests}
          disabled={isRunning}
          className="px-3 py-1 bg-purple-600 text-white rounded hover:bg-purple-700 disabled:opacity-50 text-sm"
        >
          {isRunning ? 'Running...' : 'Run Tests'}
        </button>
      </div>

      {/* Device Selector */}
      <div className="mb-4">
        <label className="text-sm font-medium mb-2 block">Select Device:</label>
        <div className="flex gap-2">
          {(['mobile', 'tablet', 'desktop'] as DeviceType[]).map(device => (
            <button
              key={device}
              onClick={() => setCurrentDevice(device)}
              className={`flex items-center gap-1 px-3 py-2 rounded text-sm transition-colors ${
                currentDevice === device
                  ? 'bg-purple-600 text-white'
                  : 'bg-stone-100 dark:bg-stone-700 hover:bg-stone-200 dark:hover:bg-stone-600'
              }`}
            >
              {device === 'mobile' && <Smartphone className="w-4 h-4" />}
              {device === 'tablet' && <Tablet className="w-4 h-4" />}
              {device === 'desktop' && <Monitor className="w-4 h-4" />}
              {DEVICE_SCENARIOS[device].name}
            </button>
          ))}
        </div>
      </div>

      {/* Current Device Info */}
      <div className="mb-4 p-3 bg-stone-50 dark:bg-stone-700 rounded">
        <p className="text-sm">
          <strong>{currentScenario.name}</strong> ({currentScenario.width} × {currentScenario.height})
        </p>
      </div>

      {/* Test Results */}
      {testResults.length > 0 && (
        <div className="space-y-3 max-h-64 overflow-y-auto">
          {testResults.map((result, index) => (
            <div key={index} className="border rounded p-3">
              <div className="flex items-center gap-2 mb-2">
                {result.device === 'mobile' && <Smartphone className="w-4 h-4" />}
                {result.device === 'tablet' && <Tablet className="w-4 h-4" />}
                {result.device === 'desktop' && <Monitor className="w-4 h-4" />}
                <span className="font-medium">{DEVICE_SCENARIOS[result.device].name}</span>
                {result.passed ? (
                  <CheckCircle className="w-4 h-4 text-green-500" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-500" />
                )}
              </div>

              {result.issues.length > 0 && (
                <div className="mb-2">
                  <p className="text-xs font-medium text-red-600 mb-1">Issues:</p>
                  <ul className="text-xs text-red-600 list-disc list-inside">
                    {result.issues.slice(0, 3).map((issue, i) => (
                      <li key={i}>{issue}</li>
                    ))}
                    {result.issues.length > 3 && (
                      <li>+{result.issues.length - 3} more issues</li>
                    )}
                  </ul>
                </div>
              )}

              <div>
                <p className="text-xs font-medium text-stone-600 mb-1">Visible Elements:</p>
                <div className="text-xs text-stone-600">
                  {result.visibleElements.slice(0, 2).map((element, i) => (
                    <div key={i}>{element}</div>
                  ))}
                  {result.visibleElements.length > 2 && (
                    <div>+{result.visibleElements.length - 2} more elements</div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ResponsiveTester;