"""After a failed upload: pulls the reasons out of Xcode's own logs. These logs are public, so it prints only error codes and messages, with names, addresses, IDs and tokens blanked."""
import glob, os, re, sys
WANT = [r'"?(?:status|statusCode|httpCode|httpStatus|resultCode)"?\s*[:=]\s*"?(\d{2,5})', r'"code"\s*[:=]\s*"([A-Z][A-Z_.]{3,80})"', r'"(?:title|detail)"\s*[:=]\s*"([^"]{3,300})"', r'(Error Domain=[\w.]+ Code=-?\d+)', r'NSLocalized(?:Description|FailureReason|RecoverySuggestion)=([^,}\n]{3,240})', r'(?:userString|resultString)\s*[:=]\s*"([^"]{3,300})"', r'(HTTP/\d(?:\.\d)? \d{3})', r'https://([a-z0-9.-]+\.apple\.com/[A-Za-z0-9/_.-]{0,60})']
def clean(t):
    for v in (os.environ.get(n, '').strip() for n in ('TEAM', 'KEY_ID', 'ISSUER')):
        if v: t = t.replace(v, '[id]')
    t = re.sub(r'[\w.+-]+@[\w-]+\.[\w.]+', '[email]', t); t = re.sub(r'eyJ[\w.-]+', '[token]', t); t = re.sub(r'[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}', '[id]', t)
    t = re.sub(r'\b(?=[A-Z0-9]*\d)[A-Z0-9]{10}\b', '[id]', t); t = re.sub(r"['‘“](?!io\.github)[^'’”]{2,80}['’”]", "'[name]'", t); return re.sub(r'(?i)\bteam (?:named? )?(?!id\b|with\b|has\b|is\b|was\b)[A-Z][\w .-]{2,60}', 'team [name]', t)
def reasons(text):
    out = []
    for w in WANT:
        for m in re.finditer(w, text):
            v = clean(m.group(1)).strip()
            if v not in ('200', '201', '204') and v not in out: out.append(v)
    return out
if __name__ == '__main__':
    for f in sorted(glob.glob(os.path.join(sys.argv[1], '**', '*.xcdistributionlogs', '*.log'), recursive=True)):
        r = reasons(open(f, errors='replace').read())
        if r: print('\n' + os.path.basename(f)); [print('  ' + x) for x in r[:40]]
