import pathlib
import re
root = pathlib.Path('src/components')
files = sorted([p for p in root.rglob('*.vue') if p.name not in ('RightPanel.vue', 'MapCanvas.vue')])
print('Path|Lines|ConditionalBranches|vfor|StoreModules|FuncDefs|StoreItems')
for p in files:
    text = p.read_text(encoding='utf-8')
    lines = text.count('\n') + 1
    cond = len(re.findall(r'\bv-if\s*=|\bv-else-if\s*=|\bv-show\s*=', text))
    vfor = len(re.findall(r'\bv-for\s*=', text))
    store_modules = set()
    for m in re.findall(r'import\s+\{[^}]*\buse(\w*Store)\b[^}]*\}|from\s+["\']@/stores/(\w+)["\']|const\s+\w+\s*=\s*use(\w*Store)\(', text):
        if m[0]:
            store_modules.add(m[0])
        if m[1]:
            store_modules.add(m[1])
        if m[2]:
            store_modules.add(m[2])
    func_defs = len(re.findall(r'function\s+\w+\s*\(|\bconst\s+\w+\s*=\s*\([^\)]*\)\s*=>|\bconst\s+\w+\s*=\s*[^\n]*=>', text))
    print(f'{p}|{lines}|{cond}|{vfor}|{len(store_modules)}|{func_defs}|{sorted(store_modules)}')
