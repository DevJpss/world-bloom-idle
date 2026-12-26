#!/usr/bin/env python3
"""
World Bloom Idle — geração de imagens por IA com ROTAÇÃO DE PROVEDORES.

Ideia: cada provedor grátis tem uma cota/limite diferente. O script tenta na ordem de
prioridade, pula quem está em cooldown (lendo Retry-After / "Retry after Ns" / cota diária) e
quando uma fonte "acaba" ele troca sozinho para a próxima. O estado fica em
`scripts/art/.imagegen-state.json` (ignorado no git).

Provedores (todos opcionais; sem chave, os anônimos funcionam na hora):
  1. cloudflare        CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN   grátis ~170 imgs/dia (FLUX.1 schnell)
  2. pollinations-key  POLLINATIONS_API_KEY                           grátis ~125 imgs no 1º key (FLUX)
  3. agnes             AGNES_API_KEY                                  grátis rate-limited (Agnes Image Flash)
  4. bigmodel          BIGMODEL_API_KEY                               grátis (CogView-3-Flash)
  5. gemini            GEMINI_API_KEY                                 Nano Banana (API paga; sem tier grátis em 2026)
  6. openai            OPENAI_API_KEY                                 gpt-image-1 (pago)
  7. stability         STABILITY_API_KEY                              25 créditos grátis
  8. ovh               OVH_AI_ENDPOINTS_KEY (opcional)                anônimo: 1 imagem e depois cota longa (SDXL 1024)
  9. pollinations      (anônimo)                                      1 imagem / 45 s por IP (768, com marca d'água)
 10. aihorde           AIHORDE_API_KEY (opcional)                     anônimo: fila lenta (~10–30 min, 576) — só com --allow-slow

As chaves podem ficar em `scripts/art/.imagegen.env` (KEY=VALOR, ignorado no git) ou em
variáveis de ambiente. As ferramentas de navegador sem API pública (Gemini web/Nano Banana, Meta
AI, Bing Image Creator, Canva, Adobe Firefly, Pixlr, Felo, Raphael) entram pelo fluxo
"browser-assisted": gere no site, salve o arquivo em `scripts/art/ai/inbox/` e rode
`python scripts/art/imagegen.py --post arquivo --out ... --webp 86`.

Exemplos:
  python scripts/art/imagegen.py --status
  python scripts/art/imagegen.py --prompt "planeta fofo com brotinho..." --out scripts/art/ai/planeta.jpg --aspect 1:1
  python scripts/art/imagegen.py --prompt "..." --out src/assets/art/foo.webp --aspect 16:9 --cover 1600x900 --webp 86 --wait 60
  python scripts/art/imagegen.py --prompt "..." --provider pollinations --wait 60
  python scripts/art/imagegen.py --post scripts/art/ai/inbox/gemini.png --out src/assets/art/foo.webp --cover 1200x630 --webp 86
  python scripts/art/imagegen.py --self-test
"""
import argparse
import base64
import io
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
from pathlib import Path

try:
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    sys.stderr.reconfigure(encoding='utf-8', errors='replace')
except Exception:
    pass

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
STATE_PATH = HERE / '.imagegen-state.json'
ENV_PATH = HERE / '.imagegen.env'
INBOX_DIR = HERE / 'ai' / 'inbox'
HISTORY_PATH = HERE / 'ai' / 'history.ndjson'
UA = 'WorldBloomIdle-ImageGen/1.0 (+https://github.com/DevJpss/world-bloom-idle)'

DEFAULT_COOLDOWN_LIMIT = 300      # 5 min: 429/limite temporário sem Retry-After
DEFAULT_COOLDOWN_QUOTA = 12 * 3600  # 12 h: cota/auth/pagamento (402/403/401)
DEFAULT_COOLDOWN_ERROR = 90       # servidor/instabilidade


# ------------------------------------------------------------------ utilidades puras


def load_env_file(path=ENV_PATH):
    """Lê KEY=VALOR de scripts/art/.imagegen.env sem sobrescrever variáveis já definidas."""
    if not path.exists():
        return 0
    count = 0
    for raw in path.read_text(encoding='utf-8-sig').splitlines():
        line = raw.strip()
        if not line or line.startswith('#') or '=' not in line:
            continue
        k, v = line.split('=', 1)
        k = k.strip()
        v = v.strip().strip('"').strip("'")
        if k and k not in os.environ:
            os.environ[k] = v
        count += 1
    return count


def parse_retry_after(value):
    """Converte Retry-After (segundos, '120s', '2m', '1h') em segundos; None se não reconhecer."""
    if value is None:
        return None
    s = str(value).strip().lower()
    if not s:
        return None
    try:
        return max(0, int(float(s)))
    except ValueError:
        pass
    m = re.search(r'(\d+(?:\.\d+)?)\s*(s|sec|secs|seconds?|m|min|mins|minutes?|h|hr|hours?)\b', s)
    if not m:
        return None
    n = float(m.group(1))
    unit = m.group(2)
    if unit.startswith('h'):
        n *= 3600
    elif unit.startswith('m'):
        n *= 60
    return int(round(n))


def parse_retry_from_text(text):
    """Procura 'Retry after 33s' / 'retry in 2 minutes' / 'try again in 45 seconds' em mensagens de erro."""
    if not text:
        return None
    m = re.search(r'(?:retry|try)(?:\s+again)?(?:\s+(?:after|in))?\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*(s|sec|secs|seconds?|m|min|mins|minutes?|h|hours?)\b', text, re.I)
    if not m:
        return None
    n = float(m.group(1))
    unit = m.group(2).lower()
    if unit.startswith('h'):
        n *= 3600
    elif unit.startswith('m'):
        n *= 60
    return int(round(n))


ASPECTS = {
    '1:1': (1.0, 1.0), '16:9': (16, 9), '9:16': (9, 16), '4:3': (4, 3), '3:4': (3, 4),
    '3:2': (3, 2), '2:3': (2, 3), '16:10': (16, 10), '10:16': (10, 16), '21:9': (21, 9),
}
# tamanhos aceitos pelo Stable Diffusion XL do OVH (o endpoint recusa outros: 422)
SDXL_SIZES = {
    '1:1': (1024, 1024), '16:9': (1792, 1024), '3:2': (1536, 1024), '16:10': (1792, 1024),
    '4:3': (1536, 1024), '9:16': (1024, 1792), '2:3': (1024, 1536), '10:16': (1024, 1792),
    '3:4': (1024, 1536), '21:9': (1792, 1024),
}
SDXL_ALLOWED = {(256, 256), (512, 512), (1024, 1024), (1024, 1536), (1536, 1024), (1792, 1024), (1024, 1792)}


