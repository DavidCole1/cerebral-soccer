"""Run from repo root with Playwright, Chromium and CAL_SDK pointing at the official embed.js file. All network traffic intercepted."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlsplit
import os
root=Path.cwd()
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM","/usr/bin/chromium"),args=["--no-sandbox"])
 for mode,width in [('off',320),('off',390),('off',768),('off',1440),('error',375),('timeout',390),('blocked',320),('contact',390),('revoke',768),('success',412),('deny',1024),('preview',1024)]:
  p=browser.new_page(viewport=dict(width=width,height=850))
  errors=[]; hits=[]
  p.on('pageerror',lambda err:errors.append(str(err)))
  host='preview.invalid' if mode=='preview' else '360soccertraining.com'
  def route(r):
   u=urlsplit(r.request.url); hits.append(u.hostname)
   if u.hostname=='formspree.io':
    return r.fulfill(status=503 if hits.count(u.hostname)==1 else 200,body='{}',content_type='application/json',headers={'Access-Control-Allow-Origin':'*'})
   if u.hostname=='app.cal.com' and u.path=='/embed/embed.js':
    if mode=="error": return r.abort()
    return r.fulfill(path=os.environ['CAL_SDK'],content_type='application/javascript')
   if u.hostname!=host or u.path.startswith('/_vercel/'): return r.fulfill(status=200,body='',content_type='text/html' if r.request.resource_type=='document' else 'text/javascript')
   f=root/({'/book':'book.html','/':'index.html'}.get(u.path,u.path.lstrip('/')))
   if not f.is_file():return r.fulfill(status=404)
   if f.name=='booking.js' and mode!='off':
    return r.fulfill(body=f.read_text().replace('eventPath = ""','eventPath = "fixture/test"'),content_type='application/javascript')
   r.fulfill(path=f)
  p.route('**/*',route)
  def events():
   return p.evaluate("Array.from(dataLayer).filter(x=>x[0]==='event').map(x=>x[1])")
  p.goto('https://'+host+'/book?email=private@example.org&utm_source=instagram')
  assert not events() and not p.locator('[data-choice]').count()
  p.click('text=Cookie preferences')
  p.click('[data-choice='+('no' if mode=='deny' else 'yes')+']')
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  assert p.locator('h1').count()==1
  for rate in ("$80 per session","$70 per session"): assert p.get_by_text(rate,exact=True).is_visible()
  assert p.locator(".nav-cta").evaluate("el=>getComputedStyle(el).color")=="rgb(0, 0, 0)" if width>960 else True
  assert 'app.cal.com' not in hits
  if mode=='contact':
   p.click('.help a:first-child')
   button=p.locator('#contact button[type=submit]')
   button.click()
   assert 'formspree.io' not in hits
   p.fill('#c-parent','Private Test')
   p.fill('#c-email','private@example.org')
   p.select_option('#c-interest',label='General question')
   p.fill('#c-msg','private sample')
   button.click()
   p.wait_for_selector('#contact .form-status.err')
   assert p.input_value('#c-msg')=='private sample' and 'generate_lead' not in events()
   button.click()
   p.wait_for_selector('#contact .form-status.ok')
   assert p.input_value('#c-msg')=='' and events().count('generate_lead')==1
   assert 'private' not in p.evaluate('JSON.stringify(dataLayer)')
  elif mode=='revoke':
   p.click('text=Cookie preferences')
   p.click('[data-choice=no]')
   prev=events()
   p.click('#show-times')
   assert events()==prev and p.evaluate("window['ga-disable-G-J25Z06EG90']")
  elif mode=='off':
   assert p.is_hidden('#show-times')
   if width==390:
    p.focus('.nav-toggle');p.keyboard.press('Enter'); assert p.is_visible('.nav-links')
    p.keyboard.press('Enter')
   p.click('.help a:first-child')
   assert p.locator('#contact form[data-dsl-form]').count()==1
   assert p.locator('a[href="/book"]').count()==3
   p.evaluate("document.querySelector('a[href=\"/book\"]').addEventListener('click',e=>e.preventDefault())")
   p.locator('a[href="/book"]').first.evaluate('a=>a.click()')
   assert events().count('book_sessions_click')==1
  else:
   if mode=='timeout': p.clock.install()
   p.click('#show-times')
   assert p.is_hidden(".session-photo")
   for rate in ("$80 per session","$70 per session"): assert p.get_by_text(rate,exact=True).is_visible()
   assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
   if mode=='timeout': p.clock.fast_forward(19000)
   if mode=='blocked':
    p.wait_for_selector('#calendar iframe',state='attached')
    p.evaluate("window.dispatchEvent(new CustomEvent('CAL::linkFailed',{detail:{data:{}}}))")
   if mode in ('error','timeout','blocked'):
    p.wait_for_selector('#calendar',state='hidden')
    assert events().count('booking_error')==1 and p.is_visible('#status a')
   else:
    p.wait_for_selector('#calendar iframe',state='attached',timeout=4000)
    assert 'private' not in p.locator('#calendar iframe').first.get_attribute('src')
    p.evaluate("""() => {
     function send(name,status) {window.dispatchEvent(new CustomEvent('CAL::'+name,{detail:{data:{status,uid:'private-id',email:'private@example.org'}}}))}
     send('bookerReady');send('bookerReady');send('bookingSuccessfulV2','ACCEPTED');send('bookingSuccessfulV2',{});send('bookingSuccessfulV2','PENDING');send('bookingSuccessfulV2','PENDING')
    }""")
    assert 'awaiting' in p.inner_text('#status')
    assert events()==([] if mode in ('deny','preview') else ['page_view','booking_page_view','booking_started','booking_widget_loaded','booking_requested']),events()
    assert 'private' not in p.evaluate('JSON.stringify(window.dataLayer)')
  assert not errors,errors
  print(mode,width,'passed',flush=True)
  p.close()
 browser.close()
