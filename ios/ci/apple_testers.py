"""Shows why someone can't join in TestFlight. Only reads from Apple. Prints states and counts, never a name, an email or a link: these logs are public."""
import apple_check as A

k = A.load_pem_private_key(A.key.strip().encode() + b'\n', None)
def ask(path, **q):
    code, a = A.get(path, k, **q)
    if code != 200: print(f'Apple answered {code} to {path.rsplit("/", 1)[-1]}:', ' '.join(str(e.get('code', '')) for e in a.get('errors', [])))
    return a.get('data', []) if code == 200 else []
app = next(d['id'] for d in ask('/v1/apps', **{'filter[bundleId]': A.APP}) if d['attributes']['bundleId'] == A.APP)
print('BUILDS')
for b in ask('/v1/builds', **{'filter[app]': app, 'sort': '-uploadedDate', 'limit': 5}):
    d = ask(f"/v1/builds/{b['id']}/buildBetaDetail"); d = d['attributes'] if d else {}
    r = ask('/v1/betaAppReviewSubmissions', **{'filter[build]': b['id']}); r = r[0]['attributes'] if r else {}
    print(f"  {b['attributes']['version']}: {b['attributes']['processingState']}, expired {b['attributes']['expired']}, inside testers {d.get('internalBuildState')}, outside testers {d.get('externalBuildState')}, review {r.get('betaReviewState', 'not asked for')} {r.get('submittedDate') or ''}")
print('GROUPS')
for n, g in enumerate(ask(f'/v1/apps/{app}/betaGroups', limit=50), 1):
    t = g['attributes']; people = [p['attributes'].get('state') for p in ask(f"/v1/betaGroups/{g['id']}/betaTesters", limit=200)]
    print(f"  {n}: {'inside' if t.get('isInternalGroup') else 'outside'}, builds {sorted(b['attributes']['version'] for b in ask('/v1/betaGroups/' + g['id'] + '/builds', limit=50))}, gets every build {t.get('hasAccessToAllBuilds')}, people {len(people)} {people}, link on {t.get('publicLinkEnabled')}, limit {t.get('publicLinkLimit') if t.get('publicLinkLimitEnabled') else 'none'}")
print('INVITATIONS TO APP STORE CONNECT STILL WAITING:', len(ask('/v1/userInvitations', limit=50)), '· PEOPLE WITH A LOGIN:', len(ask('/v1/users', limit=50)))
