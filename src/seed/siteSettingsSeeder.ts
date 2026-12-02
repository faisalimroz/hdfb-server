import { SiteSettings } from '../models/SiteSettings';
import { ensureSeedAssets } from './seedAssets';

export async function seedSiteSettings(): Promise<void> {
  ensureSeedAssets();
  const existing = await SiteSettings.findOne({ singletonKey: 'SITE_SETTINGS' });
  if (existing) {
    return;
  }

  await SiteSettings.create({
    singletonKey: 'SITE_SETTINGS',
    youtubeVideoUrl: 'https://www.youtube.com/watch?v=LXb3EKWsInQ',
    popup: {
      isActive: true,
      title_en: 'Support Our 2026 Humanitarian Relief Appeal',
      title_bn: '২০২৬ সালের মানবিক সহায়তা কার্যক্রমে অংশ নিন',
      description_en:
        'Your contribution powers rural education, clean drinking water, climate resilience, and seasonal family relief across all 64 districts of Bangladesh.',
      description_bn:
        'আপনার অনুদান বাংলাদেশের ৬৪টি জেলায় গ্রামীণ শিক্ষা, বিশুদ্ধ পানি, জলবায়ু সুরক্ষা এবং মৌসুমি পারিবারিক সহায়তায় সরাসরি ব্যয় হয়।',
      imageUrl: '/uploads/seed/popup.svg',
      ctaText_en: 'Donate Now',
      ctaText_bn: 'এখনই দান করুন',
      ctaLink: '/donate',
    },
    footer: {
      about_en:
        'Human Development Forum Bangladesh (HDFB) is a registered non-profit humanitarian organization advancing education, climate resilience, healthcare, and dignified relief across Bangladesh.',
      about_bn:
        'হিউম্যান ডেভেলপমেন্ট ফোরাম বাংলাদেশ (HDFB) শিক্ষা, জলবায়ু সহনশীলতা, স্বাস্থ্যসেবা এবং মানবিক সহায়তায় নিবেদিত একটি অলাভজনক সংস্থা।',
      address_en: 'House 24, Road 11, Dhanmondi, Dhaka-1209, Bangladesh',
      address_bn: 'বাড়ি ২৪, রোড ১১, ধানমন্ডি, ঢাকা-১২০৯, বাংলাদেশ',
      email: 'info@hdfb.org',
      phone: '+880-1700-000000',
      copyright_en: '© 2026 Human Development Forum Bangladesh. All rights reserved.',
      copyright_bn: '© ২০২৬ হিউম্যান ডেভেলপমেন্ট ফোরাম বাংলাদেশ। সর্বস্বত্ব সংরক্ষিত।',
      socialLinks: [
        { platform: 'Facebook', url: 'https://facebook.com/hdfbangladesh', icon: 'facebook' },
        { platform: 'YouTube', url: 'https://youtube.com/@hdfbangladesh', icon: 'youtube' },
        { platform: 'LinkedIn', url: 'https://linkedin.com/company/hdfbangladesh', icon: 'linkedin' },
      ],
    },
    legalPages: {
      privacyPolicy_en:
        'Human Development Forum Bangladesh (HDFB) is committed to protecting the privacy of our donors, volunteers, and job applicants. Personal details collected during donation checkout or application submissions are encrypted and used strictly for receipt issuance, regulatory compliance, and program coordination. Donors may choose to remain anonymous on public receipts.',
      privacyPolicy_bn:
        'হিউম্যান ডেভেলপমেন্ট ফোরাম বাংলাদেশ (HDFB) আমাদের দাতা, স্বেচ্ছাসেবক এবং চাকরি প্রার্থীদের ব্যক্তিগত তথ্যের গোপনীয়তা রক্ষায় প্রতিশ্রুতিবদ্ধ। অনুদান প্রদান বা আবেদনের সময় সংগৃহীত তথ্য কেবল রশিদ প্রদান এবং কার্যক্রম সমন্বয়ের জন্য ব্যবহৃত হয়। দাতারা চাইলে জনসমক্ষে বেনামী থাকতে পারেন।',
      termsConditions_en:
        'All voluntary donations made through bKash, Nagad, Bangla QR, or SSLCommerz to Human Development Forum Bangladesh are allocated strictly toward humanitarian, educational, health, and climate resilience initiatives. Official PDF receipts are generated immediately upon gateway verification.',
      termsConditions_bn:
        'বিকাশ, নগদ, বাংলা কিউআর অথবা এসএসএলকমার্জ-এর মাধ্যমে হিউম্যান ডেভেলপমেন্ট ফোরাম বাংলাদেশে প্রদত্ত সকল অনুদান কেবল মানবিক, শিক্ষা, স্বাস্থ্য এবং জলবায়ু সুরক্ষা কার্যক্রমে ব্যয় করা হয়। পেমেন্ট যাচাইয়ের পর তাৎক্ষণিকভাবে আনুষ্ঠানিক পিডিএফ রশিদ প্রদান করা হয়।',
    },
  });
  console.log('[Seed] Created default SiteSettings');
}
