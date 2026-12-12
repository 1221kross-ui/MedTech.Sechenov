#!/usr/bin/env python3
"""Generate six static audience pages, illustrations and SEO files.

Run from the package root: python3 tools/build_audiences.py
Source of truth: src/audiences/content.json and src/audiences/template.html.
Only the optional social-card rendering uses Pillow. All pages are pre-rendered.
"""
from __future__ import annotations

import argparse
import html
import json
import re
from pathlib import Path
from urllib.parse import urlsplit
from xml.sax.saxutils import escape as xml_escape
from typography import typography


def esc(value):
    return html.escape(str(value), quote=True)




PROJECTS = {
    'clinic': {
        'name': 'Клинический центр Сеченовского Университета',
        'domain': 'sechenovclinic.ru', 'url': 'https://sechenovclinic.ru/',
    },
    'design': {
        'name': 'Дизайн-система Университета',
        'domain': 'design.sechenov.ru', 'url': 'https://design.sechenov.ru/',
    },
    'locus': {
        'name': 'Проектная школа «ЛОКУС»',
        'domain': 'locus-sechenov.ru', 'url': 'https://locus-sechenov.ru/',
    },
    'eauls': {
        'name': 'EAULS',
        'domain': 'eauls.sechenov.ru', 'url': 'https://eauls.sechenov.ru/',
    },
    'cardio': {
        'name': 'Мини-ЭКГ',
        'domain': 'cardio-ai.sechenov.ru', 'url': 'https://cardio-ai.sechenov.ru/',
    },
    'medvesna': {
        'name': 'Форум «Медицинская весна»',
        'domain': 'mv.sechenov.ru', 'url': 'https://mv.sechenov.ru/',
    },
}


# Pictograms describe the product, not its position in the list.
ICONS = {
    'hospital':'M6 22V2h12v20M3 22h18M10 22v-5h4v5M10 7h4m-2-2v4M9 12h1m4 0h1',
    'person':'M2 21v-2a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v2M13 6.5a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM16 10h6m-3-3v6',
    'search':'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6M7 10h6',
    'calendar':'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5',
    'book':'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2Zm0 0v15',
    'monitor':'M2 3h20v14H2zM12 17v4m-5 0h10M6 7h12M6 11h7',
    'lab':'M8 3h8m-6 0v6L3 20q0 1 2 1h14q2 0 2-1L14 9V3M7 14h10',
    'doc':'M5 2h10l4 4v16H5ZM14 2v5h5M9 11h6m-6 4h6m-6 3h3',
    'form':'M12 4H3v17h17v-8M8 16l1-4L19 2l3 3-10 10ZM17 4l3 3',
    'chart':'M2 3v18h20M7 17v-6m6 6V5m6 12V8',
    'play':'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM10 8l6 4-6 4Z',
    'people':'M15 20v-1a6 6 0 0 0-6-6H8a6 6 0 0 0-6 6v1M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Zm4-3q6 3 0 7m1 3q5 1 5 6',
    'globe':'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2q-9 10 0 20 9-10 0-20Z',
    'heart':'M12 21 3.5 12C-1 5 7 0 12 7c5-7 13-2 8.5 5Z'
}

def icon(key):
    return f'<svg class="line-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="{ICONS[key]}"/></svg>'

def destination(page):
    """Keep the arrow attached to the last word even in a two-line cell."""
    name = page.get('audience') or page['name']
    first, space, last = name.rpartition(' ')
    symbol = {'clinics':'hospital','education':'book','state':'doc','medtech':'monitor',
              'communities':'people','pharma':'lab'}.get(page['key'])
    if not symbol:
        symbol=page['solutions'][0][0]
    return (f'<a class="destination" href="{esc(page["slug"])}.html">{icon(symbol)}'
            f'<span>{esc(first+space)}<span class="destination-end">{esc(last)}'
            '<svg aria-hidden="true" viewBox="0 0 24 20"><path d="M1 10h21m-7-7 7 7-7 7"/></svg>'
            '</span></span></a>')


