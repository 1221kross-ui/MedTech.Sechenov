#!/usr/bin/env python3
"""Build service pages after build_audiences.py. Keep the approved site shell."""
from pathlib import Path
import argparse, json, re, shutil
from site_index import write_index
from build_audiences import esc, icon, button, text_link, make_header, make_footer, PROJECTS, project_visual, social_card, clinic_project_button
from typography import typography

from service_art import illustration
from build_audiences import destination, split_heading

def showcase(page):
    """Screenshots where supplied; editable diagrams elsewhere."""
    key,title,_,_,caption = page['project']
    if key=='clinic':
        return project_visual(key,caption)
    if key=='design':
        diagram = ('<div class="guide-preview"><div class="guide-head">'
                   '<img src="assets/images/university-logo-light.svg" alt="" width="162" height="44" loading="lazy">'
                   '<span>Дизайн-система</span></div><div class="guide-work"><div><strong>Аа Бб</strong>'
                   '<span>IBM Plex Sans</span></div><div class="guide-colors">'
                   '<i></i><i></i><i></i><i></i></div></div><div class="guide-symbols">'
                   + ''.join(icon(k) for k in ['heart','calendar','lab','hospital','person'])+'</div></div>')
    else:
        entries={
          'ai':[('heart','Назначение'),('people','Команда'),('play','Запрос демо')],
          'events':[('calendar','Программа'),('person','Спикеры'),('form','Регистрация')],
          'content':[('globe','Русский'),('globe','English'),('globe','العربية')],
          'marketing':[('search','Поиск'),('monitor','Страница'),('form','Обращение')],
          'analytics':[('monitor','Событие'),('chart','Отчёт'),('search','Гипотеза')]
        }[page['key']]
        diagram=('<div class="flow-example"><div class="flow-rail" aria-hidden="true"></div>'+
                 ''.join(f'<div><span class="flow-icon" aria-hidden="true">{icon(k)}</span><span dir="auto">{esc(v)}</span></div>' for k,v in entries)+'</div>')
    return '<figure class="case-visual">'+diagram+'<figcaption>Схема · '+esc(caption)+'</figcaption></figure>'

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
        def contact_button(label):
            return button(label,'#contact').replace('href="#contact"','href="#contact" data-panel="contact" aria-haspopup="dialog" aria-controls="dialog"')
        lead_start, lead_rest = page['lead'].split('. ', 1)
        vals.update(
            lead_start=esc(lead_start+'.'), lead_rest=esc(lead_rest),
            service_index=str(index), canonical=canonical,
            og_image=base+'/assets/images/services/'+page['slug']+'-og.png',
            h1_markup=esc(page['h1']).replace(esc(page['accent']),'<span>'+esc(page['accent'])+'</span>'),
            header=make_header(home),footer=make_footer(home),
            cta_markup=esc(page['cta_heading']).replace('вашу задачу','<span>вашу задачу</span>'),
            hero_button=contact_button('ОБСУДИТЬ ПРОЕКТ'),
            solutions_link=text_link('Что входит в работу','#solutions'),
            nav_contact_link=text_link('НАПИСАТЬ НАМ','#contact','article-nav-contact',True),
            mailto='mailto:design@staff.sechenov.ru',
            solutions=''.join(f'<article class="solution-card">{icon(i)}<div><h3>{esc(t)}</h3><p>{esc(d)}</p></div></article>' for i,t,d in page['solutions']),
            solutions_heading=split_heading(page["solutions_heading"]),
            project_name=split_heading(project[1]), project_text=esc(project[2]), project_type=esc(project[3]),
            project_link=text_link(PROJECTS[project[0]]['domain'],PROJECTS[project[0]]['url'],'project-link external-link') if project[0] not in ('scheme','clinic') else '',
            project_visual=showcase(page),
            project_case_button=clinic_project_button(project[0]),
            secondary_case_button=clinic_project_button(page['related'][0]),
            secondary_link=esc(secondary['name']) if page['related'][0]=='clinic' else f'<a href="{secondary["url"]}" class="external-link">{esc(secondary["name"])} <span aria-hidden="true">↗</span></a>',
            secondary_note=esc(page['related'][1]),
            steps=''.join(f'<li><h3>{esc(t)}</h3><p>{esc(d)}</p></li>' for t,d in page['steps']),
            process=''.join(f'<li><h3>{esc(t)}</h3><p>{esc(d)}</p></li>' for t,d in page['process']),
            faq=''.join(f'<details><summary>{esc(q)}</summary><div class="faq-answer"><p>{esc(a)}</p></div></details>' for q,a in page['faq']),
            brief=''.join('<li>'+esc(v)+'</li>' for v in page['brief']),source_links='',
            related=''.join(destination(bykey[key]) for key in page['adjacent']),
            audience_links=''.join(destination(byaud[slug]) for slug in page['audiences']))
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
    # Real destinations in desktop markup; the compact control becomes a selector in JS.
    def service_link(m):
        i=int(m.group(1))
        return ('<a class="service-label label-'+str(i)+'" data-service="'+str(i)+'" href="'+pages[i]['slug']+
                '.html" data-active="'+('true' if i==0 else 'false')+'" aria-controls="service-description">'+m.group(2)+'</a>')
    home,n=re.subn(r'<(?:button|a) [^>]*class="service-label label-(\d)"[^>]*>(.*?)</(?:button|a)>',service_link,home,flags=re.S)
    if n!=8:raise ValueError('Expected eight clickable service labels')
    (root/'index.html').write_text(home)
    for item in items:item['page']=bykey[item['id']]['slug']+'.html'
    wave.write_text(script[:start]+json.dumps(items,ensure_ascii=False,indent=2)+script[start+end:])
    allpages=write_index(root,base)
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
