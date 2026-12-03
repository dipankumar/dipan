# Re-import a newer WordPress export:  python3 scripts/wp-import.py export.xml .
# Needs beautifulsoup4 and PyYAML. It REPLACES src/content/, src/data/ and public/_redirects.
import sys,re,json,os,yaml,xml.etree.ElementTree as ET
from urllib.parse import unquote,urlparse
from bs4 import BeautifulSoup, Comment, NavigableString
ns={'wp':'http://wordpress.org/export/1.2/','content':'http://purl.org/rss/1.0/modules/content/','excerpt':'http://wordpress.org/export/1.2/excerpt/','dc':'http://purl.org/dc/elements/1.1/'}
xml,out=sys.argv[1],sys.argv[2]
ch=ET.parse(xml).getroot().find('channel')
items=ch.findall('item')
g=lambda it,k:it.findtext(k,'',ns) or ''
meta=lambda it:{g(m,'wp:meta_key'):g(m,'wp:meta_value') for m in it.findall('wp:postmeta',ns)}
rel=lambda u:re.sub(r'^https?://(www\.)?dipanrout\.com(?=/|$)','',u) or '/'
att={}; dims={}
for it in items:
    if g(it,'wp:post_type')=='attachment':
        m=meta(it); p=rel(g(it,'wp:attachment_url'))
        d=re.search(r's:5:"width";i:(\d+);s:6:"height";i:(\d+)',m.get('_wp_attachment_metadata',''))
        att[g(it,'wp:post_id')]=dict(path=p,alt=m.get('_wp_attachment_image_alt',''),dim=d and (int(d[1]),int(d[2])),link=rel(it.findtext('link')),parent=g(it,'wp:post_parent'))
        if d: dims[p]=(int(d[1]),int(d[2]))
published={rel(it.findtext('link')) for it in items if g(it,'wp:status')=='publish' and g(it,'wp:post_type') in('post','page')}
media=set(); report={'broken_internal':[], 'posts':0,'pages':0}; extra_attlinks={}
def clean(raw,slug):
    for m in re.finditer(r'"mediaLink":"((?:[^"\\]|\\.)*)"',raw):
        extra_attlinks[rel(m[1].replace('\\/','/'))]='/'+slug+'/'
    s=BeautifulSoup(raw,'html.parser')
    for c in s.find_all(string=lambda x:isinstance(x,Comment)): c.extract()
    tweet=False
    for f in s.select('figure.wp-block-embed'):
        url=(f.select_one('.wp-block-embed__wrapper') or f).get_text().strip()
        cap=f.find('figcaption'); cap=f'<figcaption>{cap.decode_contents()}</figcaption>' if cap else ''
        if 'twitter.com' in url or 'x.com' in url:
            tweet=True
            f.replace_with(BeautifulSoup(f'<figure class="wp-block-embed"><blockquote class="twitter-tweet"><p><a href="{url}">View this post on X</a></p></blockquote>{cap}</figure>','html.parser'))
    for f in s.find_all('font'):
        f.name='span'; col=f.attrs.pop('color',None)
        if col: f['style']=f'color:{col}'
    for i in s.find_all('iframe'):
        report['broken_internal'].append((slug,'iframe',i.get('src')))
        if 'dipanrout.com' in i.get('src',''):
            fig=i.find_parent('figure'); (fig or i).decompose()
    for t in s.find_all(True):
        for a in ('href','src','data'):
            v=t.get(a)
            if v and re.match(r'https?://(www\.)?dipanrout\.com',v): t[a]=rel(v)
        # links typed without a scheme resolve as relative paths
        v=t.get('href','')
        if re.match(r'[a-z0-9-]+\.base44\.app',v): t['href']='https://'+v
        for a in ('srcset','sizes','data-id','data-type','id'):
            if a in t.attrs and not (a=='id' and t.name!='a'): del t[a]
    for im in s.find_all('img'):
        src=im.get('src','')
        if src.startswith('/wp-content/'):
            media.add(src)
            if src in dims: im['width'],im['height']=map(str,dims[src])
            else:
                m=re.search(r'-(\d+)x(\d+)\.\w+$',src)
                if m: im['width'],im['height']=m[1],m[2]
        im['loading']='lazy'; im['decoding']='async'
        if not im.has_attr('alt'): im['alt']=''
    for t in s.find_all(['a','object']):
        v=t.get('href') or t.get('data') or ''
        if v.startswith('/wp-content/'): media.add(v)
        elif t.name=='a' and v.startswith('/') and v!='/':
            p=v.split('#')[0].split('?')[0]
            if not (p in published or p.startswith(('/category/','/tag/','/author/'))): report['broken_internal'].append((slug,'link',v))
    for p in s.find_all('p'):
        if not p.get_text().replace('\xa0','').strip() and not p.find(['img','br','a','iframe']): p.decompose()
    blocks=[]
    for n in s.contents:
        if isinstance(n,NavigableString):
            if n.strip(): blocks.append('<p>'+str(n.strip()).replace('&','&amp;').replace('<','&lt;')+'</p>')
            continue
        h=n.decode(formatter='minimal')
        # A blank line would end a Markdown HTML block, so only <pre> may keep line breaks.
        if n.name!='pre':
            parts=re.split(r'(<pre\b.*?</pre>)',h,flags=re.S)
            h=''.join(x.replace('\n','&#10;') if x.startswith('<pre') else re.sub(r'\s*\n\s*',' ',x) for x in parts)
        blocks.append(h)
    return '\n\n'.join(blocks)+'\n',tweet,s
