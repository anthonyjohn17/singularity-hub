"""Build the knowledge catalog from an authorized offline public HTML export.

Run python scripts/knowledge-import.py /path/to/export.html [path/to/chromium]
Requires Python Playwright. Execute only on the reviewed export. Browser requests
other than the single offline document are blocked. No account state is loaded.
"""
import io
import base64
from PIL import Image
import json
import re
import sys
from pathlib import Path
from urllib.parse import urlencode, urlsplit
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / "data"
src = Path(sys.argv[1]).read_bytes()
root.mkdir(exist_ok=True)


def write(name, data):
    raw = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
    assert not re.search(r'javascript:|<script\b|\son\w+=', raw, re.I), name
    out = root / ('knowledge-' + name + '.json')
    out.write_text(raw + '\n', encoding='utf-8')
    print(out.name, len(raw), flush=True)


def graphic(raw, key):
    dest=root.parent/'public'/'knowledge'
    dest.mkdir(exist_ok=True,parents=True)
    canvas=Image.open(io.BytesIO(base64.b64decode(raw.split(',')[1])))
    canvas.save(dest/(key+'.webp'),'WEBP',lossless=True)
    return '/knowledge/'+key+'.webp'


def go(page, **fields):
    return '#' + page + '?' + urlencode(fields)


