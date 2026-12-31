"""Gives a build to the outside testers in TestFlight, and has Apple tell them about it.
  apple_share.py <build number>   the note they read comes from NOTES
With LOOK=1 it only says what it would do. Prints no names, emails or links: these logs are public."""
import os, sys, time
import apple_check as A

k = A.load_pem_private_key(A.key.strip().encode() + b'\n', None); look = os.environ.get('LOOK') == '1'; pause = float(os.environ.get('EVERY', '20'))
DONE = ('BETA_APPROVED', 'READY_FOR_BETA_TESTING', 'IN_BETA_TESTING')
def stop(t): print('::error::' + t); sys.exit(1)
def why(a): return ' '.join(str(e.get('code', '')) for e in a.get('errors', [])) or 'no reason given'
def ask(path, **q):
    code, a = A.get(path, k, **q)
    if code != 200: stop(f'Apple answered {code} to {path.rsplit("/", 1)[-1]}: {why(a)}')
    return a.get('data')
def change(what, method, path, kind, build=None, id=None, **attributes):
    if look: print('Would', what); return
    d = {'type': kind, **({'id': id} if id else {}), **({'attributes': attributes} if attributes else {}), **({'relationships': {'build': {'data': {'type': 'builds', 'id': build}}}} if build else {})}
    code, a = A.send(method, path, k, {'data': d})
    if code not in (200, 201, 204): stop(f'Couldn’t {what}: {code} {why(a)}')
    print('Done:', what)

number = sys.argv[1]; notes = (os.environ.get('NOTES') or '').strip()[:4000] or 'The newest version of Vigilia. Have a look around, and send feedback if anything looks wrong.'
app = next(d for d in ask('/v1/apps', **{'filter[bundleId]': A.APP}) if d['attributes']['bundleId'] == A.APP)
build = next(iter(ask('/v1/builds', **{'filter[app]': app['id'], 'filter[version]': number, 'sort': '-uploadedDate', 'limit': 1})), None) or stop(f'Apple has no build {number}')
groups = [g['id'] for g in ask(f"/v1/apps/{app['id']}/betaGroups", limit=50) if not g['attributes'].get('isInternalGroup')]
if not groups: print('There’s no outside group in TestFlight, so nobody to give it to'); sys.exit(0)
state = lambda: (lambda d: (d['id'], d['attributes']))(ask(f"/v1/builds/{build['id']}/buildBetaDetail"))

detail, now = state()
for _ in range(30):   # Apple can take a few minutes more to open a new build to outside testers
    if now['externalBuildState'] != 'PROCESSING': break
    time.sleep(pause); detail, now = state()
if now['externalBuildState'] in ('PROCESSING', 'PROCESSING_EXCEPTION', 'MISSING_EXPORT_COMPLIANCE', 'EXPIRED', 'BETA_REJECTED'): stop(f"Apple won’t take build {number} for outside testers: {now['externalBuildState']}")

text = ask(f"/v1/builds/{build['id']}/betaBuildLocalizations"); home = app['attributes'].get('primaryLocale', 'en-AU')
for t in text: change('write what’s new', 'PATCH', f"/v1/betaBuildLocalizations/{t['id']}", 'betaBuildLocalizations', id=t['id'], whatsNew=notes)
if not text: change('write what’s new', 'POST', '/v1/betaBuildLocalizations', 'betaBuildLocalizations', build=build['id'], locale=home, whatsNew=notes)
if not now.get('autoNotifyEnabled'): change('have Apple tell the testers', 'PATCH', f'/v1/buildBetaDetails/{detail}', 'buildBetaDetails', id=detail, autoNotifyEnabled=True)
for g in groups:
    if any(b['id'] == build['id'] for b in ask(f'/v1/betaGroups/{g}/builds', limit=200)): print('Already in the outside group'); continue
    if look: print('Would add it to the outside group'); continue
    code, a = A.send('POST', f'/v1/betaGroups/{g}/relationships/builds', k, {'data': [{'type': 'builds', 'id': build['id']}]})
    if code not in (200, 201, 204): stop(f'Couldn’t add it to the outside group: {code} {why(a)}')
    print('Done: add it to the outside group')
now = state()[1]
if now['externalBuildState'] == 'READY_FOR_BETA_SUBMISSION': change('send it to Apple for approval', 'POST', '/v1/betaAppReviewSubmissions', 'betaAppReviewSubmissions', build=build['id'])
for _ in range(1 if look else 15):   # later builds of a version often go straight through
    now = state()[1]
    if now['externalBuildState'] in DONE + ('BETA_REJECTED',) or look: break
    time.sleep(pause)
s = now['externalBuildState']; print(f"Build {number}, outside testers: {s}, Apple tells them: {now.get('autoNotifyEnabled')}")
if s == 'BETA_REJECTED': stop('Apple turned it down. The reason is in App Store Connect, under App Review.')
if s in DONE: print('::notice::Outside testers have it')
elif not look: print('::notice::It’s waiting for Apple’s approval. The testers are told by themselves once it’s approved')