def describe(s,title):
    txt=' '.join(' '.join(p.get_text(' ') for p in s.find_all(['p','li','pre'])).split())
    txt=re.sub(r' ([,.;:!?])',r'\1',txt)
    if not txt: return title
    if len(txt)<=155: return txt
    return txt[:155].rsplit(' ',1)[0].rstrip(' ,;:.–-')+'…'
cats={g(c,'wp:category_nicename'):g(c,'wp:cat_name') for c in ch.findall('wp:category',ns)}
tags={g(c,'wp:tag_slug'):g(c,'wp:tag_name') for c in ch.findall('wp:tag',ns)}
def nicename(login): return re.sub(r'[^a-z0-9_]+','-',login.lower().replace('@','').replace('.','-')).strip('-')
authors={}; ids={}
for d in ('blog','pages'):
    p=f'{out}/src/content/{d}'; os.makedirs(p,exist_ok=True)
    for f in os.listdir(p): os.remove(f'{p}/{f}')
for it in items:
    t,st=g(it,'wp:post_type'),g(it,'wp:status')
    if t not in('post','page') or st!='publish' or g(it,'wp:post_password'): continue
    slug=g(it,'wp:post_name'); title=it.findtext('title').strip(); link=rel(it.findtext('link'))
    if slug=='blog': ids[g(it,'wp:post_id')]=link; continue  # WordPress "posts page": src/pages/blog/ renders it
    assert link in ('/',f'/{slug}/'),(slug,link)
    ids[g(it,'wp:post_id')]=link
    body,tweet,s=clean(g(it,'content:encoded'),slug)
    iso=lambda k:g(it,k).replace(' ','T')+'Z'
    fm={'title':title,'description':g(it,'excerpt:encoded').strip()[:160] or describe(s,title),'pubDate':iso('wp:post_date')}
    if g(it,'wp:post_modified')[:10]>g(it,'wp:post_date')[:10]: fm['updatedDate']=iso('wp:post_modified')
    th=meta(it).get('_thumbnail_id')
    if th in att:
        a=att[th]; media.add(a['path'])
        fm['heroImage']=a['path']; fm['heroAlt']=a['alt'] or title
        if a['dim']: fm['heroWidth'],fm['heroHeight']=a['dim']
        stem=a['path'].rsplit('.',1)[0].replace('-scaled','')
        if any(i.get('src','').startswith(stem) for i in s.find_all('img')): fm['heroInBody']=True
    elif s.find('img'): fm['socialImage']=s.find('img')['src']
    if tweet: fm['hasTweet']=True
    if t=='post':
        fm['categories']=[c.get('nicename') for c in it.findall('category') if c.get('domain')=='category']
        fm['tags']=[c.get('nicename') for c in it.findall('category') if c.get('domain')=='post_tag']
        for c in it.findall('category'):
            if c.get('domain')=='post_tag': tags[c.get('nicename')]=c.text
        login=g(it,'dc:creator'); a=nicename(login) if '@' not in login else re.sub(r'[^a-z0-9_-]','',login.lower().replace('.','-'))
        fm['author']=a; authors[a]='Dipan Kumar Rout'
        report['posts']+=1
    else: report['pages']+=1
    fm['wpId']=int(g(it,'wp:post_id'))
    y=yaml.safe_dump(fm,allow_unicode=True,sort_keys=False,width=1000)
    open(f"{out}/src/content/{'blog' if t=='post' else 'pages'}/{slug}.md",'w').write(f'---\n{y}---\n\n{body}')
os.makedirs(f'{out}/src/data',exist_ok=True)
J=lambda n,v:open(f'{out}/src/data/{n}.json','w').write(json.dumps(v,indent=2,ensure_ascii=False)+'\n')
J('taxonomy',{'categories':cats,'tags':tags,'authors':authors})
J('media',sorted(media))
red=[]
for a in att.values():
    red.append((a['link'], ids.get(a['parent']) or a['path']))
for k,v in extra_attlinks.items():
    if k not in dict(red): red.append((k,v))
R=['# WordPress feeds','/feed/ /rss.xml 301','/feed /rss.xml 301','/comments/feed/ /rss.xml 301','/category/:slug/feed/ /rss.xml 301','/tag/:slug/feed/ /rss.xml 301','/author/:slug/feed/ /rss.xml 301','/:slug/feed/ /rss.xml 301','',
'# WordPress sitemaps','/wp-sitemap.xml /sitemap-index.xml 301','/sitemap.xml /sitemap-index.xml 301','/sitemap_index.xml /sitemap-index.xml 301','',
'# Front page and first page of archives','/about-me/ / 301','/about-me / 301','/blog/page/1/ /blog/ 301','/category/:slug/page/1/ /category/:slug/ 301','/tag/:slug/page/1/ /tag/:slug/ 301','',
'# Paths used by the old staging theme','/about / 301','/about/ / 301','/contact /contact-us/ 301','/contact/ /contact-us/ 301','',
'# Post embeds','/:slug/embed/ /:slug/ 301','',
'# WordPress attachment pages']
R+=[f'{a} {b} 301' for a,b in red]
os.makedirs(f'{out}/public',exist_ok=True)
open(f'{out}/public/_redirects','w').write('\n'.join(R)+'\n')
report['media']=len(media); report['authors']=authors; report['redirects']=sum(1 for l in R if l.endswith('301'))
print(json.dumps(report,indent=1)); print(cats,tags)
