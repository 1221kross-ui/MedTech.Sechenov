#!/usr/bin/env python3
"""Structural release checks; this does not replace browser rendering QA."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlparse,unquote
import json,re,hashlib,subprocess,xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[1]
class Doc(HTMLParser):
 def __init__(self,s):
  super().__init__(convert_charrefs=True);self.tags=[];self.template_depth=0;self.live_ids=[];self.feed(s)
 def handle_starttag(self,t,a):
  a=dict(a);self.tags.append((t,a))
  if not self.template_depth and 'id' in a:self.live_ids.append(a['id'])
  if t=='template':self.template_depth+=1
 def handle_endtag(self,t):
  if t=='template':self.template_depth=max(0,self.template_depth-1)
 def handle_startendtag(self,t,a):self.handle_starttag(t,a)
def check(condition,message):
 if not condition:raise AssertionError(message)
pages=json.loads((ROOT/'src/services/content.json').read_text());slugs=[p['slug']+'.html' for p in pages]
files=sorted(ROOT.glob('*.html'));docs={p.name:Doc(p.read_text()) for p in files};issues=[]
for p in files:
 s=p.read_text();d=docs[p.name];ids=[a['id'] for _,a in d.tags if 'id'in a]
 check(len(d.live_ids)==len(set(d.live_ids)),f'Duplicate id {p.name}')
 check(sum(t=='h1' for t,_ in d.tags)==1,f'H1 {p.name}')
 check('{{' not in s,f'Unresolved template {p.name}')
 for t,a in d.tags:
  for prop in ['href','src','poster','data-media']:
   v=a.get(prop,'');u=urlparse(v)
   if not v or u.scheme or u.netloc:continue
   local=unquote(u.path);target=ROOT/local if local else p
   check(target.exists(),f'Missing {p.name} {v}')
   if u.fragment and target.suffix=='.html' and not a.get('data-panel'):check(u.fragment in [b.get('id') for _,b in docs[target.name].tags],f'Missing fragment {p.name} {v}')
  for attr in ['aria-controls','aria-labelledby','aria-describedby']:
   for ref in a.get(attr,'').split():check(ref in ids or (p.name=='index.html' and ref=='dialog-title'),f'Missing ARIA {p.name} {ref}')
 for data in re.findall(r'<script[^>]+type="application/ld\+json"[^>]*>([\s\S]*?)</script>',s):json.loads(data)
for meta in ['title','description']:
 vals=[]
 for name in slugs:
  s=(ROOT/name).read_text()
  val=re.search(r'<title>(.*?)</title>',s).group(1) if meta=='title' else next(a['content'] for t,a in docs[name].tags if t=='meta' and a.get('name')=='description')
  vals.append(val)
 check(len(set(vals))==8,f'Unique {meta}')
for p in ROOT.glob('assets/**/*.svg'):ET.parse(p)
for p in ROOT.glob('assets/js/*.js'):subprocess.run(['node','--check',str(p)],check=True,capture_output=True)
sitemap=ET.parse(ROOT/'sitemap.xml');urls=[e.text for e in sitemap.findall('.//{*}loc')]
origin=next(a['href'] for t,a in docs['index.html'].tags if t=='link' and a.get('rel')=='canonical').rstrip('/')
expected={origin+'/'+('' if name=='index.html' else name) for name in docs if name!='404.html'}
check(len(urls)==len(expected) and set(urls)==expected,'Sitemap: every public page exactly once')
check('Sitemap: '+origin+'/sitemap.xml' in (ROOT/'robots.txt').read_text().splitlines(),'Robots sitemap URL')
check('project-sechenovclinic.html' in docs and any(a.get('href')=='project-sechenovclinic.html' for t,a in docs['index.html'].tags if t=='a'),'Clinic project')
for name,d in docs.items():
 if name=='404.html':continue
 canonical=[a.get('href') for t,a in d.tags if t=='link' and a.get('rel')=='canonical']
 check(canonical==[origin+'/'+('' if name=='index.html' else name)],f'Canonical {name}')
for slug in slugs:check(any(v.endswith('/'+slug) for v in urls),f'Sitemap {slug}')
wave=(ROOT/'assets/js/services-data.js').read_text();services,_=json.JSONDecoder().raw_decode(wave[wave.index('['):])
check([s['id'] for s in services]==[s['key'] for s in pages],'Service order')
check([s['page'] for s in services]==slugs,'Service destinations')
home=(ROOT/'index.html').read_text();check('topic-teaser-content' not in home,'02 rollback markup')
for i,slug in enumerate(slugs):check(any(a.get('data-expertise-service')==str(i) and a.get('href')==slug for t,a in docs['index.html'].tags),'Expertise links')
wave_links=[(a['data-service'],a.get('href')) for t,a in docs['index.html'].tags if t=='a' and 'service-label' in a.get('class','').split()]
check(wave_links==[(str(i),slug) for i,slug in enumerate(slugs)],'Desktop service links and order')
audiences={p['slug']+'.html' for p in json.loads((ROOT/'src/audiences/content.json').read_text())}
for name,d in docs.items():
 links=[a.get('href','') for t,a in d.tags if t=='a' and a.get('data-site-scene')=='audiences']
 check(links and all(h in ['#audiences','index.html#audiences','/#audiences'] for h in links),f'Competencies target {name}')
 if name in audiences or name in slugs:
  html=(ROOT/name).read_text()
  footer=html.split('<footer ',1)[1].split('</footer>',1)[0]
  lines=re.findall('<span class="centre-line">([^<]+)</span>',footer)
  check([' '.join(line.split()) for line in lines]==['Центр цифрового дизайна','и коммуникаций в здравоохранении'],f'Footer identity {name}')
  contact=html.split('id="contact"',1)[1].split('</section>',1)[0]
  check('class="contact-brief"' in contact and '<details' not in contact and 'mailto:' in contact and 'data-panel=' not in contact,f'Open brief and direct email {name}')
  check('class="article-nav"' in html and 'page-transitions.js' in html and 'theme.js' in html,f'Page shell {name}')
 if name in slugs:
  check('service-id' not in html and 'section-band' not in html.split('<h1',1)[0],f'No duplicate heading {name}')
  directories=[a.get('aria-labelledby') for t,a in d.tags if t=='nav' and 'service-directory' in a.get('class','').split()]
  check(directories==['other-heading','service-audiences-heading'],f'Separate navigation groups {name}')
 if name in audiences:
  cells=[a['href'] for t,a in d.tags if t=='a' and 'destination' in a.get('class','').split()]
  check(len(cells)==5 and set(cells)==audiences-{name},f'Other audiences {name}')
for p in pages:
 for theme in ['light','dark']:check((ROOT/f'assets/images/services/{p["slug"]}-{theme}.svg').exists(),'Art')
 check((ROOT/f'assets/images/services/{p["slug"]}-og.png').exists(),'OG')
report={'version':'2.5.1','status':'passed','html_documents':len(files),'service_pages':8,'indexable_urls':len(urls),'themes_with_art':2,'checks':['sitemap coverage, canonicals, robots.txt and clinic project link','local paths and hash anchors','unique H1, ids, title and description','ARIA references','JSON-LD parse','SVG XML parse','JavaScript syntax','8 service destinations and crawlable hero links','02 manual selection markup','8 desktop service links in display order','30 cross-links between audiences','competencies targets in all page headers','14 two-line footer signatures and open email briefs','8 separate service and audience directories','service hero without duplicate eyebrow'],'browser_rendering':'Structural validation only. Historical browser checks: QA-2.4.2.md','limits':['No Safari/Firefox device testing','No live indexing or search-query frequency measurements']}
(ROOT/'VALIDATION-SERVICES.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(json.dumps(report,ensure_ascii=False))
