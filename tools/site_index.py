"""Generate one index for all public sections, including project pages."""
import json, re
from xml.etree import ElementTree as ET

def write_index(root, base):
    urls = ['']
    for section in ('audiences', 'services'):
        data = json.loads((root / 'src' / section / 'content.json').read_text(encoding='utf-8'))
        urls.extend(p['slug']+'.html' for p in data)
    projects = sorted(root.glob('project-*.html'))
    if not (root/'project-sechenovclinic.html').is_file():
        raise ValueError('Missing project-sechenovclinic.html')
    for page in projects:
        urls.append(page.name)
        html = page.read_text(encoding='utf-8')
        prev = re.search(r'<link rel="canonical" href="(.+)/'+re.escape(page.name)+'">', html)
        if prev:
            html = html.replace(prev[1]+'/', base+'/')
        tag = '<link rel="canonical" href="'+base+'/'+page.name+'">'
        html, count = re.subn(r'<link rel="canonical" href="[^"]*">', lambda _: tag, html)
        if count == 0:
            html = html.replace('</title>', '</title>\n  '+tag, 1)
        if html != page.read_text(encoding='utf-8'):
            page.write_text(html, encoding='utf-8')
    if len(set(urls)) != len(urls):
        raise ValueError('Duplicate sitemap entry')
    tree = ET.Element('urlset', xmlns='http://www.sitemaps.org/schemas/sitemap/0.9')
    for name in urls:
        ET.SubElement(ET.SubElement(tree, 'url'), 'loc').text = base+'/'+name
    ET.indent(tree, space='  ')
    ET.ElementTree(tree).write(root/'sitemap.xml', encoding='utf-8', xml_declaration=True)
    (root/'robots.txt').write_text('User-agent: *\nAllow: /\nDisallow: /src/\nDisallow: /tools/\n\nSitemap: '+base+'/sitemap.xml\n', encoding='utf-8')
    return urls
