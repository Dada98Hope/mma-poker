"""Draws the app icons: python3 tools/icons.py (needs macOS, whose sips turns them into PNG).

Each icon becomes public/icons/<id>.svg for the settings, PNGs for home screens
(180 for iPhones, 192 and 512 for Android) and a manifest that installs the game
with it. Everything important stays inside the middle 80%, because Android may
cut the icon to a circle. Names and order are in public/js/data/icons.js.
"""
import json, math, pathlib, subprocess
from concurrent.futures import ThreadPoolExecutor

public = pathlib.Path(__file__).resolve().parent.parent / 'public'
out = public / 'icons'
SP="M256 70C330 150 420 200 420 292c0 52-38 84-82 84-26 0-46-10-62-30 2 40 14 68 42 92H194c28-24 40-52 42-92-16 20-36 30-62 30-44 0-82-32-82-84C92 200 182 150 256 70Z"
LACE='' # the spade was a laced glove when this was a boxing game
def grad(i,a,b,x2=0,y2=1): return f'<linearGradient id="{i}" x1="0" y1="0" x2="{x2}" y2="{y2}"><stop stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient>'
def rad(i,a,b): return f'<radialGradient id="{i}" cy=".4" r=".75"><stop stop-color="{a}"/><stop offset="1" stop-color="{b}"/></radialGradient>'
def glove(main,dark,light,cuff,stripe,skin='#E3AB80',shade='#B97F55'):
    """A fist in an open-fingered glove, knuckles towards you."""
    fingers=''.join(f'<rect x="{x}" y="{y}" width="66" height="128" rx="31" fill="{skin}" stroke="{shade}" stroke-width="9"/>' for x,y in ((122,150),(188,134),(254,138),(320,156)))
    return f'''{fingers}<path d="M118 262C116 212 150 190 190 184C236 176 286 178 330 188C372 198 394 222 392 266L384 330C380 356 362 372 336 372H174C148 372 130 356 126 330Z" fill="{main}"/>
<path d="M392 266L384 330C380 356 362 372 336 372H262C318 352 346 296 338 190C374 200 394 224 392 266Z" fill="{dark}"/>
<path d="M188 188V232M254 180V228M320 187V232" stroke="{dark}" stroke-width="10" stroke-linecap="round"/><path d="M142 250C144 226 156 214 172 208" stroke="{light}" stroke-width="13" stroke-linecap="round" fill="none"/>
<path d="M126 300C152 262 214 258 262 270C288 277 290 312 262 318C226 326 204 332 188 352" fill="{skin}" stroke="{shade}" stroke-width="9" stroke-linejoin="round"/><path d="M122 294C142 274 166 266 190 264L196 332C186 338 180 350 174 366C148 366 128 352 126 330Z" fill="{main}"/>
<rect x="160" y="366" width="192" height="66" rx="18" fill="{cuff}"/><path d="M160 399h192" stroke="{stripe}" stroke-width="15"/>'''
def svg(body,defs=""): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>{defs}</defs>{body}</svg>'
bg=lambda f:f'<rect width="512" height="512" fill="{f}"/>'
I={}
I['spade']=svg(bg('#0D0E12')+f'<path d="{SP}" fill="#E5433F"/>'+LACE.format(c='#fff'))
I['glove']=svg(bg('url(#b)')+glove('#E5433F','#A92521','#FF9A8F','#FFF6E8','#E5433F'),grad('b','#FFD98A','#F2A53A'))
# chip
seg=''.join(f'<path d="M256 256L{256+200*math.cos(math.radians(a-14)):.1f} {256+200*math.sin(math.radians(a-14)):.1f}A200 200 0 0 1 {256+200*math.cos(math.radians(a+14)):.1f} {256+200*math.sin(math.radians(a+14)):.1f}Z" fill="#fff"/>' for a in range(0,360,60))
I['chip']=svg(bg('url(#b)')+'<circle cx="256" cy="264" r="200" fill="#071F15"/><circle cx="256" cy="256" r="200" fill="#D8322E"/>'+seg+'<circle cx="256" cy="256" r="140" fill="#B3211E"/><circle cx="256" cy="256" r="126" fill="#FFF6E8"/>'+f'<g transform="translate(256 258) scale(.44) translate(-256 -254)"><path d="{SP}" fill="#16181F"/>{LACE.format(c="#FFF6E8")}</g>',rad('b','#1E8A5B','#0B4A30'))
# belt
I['belt']=svg(bg('url(#b)')+'<path d="M0 190Q256 120 512 190V330Q256 400 0 330Z" fill="#15161B"/><path d="M0 206Q256 136 512 206M0 314Q256 384 512 314" stroke="#F0C552" stroke-width="6" fill="none" stroke-dasharray="16 12"/><circle cx="256" cy="256" r="150" fill="#8A5F0E"/><circle cx="256" cy="256" r="140" fill="url(#g)"/><circle cx="256" cy="256" r="112" fill="none" stroke="#8A5F0E" stroke-width="8"/><path d="M180 306L166 206l54 38 36-66 36 66 54-38-14 100Z" fill="#8A5F0E"/><path d="M184 328h144" stroke="#8A5F0E" stroke-width="16" stroke-linecap="round"/><circle cx="256" cy="276" r="15" fill="#E5433F"/>',grad('b','#B62A2E','#6B1015')+grad('g','#FFE9A0','#E0A52E',1,1))
# corners
I['corners']=svg('<path d="M0 0H512L0 512Z" fill="#E0403C"/><path d="M512 0V512H0Z" fill="#2F6BE0"/><path d="M512 0L0 512" stroke="#fff" stroke-width="14"/>'+f'<path d="{SP}" fill="#fff" transform="translate(256 256) scale(.86) translate(-256 -254)"/><path d="M178 262h156M178 296h156" stroke="#16181F" stroke-width="14" stroke-linecap="round"/>')
# bell
I['bell']=svg(bg('url(#b)')+'<rect x="238" y="72" width="36" height="52" rx="14" fill="#8A93A8"/><circle cx="256" cy="262" r="156" fill="#8A5F0E"/><circle cx="256" cy="254" r="156" fill="url(#g)"/><circle cx="256" cy="254" r="108" fill="none" stroke="#B57E1B" stroke-width="10"/><path d="M150 214C162 168 196 138 236 130" stroke="#FFF7D6" stroke-width="16" stroke-linecap="round" fill="none"/><circle cx="256" cy="254" r="34" fill="#6E4A08"/><circle cx="256" cy="250" r="26" fill="#C9CFDC"/><path d="M262 256L372 372" stroke="#3A4258" stroke-width="22" stroke-linecap="round"/><circle cx="376" cy="376" r="34" fill="#E5433F"/>',grad('b','#24365F','#0C1430')+grad('g','#FFE08A','#D9992A',1,1))
# aces
suit=f'<path d="{SP}" fill="#16181F"/>'
heart='M256 420C120 330 84 262 84 200C84 142 126 104 174 104C212 104 240 124 256 154C272 124 300 104 338 104C386 104 428 142 428 200C428 262 392 330 256 420Z'
def card(r,x,y,mark): return f'<g transform="translate({x} {y}) rotate({r})"><rect x="-92" y="-134" width="184" height="268" rx="24" fill="#000" fill-opacity=".2" transform="translate(6 10)"/><rect x="-92" y="-134" width="184" height="268" rx="24" fill="#FFFDF7"/>{mark}</g>'
A='<path d="M-72 -58L-52 -116L-32 -58M-65 -76H-39" stroke="{c}" stroke-width="13" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
I['aces']=svg(bg('url(#b)')+'<g transform="translate(256 256) scale(.92) translate(-256 -256)">'+card(-20,168,272,A.format(c='#16181F')+f'<g transform="translate(-22 40) scale(.29) translate(-256 -254)">{suit}</g>')+card(13,330,258,A.format(c='#D8322E')+f'<g transform="translate(6 34) scale(.3) translate(-256 -262)"><path d="{heart}" fill="#D8322E"/></g>')+'</g>',rad('b','#7A2BD6','#33106B'))
# heart
I['heart']=svg(bg('url(#b)')+f'<g transform="translate(256 262) scale(.98) translate(-256 -262)"><path d="{heart}" fill="#F0384A"/><path d="M428 200C428 262 392 330 256 420C240 409 225 399 212 389C330 330 380 250 376 112C408 128 428 160 428 200Z" fill="#B91F36"/><path d="M126 190C130 164 148 148 172 146" stroke="#FFB3B8" stroke-width="18" stroke-linecap="round" fill="none"/><path d="M96 262H186L214 206L252 326L286 236L302 262H416" stroke="#fff" stroke-width="20" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>',grad('b','#1E2432','#0A0C12'))
# contender
I['contender']=svg(bg('url(#b)')+'<path d="M96 512C100 428 170 392 256 392C342 392 412 428 416 512Z" fill="#D8322E"/><path d="M206 350H306V404C306 430 206 430 206 404Z" fill="#C98F68"/><path d="M118 232C118 130 176 82 256 82C336 82 394 130 394 232C394 326 338 384 256 384C174 384 118 326 118 232Z" fill="#2F6BE0"/><path d="M118 232C118 130 176 82 256 82C264 82 272 82.500 280 83.500C200 96 160 150 160 236C160 310 190 356 232 382C162 372 118 318 118 232Z" fill="#1E4BAA"/><path d="M168 236C168 186 200 168 256 168C312 168 344 186 344 236C344 306 312 350 256 350C200 350 168 306 168 236Z" fill="#E3AB80"/><path d="M188 210L238 222M324 210L274 222" stroke="#3A2418" stroke-width="15" stroke-linecap="round"/><circle cx="216" cy="248" r="12" fill="#1A1210"/><ellipse cx="298" cy="250" rx="28" ry="19" fill="#8A4F78"/><path d="M280 252H316" stroke="#1A1210" stroke-width="9" stroke-linecap="round"/><path d="M256 246V282H244" stroke="#B57A52" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M220 314C244 324 270 322 292 306" stroke="#7A2F28" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M160 196C156 158 172 132 200 126C236 118 276 118 312 126C340 132 356 158 352 196C326 172 290 166 256 166C222 166 186 172 160 196Z" fill="#6C9BFF"/><path d="M256 122V165" stroke="#2F6BE0" stroke-width="9"/><path d="M134 214C130 250 136 290 154 318C168 312 172 296 168 280C160 258 158 238 160 214C152 206 142 206 134 214ZM378 214C382 250 376 290 358 318C344 312 340 296 344 280C352 258 354 238 352 214C360 206 370 206 378 214Z" fill="#6C9BFF"/><path d="M206 352C236 368 276 368 306 352" stroke="#16181F" stroke-width="15" stroke-linecap="round" fill="none"/>',grad('b','#FFC65C','#F0862F'))
# neon
def neon(p,c,l): return ''.join(f'<path d="{p}" fill="none" stroke="{c}" stroke-width="{w}" opacity="{o}" stroke-linejoin="round" stroke-linecap="round"/>' for w,o in ((54,.10),(38,.16),(26,.28)))+f'<path d="{p}" fill="none" stroke="{l}" stroke-width="11" stroke-linejoin="round" stroke-linecap="round"/>'
I['neon']=svg(bg('url(#b)')+'<g transform="translate(256 256) scale(.94) translate(-256 -254)">'+neon(SP,'#FF2E9A','#FFC2E2')+neon('M176 262h160M176 302h160','#1FE0FF','#D2FAFF')+'</g>',rad('b','#2A1148','#0B0416'))
# poster
rays=''.join(f'<path d="M256 256L{256+520*math.cos(math.radians(a)):.0f} {256+520*math.sin(math.radians(a)):.0f}L{256+520*math.cos(math.radians(a+11.25)):.0f} {256+520*math.sin(math.radians(a+11.25)):.0f}Z" fill="#D9482F"/>' for a in [i*22.5 for i in range(16)])
I['poster']=svg(bg('#F4E3BE')+rays+'<circle cx="256" cy="256" r="178" fill="#F4E3BE"/><circle cx="256" cy="256" r="164" fill="none" stroke="#1F3A4D" stroke-width="8"/><g transform="translate(262 254) scale(.68) translate(-256 -256)">'+glove('#1F3A4D','#12242F','#6F93A8','#D9482F','#F4E3BE')+'</g>')

