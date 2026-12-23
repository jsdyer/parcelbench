"""Exercise two-box rates, saved forms, unknown dates, outlets and a project subpath."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json, os, shutil, tempfile, threading
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
with tempfile.TemporaryDirectory() as temp:
 shutil.copytree(ROOT/'dist',Path(temp)/'parcelbench')
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=temp));threading.Thread(target=server.serve_forever,daemon=True).start()
 try:
  with sync_playwright() as p:
   browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'));page=browser.new_page(viewport={'width':1200,'height':1000});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   def route(r):
    if '/rates?' in r.request.url:
     data={'quoteType':'counter','currency':'CAD','quotes':[{'code':'DOM.RP','name':'Regular Parcel','total':15,'base':12,'taxes':{'hst':2},'adjustments':[{'name':'Fuel','cost':1}],'options':[],'cubedWeight':2,'expectedDeliveryDate':None,'expectedTransitTime':None,'guaranteedDelivery':False}]}
    elif '/offices?' in r.request.url:data={'offices':[{'id':'123','name':'Test office <img>','location':'Counter','address':'Halifax, NS','coordinates':{'latitude':44.65,'longitude':-63.57},'distance':0.5,'hours':None},{'id':'456','name':'Second office','location':'Counter','address':'Halifax, NS','coordinates':None,'distance':1.2,'hours':None}]}
    elif 'id=456' in r.request.url:data={'hours':[]}
    else:data={'hours':[{'day':1,'times':['09:00','17:00']}]}
    r.fulfill(content_type='application/json',body=json.dumps({'fetched_at':'2026-11-25T12:00:00Z','data':data}),headers={'Access-Control-Allow-Origin':'*'})
   page.route('**/api/parcelbench/**',route);page.goto(f'http://127.0.0.1:{server.server_port}/parcelbench/');page.locator('#example').click();page.locator('#quote').click();page.locator('#quote-results').wait_for(state='visible');assert page.locator('.quote').count()==2;assert 'Delivery date not returned' in page.locator('#quotes').inner_text()
   page.locator('#heightB').fill('201')
   page.locator('#compare').uncheck()
   assert page.locator('#planner').evaluate('(form) => form.checkValidity()')
   page.locator('#compare').check()
   page.locator('#heightB').fill('10')
   page.locator('#save').click();page.reload();page.locator('#restore').click();assert page.locator('#origin').input_value()=='B3J 1S9';assert page.locator('#compare').is_checked();page.locator('#forget').click();assert page.locator('#restore').is_hidden()
   page.locator('#office-postal').fill('B3J1S9');page.locator('#find-offices').click();page.get_by_text('Test office <img>').wait_for();page.locator('.office').first.get_by_role('button',name='Load opening hours',exact=True).click();page.get_by_text('Sunday: 09:00–17:00',exact=False).wait_for();assert page.locator('img').count()==0
   second=page.locator('.office').nth(1);second.get_by_role('button',name='Load opening hours',exact=True).click();second.get_by_text('Opening hours are unavailable here.',exact=False).wait_for();assert second.get_by_role('link',name='Canada Post’s official finder').get_attribute('href')=='https://www.canadapost-postescanada.ca/cpc/en/tools/find-a-post-office.page'
   (ROOT/'browser-checks').mkdir(exist_ok=True);page.screenshot(path=str(ROOT/'browser-checks/desktop.png'),full_page=True);page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth <= innerWidth');page.screenshot(path=str(ROOT/'browser-checks/mobile.png'),full_page=True);assert not errors,errors
   page.goto(f'http://127.0.0.1:{server.server_port}/parcelbench/tracking/')
   page.set_viewport_size({'width':320,'height':800})
   before=page.evaluate('JSON.stringify(localStorage)')
   requests=[]
   page.on('request',lambda request:requests.append(request.url))
   for code, advice in [('1435','notice gives'),('1703','Wait for a scan'),('1701','was ready'),('other','official tracking')]:
    page.select_option('#scan',code)
    assert advice in page.inner_text('#scan-advice')
   assert page.evaluate('JSON.stringify(localStorage)')==before
   assert not any('tracking?' in url or 'canadapost' in url for url in requests)
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
   page.locator('#number').fill('bad')
   page.locator('#track button[type=submit]').click()
   assert 'direct Canada Post link' in page.locator('#notice').inner_text()
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
   page.locator('#area').select_option('international')
   assert 'support-dashboard' in page.locator('#alerts').get_attribute('href')
   page.locator('#number').fill('1234 5678 9012 3456')
   page.locator('#label').fill('My test parcel')
   page.locator('#save').click()
   page.reload()
   track=page.get_by_role('link',name='My test parcel · 1234567890123456')
   assert track.get_attribute('href').endswith('/1234567890123456')
   page.get_by_role('button',name='Remove My test parcel').click()
   page.get_by_text('No parcels saved.').wait_for()
   assert page.locator('#events').is_hidden()
   offline=browser.new_page(java_script_enabled=False)
   offline.goto(page.url)
   assert offline.locator('#track').is_hidden() and offline.locator('#direct').is_visible()
   offline.close()
   page.route('https://www.canadapost-postescanada.ca/track-reperage/**',lambda r:r.fulfill(body='official handoff'))
   page.locator('#number').fill('ab-123 456 789-ca')
   page.locator('#track button[type=submit]').click()
   page.wait_for_url('**/details/AB123456789CA')
   assert not errors,errors
   holiday=browser.new_page(viewport={'width':320,'height':800},timezone_id='America/Vancouver')
   holiday.clock.set_fixed_time('2026-12-05T03:00:00Z')
   calls=[]
   def holiday_quote(r):
    calls.append(r.request.url)
    base={'base':12,'taxes':{},'adjustments':[],'options':[],'cubedWeight':None,'expectedTransitTime':None,'guaranteedDelivery':False}
    rows=[dict(base,code=name,name=name,total=cost,expectedDeliveryDate=date)
          for name,cost,date in [('Early',35,'2026-12-23'),('Exact',25,'2026-12-24'),('Later',18,'2026-12-28'),('Unknown',15,None)]]
    if len(calls)==2: rows[-1]['total']=None
    r.fulfill(json={'fetched_at':'2026-12-05T03:00:00Z','data':{'quotes':rows}},headers={'Access-Control-Allow-Origin':'*'})
   holiday.route('**/api/parcelbench/rates?*',holiday_quote)
   url=f'http://127.0.0.1:{server.server_port}/parcelbench/'
   holiday.goto(url+'#christmas')
   holiday.locator('#example').click()
   assert holiday.locator('#mailingDate').input_value()=='2026-12-04'
   assert holiday.locator('#targetDate').input_value()=='2026-12-24'
   holiday.locator('#holiday-guide summary').click()
   assert 'December 2026' in holiday.locator('#send-by').inner_text()
   assert holiday.evaluate('document.documentElement.scrollWidth <= innerWidth')
   holiday.locator('#quote').click()
   first=holiday.locator('.arrival').first
   first.wait_for()
   assert 'Unknown: Cannot compare without both prices' in holiday.locator('#savings').inner_text()
   assert '2 of 4' in first.inner_text() and 'Exact' in first.inner_text() and '1 without a date' in first.inner_text()
   holiday.locator('#targetDate').fill('2026-12-23')
   assert '1 of 4' in first.inner_text() and 'Early' in first.inner_text()
   assert len(calls)==2 and all('target' not in url.lower() for url in calls)
   holiday.locator('#use-eve').click()
   assert '2 of 4' in first.inner_text()
   holiday.clock.set_fixed_time('2026-12-25T18:00:00Z')
   holiday.reload()
   holiday.locator('#example').click()
   assert holiday.locator('#targetDate').input_value()=='2027-12-24'
   assert not holiday.locator('#send-by table').count()
   assert 'no mailing dates for 2027' in holiday.locator('#send-by').text_content()
   holiday.clock.set_fixed_time('2027-07-12T18:00:00Z')
   holiday.goto(url+'?fresh')
   holiday.locator('#example').click()
   assert holiday.locator('#christmas').is_hidden()
   assert not holiday.locator('#targetDate').input_value()
   holiday.locator('.season-link a').click()
   holiday.locator('#use-eve:enabled').wait_for(state='attached')
   assert holiday.url==url+'christmas/'
   assert holiday.locator('#christmas').is_visible()
   assert holiday.locator('#targetDate').input_value()=='2027-12-24'
   holiday.clock.set_fixed_time('2026-12-05T06:30:00Z')
   holiday.goto(url+'christmas/')
   holiday.locator('#example').click()
   assert holiday.locator('#mailingDate').input_value()=='2026-12-05'
   assert 'Eastern' in holiday.locator('#date-note').inner_text()
   assert holiday.evaluate('document.documentElement.scrollWidth <= innerWidth')
   holiday.locator('#mailingDate').fill('2026-12-04')
   holiday.locator('#save').click()
   holiday.reload()
   holiday.locator('#restore').click()
   assert holiday.locator('#mailingDate').input_value()=='2026-12-04'
   def reject(r):
    r.fulfill(status=400,json={'error':{'code':'source_input','message':'Generic rejection'}},headers={'Access-Control-Allow-Origin':'*'})
   holiday.route('**/api/parcelbench/rates?*',reject)
   holiday.locator('#quote').click()
   holiday.wait_for_function("document.querySelector('#status').textContent.includes('could not quote')")
   holiday.locator('#suggest-date').click()
   assert holiday.locator('#mailingDate').input_value()=='2026-12-05'
   holiday.unroute('**/api/parcelbench/rates?*',reject)
   holiday.locator('#quote').click()
   holiday.locator('#quote-results').wait_for()
   assert 'mailingDate=2026-12-05' in calls[-1]
   holiday.clock.set_fixed_time('2026-12-26T18:00:00Z')
   holiday.goto(url)
   holiday.locator('#use-eve:enabled').wait_for(state='attached')
   assert holiday.locator('#christmas').is_hidden()
   holiday.goto(url+'#christmas')
   holiday.locator('#christmas').wait_for()
   assert holiday.locator('#targetDate').input_value()=='2027-12-24'
   assert not holiday.locator('#send-by table').count()
   assert 'no mailing dates for 2027' in holiday.locator('#send-by').text_content()
   from box_browser import check_box
   page.set_viewport_size({"width":320,"height":820})
   check_box(page,url)
   assert not errors,errors
   browser.close()
 finally:server.shutdown()