def project_visual(key, caption):
    if key=='clinic':
        return ('<figure class="case-visual clinic-shot"><div class="mockup"><img src="assets/images/clinic-desktop.png" '
                'alt="Страница клиники колопроктологии на сайте Клинического центра" width="2048" height="987" loading="lazy">'
                '<img src="assets/images/clinic-mobile.png" alt="Мобильная версия сайта клиники" width="942" height="2048" loading="lazy"></div>'
                f'<figcaption>{esc(caption)}</figcaption></figure>')
    art={
        'locus': ('ЛОКУС','Учебные треки', [('monitor','Инженерия цифровых продуктов'),('chart','ИИ и анализ данных в медицине')]),
        'eauls': ('EAULS','Языковые версии',[('globe','Русский'),('globe','English'),('globe','العربية')]),
        'cardio': ('Мини-ЭКГ','Сайт продукта',[('doc','Назначение'),('person','Команда'),('play','Демодоступ')]),
        'design': ('Дизайн-система','Веб-ресурсы',[('form','Шрифты и текст'),('monitor','Отступы и сетка'),('book','Руководство')]),
    }
    name,top,items=art[key]
    branches=''.join(f'<li>{icon(g)}<span dir="auto">{esc(t)}</span></li>' for g,t in items)
    return (f'<figure class="case-visual"><div class="map-art"><div class="map-hub"><b>{esc(name)}</b><span>{esc(top)}</span></div>'
            f'<ul class="map-branches">{branches}</ul></div><figcaption>Схема · {esc(caption)}</figcaption></figure>')

def button(label, href):
    source=(Path(__file__).resolve().parents[1]/'assets/js/audiences-data.js').read_text()
    shape=json.loads(re.search(r'window.SECHENOV_BUTTON_SHAPE=("(?:\\.|[^"\\])*")',source).group(1))
    arrow=json.loads(re.search(r'window.SECHENOV_BUTTON_ARROW=("(?:\\.|[^"\\])*")',source).group(1))
    return f'<a class="cut-button" href="{esc(href)}">{shape}<span class="button-label">{esc(label)}</span>{arrow}</a>'


def text_link(label,href,extra_class='',panel=False):
    source=(Path(__file__).resolve().parents[1]/'assets/js/audiences-data.js').read_text()
    arrow=json.loads(re.search(r'window.SECHENOV_BUTTON_ARROW=("(?:\\.|[^"\\])*")',source).group(1))
    return '<a class="'+('text-link '+extra_class).rstrip()+'" href="'+esc(href)+'"'+(' data-panel="contact"' if panel else '')+'>'+esc(label)+' '+arrow+'</a>'


def make_header(source):
    found = re.search(r'<header class="site-header[\s\S]+?</header>', source)
    if not found:
        raise ValueError('Original site header missing')
    result = found.group(0)
    result = result.replace('href="#"', 'href="index.html"')
    for section in ['audiences', 'projects', 'services']:
        result = result.replace(f'href="#{section}"', f'href="index.html#{section}"')
    return result


def split_heading(value):
    """Preferred phrase boundaries; CSS lets the phrases reflow on smaller grids."""
    phrases={
        'Показатели в контексте вашей задачи':('Показатели', 'в контексте', 'вашей задачи'),
        'Всё важное для участника в одном месте':('Всё важное', 'для участника', 'в одном месте'),
        'Клинический центр Сеченовского Университета':('Клинический центр','Сеченовского','Университета'),
    }
    if value not in phrases:
        return esc(value)
    return ' '.join('<span class="heading-line">'+esc(line)+'</span>' for line in phrases[value])


def make_footer(source):
    footer=re.search(r'<footer class="contact-footer">[\s\S]*?</footer>',source).group(0)
    footer=footer.replace('href="#site"','href="index.html#site"')
    brand=re.search(r'<a class="footer-brand"[\s\S]*?</a>',footer).group(0)
    brand=re.sub(r'<span class="footer-brand-label">.*?</span></span>', 
                 '<span class="footer-brand-label"><span class="centre-line">Центр цифрового дизайна</span> '
                 '<span class="centre-line">и коммуникаций в здравоохранении</span></span>',brand,flags=re.S)
    legal=re.search(r'<p class="footer-legal"[\s\S]*?</p>',footer).group(0)
    year=re.search(r'<span class="footer-year"[\s\S]*?</span>',footer).group(0)
    iso=re.search(r'<span class="footer-iso"[\s\S]*?</span>',footer).group(0)
    privacy=re.search(r'<a class="privacy-link"[\s\S]*?</a>',footer).group(0)
    return ('<div class="audience-footer-shell container"><footer class="contact-footer revised-footer">'
            '<div class="footer-identity">'+brand+legal+'</div><div class="footer-bottom">'
            +year+iso+privacy+'</div></footer></div>')