# Poker and MMA in one picture.
def at(x, y, k, body, r=0, cx=256, cy=256, flip=False): return f'<g transform="translate({x} {y}) rotate({r}) scale({-k if flip else k} {k}) translate({-cx} {-cy})">{body}</g>'
RED = ('#E5433F', '#A92521', '#FF9A8F', '#FFF6E8', '#E5433F')
REDCUFF = ('#E5433F', '#A92521', '#FF9A8F', '#A92521', '#FFF6E8') # for white backgrounds
BLUE = ('#2F6BE0', '#1E4BAA', '#8FB4FF', '#FFF6E8', '#2F6BE0')
spade = lambda c: f'<path d="{SP}" fill="{c}"/>'
def pip(x, y, k, c, p=None): return at(x, y, k, f'<path d="{p or SP}" fill="{c}"/>', cy=254 if not p else 262)
def paper(w, h, r=26): return f'<rect x="{-w/2+7}" y="{-h/2+11}" width="{w}" height="{h}" rx="{r}" fill="#000" fill-opacity=".27"/><rect x="{-w/2}" y="{-h/2}" width="{w}" height="{h}" rx="{r}" fill="#FFFDF7"/>'
def put(x, y, r, body, k=1): return f'<g transform="translate({x} {y}) rotate({r}) scale({k})">{body}</g>'

