#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""DRAZ backup mirror — نسخة ثابتة من drazfortrade.com على GitHub Pages.

بتسحب الصفحات والأصول من الموقع الحي، بتثبّت الأسعار كملف ثابت،
وبتخلي زر «أرسل الطلب» يفتح واتساب بالملخص (مفيش سيرفر في النسخة دي).
لو الموقع الحي مش رادّ أو السحب ناقص، السكربت بيفشل وما بيلمسش النسخة الشغالة.
"""
import hashlib, json, os, re, shutil, sys, urllib.request, urllib.parse, datetime

BASE = os.environ.get('MIRROR_SOURCE', 'https://drazfortrade.com').rstrip('/')
OUT = os.environ.get('MIRROR_OUT', os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'docs'))
UA = 'Mozilla/5.0 (compatible; DRAZ-mirror/1.0)'
MIN_PAGES = 60
MIN_PRICE_ITEMS = 60

ASSET_RE = re.compile(r'''(?:src|href)\s*=\s*["']([^"']+)["']''', re.I)
SRCSET_RE = re.compile(r'''srcset\s*=\s*["']([^"']+)["']''', re.I)
CSSURL_RE = re.compile(r'''url\(\s*['"]?([^'")]+)['"]?\s*\)''', re.I)
LOCAL_REF_RE = re.compile(r'''["'(](\/[A-Za-z0-9_\-./%]+\.[A-Za-z0-9]{2,5})(?:\?[^"')\s]*)?["')]''')

stats = {'pages': 0, 'assets': 0, 'bytes': 0, 'failed': []}


def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': '*/*'})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.status, r.read(), r.headers.get('content-type', '')


def path_for(url):
    p = urllib.parse.urlparse(url)
    path = urllib.parse.unquote(p.path)
    if path.endswith('/') or path == '':
        path = path + 'index.html'
    return path.lstrip('/')


def save(url, data):
    dest = os.path.join(OUT, path_for(url))
    os.makedirs(os.path.dirname(dest) or OUT, exist_ok=True)
    with open(dest, 'wb') as f:
        f.write(data)
    stats['bytes'] += len(data)


def is_cf_obfuscated(u):
    """لينك تعمية إيميل من كلاودفلير: /cdn-cgi/l/email-protection#<هاش>.
    ده مش مسار حقيقي على السيرفر: السكربت email-decode.min.js بيحوّله في المتصفح
    لـ mailto: قبل ما الزائر يشوفه، فطلبه بيرجّع ٤٠٤ دايمًا ومالوش لازمة.
    الاستثناء ضيّق عن قصد — لازم المسار يبدأ بـ /cdn-cgi/ ويكون فيه هاش —
    عشان أي ٤٠٤ حقيقي (صورة أو ملف أو صفحة) يفضل يتحسب في failed_refs."""
    p = urllib.parse.urlparse(u)
    return p.path.startswith('/cdn-cgi/') and bool(p.fragment)


def norm(u, page_path):
    if not u or u.startswith(('#', 'data:', 'mailto:', 'tel:', 'javascript:', '//')):
        return None
    full = urllib.parse.urljoin(BASE + page_path, u)
    if urllib.parse.urlparse(full).netloc != urllib.parse.urlparse(BASE).netloc:
        return None
    return full


def crawl():
    st, xml, _ = get(BASE + '/sitemap.xml')
    locs = re.findall(r'<loc>([^<]+)</loc>', xml.decode('utf-8', 'replace'))
    todo, seen_pages, seen_assets = [u for u in locs] + [BASE + '/'], set(), set()
    while todo:
        url = todo.pop(0)
        if url in seen_pages:
            continue
        seen_pages.add(url)
        try:
            code, body, ctype = get(url)
        except Exception as e:
            stats['failed'].append([url, str(e)])
            continue
        if code != 200:
            stats['failed'].append([url, 'http-%s' % code])
            continue
        text = body.decode('utf-8', 'replace') if ('html' in ctype or 'css' in ctype) else ''
        save(url, body)
        stats['pages'] += 1
        cands = []
        if 'html' in ctype:
            cands += [m.group(1) for m in ASSET_RE.finditer(text)]
            for m in SRCSET_RE.finditer(text):
                cands += [p.strip().split()[0] for p in m.group(1).split(',') if p.strip()]
        cands += [m.group(1) for m in CSSURL_RE.finditer(text)]
        for c in cands:
            full = norm(c, urllib.parse.urlparse(url).path)
            if not full:
                continue
            if is_cf_obfuscated(full):
                continue
            p = urllib.parse.urlparse(full)
            if (not p.query) and (p.path.endswith('/') or not os.path.splitext(p.path)[1]):
                if full not in seen_pages:
                    todo.append(full)
                continue
            if full in seen_assets:
                continue
            seen_assets.add(full)
            try:
                c2, b2, _ = get(full)
                if c2 == 200:
                    save(full, b2)
                    stats['assets'] += 1
                else:
                    stats['failed'].append([full, 'http-%s' % c2])
            except Exception as e:
                stats['failed'].append([full, str(e)])


def fill_missing():
    """الأصول اللي مذكورة جوه JS/CSS/JSON ومش متسحوبة بعد."""
    for _ in range(4):
        refs = set()
        for dp, _dn, fn in os.walk(OUT):
            for f in fn:
                if f.endswith(('.html', '.css', '.js', '.json', '.webmanifest')):
                    try:
                        t = open(os.path.join(dp, f), encoding='utf-8', errors='replace').read()
                    except Exception:
                        continue
                    refs.update(m.group(1) for m in LOCAL_REF_RE.finditer(t))
        todo = [r for r in refs
                if not r.startswith('/cdn-cgi/')
                and not os.path.exists(os.path.join(OUT, urllib.parse.unquote(r).lstrip('/')))]
        if not todo:
            return
        for r in todo:
            try:
                c, b, _ = get(BASE + r)
                if c == 200:
                    fp = os.path.join(OUT, urllib.parse.unquote(r).lstrip('/'))
                    os.makedirs(os.path.dirname(fp), exist_ok=True)
                    open(fp, 'wb').write(b)
                    stats['assets'] += 1
                    stats['bytes'] += len(b)
                else:
                    stats['failed'].append([r, 'http-%s' % c])
            except Exception as e:
                stats['failed'].append([r, str(e)])


def fetch_apis():
    got = {}
    for api in ('/api/prices', '/api/stats', '/api/catalog', '/api/reviews'):
        try:
            c, b, _ = get(BASE + api)
            if c != 200:
                stats['failed'].append([api, 'http-%s' % c])
                continue
            dest = os.path.join(OUT, 'api', api.split('/')[-1])
            os.makedirs(os.path.dirname(dest), exist_ok=True)
            open(dest, 'wb').write(b)
            got[api] = b
            stats['assets'] += 1
            stats['bytes'] += len(b)
        except Exception as e:
            stats['failed'].append([api, str(e)])
    return got


def fingerprint():
    """بصمة صغيرة للمصدر: الصفحة الرئيسية + توقيع الأسعار + آخر تعديل في الـsitemap.
    لو ما اتغيرتش، النسخة الاحتياطية لسه مطابقة ومحتاجة سحب كامل."""
    h = hashlib.sha256()
    try:
        _, home, _ = get(BASE + '/')
        h.update(hashlib.sha256(home).digest())
        _, pr, _ = get(BASE + '/api/prices')
        sig = ''
        try:
            sig = str((json.loads(pr.decode('utf-8')) or {}).get('sig') or '')
        except Exception:
            sig = hashlib.sha256(pr).hexdigest()
        h.update(sig.encode())
        _, sm, _ = get(BASE + '/sitemap.xml')
        h.update(hashlib.sha256(sm).digest())
    except Exception:
        return None
    return h.hexdigest()[:32]


MIRROR_BANNER = """<div id="draz-mirror-bar" style="position:sticky;top:0;z-index:2147483000;background:#182040;color:#faf8f4;font-family:system-ui,-apple-system,Segoe UI,Tahoma,sans-serif;font-size:13px;line-height:1.5;padding:8px 12px;text-align:center;direction:rtl">
النسخة الاحتياطية من موقع دراز للتجارة — الأسعار آخر تحديث وقت النسخ. الطلبات بتتبعت على واتساب:
<a href="https://wa.me/201044880824" style="color:#C9A227;font-weight:700;text-decoration:none">اطلب على واتساب 01044880824</a>
</div>"""


def patch_html_banner():
    """حقن الشيم في كل صفحة HTML — من غير أي بانر مرئي (٣٠/١٢).

    إسلام طلب شيل البانر: «بلاش كتابة دي تظهر على موقع». البانر اتشال بالكامل،
    والشيم بس هو اللي بيتحقن. كون دي نسخة احتياطية بيتوضّح في README وفي
    robots/noindex — مش بكلام مرئي للزائر.
    """
    n = 0
    for dp, _dns, fs in os.walk(OUT):
        for f in fs:
            if not f.endswith('.html'):
                continue
            p = os.path.join(dp, f)
            try:
                s = open(p, encoding='utf-8').read()
            except Exception:
                continue
            if 'draz-mirror-bar' in s:
                s = s.replace(MIRROR_BANNER, '')
            i = s.lower().find('<body')
            if i < 0:
                continue
            j = s.find('>', i)
            if j < 0:
                continue
            tag = '<script src="/js/mirror-order.js"></script>'
            if tag in s:
                continue
            head = tag
            s = s[:j + 1] + head + s[j + 1:]
            open(p, 'w', encoding='utf-8').write(s)
            n += 1
    # (٣٠/١٢) بوابة: لو الشيم مش متحقن في أغلب الصفحات، النسخة مش صالحة للنشر
    if n and n < int(os.environ.get('MIRROR_MIN_PAGES', '10')):
        raise SystemExit('الشيم اتحقن في %d صفحة بس — السحب ناقص' % n)
    return n


def patch_app_js():
    """(٣٠/١٢) بدل تعديل كود app.js بالحرف — شيم مستقل بيوقف /api/order.

    السبب الجذري لفشل المرآة من ٢٩/١٢: الدالة القديمة كانت بتدوّر على نصوص
    حرفية جوّه app.js ("const ORDER_API = '/api/order';" وغيرها). app.js
    بيتصغّر ويتغيّر مع أي نشرة، فالنص الحرفي اختفى والسكربت كان بيخرج بـ
    «كود الطلب اتغيّر» كل ٢٠ دقيقة — النسخة الاحتياطية بايظة من غير ما حد يعرف.

    الطريقة الجديدة (نفس أسلوب الشركات الكبيرة: adapter/feature-flag بدل
    patch على كود مبني): ملف JS صغير بيتحمّل قبل app.js وبيعترض fetch على
    /api/order ويرجّع فشل واضح + يفتح واتساب. مش بيعتمد على أي اسم متغيّر
    أو نص جوّه app.js، فمش بيقع لما الكود يتغيّر.
    """
    js = OUT + '/js'
    os.makedirs(js, exist_ok=True)
    shim = r"""/* النسخة الاحتياطية — مفيش سيرفر هنا. الطلب بيروح واتساب.
   مولّد آليًا من tools/mirror.py — متعدّلوش باليد. */
