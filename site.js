(function () {
  const params = new URLSearchParams(window.location.search);
  const urlLang = params.get('lang');
  const savedLang = localStorage.getItem('dod_lang');
  const initialLang = (urlLang === 'ar' || urlLang === 'en')
    ? urlLang
    : (savedLang === 'ar' ? 'ar' : 'en');

  const CURRENCIES = {
    EGP: { symbolEn: 'EGP', symbolAr: 'ج.م', rate: 50, defShip: 110, defOpp: 140 },
    SAR: { symbolEn: 'SAR', symbolAr: 'ر.س', rate: 3.75, defShip: 25, defOpp: 35 },
    USD: { symbolEn: '$', symbolAr: '$', rate: 1, defShip: 6, defOpp: 9 }
  };

  function applyLang(lang) {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    localStorage.setItem('dod_lang', lang);
    document.querySelectorAll('[data-lang-toggle]').forEach(function (btn) {
      btn.textContent = lang === 'ar' ? 'EN' : 'عربي';
    });
    if (window.updateFixerROI) window.updateFixerROI();
  }

  applyLang(initialLang);

  document.addEventListener('DOMContentLoaded', function () {
    applyLang(initialLang);

    document.querySelectorAll('[data-lang-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const next = document.documentElement.lang === 'ar' ? 'en' : 'ar';
        applyLang(next);
      });
    });

    const currencyEl = document.getElementById('roi-currency');
    const ordersEl = document.getElementById('roi-orders');
    const rateEl = document.getElementById('roi-rate');
    const shipEl = document.getElementById('roi-ship');
    const oppEl = document.getElementById('roi-opp');

    if (!currencyEl || !ordersEl) return;

    function fmt(num, code) {
      const isAr = document.documentElement.lang === 'ar';
      const c = CURRENCIES[code];
      const rounded = Math.round(num).toLocaleString('en-US');
      if (code === 'USD') return '$' + rounded;
      return rounded + ' ' + (isAr ? c.symbolAr : c.symbolEn);
    }

    window.updateFixerROI = function () {
      const code = currencyEl.value;
      const c = CURRENCIES[code];
      const orders = Math.max(0, Number(ordersEl.value) || 0);
      const badRate = Math.min(100, Math.max(0, Number(rateEl.value) || 0));
      const shipCost = Math.max(0, Number(shipEl.value) || 0);
      const oppCost = Math.max(0, Number(oppEl.value) || 0);

      const badOrders = Math.round(orders * (badRate / 100));
      const directLoss = badOrders * shipCost;
      const oppLoss = badOrders * oppCost;
      const totalLeak = directLoss + oppLoss;
      const isFreeTier = orders <= 50;
      const fixerCost = isFreeTier ? 0 : (4.99 * c.rate);
      const netSavings = Math.max(0, totalLeak - fixerCost);
      const isAr = document.documentElement.lang === 'ar';

      document.getElementById('out-bad-orders').textContent = badOrders;
      document.getElementById('out-direct-loss').textContent = fmt(directLoss, code);
      document.getElementById('out-opp-loss').textContent = fmt(oppLoss, code);
      document.getElementById('out-total-leak').textContent = fmt(totalLeak, code);
      document.getElementById('out-net-savings').textContent = fmt(netSavings, code);

      const costEl = document.getElementById('out-fixer-cost');
      const roiEl = document.getElementById('out-roi-multiple');
      const breakevenEl = document.getElementById('out-breakeven');

      if (isFreeTier) {
        costEl.textContent = isAr ? 'مجاني (أقل من 50 طلب)' : 'Free (up to 50 orders)';
        roiEl.textContent = totalLeak > 0 ? '∞' : '0x';
        breakevenEl.textContent = isAr
          ? 'باقتك المجانية تغطي متجرك بالكامل بتكلفة 0.'
          : 'Your store fits inside the Free tier at $0/mo.';
      } else {
        costEl.textContent = '$4.99 (' + fmt(fixerCost, code) + ')';
        const multiple = fixerCost > 0 ? (totalLeak / fixerCost) : 0;
        roiEl.textContent = multiple >= 1 ? Math.round(multiple) + 'x' : multiple.toFixed(1) + 'x';
        const singleBadCost = shipCost + oppCost;
        const ordersToBreakEven = singleBadCost > 0 ? Math.max(1, Math.ceil(fixerCost / singleBadCost)) : 1;
        breakevenEl.textContent = isAr
          ? 'يغطي التطبيق تكلفته بالكامل بمجرد منع ' + ordersToBreakEven + ' طلب فقط في الشهر.'
          : 'Pays for itself after catching just ' + ordersToBreakEven + ' bad order(s) per month.';
      }
    };

    currencyEl.addEventListener('change', function () {
      const c = CURRENCIES[currencyEl.value];
      shipEl.value = c.defShip;
      oppEl.value = c.defOpp;
      window.updateFixerROI();
    });

    [ordersEl, rateEl, shipEl, oppEl].forEach(function (el) {
      el.addEventListener('input', window.updateFixerROI);
    });

    window.updateFixerROI();
  });
})();
