#!/usr/bin/env python3
"""Outline the text of OMD's SVG drawings with IBM Plex Sans.

Replaces every <text> of the given SVG files with a <g> holding one <path>: the
glyphs of IBM Plex Sans (public/fonts/), at the text's own x, y, size, anchor
and fill, so the drawings look the same on every machine and need no font.

    python3 scripts/outline-svg-text.py public/as_activity_label.svg ...

- Shaping as Chrome does it for these Latin labels: the font's cmap, its GSUB
  'liga' ligatures (Plex has only fi) and its GPOS 'kern' pair kerning. No
  other OpenType feature, no bidi, no letter-spacing (none of the files has any).
- Weights: font-weight normal/400 -> Regular, 500 -> Medium (300, 600, 700 and
  bold map to Light, SemiBold, Bold); the nearest Plex weight otherwise.
- Each <text> keeps its id, gets aria-label with its words, and keeps fill,
  fill-opacity and stroke; the font properties go. The <svg> gets role="img",
  an aria-label and a <title> with the drawing's words in reading order, and a
  comment naming the font and its licence (SIL OFL 1.1).
- Only <text> elements without a transform of their own and whose lines are <tspan sodipodi:role="line"> or plain text are handled, which
  is what Inkscape wrote in these files; anything else stops the script.
- A file without <text> is left alone. The files are rewritten in place: the
  rest of each file stays byte for byte.

Needs fontTools. The fonts are .woff2: fontTools reads them only with the
`brotli` Python module (or give --fonts a folder of the same fonts as .ttf).
The drawings with live text (Fira Sans) are in git before the commit
"SVG drawings: text outlined from IBM Plex Sans"; see docs/SVG-DRAWINGS.md.
"""
import argparse
import os
import re
import sys
from xml.sax.saxutils import escape, quoteattr
import xml.etree.ElementTree as ET

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

SVG = '{http://www.w3.org/2000/svg}'
SODIPODI_ROLE = '{http://sodipodi.sourceforge.net/DTD/sodipodi-0.dtd}role'
WEIGHTS = {300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'SemiBold', 700: 'Bold'}
KEEP = ('fill', 'fill-opacity', 'stroke', 'opacity')

HERE = os.path.dirname(os.path.abspath(__file__))


def num(v):
    s = ('%.3f' % v).rstrip('0').rstrip('.')
    return '0' if s in ('-0', '') else s


def style_of(e):
    d = {}
    for k in ('font-family', 'font-weight', 'font-size', 'fill', 'text-anchor', 'fill-opacity', 'stroke', 'opacity', 'font-style', 'letter-spacing'):
        if e.get(k) is not None:
            d[k] = e.get(k)
    for kv in (e.get('style') or '').split(';'):
        if ':' in kv:
            k, v = kv.split(':', 1)
            d[k.strip()] = v.strip()
    return d


