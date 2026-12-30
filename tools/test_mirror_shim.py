#!/usr/bin/env python3
"""اختبار انحدار: الشيم بيتحط، والملف المبني ما بيتلمسش (٣٠/١٢).

السبب: mirror.py القديمة كانت بتعدّل app.js بالبحث عن نص حرفي، فأول ما الكود
اتصغّر بقت تفشل كل ٢٠ دقيقة. الاختبار ده بيفشل لو رجعنا للطريقة القديمة:
بيتأكد إن app.js خرج من التشغيل **زي ما دخل بالحرف**، وإن الشيم اتحقن.
"""
import importlib.util
import os
import shutil
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
MINIFIED = ('(function(){var t=document.querySelector("#order-send");'
            'const Ot="/api/order";'
            'function send(b){return fetch(Ot,{method:"POST",body:JSON.stringify(b)})}'
            't&&t.addEventListener("click",function(){send({items:[]})});})();')


def main():
    tmp = tempfile.mkdtemp(prefix='mirror-test-')
    try:
        os.makedirs(os.path.join(tmp, 'js'))
        os.makedirs(os.path.join(tmp, 'p'))
        app = os.path.join(tmp, 'js', 'app.js')
        open(app, 'w', encoding='utf-8').write(MINIFIED)
        page = os.path.join(tmp, 'index.html')
        open(page, 'w', encoding='utf-8').write(
            '<html><head></head><body><script src="/js/app.js"></script></body></html>')

        spec = importlib.util.spec_from_file_location('mirror', os.path.join(HERE, 'mirror.py'))
        m = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(m)
        m.OUT = tmp
        m.patch_app_js()
        m.patch_html_banner()

        problems = []
        shim = os.path.join(tmp, 'js', 'mirror-order.js')
        if not os.path.exists(shim):
            problems.append('الشيم js/mirror-order.js مش موجود')
        html = open(page, encoding='utf-8').read()
        if '/js/mirror-order.js' not in html:
            problems.append('الشيم مش متحقن في الصفحة')
        if 'draz-mirror-bar' in html:
            problems.append('البانر المرئي رجع — إسلام طلب يشيله')
        after = open(app, encoding='utf-8').read()
        if after != MINIFIED:
            problems.append('app.js اتعدّل — رجعنا للطريقة القديمة (patch على ملف مبني)')
        if problems:
            print('TEST FAIL: ' + ' · '.join(problems))
            return 1
        print('TEST OK — الشيم اتحقن وapp.js ما اتلمسش')
        return 0
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == '__main__':
    sys.exit(main())
