"""Patch the original CV PDF into language-specific versions (ES / EN).

Usage (from the repo root):
    python3 -m venv scripts/cv/.venv && scripts/cv/.venv/bin/pip install pymupdf   # once, venv is gitignored
    scripts/cv/.venv/bin/python scripts/cv/patch_cv.py --lang es [--debug-png scripts/cv/out]
    scripts/cv/.venv/bin/python scripts/cv/patch_cv.py --lang en [--debug-png scripts/cv/out]
    cp src/assets/cv-es.pdf src/assets/cv.pdf        # legacy path = Spanish version

Paths:
    source   scripts/cv/source/cv-original.pdf   (pristine copy, never modified; reruns are idempotent)
    content  scripts/cv/content.<lang>.json
    output   src/assets/cv-<lang>.pdf
    inspect  scripts/cv/inspect_cv.py            (dumps spans/rects to scripts/cv/out/spans.json)

The left column (profile, experience, education) is erased and re-flowed with the original
fonts/sizes/colours so new entries fit; the navy right column is kept (EN: headers translated).
"""
import argparse, json, pathlib
import pymupdf

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent.parent
FONTS = pathlib.Path('/System/Library/Fonts/Supplemental')

# Measured with inspect_cv.py (points; y values are text baselines)
LAYOUT = dict(
    left=42.0, width=333.0,              # left column text x and wrap width (navy column starts at x=403.8)
    h_size=14.0, body=9.0, body_lh=13.6,  # section header / body size, body line step
    title=10.0, title_lh=12.0,            # entry title size / line step
    date_size=6.0, date_ls=1.0,           # date size, letter spacing
    first_header_y=121.2, after_header=19.2, after_profile=35.4,
    after_exp_header=20.0, title_to_date=13.9, date_to_body=16.1,
    body_to_stack=19.8, stack_to_text=19.7, entry_gap=23.4,
    edu_gap=34.0, edu_first=20.1, edu_step=25.0,
    top2=52.5, bottom=806.0,             # page-2 first baseline, max baseline
    dark=(0.051, 0.067, 0.102), grey=(0.584, 0.608, 0.651), white=(1, 1, 1),
)
L = LAYOUT
F = {k: pymupdf.Font(fontfile=str(FONTS / v)) for k, v in
     dict(T='Tahoma.ttf', TB='Tahoma Bold.ttf', TR='Trebuchet MS.ttf').items()}
FILES = dict(T='Tahoma.ttf', TB='Tahoma Bold.ttf', TR='Trebuchet MS.ttf')

def wrap(text, font, size, width):
    lines, cur = [], ''
    for w in text.split():
        t = (cur + ' ' + w) if cur else w
        if font.text_length(t, size) <= width or not cur:
            cur = t
        else:
            lines.append(cur); cur = w
    return lines + ([cur] if cur else [])


class Flow:
    def __init__(self, doc):
        self.doc, self.pi, self.y = doc, 0, 0.0

    @property
    def page(self):
        return self.doc[self.pi]

    def text(self, s, font, size, y, color, x=None):
        self.page.insert_text((x or L['left'], y), s, fontname=font, fontfile=str(FONTS / FILES[font]),
                              fontsize=size, color=color)

    def ensure(self, need):
        """Start next page if baseline y + need would pass the bottom."""
        if self.y + need > L['bottom']:
            self.pi += 1
            if self.pi >= len(self.doc):
                raise RuntimeError('content overflows the available pages')
            self.y = L['top2']

    def lines(self, lines, font, size, lh, color, min_keep=2):
        for i, ln in enumerate(lines):
            # keep at least min_keep lines together at the page end
            remaining = len(lines) - i
            if self.y > L['bottom'] or (remaining >= min_keep and self.y + lh * (min_keep - 1) > L['bottom'] and i == 0):
                self.ensure(10**6)
            self.text(ln, font, size, self.y, color)
            self.y += lh
        self.y -= lh  # y = last baseline


def erase(page, rects):
    for r in rects:
        page.add_redact_annot(pymupdf.Rect(r), fill=False)
    page.apply_redactions(images=pymupdf.PDF_REDACT_IMAGE_NONE, graphics=pymupdf.PDF_REDACT_LINE_ART_NONE)


