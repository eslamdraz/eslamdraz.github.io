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


def mirror_last_success():
    """آخر تشغيل ناجح لوركفلو المرآة من GitHub Actions API — المقياس الصح للحياة."""
    tok = os.environ.get('GITHUB_TOKEN') or os.environ.get('GH_TOKEN')
    repo = os.environ.get('GITHUB_REPOSITORY')
    if not tok or not repo:
        return None
    url = 'https://api.github.com/repos/%s/actions/workflows/mirror.yml/runs?status=success&per_page=1' % repo
    headers = {'accept': 'application/vnd.github+json', 'user-agent': 'DRAZ-monitor/1.0'}
    try:
        req = urllib.request.Request(url, headers=dict(headers, authorization='Bearer ' + tok))
        with urllib.request.urlopen(req, timeout=20) as r:
            d = json.loads(r.read().decode('utf-8', 'replace'))
    except Exception:
        # التوكن من غير صلاحية actions:read بيرجع 403/404 — بنقرا بدون توكن (المستودع عام)
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=20) as r:
            d = json.loads(r.read().decode('utf-8', 'replace'))
    runs = d.get('workflow_runs') or []
    if not runs:
        return None
    return datetime.datetime.fromisoformat(runs[0]['created_at'].replace('Z', '+00:00'))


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
    # التنبيه الجاهز (inputs.text) بيتبعت زي ما هو — ده مسار اختبار القناة الوحيد.
    forced = os.environ.get('FORCED_ALERT_TEXT', '').strip()
    if forced:
        print('forced alert:', telegram(forced))
    # مفيش رسالة اختبار تلقائية: كل dispatch كان بيبعت رسالة على تليجرام = سبام.
    # اختبار القناة بقى بـ inputs.text (FORCED_ALERT_TEXT) بس، وبأمر صريح.
    problems, ok_list = [], []
    for name, url, want, marker in CHECKS:
        try:
            code, body = fetch(url)
            text = body.decode('utf-8', 'replace')
            if code != want:
                problems.append({'key': 'check:' + name, 'text': '%s: رد %s (المتوقع %s)' % (name, code, want)})
            elif marker and marker not in text:
                problems.append({'key': 'check:' + name, 'text': '%s: الرد مش فيه %s' % (name, marker)})
            else:
                ok_list.append(name)
        except Exception as e:
            problems.append({'key': 'check:' + name, 'text': '%s: %s' % (name, str(e)[:80])})

    # النسخة الاحتياطية (المرآة): نقيس آخر تشغيل ناجح للمزامنة نفسها، مش وقت آخر تغيير محتوى.
    # mirror-status.json بيرجع نفس mirrored_at لو المحتوى ما اتغيرش — فقياسه بيدّي إنذار كاذب.
    try:
        last_run = mirror_last_success()
        if last_run is not None:
            age_min = (now - last_run).total_seconds() / 60
            if age_min > 90:
                problems.append({'key': 'mirror_stale', 'text': 'النسخة الاحتياطية واقفة: آخر مزامنة ناجحة قبل %d دقيقة' % age_min})
            else:
                ok_list.append('النسخة الاحتياطية')
        else:
            _, body = fetch('https://eslamdraz.github.io/mirror-status.json')
            st = json.loads(body.decode('utf-8'))
            at = datetime.datetime.fromisoformat(st['mirrored_at'].replace('Z', '+00:00'))
            age_min = (now - at).total_seconds() / 60
            if age_min > 1440:
                problems.append({'key': 'mirror_stale', 'text': 'ملف النسخة الاحتياطية قديم: آخر تغيير محتوى قبل %d دقيقة' % age_min})
            else:
                ok_list.append('النسخة الاحتياطية')
    except Exception as e:
        problems.append({'key': 'mirror_status', 'text': 'ملف حالة النسخة الاحتياطية مش مقروء: %s' % str(e)[:60]})

    # حيوية طابور الشيت المحاسبي (Apps Script admin route — guardsHealth بدون مفتاح)
    try:
        _, body = fetch('https://script.google.com/macros/s/AKfycbym2MQ41NjgIiESJ-x7iwlVRFb2jeeAxjaHw2Kb-Ig3CeBK9ntI-7MCduOggYhtuMDh/exec?ad=guardsHealth')
        h = json.loads(body.decode('utf-8', 'replace'))
        live = (h or {}).get('live') or {}
        if not h.get('ok'):
            problems.append({'key': 'sheet', 'text': 'الشيت: رد guardsHealth مش ok'})
        elif live.get('stale') is True:
            problems.append({'key': 'sheet', 'text': 'الشيت: طابور المعالجة واقف (عمر آخر دورة %s دقيقة)' % live.get('ageMin')})
        elif isinstance(live.get('ageMin'), (int, float)) and live['ageMin'] > 20:
            problems.append({'key': 'sheet', 'text': 'الشيت: آخر دورة قبل %s دقيقة' % live['ageMin']})
        else:
            ok_list.append('الشيت')
    except Exception as e:
        problems.append({'key': 'sheet', 'text': 'الشيت: %s' % str(e)[:60]})

    prev = {}
    try:
        prev = json.load(open(STATE, encoding='utf-8'))
    except Exception:
        prev = {}
    prev_problems = prev.get('problems') or []
    prev_keys = set(p.get('key') for p in prev_problems if isinstance(p, dict))
    was_down = bool(prev_problems)
    alerts = prev.get('alerts') or {}
    COOLDOWN_MIN = 60

    def cairo(t):
        return t.astimezone(datetime.timezone(datetime.timedelta(hours=2))).strftime('%Y-%m-%d %H:%M')

    if problems:
        due = []
        for p in problems:
            last = alerts.get(p['key'])
            if last:
                try:
                    last_dt = datetime.datetime.fromisoformat(last)
                    if (now - last_dt).total_seconds() / 60 < COOLDOWN_MIN and p['key'] in prev_keys:
                        continue
                except Exception:
                    pass
            elif p['key'] in prev_keys:
                continue
            due.append(p)
        if due:
            msg = '🚨 فحص دراز — مشكلة\n' + '\n'.join('• ' + p['text'] for p in due) + \
                  '\nالوقت: ' + cairo(now) + ' (القاهرة)'
            if telegram(msg):
                for p in due:
                    alerts[p['key']] = now.isoformat()
        print(json.dumps({'ok': False, 'problems': [p['text'] for p in problems],
                          'alerted': [p['key'] for p in due]}, ensure_ascii=False))
    else:
        if was_down:
            telegram('✅ فحص دراز — كل حاجة رجعت شغالة\nالوقت: ' + cairo(now) + ' (القاهرة)')
            alerts = {}
        print(json.dumps({'ok': True, 'checked': ok_list}, ensure_ascii=False))

    # من غير 'at': لو الحالة ما اتغيرتش الملف ما يتغيرش، فمفيش كوميت في الريبو
    json.dump({'problems': problems, 'ok': not problems, 'alerts': alerts},
              open(STATE, 'w', encoding='utf-8'))
    sys.exit(0 if not problems else 1)


if __name__ == '__main__':
    main()
