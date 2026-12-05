import type { APIRoute } from 'astro';
import { research, historyProject } from '../data/research';

const urls = [
  ['/works/shanghai-settlement-atlas/', 'monthly', '0.9'],
  ['/books/shanghai-municipal-council/', 'monthly', '0.9'],
  ['/', 'weekly', '1.0'],
  ['/works/', 'weekly', '0.9'],
  ['/works/pelican-in-motion/', 'monthly', '0.8'],
  ['/podcasts/don-quixote/', 'monthly', '0.8'],
  ['/films/sisyphus-two-versions/', 'monthly', '0.8'],
  ['/films/japan-sea-war/', 'monthly', '0.8'],
  ['/films/babylon-tower/', 'monthly', '0.8'],
  ['/films/single-bit-error/', 'monthly', '0.8'],
  ['/films/droplet/', 'monthly', '0.8'],
  ['/films/math-beauty-astra/', 'monthly', '0.8'],
  ['/films/electricity/', 'monthly', '0.8'],
  ['/research/', 'monthly', '0.8'],
  ['/research/shamanism-study/', 'monthly', '0.9'],
  ['/research/shamanism/research/read/', 'monthly', '0.7'],
  [historyProject.href, 'monthly', '0.9'],
  ['/fengxi/', 'monthly', '0.8'],
  ['/books/war-and-return/', 'monthly', '0.8'],
  ...research.map(report => [report.href, 'monthly', '0.8']),
  ['/notes/', 'weekly', '0.8'],
  ['/about/', 'yearly', '0.5'],
  ['/earth/', 'weekly', '0.9'],
  ['/games/', 'monthly', '0.8'],
  ['/cosmos/', 'monthly', '0.7'],
  ['/maps/', 'monthly', '0.6'],
  ['/maps/jilin-shipyards/', 'monthly', '0.8'],
  ['/maps/huanghe/', 'monthly', '0.7'],
  ['/mindverse/', 'monthly', '0.7'],
  ['/novels/', 'monthly', '0.6'],
  ['/clay/', 'monthly', '0.7'],
  ['/cad/', 'monthly', '0.7'],
  ['/dataism/', 'monthly', '0.7'],
  ['/fireworks/', 'monthly', '0.7'],
  ['/seaside-delivery/', 'monthly', '0.8'],
  ['/autumn-train/', 'monthly', '0.8'],
  ['/travel/', 'monthly', '0.7'],
  ['/travel/films/', 'monthly', '0.4'],
  ['/travel/glasgow/', 'monthly', '0.8'],
  ['/travel/cambridge/', 'monthly', '0.8'],
  ['/travel/york/', 'monthly', '0.8'],
  ['/travel/harbin/', 'monthly', '0.8'],
  ['/travel/edinburgh/', 'monthly', '0.8'],
  ['/travel/kyoto/', 'monthly', '0.8'],
  ['/travel/uk-roadbook/', 'monthly', '0.7'],
  ['/travel/xhs-card/', 'monthly', '0.7'],
  ['/games/fireworks-kaleidoscope.html', 'monthly', '0.7'],
  ['/games/retro-kaleidoscope/', 'monthly', '0.7'],
  ['/games/numsweeper.html', 'monthly', '0.6'],
  ['/games/pixel-breaker.html', 'monthly', '0.6'],
  ['/games/naoliceshi.html', 'monthly', '0.6'],
];

export const GET: APIRoute = () => {
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([path, changefreq, priority]) => `  <url><loc>https://shuzidiantang.com${path}</loc><changefreq>${changefreq}</changefreq><priority>${priority}</priority></url>`).join('\n')}
</urlset>
`;
  return new Response(body, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