# a glove holding a fan of cards
fan = ''.join(put(256, 330, r, put(0, -136, 0, paper(118, 178, 18) + pip(0, -40, .2, c, p))) for r, c, p in ((-38, '#16181F', None), (0, '#D8322E', heart), (38, '#16181F', None)))
I['hand'] = svg(bg('url(#b)') + fan + at(262, 344, .58, glove(*RED)), rad('b', '#1E8A5B', '#0B4A30'))
# a playing card whose suit is a glove
corner = A.format(c='#D8322E')
I['card'] = svg(bg('url(#b)') + put(256, 256, -6, paper(268, 372, 34) + put(-16, -38, 0, corner, 1.15) + put(16, 38, 180, corner, 1.15) + at(4, 4, .56, glove(*REDCUFF))), grad('b', '#3568D4', '#152C6B'))
# a glove with a spade on it
I['ace'] = svg(bg('url(#b)') + at(262, 258, 1.02, glove('#23262F', '#12141A', '#7C8496', '#F0C552', '#23262F')) + pip(290, 196, .32, '#F0C552'), grad('b', '#F0514B', '#9C1D1A'))
# a chip with a glove in the middle
I['stack'] = svg(bg('url(#b)') + '<circle cx="256" cy="266" r="200" fill="#000" fill-opacity=".33"/><circle cx="256" cy="256" r="200" fill="#1C2130"/>' + seg.replace('#fff', '#F0C552') + '<circle cx="256" cy="256" r="146" fill="#0E111A"/><circle cx="256" cy="256" r="132" fill="#FFF6E8"/>' + at(261, 256, .57, glove(*REDCUFF)), grad('b', '#F0514B', '#8E1A1A'))
# the ring from above, with card table felt
ropes = ''.join(f'<rect x="{a}" y="{a}" width="{512-2*a}" height="{512-2*a}" rx="14" fill="none" stroke="{c}" stroke-width="9"/>' for a, c in ((84, '#E5433F'), (104, '#FFFFFF'), (124, '#4C86F5')))
posts = ''.join(f'<rect x="{x-27}" y="{y-27}" width="54" height="54" rx="14" fill="{c}"/>' for x, y, c in ((104, 104, '#FFF'), (408, 104, '#E5433F'), (104, 408, '#2F6BE0'), (408, 408, '#FFF')))
I['ring'] = svg(bg('#11141C') + '<rect x="76" y="76" width="360" height="360" rx="18" fill="url(#b)"/>' + ropes + posts + '<circle cx="256" cy="256" r="100" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="6"/>' + pip(256, 258, .36, '#FFF6E8'), rad('b', '#25A06B', '#0F5E3D'))
# a champion's belt with a spade on the plate
gem = ''.join(f'<path d="M{x} 226l24 30-24 30-24-30Z" fill="{c}" stroke="#8A5F0E" stroke-width="6"/>' for x, c in ((58, '#E5433F'), (454, '#2F6BE0')))
I['title'] = svg(bg('url(#b)') + '<path d="M0 186Q256 130 512 186V326Q256 382 0 326Z" fill="#14161C"/><path d="M0 200Q256 144 512 200M0 312Q256 368 512 312" stroke="#F0C552" stroke-width="7" fill="none"/>' + gem + '<path d="M256 84L330 118L406 152V300C406 366 330 404 256 432C182 404 106 366 106 300V152L182 118Z" fill="#8A5F0E"/><path d="M256 100L324 132L392 162V298C392 354 324 390 256 416C188 390 120 354 120 298V162L188 132Z" fill="url(#g)"/>' + pip(256, 262, .56, '#14161C') + at(256, 262, .56, LACE.format(c='#F0C552'), cy=254), grad('b', '#1FA06A', '#0A4B31') + grad('g', '#FFE9A0', '#E0A52E', 1, 1))
# a glove punching through a card
burst = 'M' + 'L'.join(f'{256+(r)*math.cos(math.radians(a)):.0f} {250+(r)*math.sin(math.radians(a)):.0f}' for a, r in ((i * 15, (166 if i % 4 == 0 else 150) if i % 2 == 0 else 112) for i in range(24))) + 'Z'
I['punch'] = svg(bg('url(#b)') + put(256, 256, 8, paper(316, 412, 34) + put(-62, -72, 0, A.format(c='#16181F'), 1.05) + put(62, 72, 180, A.format(c='#16181F'), 1.05)) + f'<path d="{burst}" fill="#FFC93C" stroke="#16181F" stroke-width="10" stroke-linejoin="round"/>' + at(262, 254, .58, glove(*RED), -14), grad('b', '#7A2BD6', '#33106B'))
# red and blue gloves meet over a chip
mini = at(256, 150, .36, '<circle cx="256" cy="256" r="200" fill="#16181F"/>' + seg + '<circle cx="256" cy="256" r="134" fill="#FFF6E8"/>') + pip(256, 151, .16, '#D8322E')
I['touch'] = svg('<path d="M0 0H256V512H0Z" fill="#5E1518"/><path d="M256 0H512V512H256Z" fill="#14285E"/>' + mini + at(164, 318, .6, glove(*RED), 0, flip=True) + at(348, 318, .6, glove(*BLUE)))
# a spade that puts its gloves up
face = '<path d="M186 208L236 226M326 208L276 226" stroke="#16181F" stroke-width="16" stroke-linecap="round"/><circle cx="216" cy="246" r="15" fill="#16181F"/><circle cx="296" cy="246" r="15" fill="#16181F"/><path d="M222 300Q256 284 290 300" stroke="#16181F" stroke-width="13" fill="none" stroke-linecap="round"/>'
I['fighter'] = svg(bg('url(#b)') + at(256, 238, .98, spade('#FFF6E8') + '<path d="M134 190Q256 150 378 190L392 218Q256 174 120 218Z" fill="#E5433F"/>' + face, cy=254) + at(128, 350, .42, glove(*RED), 0, flip=True) + at(384, 350, .42, glove(*RED)), grad('b', '#2FB6C9', '#0E5F78'))
# the king of the cage
crown = '<path d="M150 178L132 74L200 122L256 58L312 122L380 74L362 178Z" fill="#F0C552" stroke="#8A5F0E" stroke-width="10" stroke-linejoin="round"/><circle cx="256" cy="140" r="14" fill="#E5433F"/>'
king = '<path d="M158 170H354V268C354 340 310 376 256 376C202 376 158 340 158 268Z" fill="#E3AB80"/><path d="M158 252C176 282 210 288 256 276C302 288 336 282 354 252V286C354 360 306 400 256 412C206 400 158 360 158 286Z" fill="#6B3A1E"/><path d="M190 208L238 218M322 208L274 218" stroke="#3A2418" stroke-width="14" stroke-linecap="round"/><circle cx="216" cy="240" r="12" fill="#1A1210"/><ellipse cx="298" cy="240" rx="28" ry="18" fill="#8A4F78"/><path d="M280 242H316" stroke="#1A1210" stroke-width="9" stroke-linecap="round"/><path d="M226 316Q256 328 286 316" stroke="#E3AB80" stroke-width="11" fill="none" stroke-linecap="round"/>'
I['king'] = svg(bg('#FFFDF7') + '<rect x="40" y="40" width="432" height="432" rx="40" fill="none" stroke="#2F6BE0" stroke-width="8"/>' + at(256, 246, .92, king + crown, cy=236) + at(124, 382, .4, glove(*REDCUFF), 0, flip=True) + at(388, 382, .4, glove(*REDCUFF)) + pip(94, 98, .15, '#16181F') + pip(418, 98, .15, '#16181F'))

