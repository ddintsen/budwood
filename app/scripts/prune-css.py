# Removes from the old style sheets every selector that belongs to markup that no longer exists.
#   python scripts/prune-css.py 'regex' file.css ...
import re, sys

dead = re.compile(sys.argv[1])

def split(text):
    """Top-level pieces of a style sheet: ('rule', prelude, body) or ('raw', text)."""
    out, i, n, start = [], 0, len(text), 0
    while i < n:
        c = text[i]
        if text.startswith('/*', i):
            i = text.index('*/', i + 2) + 2
            continue
        if c in '"\'':
            i += 1
            while text[i] != c:
                i += 2 if text[i] == chr(92) else 1
            i += 1
            continue
        if c == ';' and text[start:i].strip().startswith('@'):
            out.append(('raw', text[start:i + 1])); start = i = i + 1
            continue
        if c == '{':
            depth, j = 1, i + 1
            while depth:
                if text.startswith('/*', j):
                    j = text.index('*/', j + 2) + 2; continue
                if text[j] in '"\'':
                    q = text[j]; j += 1
                    while text[j] != q:
                        j += 2 if text[j] == chr(92) else 1
                    j += 1; continue
                depth += {'{': 1, '}': -1}.get(text[j], 0); j += 1
            out.append(('rule', text[start:i], text[i + 1:j - 1])); start = i = j
            continue
        i += 1
    out.append(('raw', text[start:]))
    return out

def selectors(s):
    parts, depth, cur = [], 0, ''
    for c in s:
        depth += {'(': 1, '[': 1, ')': -1, ']': -1}.get(c, 0)
        if c == ',' and not depth:
            parts.append(cur); cur = ''
        else:
            cur += c
    return parts + [cur]

gone = 0
def prune(text):
    global gone
    res = ''
    for piece in split(text):
        if piece[0] == 'raw':
            res += piece[1]; continue
        _, prelude, body = piece
        m = re.match(r'(\s*(?:/\*.*?\*/\s*)*)(.*)', prelude, re.S)
        lead, head = m[1], m[2]
        if head.startswith('@media') or head.startswith('@supports'):
            inner = prune(body)
            if re.sub(r'/\*.*?\*/', '', inner, flags=re.S).strip():
                res += lead + head + '{' + inner + '}'
            else:
                res += lead
        elif head.startswith('@'):
            res += prelude + '{' + body + '}'
        else:
            keep = [s for s in selectors(head) if not dead.search(s)]
            gone += len(selectors(head)) - len(keep)
            if keep:
                res += lead + ','.join(keep).lstrip() + (' ' if not keep[-1].endswith(' ') else '') + '{' + body + '}'
            else:
                res += lead.rstrip(' ')
    return res

for path in sys.argv[2:]:
    gone = 0
    s = open(path, encoding='utf8').read()
    t = re.sub(r'\n{3,}', '\n\n', prune(s))
    open(path, 'w', encoding='utf8', newline='').write(t)
    print(path, 'selectors removed:', gone, ' size', len(s), '->', len(t))
