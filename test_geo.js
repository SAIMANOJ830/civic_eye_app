const puppeteer = require('puppeteer');
(async () => {
  const browser = await puppeteer.launch();
  const page = await browser.newPage();
  
  await page.goto('http://192.168.0.10:5173/login', {waitUntil: 'networkidle2'});
  
  const result = await page.evaluate(async () => {
    return new Promise((resolve) => {
      const isSecure = window.isSecureContext;
      const protocol = window.location.protocol;
      let permState = 'unknown';
      
      const finish = (code, msg) => {
        resolve({
          isSecure, protocol, permState, code, msg
        });
      };

      if (navigator.permissions && navigator.permissions.query) {
        navigator.permissions.query({name: 'geolocation'}).then(p => {
          permState = p.state;
          if (!navigator.geolocation) {
            finish(-1, 'navigator.geolocation is undefined');
          } else {
            navigator.geolocation.getCurrentPosition(
              pos => finish(0, 'Success'),
              err => finish(err.code, err.message),
              {timeout: 5000}
            );
          }
        }).catch(e => finish(-1, 'Permission query failed: ' + e.message));
      } else {
        finish(-1, 'navigator.permissions undefined');
      }
    });
  });
  
  console.log(JSON.stringify(result, null, 2));
  await browser.close();
})();