def artwork(key, dark):
    """Original vector editorial artwork; panels are conceptual, contain no patient data."""
    ink = '#c9b8ff' if dark else '#302086'
    card = '#23183d' if dark else '#ffffff'
    pale = '#49366f' if dark else '#e9eaff'
    bright = '#dbff73' if dark else '#21108e'
    line = '#a18dcc' if dark else '#7c79b6'
    defs = f'''<defs><radialGradient id="halo"><stop stop-color="{'#573399' if dark else '#d3ddff'}" stop-opacity=".66"/><stop offset="1" stop-color="{'#573399' if dark else '#d3ddff'}" stop-opacity="0"/></radialGradient><linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop stop-color="{card}"/><stop offset="1" stop-color="{pale}"/></linearGradient><linearGradient id="violet" x1="0" y1="0" x2="1" y2="1"><stop stop-color="{'#855aff' if dark else '#7255e9'}"/><stop offset="1" stop-color="#21108e"/></linearGradient><filter id="shadow" x="-40%" y="-40%" width="180%" height="190%"><feDropShadow dx="0" dy="18" stdDeviation="17" flood-color="{'#000000' if dark else '#21108e'}" flood-opacity=".12"/></filter></defs>'''

    def rect(x, y, w, h, r=16, fill=None, stroke=True, extra=''):
        return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill or card}" stroke="{ink if stroke else "none"}" stroke-width="1.5" {extra}/>'

    def path(d, color=None, width=2, fill='none', extra=''):
        return f'<path d="{d}" fill="{fill}" stroke="{color or ink}" stroke-width="{width}" stroke-linecap="round" stroke-linejoin="round" {extra}/>'

    def circle(x, y, r, fill=None, stroke=True, extra=''):
        return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill or card}" stroke="{ink if stroke else "none"}" stroke-width="1.5" {extra}/>'

    def lines(x, y, widths=(100, 150, 125), step=16, color=None):
        return ''.join(rect(x, y+i*step, w, 5, 2.5, color or pale, False) for i, w in enumerate(widths))

    def cross(x, y, size=48):
        return f'<g transform="translate({x} {y}) scale({size/60})">' + path('M20 0h20v20h20v20H40v20H20V40H0V20h20Z', bright, 1.6, pale) + '</g>'

    def browser(x, y, w, h):
        return rect(x, y, w, h, 19, 'url(#glass)', True, 'filter="url(#shadow)"') + path(f'M{x} {y+35}h{w}', line, 1) + ''.join(circle(x+16+i*13, y+18, 3, line, False) for i in range(3))

    base = f'<svg xmlns="http://www.w3.org/2000/svg" width="900" height="760" viewBox="0 0 900 760" fill="none">{defs}<ellipse cx="470" cy="375" rx="435" ry="350" fill="url(#halo)"/><g stroke="{ink}" stroke-opacity=".15" stroke-width="1"><ellipse cx="450" cy="420" rx="370" ry="225" transform="rotate(-22 450 420)"/><ellipse cx="450" cy="420" rx="337" ry="204" transform="rotate(-22 450 420)"/><path d="M84 600h730M450 76v610" stroke-dasharray="2 10"/></g>'
    small = circle(740, 210, 6, bright, False) + circle(145, 520, 4, ink, False) + path('M160 180v18m-9-9h18', line, 1.6) + path('M739 581v18m-9-9h18', line, 1.6)
    if key == 'clinics':
        scene = '<g transform="rotate(-5 455 370)">' + browser(300, 180, 424, 330)
        scene += rect(327, 245, 220, 22, 6, pale, False) + lines(327, 290, (320, 280), 18)
        scene += ''.join(rect(327+i*119, 352, 102, 91, 12, pale, False) for i in range(3))
        scene += cross(355, 372, 46) + path('M470 395h15l7-13 9 28 9-39 9 24h9', ink)
        scene += circle(615, 387, 15, card) + path('M590 427v-10c0-20 50-20 50 0v10', ink)
        scene += rect(327, 463, 149, 23, 8, bright, False) + '</g>'
        scene += '<g transform="rotate(7 270 455)">' + rect(155, 320, 223, 262, 20, 'url(#glass)', True, 'filter="url(#shadow)"')
        scene += circle(265, 388, 37, pale) + circle(265, 379, 12, card) + path('M242 407c0-25 46-25 46 0', ink, 2)
        scene += lines(188, 447, (132, 150, 104), 17) + rect(186, 524, 160, 30, 8, bright, False) + '</g>'
        scene += '<g transform="rotate(9 651 570)">' + rect(552, 535, 190, 96, 17, card, True, 'filter="url(#shadow)"') + path('M574 586h22l10-17 13 40 14-58 13 35h66', bright, 2.2) + '</g>'
    elif key == 'education':
        scene = '<g transform="rotate(-5 465 395)">' + browser(280, 207, 430, 325)
        scene += lines(310, 271, (178, 272), 18)
        for i in range(3):
            scene += rect(310+i*122, 330, 105, 99, 12, pale, False) + path(f'M{337+i*122} 362h49m-49 14h37m-37 14h42', line, 2)
        scene += rect(310, 467, 350, 8, 4, pale, False) + rect(310, 467, 225, 8, 4, bright, False) + '</g>'
        scene += '<g filter="url(#shadow)" transform="rotate(7 285 430)">'
        scene += path('M160 349c44-23 84-13 124 8v171c-43-23-85-26-124-6Z', ink, 1.8, 'url(#glass)')
        scene += path('M284 357c40-21 82-31 125-8v173c-39-20-81-17-125 6Z', ink, 1.8, card)
        scene += lines(182, 386, (70, 65, 73, 55), 20) + lines(310, 386, (70, 64, 69, 57), 20) + '</g>'
        scene += '<g transform="rotate(9 566 174)">' + path('M455 175l110-58 115 58-115 58Z', ink, 1.5, 'url(#violet)') + path('M494 195v40c34 26 94 26 132 0v-40', ink, 1.5, pale) + path('M666 184v79m-7 0h14', ink, 2) + '</g>'
        scene += circle(650, 596, 40, card, True, 'filter="url(#shadow)"') + path('m634 597 12 12 23-26', bright, 3)
    elif key == 'state':
        scene = '<g transform="rotate(-4 490 410)">' + browser(315, 282, 418, 280)
        scene += lines(344, 345, (110, 150), 17) + path('M350 501V407h39v94m25 0v-60h39v60m25 0V380h39v121m26 0v-75h39v75', ink, 1.6, pale)
        scene += path('M343 507h245', line, 1.1) + circle(666, 406, 35, pale) + path('m651 407 11 11 20-25', bright, 3) + '</g>'
        scene += '<g filter="url(#shadow)" transform="rotate(5 312 331)">' + path('M147 274l161-89 164 89Z', ink, 1.8, 'url(#glass)') + rect(154, 282, 312, 25, 4, pale)
        for x in [180, 251, 322, 393]:
            scene += rect(x, 309, 28, 149, 6, card) + path(f'M{x-5} 452h38', ink, 1.5)
        scene += rect(156, 462, 309, 25, 5, pale) + rect(140, 488, 341, 18, 4, card) + '</g>'
        scene += circle(652, 182, 51, card, True, 'filter="url(#shadow)"') + circle(652, 160, 7, bright, False)
        scene += path('M625 176h54m-27 0v22m0-4-16 21m16-21 16 21', bright, 3.2)
        scene += rect(165, 569, 218, 48, 12, card) + lines(184, 590, (113,), 14) + circle(351, 593, 9, pale)
    elif key == 'medtech':
        scene = '<g transform="rotate(-6 509 390)">' + browser(343, 186, 395, 325)
        scene += lines(370, 250, (130, 195), 17) + rect(371, 314, 336, 145, 13, pale, False)
        scene += path('M389 393h48l12-22 20 58 22-95 21 59h54l12-15 12 30 14-42 14 27h60', bright, 2.8) + '</g>'
        scene += '<g transform="rotate(8 292 449)" filter="url(#shadow)">' + rect(185, 335, 224, 225, 23, 'url(#glass)') + rect(219, 370, 156, 155, 15, 'url(#violet)')
        for i in range(6):
            y=382+i*24
            scene += path(f'M168 {y}h17m224 0h17', ink, 3)
            x=232+i*24
            scene += path(f'M{x} 318v17m0 225v17', ink, 3)
        for a,b in [(256,410),(324,404),(286,458),(339,481),(246,487)]: scene += circle(a,b,7,'#ede7ff',False)
        scene += path('M256 410l68-6-38 54 53 23-93 6 40-29-30-48', '#ede7ff', 1.5) + '</g>'
        scene += circle(646, 585, 47, card, True, 'filter="url(#shadow)"') + cross(626, 565, 40)
        scene += path('M152 265c24-39 64-53 104-55M236 194l20 16-18 17', line, 1.5)
    elif key == 'communities':
        scene = '<g transform="rotate(-5 488 361)">' + browser(295, 182, 425, 298)
        for i,x in enumerate([371,501,631]):
            scene += circle(x, 287, 28, pale) + circle(x, 280, 8, card) + path(f'M{x-16} 305c0-18 32-18 32 0', ink, 1.5)
        scene += path('M400 287h72m58 0h72', line, 1.6) + lines(327, 345, (175, 280), 19) + rect(327, 415, 150, 28, 9, bright, False) + '</g>'
        scene += '<g transform="rotate(7 283 475)">' + rect(157, 359, 246, 239, 22, 'url(#glass)', True, 'filter="url(#shadow)"')
        scene += path('M282 493l-47-44c-34-34 7-72 34-42l13 13 13-13c27-30 68 8 34 42Z', ink, 1.8, pale)
        scene += rect(183, 542, 192, 28, 8, bright, False) + '</g>'
        scene += '<g transform="rotate(6 643 552)">' + rect(549, 488, 189, 151, 17, card, True, 'filter="url(#shadow)"') + path('M550 527h187m-147-54v28m105-28v28', ink, 1.5)
        for x in [578,624,670]:
            for y in [552,587]: scene += rect(x, y, 22, 17, 4, pale, False)
        scene += '</g>'
    else:
        scene = '<g transform="rotate(-5 479 374)">' + browser(285, 187, 435, 335) + lines(315, 251, (190, 290), 18)
        for i in range(2):
            y=320+i*83
            scene += rect(316,y,74,60,10,pale,False) + path(f'M340 {y+16}h24m-12-12v24', ink, 2)
            scene += lines(412,y+9,(175,220,152),16)
        scene += '</g>'
        scene += '<g transform="rotate(-38 275 451)" filter="url(#shadow)">' + rect(198,319,153,269,76,'url(#glass)')
        scene += path('M199 451v60a76 76 0 0 0 152 0v-60Z', ink, 1.5, 'url(#violet)') + path('M226 385c0-28 15-42 37-45', line, 4) + '</g>'
        scene += '<g filter="url(#shadow)">' + path('M631 541l47-27 46 28v54l-46 26-47-27Z', line, 2)
        scene += path('M631 541l-46-26m139 81 28 18m-74-100v-35', line, 2)
        for x,y in [(631,541),(678,514),(724,542),(724,596),(678,622),(631,595),(585,515),(752,614),(678,479)]: scene += circle(x,y,9,pale)
        scene += '</g>'
    return base + scene + small + '</svg>'


