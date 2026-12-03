import fs from 'fs';
import path from 'path';
import { loadEnv } from '../config/env';

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildBannerSvg(title: string, subtitle: string, accent: string, bg: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bg}" />
      <stop offset="100%" stop-color="${accent}" />
    </linearGradient>
  </defs>
  <rect width="1280" height="720" fill="url(#g)" />
  <circle cx="1080" cy="140" r="190" fill="#ffffff" fill-opacity="0.08" />
  <circle cx="180" cy="600" r="220" fill="#ffffff" fill-opacity="0.06" />
  <rect x="80" y="250" width="90" height="8" rx="4" fill="#ffffff" />
  <text x="80" y="330" font-family="Arial, sans-serif" font-size="48" font-weight="700" fill="#ffffff">${escapeXml(title)}</text>
  <text x="80" y="395" font-family="Arial, sans-serif" font-size="26" fill="#e2e8f0">${escapeXml(subtitle)}</text>
  <text x="80" y="650" font-family="Arial, sans-serif" font-size="20" font-weight="600" fill="#ffffff" fill-opacity="0.85">Human Development Forum Bangladesh (HDFB)</text>
</svg>`;
}

function buildPartnerLogoSvg(label: string, accent: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
  <rect width="400" height="400" rx="32" fill="#ffffff" />
  <rect x="24" y="24" width="352" height="352" rx="24" fill="#f8fbff" stroke="${accent}" stroke-width="6" />
  <circle cx="200" cy="155" r="56" fill="${accent}" fill-opacity="0.15" />
  <circle cx="200" cy="155" r="32" fill="${accent}" />
  <text x="200" y="268" text-anchor="middle" font-family="Arial, sans-serif" font-size="30" font-weight="700" fill="#0F294A">${escapeXml(label)}</text>
  <text x="200" y="305" text-anchor="middle" font-family="Arial, sans-serif" font-size="16" font-weight="600" fill="#64748b">OFFICIAL PARTNER</text>
</svg>`;
}

export function ensureSeedAssets(): void {
  const env = loadEnv();
  const seedDir = path.resolve(process.cwd(), env.UPLOAD_DIR, 'seed');
  if (!fs.existsSync(seedDir)) {
    fs.mkdirSync(seedDir, { recursive: true });
  }

  const assets: Record<string, string> = {
    'hero-1.svg': buildBannerSvg(
      'Education & Women Empowerment',
      'Building brighter futures across rural Bangladesh',
      '#3399ff',
      '#0F294A'
    ),
    'hero-2.svg': buildBannerSvg(
      'Climate Resilience & Green Action',
      'Protecting vulnerable coastal and riverine communities',
      '#0ea5e9',
      '#0F294A'
    ),
    'hero-3.svg': buildBannerSvg(
      'Health, Hygiene & Emergency Relief',
      'Delivering dignity and care when communities need it most',
      '#2563eb',
      '#091b33'
    ),
    'project-1.svg': buildBannerSvg('Rural Girls Scholarship', 'Completed Education Initiative', '#3399ff', '#1e3a8a'),
    'project-2.svg': buildBannerSvg('Winter Warmth Drive', '2,500+ Blankets Distributed', '#0284c7', '#0F294A'),
    'project-3.svg': buildBannerSvg('Clean Water & Hygiene', 'Safe Tube-Wells & Sanitation', '#0ea5e9', '#0f172a'),
    'project-4.svg': buildBannerSvg('Ramadan Upohar 2026', 'Upcoming Family Food Packs', '#3399ff', '#0F294A'),
    'project-5.svg': buildBannerSvg('Sundarbans Mangrove Drive', 'Upcoming Climate Adaptation', '#059669', '#0F294A'),
    'project-6.svg': buildBannerSvg('Community Book Libraries', 'Upcoming Youth Reading Hubs', '#2563eb', '#1e293b'),
    'story-1.svg': buildBannerSvg('Girls Returning to Classrooms', 'Field Blog • Rangpur', '#3399ff', '#0F294A'),
    'story-2.svg': buildBannerSvg('Youth Climate Volunteers', 'Field Blog • Khulna', '#0ea5e9', '#0F294A'),
    'story-3.svg': buildBannerSvg('15,000+ Lives Impacted', 'HDFB Milestone Report', '#1d4ed8', '#0F294A'),
    'story-4.svg': buildBannerSvg('64 Districts Outreach', 'Nationwide Volunteer Network', '#3399ff', '#173a66'),
    'story-5.svg': buildBannerSvg('National Daily Feature', 'Media & News Coverage', '#0284c7', '#0F294A'),
    'story-6.svg': buildBannerSvg('Television Relief Spotlight', 'Winter Campaign Coverage', '#2563eb', '#0F294A'),
    'story-7.svg': buildBannerSvg('Humanitarian Excellence Award', 'Global Recognition 2025', '#3399ff', '#091b33'),
    'story-8.svg': buildBannerSvg('South Asia Youth Impact Prize', 'Global Recognition 2026', '#0ea5e9', '#0F294A'),
    'partner-1.svg': buildPartnerLogoSvg('Dhaka Care', '#3399ff'),
    'partner-2.svg': buildPartnerLogoSvg('GreenDelta Aid', '#0ea5e9'),
    'partner-3.svg': buildPartnerLogoSvg('Shiksha Trust', '#2563eb'),
    'partner-4.svg': buildPartnerLogoSvg('Bengal Med', '#0284c7'),
    'partner-5.svg': buildPartnerLogoSvg('Hope Foundation', '#0F294A'),
    'partner-6.svg': buildPartnerLogoSvg('Unity Relief', '#0ea5e9'),
    'mou-1.svg': buildBannerSvg('MoU: Education Alliance', 'HDFB & Shiksha Trust', '#3399ff', '#0F294A'),
    'mou-2.svg': buildBannerSvg('MoU: Mobile Health Clinics', 'HDFB & Bengal Med', '#0284c7', '#0F294A'),
    'mou-3.svg': buildBannerSvg('MoU: Coastal Climate Fund', 'HDFB & GreenDelta Aid', '#0ea5e9', '#0F294A'),
    'gallery-1.svg': buildBannerSvg('Winter Blanket Distribution', 'Kurigram Field Camp', '#3399ff', '#0F294A'),
    'gallery-2.svg': buildBannerSvg('School Book Fair', 'Rajshahi Primary School', '#0ea5e9', '#0F294A'),
    'gallery-3.svg': buildBannerSvg('Women Tailoring Workshop', 'Sylhet Empowerment Center', '#2563eb', '#0F294A'),
    'gallery-4.svg': buildBannerSvg('Free Medical Checkup', 'Barishal River Island Camp', '#0284c7', '#0F294A'),
    'gallery-5.svg': buildBannerSvg('Sapling Plantation Drive', 'Satkhira Coastal Belt', '#059669', '#0F294A'),
    'gallery-6.svg': buildBannerSvg('Ramadan Food Pack Prep', 'Dhaka Volunteer Hub', '#3399ff', '#173a66'),
    'popup.svg': buildBannerSvg('Join Our Humanitarian Mission', 'Support Relief Across Bangladesh', '#3399ff', '#0F294A'),
  };

  for (const [filename, content] of Object.entries(assets)) {
    const filePath = path.join(seedDir, filename);
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, content, 'utf8');
    }
  }
}
