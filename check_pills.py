import re, sys, glob, os
U = {"Cyber": "https://cyber.availabiliti.com/", "AI": "https://ai.availabiliti.com/", "PQC": "https://pqc.availabiliti.com/"}
root = sys.argv[1]; fixed = []
for p in glob.glob(os.path.join(root, "**", "*.html"), recursive=True):
    if "/.git/" in p: continue
    s = open(p, encoding="utf-8").read()
    n = re.sub(r'(<a class="bp" href=")([^"]*)("[^>]*>)(Cyber|AI|PQC)(</a>)', lambda m: m.group(1) + U[m.group(4)] + m.group(3) + m.group(4) + m.group(5), s)
    if n != s: open(p, "w", encoding="utf-8").write(n); fixed.append(os.path.relpath(p, root))
idx = open(os.path.join(root, "index.html"), encoding="utf-8").read()
labels = sorted(re.findall(r'class="bp[^"]*"[^>]*>(Cyber|AI|PQC)<', idx))
print("pill links repaired in:", fixed or "none", "| index.html pills:", labels)
sys.exit(0 if labels == ["AI", "Cyber", "PQC"] else 1)
