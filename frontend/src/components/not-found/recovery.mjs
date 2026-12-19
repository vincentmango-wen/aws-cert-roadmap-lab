// Copy, artwork, and destinations are from the approved #503 mock.
// This fragment only accepts a locale key. Never pass viewer input as HTML.
export const recoveryCopy = Object.freeze({
 zh:{lang:'zh-Hant',label:'路徑中斷',title:'這條路找不到了',copy:'網址可能已更動，或頁面已移除。從學習路線圖出發，繼續探索 AWS。',next:'或直接前往學習資源',roadmap:'前往學習路線圖',terms:'術語集',questions:'模擬題',architectures:'架構圖',blog:'部落格',contact:'回報失效連結'},
 ja:{lang:'ja',label:'ルートが見つかりません',title:'ページが見つかりません',copy:'URL が変わったか、ページが削除された可能性があります。学習ロードマップから AWS の学習を続けましょう。',next:'学習コンテンツに直接進む',roadmap:'学習ロードマップへ',terms:'用語集',questions:'模擬問題',architectures:'構成図',blog:'ブログ',contact:'リンク切れを報告する'},
 en:{lang:'en',label:'Off the map',title:'Page not found',copy:'The URL may have changed, or the page may have been removed. Pick up your AWS studies from the learning roadmap.',next:'Or jump straight to a learning resource',roadmap:'Open the learning roadmap',terms:'Glossary',questions:'Practice questions',architectures:'Architecture diagrams',blog:'Blog',contact:'Report a broken link'}
});
const symbols = {terms:'<path d="M4 4h12a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3V4Zm0 12h15M8 8h6"/>',questions:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 9a3 3 0 1 1 4 3v1m0 3h.01"/>',architectures:'<rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4H6v4m6-4h6v4"/>',blog:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8m-8 4h8m-8 4h5"/>'};
const art = `<svg class="art" viewBox="0 0 540 320" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
<defs><linearGradient id="snow" x2=".35" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#fcfdff"/><stop offset="1" stop-color="#b5ddf7"/></linearGradient><radialGradient id="halo"><stop stop-color="#38bdf8" stop-opacity=".34"/><stop offset="1" stop-color="#38bdf8" stop-opacity="0"/></radialGradient><pattern id="grid" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M25 0H0v25" fill="none" stroke="#6ab6e4" stroke-opacity=".22"/></pattern></defs>
<rect x="19" y="20" width="503" height="270" rx="24" fill="url(#grid)" opacity=".68"/>
<ellipse cx="292" cy="158" rx="220" ry="149" fill="url(#halo)"/>
<path d="M52 238c64-31 91 37 159 22 58-14 93-56 156-48 57 8 79 23 124-2M57 257c54-19 104 42 168 20 44-15 86-43 125-42 55 1 87 30 121 17" fill="none" stroke="#4f94cb" stroke-opacity=".52" stroke-width="1.4" />
<path d="M62 205c67 46 88-49 152-7 73 47 89 62 143 27 46-30 79-25 108-60" fill="none" stroke="#7dd3fc" stroke-width="2" stroke-dasharray="6 9" stroke-linecap="round"/>
<g fill="#8bdcfc"><circle cx="87" cy="92" r="3"/><circle cx="158" cy="55" r="2"/><circle cx="456" cy="91" r="3"/><circle cx="418" cy="51" r="2"/><circle cx="133" cy="145" r="2"/></g>
<g fill="#0f2741" stroke="#7dd3fc" stroke-width="2"><circle cx="62" cy="205" r="7"/><path d="M464 130a14 14 0 0 0-14 14c0 10 14 23 14 23s14-13 14-23a14 14 0 0 0-14-14Z"/><circle cx="464" cy="144" r="3"/></g>
<ellipse cx="276" cy="248" rx="132" ry="17" fill="#061525" opacity=".55"/>

<!-- Backpack, visible behind cloud at the left -->
<g transform="rotate(-12 166 177)" stroke="#2a6e9e" stroke-width="3" stroke-linejoin="round">
<path d="M151 144v-9q0-8 10-8h12q10 0 10 8v7" fill="none" stroke="#95c1e3" stroke-width="5"/>
<path d="M133 152q0-16 16-16h27q17 0 17 17v48q0 14-14 14h-32q-14 0-14-14z" fill="#1976a9"/>
<path d="M132 157h62v8q-4 11-15 11h-30q-14 0-17-11z" fill="#8fc4e3"/>
<rect x="139" y="182" width="37" height="25" rx="7" fill="#2a6e9e" stroke="#8fc4e3"/>
<path d="M149 143v23m25-23v23" stroke="#e5f5ff" stroke-width="4" stroke-linecap="round"/>
</g>
<path d="m229 220-12 20m96-12 16 10" stroke="#95c1e3" stroke-width="8" stroke-linecap="round"/>
<!-- Cloud body and broad-brim explorer hat -->
<path d="M180 134c4-29 28-48 55-45 21-34 71-37 97-6 30-5 56 18 56 48 17 9 27 25 26 44-2 27-22 44-49 44H186c-28 0-51-18-51-44 0-25 20-44 45-41Z" fill="url(#snow)" stroke="#f0fbff" stroke-width="3"/>
<path d="M170 155q11-14 26-18m168-20q15 6 20 19" fill="none" stroke="white" stroke-width="5" opacity=".8" stroke-linecap="round"/>
<g transform="rotate(-9 274 91)" stroke="#2a6e9e" stroke-width="3.5" stroke-linejoin="round">
<path d="m220 90 14-32q5-17 22-17h37q19 0 24 17l10 32Z" fill="#8fc4e3"/>
<path d="M236 60q7-13 22-13h33" fill="none" stroke="#e5f5ff" stroke-width="4" stroke-linecap="round"/>
<path d="m223 78 4-10q46 12 96-2l4 15q-52 15-104-3Z" fill="#17334d"/>
<path d="M189 87q11-5 27-5 58 14 118-1 24-4 30 6 5 10-20 17-39 12-102 9-47-2-57-11-8-8 4-15Z" fill="#b5ddf7"/>
<path d="M200 96q67 18 147-5" fill="none" stroke="#f0fbff" stroke-width="3.3" stroke-linecap="round"/>
</g>
<!-- Raised slanted brows, wide eyes glancing at the map, open mouth and sweat -->
<g fill="none" stroke="#17334d" stroke-width="4" stroke-linecap="round">
<path d="M221 126q10-9 23-9m46-6q13 0 23 9"/>
</g>
<g fill="#fcfdff" stroke="#17334d" stroke-width="3">
<ellipse cx="239" cy="144" rx="15" ry="17" transform="rotate(-9 239 144)"/>
<ellipse cx="302" cy="138" rx="16" ry="19" transform="rotate(-9 302 138)"/>
</g>
<g fill="#17334d"><ellipse cx="245" cy="149" rx="6.5" ry="8"/><ellipse cx="299" cy="145" rx="6.5" ry="8"/></g>
<g fill="#fff"><circle cx="244" cy="146" r="2"/><circle cx="298" cy="142" r="2"/></g>
<path d="M260 159q5-11 12-11 7 0 11 11 2 7-5 8h-12q-8 0-6-8Z" fill="#17334d"/>
<path d="M266 163q6-5 12 0" fill="none" stroke="#e895ab" stroke-width="2.6" stroke-linecap="round"/>
<ellipse cx="212" cy="157" rx="8" ry="4" fill="#e895ab" opacity=".6"/>
<path d="M332 123q-3 6-5 11-4 9 3 12 8 3 11-4 2-5-9-19Zm11 20q-1 4-3 7-2 5 2 7 5 2 7-2 1-4-6-12Z" fill="#38bdf8" stroke="#f0fbff" stroke-width="1.5"/>
<!-- Creased route map, held awkwardly askew -->
<g transform="rotate(-8 274 198)" stroke-linejoin="round">
<path d="m213 174 36-10 49 12 38-15-8 63-37 13-48-13-36 12Z" fill="#e5f5ff" stroke="#2a6e9e" stroke-width="3"/>
<path d="m249 165-6 59m55-48-7 61" stroke="#8fc4e3" stroke-width="2.5"/>
<path d="m221 218 29-23 27 12 33-24" fill="none" stroke="#1976a9" stroke-width="2.5" stroke-dasharray="4 4"/>
<path d="m310 178 8 8m1-9-9 10" stroke="#b65450" stroke-width="3" stroke-linecap="round"/>
</g>
<path d="M186 204q15-17 30-9m115-22q10-14 24-7" fill="none" stroke="#f7fcff" stroke-width="10" stroke-linecap="round"/>
<!-- Compass clipped to the right of the body -->
<g transform="rotate(12 372 205)" stroke="#2a6e9e" stroke-width="3">
<path d="M361 174q13 5 12 13" fill="none" stroke-linecap="round"/>
<circle cx="372" cy="186" r="5" fill="#b5ddf7"/>
<circle cx="372" cy="205" r="17" fill="#8fc4e3"/>
<circle cx="372" cy="205" r="12" fill="#e5f5ff" stroke-width="1.5"/>
<path d="m378 197-4 10-8 6 4-10z" fill="#1976a9" stroke="none"/>
<path d="m378 197-4 10-4-4z" fill="#b65450" stroke="none"/>
</g>
<path d="m397 113 6-12m3 21 12-5m-74 123 11 5m-155-4-9 4" stroke="#a5e4ff" stroke-width="2.5" stroke-linecap="round"/>
</svg>`;
const secondary = ["terms", "questions", "architectures", "blog"];