class Face:
    def __init__(self, path):
        self.font = TTFont(path)
        self.upm = self.font['head'].unitsPerEm
        self.cmap = self.font.getBestCmap()
        self.glyphs = self.font.getGlyphSet()
        self.hmtx = self.font['hmtx']
        self.version = self.font['name'].getDebugName(5)
        self.name = self.font['name'].getDebugName(4)
        self.ligas = self._lookups('GSUB', 'liga')
        self.kerns = self._lookups('GPOS', 'kern')

    def _lookups(self, tag, feature):
        if tag not in self.font:
            return []
        t = self.font[tag].table
        idx = set()
        for sr in t.ScriptList.ScriptRecord:
            if sr.ScriptTag not in ('latn', 'DFLT'):
                continue
            langs = [sr.Script.DefaultLangSys] + [l.LangSys for l in sr.Script.LangSysRecord if l.LangSysTag == 'dflt']
            for ls in langs:
                if ls is None:
                    continue
                for fi in ls.FeatureIndex:
                    fr = t.FeatureList.FeatureRecord[fi]
                    if fr.FeatureTag == feature:
                        idx.update(fr.Feature.LookupListIndex)
        # one list of subtables per lookup, in lookup order
        return [[getattr(st, 'ExtSubTable', st) for st in t.LookupList.Lookup[i].SubTable] for i in sorted(idx)]

    def shape(self, text):
        gl = []
        for ch in text:
            g = self.cmap.get(ord(ch))
            if g is None:
                sys.exit('no glyph for %r in %s' % (ch, self.name))
            gl.append(g)
        for lookup in self.ligas:  # lookup order, each over the whole run
            i, res = 0, []
            while i < len(gl):
                done = False
                for st in lookup:  # the first subtable with a matching ligature applies
                    for lig in getattr(st, 'ligatures', {}).get(gl[i], []):
                        n = len(lig.Component)
                        if gl[i + 1:i + 1 + n] == lig.Component:
                            res.append(lig.LigGlyph)
                            i += 1 + n
                            done = True
                            break
                    if done:
                        break
                if not done:
                    res.append(gl[i])
                    i += 1
            gl = res
        adv = [self.hmtx[g][0] for g in gl]
        for i in range(len(gl) - 1):
            k = self.pair(gl[i], gl[i + 1])
            if k:
                adv[i] += k
        return gl, adv

    def pair(self, a, b):
        """The pair's kerning: the sum over the 'kern' lookups; in each, the
        first subtable that applies decides (OpenType PairPos, as HarfBuzz)."""
        total = 0
        for lookup in self.kerns:
            for st in lookup:
                if not hasattr(st, 'Coverage') or a not in st.Coverage.glyphs:
                    continue
                if st.Format == 1:
                    ps = st.PairSet[st.Coverage.glyphs.index(a)]
                    rec = next((r for r in ps.PairValueRecord if r.SecondGlyph == b), None)
                    if rec is None:
                        continue  # format 1 without the pair: the next subtable
                    total += getattr(rec.Value1, 'XAdvance', 0) or 0
                    break
                if st.Format == 2:
                    c1 = st.ClassDef1.classDefs.get(a, 0)
                    c2 = st.ClassDef2.classDefs.get(b, 0)
                    v = st.Class1Record[c1].Class2Record[c2].Value1
                    total += (getattr(v, 'XAdvance', 0) or 0) if v is not None else 0
                    break  # format 2 applies once the first glyph is covered
        return total


def weight_of(v):
    v = {'normal': 400, 'bold': 700}.get(v or 'normal', v)
    w = int(v)
    return min(WEIGHTS, key=lambda k: (abs(k - w), k))


def size_of(v):
    m = re.fullmatch(r'([0-9.]+)(px)?', v.strip())
    if not m:
        sys.exit('font-size %r: only px or plain numbers' % v)
    return float(m.group(1))


def matrix_of(e):
    """The element's transform as (a, b, c, d, e, f); only for the title's reading order."""
    m = (1, 0, 0, 1, 0, 0)
    for name, args in re.findall(r'(\w+)\s*\(([^)]*)\)', e.get('transform') or ''):
        v = [float(x) for x in re.split(r'[\s,]+', args.strip()) if x]
        if name == 'matrix':
            n = tuple(v)
        elif name == 'translate':
            n = (1, 0, 0, 1, v[0], v[1] if len(v) > 1 else 0)
        elif name == 'scale':
            n = (v[0], 0, 0, v[1] if len(v) > 1 else v[0], 0, 0)
        else:
            sys.exit('transform %r above a text: not handled' % name)
        m = (m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3],
             m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5])
    return m


