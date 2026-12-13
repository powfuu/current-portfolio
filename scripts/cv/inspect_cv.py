"""Dump spans + filled rects of the source CV to out/spans.json."""
import json, pymupdf, sys
doc = pymupdf.open('source/cv-original.pdf')
out = []
for p in doc:
    spans = []
    for b in p.get_text('dict')['blocks']:
        for l in b.get('lines', []):
            for s in l['spans']:
                spans.append(dict(bbox=[round(v,1) for v in s['bbox']], origin=[round(v,1) for v in s['origin']],
                                  font=s['font'], size=round(s['size'],2), color=s['color'], flags=s['flags'], text=s['text']))
    rects = [dict(rect=[round(v,1) for v in d['rect']], fill=d.get('fill')) for d in p.get_drawings() if d.get('fill')]
    out.append(dict(page=p.number, size=[p.rect.width, p.rect.height], spans=spans, rects=rects))
json.dump(out, open('out/spans.json', 'w'), ensure_ascii=False, indent=1)
for pg in out:
    print('PAGE', pg['page'], pg['size'], 'rects', pg['rects'])
    for s in pg['spans']:
        print(s['bbox'], s['origin'], s['font'][-12:], s['size'], hex(s['color']), repr(s['text'][:40]))
