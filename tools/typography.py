"""Typographic nonbreaking spaces in Russian HTML text nodes."""
import re
from html.parser import HTMLParser

SHORT_WORDS=re.compile(r'(?<![\w-])((?:без|для|при|про|под|над|обо|через|перед|между|или|во|со|ко|об|от|до|за|по|из|на|не|ни|но|в|с|к|о|у|и|а))([ \t\r\n]+)',re.I)


class TypographyParser(HTMLParser):
    """Bind short Russian words in visible text without touching attributes or JSON-LD."""
    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.out=[]
        self.raw_depth=0
    def handle_starttag(self,tag,attrs):
        self.out.append(self.get_starttag_text())
        if tag in ('script','style','pre','code','title'):self.raw_depth+=1
    def handle_startendtag(self,tag,attrs):self.out.append(self.get_starttag_text())
    def handle_endtag(self,tag):
        self.out.append('</'+tag+'>')
        if tag in ('script','style','pre','code','title'):self.raw_depth=max(0,self.raw_depth-1)
    def handle_data(self,data):
        self.out.append(data if self.raw_depth else SHORT_WORDS.sub(lambda m:m.group(1)+'\u00a0',data))
    def handle_entityref(self,name):self.out.append('&'+name+';')
    def handle_charref(self,name):self.out.append('&#'+name+';')
    def handle_comment(self,data):self.out.append('<!--'+data+'-->')
    def handle_decl(self,decl):self.out.append('<!'+decl+'>')


def typography(source):
    parser=TypographyParser();parser.feed(source);parser.close()
    return ''.join(parser.out)

