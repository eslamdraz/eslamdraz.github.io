#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""فحص خارجي مستقل (من GitHub، مش من كلاودفلير) للموقع والـAPI والنسخة الاحتياطية.
بيبعت تنبيه على تليجرام لو أي حاجة وقعت. بيتشغل من workflow «monitor».
"""
import json, os, sys, urllib.parse, urllib.request, datetime

TG_TOKEN = os.environ.get('TELEGRAM_BOT_TOKEN', '')
TG_CHAT = os.environ.get('TELEGRAM_CHAT_ID', '')
# قناة بديلة: نفس قناة تنبيهات الحارس (Apps Script alertTelegram) — بنستخدمها لو مفيش توكن بوت
ALERT_URL = os.environ.get('ALERT_URL', '')
ALERT_TOKEN = os.environ.get('ALERT_TOKEN', '')
# قناة الحارس: POST /alert على وركر draz-watchdog — بيستخدم نفس env التوكن ويرجّع نتيجة الإرسال
WATCHDOG_ALERT_URL = os.environ.get('WATCHDOG_ALERT_URL', '')
WATCHDOG_ALERT_KEY = os.environ.get('WATCHDOG_ALERT_KEY', '')
STATE = os.environ.get('MONITOR_STATE', 'monitor-state.json')

CHECKS = [
    ('الموقع', 'https://drazfortrade.com/', 200, None),
    ('صفحة المنتجات', 'https://drazfortrade.com/products/', 200, None),
    ('أسعار الموقع (API)', 'https://drazfortrade.com/api/prices', 200, '"ok":true'),
    ('إحصائيات الموقع (API)', 'https://drazfortrade.com/api/stats', 200, '"total"'),
    ('النسخة الاحتياطية', 'https://eslamdraz.github.io/', 200, None),
    ('أسعار النسخة الاحتياطية', 'https://eslamdraz.github.io/api/prices', 200, '"ok":true'),
]


def fetch(url, timeout=25):
    req = urllib.request.Request(url, headers={'User-Agent': 'DRAZ-monitor/1.0', 'Cache-Control': 'no-cache'})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.status, r.read(200000)


def alert_via_watchdog(text):
    """POST /alert على وركر draz-watchdog — بيرجّع نتيجة الإرسال الحقيقية وmessage_id."""
    if not WATCHDOG_ALERT_URL or not WATCHDOG_ALERT_KEY:
        return False
    body = json.dumps({'text': text[:1500]}).encode()
    req = urllib.request.Request(WATCHDOG_ALERT_URL, data=body,
                                 headers={'content-type': 'application/json',
                                          'x-jobs-token': WATCHDOG_ALERT_KEY,
                                          'User-Agent': 'DRAZ-monitor/1.0'})
    try:
        with urllib.request.urlopen(req, timeout=25) as r:
            d = json.loads(r.read().decode('utf-8', 'replace') or '{}')
        if d.get('ok'):
            print('alert delivered via watchdog, message_id=', d.get('message_id'))
            return True
        print('watchdog alert refused:', d.get('error'))
        return False
    except Exception as e:
        print('watchdog alert failed:', e)
        return False


def alert_via_apps_script(text):
    if not ALERT_URL or not ALERT_TOKEN:
        return False
    u = ALERT_URL + ('&' if '?' in ALERT_URL else '?') + 'ad=alertTelegram&k=' + urllib.parse.quote(ALERT_TOKEN) + '&text=' + urllib.parse.quote(text[:1500])
    try:
        with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'DRAZ-monitor/1.0'}), timeout=25) as r:
            body = r.read().decode('utf-8', 'replace')
        return '"ok":true' in body.replace(' ', '') or 'ok:true' in body.replace(' ', '')
    except Exception as e:
        print('apps-script alert failed:', e)
        return False


def telegram(text):
    if TG_TOKEN and TG_CHAT:
        pass
    elif alert_via_watchdog(text):
        return True
    elif alert_via_apps_script(text):
        return True
    else:
        print('no alert channel configured')
        return False
    body = json.dumps({'chat_id': TG_CHAT, 'text': text[:3500], 'disable_web_page_preview': True}).encode()
    req = urllib.request.Request('https://api.telegram.org/bot' + TG_TOKEN + '/sendMessage', data=body,
                                 headers={'content-type': 'application/json'})
    try:
        urllib.request.urlopen(req, timeout=20).read()
        return True
    except Exception as e:
        print('telegram failed:', e)
        return False


def main():
    now = datetime.datetime.now(datetime.timezone.utc)
    # تشغيل يدوي من GitHub = رسالة اختبار، عشان نتأكد إن القناة شغالة فعلًا
    forced = os.environ.get('FORCED_ALERT_TEXT', '').strip()
    if forced:
        print('forced alert:', telegram(forced))
    if os.environ.get('GITHUB_EVENT_NAME') == 'workflow_dispatch' and not forced:
        test = ('[اختبار مراقبة] رسالة تجربة من الفحص الخارجي لموقع دراز — مش عطل حقيقي. '
                'لو وصلتك، يبقى قناة التنبيهات شغالة. ' + now.strftime('%Y-%m-%d %H:%M UTC'))
        print('test alert sent:', telegram(test))
    problems, ok_list = [], []
    for name, url, want, marker in CHECKS:
        try:
            code, body = fetch(url)
            text = body.decode('utf-8', 'replace')
            if code != want:
                problems.append('%s: رد %s (المتوقع %s)' % (name, code, want))
            elif marker and marker not in text:
                problems.append('%s: الرد مش فيه %s' % (name, marker))
            else:
                ok_list.append(name)
        except Exception as e:
            problems.append('%s: %s' % (name, str(e)[:80]))

    # عمر النسخة الاحتياطية: لو آخر سحب أقدم من ٣ ساعات يبقى السحب واقف
    try:
        _, body = fetch('https://eslamdraz.github.io/mirror-status.json')
        st = json.loads(body.decode('utf-8'))
        at = datetime.datetime.fromisoformat(st['mirrored_at'].replace('Z', '+00:00'))
        age_min = (now - at).total_seconds() / 60
        if age_min > 180:
            problems.append('النسخة الاحتياطية قديمة: آخر سحب من %d دقيقة' % age_min)
    except Exception as e:
        problems.append('ملف حالة النسخة الاحتياطية مش مقروء: %s' % str(e)[:60])

    # حيوية طابور الشيت المحاسبي (Apps Script admin route — guardsHealth بدون مفتاح)
    try:
        _, body = fetch('https://script.google.com/macros/s/AKfycbym2MQ41NjgIiESJ-x7iwlVRFb2jeeAxjaHw2Kb-Ig3CeBK9ntI-7MCduOggYhtuMDh/exec?ad=guardsHealth')
        h = json.loads(body.decode('utf-8', 'replace'))
        live = (h or {}).get('live') or {}
        if not h.get('ok'):
            problems.append('الشيت: رد guardsHealth مش ok')
        elif live.get('stale') is True:
            problems.append('الشيت: طابور المعالجة واقف (عمر آخر دورة %s دقيقة)' % live.get('ageMin'))
        elif isinstance(live.get('ageMin'), (int, float)) and live['ageMin'] > 20:
            problems.append('الشيت: آخر دورة قبل %s دقيقة' % live['ageMin'])
        else:
            ok_list.append('الشيت')
    except Exception as e:
        problems.append('الشيت: %s' % str(e)[:60])

    prev = {}
    try:
        prev = json.load(open(STATE, encoding='utf-8'))
    except Exception:
        prev = {}
    was_down = bool(prev.get('problems'))

    if problems:
        msg = '🚨 فحص دراز — مشكلة\n' + '\n'.join('• ' + p for p in problems) + \
              '\nالوقت: ' + now.astimezone(datetime.timezone(datetime.timedelta(hours=2))).strftime('%Y-%m-%d %H:%M') + ' (القاهرة)'
        # تنبيه واحد لكل عطل جديد؛ لو لسه فيه عطل ما بنكررش كل ١٠ دقايق
        new = [p for p in problems if p not in (prev.get('problems') or [])]
        if new:
            telegram(msg)
        print(json.dumps({'ok': False, 'problems': problems, 'alerted': bool(new)}, ensure_ascii=False))
    else:
        if was_down:
            telegram('✅ فحص دراز — كل حاجة رجعت شغالة\nالوقت: ' +
                      now.astimezone(datetime.timezone(datetime.timedelta(hours=2))).strftime('%Y-%m-%d %H:%M') + ' (القاهرة)')
        print(json.dumps({'ok': True, 'checked': ok_list}, ensure_ascii=False))

    json.dump({'at': now.isoformat(), 'problems': problems, 'ok': not problems}, open(STATE, 'w', encoding='utf-8'))
    sys.exit(0 if not problems else 1)


if __name__ == '__main__':
    main()
