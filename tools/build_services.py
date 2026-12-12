#!/usr/bin/env python3
"""Build service pages after build_audiences.py. Keep the approved site shell."""
from pathlib import Path
import argparse, json, re, shutil
from xml.sax.saxutils import escape as xml_escape
from build_audiences import esc, icon, button, text_link, make_header, make_footer, PROJECTS, project_visual, social_card
from typography import typography

def illustration(key, dark):
    accent='#dbff73' if dark else '#21108e'; ink='#c9b8ff' if dark else '#302086'
    card='#23183d' if dark else '#fff'; pale='#49366f' if dark else '#e9eaff'
    muted='#a18dcc' if dark else '#7c79b6'
    def rect(x,y,w,h,fill=None,r=16):return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill or card}" stroke="{ink}" stroke-width="1.5"/>'
    def path(d,color=ink,width=2):return f'<path d="{d}" stroke="{color}" stroke-width="{width}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
    def circle(x,y,r,fill=card):return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}" stroke="{ink}" stroke-width="1.5"/>'
    def rows(x,y,widths):return ''.join(rect(x,y+i*20,w,5,pale,2) for i,w in enumerate(widths))
    svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="900" height="760" viewBox="0 0 900 760" fill="none"><defs><radialGradient id="halo"><stop stop-color="{pale}" stop-opacity=".7"/><stop offset="1" stop-color="{pale}" stop-opacity="0"/></radialGradient><filter id="shadow" x="-40%" y="-40%" width="180%" height="190%"><feDropShadow dx="0" dy="18" stdDeviation="17" flood-color="{ink}" flood-opacity=".12"/></filter></defs>'
    svg+='<ellipse cx="470" cy="380" rx="430" ry="340" fill="url(#halo)"/>'
    svg+=f'<g stroke="{ink}" stroke-opacity=".14"><ellipse cx="450" cy="390" rx="370" ry="225" transform="rotate(-22 450 390)"/><ellipse cx="450" cy="390" rx="335" ry="205" transform="rotate(-22 450 390)"/><path d="M80 610h740M450 70v610" stroke-dasharray="2 10"/></g>'
    svg+='<g filter="url(#shadow)" transform="rotate(-5 480 365)">'+rect(275,170,445,335)+path('M275 210h445',muted,1)
    svg+=''.join(circle(x,191,3,pale) for x in [295,308,321])
    if key=='design':
        svg+=rows(305,240,[185,270])+rect(305,310,175,155,pale)+rect(505,310,180,60)+rect(505,390,180,75,pale)
        svg+=circle(392,388,42,accent)+path('M380 366c40 15-15 28 25 44m-27-6c40-15-15-28 25-44',card,3)
    elif key=='ux':
        for x,y in [(309,259),(518,259),(414,398)]:svg+=rect(x,y,125,70,pale,10)+rows(x+15,y+20,[80,55])
        svg+=path('M434 294h84m-12-9 12 9-12 9M580 329v30H478v39m-9-12 9 12 9-12',accent,2.5)
    elif key in ('web','events'):
        svg+=rows(305,240,[150,240])+rect(305,310,215,155,pale)
        svg+=path('M375 335v104m-34-52h68',accent,3) if key=='web' else path('M337 348h151M348 332v31m80-31v31M350 390h30m35 0h30m-95 30h30',accent,3)
        svg+=rows(548,310,[130,115,130,80])+rect(547,415,130,35,accent,8)
    elif key=='ai':
        svg+=rect(309,244,370,208,pale)+path('M328 355h62l13-18 17 42 17-92 19 68h55l13-19 18 42 17-62 17 39h81',accent,2.8)
    elif key=='marketing':
        svg+=rect(307,246,375,47,pale,23)+circle(333,268,9)+path('m339 275 8 8',accent)+rows(361,260,[225])
        svg+=rows(309,328,[270,330,210])+rect(309,408,210,40,accent,8)
    elif key=='content':
        svg+=rect(309,245,156,210,pale)+rect(492,245,185,210)+rows(330,275,[108,93,110,80])+rows(514,275,[138,110,142,125,137])
        svg+=path('m331 410 15 15 34-40',accent,3)
    else:
        svg+=rows(309,243,[220,300])+path('M320 444V323h350',muted,1.3)
        for x,h in [(350,50),(412,84),(474,67),(536,113),(598,94)]:svg+=rect(x,444-h,34,h,pale,5)
        svg+=path('M344 383l75-35 59 12 66-49 74 13',accent,3)
    svg+='</g>'
    svg+='<g filter="url(#shadow)" transform="rotate(7 270 490)">'+rect(154,374,223,236)+rows(180,405,[155,130])
    if key=='ai':
        svg+=rect(195,455,140,110,accent)
        for x,y in [(220,482),(304,481),(265,533)]:svg+=circle(x,y,5,card)
        svg+=path('M220 482l84-1-39 52Z',card,1.5)
    elif key=='web':
        svg+=rect(196,450,135,125,pale,12)+path('M254 468v82m-24-41h48',accent,3)
    else:
        symbols={'design':'M206 508h100m-50-45v90M220 474l72 70m0-70-72 70','ux':'M210 478h105v65H210zM230 498h60m-60 20h40','marketing':'M210 545l34-36 25 11 42-61m-26 0h26v26','content':'M216 460h73l23 24v72h-96ZM287 460v26h25M234 507h58m-58 20h58','analytics':'M210 550v-64m34 64v-35m34 35v-80m34 80v-55','events':'M211 478h102v76H211zM211 500h102m-78-34v24m54-24v24m-59 31h20m15 0h20'}
        svg+=path(symbols.get(key,symbols['content']),accent,3)
    svg+='</g>'+circle(653,586,47)+path('M653 563v46m-23-23h46',accent,4)
    svg+=path('M139 276c28-39 67-55 114-57M234 203l19 16-18 17',muted,1.5)
    svg+=f'<g stroke="{muted}" stroke-width="2" opacity=".7"><path d="M134 160v24m-12-12h24M760 550v24m-12-12h24"/><circle cx="761" cy="292" r="9"/></g></svg>'
    return svg

