"""Line work and topic-specific specimens for the service opener."""
from html import escape

def illustration(key, dark):
    accent, ink, pale, bg, tint, soft = (
        ('#dbff73','#c9bcff','#41336c','#19132e','#8f81d0','#29204d') if dark else
        ('#21108e','#5a54bd','#d2d6fc','#ffffff','#8a80ed','#ebedff'))
    def path(d,color=accent,width=3,fill='none',attrs=''):
        return f'<path d="{d}" stroke="{color}" stroke-width="{width}" fill="{fill}" {attrs}/>'
    def line(x,y,x2,y2,c=ink,w=1):
        return path(f'M{x} {y}L{x2} {y2}',c,w)
    def rect(x,y,w,h,r=10,fill=bg,c=ink,stroke=1.5):
        return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" stroke="{c}" stroke-width="{stroke}"/>'
    def circle(x,y,r,fill=bg,c=ink,w=2):
        return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}" stroke="{c}" stroke-width="{w}"/>'
    def bars(x,y,widths):
        return ''.join(rect(x,y+i*24,w,7,3,pale,'none') for i,w in enumerate(widths))
    def mark(x,y,s,c=ink):
        return f'<g transform="translate({x} {y}) scale({s})">'+path('M-10 -30H10V-10H30V10H10V30H-10V10H-30V-10H-10Z',c,1.8,bg)+'</g>'
    def label(x,y,t,col=ink,sz=18):
        return f'<text x="{x}" y="{y}" font-family="monospace" font-size="{sz}" stroke="none" fill="{col}">{escape(t)}</text>'
    def dot(x,y):
        return circle(x,y,15,bg,accent,2)+circle(x,y,6,accent,accent)
    def wave(x,y,scale):
        return f'<g transform="translate({x} {y}) scale({scale})">'+path('M0 0h46l12-6 10 6h18l6 9 10-62 11 75 9-22h17l17-14 17 14h55',accent,2.7)+'</g>'
    def dna(x,y):
        return f'<g transform="translate({x} {y}) rotate(-20)">'+path('M0 0C48 0 42 46 90 46S132 0 180 0M0 46C48 46 42 0 90 0S132 46 180 46',ink,2)+''.join(line(i,a,i,46-a,ink,1.4) for i,a in [(6,1),(18,3),(30,10),(59,12),(71,5),(83,1),(95,1),(107,4),(119,10),(150,10),(162,3),(174,1)])+'</g>'
    # The underlying orbits move on a separate canvas, outside the drawing.
    head=f'''<svg xmlns="http://www.w3.org/2000/svg" width="900" height="760" viewBox="0 0 900 760" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <defs><radialGradient id="wash"><stop stop-color="{pale}" stop-opacity=".85"/><stop offset="1" stop-color="{soft}" stop-opacity="0"/></radialGradient>
    <linearGradient id="silk" x1="0%" y1="0%" x2="95%" y2="100%"><stop stop-color="{bg}"/><stop offset="1" stop-color="{soft}"/></linearGradient>
    <pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.3" fill="{ink}" opacity=".28"/></pattern>
    <filter id="shadow" x="-30%" y="-30%" width="165%" height="175%"><feDropShadow dx="3" dy="13" stdDeviation="17" flood-color="#160659" flood-opacity="{.28 if dark else .115}"/></filter></defs>
    <ellipse cx="474" cy="388" rx="395" ry="300" fill="url(#wash)"/>
    <ellipse cx="459" cy="393" rx="421" ry="190" transform="rotate(-27 459 393)" stroke="{ink}" stroke-opacity=".45" stroke-width="1.3"/>
    <ellipse cx="457" cy="381" rx="410" ry="213" transform="rotate(12 457 381)" stroke="{ink}" stroke-opacity=".36" stroke-dasharray="3 9" stroke-width="1.3"/>
    <rect x="129" y="150" width="168" height="124" fill="url(#dots)"/>
    <rect x="565" y="479" width="191" height="118" fill="url(#dots)"/>'''
    shadow='<g filter="url(#shadow)">'
    silk='url(#silk)'
    s=''
    if key=='design':
        for y in [214,301,470,502]:
            s+=path(f'M108 {y}H787',ink,1.2,attrs='stroke-dasharray="7 7"')+circle(108,y,4,ink,ink)
        s+=path('M162 470L259 214H315L412 470H358L337 410H235L214 470ZM250 366H322L286 260Z',accent,3,silk)
        s+=path('M460 328Q494 296 553 296C617 296 647 322 647 377V470H604L599 447C584 466 562 477 528 477C482 477 453 452 453 419C453 376 492 360 550 360H595C593 336 575 333 550 333C522 333 502 340 482 356ZM596 391H557C524 391 505 398 505 418C505 434 517 440 539 440C569 440 596 423 596 391Z',accent,3,silk)
        s+=line(286,174,286,502,tint)+rect(280,208,12,12,0,bg,ink)+rect(280,464,12,12,0,bg,ink)
        for i,col in enumerate([accent,tint,pale]):
            s+=rect(194+i*103,543,86,67,9,col,'none')
        s+=label(194,638,accent.upper(),accent,18)+label(297,638,tint.upper())+label(400,638,pale.upper())
    elif key=='ux':
        s+=path('M200 301H480Q505 301 505 326V405Q505 430 530 430H716',ink,2.5)
        for x,y in [(175,203),(360,348),(563,241)]:
            s+=shadow+rect(x,y,164,205,20,silk)+rect(x+19,y+20,126,69,9,pale,'none')+bars(x+21,y+112,[116,80])+rect(x+21,y+163,82,20,6,accent,'none')+'</g>'
        s+=circle(224,251,17,bg,accent,3)+path('M237 264l13 13',accent,4)+mark(442,403,.58)+path('M616 296l19 18 42-46',accent,5)
        s+=path('M159 463H295Q318 463 318 486V516H353m-12-10 12 10-12 10M542 510H648Q670 510 670 488V458m-10 12 10-12 10 12',accent,2.6)
    elif key=='web':
        s+=shadow+rect(133,188,532,354,20,silk)+line(133,234,665,234)+''.join(circle(x,212,4,tint,tint) for x in [155,171,187])
        s+=rect(160,265,280,169,12,pale,'none')+mark(300,349,1.42,accent)+bars(465,277,[165,100,150,78])+rect(465,395,121,36,9,accent,'none')+bars(160,467,[224,143])+'</g>'
        s+=shadow+rect(544,293,179,311,29,bg,accent,4)+rect(605,309,56,7,3,accent,'none')+rect(561,337,145,116,12,soft,'none')+wave(573,403,.52)+bars(564,479,[123,104])+rect(563,541,98,28,8,accent,'none')+'</g>'
    elif key=='ai':
        for i,y in enumerate([285,345,405,465]):
            end=110+i*30
            s+=path(f'M302 {y}H255L215 {y+(i-1)*41}H{end}',ink,2)+dot(end,y+(i-1)*41)
            s+=path(f'M598 {y}H630L690 {y+(i-1)*41}H{780-i*15}',ink,2)+dot(780-i*15,y+(i-1)*41)
        s+=shadow+rect(289,215,320,320,34,silk,accent,3)+rect(318,244,262,262,24,'none',ink,1.5)+'</g>'
        points=[(370,333),(441,279),(505,318),(535,399),(463,465),(359,414),(442,367)]
        for i,j in [(0,1),(1,2),(2,3),(3,4),(4,5),(5,0),(6,2),(6,0),(6,4),(6,3),(6,5),(6,1)]:s+=line(*points[i],*points[j],ink,2)
        for x,y in points:s+=circle(x,y,11,accent,accent)
        s+=mark(442,367,1.03,accent)
    elif key=='marketing':
        s+=shadow+rect(168,233,524,305,23,silk)+bars(207,360,[244,330,283])+rect(207,459,181,40,9,accent,'none')+'</g>'
        s+=shadow+rect(116,187,538,99,49,bg,accent,2.8)+circle(175,233,18,bg,accent,3)+path('M188 246l16 16')+rect(233,231,275,9,4,pale,'none')+line(530,217,530,253,accent,2)+'</g>'
        s+=shadow+circle(630,465,112,bg,ink,2)+circle(630,465,79,soft,ink)+circle(630,465,43,bg,accent)+dot(630,465)+path('M630 465l137-133m-35 3 35-3-3 35',accent,5)+'</g>'
    elif key=='content':
        s+='<g transform="rotate(-12 376 361)">'+shadow+rect(215,209,309,371,17,silk)+bars(246,297,[231,218,162,200,215,140,231,210])+mark(264,255,.55)+'</g></g>'
        s+='<g transform="rotate(6 527 364)">'+shadow+path('M393 176H605L688 259V542H393Z',ink,2,silk)+path('M605 176V259H688',ink,2,pale)+bars(421,333,[221,174,217,149,180,216])+path('M422 239h99m-99 31h142',accent,9)+'</g></g>'
        s+=shadow+circle(607,504,70,bg,accent,3)+path('M574 499l23 24 48-49',accent,6)+'</g>'
    elif key=='analytics':
        s+=shadow+rect(155,205,567,349,18,silk)+bars(186,242,[138])+'</g>'
        for y in [300,360,420,480]:s+=path(f'M188 {y}H687',ink,1,attrs='stroke-dasharray="2 7"')
        for i,h in enumerate([51,96,79,120,168,135,200]):s+=rect(202+i*70,512-h,41,h,6,(pale if i<6 else tint),'none')
        points=[(222,420),(292,378),(362,407),(432,324),(502,302),(572,337),(642,266)]
        s+=path('M'+' '.join(f'{x} {y}' for x,y in points),accent,3)
        for x,y in points:s+=circle(x,y,8,bg,accent,3)
        s+=shadow+circle(679,507,89,bg,ink)+circle(679,507,58,'none',pale,19)+path('M679 449A58 58 0 1 1 621 507',accent,19)+'</g>'
    elif key=='events':
        s+=shadow+rect(170,208,475,352,25,silk)+line(170,296,645,296)+''.join(rect(x,181,18,57,9,accent,'none') for x in [246,551])
        for i in range(4):
            for j in range(6):
                s+=rect(215+j*67,325+i*52,39,33,7,accent if (i,j)==(1,2) else pale,'none')
        s+='</g>'+shadow+rect(508,318,212,281,24,bg,ink,2)+rect(582,334,62,7,3,pale,'none')+circle(614,405,34,soft,ink,2)+path('M554 494q0-42 60-42t60 42',ink,2,pale)+bars(551,518,[120,95])+'</g>'
    return head+s+mark(714,154,.96)+wave(120,146,.92)+dna(586,651)+circle(121,533,4,accent,accent)+circle(790,370,6,tint,tint)+'</svg>'