def social_card(root, page):
    try:
        from PIL import Image, ImageDraw, ImageFont
    except ImportError:
        return
    image = Image.new('RGB', (1200, 630), '#f3f5ff')
    draw = ImageDraw.Draw(image)
    font_root = root / 'assets/fonts'
    small = ImageFont.truetype(str(font_root/'ibm-plex-mono-400.ttf'), 19)
    title = ImageFont.truetype(str(font_root/'ibm-plex-sans-500.ttf'), 62)
    footer = ImageFont.truetype(str(font_root/'ibm-plex-sans-400.ttf'), 23)
    draw.line((55,99,1145,99), fill='#cbd0e5', width=1)
    draw.text((55,43), 'ЦЦДиК / СЕЧЕНОВСКИЙ УНИВЕРСИТЕТ', font=small, fill='#21108e')
    words = typography(page['h1']).split(' ')
    lines, line = [], ''
    for word in words:
        candidate = (line+' '+word).strip()
        if draw.textlength(candidate, font=title)>950:
            lines.append(line);line=word
        else: line=candidate
    if line: lines.append(line)
    y = 172 if len(lines)<4 else 135
    for line in lines:
        draw.text((55,y),line,font=title,fill='#21108e');y+=77
    draw.line((55,533,1145,533), fill='#cbd0e5', width=1)
    draw.text((55,558), 'Дизайн, разработка и цифровые коммуникации',font=footer,fill='#626776')
    draw.text((882,558), 'medtech.sechenov.ru',font=small,fill='#21108e')
    image.save(root/'assets/images/audiences'/f'{page["slug"]}-og.png', optimize=True)


