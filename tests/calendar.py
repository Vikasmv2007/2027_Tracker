import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as w:
    browser = w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for width in (1366, 375):
        p = browser.new_page(viewport={'width':width,'height':950},ignore_https_errors=True)
        p.set_default_timeout(5000)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.route('https://fonts.googleapis.com/**',lambda r:r.abort())
        p.goto(sys.argv[1])
        p.clock.set_fixed_time('2027-05-14T10:00:00Z')
        p.evaluate("""localStorage.setItem('mission2027',JSON.stringify({
            daily:{'2027-05-13':{2:true}},checks:{'java-0-0':true},
            notes:{'2027-05-12':'reflection'},logs:[{name:'old'}]}))""")
        p.evaluate("localStorage.setItem('mission2027-snow','off')")
        p.reload()
        assert not errors,errors
        assert p.locator('.square').count()==365
        def level(n):
            assert p.locator('.square[aria-current]').get_attribute('data-level')==str(n)
        level(0)
        dsa=p.locator('#p-home input[data-id="0"]')
        dsa.check()
        level(1)
        assert 'DSA practice' in p.inner_text('#dayInfo')
        assert '3 current streak' in p.inner_text('.numbers')
        dsa.uncheck()
        level(0)
        p.click('[data-page=java]')
        p.locator('#p-java input').nth(1).check()
        level(1)
        p.click('[data-page=notes]')
        p.fill('textarea','Today')
        p.click('#noteform button')
        level(2)
        p.evaluate("localStorage.setItem('mission2027-snow','off')")
        p.reload()
        p.click('#activityChip')
        level(2)
        assert p.evaluate('state.daily["2027-05-13"][2] && state.logs[0].name==="old" && state.checks["java-0-0"]')
        p.click('[data-key="2027-05-13"]')
        assert 'College' in p.inner_text('#dayInfo')
        p.click('#jumpToday')
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
        p.evaluate("""for(let i=1;i<=130;i++)if(i%4 && i%9) state.daily[dayAfter(today,-i)]=Object.fromEntries(Array.from({length:i%5+1},(_,j)=>[j,true]));render()""")
        p.locator('#activity').screenshot(path=f'/tmp/calendar{width}.png')
        assert not errors,errors
        print(width,'passed')
        p.close()