def scheme(page):
    labels={'marketing':['Запрос аудитории','Релевантная страница','Обращение'], 'analytics':['Событие на сайте','Проверенный отчёт','Гипотеза изменения'], 'events':['Программа','Регистрация','Материалы']}.get(page['key'],['Задача','Решение','Результат'])
    return '<figure class="case-visual service-scheme"><div class="service-flow">'+''.join(f'<div>{icon(k)}<span>{esc(t)}</span></div>' for k,t in zip(['search','monitor','chart'],labels))+'</div><figcaption>Схема · '+esc(page['project'][4])+'</figcaption></figure>'

def generate(root,base):
    source=root/'src/services';pages=json.loads((source/'content.json').read_text());audiences=json.loads((root/'src/audiences/content.json').read_text())
    template=(source/'template.html').read_text();home=(root/'index.html').read_text()
    bykey={p['key']:p for p in pages};byaud={p['slug']:p for p in audiences}
    art=root/'assets/images/services';art.mkdir(parents=True,exist_ok=True)
    expected=['design','ux','web','ai','marketing','content','analytics','events']
    if len(pages)!=8 or len(bykey)!=8 or set(bykey)!=set(expected):raise ValueError('Service keys must be unique and complete')
    pages=[bykey[key] for key in expected]
    wave=root/'assets/js/services-data.js';script=wave.read_text();start=script.index('[');items,end=json.JSONDecoder().raw_decode(script[start:])
    if len(items)!=8 or [v.get('id') for v in items]!=expected:raise ValueError('Wave ids do not match service keys')
    for index,page in enumerate(pages):
        canonical=base+'/'+page['slug']+'.html';project=page['project'];secondary=PROJECTS[page['related'][0]]
        vals={k:esc(v) for k,v in page.items() if isinstance(v,str)}
        vals.update(service_index=str(index),canonical=canonical,og_image=base+'/assets/images/services/'+page['slug']+'-og.png',h1_markup=esc(page['h1']).replace(esc(page['accent']),'<span>'+esc(page['accent'])+'</span>'),header=make_header(home),footer=make_footer(home),hero_button=button('ОБСУДИТЬ ПРОЕКТ','#contact').replace('href="#contact"','href="#contact" data-panel="contact" aria-haspopup="dialog" aria-controls="dialog"'),solutions_link=text_link('Что входит в работу','#solutions'),nav_contact_link=text_link('НАПИСАТЬ НАМ','#contact','article-nav-contact',True),mailto='mailto:design@staff.sechenov.ru',solutions=''.join(f'<article class="solution-card">{icon(i)}<div><h3>{esc(t)}</h3><p>{esc(d)}</p></div></article>' for i,t,d in page['solutions']),project_name=esc(project[1]),project_text=esc(project[2]),project_type=esc(project[3]),project_link=text_link(PROJECTS[project[0]]['domain'],PROJECTS[project[0]]['url'],'project-link external-link') if project[0]!='scheme' else '',project_visual=project_visual(project[0],project[4]) if project[0] in ['clinic','design','cardio','eauls','locus'] else scheme(page),secondary_link=f'<a href="{secondary["url"]}" class="external-link">{esc(secondary["name"])} <span aria-hidden="true">↗</span></a>',secondary_note=esc(page['related'][1]),steps=''.join(f'<li><h3>{esc(t)}</h3><p>{esc(d)}</p></li>' for t,d in page['steps']),process=''.join(f'<li><h3>{esc(t)}</h3><p>{esc(d)}</p></li>' for t,d in page['process']),faq=''.join(f'<details><summary>{esc(q)}</summary><div class="faq-answer"><p>{esc(a)}</p></div></details>' for q,a in page['faq']),brief=''.join('<li>'+esc(v)+'</li>' for v in page['brief']),source_links='',related=''.join(f'<a href="{bykey[key]["slug"]}.html">{esc(bykey[key]["name"])}</a>' for key in page['adjacent']),audience_links=''.join(f'<a href="{slug}.html">{icon("hospital" if slug=="medical-organizations" else "people")}<span>{esc(byaud[slug]["audience"])}</span><span aria-hidden="true">→</span></a>' for slug in page['audiences']))
        org=base+'/#organization'
        graph={'@context':'https://schema.org','@graph':[{'@type':'Organization','@id':org,'name':'Центр цифрового дизайна и коммуникаций в здравоохранении Сеченовского Университета','url':base+'/'},{'@type':'WebPage','@id':canonical+'#webpage','url':canonical,'name':page['title'],'description':page['description'],'inLanguage':'ru-RU','mainEntity':{'@id':canonical+'#service'}},{'@type':'Service','@id':canonical+'#service','name':page['name'],'serviceType':page['name'],'description':page['lead'],'provider':{'@id':org},'url':canonical},{'@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'Главная','item':base+'/'},{'@type':'ListItem','position':2,'name':'Услуги Центра','item':base+'/#services'},{'@type':'ListItem','position':3,'name':page['name'],'item':canonical}]}]}
        vals['structured_data']=json.dumps(graph,ensure_ascii=False).replace('</','<\\/')
        html=re.sub(r'\{\{([a-z0-9_]+)\}\}',lambda m:vals[m.group(1)],template)
        assert '{{' not in html
        (root/(page['slug']+'.html')).write_text(typography(html))
        for dark in [False,True]:(art/(page['slug']+('-dark' if dark else '-light')+'.svg')).write_text(illustration(page['key'],dark))
        # Reuse the same font-based social-card style, moving output to this section.
        social_card(root,page)
        card=root/'assets/images/audiences'/f'{page["slug"]}-og.png'
        if card.exists():shutil.move(card,art/card.name)
    # Crawlable service links in the approved hero; normal click still selects the live wave.
    home=re.sub(r'(<a[^>]*data-expertise-service="(\d)"[^>]*href=")[^"]*(")',lambda m:m.group(1)+pages[int(m.group(2))]['slug']+'.html'+m.group(3),home)
    # The original attribute order is href then data-expertise-service.
    home=re.sub(r'<a\b[^>]*data-expertise-service="(\d)"[^>]*>',lambda m:re.sub(r'href="[^"]*"',f'href="{pages[int(m.group(1))]["slug"]}.html"',m.group(0)),home)
    def detail(m):
        return m.group(0).replace('<button type="button"','<a href="'+pages[0]['slug']+'.html"').replace(' data-panel="contact"','').replace(' aria-haspopup="dialog"','').replace('НАПИСАТЬ НАМ','ПОДРОБНЕЕ').replace('</button>','</a>')
    home=re.sub(r'<button type="button" class="cut-button detail-open"[\s\S]*?</button>',detail,home)
    (root/'index.html').write_text(home)
    for item in items:item['page']=bykey[item['id']]['slug']+'.html'
    wave.write_text(script[:start]+json.dumps(items,ensure_ascii=False,indent=2)+script[start+end:])
    allpages=['']+[p['slug']+'.html' for p in audiences+pages]
    (root/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join('<url><loc>'+xml_escape(base+'/'+p)+'</loc></url>' for p in allpages)+'</urlset>\n')
    report=['# Страницы услуг','',f'Основной адрес: {base}','']
    for p in pages:
        report+=['## '+p['name'],'','URL: '+p['slug']+'.html','Поисковое намерение (гипотеза, не данные частотности): '+p['intent'],'Title: '+p['title'],'Description: '+p['description'],'','### '+p['h1'],p['lead'],'','### '+p['solutions_heading']]
        report+=['- '+t+': '+d for _,t,d in p['solutions']]
        report+=['','### '+p['approach_heading'],p['example']]+['- '+t+': '+d for t,d in p['steps']]+['','### Материалы на выходе']+['- '+t+': '+d for t,d in p['process']]+['','### Вопросы']
        for q,a in p['faq']:report+=['**'+q+'**',a,'']
    (root/'SERVICE-CONTENT.md').write_text('\n'.join(report)+'\n')
    print(json.dumps({'services':[p['slug']+'.html' for p in pages],'total_indexable':len(allpages),'artworks':len(pages)*2},ensure_ascii=False))

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--site-url',default='https://medtech.sechenov.ru');args=parser.parse_args()
    if not re.fullmatch(r'https://[A-Za-z0-9.-]+',args.site_url):parser.error('Use an HTTPS origin without a trailing slash')
    generate(Path(__file__).resolve().parents[1],args.site_url)
