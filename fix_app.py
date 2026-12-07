import re

# Read the file
with open('src/App.tsx', 'r') as f:
    content = f.read()

# Fix the DashboardPage indentation
pattern = r'<DashboardPage\s*\n(.*?)(\s+)</DashboardPage>'
replacement = r'<DashboardPage\n\1</DashboardPage>'

# This is a simple fix - actual implementation would need more sophisticated parsing
print("App.tsx content length:", len(content))
print("Looking for DashboardPage...")

# Find the problematic section
lines = content.split('\n')
dashboard_line = None
for i, line in enumerate(lines):
    if '<DashboardPage' in line:
        dashboard_line = i
        break

if dashboard_line:
    print(f"Found DashboardPage at line {dashboard_line + 1}")
    # Show surrounding context
    for i in range(max(0, dashboard_line - 2), min(len(lines), dashboard_line + 5)):
        print(f"{i+1:3}: {lines[i]}")
else:
    print("DashboardPage not found")