def structured(page, base):
    canonical = base + '/' + page['slug']+'.html'
    org_id = base+'/#organization'
    return json.dumps({
        '@context':'https://schema.org',
        '@graph':[
            {'@type':'Organization','@id':org_id,'name':'Центр цифрового дизайна и коммуникаций в здравоохранении Сеченовского Университета','alternateName':'ЦЦДиК','url':base+'/','email':'design@staff.sechenov.ru','parentOrganization':{'@type':'CollegeOrUniversity','name':'Сеченовский Университет','url':'https://www.sechenov.ru/'}},
            {'@type':'WebPage','@id':canonical+'#webpage','url':canonical,'name':page['h1'],'description':page['description'],'inLanguage':'ru-RU','isPartOf':{'@id':base+'/#website'},'publisher':{'@id':org_id},'breadcrumb':{'@id':canonical+'#breadcrumb'},'mainEntity':{'@id':canonical+'#service'},'primaryImageOfPage':{'@type':'ImageObject','url':base+'/assets/images/audiences/'+page['slug']+'-og.png','width':1200,'height':630}},
            {'@type':'Service','@id':canonical+'#service','name':page['h1'],'serviceType':'Дизайн, разработка и цифровые коммуникации','description':page['lead'],'provider':{'@id':org_id},'audience':{'@type':'Audience','audienceType':page['audience']},'url':canonical},
            {'@type':'BreadcrumbList','@id':canonical+'#breadcrumb','itemListElement':[{'@type':'ListItem','position':1,'name':'Главная','item':base+'/'},{'@type':'ListItem','position':2,'name':'Кому мы помогаем','item':base+'/#audiences'},{'@type':'ListItem','position':3,'name':page['audience'],'item':canonical}]},
        ]}, ensure_ascii=False, indent=2).replace('</','<\\/')