def outline(path, faces):
    src = open(path, encoding='utf-8').read()
    root = ET.fromstring(src)
    parent = {c: p for p in root.iter() for c in p}
    texts = list(root.iter(SVG + 'text'))
    if not texts:
        return None
    used, words = {}, []
    for t in texts:
        if t.get('transform'):
            sys.exit('%s: a <text> with its own transform' % path)
        base = style_of(t)
        # the ancestors' transforms, for the reading order of the title only
        chain, e = [], t
        while e in parent:
            e = parent[e]
            chain.append(matrix_of(e))

        def to_root(x, y):
            for m in chain:
                x, y = m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]
            return x, y
        lines = [s for s in t if s.tag == SVG + 'tspan'] or [t]
        d, label = [], []
        for ln in lines:
            if ln is not t and (ln.get(SODIPODI_ROLE) != 'line' or len(ln)):
                sys.exit('%s: a <tspan> that is not one plain line' % path)
            st = dict(base, **(style_of(ln) if ln is not t else {}))
            if st.get('letter-spacing', '0px') not in ('0', '0px', 'normal') or st.get('font-style', 'normal') != 'normal':
                sys.exit('%s: letter-spacing or italic text' % path)
            s = ln.text or ''
            x = float(ln.get('x', t.get('x')))
            y = float(ln.get('y', t.get('y')))
            w = weight_of(st.get('font-weight'))
            size = size_of(st['font-size'])
            face = faces[w]
            used[w] = face
            gl, adv = face.shape(s)
            scale = size / face.upm
            width = sum(adv) * scale
            x0 = x - {'start': 0, 'middle': width / 2, 'end': width}[st.get('text-anchor', 'start')]
            pen = SVGPathPen(face.glyphs, ntos=num)
            px = x0
            for g, a in zip(gl, adv):
                face.glyphs[g].draw(TransformPen(pen, (scale, 0, 0, -scale, px, y)))
                px += a * scale
            d.append(pen.getCommands())
            label.append(s.strip())
            if len(label) == 1:
                first = to_root(x, y)
        keep = ';'.join('%s:%s' % (k, base[k]) for k in KEEP if k in base)
        name = ' '.join(label)
        words.append((first[1], first[0], name))
        new = '<g\n{i}   id="%s"\n{i}   aria-label=%s\n{i}   style="%s"><path\n{i}     d="%s" /></g>' % (
            t.get('id'), quoteattr(name), keep, ' '.join(d))
        pat = re.compile(r'<text\b(?:(?!</text>).)*?\bid="%s"(?:(?!</text>).)*?</text>' % re.escape(t.get('id')), re.S)
        if len(pat.findall(src)) != 1:
            sys.exit('%s: <text id="%s"> not found once' % (path, t.get('id')))
        m = pat.search(src)
        indent = src[src.rfind('\n', 0, m.start()) + 1:m.start()]  # the <text>'s own indentation
        src = src[:m.start()] + new.replace('{i}', indent) + src[m.end():]
    # reading order: lines top to bottom (to 4 units), then left to right
    words.sort(key=lambda w: (round(w[0] / 4), w[1]))
    title = ', '.join(w[2] for w in words)
    note = ('\n  <!-- The text of this drawing is outlined (drawn as paths, without text elements) from IBM Plex Sans %s (%s), '
            'by scripts/outline-svg-text.py, so that it looks the same everywhere and needs no installed font. '
            'IBM Plex Sans: Copyright IBM Corp., SIL Open Font License 1.1 (public/fonts/OFL-IBMPlexSans.txt). '
            'See docs/SVG-DRAWINGS.md. -->\n  <title>%s</title>') % (
        list(used.values())[0].version.replace('Version ', ''),
        ', '.join('%s %d' % (WEIGHTS[w], w) for w in sorted(used)), escape(title))
    m = re.search(r'<svg\b[^>]*>', src, re.S)
    open_tag = m.group(0)
    if 'role=' in open_tag or 'aria-label=' in open_tag:
        sys.exit('%s: <svg> already has role or aria-label' % path)
    new_open = open_tag[:-1].rstrip() + '\n   role="img"\n   aria-label=%s>' % quoteattr(title)
    src = src[:m.start()] + new_open + note + src[m.end():]
    return src, title, sorted(used)


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('--fonts', default=os.path.join(HERE, '..', 'public', 'fonts'))
    ap.add_argument('--dry-run', action='store_true')
    ap.add_argument('files', nargs='+')
    a = ap.parse_args()
    faces = {}
    for w, n in WEIGHTS.items():
        for ext in ('.ttf', '.woff2'):
            p = os.path.join(a.fonts, 'IBMPlexSans-%s%s' % (n, ext))
            if os.path.exists(p):
                faces[w] = Face(p)
                break
    if set(faces) != set(WEIGHTS):
        sys.exit('IBM Plex Sans %s not all found in %s' % (list(WEIGHTS.values()), a.fonts))
    for f in a.files:
        r = outline(f, faces)
        if r is None:
            print(f, 'no text, unchanged')
            continue
        src, title, weights = r
        print(f, '|', title, '|', ', '.join('%s %d' % (WEIGHTS[w], w) for w in weights))
        if not a.dry_run:
            open(f, 'w', encoding='utf-8').write(src)


if __name__ == '__main__':
    main()