# the octagon from above, with a spade in the middle of the mat
def octo(r, extra): return '<polygon points="' + ' '.join(f'{256+r*math.cos(math.radians(22.5+45*i)):.1f},{256+r*math.sin(math.radians(22.5+45*i)):.1f}' for i in range(8)) + f'" {extra}/>'
posts8 = ''.join(f'<circle cx="{256+204*math.cos(math.radians(22.5+45*i)):.1f}" cy="{256+204*math.sin(math.radians(22.5+45*i)):.1f}" r="19" fill="{("#E5433F", "#FFF6E8")[i % 2]}"/>' for i in range(8))
I['octagon'] = svg(bg('#0D0E12') + octo(204, 'fill="#23262F" stroke="#8A93A8" stroke-width="10"') + octo(172, 'fill="url(#b)"') + posts8 + pip(256, 258, .56, '#E5433F'), rad('b', '#FFF9EC', '#D9CFB8'))
I['felt'] = svg(bg('#11141C') + octo(204, 'fill="#23262F" stroke="#F0C552" stroke-width="10"') + octo(172, 'fill="url(#b)"') + pip(256, 258, .56, '#FFF6E8'), rad('b', '#25A06B', '#0F5E3D'))
for gone in ('bell', 'contender', 'corners', 'ring'): I.pop(gone, None) # pictures of a boxing ring

def manifest(k, up, here):
    icons = [{'src': f'{here}{k}-{n}.png', 'sizes': f'{n}x{n}', 'type': 'image/png', 'purpose': p} for n in (192, 512) for p in ('any', 'maskable')]
    return json.dumps({'name': 'MMA-Poker', 'short_name': 'MMA-Poker', 'start_url': up, 'scope': up, 'display': 'standalone', 'orientation': 'portrait',
                       'background_color': '#07080A', 'theme_color': '#07080A', 'icons': icons}, indent=1) + '\n'

def png(job):
    k, n = job
    subprocess.run(['sips', '-s', 'format', 'png', out / f'{k}.svg', '--resampleWidth', str(n), '--out', out / f'{k}-{n}.png'], check=True, capture_output=True)

for k, v in I.items():
    (out / f'{k}.svg').write_text(v + '\n')
    (out / f'{k}.webmanifest').write_text(manifest(k, '../', ''))
(public / 'manifest.webmanifest').write_text(manifest('octagon', './', 'icons/'))
with ThreadPoolExecutor(6) as pool:
    list(pool.map(png, [(k, n) for k in I for n in (180, 192, 512)]))
print(len(I), 'icons')
