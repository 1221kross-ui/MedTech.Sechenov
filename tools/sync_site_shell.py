#!/usr/bin/env python3
"""Copy the approved home-page shell CSS without importing home-page scene layout."""
from pathlib import Path
import re
from typography import typography

ROOT=Path(__file__).resolve().parents[1]
CSS_FILES=['base.css','audiences-and-services.css','themes-and-layout.css','projects-process-stats.css','responsive-and-interactions.css']
TOKENS={'--brand','--bg','--accent','--white','--muted','--line','--sans','--mono','--margin','--gap','--cols','--step','--surface','color-scheme'}
SHELL=re.compile(r'(?<![\w-])(?:\.(?:site-header|brand-lockup|brand-link|brand-logo|brand-separator|centre-name|centre-line|centre-break|site-nav|theme-toggle|theme-moon|theme-sun|mobile-header-actions|mobile-theme-toggle|menu-button|cut-button|button-shape|button-label|button-arrow|text-link|detail-button|dialog|dialog-inner|dialog-close|dialog-note|dialog-privacy|contact-email|menu-list|menu-contact-button|modal-open|contact-footer|footer-brand|footer-logo|footer-brand-label|footer-meta|footer-legal|footer-year|footer-iso|privacy-link|site-cursor-glow|cursor-ring|cursor-trail|eyebrow)\b|#dialog\b)')

def split_selectors(text):
    out=[];depth=0;quote='';start=0
    for i,c in enumerate(text):
        if quote:
            if c==quote and (i==0 or text[i-1]!='\\'):quote=''
        elif c in ['"',"'"]:quote=c
        elif c in '([':depth+=1
        elif c in ')]':depth-=1
        elif c==',' and depth==0:out.append(text[start:i].strip());start=i+1
    out.append(text[start:].strip());return out

def blocks(css):
    css=re.sub(r'/\*[\s\S]*?\*/','',css)
    pos=0
    while pos<len(css):
        brace=css.find('{',pos)
        if brace<0:return
        prelude=css[pos:brace].strip();depth=1;quote='';i=brace+1
        while i<len(css) and depth:
            c=css[i]
            if quote:
                if c==quote and css[i-1]!='\\':quote=''
            elif c in ['"',"'"]:quote=c
            elif c=='{':depth+=1
            elif c=='}':depth-=1
            i+=1
        if depth:raise ValueError('Unbalanced CSS block')
        yield prelude,css[brace+1:i-1]
        pos=i

def select(css):
    out=[]
    for prelude,body in blocks(css):
        if prelude.startswith(('@media','@supports')):
            children=select(body)
            if children:out.append(prelude+'{\n'+children+'\n}')
            continue
        if prelude.startswith('@'):continue
        selectors=[]
        for selector in split_selectors(prelude):
            if selector in ('.container','.grid','.mono'):
                selectors.append(selector);continue
            if selector.startswith(':root') and '{' not in selector and not any(c in selector for c in [' ','.','#', '>']):
                declarations=[x.strip() for x in body.split(';') if x.strip() and x.split(':',1)[0].strip() in TOKENS]
                if declarations:out.append(selector+'{'+ ';'.join(declarations)+'}')
                continue
            if not SHELL.search(selector):continue
            # Base email typography belongs to the panel, not audience contact sections.
            if selector == ".contact-email":selector=".dialog .contact-email"
            # Header, footer, controls and dialogs remain independent of other home-page scenes.
            if any(x in selector for x in ['#services','#projects','#process','.hero-copy','.utility','#info-button']):continue
            if '#contact-scene' in selector:
                if not re.search(r'\.(?:contact-footer|footer-|privacy-link)',selector):continue
                selector=selector.replace('#contact-scene','.audience-footer-shell')
            if re.search(r'\.(?:hero|orb|sphere|wave|utility|project|process|service)-',selector) and '.hero-actions .cut-button' not in selector:continue
            selectors.append(selector)
        if selectors:out.append(','.join(selectors)+'{'+body.strip()+'}')
    return '\n'.join(out)

def sync():
    chunks=['/* Generated from the approved index.html styles. Edit home styles, then rerun tools/sync_site_shell.py. */']
    for filename in CSS_FILES:
        chunks += ['\n/* '+filename+' */',select((ROOT/'assets/css'/filename).read_text())]
    # Keep the header font inheritance exactly the same as the approved home page.
    (ROOT/'assets/css/site-shell.css').write_text('\n'.join(chunks)+'\n')
    script=(ROOT/'assets/js/hero-and-contact.js').read_text()
    data=(ROOT/'assets/js/audiences-data.js').read_text()
    import json
    shape=json.loads(re.search(r'window.SECHENOV_BUTTON_SHAPE=("(?:\\.|[^"\\])*")',data).group(1))
    arrow=json.loads(re.search(r'window.SECHENOV_BUTTON_ARROW=("(?:\\.|[^"\\])*")',data).group(1))
    panels={}
    for kind in ['menu','contact']:
        value=re.search(r"if\(kind==='"+kind+r"'\)return `([\s\S]*?)`;",script).group(1)
        value=value.replace('${window.SECHENOV_BUTTON_SHAPE}',shape).replace('${window.SECHENOV_BUTTON_ARROW}',arrow)
        for section in ['audiences','projects','services']:value=value.replace('href="#'+section+'"','href="index.html#'+section+'"')
        panels[kind]=typography(value)
    (ROOT/'assets/js/site-shell-data.js').write_text('/* Approved home-page menu and contact panel. */\nwindow.SECHENOV_SHELL_PANELS='+json.dumps(panels,ensure_ascii=False).replace('</','<\\/')+';\n')
    return ROOT/'assets/css/site-shell.css'

if __name__=='__main__':print(sync())
