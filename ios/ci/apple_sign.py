"""Signing without Xcode's own sign-in, which Apple refuses to API keys once an app has an App Group.
  make <folder>          a certificate and two App Store profiles, made for this upload alone
  wait <build number>    until Apple has processed the build
  clean <folder|ids...>  deletes what `make` made, and nothing else
Prints no names or IDs: these logs are public."""
import base64, os, plistlib, subprocess, sys, time
import apple_check as A
from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization as S
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.x509.oid import NameOID

GROUP = 'group.' + A.APP
key = lambda: A.load_pem_private_key(A.key.strip().encode() + b'\n', None)
def stop(t): print('::error::' + t); sys.exit(1)
def why(a): return ' '.join(f"{e.get('code', '')}" for e in a.get('errors', [])) or 'no reason given'

def make(out):
    k = key(); os.makedirs(out, exist_ok=True); made = lambda kind, i: open(os.path.join(out, 'made.txt'), 'a').write(f'{kind}:{i}\n')
    code, b = A.get('/v1/bundleIds', k, **{'filter[identifier]': A.APP, 'limit': 50}); ids = {d['attributes']['identifier']: d['id'] for d in b.get('data', [])}
    if A.APP not in ids or A.WIDGETS not in ids: stop('An app ID is missing. Step 4 in ios/README.md.')
    own = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    csr = x509.CertificateSigningRequestBuilder().subject_name(x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, 'Vigilia upload')])).sign(own, hashes.SHA256())
    code, c = A.send('POST', '/v1/certificates', k, {'data': {'type': 'certificates', 'attributes': {'certificateType': 'DISTRIBUTION', 'csrContent': csr.public_bytes(S.Encoding.PEM).decode()}}})
    if code == 409: stop('Apple won’t make another distribution certificate, because the account already has as many as it allows. In developer.apple.com/account, under Certificates, revoke an Apple Distribution one you no longer use.')
    if code != 201: stop(f'Apple didn’t make the certificate: {code} {why(c)}')
    made('certificates', c['data']['id'])
    with open(os.open(os.path.join(out, 'key.pem'), os.O_WRONLY | os.O_CREAT, 0o600), 'wb') as f: f.write(own.private_bytes(S.Encoding.PEM, S.PrivateFormat.TraditionalOpenSSL, S.NoEncryption()))
    cert = x509.load_der_x509_certificate(base64.b64decode(c['data']['attributes']['certificateContent'])); open(os.path.join(out, 'cert.pem'), 'wb').write(cert.public_bytes(S.Encoding.PEM))
    names, bare = {}, []
    for i, short in ((A.APP, 'app'), (A.WIDGETS, 'widgets')):
        name = f"Vigilia upload {os.environ.get('GITHUB_RUN_ID', '0')}-{os.environ.get('GITHUB_RUN_ATTEMPT', '1')} {short}"
        code, p = A.send('POST', '/v1/profiles', k, {'data': {'type': 'profiles', 'attributes': {'name': name, 'profileType': 'IOS_APP_STORE'}, 'relationships': {
            'bundleId': {'data': {'type': 'bundleIds', 'id': ids[i]}}, 'certificates': {'data': [{'type': 'certificates', 'id': c['data']['id']}]}}}})
        if code != 201: stop(f'Apple didn’t make the {short} profile: {code} {why(p)}')
        made('profiles', p['data']['id']); raw = base64.b64decode(p['data']['attributes']['profileContent']); a = raw.index(b'<?xml'); info = plistlib.loads(raw[a:raw.index(b'</plist>', a) + 8])
        if GROUP not in info['Entitlements'].get('com.apple.security.application-groups', []):
            bare.append(i); print(f'::error::{i} has App Groups ticked, but no group chosen. In developer.apple.com/account, open Identifiers, then that ID, press Configure beside App Groups, tick the Vigilia group, then Continue, Assign, Done.'); continue
        print('OK      ' + i + ' has its App Group')
        open(os.path.join(out, info['UUID'] + '.mobileprovision'), 'wb').write(raw); names[i] = name; team = info['TeamIdentifier'][0]
    if bare: sys.exit(1)
    plistlib.dump({'method': 'app-store-connect', 'destination': 'export', 'signingStyle': 'manual', 'signingCertificate': 'Apple Distribution', 'teamID': team, 'provisioningProfiles': names, 'manageAppVersionAndBuildNumber': False}, open(os.path.join(out, 'export.plist'), 'wb'))
    print('Apple made a certificate and two profiles, and both profiles carry the App Group')

def clean(what):
    k, left = key(), 0
    if len(what) == 1 and '/' in what[0]: f = os.path.join(what[0], 'made.txt'); what = open(f).read().split() if os.path.exists(f) else []
    for w in reversed(what):   # profiles first, then the certificate they rest on
        kind, i = w.split(':', 1)
        if kind not in ('certificates', 'profiles'): continue
        code, _ = A.send('DELETE', f'/v1/{kind}/{i}', k)
        if code not in (200, 204, 404): left += 1
    print('::warning::Some of the signing pieces are still in the developer account' if left else 'The certificate and profiles made for this upload are gone')

def wait(build, minutes=45):
    k = key(); app = next(d['id'] for d in A.get('/v1/apps', k, **{'filter[bundleId]': A.APP})[1]['data'] if d['attributes']['bundleId'] == A.APP); end = time.time() + minutes * 60; last = None
    while time.time() < end:
        code, b = A.get('/v1/builds', k, **{'filter[app]': app, 'filter[version]': build, 'limit': 5}); s = next((d['attributes']['processingState'] for d in b.get('data', [])), 'not there yet')
        if s != last: print(time.strftime('%H:%M:%S'), 'build', build, s, flush=True); last = s
        if s == 'VALID': return
        if s in ('INVALID', 'FAILED'): stop('Apple took the upload and then rejected the build. The email from App Store Connect says why.')
        time.sleep(float(os.environ.get('EVERY', '30')))
    stop('Apple is still processing the build after 45 minutes. Look in App Store Connect, under TestFlight.')

if __name__ == '__main__':
    {'make': lambda: make(sys.argv[2]), 'clean': lambda: clean(sys.argv[2:]), 'wait': lambda: wait(sys.argv[2])}[sys.argv[1]]()
