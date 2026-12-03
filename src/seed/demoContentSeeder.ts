import { Career } from '../models/Career';
import { Category } from '../models/Category';
import { GalleryPhoto } from '../models/GalleryPhoto';
import { HeroSlide } from '../models/HeroSlide';
import { ImpactStat } from '../models/ImpactStat';
import { MoU } from '../models/MoU';
import { Partner } from '../models/Partner';
import { ProjectInitiative } from '../models/ProjectInitiative';
import { Story } from '../models/Story';
import { ensureSeedAssets } from './seedAssets';

export async function seedDemoContent(): Promise<void> {
  ensureSeedAssets();

  // 1. Hero Slides (3 active bilingual slides)
  if ((await HeroSlide.countDocuments()) === 0) {
    await HeroSlide.insertMany([
      {
        title_en: 'Empowering Women & Children Through Education',
        title_bn: 'শিক্ষার মাধ্যমে নারী ও শিশুদের ক্ষমতায়ন',
        subtitle_en:
          'Creating pathways out of poverty with scholarships, digital literacy, and community learning hubs across Bangladesh.',
        subtitle_bn:
          'বৃত্তি, ডিজিটাল শিক্ষা এবং কমিউনিটি পাঠাগারের মাধ্যমে দারিদ্র্য বিমোচনে নতুন দিগন্ত উন্মোচন।',
        mediaType: 'image',
        mediaUrl: '/uploads/seed/hero-1.svg',
        order: 1,
        isActive: true,
      },
      {
        title_en: 'Building Climate-Resilient Communities',
        title_bn: 'জলবায়ু-সহনশীল সমাজ বিনির্মাণ',
        subtitle_en:
          'Planting coastal mangroves, supporting flood-affected families, and advancing sustainable livelihoods.',
        subtitle_bn:
          'উপকূলীয় বনায়ন, বন্যার্ত পরিবারকে সহায়তা এবং টেকসই জীবিকা নিশ্চিতকরণে আমাদের নিরলস প্রচেষ্টা।',
        mediaType: 'image',
        mediaUrl: '/uploads/seed/hero-2.svg',
        order: 2,
        isActive: true,
      },
      {
        title_en: 'Health, Hygiene & Urgent Humanitarian Relief',
        title_bn: 'স্বাস্থ্য, পরিচ্ছন্নতা ও জরুরি মানবিক সহায়তা',
        subtitle_en:
          'Delivering primary medical camps, clean drinking water, winter warmth, and Ramadan food packs with dignity.',
        subtitle_bn:
          'প্রাথমিক চিকিৎসা ক্যাম্প, বিশুদ্ধ পানীয় জল, শীতবস্ত্র ও রমজানের খাদ্য সহায়তা পৌঁছে দেওয়া।',
        mediaType: 'image',
        mediaUrl: '/uploads/seed/hero-3.svg',
        order: 3,
        isActive: true,
      },
    ]);
    console.log('[Seed] Created 3 HeroSlides');
  }

  // 2. Impact Stats (4 dynamic counters)
  if ((await ImpactStat.countDocuments()) === 0) {
    await ImpactStat.insertMany([
      {
        label_en: 'Donors',
        label_bn: 'নিয়মিত দাতা',
        value: '2000+',
        icon: 'users',
        order: 1,
      },
      {
        label_en: 'Partners',
        label_bn: 'সহযোগী সংস্থা',
        value: '10+',
        icon: 'partners',
        order: 2,
      },
      {
        label_en: 'Lives Impacted',
        label_bn: 'উপকৃত মানুষ',
        value: '15,000+',
        icon: 'sparkles',
        order: 3,
      },
      {
        label_en: 'Districts Reached',
        label_bn: 'জেলায় কার্যক্রম',
        value: '64',
        icon: 'globe',
        order: 4,
      },
    ]);
    console.log('[Seed] Created 4 ImpactStats');
  }

  // 3. Projects / Initiatives (3 Previous + 3 Upcoming)
  if ((await ProjectInitiative.countDocuments()) === 0) {
    const categories = await Category.find().lean();
    const bySlug = new Map(categories.map((c) => [c.slug, c._id]));
    const fallbackId = categories[0]?._id;

    if (fallbackId) {
      await ProjectInitiative.insertMany([
        {
          title_en: 'Rural Girls Scholarship & Digital Literacy Program',
          title_bn: 'গ্রামীণ মেয়েদের শিক্ষা বৃত্তি ও ডিজিটাল সাক্ষরতা কর্মসূচি',
          slug: 'rural-girls-scholarship-program',
          summary_en:
            'Provided full annual tuition support, school bags, and computer literacy workshops for 450 adolescent girls in northern Bangladesh.',
          summary_bn:
            'উত্তরবঙ্গের ৪৫০ জন কিশোরী শিক্ষার্থীর জন্য বার্ষিক শিক্ষা বৃত্তি, স্কুল ব্যাগ এবং কম্পিউটার প্রশিক্ষণ প্রদান করা হয়েছে।',
          content_en:
            'In partnership with local high schools across Rangpur and Dinajpur, HDFB awarded full academic scholarships to prevent early dropout among adolescent girls. Each scholar received textbooks, solar study lamps, and monthly mentoring sessions led by female educators.',
          content_bn:
            'রংপুর ও দিনাজপুরের স্থানীয় বিদ্যালয়গুলোর সাথে সমন্বয় করে এইচডিএফবি কিশোরীদের ঝরে পড়া রোধে পূর্ণ শিক্ষা বৃত্তি প্রদান করেছে। প্রতিটি শিক্ষার্থীকে পাঠ্যবই, সোলার স্টাডি ল্যাম্প এবং মাসিক মেন্টরিং সুবিধা দেওয়া হয়েছে।',
          category: bySlug.get('education-women-empowerment') ?? fallbackId,
          type: 'previous',
          showInOurInitiative: true,
          coverImage: '/uploads/seed/project-1.svg',
          expenseCategories: [
            { label_en: 'Annual Tuition & Exam Fees', label_bn: 'বার্ষিক বেতন ও পরীক্ষার ফি' },
            { label_en: 'Textbooks & Digital Lab Kits', label_bn: 'পাঠ্যবই ও ডিজিটাল ল্যাব সামগ্রী' },
            { label_en: 'Female Mentor Workshops', label_bn: 'নারী মেন্টর কর্মশালা' },
          ],
          isPublished: true,
        },
        {
          title_en: 'Northern Bangladesh Winter Warmth Distribution',
          title_bn: 'উত্তরবঙ্গ শীতবস্ত্র ও কম্বল বিতরণ অভিযান',
          slug: 'northern-winter-warmth-distribution',
          summary_en:
            'Distributed 2,500 heavy thermal blankets and children sweaters to vulnerable riverside families in Kurigram and Gaibandha.',
          summary_bn:
            'কুড়িগ্রাম ও গাইবান্ধার নদীভাঙন কবলিত দরিদ্র পরিবারের মাঝে ২,৫০০টি কম্বল এবং শিশুদের শীতবস্ত্র বিতরণ করা হয়েছে।',
          content_en:
            'During peak January cold waves, HDFB volunteer teams traveled to remote char settlements in Kurigram and Gaibandha to distribute thermal blankets, woolen shawls, and pediatric winter kits directly to elderly citizens and young children.',
          content_bn:
            'জানুয়ারির তীব্র শৈত্যপ্রবাহের সময় এইচডিএফবি-এর স্বেচ্ছাসেবক দল কুড়িগ্রাম ও গাইবান্ধার দুর্গম চরাঞ্চলে পৌঁছে প্রবীণ ও শিশুদের হাতে উষ্ণ কম্বল এবং শীতের পোশাক তুলে দেয়।',
          category: bySlug.get('winter-cloth-distribution') ?? fallbackId,
          type: 'previous',
          showInOurInitiative: true,
          coverImage: '/uploads/seed/project-2.svg',
          expenseCategories: [
            { label_en: 'Thermal Blankets Procurement', label_bn: 'উন্নতমানের কম্বল ক্রয়' },
            { label_en: 'Children Winter Sweaters', label_bn: 'শিশুদের শীতের পোশাক' },
            { label_en: 'River Boat Logistics', label_bn: 'নৌ-পরিবহন ও মাঠ পর্যায়ের লজিস্টিকস' },
          ],
          isPublished: true,
        },
        {
          title_en: 'Clean Drinking Water & Hygiene Kits for Coastal Wards',
          title_bn: 'উপকূলীয় এলাকায় বিশুদ্ধ পানি ও হাইজিন কিট সহায়তা',
          slug: 'clean-water-hygiene-coastal-wards',
          summary_en:
            'Installed 18 community filtration units and delivered 1,200 family hygiene packs across salinity-affected coastal villages.',
          summary_bn:
            'লবণাক্ততা প্রবণ উপকূলীয় গ্রামে ১৮টি বিশুদ্ধ পানি ফিল্টার স্থাপন ও ১,২০০ পরিবারকে হাইজিন কিট প্রদান করা হয়েছে।',
          content_en:
            'Salinity intrusion leaves thousands of coastal families without safe drinking water. HDFB constructed community-managed rainwater harvesting and filtration stations while training local women health ambassadors on menstrual and household hygiene.',
          content_bn:
            'লবণাক্ততার কারণে উপকূলীয় হাজারো পরিবার নিরাপদ পানীয় জল থেকে বঞ্চিত। এইচডিএফবি বৃষ্টির পানি সংরক্ষণ ও বিশুদ্ধকরণ কেন্দ্র স্থাপন করেছে এবং স্থানীয় নারীদের স্বাস্থ্য সচেতনতা প্রশিক্ষণ দিয়েছে।',
          category: bySlug.get('health-hygiene') ?? fallbackId,
          type: 'previous',
          showInOurInitiative: false,
          coverImage: '/uploads/seed/project-3.svg',
          expenseCategories: [
            { label_en: 'Filtration Tank Construction', label_bn: 'পানি বিশুদ্ধকরণ ট্যাংক নির্মাণ' },
            { label_en: 'Family Hygiene Kits', label_bn: 'পারিবারিক হাইজিন কিট' },
          ],
          isPublished: true,
        },
        {
          title_en: 'Ramadan Upohar 2026 — Nutritious Family Food Packs',
          title_bn: 'রমজান উপহার ২০২৬ — অসহায় পরিবারের জন্য খাদ্য প্যাকেট',
          slug: 'ramadan-upohar-2026-food-packs',
          summary_en:
            'Preparing 1,500 monthly family ration boxes containing rice, lentils, dates, oil, and Eid essentials for low-income households.',
          summary_bn:
            'স্বল্প আয়ের পরিবারগুলোর জন্য চাল, ডাল, খেজুর, তেল ও ঈদ সামগ্রীসহ ১,৫০০টি মাসিক খাদ্য প্যাকেট প্রস্তুত করা হচ্ছে।',
          content_en:
            'Our upcoming Ramadan Upohar initiative aims to ensure daily nutrition and dignity for widowed mothers, day laborers, and elderly citizens across 12 districts. Every food pack covers a family of four for the entire month.',
          content_bn:
            'আসন্ন রমজান উপহার কর্মসূচির মাধ্যমে ১২টি জেলার বিধবা মা, দিনমজুর ও প্রবীণ নাগরিকদের জন্য পুরো মাসের পুষ্টিকর খাদ্য সহায়তা নিশ্চিত করা হবে।',
          category: bySlug.get('ramadan-upohar') ?? fallbackId,
          type: 'upcoming',
          showInOurInitiative: true,
          coverImage: '/uploads/seed/project-4.svg',
          expenseCategories: [
            { label_en: 'Essential Staple Food Packs', label_bn: 'নিত্যপ্রয়োজনীয় খাদ্যসামগ্রী' },
            { label_en: 'Eid Clothing & Nutrition', label_bn: 'ঈদ বস্ত্র ও পুষ্টি সহায়তা' },
            { label_en: 'Last-Mile Packaging & Delivery', label_bn: 'প্যাকেজিং ও বিতরণ ব্যয়' },
          ],
          isPublished: true,
        },
        {
          title_en: 'Sundarbans Belt Mangrove & Climate Adaptation Drive',
          title_bn: 'সুন্দরবন সংলগ্ন উপকূলে ম্যানগ্রোভ বনায়ন ও জলবায়ু অভিযোজন',
          slug: 'sundarbans-mangrove-climate-drive',
          summary_en:
            'Planting 25,000 climate-resilient saplings and establishing cyclone-ready community shelters in Satkhira and Bagerhat.',
          summary_bn:
            'সাতক্ষীরা ও বাগেরহাটে ২৫,০০০ চারা রোপণ এবং ঘূর্ণিঝড়-সহনশীল কমিউনিটি আশ্রয় প্রস্তুতি কার্যক্রম।',
          content_en:
            'Rising sea levels and frequent cyclones threaten coastal livelihoods. HDFB is mobilizing local youth eco-clubs to plant native mangrove and fruit saplings while training families in climate-adaptive homestead gardening.',
          content_bn:
            'সমুদ্রপৃষ্ঠের উচ্চতা বৃদ্ধি ও ঘূর্ণিঝড়ের ঝুঁকি মোকাবিলায় এইচডিএফবি স্থানীয় যুব ইকো-ক্লাবগুলোর মাধ্যমে ২৫,০০০ চারা রোপণ এবং জলবায়ু-সহনশীল কৃষি প্রশিক্ষণ পরিচালনা করছে।',
          category: bySlug.get('climate-change') ?? fallbackId,
          type: 'upcoming',
          showInOurInitiative: true,
          coverImage: '/uploads/seed/project-5.svg',
          expenseCategories: [
            { label_en: 'Native Saplings & Nurseries', label_bn: 'দেশীয় চারা ও নার্সারি স্থাপন' },
            { label_en: 'Youth Eco-Club Training', label_bn: 'যুব ইকো-ক্লাব প্রশিক্ষণ' },
          ],
          isPublished: true,
        },
        {
          title_en: '100 Community Book Libraries for Rural Schools',
          title_bn: 'গ্রামীণ বিদ্যালয়ে ১০০টি কমিউনিটি বই পাঠাগার স্থাপন',
          slug: 'community-book-libraries-rural-schools',
          summary_en:
            'Equipping underserved primary and secondary schools with curated Bengali & English storybooks, science kits, and reading corners.',
          summary_bn:
            'সুবিধাবঞ্চিত বিদ্যালয়গুলোতে বাংলা ও ইংরেজি গল্পের বই, বিজ্ঞান কিট ও পাঠাগার কর্নার স্থাপন করা হচ্ছে।',
          content_en:
            'Access to books outside textbooks sparks curiosity and lifelong learning. Through our upcoming Book Donation drive, HDFB will set up 100 vibrant reading corners with over 20,000 age-appropriate books across rural schools.',
          content_bn:
            'পাঠ্যবইয়ের বাইরে গল্প ও বিজ্ঞানের বই শিশুদের সৃজনশীলতা বাড়ায়। আমাদের আসন্ন বই বিতরণ উদ্যোগে ১০০টি গ্রামীণ বিদ্যালয়ে ২০,০০০-এর বেশি বইসহ পাঠাগার গড়ে তোলা হবে।',
          category: bySlug.get('book-donation') ?? fallbackId,
          type: 'upcoming',
          showInOurInitiative: false,
          coverImage: '/uploads/seed/project-6.svg',
          expenseCategories: [
            { label_en: 'Curated Story & Science Books', label_bn: 'গল্প ও বিজ্ঞানের বই সংগ্রহ' },
            { label_en: 'Bookshelves & Reading Mats', label_bn: 'বইয়ের আলমারি ও রিডিং কর্নার' },
          ],
          isPublished: true,
        },
      ]);
      console.log('[Seed] Created 6 ProjectInitiatives (3 previous, 3 upcoming)');
    }
  }

  // 4. Stories (2 items each for blog, milestone, media_news, award = 8 stories)
  if ((await Story.countDocuments()) === 0) {
    const now = Date.now();
    await Story.insertMany([
      {
        title_en: 'How Community Libraries Transformed Attendance in Rangpur',
        title_bn: 'রংপুরে কমিউনিটি পাঠাগার যেভাবে শিক্ষার্থীদের উপস্থিতি বাড়িয়েছে',
        slug: 'community-libraries-rangpur-attendance',
        summary_en:
          'Teachers and parents share how vibrant reading corners turned reluctant learners into eager daily readers.',
        summary_bn:
          'রংপুরের শিক্ষক ও অভিভাবকরা জানান কীভাবে স্কুল পাঠাগার শিক্ষার্থীদের প্রতিদিন স্কুলে আসতে অনুপ্রাণিত করছে।',
        content_en:
          'Six months after HDFB installed brightly painted bookshelves filled with illustrated Bengali and English storybooks in three Rangpur primary schools, attendance surged by 34%. Students now gather 30 minutes before morning assembly to read aloud together.',
        content_bn:
          'রংপুরের তিনটি প্রাথমিক বিদ্যালয়ে এইচডিএফবি রঙিন বইয়ের আলমারি ও গল্পের বই স্থাপনের ছয় মাসের মধ্যেই শিক্ষার্থীদের উপস্থিতি ৩৪ শতাংশ বৃদ্ধি পেয়েছে। এখন শিক্ষার্থীরা ক্লাস শুরুর আগেই একসাথে বই পড়ে।',
        storyType: 'blog',
        coverImage: '/uploads/seed/story-1.svg',
        publishedAt: new Date(now - 5 * 86400000),
        isPublished: true,
      },
      {
        title_en: 'Youth Volunteers Leading Coastal Climate Action in Khulna',
        title_bn: 'খুলনায় উপকূলীয় জলবায়ু সুরক্ষায় নেতৃত্ব দিচ্ছে তরুণ স্বেচ্ছাসেবকরা',
        slug: 'youth-volunteers-coastal-climate-khulna',
        summary_en:
          'Inside our grassroots tree plantation and disaster-preparedness workshops along the southwestern coast.',
        summary_bn:
          'দক্ষিণ-পশ্চিম উপকূলে বৃক্ষরোপণ ও দুর্যোগ প্রস্তুতি কর্মশালায় আমাদের তরুণ স্বেচ্ছাসেবকদের অভিজ্ঞতা।',
        content_en:
          'Over 120 university and college volunteers spent the weekend mapping vulnerable embankments and planting salt-tolerant saplings alongside local farmers in Khulna.',
        content_bn:
          'খুলনার উপকূলীয় এলাকায় ১২০ জন তরুণ স্বেচ্ছাসেবক স্থানীয় কৃষকদের সাথে মিলে লবণাক্ততা-সহিষ্ণু গাছের চারা রোপণ এবং ঝুঁকিপূর্ণ বাঁধ চিহ্নিতকরণে কাজ করেছেন।',
        storyType: 'blog',
        coverImage: '/uploads/seed/story-2.svg',
        publishedAt: new Date(now - 10 * 86400000),
        isPublished: true,
      },
      {
        title_en: 'Crossing 15,000 Lives Impacted Nationwide',
        title_bn: 'দেশব্যাপী ১৫,০০০-এর বেশি মানুষের জীবনে ইতিবাচক পরিবর্তনের মাইলফলক',
        slug: 'crossing-15000-lives-impacted',
        summary_en:
          'HDFB celebrates reaching over 15,000 beneficiaries across education, healthcare, and seasonal humanitarian drives.',
        summary_bn:
          'শিক্ষা, স্বাস্থ্যসেবা এবং মৌসুমি মানবিক সহায়তার মাধ্যমে ১৫,০০০-এর বেশি মানুষের পাশে দাঁড়ানোর মাইলফলক অর্জন।',
        content_en:
          'What began as a student-led book drive has grown into a nationwide humanitarian forum reaching families across all 64 districts with transparent, community-driven programs.',
        content_bn:
          'একটি ছোট বই বিতরণ উদ্যোগ হিসেবে যাত্রা শুরু করে এইচডিএফবি আজ ৬৪টি জেলায় স্বচ্ছ ও মানবিক কর্মসূচির মাধ্যমে ১৫,০০০-এর বেশি মানুষের জীবনে আলো পৌঁছে দিয়েছে।',
        storyType: 'milestone',
        coverImage: '/uploads/seed/story-3.svg',
        publishedAt: new Date(now - 15 * 86400000),
        isPublished: true,
      },
      {
        title_en: 'Expanding Volunteer Chapters to All 64 Districts',
        title_bn: 'দেশের ৬৪টি জেলায় স্বেচ্ছাসেবক চ্যাপ্টার সম্প্রসারণ',
        slug: 'expanding-volunteer-chapters-64-districts',
        summary_en:
          'Rapid emergency response teams are now active in every district of Bangladesh.',
        summary_bn:
          'বাংলাদেশের প্রতিটি জেলায় এখন আমাদের জরুরি মানবিক সহায়তা স্বেচ্ছাসেবক দল সক্রিয় রয়েছে।',
        content_en:
          'With newly trained district coordinators, HDFB can mobilize relief kits, medical volunteers, and needs assessments within 24 hours of any seasonal flood or cold wave.',
        content_bn:
          'নতুন প্রশিক্ষিত জেলা সমন্বয়কদের মাধ্যমে যেকোনো বন্যা বা শৈত্যপ্রবাহের ২৪ ঘণ্টার মধ্যেই এইচডিএফবি ত্রাণ ও চিকিৎসা সহায়তা পৌঁছে দিতে সক্ষম।',
        storyType: 'milestone',
        coverImage: '/uploads/seed/story-4.svg',
        publishedAt: new Date(now - 22 * 86400000),
        isPublished: true,
      },
      {
        title_en: 'National Daily Highlights HDFB Rural Girls Education Drive',
        title_bn: 'জাতীয় দৈনিকে এইচডিএফবি-এর গ্রামীণ কন্যাশিশু শিক্ষা উদ্যোগের প্রশংসা',
        slug: 'national-daily-highlights-education-drive',
        summary_en:
          'Leading national newspapers featured HDFB’s scholarship model for curbing secondary school dropouts.',
        summary_bn:
          'মাধ্যমিক পর্যায়ে ঝরে পড়া রোধে এইচডিএফবি-এর বৃত্তি মডেল নিয়ে জাতীয় দৈনিকগুলোতে বিশেষ প্রতিবেদন প্রকাশিত হয়েছে।',
        content_en:
          'Education correspondents commended HDFB’s holistic combination of tuition support, family counseling, and digital skills training for adolescent girls.',
        content_bn:
          'শিক্ষা বিষয়ক প্রতিবেদকরা কিশোরীদের জন্য টিউশন সহায়তা, পারিবারিক সচেতনতা এবং ডিজিটাল প্রশিক্ষণের সমন্বিত উদ্যোগের ভূয়সী প্রশংসা করেছেন।',
        storyType: 'media_news',
        coverImage: '/uploads/seed/story-5.svg',
        publishedAt: new Date(now - 28 * 86400000),
        isPublished: true,
      },
      {
        title_en: 'Broadcast Feature on Winter Relief Across Char Settlements',
        title_bn: 'চরাঞ্চলে শীতবস্ত্র বিতরণ নিয়ে টেলিভিশন সংবাদ প্রতিবেদন',
        slug: 'broadcast-feature-winter-relief-char',
        summary_en:
          'Television crews joined our Kurigram relief team documenting blanket distribution to riverside families.',
        summary_bn:
          'কুড়িগ্রামের চরাঞ্চলে আমাদের শীতবস্ত্র বিতরণ কার্যক্রম নিয়ে টেলিভিশন চ্যানেলে সচিত্র প্রতিবেদন প্রচারিত হয়েছে।',
        content_en:
          'A special evening news segment spotlighted how local volunteers navigated dense river fog to deliver winter kits before temperatures dropped.',
        content_bn:
          'সন্ধ্যার বিশেষ সংবাদে দেখানো হয়েছে কীভাবে আমাদের স্বেচ্ছাসেবকরা ঘন কুয়াশা উপেক্ষা করে চরাঞ্চলের অসহায় মানুষদের হাতে শীতবস্ত্র পৌঁছে দিয়েছেন।',
        storyType: 'media_news',
        coverImage: '/uploads/seed/story-6.svg',
        publishedAt: new Date(now - 35 * 86400000),
        isPublished: true,
      },
      {
        title_en: 'Humanitarian Excellence Award 2025',
        title_bn: 'মানবিক উৎকর্ষতা পুরস্কার ২০২৫ অর্জন',
        slug: 'humanitarian-excellence-award-2025',
        summary_en:
          'Recognized for grassroots transparency and rapid community-led disaster relief operations.',
        summary_bn:
          'তৃণমূল পর্যায়ে স্বচ্ছতা ও দ্রুত দুর্যোগ মোকাবিলা কার্যক্রমের জন্য আন্তর্জাতিক স্বীকৃতি লাভ।',
        content_en:
          'The Asia Civic Forum honored Human Development Forum Bangladesh with the Humanitarian Excellence Award 2025 for transparent donor accountability and measurable community impact.',
        content_bn:
          'এশিয়া সিভিক ফোরাম স্বচ্ছ দাতা জবাবদিহিতা ও টেকসই সামাজিক প্রভাবের জন্য হিউম্যান ডেভেলপমেন্ট ফোরাম বাংলাদেশকে মানবিক উৎকর্ষতা পুরস্কার ২০২৫ প্রদান করেছে।',
        storyType: 'award',
        coverImage: '/uploads/seed/story-7.svg',
        publishedAt: new Date(now - 45 * 86400000),
        isPublished: true,
      },
      {
        title_en: 'South Asia Youth Social Impact Recognition 2026',
        title_bn: 'দক্ষিণ এশিয়া যুব সামাজিক প্রভাব স্বীকৃতি ২০২৬',
        slug: 'south-asia-youth-impact-recognition-2026',
        summary_en:
          'Honored regionally for mobilizing youth volunteers in climate adaptation and literacy.',
        summary_bn:
          'জলবায়ু অভিযোজন ও সাক্ষরতা কার্যক্রমে তরুণ স্বেচ্ছাসেবকদের সংগঠিত করার জন্য আঞ্চলিক সম্মাননা।',
        content_en:
          'HDFB was selected among 200 regional nonprofits for pioneering youth-led climate and book donation chapters across rural Bangladesh.',
        content_bn:
          'দক্ষিণ এশিয়ার ২০০টি অলাভজনক সংস্থার মধ্যে গ্রামীণ বাংলাদেশে তরুণদের নেতৃত্বে জলবায়ু ও বই উৎসব পরিচালনার জন্য এইচডিএফবি সম্মাননা লাভ করেছে।',
        storyType: 'award',
        coverImage: '/uploads/seed/story-8.svg',
        publishedAt: new Date(now - 55 * 86400000),
        isPublished: true,
      },
    ]);
    console.log('[Seed] Created 8 Stories (2 per storyType)');
  }

  // 5. Our Trusted Partners (6 image-only partner logos to satisfy minimum 6 rule)
  if ((await Partner.countDocuments()) === 0) {
    await Partner.insertMany([
      { logoUrl: '/uploads/seed/partner-1.svg', order: 1, isActive: true },
      { logoUrl: '/uploads/seed/partner-2.svg', order: 2, isActive: true },
      { logoUrl: '/uploads/seed/partner-3.svg', order: 3, isActive: true },
      { logoUrl: '/uploads/seed/partner-4.svg', order: 4, isActive: true },
      { logoUrl: '/uploads/seed/partner-5.svg', order: 5, isActive: true },
      { logoUrl: '/uploads/seed/partner-6.svg', order: 6, isActive: true },
    ]);
    console.log('[Seed] Created 6 image-only Partners');
  }

  // 6. MoU Signings (3 bilingual MoU records)
  if ((await MoU.countDocuments()) === 0) {
    await MoU.insertMany([
      {
        title_en: 'Strategic Alliance for Rural Education & Libraries',
        title_bn: 'গ্রামীণ শিক্ষা ও পাঠাগার উন্নয়নে কৌশলগত সমঝোতা স্মারক',
        partnerName_en: 'Shiksha Trust Bangladesh',
        partnerName_bn: 'শিক্ষা ট্রাস্ট বাংলাদেশ',
        description_en:
          'Joint commitment to establish 100 community reading rooms and provide annual girls scholarships across northern districts.',
        description_bn:
          'উত্তরাঞ্চলের জেলাগুলোতে ১০০টি কমিউনিটি পাঠাগার স্থাপন এবং কন্যাশিশুদের বার্ষিক বৃত্তি প্রদানে যৌথ চুক্তি।',
        imageUrl: '/uploads/seed/mou-1.svg',
        signedDate: new Date('2025-11-12'),
      },
      {
        title_en: 'Mobile Healthcare & Maternal Hygiene Partnership',
        title_bn: 'ভ্রাম্যমাণ স্বাস্থ্যসেবা ও মাতৃস্বাস্থ্য সুরক্ষা অংশীদারিত্ব',
        partnerName_en: 'Bengal Medical Care',
        partnerName_bn: 'বেঙ্গল মেডিকেল কেয়ার',
        description_en:
          'Deploying volunteer doctors, diagnostic kits, and essential medicines to remote riverine char communities.',
        description_bn:
          'দুর্গম চরাঞ্চলে স্বেচ্ছাসেবী চিকিৎসক, ডায়াগনস্টিক কিট এবং প্রয়োজনীয় ওষুধ সরবরাহে যৌথ উদ্যোগ।',
        imageUrl: '/uploads/seed/mou-2.svg',
        signedDate: new Date('2026-01-20'),
      },
      {
        title_en: 'Coastal Climate Resilience & Mangrove Restoration MoU',
        title_bn: 'উপকূলীয় জলবায়ু সহনশীলতা ও ম্যানগ্রোভ বনায়ন সমঝোতা',
        partnerName_en: 'GreenDelta Aid',
        partnerName_bn: 'গ্রীনডেল্টা এইড',
        description_en:
          'Multi-year collaboration supporting cyclone-resilient plantations and clean water stations in Satkhira and Khulna.',
        description_bn:
          'সাতক্ষীরা ও খুলনায় ঘূর্ণিঝড়-সহনশীল বনায়ন ও নিরাপদ পানি কেন্দ্র স্থাপনে বহুবার্ষিক সহযোগিতা।',
        imageUrl: '/uploads/seed/mou-3.svg',
        signedDate: new Date('2026-02-14'),
      },
    ]);
    console.log('[Seed] Created 3 MoUs');
  }

  // 7. Photo Gallery (6 gallery photos)
  if ((await GalleryPhoto.countDocuments()) === 0) {
    await GalleryPhoto.insertMany([
      {
        caption_en: 'Winter blanket distribution at Kurigram river island camp',
        caption_bn: 'কুড়িগ্রামের চরাঞ্চলে শীতবস্ত্র ও কম্বল বিতরণ',
        imageUrl: '/uploads/seed/gallery-1.svg',
        categoryTag: 'Winter Relief',
        categoryTag_bn: 'শীতবস্ত্র সহায়তা',
      },
      {
        caption_en: 'Children exploring newly donated storybooks in Rajshahi',
        caption_bn: 'রাজশাহীর বিদ্যালয়ে নতুন গল্পের বই নিয়ে শিক্ষার্থীদের উচ্ছ্বাস',
        imageUrl: '/uploads/seed/gallery-2.svg',
        categoryTag: 'Education',
        categoryTag_bn: 'শিক্ষা',
      },
      {
        caption_en: 'Women entrepreneurship & tailoring skills session in Sylhet',
        caption_bn: 'সিলেটে নারীদের আত্মকর্মসংস্থান ও সেলাই প্রশিক্ষণ কর্মশালা',
        imageUrl: '/uploads/seed/gallery-3.svg',
        categoryTag: 'Empowerment',
        categoryTag_bn: 'নারীর ক্ষমতায়ন',
      },
      {
        caption_en: 'Free primary health screening camp in Barishal',
        caption_bn: 'বরিশালে বিনামূল্যে প্রাথমিক স্বাস্থ্যসেবা ক্যাম্প',
        imageUrl: '/uploads/seed/gallery-4.svg',
        categoryTag: 'Healthcare',
        categoryTag_bn: 'স্বাস্থ্যসেবা',
      },
      {
        caption_en: 'Youth volunteers planting coastal saplings in Satkhira',
        caption_bn: 'সাতক্ষীরায় তরুণ স্বেচ্ছাসেবকদের উপকূলীয় বৃক্ষরোপণ কর্মসূচি',
        imageUrl: '/uploads/seed/gallery-5.svg',
        categoryTag: 'Climate',
        categoryTag_bn: 'জলবায়ু',
      },
      {
        caption_en: 'Volunteers packing Ramadan Upohar family food boxes in Dhaka',
        caption_bn: 'ঢাকায় রমজান উপহারের খাদ্যসামগ্রী প্যাকেজিং করছেন স্বেচ্ছাসেবকরা',
        imageUrl: '/uploads/seed/gallery-6.svg',
        categoryTag: 'Ramadan Relief',
        categoryTag_bn: 'রমজান সহায়তা',
      },
    ]);
    console.log('[Seed] Created 6 GalleryPhotos');
  }

  // 8. Careers (2 active job postings)
  if ((await Career.countDocuments()) === 0) {
    const nextMonth = new Date(Date.now() + 45 * 86400000);
    await Career.insertMany([
      {
        title_en: 'Program Coordinator — Education & Youth Outreach',
        title_bn: 'প্রোগ্রাম সমন্বয়কারী — শিক্ষা ও যুব উন্নয়ন',
        slug: 'program-coordinator-education-youth',
        summary_en:
          'Lead field execution of HDFB’s scholarship, community library, and women empowerment initiatives across regional chapters.',
        summary_bn:
          'আঞ্চলিক চ্যাপ্টারগুলোতে এইচডিএফবি-এর শিক্ষা বৃত্তি, পাঠাগার ও নারীর ক্ষমতায়ন প্রকল্পগুলোর মাঠ পর্যায়ের বাস্তবায়ন পরিচালনা করুন।',
        description_en:
          'We are seeking a dedicated Program Coordinator to oversee school partnerships, volunteer deployments, and impact monitoring for our Education & Women Empowerment portfolio.',
        description_bn:
          'আমাদের শিক্ষা ও নারীর ক্ষমতায়ন কার্যক্রমের বিদ্যালয় অংশীদারিত্ব, স্বেচ্ছাসেবক সমন্বয় এবং প্রভাব মূল্যায়ন পরিচালনার জন্য একজন নিবেদিতপ্রাণ প্রোগ্রাম সমন্বয়কারী খুঁজছি।',
        location_en: 'Dhaka (with field travel)',
        location_bn: 'ঢাকা (মাঠ পর্যায়ের ভ্রমণসহ)',
        experience_en: '2–4 years in NGO / development sector',
        experience_bn: 'এনজিও বা উন্নয়ন খাতে ২–৪ বছরের অভিজ্ঞতা',
        salary_en: 'BDT 35,000 – 45,000 / month',
        salary_bn: 'মাসিক ৩৫,০০০ – ৪৫,০০০ টাকা',
        deadline: nextMonth,
        responsibilities_en: [
          'Coordinate school scholarship selection and quarterly progress reviews.',
          'Train and supervise district volunteer teams during book and relief drives.',
          'Prepare bilingual field reports and beneficiary impact documentation.',
        ],
        responsibilities_bn: [
          'বিদ্যালয় বৃত্তি নির্বাচন এবং ত্রৈমাসিক অগ্রগতি পর্যালোচনা সমন্বয় করা।',
          'বই ও ত্রাণ বিতরণে জেলা স্বেচ্ছাসেবক দলকে প্রশিক্ষণ ও তত্ত্বাবধান করা।',
          'দ্বিভাষিক মাঠ পর্যায়ের প্রতিবেদন ও উপকারভোগী তথ্য সংরক্ষণ করা।',
        ],
        notes_en: [
          'Fluency in both English and Bengali is required.',
          'Female candidates are strongly encouraged to apply.',
        ],
        notes_bn: [
          'ইংরেজি ও বাংলা উভয় ভাষায় দক্ষতা আবশ্যক।',
          'নারী প্রার্থীদের আবেদনের জন্য বিশেষভাবে উৎসাহিত করা হচ্ছে।',
        ],
        isActive: true,
      },
      {
        title_en: 'Field Operations Officer — Humanitarian Relief & Climate',
        title_bn: 'ফিল্ড অপারেশনস অফিসার — মানবিক সহায়তা ও জলবায়ু',
        slug: 'field-operations-officer-relief-climate',
        summary_en:
          'Manage procurement, logistics, and rapid field deployment for seasonal relief and coastal climate resilience drives.',
        summary_bn:
          'মৌসুমি ত্রাণ ও উপকূলীয় জলবায়ু অভিযোজন কার্যক্রমের লজিস্টিকস, সংগ্রহ এবং দ্রুত মাঠ পর্যায়ের বাস্তবায়ন পরিচালনা করুন।',
        description_en:
          'Join our operations team to ensure timely, transparent delivery of winter kits, Ramadan packs, clean water stations, and mangrove restoration initiatives.',
        description_bn:
          'শীতবস্ত্র, রমজান খাদ্য প্যাকেট, বিশুদ্ধ পানি কেন্দ্র এবং বনায়ন কার্যক্রম সময়মতো ও স্বচ্ছভাবে পৌঁছে দিতে আমাদের অপারেশনস দলে যোগ দিন।',
        location_en: 'Dhaka / Khulna Regional Hub',
        location_bn: 'ঢাকা / খুলনা আঞ্চলিক কার্যালয়',
        experience_en: '1–3 years in humanitarian logistics or field operations',
        experience_bn: 'মানবিক লজিস্টিকস বা মাঠ কার্যক্রমে ১–৩ বছরের অভিজ্ঞতা',
        salary_en: 'BDT 30,000 – 40,000 / month',
        salary_bn: 'মাসিক ৩০,০০০ – ৪০,০০০ টাকা',
        deadline: nextMonth,
        responsibilities_en: [
          'Oversee vendor procurement and quality checks for relief packages.',
          'Coordinate rapid response logistics with district volunteer leads.',
          'Maintain transparent inventory and distribution audit logs.',
        ],
        responsibilities_bn: [
          'ত্রাণ সামগ্রী সংগ্রহ ও মান যাচাই কার্যক্রম তদারকি করা।',
          'জেলা স্বেচ্ছাসেবক প্রধানদের সাথে দ্রুত ত্রাণ পরিবহন সমন্বয় করা।',
          'স্বচ্ছ মজুদ ও বিতরণ নিরীক্ষা নথি সংরক্ষণ করা।',
        ],
        notes_en: [
          'Willingness to travel to rural and coastal districts is essential.',
        ],
        notes_bn: [
          'গ্রামীণ ও উপকূলীয় জেলাগুলোতে ভ্রমণের মানসিকতা থাকা আবশ্যক।',
        ],
        isActive: true,
      },
    ]);
    console.log('[Seed] Created 2 active Careers');
  }
}
