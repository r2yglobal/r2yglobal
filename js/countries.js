/* Countries and phone codes for the client account. Names come from the browser, in the page's language. */
window.R2Y_COUNTRIES = (() => {
  const DIAL = Object.fromEntries('AF93 AL355 DZ213 AD376 AO244 AG1268 AR54 AM374 AW297 AU61 AT43 AZ994 BS1242 BH973 BD880 BB1246 BY375 BE32 BZ501 BJ229 BM1441 BT975 BO591 BA387 BW267 BR55 BN673 BG359 BF226 BI257 KH855 CM237 CA1 CV238 KY1345 CF236 TD235 CL56 CN86 CO57 KM269 CG242 CD243 CR506 CI225 HR385 CU53 CW599 CY357 CZ420 DK45 DJ253 DM1767 DO1 EC593 EG20 SV503 GQ240 ER291 EE372 SZ268 ET251 FO298 FJ679 FI358 FR33 GF594 PF689 GA241 GM220 GE995 DE49 GH233 GI350 GR30 GL299 GD1473 GP590 GU1671 GT502 GN224 GW245 GY592 HT509 HN504 HK852 HU36 IS354 IN91 ID62 IR98 IQ964 IE353 IL972 IT39 JM1876 JP81 JO962 KZ7 KE254 KI686 KW965 KG996 LA856 LV371 LB961 LS266 LR231 LY218 LI423 LT370 LU352 MO853 MG261 MW265 MY60 MV960 ML223 MT356 MQ596 MR222 MU230 YT262 MX52 MD373 MC377 MN976 ME382 MA212 MZ258 MM95 NA264 NP977 NL31 NC687 NZ64 NI505 NE227 NG234 KP850 MK389 NO47 OM968 PK92 PS970 PA507 PG675 PY595 PE51 PH63 PL48 PT351 PR1 QA974 RE262 RO40 RU7 RW250 KN1869 LC1758 VC1784 WS685 SM378 ST239 SA966 SN221 RS381 SC248 SL232 SG65 SK421 SI386 SB677 SO252 ZA27 KR82 SS211 ES34 LK94 SD249 SR597 SE46 CH41 SY963 TW886 TJ992 TZ255 TH66 TL670 TG228 TO676 TT1868 TN216 TR90 TM993 UG256 UA380 AE971 GB44 US1 UY598 UZ998 VU678 VE58 VN84 YE967 ZM260 ZW263'.split(' ').map((x) => [x.slice(0, 2), x.slice(2)]));
  const KEEP_ZERO = ['IT', 'SM', 'CI', 'CG', 'BJ']; // here the first 0 is part of the international number
  const names = (l) => { try { const n = new Intl.DisplayNames([l], { type: 'region' }); return (c) => n.of(c); } catch (_) { return (c) => c; } };
  const english = names('en');
  return {
    DIAL,
    // [{ code, name, value }] in alphabetical order. value is the English name, which is what we store
    list(lang) { const n = names(lang); return Object.keys(DIAL).map((code) => ({ code, name: n(code), value: english(code) })).sort((a, b) => a.name.localeCompare(b.name, lang)); },
    // "06 12 34 56 78" with MA becomes "+212 612345678"; a number typed with + or 00 is kept
    phone(code, typed) {
      const digits = typed.replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 1632).replace(/[^\d+]/g, '');
      if (/^(\+|00)/.test(digits)) return `+${digits.replace(/^(\+|00)/, '').replace(/\+/g, '')}`;
      const own = digits.replace(/\+/g, '');
      return `+${DIAL[code]} ${KEEP_ZERO.includes(code) ? own : own.replace(/^0/, '')}`;
    },
  };
})();