with sync_playwright() as pw:
    options = {"executable_path":sys.argv[2]} if len(sys.argv)>2 else {}
    browser = pw.chromium.launch(**options)
    p = browser.new_page(service_workers="block",viewport={"width":1440,"height":900})
    host = 'http://localhost/'
    p.route('**/*', lambda route: route.fulfill(body=src,content_type="text/html; charset=utf-8")
            if route.request.url == host else route.abort())
    p.goto(host+'#People')
    p.wait_for_selector('.folioPerson')
    site = urlsplit(p.evaluate("document.querySelector('link[rel=canonical]').href")).netloc
    title = p.evaluate("document.querySelector('meta[property=\"og:title\"]').content")

    def clean(value):
        if isinstance(value,str):
            value = re.sub(r'https?://(?:www\.)?'+re.escape(site)+r'/?', '', value, flags=re.I)
            value = re.sub(r'(?:[Tt]he )?'+re.escape(title.removeprefix('The ')), 'Singularity Hub', value, flags=re.I)
            value = re.sub(r'\bthe Archive\b','Singularity Hub',value)
            return value.replace('Archive label','Hub label').replace('Archive interpretation','Hub interpretation').replace('ARCHIVE EXPLANATION','HUB EXPLANATION').replace('Archive summaries','Hub summaries').replace('ARCHIVE ANALYSIS','HUB ANALYSIS')
        if isinstance(value,dict):
            return {k:clean(v) for k,v in value.items()}
        if isinstance(value,list):
            return [clean(v) for v in value]
        return value

    people = p.evaluate("""()=>[...document.querySelectorAll('.folioPerson')].map((el,i)=>{
      const {p, a, works, genres, role} = rankedPeople[i];
      const {views, replies, career, careerChecked, careerHighlights, careerEvidence} = a;
      return {name:p.name, id:p.id, role, genres, works, context:p.context, links:p.links,
        views,replies, career,careerChecked,careerHighlights,careerEvidence,
        compact: a.career?.length === 1 && a.career[0][4]==='recorded' && a.role?.[0]===p.context,
        display:el.querySelector('.folioName span').textContent,
        keywords:el.getAttribute('data-person53'),portrait:el.querySelector('img').getAttribute('src')};
    })""")
    portraits = {r['name']:r['portrait'] for r in people}
    write('portraits', portraits)
    write('people', clean(people))
    ideas = clean(p.evaluate("""()=>editorialEntries.filter(r=>r.kind==='Idea'&&!reviewLabels[r.id]?.post)
      .sort((a,b)=>b.date.localeCompare(a.date)).map(r=>({
        id:r.id, name:r.name, date:r.date, topic:r.topic, subject:ideaGroup(r), body:reviewLabels[r.id]?.summary||r.body,
        type:r.type, source:r.source, format: r.player?'Interview':r.format||'', post:iaIsPost(r),
        question:ideaPolls[r.id]||null
      }))"""))
    write('ideas',ideas)
    concepts=clean(p.evaluate("concepts"))
    discussions=clean(p.evaluate("""()=>topicOrder.map(i=>{
       const c=discussionPool[i], el=document.createElement('template');
       el.innerHTML=conversationPage(i);
       const root=el.content;
       return { id:i, subject:c[0], title:c[1], intro:root.querySelector('.argumentIntro').textContent,
         group:discussionGroup(i),label:discussionLabel(i),speakers:speakerNames(i),
         meta:root.querySelector('.argumentMeta').textContent,
         turns:[...root.querySelectorAll('.argumentList > li')].map(t=>{
             const data = k=>t.querySelector(k)?.textContent||'';
             return { id:Number(t.id.split('-')[1]), role:data('h2'), group:data('.sourceGroup'),
               topic:data('.stepTopic'),name:data('.stepAuthor'),body:data('.stepBody > p'),
               url:t.querySelector('.edRef')?.getAttribute('href')||'',source:data('.edRef'),
               note:data('.archiveNote p'),branch:t.className.trim(), href:t.querySelector('.stepAuthor')?.getAttribute('href')||'' }
         })};
    })"""))
    write('discussions',{'threads':discussions, **p.evaluate('({exchangeStart, legacyStart})')})
    search = []
    def include(title,body,href,kind,person):
        search.append(dict(title=title,body=body,href=href,kind=kind,image=portraits.get(person,'')))
    for r in people:
        include(r['name'],r['role']+' · '+r['display']+' · '+' · '.join(dict.fromkeys(c[0] for c in r.get('career') or [])),go('Person',person=r['name']),'Person',r['name'])
    for r in ideas:
        include(r['name']+' · '+r['topic'],r['body'],go('Ideas',entry=r['id']),'Idea',r['name'])
    for r in concepts:
        include(r['title'],r['name']+' · '+r['summary'],go('Idea',id=r['id']),'Signature idea',r['name'])
    for r in discussions:
        include(r['title'],', '.join(r['speakers'])+' · '+r['intro'],go('Conversation',id=r['id']),'Discussion',r['speakers'][0])
    write('search',clean(search))

    # Normalize cross-posts by sharing each record across all contributing authors.
    data = p.evaluate("""()=>{
      const rowSet={}, lists={}, reverse=new Map(Object.entries(publicRoutes).map(([k,v])=>[v,k]));
      for (const {name} of rankedPeople) {
        lists[name]=[];
        for (const row of editorialIndex(name)) {
          const {id, body, date, topic, kind, player, authors, source, tags, format, type, test, event} = row;
          const key = id;
          if (!rowSet[key]) {
            const href = reverse.get(row.href) || row.href;
            rowSet[key]={id, name:row.name, date, topic, body, kind, authors, href, source, tags, format, type, test, event,
                video:player?.id, seconds:player?.start||0, watch:row.watch,
                book:row.book?.id, move:event?moveEvidence(row):undefined,
                label:reviewLabels[id], postLabel:postLabel(row).replace(/<[^>]+>/g,''),
                forecast:row.forecast?.id??(tags.includes('Predictions')&&id.startsWith('/notes/')?Number(id.slice(7))-1:null),
                category:workType(row), linkable:!!publicRoutes['#Record?id='+row.id]};
          }
          lists[name].push(key);
        }
      }
      return {items: Object.values(rowSet), lists};
    }""")
    # Preserve only validated links in a client-side record.
    for item in data['items']:
        for k,v in list(item.items()):
            if not v and v != 0 and k not in ('body','topic','date','name','type','href'):
                del item[k]
        if not item.get('href','').startswith(('#','http://','https://')):
            item['href']=item.get('source') or go('Person', person=item['name'])
    write('records',clean(data))
    write('icons',p.evaluate("""()=>({
      marks:Object.fromEntries(Object.entries(marks).filter(([key,value])=>value.startsWith('<svg')&&!/script|href=/i.test(value))),
      networks: networkMarks
    })"""))
    # Approved canvas graphics only, never flattened screenshots of the UI.
    p.evaluate("location.hash='Ideas?view=signature'")
    p.wait_for_selector('.smallArt9 canvas')
    art=p.evaluate("""()=>[...document.querySelectorAll('.smallArt9 canvas')].map(c=>c.toDataURL())""")
    assert len(art)==len(concepts)
    write('art',{r['id']:graphic(raw,r['id']) for r,raw in zip(concepts,art)})
    details=clean(p.evaluate("""()=>Object.fromEntries(concepts.map(c=>{
       const template=document.createElement('template');
       template.innerHTML=ideaDetail(c);
       const root=template.content;
       const brief=buildBrief(c);
       const text = k=>root.querySelector(k)?.textContent||'';
       const action=root.querySelector('.primary10 .mainAction, .lede .mainAction');
       return [c.id, {
           brief, markdown:text('.tools7 pre'), blurb:text('.tools7 > p'),
           heading:text('.authorLine small'), byline:text('.primary10 small'),
           primary:action?.getAttribute('href'), label: action?.textContent,
           example:[...root.querySelectorAll('.explain10 p')].map(p=>p.textContent),
           lede:text('.intro9'), quotation:text('blockquote'), label2:text('.provenance'),
           features:[...root.querySelectorAll('.feature9')].map(el=>{
               const t=k=>el.querySelector(k)?.textContent||'';
               return {href:el.querySelector('a')?.getAttribute('href'), media:t('.still9 b'),name:t('.paper9 strong'),domain:t('.paper9 span'),date:t('.paper9 span:last-child'), title:t('h3'),meta:t('small'),summary:t('p'),actions:[...el.querySelectorAll('.row a')].map(a=>[a.textContent,a.getAttribute('href')])};
           }),
           followup:text('.wrap9 > .row a'),
       }];
    }))"""))
    write('details',details)
    p.evaluate("location.hash='Idea?id=five-layers'")
    p.wait_for_selector('#cake')
    stack=p.evaluate("""()=>({layers:strata,images:[-1,0,1,2,3,4].map(n=>{paintStack(n);return document.querySelector('#cake').toDataURL()})})""")
    stack['images']=[graphic(raw,'stack-'+str(i)) for i,raw in enumerate(stack['images'])]
    write('stack',clean(stack))
    write('concepts',concepts)
    write('companies',clean(p.evaluate("""()=>({
      publishers:publisherPool.map(row=>row.slice(0,4)),aliases:companyAliases,
      companies:[...companyIndex.keys()].sort()
    })""")))
    write('exchanges',clean(p.evaluate("""()=>threads.map((t,i)=>({
       ...t,id:i,posts:t.posts.map(post=>{
         const el=document.createElement('template');
         el.innerHTML=badge(post.name,post.date);
         return {...post,affiliation:el.content.querySelector('a')?.textContent||'',
                 evidence:el.content.querySelector('a')?.getAttribute('href')||''};
       })
    }))""")))
    write('gallery',clean(p.evaluate("""()=>names.map((name,i)=>{
      const template=document.createElement('template');
      template.innerHTML=gallery(name);
      const doc=template.content;
      return {name,org:doc.querySelector('.profile .firm')?.textContent||'',
         period:doc.querySelector('.profile small')?.textContent||'',
         bio:bios[i],stats:[...doc.querySelectorAll('.numbers > span')].map(s=>s.textContent),
         history:jobs[i],blocks:[...doc.querySelectorAll('.columns>.block:not(.recent,.signature)')].map(el=>({
           title:el.querySelector('strong')?.textContent||'',href:el.querySelector('a')?.getAttribute('href')||'',
           rows:[...el.querySelectorAll(':scope > a')].map(a=>[a.getAttribute('href'),a.textContent])
         }))};
    })""")))
    browser.close()