(function () {
  if (window.__DRAZ_MIRROR_SHIM) return;
  window.__DRAZ_MIRROR_SHIM = 1;
  window.__DRAZ_MIRROR = true;
  var WA = 'https://wa.me/201044880824';
  var of = window.fetch;
  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    if (url.indexOf('/api/order') === -1) return of.apply(this, arguments);
    var text = 'السلام عليكم، عايز أطلب من دراز للتجارة (النسخة الاحتياطية).';
    try {
      var b = init && init.body ? JSON.parse(init.body) : null;
      var lines = [];
      if (b && b.items && b.items.length) {
        for (var k = 0; k < b.items.length; k++) {
          var it = b.items[k] || {};
          lines.push('• ' + (it.name || it.n || '') + ' — ' + (it.qty || it.q || 1));
        }
      }
      if (b && (b.total || b.sum)) lines.push('الإجمالي: ' + (b.total || b.sum));
      if (lines.length) text = 'السلام عليكم، عايز أطلب:\n' + lines.join('\n');
    } catch (e) {}
    try { window.open(WA + '?text=' + encodeURIComponent(text), '_blank'); } catch (e) {}
    return Promise.resolve(new Response(JSON.stringify({
      ok: false,
      error: 'دي النسخة الاحتياطية — طلبك اتفتح على واتساب.'
    }), { status: 400, headers: { 'content-type': 'application/json' } }));
  };
})();
"""
    open(js + '/mirror-order.js', 'w', encoding='utf-8').write(shim)
    return 'shim'

def canonicalize_assets():
    """الأصول بقت بأسماء مبصومة (app.<hash>.js و styles.<hash>.css).
    بنحوّلها للاسم الثابت اللي باقي السكربت بيدوّر عليه، وبنصلّح كل الإشارات
    في الصفحات والأصول. من غير كده النسخة بتفشل وبتضيع."""
    pairs = []
    js_dir = os.path.join(OUT, 'js')
    if os.path.isdir(js_dir):
        for f in sorted(os.listdir(js_dir)):
            if re.fullmatch(r'app\.[0-9a-f]{6,12}\.js', f) and not os.path.exists(os.path.join(js_dir, 'app.js')):
                os.replace(os.path.join(js_dir, f), os.path.join(js_dir, 'app.js'))
                pairs.append((f, 'app.js'))
    if os.path.isdir(OUT):
        for f in sorted(os.listdir(OUT)):
            if re.fullmatch(r'styles\.[0-9a-f]{6,12}\.css', f) and not os.path.exists(os.path.join(OUT, 'styles.css')):
                os.replace(os.path.join(OUT, f), os.path.join(OUT, 'styles.css'))
                pairs.append((f, 'styles.css'))
    if not pairs:
        return 0
    n = 0
    for dp, _dn, fs in os.walk(OUT):
        for f in fs:
            if not f.endswith(('.html', '.css', '.js', '.json', '.webmanifest')):
                continue
            fp = os.path.join(dp, f)
            try:
                t = open(fp, encoding='utf-8', errors='replace').read()
            except Exception:
                continue
            o = t
            for old, new in pairs:
                t = t.replace(old, new)
            if t != o:
                open(fp, 'w', encoding='utf-8').write(t)
                n += 1
    return n


def main():
    global OUT
    real_out = OUT
    prev = {}
    try:
        prev = json.load(open(os.path.join(real_out, 'mirror-status.json'), encoding='utf-8'))
    except Exception:
        prev = {}
    fp = fingerprint()
    if fp and prev.get('source_fingerprint') == fp and os.path.exists(os.path.join(real_out, 'index.html')):
        # المحتوى ما اتغيرش — بس المزامنة اشتغلت ونجحت، فلازم ملف الحالة يقول الحقيقة
        now_iso = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds')
        prev['last_run_at'] = now_iso
        try:
            open(os.path.join(real_out, 'mirror-status.json'), 'w').write(json.dumps(prev, ensure_ascii=False, indent=1))
        except Exception:
            pass
        print(json.dumps({'ok': True, 'skipped': 'unchanged', 'source_fingerprint': fp,
                          'mirrored_at': prev.get('mirrored_at'), 'last_run_at': now_iso}, ensure_ascii=False))
        return
    tmp = OUT + '.new'
    if os.path.isdir(tmp):
        shutil.rmtree(tmp)
    OUT = tmp
    os.makedirs(OUT, exist_ok=True)
    crawl()
    fill_missing()
    canonicalize_assets()
    apis = fetch_apis()
    patch_app_js()
    patch_html_banner()

    # بوابات السلامة: النسخة ما تحلش محل الشغالة غير لو السحب كامل
    prices = apis.get('/api/prices')
    n_items = 0
    if prices:
        try:
            n_items = int((json.loads(prices.decode('utf-8')) or {}).get('count') or 0)
        except Exception:
            n_items = 0
    problems = []
    if stats['pages'] < MIN_PAGES:
        problems.append('صفحات %s < %s' % (stats['pages'], MIN_PAGES))
    if n_items < MIN_PRICE_ITEMS:
        problems.append('أصناف الأسعار %s < %s' % (n_items, MIN_PRICE_ITEMS))
    if not os.path.exists(os.path.join(OUT, 'js', 'mirror-order.js')):
        problems.append('ناقص: js/mirror-order.js (شيم الطلب)')
    for must in ('index.html', 'js/app.js', 'styles.css', 'products/index.html'):
        if not os.path.exists(os.path.join(OUT, must)):
            problems.append('ناقص: ' + must)

    if problems:
        print(json.dumps({'ok': False, 'problems': problems, 'stats': stats}, ensure_ascii=False))
        shutil.rmtree(OUT, ignore_errors=True)
        sys.exit(1)

    # ملفات النسخة الاحتياطية
    open(os.path.join(OUT, '.nojekyll'), 'w').write('')
    open(os.path.join(OUT, 'robots.txt'), 'w').write('User-agent: *\nDisallow: /\n')
    now_iso = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds')
    status = {
        'mirrored_at': now_iso,
        'last_run_at': now_iso,
        'source': BASE, 'pages': stats['pages'], 'assets': stats['assets'],
        'price_items': n_items, 'mb': round(stats['bytes'] / 1048576, 2),
        'failed_refs': len(stats['failed']),
        'source_fingerprint': fp or '',
    }
    open(os.path.join(OUT, 'mirror-status.json'), 'w').write(json.dumps(status, ensure_ascii=False, indent=1))

    if os.path.isdir(real_out):
        shutil.rmtree(real_out)
    os.rename(OUT, real_out)
    print(json.dumps({'ok': True, **status}, ensure_ascii=False))
    if stats['failed']:
        print(json.dumps({'failed_sample': stats['failed'][:10]}, ensure_ascii=False))


if __name__ == '__main__':
    main()