def aspect_ratio(aspect):
    if aspect in ASPECTS:
        a, b = ASPECTS[aspect]
        return a / b
    # aceita "WxH" ou "W:H"
    for sep in ('x', ':'):
        if sep in aspect:
            try:
                a, b = aspect.split(sep)
                return max(0.1, min(10.0, float(a) / float(b)))
            except Exception:
                pass
    return 1.0


def fit_dims(aspect, max_side, rounding=64, min_side=256):
    """Maior retângulo com o aspecto pedido cujo lado maior é <= max_side (múltiplo de rounding)."""
    ratio = aspect_ratio(aspect)
    if ratio >= 1.0:
        w = max_side
        h = max_side / ratio
    else:
        h = max_side
        w = max_side * ratio
    w = max(min_side, int(round(w / rounding) * rounding))
    h = max(min_side, int(round(h / rounding) * rounding))
    w = min(max_side, w)
    h = min(max_side, h)
    return w, h


def sdxl_dims(aspect):
    if aspect in SDXL_SIZES:
        return SDXL_SIZES[aspect]
    ratio = aspect_ratio(aspect)
    if ratio > 1.35:
        return (1792, 1024)
    if ratio > 1.1:
        return (1536, 1024)
    if ratio >= 0.9:
        return (1024, 1024)
    if ratio >= 0.72:
        return (1024, 1536)
    return (1024, 1792)


def image_ext(data):
    if data[:3] == b'\xff\xd8\xff':
        return 'jpg'
    if data[:8] == b'\x89PNG\r\n\x1a\n':
        return 'png'
    if data[:4] == b'RIFF' and data[8:12] == b'WEBP':
        return 'webp'
    if data[:6] in (b'GIF87a', b'GIF89a'):
        return 'gif'
    if data[4:12] in (b'ftypavif', b'ftypavis'):
        return 'avif'
    return 'bin'


def mime_for_ext(ext):
    return {'jpg': 'image/jpeg', 'png': 'image/png', 'webp': 'image/webp', 'gif': 'image/gif'}.get(ext, 'application/octet-stream')


# ------------------------------------------------------------------ estado / rotação


def default_state():
    return {'version': 1, 'providers': {}}


def load_state():
    try:
        data = json.loads(STATE_PATH.read_text(encoding='utf-8'))
        if isinstance(data, dict) and isinstance(data.get('providers'), dict):
            return data
    except Exception:
        pass
    return default_state()


def save_state(state):
    try:
        STATE_PATH.write_text(json.dumps(state, indent=1, ensure_ascii=False), encoding='utf-8')
    except Exception as e:
        print('aviso: não consegui salvar o estado (%s)' % e, file=sys.stderr)


def pick_available(order, state, now, configured_names):
    """Primeiro provedor da ordem que está configurado e fora de cooldown; e o fim do cooldown mais cedo."""
    soonest = None
    soonest_name = None
    for name in order:
        if name not in configured_names:
            continue
        entry = state.get('providers', {}).get(name, {})
        until = float(entry.get('cooldownUntil') or 0)
        if until > now:
            if soonest is None or until < soonest:
                soonest = until
                soonest_name = name
            continue
        return name, soonest, soonest_name
    return None, soonest, soonest_name


def mark_cooldown(state, name, seconds, reason, kind='limit', now=None):
    now = time.time() if now is None else now
    entry = state.setdefault('providers', {}).setdefault(name, {})
    entry['cooldownUntil'] = round(now + max(1, seconds), 2)
    entry['reason'] = reason[:300]
    entry['kind'] = kind
    entry['lastErrorAt'] = round(now, 2)
    entry['fail'] = int(entry.get('fail', 0)) + 1
    return entry


def mark_success(state, name, now=None):
    now = time.time() if now is None else now
    entry = state.setdefault('providers', {}).setdefault(name, {})
    entry['cooldownUntil'] = 0
    entry['reason'] = ''
    entry['kind'] = 'ok'
    entry['lastOkAt'] = round(now, 2)
    entry['ok'] = int(entry.get('ok', 0)) + 1
    return entry