def generate(root, source_dir, base):
    pages = json.loads((source_dir/'content.json').read_text())
    template = (source_dir/'template.html').read_text()
    original = (root/'index.html').read_text()
    header, footer = make_header(original), make_footer(original)
    art_dir = root/'assets/images/audiences'
    art_dir.mkdir(parents=True, exist_ok=True)
    for page in pages:
        vals={key:esc(value) for key,value in page.items() if isinstance(value,str)}
        key,name,desc,kind,caption=page['project']
        other,context=page['related']
        project,secondary=PROJECTS[key],PROJECTS[other]
        faq=[*page['faq'],('От чего зависят сроки и стоимость?',page['estimate'])]
        vals.update({
            'canonical':esc(base+'/'+page['slug']+'.html'),
            'og_image':esc(base+'/assets/images/audiences/'+page['slug']+'-og.png'),
            'h1_markup':esc(page['h1']).replace(esc(page['accent']),'<span>'+esc(page['accent'])+'</span>'),
            'header':header, 'footer':footer,
            'hero_button':button('ОБСУДИТЬ ПРОЕКТ','#contact').replace('href="#contact"', 'href="#contact" data-panel="contact" aria-haspopup="dialog" aria-controls="dialog"'),
            'solutions_link':text_link('Посмотреть решения','#solutions'),
            'nav_contact_link':text_link('НАПИСАТЬ НАМ','#contact','article-nav-contact',True),
            'mailto':'mailto:design@staff.sechenov.ru',
            'solutions':''.join(f'<article class="solution-card">{icon(symbol)}<div><h3>{esc(title)}</h3><p>{esc(text)}</p></div></article>' for symbol,title,text in page['solutions']),
            'project_name':split_heading(name),'project_text':esc(desc),'project_type':esc(kind),
            'project_link':text_link(project['domain'],project['url'],'project-link external-link'),
            'project_visual':project_visual(key,caption),
            'secondary_link':f'<a href="{esc(secondary["url"])}">{esc(secondary["name"])} <span aria-hidden="true">↗</span></a>',
            'secondary_note':esc(context),
            'steps':''.join(f'<li><h3>{esc(t)}</h3><p>{esc(p)}</p></li>' for t,p in page['steps']),
            'source_links':'<div class="source-links">'+''.join(f'<a href="{esc(url)}">{esc(label)}</a>' for label,url in page['source_links'])+'</div>' if page.get('source_links') else '',
            'process':''.join(f'<li><h3>{esc(t)}</h3><p>{esc(p)}</p></li>' for t,p in page['process']),
            'faq':''.join(f'<details><summary>{esc(q)}</summary><div class="faq-answer"><p>{esc(a)}</p></div></details>' for q,a in faq),
            'brief':''.join(f'<li>{esc(t)}</li>' for t in page['brief']),
            'related':''.join(destination(p) for p in pages if p!=page),
            'structured_data':structured(page,base),
        })
        result = re.sub(r'\{\{([a-z0-9_]+)\}\}', lambda m:vals[m.group(1)], template)
        if re.search(r'\{\{[a-z0-9_]+\}\}',result): raise ValueError('Unfilled template')
        (root/(page['slug']+'.html')).write_text(typography(result))
        for dark in [False,True]:
            (art_dir/(page['slug']+('-dark' if dark else '-light')+'.svg')).write_text(artwork(page['key'],dark))
        social_card(root,page)

    # Keep the original composition and interactions; the six detail controls become crawlable links.
    homepage = original
    pattern = r'(<div class="topic segment-(\d)"[\s\S]*?<p>[\s\S]*?</p>)<button type="button" class="cut-button detail-button" data-panel="contact">([\s\S]*?)</button>'
    def link_audience(match):
        page = pages[int(match.group(2))]
        label = match.group(3).replace('ОБСУДИТЬ ЗАДАЧУ','ПОДРОБНЕЕ')
        return match.group(1)+f'<a class="cut-button detail-button" href="{page["slug"]}.html" aria-label="Подробнее: {esc(page["audience"])}">'+label+'</a>'
    homepage, count = re.subn(pattern,link_audience,homepage)
    existing_links = len(re.findall(r'href="(?:'+('|'.join(re.escape(p['slug']) for p in pages))+r')\.html"',homepage))
    if count!=6 and existing_links!=6: raise ValueError(f'Expected six audience entry links; got {count}/{existing_links}')
    home_desc = 'Дизайн, разработка сайтов и цифровые коммуникации для клиник, науки, образования, государства, ИИ-проектов, ассоциаций и фармацевтических компаний.'
    home_seo = '\n<!-- audience-home-seo -->\n'+f'<meta name="description" content="{esc(home_desc)}">\n<link rel="canonical" href="{base}/">\n<meta property="og:type" content="website">\n<meta property="og:title" content="ЦЦДиК — Сеченовский Университет">\n<meta property="og:description" content="{esc(home_desc)}">\n<meta property="og:url" content="{base}/">\n<meta property="og:image" content="{base}/assets/images/audiences/medical-organizations-og.png">\n'
    home_graph = {'@context':'https://schema.org','@type':'WebSite','@id':base+'/#website','url':base+'/','name':'ЦЦДиК — Сеченовский Университет','inLanguage':'ru-RU','publisher':{'@type':'Organization','@id':base+'/#organization','name':'Центр цифрового дизайна и коммуникаций в здравоохранении Сеченовского Университета'}}
    home_seo += '<script type="application/ld+json">'+json.dumps(home_graph,ensure_ascii=False)+'</script>\n<!-- /audience-home-seo -->\n'
    existing_seo = re.search(r'<!-- audience-home-seo -->[\s\S]*?<!-- /audience-home-seo -->',homepage)
    if existing_seo:
        if existing_seo.group(0)!=home_seo.strip():
            homepage=homepage[:existing_seo.start()]+home_seo.strip()+homepage[existing_seo.end():]
    else:
        homepage=homepage.replace('</head>',home_seo+'</head>')
    if homepage!=original:(root/'index.html').write_text(homepage)
    # Explicit page URLs are also available to other uses of the audience data.
    data_path = root/'assets/js/audiences-data.js'
    data_script = data_path.read_text()
    marker = 'window.SECHENOV_AUDIENCES='
    prefix, data_json = data_script.split(marker,1)
    audience_data = json.loads(data_json.strip().rstrip(';'))
    data_changed=False
    for item,page in zip(audience_data,pages):
        url=page['slug']+'.html'
        if item.get('page')!=url:item['page']=url;data_changed=True
    if data_changed:data_path.write_text(prefix+marker+json.dumps(audience_data,ensure_ascii=False,indent=2)+';\n')
    urls=[base+'/']+[base+'/'+p['slug']+'.html' for p in pages]
    (root/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join('  <url><loc>'+xml_escape(url)+'</loc></url>\n' for url in urls)+'</urlset>\n')
    (root/'robots.txt').write_text('User-agent: *\nAllow: /\nDisallow: /src/\nDisallow: /tools/\n\nSitemap: '+base+'/sitemap.xml\n')
    # A readable content inventory is also useful to editors and to the next developer.
    lines=['# Страницы целевых аудиторий ЦЦДиК','',f'Основной адрес: {base}','']
    for page in pages:
        lines += ['## '+page['audience'],'','Файл: '+page['slug']+'.html','','Title: '+page['title'],'','Description: '+page['description'],'','### '+page['h1'],page['lead'],'','### '+page['solutions_heading']]
        lines += ['- **'+t+'**. '+d for _,t,d in page['solutions']]
        key,title,desc,kind,_=page['project']
        other,context=page['related']
        lines += ['',f'### {title}',kind,desc,PROJECTS[key]['url'],PROJECTS[other]['name']+' — '+context,'','### '+page['approach_heading'],page['example']]
        lines += ['- **'+t+'**. '+d for t,d in page['steps']]
        lines += ['','### Этапы']+['- **'+t+'**. '+d for t,d in page['process']]+['','### Вопросы']
        for q,a in page['faq']+[('От чего зависят сроки и стоимость?',page['estimate'])]:lines += ['','**'+q+'**',a]
        lines += ['','### '+page['cta_heading'],page['cta_text']]+['- '+v for v in page['brief']]+['']
    (root/'AUDIENCE-CONTENT.md').write_text('\n'.join(lines))
    print(json.dumps({'pages':[p['slug']+'.html' for p in pages],'base_url':base,'home_links':existing_links,'artworks':len(pages)*2},ensure_ascii=False))


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[1])
    parser.add_argument('--site-url',default='https://medtech.sechenov.ru')
    args=parser.parse_args()
    root=args.root.resolve()
    base=args.site_url.rstrip('/')
    parsed=urlsplit(base)
    if parsed.scheme not in ['http','https'] or not parsed.netloc or parsed.query or parsed.fragment: raise ValueError('Expected an absolute http(s) site URL')
    from sync_site_shell import sync
    sync()
    generate(root,root/'src/audiences',base)


if __name__=='__main__': main()