def build(lang, debug):
    c = json.loads((HERE / f'content.{lang}.json').read_text())
    doc = pymupdf.open(HERE / 'source' / 'cv-original.pdf')
    p1, p2 = doc[0], doc[1]
    # --- right column (EN only): translate headers + "API REST"
    if lang == 'en':
        erase(p1, [(437, 118, 500, 133), (437, 250, 500, 264), (437, 390, 474, 402)])
        for txt, y in ((c['headers']['contact'], 129.0), (c['headers']['skills'], 259.9)):
            p1.insert_text((437.6, y), txt, fontname='TR', fontfile=str(FONTS / FILES['TR']), fontsize=9, color=L['white'])
        p1.insert_text((437.6, 399.2), c['skillApiRest'], fontname='T', fontfile=str(FONTS / FILES['T']), fontsize=8, color=L['white'])
    # --- left column: erase everything from PERFIL down
    erase(p1, [(30, 100, 400, 842)])
    erase(p2, [(0, 0, 400, 842)])
    fl = Flow(doc)
    fl.y = L['first_header_y']
    fl.text(c['headers']['profile'], 'TR', L['h_size'], fl.y, L['dark'])
    fl.y += L['after_header']
    fl.lines(wrap(c['profile'], F['T'], L['body'], L['width']), 'T', L['body'], L['body_lh'], L['dark'])
    fl.y += L['after_profile']
    fl.text(c['headers']['experience'], 'TR', L['h_size'], fl.y, L['dark'])
    fl.y += L['after_exp_header']
    for e in c['experience']:
        tl = wrap(e['title'], F['TB'], L['title'], L['width'])
        body = wrap(e['body'], F['T'], L['body'], L['width'])
        # keep title + date + first two body lines together
        fl.ensure(L['title_lh'] * (len(tl) - 1) + L['title_to_date'] + L['date_to_body'] + L['body_lh'])
        fl.lines(tl, 'TB', L['title'], L['title_lh'], L['dark'])
        fl.y += L['title_to_date']
        x = L['left']
        for ch in e['date']:  # char-by-char: letter-spaced caps like the original
            if ch != ' ':
                fl.text(ch, 'T', L['date_size'], fl.y, L['grey'], x=x)
            x += F['T'].text_length(ch, L['date_size']) + L['date_ls']
        fl.y += L['date_to_body']
        fl.lines(body, 'T', L['body'], L['body_lh'], L['dark'])
        fl.y += L['body_to_stack']
        fl.ensure(L['stack_to_text'] + L['body_lh'])
        fl.text(e['stackLabel'], 'TB', L['body'], fl.y, L['dark'])
        fl.y += L['stack_to_text']
        fl.lines(wrap(e['stack'], F['T'], L['body'], L['width']), 'T', L['body'], L['body_lh'], L['dark'])
        fl.y += L['entry_gap']
    fl.y += L['edu_gap'] - L['entry_gap']
    fl.ensure(L['edu_first'] + L['edu_step'] * 2)
    fl.text(c['headers']['education'], 'TR', L['h_size'], fl.y, L['dark'])
    fl.y += L['edu_first']
    for s in c['education']:
        fl.text(s, 'TB', L['title'], fl.y, L['dark'])
        fl.y += L['edu_step']
    doc.set_metadata({'title': f'Everit Jhon — CV ({lang.upper()})', 'author': 'Everit Jhon'})
    out = ROOT / 'src' / 'assets' / f'cv-{lang}.pdf'
    doc.subset_fonts()
    doc.save(out, garbage=4, deflate=True)
    print('wrote', out, 'pages', len(doc))
    if debug:
        d = pathlib.Path(debug); d.mkdir(parents=True, exist_ok=True)
        for i, pg in enumerate(pymupdf.open(out)):
            pg.get_pixmap(dpi=110).save(d / f'cv-{lang}-p{i + 1}.png')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--lang', choices=['es', 'en'], required=True)
    ap.add_argument('--debug-png')
    a = ap.parse_args()
    L['top2'] = L['top2']
    build(a.lang, a.debug_png)