export function recoveryDestinations(locale) {
  if (!Object.hasOwn(recoveryCopy, locale)) throw new RangeError("Unsupported 404 locale");
  const prefix = locale === "ja" ? "" : "/" + locale;
  return ["roadmap", ...secondary, "contact"].map((slug) => prefix + "/" + slug);
}

export function renderRecoveryPanel(locale) {
  const [roadmap, ...links] = recoveryDestinations(locale);
  const c = recoveryCopy[locale];
  const cards = secondary.map((key, i) =>
    `<a class="card" href="${links[i]}"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${symbols[key]}</svg><span class="label">${c[key]}</span><span aria-hidden="true">›</span></a>`).join("");
  return `<section class="nf503 plate" aria-labelledby="nf503-title">
<div class="hero">
<div><p class="kicker">404 · <span>${c.label}</span></p><h1 id="nf503-title">${c.title}</h1><p class="copy">${c.copy}</p>
<a class="cta" href="${roadmap}"><span>${c.roadmap}</span><span aria-hidden="true">→</span></a></div>
${art}
</div>
<section class="choices" aria-labelledby="nf503-next"><h2 id="nf503-next">${c.next}</h2><div class="links">${cards}</div></section>
<a class="report" href="${links.at(-1)}">${c.contact}</a>
</section>`;
}
