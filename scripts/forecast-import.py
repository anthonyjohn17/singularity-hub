"""Extract structured forecast records from an authorized HTML export.

Run with Python Playwright and a trusted, self-contained export.
No network requests are made by the extraction browser.
"""
import sys
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

out = Path(__file__).resolve().parent.parent / 'data'
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=['--disable-dev-shm-usage'])
    page = browser.new_page()
    page.route('**/*',lambda r: r.fulfill(body=Path(sys.argv[1]).read_bytes(),content_type='text/html') if r.request.resource_type=='document' and r.request.url.startswith('https://intake.invalid/') else r.abort())
    page.goto('https://intake.invalid/#Forecasts')
    page.wait_for_selector('[data-card19]')
    rows = page.evaluate("""Array.from(document.querySelectorAll('[data-card19]'), card => {
        const id = card.dataset.card19
        const [name,date,publisher,source] = forecastRow(+id)
        const [claim, test] = claims11[id]
        const entry = profileForecasts.get(+id)
        const note = R[+id]
        const affiliation = card.querySelector('.dated')
        const sourceAnchor = card.querySelector('.original11 a')
        const status = card.querySelector('.status11')
        const details = status.querySelector('.readout10') || status
        const attr=(el,key)=>el?.getAttribute(key) || ''
        return {
            id,name,date,publisher,source,claim,test,
            body:entry?.body || note?.[5] || '',
            topics: note?.[6] || [entry?.topic].filter(Boolean),
            portrait:attr(card.querySelector('.miniFace'),'src'),
            profile:attr(card.querySelector('.authorLine a'),'href'),
            affiliation:affiliation?.textContent||'', affiliationUrl:attr(affiliation,'href'),
            sourceHref:attr(sourceAnchor,'href'), sourceLabel:sourceAnchor?.textContent || '',
            watch:entry?.player?.href || '',time:entry?.time || '',
            deadline:dates12[id] || '',
            dateNote:card.querySelector('.clock12 small,.noDate12')?.textContent||'',
            statusTitle:details.querySelector(':scope > b')?.textContent || '',
            status:details.querySelector(':scope > p')?.textContent || '',
            wrapped:details!==status,
            evidence:Array.from(details.querySelectorAll(':scope > a'),a=>({url:attr(a,'href'),label:a.textContent})),
            related:Array.from(status.querySelectorAll('.evidence12'),el=>({title:el.querySelector('b').textContent,body:el.querySelector('p').textContent,url:attr(el.querySelector('a'),'href'),label:el.querySelector('a').textContent}))
        }
    })""")
    brands=page.evaluate("""Object.fromEntries([...document.querySelectorAll('.dated .firm')].map(a=>[a.innerText||a.textContent,{klass:a.className,paths:Array.from(a.querySelectorAll('path')).map(p=>p.getAttribute('d'))}]))""")
    filters=page.evaluate("""Object.fromEntries([...document.querySelectorAll('.tracker19 select')].map(a=>[a.dataset.filter28,[...a.options].map(b=>b.value).slice(1)]))""")
    browser.close()

assert len(rows) and len(set(r['id'] for r in rows)) == len(rows)
for record in rows:
    for item in record['evidence'] + record['related']:
        # Internal anchor links must stay relative to the published app.
        if not item['url'].startswith(('https://', '#')) or 'intake.invalid' in item['url']:
            raise ValueError(f"Unsupported evidence link for forecast {record['id']}")
    for key in ('test', 'status', 'dateNote', 'body'):
        record[key]=record[key].replace('The Archive', 'Singularity Hub').replace('the Archive', 'Singularity Hub').replace('the archive','Singularity Hub').replace('The archive','Singularity Hub').replace('Archive test · ', '')
    # Match the catalog seed. An editorial readout marks a review, not a resolution.
    record['outcome'] = 'under_review' if record['statusTitle'] else 'pending'
    assert record['source'].startswith('https://')
for filename, data in [('forecasts',rows), ('forecasts-options',dict(filters=filters,brands=brands))]:
    (out/f'{filename}.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
