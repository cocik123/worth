// 화면, 자료, 그림을 폰에 저장해 두어 인터넷 없이도 바로 열리게 한다.
// N과 PICS는 build.js가 채운다. 손으로 고치지 않는다.
const N = "0f34fb97", V = "worth-" + N;
const PICS = ["01-cause-map.png","02-eps-per.png","03-rate.png","04-loss.png","05-dog.png","06-masters.png","07-egg.png","08-orderbook.png","09-chain.png","re01-bok.svg","re01-cap.svg","re01-index.svg","re01-loan.svg","re01-loop.svg","re01-map.svg","re01-rate.svg","re01-supply.svg","re02-2026.svg","re02-permit.svg","re02-time.svg","re03-growth.svg","re03-index.svg","re03-ratio.svg","re04-kb.svg","re04-mean.svg","re04-when.svg","re05-effect.svg","re05-pay.svg","re05-rate.svg","re06-cash.svg","re06-gates.svg","re06-income.svg","re07-m2.svg","re07-real.svg","re08-burden.svg","re08-quint.svg","re09-how.svg","re09-safe.svg","re09-share.svg","re10-drop.svg","re10-lever.svg","re10-pl.svg","re11-cheongna.svg","re11-steps.svg","re11-time.svg","re12-adjust.svg","re12-road.svg","re12-view.svg","re13-far.svg","re13-limit.svg","re13-resid.svg","re14-share.svg","re14-split.svg","re15-chain.svg","re15-hh.svg","re15-own.svg","re16-month.svg","re16-two.svg","re16-unsold.svg","re17-seoul.svg","re17-steps.svg","re18-cost.svg","re18-pay.svg","re18-price.svg","re19-cost.svg","re19-money.svg","re19-share.svg","re20-first.svg","re20-third.svg","re21-all.svg","re21-chain.svg","re21-daegu.svg","re22-acq.svg","re22-gain.svg","re22-life.svg","re23-permit.svg","re23-rate.svg","re23-suji.svg","re24-cap.svg","re24-dual.svg","re24-first.svg","re25-order.svg","re25-turn.svg","re25-vol.svg","re26-drop.svg","re26-long.svg","re26-two.svg","re27-fund.svg","re27-price.svg","re27-rate.svg","re28-down.svg","re28-loop.svg","re28-up.svg","re29-real.svg","re29-vac.svg","re29-yield.svg","re30-budget.svg","re30-order.svg","re30-stress.svg","s02-01-share.svg","s02-02-waterfall-fix.svg","s02-03-payoff-fix.svg","s02-04-register.svg","s03-01-eps.svg","s03-02-per.svg","s03-03-breakeven.svg","s03-04-forward.svg","s04-01-slices.svg","s04-02-split.svg","s04-03-ev.svg","s04-04-samsung.svg","s05-01-compound.svg","s05-02-discount-steps.svg","s05-03-bok-rate.svg","s05-04-rate-shock.svg","s05-05-value-by-period.svg","s06-01-priced-in.svg","s06-02-surprise.svg","s06-03-guidance.svg","s07-01-waterfall.svg","s07-02-leverage.svg","s07-03-margins.svg","s08-01-balance.svg","s08-02-cushion.svg","s08-03-clocks.svg","s08-04-buffer.svg","s09-01-timing.svg","s09-02-bridge.svg","s09-03-cash.svg","s09-04-dsme.svg","s10-01-roe-roic.svg","s10-02-leverage.svg","s10-03-ic.svg","s10-04-value.svg","s11-01-decay.svg","s11-02-value.svg","s11-03-network.svg","s11-04-sees.svg","s12-01-breakeven.svg","s12-02-dol.svg","s12-03-cascade.svg","s12-04-samsung.svg"];
// 저장본은 설치할 때 한꺼번에 받은 한 벌만 쓴다. 화면만 새것이고 자료는 옛것인 짝이 생기지 않게 하려는 것이다.
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icon-180.png", "./icon-192.png", "./icon-512.png", `./data.js?v=${N}`, ...PICS.map(f => "./img/" + f)];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" }))))); self.skipWaiting(); });
self.addEventListener("activate", e => {
  // 캐시는 주소(origin)를 함께 쓰는 다른 앱의 것도 보인다. 내 접두어만 지운다.
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("worth-") && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const q = e.request;
  if (q.method !== "GET" || new URL(q.url).origin !== location.origin) return;
  const saved = o => caches.open(V).then(c => c.match(q, o)), any = async () => (await saved({ ignoreSearch: true })) || Response.error();
  // 화면은 새것을 먼저 받아 보고, 1.5초 안에 안 오면 저장본을 쓴다. 나머지는 저장본이 있으면 바로 쓴다.
  if (q.mode === "navigate") {
    const late = new Promise(ok => setTimeout(async () => { const r = await saved({ ignoreSearch: true }); if (r) ok(r); }, 1500));
    e.respondWith(Promise.race([fetch(q, { cache: "no-cache" }), late]).catch(any));
  } else e.respondWith(saved().then(r => r || fetch(q, { cache: "no-cache" })).catch(any));
});
