"""Checks the four Apple secrets and the set-up in Apple's sites before a Mac is used. Only reads from Apple. Prints what is wrong, never a value: these logs are public."""
import json, os, re, sys, time, urllib.error, urllib.parse, urllib.request
import jwt
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.serialization import load_pem_private_key

API = os.environ.get('ASC_API', 'https://api.appstoreconnect.apple.com')
APP = 'io.github.brandoz17440.vigilia'; WIDGETS = APP + '.widgets'; PLUS = APP + '.plus'
UUID = r'[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}'; TEN = r'[A-Z0-9]{10}'
bad = []
def ok(t): print('OK      ' + t)
def fix(t): bad.append(t); print('::error::' + t)
def note(t): print('::notice::' + t)

team, key_id, issuer, key = (os.environ.get(n, '') for n in ('APPLE_TEAM_ID', 'ASC_KEY_ID', 'ASC_ISSUER_ID', 'ASC_PRIVATE_KEY'))

def shape():
    for name, v, want, what in (('APPLE_TEAM_ID', team, TEN, '10 capital letters and numbers'), ('ASC_KEY_ID', key_id, TEN, '10 capital letters and numbers'), ('ASC_ISSUER_ID', issuer, UUID, '36 characters in five groups joined by dashes')):
        if not v: fix(f'{name} is missing.')
        elif re.fullmatch(want, v): ok(f'{name} has the right shape')
        elif re.fullmatch(want, v.strip()): fix(f'{name} has a space or a blank line around it. Paste it again without one.')
        elif 'PRIVATE KEY' in v: fix(f'{name} holds the private key. It should be {what}.')
        elif re.fullmatch(UUID, v.strip()): fix(f'{name} holds what looks like the Issuer ID. It should be {what}.')
        elif re.fullmatch(TEN, v.strip()): fix(f'{name} holds what looks like a Key ID or Team ID. It should be {what}.')
        else: fix(f'{name} should be {what}. The saved value has {len(v)} characters.')
    if team and team == key_id: fix('APPLE_TEAM_ID and ASC_KEY_ID are the same. The Team ID is on developer.apple.com under Membership details; the Key ID is beside the key in App Store Connect.')
    if not key: fix('ASC_PRIVATE_KEY is missing.'); return None
    try:
        k = load_pem_private_key(key.strip().encode() + b'\n', None)
        if not isinstance(k, ec.EllipticCurvePrivateKey) or k.curve.name != 'secp256r1': raise ValueError
        ok('ASC_PRIVATE_KEY is a complete Apple key'); return k
    except Exception:
        if 'BEGIN PRIVATE KEY' not in key: fix('ASC_PRIVATE_KEY has no "-----BEGIN PRIVATE KEY-----" line. Copy everything in the .p8 file, including the first and last lines.')
        elif 'END PRIVATE KEY' not in key: fix('ASC_PRIVATE_KEY has no "-----END PRIVATE KEY-----" line. Copy everything in the .p8 file, including the first and last lines.')
        else: fix('ASC_PRIVATE_KEY is damaged. Open the .p8 file again, select all, copy, and paste it over the old value.')

def get(path, k, individual=False, **q): return send('GET', path, k, individual=individual, **q)
def send(method, path, k, body=None, individual=False, **q):
    now = int(time.time()); claims = {'iat': now - 10, 'exp': now + 600, 'aud': 'appstoreconnect-v1', **({'sub': 'user'} if individual else {'iss': issuer.strip()})}
    r = urllib.request.Request(API + path + ('?' + urllib.parse.urlencode(q) if q else ''), method=method, data=json.dumps(body).encode() if body else None,
        headers={'Content-Type': 'application/json', 'Authorization': 'Bearer ' + jwt.encode(claims, k, algorithm='ES256', headers={'kid': key_id.strip()})})
    for n in range(1 if method == 'POST' else 3):   # a repeated POST could make a second certificate
        try:
            with urllib.request.urlopen(r, timeout=60) as a: t = a.read(); return a.status, json.loads(t) if t.strip() else {}
        except urllib.error.HTTPError as e:
            if e.code < 500 and e.code != 429: 
                try: return e.code, json.load(e)
                except ValueError: return e.code, {}
        except OSError: pass
        time.sleep(5)
    return 0, {}

def ask(k):
    code, a = get('/v1/apps', k, **{'filter[bundleId]': APP, 'limit': 5})
    if code == 0: fix('Apple didn’t answer. Try again in a few minutes.'); return
    if code == 401:
        if get('/v1/apps', k, True, limit=1)[0] == 200: fix('This is an Individual key. Make a new one under Team Keys: App Store Connect, Users and Access, Integrations, App Store Connect API, Team Keys.')
        else: fix('Apple doesn’t accept the key. The Key ID, the Issuer ID and the .p8 file must all come from the same page (App Store Connect, Users and Access, Integrations, App Store Connect API, Team Keys) and the key must be listed there as Active. A key from the In-App Purchase page won’t work.')
        return
    if code == 403:
        codes = ' '.join(str(e.get('code', '')) for e in a.get('errors', []))
        fix('Apple has an agreement waiting for you to accept. Sign in to developer.apple.com/account and to App Store Connect, under Business.' if 'AGREEMENT' in codes else 'Apple accepts the key, but its role is too low. Make a new Team Key with the Admin role.'); return
    if code != 200: fix(f'Apple answered with error {code}.'); return
    ok('Apple accepts the key')
    if get('/v1/users', k, **{'limit': 1, 'fields[users]': 'roles'})[0] == 403: fix('The key isn’t an Admin key, which cloud signing needs. Make a new Team Key with the Admin role, then replace ASC_KEY_ID and ASC_PRIVATE_KEY.')
    else: ok('The key has the Admin role')
    code, b = get('/v1/bundleIds', k, **{'filter[identifier]': APP, 'include': 'bundleIdCapabilities', 'limit': 50})
    ids = {d['attributes']['identifier']: d for d in b.get('data', [])}; caps = {c['id']: c['attributes'].get('capabilityType') for c in b.get('included', []) if c['type'] == 'bundleIdCapabilities'}
    for i in (APP, WIDGETS):
        if i not in ids: fix(f'The app ID {i} isn’t registered. Step 4 in ios/README.md.'); continue
        has = [caps.get(c['id']) for c in ids[i].get('relationships', {}).get('bundleIdCapabilities', {}).get('data') or []]
        if 'APP_GROUPS' in has: ok(f'{i} is registered, with App Groups')
        else: fix(f'{i} is registered, but App Groups isn’t ticked. Step 4 in ios/README.md.')
        if ids[i]['attributes'].get('seedId') not in (None, team.strip()): fix('APPLE_TEAM_ID doesn’t match the team these app IDs belong to. Copy it from developer.apple.com/account, Membership details.')
    app = next((d for d in a.get('data', []) if d['attributes'].get('bundleId') == APP), None)
    if not app: fix('The app isn’t in App Store Connect yet. Step 6 in ios/README.md.'); return
    ok('The app is in App Store Connect')
    code, p = get(f"/v1/apps/{app['id']}/inAppPurchasesV2", k, limit=50)
    if any(d['attributes'].get('productId') == PLUS for d in p.get('data', [])): ok('Vigilia Plus is set up')
    else: note('Vigilia Plus isn’t set up in App Store Connect yet. TestFlight works without it, but nobody can buy Plus until step 7 in ios/README.md is done.')

if __name__ == '__main__':
    k = shape()
    if k and not bad: ask(k)
    print(f'\n{len(bad)} to fix' if bad else '\nEverything Apple needs for an upload is in place'); sys.exit(1 if bad else 0)
