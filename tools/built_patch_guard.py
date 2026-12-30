#!/usr/bin/env python3
"""حارس «ممنوع تعديل ملف مبني بالبحث عن نص حرفي» (٣٠/١٢).

القاعدة اللي اتولدت من عطل حقيقي: `tools/mirror.py` كانت بتعدّل `app.js`
(ملف مبني ومصغّر) بمطابقة نصوص حرفية زي `const ORDER_API = '/api/order';`.
أول ما الكود اتصغّر تاني، النص اختفى، والسكربت فضل يفشل كل ٢٠ دقيقة
خمسة عشر تشغيل ورا بعض من غير ما حد يعرف.

القاعدة: أي سكربت بيتعامل مع ملف مبني/مولّد بيتكتب في ملف مستقل
(shim/adapter) أو feature flag. ممنوع str.replace/re.sub على كود مبني.

    python3 deploy/built_file_patch_guard.py --tree .
"""
import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCAN_DIRS = ['deploy', 'scripts', 'tools', 'cron/src', '.github/workflows']
EXTS = {'.py', '.sh', '.js', '.mjs', '.yml', '.yaml'}
ALLOW = ROOT / 'deploy' / 'built-patch-allowlist.json'

# ملفات تعتبر «مبنية»: لو السكربت بيقراها وبيعدّلها
BUILT_HINTS = re.compile(r'app\.js|_worker\.js|\.min\.js|bundle|dist/|docs/js', re.I)

# استدعاء تعديل نصي على نص فيه علامات كود
PATCH_CALL = re.compile(r"""\.replace\(\s*(['"`])(.{16,}?)\1""", re.S)
RESUB = re.compile(r"""re\.subn?\(\s*r?(['"])(.{12,}?)\1""", re.S)
CODEISH = re.compile(r'(;|=>|\bfunction\b|\bconst\b|\blet\b|\bvar\b|=)')
SKIP_SELF = {'built_file_patch_guard.py', 'built_patch_guard.py', 'test_mirror_shim.py'}


def looks_risky(literal):
    if not CODEISH.search(literal):
        return False
    # نص عادي فيه '=' أو ';' مش كود كفاية لو قصير أو مفيهوش أقواس/مسافات كود
    if len(literal) < 18:
        return False
    return bool(re.search(r'(const |let |var |function|=>|\{\s|\}\s|;\s*$|\)\s*\{)', literal))


def scan(root):
    hits = []
    for d in SCAN_DIRS:
        base = root / d
        if not base.exists():
            continue
        for p in base.rglob('*'):
            if not p.is_file() or p.suffix not in EXTS or p.name in SKIP_SELF:
                continue
            try:
                src = p.read_text(encoding='utf-8', errors='replace')
            except Exception:
                continue
            # (أ) تعديل نصي مباشر بنص حرفي
            for i, line in enumerate(src.splitlines(), 1):
                for rx in (PATCH_CALL, RESUB):
                    for m in rx.finditer(line):
                        if looks_risky(m.group(2)):
                            hits.append((str(p.relative_to(root)), i, m.group(2)[:70]))

            # (ب) نمط ملتوٍ: نص حرفي فيه كود بيتخزن في متغير وبعدين بيتعمل عليه
            # replace/sub على ملف مبني. ده اللي كان في mirror.py بالظبط:
            #   m1 = "const ORDER_API = '/api/order';"  ...  s.replace(m1, ...)
            # مطابقة النص المباشر فوق مش بتشوفه، فبنمسك الملف كوحدة.
            if re.search(r'app\.js|\.min\.js|bundle|dist/', src, re.I) and re.search(r'\.replace\(|re\.subn?\(', src):
                for i, line in enumerate(src.splitlines(), 1):
                    for m in re.finditer(r'''(['"])([^'"\n]{18,}?)\1''', line):
                        if looks_risky(m.group(2)) and (str(p.relative_to(root)), i) not in [(h[0], h[1]) for h in hits]:
                            hits.append((str(p.relative_to(root)), i, m.group(2)[:70]))
    return hits


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--tree', default='.')
    ap.add_argument('--json', action='store_true')
    a = ap.parse_args()
    root = Path(a.tree).resolve()
    hits = scan(root)
    allow = {}
    try:
        for e in json.loads(ALLOW.read_text(encoding='utf-8')).get('allow', []):
            allow[(e['file'], int(e['line']))] = e.get('reason', '')
    except Exception:
        pass
    real = [h for h in hits if (h[0], h[1]) not in allow]
    if a.json:
        print(json.dumps({'hits': hits, 'allowed': len(hits) - len(real),
                          'problems': real}, ensure_ascii=False))
    if real:
        print('BUILT PATCH GUARD FAIL — %d تعديل نصي على كود مبني:' % len(real))
        for f, ln, lit in real[:12]:
            print('   ✗ %s:%d  %s' % (f, ln, lit))
        print('   البديل: ملف مستقل (shim/adapter) أو feature flag — مش تعديل نصي على ملف مبني.')
        return 1
    print('BUILT PATCH GUARD OK — مفيش تعديل نصي على ملفات مبنية (%d استثناء مسجّل)' % (len(hits) - len(real)))
    return 0


if __name__ == '__main__':
    sys.exit(main())