def fmt_duration(seconds):
    seconds = int(max(0, seconds))
    if seconds >= 86400:
        return '%dd%02dh' % (seconds // 86400, (seconds % 86400) // 3600)
    if seconds >= 3600:
        return '%dh%02dm' % (seconds // 3600, (seconds % 3600) // 60)
    if seconds >= 60:
        return '%dm%02ds' % (seconds // 60, seconds % 60)
    return '%ds' % seconds


# ------------------------------------------------------------------ HTTP


class NetworkError(Exception):
    pass


class ProviderError(Exception):
    """Falha de um provedor. retry_after (s) define o cooldown; fatal=True é cota/chave (cooldown longo)."""

    def __init__(self, message, retry_after=None, fatal=False, kind=None):
        super().__init__(message)
        self.retry_after = retry_after
        self.fatal = fatal
        self.kind = kind or ('quota' if fatal else 'limit')


def http(url, method='GET', headers=None, data=None, timeout=180):
    hdrs = {'User-Agent': UA, 'Accept': '*/*'}
    if headers:
        hdrs.update(headers)
    req = urllib.request.Request(url, data=data, method=method, headers=hdrs)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, {k.lower(): v for k, v in r.headers.items()}, r.read()
    except urllib.error.HTTPError as e:
        try:
            body = e.read()
        except Exception:
            body = b''
        return e.code, {k.lower(): v for k, v in e.headers.items()}, body
    except Exception as e:
        raise NetworkError(str(e))


def http_json(url, method='GET', headers=None, payload=None, timeout=120):
    hdrs = {'Content-Type': 'application/json'}
    if headers:
        hdrs.update(headers)
    body = None if payload is None else json.dumps(payload).encode('utf-8')
    return http(url, method, hdrs, body, timeout)


def body_text(body, limit=400):
    try:
        return body.decode('utf-8', errors='replace')[:limit]
    except Exception:
        return ''


def json_or_none(body):
    try:
        return json.loads(body.decode('utf-8', errors='replace'))
    except Exception:
        return None


def retry_from_response(headers, body, fallback_text=''):
    """Extrai segundos de espera de Retry-After ou de mensagens como 'Retry after 33s'."""
    for key in ('retry-after', 'x-ratelimit-reset-after', 'ratelimit-reset'):
        if key in headers:
            v = parse_retry_after(headers.get(key))
            if v is not None:
                return v
    j = json_or_none(body)
    texts = [fallback_text]
    if isinstance(j, dict):
        for path in (('error', 'message'), ('error',), ('message',), ('detail',)):
            cur = j
            for p in path:
                cur = cur.get(p) if isinstance(cur, dict) else None
            if isinstance(cur, str):
                texts.append(cur)
    for t in texts:
        v = parse_retry_from_text(t)
        if v is not None:
            return v
    return None


def decode_b64_image(b64):
    if not b64:
        return None
    if ',' in b64[:80] and b64.lstrip().startswith('data:'):
        b64 = b64.split(',', 1)[1]
    try:
        return base64.b64decode(b64)
    except Exception:
        return None


def download_url(url, timeout=120):
    if url.startswith('data:'):
        return decode_b64_image(url)
    status, headers, body = http(url, 'GET', timeout=timeout)
    if status != 200:
        raise ProviderError('download da imagem falhou (HTTP %s): %s' % (status, body_text(body, 160)), retry_after=DEFAULT_COOLDOWN_ERROR, kind='server')
    return body


# ------------------------------------------------------------------ provedores


def env_any(*names):
    return any(os.environ.get(n, '').strip() for n in names)


def is_configured(name, allow_slow=False):
    if name == 'cloudflare':
        return env_any('CLOUDFLARE_ACCOUNT_ID') and env_any('CLOUDFLARE_API_TOKEN')
    if name == 'pollinations-key':
        return env_any('POLLINATIONS_API_KEY')
    if name == 'agnes':
        return env_any('AGNES_API_KEY')
    if name == 'bigmodel':
        return env_any('BIGMODEL_API_KEY')
    if name == 'gemini':
        return env_any('GEMINI_API_KEY')
    if name == 'openai':
        return env_any('OPENAI_API_KEY')
    if name == 'stability':
        return env_any('STABILITY_API_KEY')
    if name == 'ovh':
        return True  # anônimo funciona (cota curtíssima); chave opcional acelera
    if name == 'pollinations':
        return True
    if name == 'aihorde':
        return bool(allow_slow or env_any('AIHORDE_ENABLE') and os.environ.get('AIHORDE_ENABLE', '0') not in ('0', '', 'false'))
    return False


def provider_cloudflare(prompt, aspect, seed):
    acc = os.environ['CLOUDFLARE_ACCOUNT_ID'].strip()
    token = os.environ['CLOUDFLARE_API_TOKEN'].strip()
    model = os.environ.get('CLOUDFLARE_IMAGE_MODEL', '@cf/black-forest-labs/flux-1-schnell').strip()
    payload = {'prompt': prompt, 'steps': int(os.environ.get('CLOUDFLARE_STEPS', '4'))}
    if seed is not None:
        payload['seed'] = int(seed)
    url = 'https://api.cloudflare.com/client/v4/accounts/%s/ai/run/%s' % (urllib.parse.quote(acc), model)
    status, headers, body = http_json(url, 'POST', {'Authorization': 'Bearer ' + token}, payload, timeout=150)
    j = json_or_none(body)
    if status != 200 or not isinstance(j, dict) or not j.get('success', False):
        msg = body_text(body)
        if isinstance(j, dict) and j.get('errors'):
            msg = json.dumps(j['errors'], ensure_ascii=False)[:300]
        retry = retry_from_response(headers, body, msg)
        if status in (401, 403):
            raise ProviderError('chave/permissão inválida (%s): %s' % (status, msg), retry_after=DEFAULT_COOLDOWN_QUOTA, fatal=True)
        if status == 429 or 'neuron' in msg.lower() or 'rate' in msg.lower() or 'quota' in msg.lower():
            raise ProviderError('cota/limite do Workers AI (%s): %s' % (status, msg), retry_after=retry or 6 * 3600, fatal=True)
        raise ProviderError('Cloudflare HTTP %s: %s' % (status, msg), retry_after=retry or DEFAULT_COOLDOWN_ERROR, kind='server')
    b64 = (j.get('result') or {}).get('image') if isinstance(j, dict) else None
    data = decode_b64_image(b64)
    if not data:
        raise ProviderError('Cloudflare respondeu sem imagem: %s' % body_text(body, 200), retry_after=DEFAULT_COOLDOWN_ERROR, kind='server')
    return data, {'model': model, 'watermark': False}


def provider_pollinations_key(prompt, aspect, seed):
    key = os.environ['POLLINATIONS_API_KEY'].strip()
    model = os.environ.get('POLLINATIONS_MODEL', 'flux').strip()
    w, h = fit_dims(aspect, int(os.environ.get('POLLINATIONS_MAX_SIDE', '1024')))
    q = {'width': w, 'height': h, 'model': model, 'nologo': 'true'}
    if seed is not None:
        q['seed'] = seed
    url = 'https://gen.pollinations.ai/image/%s?%s' % (urllib.parse.quote(prompt, safe=''), urllib.parse.urlencode(q))
    status, headers, body = http(url, 'GET', {'Authorization': 'Bearer ' + key}, timeout=180)
    ctype = headers.get('content-type', '')
    if status == 200 and ctype.startswith('image/'):
        return body, {'model': model, 'watermark': False, 'requested': '%dx%d' % (w, h)}
    msg = body_text(body)
    retry = retry_from_response(headers, body, msg)
    if status in (401, 403):
        raise ProviderError('chave do Pollinations inválida/expirada (%s): %s' % (status, msg), retry_after=DEFAULT_COOLDOWN_QUOTA, fatal=True)
    if status in (402, 429):
        raise ProviderError('Pollinations sem saldo/limite (%s): %s' % (status, msg), retry_after=retry or DEFAULT_COOLDOWN_QUOTA, fatal=True, kind='quota')
    raise ProviderError('Pollinations HTTP %s: %s' % (status, msg), retry_after=retry or DEFAULT_COOLDOWN_ERROR, kind='server')


def provider_agnes(prompt, aspect, seed):
    key = os.environ['AGNES_API_KEY'].strip()
    model = os.environ.get('AGNES_IMAGE_MODEL', 'agnes-image-2.1-flash').strip()
    w, h = fit_dims(aspect, 1024)
    payload = {'model': model, 'prompt': prompt, 'n': 1, 'size': '%dx%d' % (w, h), 'response_format': 'b64_json'}
    if seed is not None:
        payload['seed'] = seed
    status, headers, body = http_json('https://apihub.agnes-ai.com/v1/images/generations', 'POST', {'Authorization': 'Bearer ' + key}, payload, timeout=180)
    j = json_or_none(body)
    if status == 200 and isinstance(j, dict) and isinstance(j.get('data'), list) and j['data']:
        item = j['data'][0] if isinstance(j['data'][0], dict) else {}
        data = decode_b64_image(item.get('b64_json')) or (download_url(item['url']) if item.get('url') else None)
        if data:
            return data, {'model': model, 'watermark': False, 'requested': '%dx%d' % (w, h)}
    msg = body_text(body)
    retry = retry_from_response(headers, body, msg)
    if status in (401, 403):
        raise ProviderError('chave Agnes inválida (%s): %s' % (status, msg), retry_after=DEFAULT_COOLDOWN_QUOTA, fatal=True)
    if status in (402, 429):
        raise ProviderError('limite Agnes (%s): %s' % (status, msg), retry_after=retry or 5 * 60, kind='limit')
    raise ProviderError('Agnes HTTP %s: %s' % (status, msg), retry_after=retry or DEFAULT_COOLDOWN_ERROR, kind='server')


def provider_bigmodel(prompt, aspect, seed):
    key = os.environ['BIGMODEL_API_KEY'].strip()
    model = os.environ.get('BIGMODEL_IMAGE_MODEL', 'cogview-3-flash').strip()
    payload = {'model': model, 'prompt': prompt}
    status, headers, body = http_json('https://open.bigmodel.cn/api/paas/v4/images/generations', 'POST', {'Authorization': 'Bearer ' + key}, payload, timeout=180)
    j = json_or_none(body)
    if status == 200 and isinstance(j, dict) and isinstance(j.get('data'), list) and j['data']:
        item = j['data'][0] if isinstance(j['data'][0], dict) else {}
        data = decode_b64_image(item.get('b64_json')) or (download_url(item['url']) if item.get('url') else None)
        if data:
            return data, {'model': model, 'watermark': False}
    msg = body_text(body)
    retry = retry_from_response(headers, body, msg)
    if status in (401, 403):
        raise ProviderError('chave BigModel inválida (%s): %s' % (status, msg), retry_after=DEFAULT_COOLDOWN_QUOTA, fatal=True)
    if status == 429:
        raise ProviderError('limite BigModel (%s): %s' % (status, msg), retry_after=retry or 5 * 60, kind='limit')
    raise ProviderError('BigModel HTTP %s: %s' % (status, msg), retry_after=retry or DEFAULT_COOLDOWN_ERROR, kind='server')


def provider_gemini(prompt, aspect, seed):
    key = os.environ['GEMINI_API_KEY'].strip()
    model = os.environ.get('GEMINI_IMAGE_MODEL', 'gemini-2.5-flash-image').strip()
    payload = {
        'contents': [{'parts': [{'text': prompt}]}],
        'generationConfig': {'responseModalities': ['IMAGE']},
    }
    url = 'https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent' % urllib.parse.quote(model)
    status, headers, body = http_json(url, 'POST', {'x-goog-api-key': key}, payload, timeout=180)
    j = json_or_none(body)
    if status == 200 and isinstance(j, dict):
        try:
            parts = j['candidates'][0]['content']['parts']
            for p in parts:
                inline = p.get('inlineData') or p.get('inline_data') or {}
                data = decode_b64_image(inline.get('data'))
                if data:
                    return data, {'model': model, 'watermark': False}
        except Exception:
            pass
    msg = body_text(body)
    retry = retry_from_response(headers, body, msg)
    if status in (401, 403):
        raise ProviderError('chave Gemini inválida (%s): %s' % (status, msg), retry_after=DEFAULT_COOLDOWN_QUOTA, fatal=True)
    if status == 429:
        low = msg.lower()
        daily = ('per day' in low) or ('daily' in low) or ('quota' in low)
        raise ProviderError('limite Gemini (%s): %s' % (status, msg), retry_after=retry or (12 * 3600 if daily else 5 * 60), fatal=daily, kind='limit')
    raise ProviderError('Gemini HTTP %s: %s' % (status, msg), retry_after=retry or DEFAULT_COOLDOWN_ERROR, kind='server')


def provider_openai(prompt, aspect, seed):
    key = os.environ['OPENAI_API_KEY'].strip()
    model = os.environ.get('OPENAI_IMAGE_MODEL', 'gpt-image-1').strip()
    w, h = fit_dims(aspect, 1024)
    payload = {'model': model, 'prompt': prompt, 'n': 1, 'size': '%dx%d' % (w, h)}
    status, headers, body = http_json('https://api.openai.com/v1/images/generations', 'POST', {'Authorization': 'Bearer ' + key}, payload, timeout=180)
    j = json_or_none(body)
    if status == 200 and isinstance(j, dict) and isinstance(j.get('data'), list) and j['data']:
        item = j['data'][0] if isinstance(j['data'][0], dict) else {}
        data = decode_b64_image(item.get('b64_json')) or (download_url(item['url']) if item.get('url') else None)
        if data:
            return data, {'model': model, 'watermark': False, 'requested': '%dx%d' % (w, h)}
    msg = body_text(body)
    retry = retry_from_response(headers, body, msg)
    if status in (401, 403):
        raise ProviderError('chave OpenAI recusada (%s): %s' % (status, msg), retry_after=DEFAULT_COOLDOWN_QUOTA, fatal=True)
    if status == 429:
        low = msg.lower()
        billing = ('quota' in low) or ('billing' in low) or ('insufficient' in low)
        raise ProviderError('limite OpenAI (%s): %s' % (status, msg), retry_after=retry or (12 * 3600 if billing else 5 * 60), fatal=billing, kind='limit')
    raise ProviderError('OpenAI HTTP %s: %s' % (status, msg), retry_after=retry or DEFAULT_COOLDOWN_ERROR, kind='server')


def provider_stability(prompt, aspect, seed):
    key = os.environ['STABILITY_API_KEY'].strip()
    ratio = aspect_ratio(aspect)
    if ratio > 1.5:
        ar = '16:9'
    elif ratio > 1.2:
        ar = '3:2'
    elif ratio > 0.95:
        ar = '1:1'
    elif ratio > 0.8:
        ar = '4:5'
    elif ratio > 0.62:
        ar = '3:4'
    else:
        ar = '9:16'
    fields = {'prompt': prompt, 'output_format': 'png', 'aspect_ratio': ar}
    if seed is not None:
        fields['seed'] = str(seed)
    boundary = '----wb' + uuid.uuid4().hex
    chunks = []
    for k, v in fields.items():
        chunks.append(('--%s\r\nContent-Disposition: form-data; name="%s"\r\n\r\n%s\r\n' % (boundary, k, v)).encode('utf-8'))
    chunks.append(('--%s--\r\n' % boundary).encode('utf-8'))
    body = b''.join(chunks)
    status, headers, resp = http('https://api.stability.ai/v2beta/stable-image/generate/core', 'POST',
                                 {'Authorization': 'Bearer ' + key, 'Accept': 'image/*', 'Content-Type': 'multipart/form-data; boundary=' + boundary}, body, timeout=180)
    ctype = headers.get('content-type', '')
    if status == 200 and ctype.startswith('image/'):
        return resp, {'model': 'stable-image-core', 'watermark': False}
    msg = body_text(resp)
    retry = retry_from_response(headers, resp, msg)
    if status in (401, 403):
        raise ProviderError('chave Stability inválida (%s): %s' % (status, msg), retry_after=DEFAULT_COOLDOWN_QUOTA, fatal=True)
    if status == 402 or status == 429 or 'credit' in msg.lower():
        raise ProviderError('sem créditos/limite Stability (%s): %s' % (status, msg), retry_after=DEFAULT_COOLDOWN_QUOTA, fatal=True, kind='quota')
    raise ProviderError('Stability HTTP %s: %s' % (status, msg), retry_after=retry or DEFAULT_COOLDOWN_ERROR, kind='server')


def provider_ovh(prompt, aspect, seed):
    key = os.environ.get('OVH_AI_ENDPOINTS_KEY', '').strip()
    model = os.environ.get('OVH_IMAGE_MODEL', 'stable-diffusion-xl-base-v10').strip()
    w, h = sdxl_dims(aspect)
    payload = {'model': model, 'prompt': prompt, 'size': '%dx%d' % (w, h), 'response_format': 'b64_json', 'n': 1}
    headers = {'Authorization': 'Bearer ' + key} if key else {}
    status, hdrs, body = http_json('https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/images/generations', 'POST', headers, payload, timeout=150)
    j = json_or_none(body)
    if status == 200 and isinstance(j, dict) and isinstance(j.get('data'), list) and j['data']:
        item = j['data'][0] if isinstance(j['data'][0], dict) else {}
        data = decode_b64_image(item.get('b64_json')) or (download_url(item['url']) if item.get('url') else None)
        if data:
            return data, {'model': model, 'watermark': False, 'requested': '%dx%d' % (w, h)}
    msg = body_text(body)
    retry = retry_from_response(hdrs, body, msg)
    if status == 429:
        raise ProviderError('cota anônima do OVH esgotada (%s): %s' % (status, msg), retry_after=retry or 6 * 3600, fatal=True, kind='quota')
    if status in (401, 403):
        raise ProviderError('chave OVH recusada (%s): %s' % (status, msg), retry_after=DEFAULT_COOLDOWN_QUOTA if key else 60, fatal=bool(key))
    raise ProviderError('OVH HTTP %s: %s' % (status, msg), retry_after=retry or DEFAULT_COOLDOWN_ERROR, kind='server')


def provider_pollinations(prompt, aspect, seed):
    # rota clássica anônima: 1 imagem / 45 s por IP, lado maior 768, marca d'água no canto
    w, h = fit_dims(aspect, 768, rounding=64, min_side=256)
    q = {'width': w, 'height': h, 'nologo': 'true'}
    if seed is not None:
        q['seed'] = seed
    url = 'https://image.pollinations.ai/prompt/%s?%s' % (urllib.parse.quote(prompt, safe=''), urllib.parse.urlencode(q))
    status, headers, body = http(url, 'GET', timeout=240)
    ctype = headers.get('content-type', '')
    if status == 200 and ctype.startswith('image/'):
        return body, {'model': headers.get('x-model', 'sana'), 'watermark': True, 'requested': '%dx%d' % (w, h)}
    msg = body_text(body)
    retry = retry_from_response(headers, body, msg)
    if status == 402:
        raise ProviderError('limite anônimo do Pollinations (%s): %s' % (status, msg), retry_after=retry or 48, kind='limit')
    if status == 429:
        raise ProviderError('Pollinations ocupado (%s): %s' % (status, msg), retry_after=retry or 30, kind='limit')
    if status == 503:
        raise ProviderError('Pollinations sobrecarregado (503): %s' % msg, retry_after=retry or 60, kind='server')
    if status in (401, 403):
        raise ProviderError('Pollinations recusou (%s): %s' % (status, msg), retry_after=DEFAULT_COOLDOWN_QUOTA, fatal=True)
    raise ProviderError('Pollinations HTTP %s: %s' % (status, msg), retry_after=retry or DEFAULT_COOLDOWN_ERROR, kind='server')


def provider_aihorde(prompt, aspect, seed):
    key = os.environ.get('AIHORDE_API_KEY', '0000000000').strip() or '0000000000'
    model = os.environ.get('AIHORDE_MODEL', 'stable_diffusion').strip()
    w, h = fit_dims(aspect, 576, rounding=64, min_side=256)
    headers = {'apikey': key, 'Client-Agent': 'world-bloom-idle:1.0:https://github.com/DevJpss/world-bloom-idle'}
    payload = {
        'prompt': prompt,
        'params': {'width': w, 'height': h, 'steps': 20, 'cfg_scale': 7, 'sampler_name': 'k_euler', 'n': 1},
        'models': [model], 'nsfw': False, 'censor_nsfw': True, 'trusted_workers': False,
    }
    if seed is not None:
        payload['params']['seed'] = str(seed)
    status, hdrs, body = http_json('https://aihorde.net/api/v2/generate/async', 'POST', headers, payload, timeout=60)
    j = json_or_none(body)
    if status in (401, 403):
        raise ProviderError('AI Horde recusou (%s): %s' % (status, body_text(body)), retry_after=DEFAULT_COOLDOWN_QUOTA, fatal=True)
    if status != 202 or not isinstance(j, dict) or not j.get('id'):
        msg = body_text(body)
        retry = retry_from_response(hdrs, body, msg)
        raise ProviderError('AI Horde HTTP %s: %s' % (status, msg), retry_after=retry or DEFAULT_COOLDOWN_ERROR, kind='server')
    job_id = j['id']
    max_wait = int(os.environ.get('AIHORDE_MAX_WAIT', '900'))
    deadline = time.time() + max_wait
    time.sleep(4)
    while time.time() < deadline:
        st, _, cbody = http('https://aihorde.net/api/v2/generate/check/%s' % job_id, 'GET', headers, timeout=30)
        cj = json_or_none(cbody)
        if isinstance(cj, dict):
            if cj.get('faulted'):
                raise ProviderError('AI Horde falhou no job', retry_after=300, kind='server')
            if cj.get('done'):
                break
        time.sleep(8)
    else:
        try:
            http('https://aihorde.net/api/v2/generate/status/%s' % job_id, 'DELETE', headers, timeout=20)
        except Exception:
            pass
        raise ProviderError('AI Horde passou de %ds na fila' % max_wait, retry_after=600, kind='limit')
    st, _, sbody = http('https://aihorde.net/api/v2/generate/status/%s' % job_id, 'GET', headers, timeout=45)
    sj = json_or_none(sbody)
    if st == 200 and isinstance(sj, dict) and sj.get('generations'):
        img = sj['generations'][0].get('img')
        if img:
            data = download_url(img)
            if data:
                return data, {'model': model, 'watermark': False, 'horde_job': job_id}
    raise ProviderError('AI Horde respondeu sem imagem', retry_after=60, kind='server')


# ordem de prioridade (chaves primeiro; anônimos depois; AI Horde só com --allow-slow)
PROVIDERS = [
    ('cloudflare', provider_cloudflare, 'grátis ~170 imgs/dia (CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN)'),
    ('pollinations-key', provider_pollinations_key, 'grátis ~125 imgs no 1º key (POLLINATIONS_API_KEY)'),
    ('agnes', provider_agnes, 'grátis com rate limit (AGNES_API_KEY)'),
    ('bigmodel', provider_bigmodel, 'CogView-3-Flash grátis (BIGMODEL_API_KEY)'),
    ('gemini', provider_gemini, 'Nano Banana (GEMINI_API_KEY; API paga em 2026)'),
    ('openai', provider_openai, 'gpt-image-1 (OPENAI_API_KEY; pago)'),
    ('stability', provider_stability, '25 créditos grátis (STABILITY_API_KEY)'),
    ('ovh', provider_ovh, 'grátis anônimo: 1 imagem e depois cota longa (OVH_AI_ENDPOINTS_KEY opcional)'),
    ('pollinations', provider_pollinations, "grátis anônimo: 1 imagem/45s, 768px, marca d'água"),
    ('aihorde', provider_aihorde, 'grátis anônimo: fila lenta (~10–30 min), 576px — use --allow-slow'),
]
PROVIDER_MAP = {name: fn for name, fn, _ in PROVIDERS}
ORDER = [name for name, _, _ in PROVIDERS]


# ------------------------------------------------------------------ pós-processamento (PIL)


def postprocess(img_bytes, out_path, cover=None, resize=None, webp_quality=None, keep_orig=False):
    """Salva a imagem; opcionalmente converte para WebP, redimensiona e faz crop central (cover WxH)."""
    out_path = Path(out_path)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    raw_ext = image_ext(img_bytes)
    if keep_orig:
        orig = out_path.with_name(out_path.stem + '.orig.' + raw_ext)
        orig.write_bytes(img_bytes)
    needs_pil = bool(cover or resize or webp_quality or out_path.suffix.lower() == '.webp')
    if not needs_pil:
        final = out_path.with_suffix('.' + raw_ext) if out_path.suffix.lower() in ('', '.img', '.bin') else out_path
        final.write_bytes(img_bytes)
        return final, None
    from PIL import Image
    im = Image.open(io.BytesIO(img_bytes))
    if im.mode in ('RGBA', 'LA', 'P'):
        im = im.convert('RGBA')
        bg = Image.new('RGBA', im.size, (12, 14, 44, 255))
        im = Image.alpha_composite(bg, im).convert('RGB')
    else:
        im = im.convert('RGB')
    if cover:
        try:
            tw, th = [int(x) for x in cover.lower().split('x')]
        except Exception:
            raise SystemExit('--cover precisa ser LARGURAxALTURA (ex.: 1600x900)')
        src_ratio = im.width / im.height
        dst_ratio = tw / th
        if src_ratio > dst_ratio:
            nw = int(round(im.height * dst_ratio))
            x0 = (im.width - nw) // 2
            im = im.crop((x0, 0, x0 + nw, im.height))
        else:
            nh = int(round(im.width / dst_ratio))
            y0 = (im.height - nh) // 2
            im = im.crop((0, y0, im.width, y0 + nh))
        im = im.resize((tw, th), Image.LANCZOS)
    if resize:
        try:
            tw, th = [int(x) for x in resize.lower().split('x')]
        except Exception:
            raise SystemExit('--resize precisa ser LARGURAxALTURA (ex.: 1024x1024)')
        im = im.resize((tw, th), Image.LANCZOS)
    if webp_quality or out_path.suffix.lower() == '.webp':
        q = int(webp_quality or 86)
        final = out_path if out_path.suffix.lower() == '.webp' else out_path.with_suffix('.webp')
        im.save(final, 'WEBP', quality=q, method=6)
        return final, {'width': im.width, 'height': im.height, 'format': 'webp', 'quality': q}
    final = out_path if out_path.suffix.lower() in ('.jpg', '.jpeg', '.png') else out_path.with_suffix('.jpg')
    if final.suffix.lower() in ('.jpg', '.jpeg'):
        im.save(final, 'JPEG', quality=92, optimize=True)
    else:
        im.save(final, 'PNG')
    return final, {'width': im.width, 'height': im.height, 'format': final.suffix.lstrip('.')}


# ------------------------------------------------------------------ comandos


def print_status(state, allow_slow=False):
    now = time.time()
    print('%-17s %-9s %-22s %s' % ('PROVEDOR', 'STATUS', 'COOLDOWN', 'COMO HABILITAR / DETALHE'))
    for name, _, desc in PROVIDERS:
        configured = is_configured(name, allow_slow)
        entry = state.get('providers', {}).get(name, {})
        until = float(entry.get('cooldownUntil') or 0)
        if not configured:
            st = 'off'
            cd = '-'
        elif until > now:
            st = 'cooldown'
            cd = fmt_duration(until - now)
        else:
            st = 'pronto'
            cd = '-'
        extra = desc
        if entry.get('reason') and until > now:
            extra += ' | último erro: ' + entry['reason'][:90]
        if entry.get('ok'):
            extra += ' | ok=%s' % entry['ok']
        print('%-17s %-9s %-22s %s' % (name, st, cd, extra))
    if not ENV_PATH.exists():
        print('\nDica: crie scripts/art/.imagegen.env com KEY=VALOR para habilitar provedores com chave (arquivo ignorado no git).')


def append_history(record):
    try:
        HISTORY_PATH.parent.mkdir(parents=True, exist_ok=True)
        with HISTORY_PATH.open('a', encoding='utf-8') as fh:
            fh.write(json.dumps(record, ensure_ascii=False) + '\n')
    except Exception:
        pass


def run_generate(args):
    prompt = args.prompt
    if args.prompt_file:
        prompt = Path(args.prompt_file).read_text(encoding='utf-8').strip()
    if not prompt:
        raise SystemExit('informe --prompt "..." ou --prompt-file arquivo')
    state = load_state()
    now = time.time()
    configured = {name for name in ORDER if is_configured(name, args.allow_slow)}
    if args.provider != 'auto':
        if args.provider not in PROVIDER_MAP:
            raise SystemExit('provedor desconhecido: %s (use: auto, %s)' % (args.provider, ', '.join(ORDER)))
        if args.provider not in configured:
            raise SystemExit('provedor %s não está configurado (defina as variáveis de ambiente / .imagegen.env ou use --allow-slow para o aihorde)' % args.provider)
        order = [args.provider]
    else:
        order = ORDER
    if not any(n in configured for n in order):
        raise SystemExit('nenhum provedor configurado — os anônimos ovh/pollinations deveriam estar disponíveis; rode --status')

    deadline = time.time() + max(0, args.wait)
    attempt = 0
    last_report = []
    while True:
        attempt += 1
        picked = None
        soonest = None
        soonest_name = None
        for name in order:
            if name not in configured:
                continue
            entry = state.get('providers', {}).get(name, {})
            until = float(entry.get('cooldownUntil') or 0)
            if until > now:
                if soonest is None or until < soonest:
                    soonest, soonest_name = until, name
                continue
            picked = name
            break
        if picked:
            fn = PROVIDER_MAP[picked]
            try:
                t0 = time.time()
                if args.verbose:
                    print('[%s] gerando...' % picked)
                img_bytes, meta = fn(prompt, args.aspect, args.seed)
                elapsed = time.time() - t0
                mark_success(state, picked)
                save_state(state)
                final, info = postprocess(img_bytes, args.out, cover=args.cover, resize=args.resize,
                                          webp_quality=args.webp, keep_orig=args.keep_orig)
                raw_ext = image_ext(img_bytes)
                record = {
                    'at': time.strftime('%Y-%m-%dT%H:%M:%S'), 'provider': picked, 'prompt': prompt,
                    'out': str(final), 'raw_format': raw_ext, 'raw_bytes': len(img_bytes),
                    'aspect': args.aspect, 'meta': meta, 'post': info, 'elapsed_s': round(elapsed, 1),
                }
                append_history(record)
                print('IMAGEM_OK provedor=%s arquivo=%s bytes=%d formato=%s tempo=%.1fs' % (picked, final, final.stat().st_size, raw_ext, elapsed))
                if args.json:
                    print(json.dumps(record, ensure_ascii=False))
                return 0
            except ProviderError as e:
                if e.retry_after is not None:
                    cd = max(1, int(e.retry_after))
                elif e.fatal:
                    cd = DEFAULT_COOLDOWN_QUOTA
                else:
                    cd = DEFAULT_COOLDOWN_LIMIT
                mark_cooldown(state, picked, cd, str(e), kind=e.kind)
                save_state(state)
                print('[%s] indisponível: %s -> cooldown %s' % (picked, str(e)[:180], fmt_duration(cd)))
                last_report.append('%s: %s' % (picked, str(e)[:120]))
                now = time.time()
                continue  # tenta o próximo provedor na mesma passada
            except NetworkError as e:
                mark_cooldown(state, picked, DEFAULT_COOLDOWN_ERROR, 'rede: %s' % e, kind='network')
                save_state(state)
                print('[%s] erro de rede: %s -> cooldown %s' % (picked, str(e)[:120], fmt_duration(DEFAULT_COOLDOWN_ERROR)))
                now = time.time()
                continue
            except Exception as e:
                # erro inesperado não deve travar a rotação
                mark_cooldown(state, picked, DEFAULT_COOLDOWN_LIMIT, '%s: %s' % (type(e).__name__, e), kind='error')
                save_state(state)
                print('[%s] erro inesperado: %s: %s -> cooldown %s' % (picked, type(e).__name__, str(e)[:140], fmt_duration(DEFAULT_COOLDOWN_LIMIT)))
                now = time.time()
                continue
        # nenhum provedor pronto agora
        now = time.time()
        if soonest is not None and args.wait > 0 and soonest <= deadline:
            sleep_s = max(0.5, min(soonest - now, deadline - now) + 0.6)
            print('todos em cooldown; aguardando %s até %s liberar (orçamento --wait %ds)...' % (fmt_duration(sleep_s), soonest_name, args.wait))
            time.sleep(sleep_s)
            now = time.time()
            continue
        print('SEM_PROVEDOR todas as fontes configuradas estão em cooldown (ou sem cota).')
        if soonest is not None:
            print('próxima janela: %s em %s (use --wait N para aguardar automaticamente)' % (soonest_name, fmt_duration(soonest - now)))
        if last_report:
            print('tentativas desta chamada:')
            for line in last_report[-6:]:
                print('  - ' + line)
        print_status(state, args.allow_slow)
        return 2


def run_post(args):
    src = Path(args.post)
    if not src.exists():
        raise SystemExit('arquivo não encontrado: %s' % src)
    data = src.read_bytes()
    out = args.out or str(src.with_name(src.stem + '.webp'))
    final, info = postprocess(data, out, cover=args.cover, resize=args.resize, webp_quality=args.webp, keep_orig=False)
    append_history({'at': time.strftime('%Y-%m-%dT%H:%M:%S'), 'provider': 'post', 'src': str(src), 'out': str(final), 'post': info})
    print('POST_OK arquivo=%s bytes=%d %s' % (final, final.stat().st_size, info or ''))
    return 0


def self_test():
    ok = 0

    def check(cond, label):
        nonlocal ok
        if not cond:
            raise AssertionError('self-test falhou: ' + label)
        ok += 1

    check(parse_retry_after('33') == 33, 'retry-after numérico')
    check(parse_retry_after('120s') == 120, 'retry-after com s')
    check(parse_retry_after('2m') == 120, 'retry-after com m')
    check(parse_retry_after('lixo') is None, 'retry-after inválido')
    msg = 'Free limit reached: 1 image every 45 seconds per network. Retry after 33s, or get unlimited'
    check(parse_retry_from_text(msg) == 33, 'Retry after 33s no texto')
    check(parse_retry_from_text('Please try again in 2 minutes') == 120, 'try again in 2 minutes')
    check(parse_retry_from_text('sem dica') is None, 'texto sem retry')
    check(fit_dims('1:1', 768) == (768, 768), 'dims 1:1')
    w, h = fit_dims('16:9', 768)
    check(w <= 768 and h <= 768 and w % 64 == 0 and abs(w / h - 16 / 9) < 0.09, 'dims 16:9')
    check(sdxl_dims('1:1') == (1024, 1024) and sdxl_dims('16:9') == (1792, 1024) and sdxl_dims('9:16') == (1024, 1792), 'SDXL tamanhos válidos')
    check(all(sdxl_dims(a) in SDXL_ALLOWED for a in ('1:1', '16:9', '3:4', '4:3', '2:3', '9:16', '21:9', '5:4')), 'SDXL sempre em tamanho aceito')
    check(image_ext(b'\xff\xd8\xff\xe1abc') == 'jpg' and image_ext(b'\x89PNG\r\n\x1a\n') == 'png' and image_ext(b'RIFF0000WEBP') == 'webp', 'detecta formato')
    # rotação: A em cooldown -> escolhe B; B também -> escolhe C; todos em cooldown -> none + próxima janela
    st = default_state()
    now = 1000.0
    mark_cooldown(st, 'ovh', 479000, 'retry-after grande', now=now)
    pick, soonest, soonest_name = pick_available(['ovh', 'pollinations', 'aihorde'], st, now + 1, {'ovh', 'pollinations'})
    check(pick == 'pollinations' and soonest_name == 'ovh' and soonest == now + 479000, 'pula cooldown e escolhe o próximo')
    mark_cooldown(st, 'pollinations', 48, 'limite 45s', now=now)
    pick2, soonest2, soonest_name2 = pick_available(['ovh', 'pollinations', 'aihorde'], st, now + 2, {'ovh', 'pollinations'})
    check(pick2 is None and soonest_name2 == 'pollinations' and abs(soonest2 - (now + 48)) < 0.01, 'todos em cooldown devolve próximo')
    pick3, _, _ = pick_available(['ovh', 'pollinations'], st, now + 60, {'ovh', 'pollinations'})
    check(pick3 == 'pollinations', 'libera após o cooldown')
    mark_success(st, 'pollinations', now=now + 60)
    check(st['providers']['pollinations']['cooldownUntil'] == 0 and st['providers']['pollinations']['ok'] == 1, 'sucesso limpa cooldown e conta ok')
    # configuração
    old = {k: os.environ.pop(k, None) for k in ('CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_API_TOKEN', 'POLLINATIONS_API_KEY', 'AGNES_API_KEY')}
    check(is_configured('pollinations') and is_configured('ovh'), 'anônimos sempre prontos')
    check(not is_configured('cloudflare') and not is_configured('pollinations-key'), 'com chave fica off sem env')
    check(not is_configured('aihorde') and is_configured('aihorde', allow_slow=True), 'aihorde só com --allow-slow')
    os.environ['CLOUDFLARE_ACCOUNT_ID'] = 'x'; os.environ['CLOUDFLARE_API_TOKEN'] = 'y'
    check(is_configured('cloudflare'), 'cloudflare liga com as duas variáveis')
    for k, v in old.items():
        if v is None:
            os.environ.pop(k, None)
        else:
            os.environ[k] = v
    # ordem de prioridade: chaves antes dos anônimos
    check(ORDER.index('cloudflare') < ORDER.index('ovh') < ORDER.index('pollinations') < ORDER.index('aihorde'), 'ordem de prioridade')
    print('SELF_TEST_OK %d verificações' % ok)
    return 0


def main():
    load_env_file()
    ap = argparse.ArgumentParser(description='World Bloom Idle — geração de imagens por IA com rotação de provedores')
    ap.add_argument('--prompt', help='descrição da imagem')
    ap.add_argument('--prompt-file', help='arquivo de texto com o prompt')
    ap.add_argument('--out', help='arquivo de saída (ex.: scripts/art/ai/foo.jpg ou src/assets/art/foo.webp)')
    ap.add_argument('--aspect', default='1:1', help='aspecto: 1:1, 16:9, 9:16, 4:3, 3:2, 16:10, 21:9... (padrão 1:1)')
    ap.add_argument('--seed', type=int, default=None, help='semente (quando o provedor aceita)')
    ap.add_argument('--provider', default='auto', help='auto (rotação) ou nome de um provedor (use --status para listar)')
    ap.add_argument('--wait', type=int, default=50, help='segundos máximos para aguardar um cooldown quando todos estão ocupados (padrão 50; 0 = não espera)')
    ap.add_argument('--allow-slow', action='store_true', help='inclui o AI Horde anônimo (fila lenta, ~10–30 min) na rotação')
    ap.add_argument('--cover', help='crop central + redimensiona para LARGURAxALTURA (ex.: 1600x900)')
    ap.add_argument('--resize', help='redimensiona para LARGURAxALTURA (ex.: 1024x1024)')
    ap.add_argument('--webp', type=int, default=None, metavar='Q', help='salva como WebP com qualidade Q (ex.: 86)')
    ap.add_argument('--keep-orig', action='store_true', help='mantém o arquivo original ao lado da saída convertida')
    ap.add_argument('--post', help='não gera: converte/recorta uma imagem existente (ex.: gerada no navegador) para --out')
    ap.add_argument('--status', action='store_true', help='mostra provedores, chaves configuradas e cooldowns')
    ap.add_argument('--reset', nargs='?', const='*', help='limpa cooldowns (de um provedor ou de todos)')
    ap.add_argument('--self-test', action='store_true', help='roda os testes internos de rotação/limites')
    ap.add_argument('--json', action='store_true', help='imprime também o registro JSON no final')
    ap.add_argument('--verbose', action='store_true', help='mostra o progresso')
    args = ap.parse_args()

    if args.self_test:
        return self_test()
    state = load_state()
    if args.reset:
        if args.reset == '*':
            state = default_state()
        else:
            state.get('providers', {}).pop(args.reset, None)
        save_state(state)
        print('cooldowns limpos:', args.reset)
        if not args.status and not args.post and not args.prompt and not args.prompt_file:
            return 0
    if args.status:
        print_status(state, args.allow_slow)
        return 0
    if args.post:
        return run_post(args)
    if args.out is None:
        AI_OUT = HERE / 'ai'
        ext = 'webp' if args.webp else 'jpg'
        safe = re.sub(r'[^a-z0-9]+', '-', (args.prompt or 'imagem').lower()).strip('-')[:36] or 'imagem'
        args.out = str(AI_OUT / ('%s-%s.%s' % (time.strftime('%Y%m%d-%H%M%S'), safe, ext)))
    return run_generate(args)


if __name__ == '__main__':
    sys.exit(main())
