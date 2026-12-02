import { Category } from '../models/Category';

export interface SeedCategoryItem {
  name_en: string;
  name_bn: string;
  slug: string;
  description_en: string;
  description_bn: string;
  showInNavbar: boolean;
  showInDonation: boolean;
  isActive: boolean;
}

export const DEFAULT_CATEGORIES: SeedCategoryItem[] = [
  {
    name_en: 'Education & Women Empowerment',
    name_bn: 'শিক্ষা ও নারীর ক্ষমতায়ন',
    slug: 'education-women-empowerment',
    description_en:
      'Supporting access to quality education, vocational training, and leadership opportunities for underprivileged children and women across Bangladesh.',
    description_bn:
      'বাংলাদেশজুড়ে সুবিধাবঞ্চিত শিশু ও নারীদের মানসম্মত শিক্ষা, বৃত্তিমূলক প্রশিক্ষণ এবং নেতৃত্ব বিকাশের সুযোগ নিশ্চিত করতে সহায়তা করা।',
    showInNavbar: true,
    showInDonation: true,
    isActive: true,
  },
  {
    name_en: 'Climate Change',
    name_bn: 'জলবায়ু পরিবর্তন',
    slug: 'climate-change',
    description_en:
      'Building climate resilience through tree plantation, disaster preparedness, and sustainable livelihood adaptation in vulnerable communities.',
    description_bn:
      'ঝুঁকিপূর্ণ জনগোষ্ঠীর মধ্যে বৃক্ষরোপণ, দুর্যোগ প্রস্তুতি এবং টেকসই জীবিকা অভিযোজনের মাধ্যমে জলবায়ু সহনশীলতা গড়ে তোলা।',
    showInNavbar: true,
    showInDonation: true,
    isActive: true,
  },
  {
    name_en: 'Health & Hygiene',
    name_bn: 'স্বাস্থ্য ও পরিচ্ছন্নতা',
    slug: 'health-hygiene',
    description_en:
      'Delivering primary healthcare camps, safe drinking water, and menstrual and community hygiene awareness to underserved regions.',
    description_bn:
      'সুবিধাবঞ্চিত এলাকায় প্রাথমিক স্বাস্থ্যসেবা ক্যাম্প, নিরাপদ পানীয় জল এবং মাসিক ও সামষ্টিক পরিচ্ছন্নতা সচেতনতা পৌঁছে দেওয়া।',
    showInNavbar: true,
    showInDonation: true,
    isActive: true,
  },
  {
    name_en: 'Book Donation',
    name_bn: 'বই বিতরণ',
    slug: 'book-donation',
    description_en:
      'Establishing community libraries and distributing textbooks and storybooks to ignite a lifelong love of reading among students.',
    description_bn:
      'শিক্ষার্থীদের মাঝে পাঠাভ্যাস গড়ে তুলতে কমিউনিটি পাঠাগার স্থাপন এবং পাঠ্যবই ও গল্পের বই বিতরণ করা।',
    showInNavbar: true,
    showInDonation: true,
    isActive: true,
  },
  {
    name_en: 'Winter Cloth Distribution',
    name_bn: 'শীতবস্ত্র বিতরণ',
    slug: 'winter-cloth-distribution',
    description_en:
      'Providing warm blankets and winter clothing to impoverished families and elderly citizens facing harsh winter conditions.',
    description_bn:
      'তীব্র শীতের প্রকোপ থেকে রক্ষায় দরিদ্র পরিবার ও প্রবীণ নাগরিকদের মাঝে কম্বল এবং শীতবস্ত্র বিতরণ করা।',
    showInNavbar: true,
    showInDonation: true,
    isActive: true,
  },
  {
    name_en: 'Ramadan Upohar',
    name_bn: 'রমজান উপহার',
    slug: 'ramadan-upohar',
    description_en:
      'Distributing nutritious Ramadan food packs and Eid essentials to low-income households so every family can observe the month with dignity.',
    description_bn:
      'স্বল্প আয়ের পরিবারগুলো যেন মর্যাদার সাথে রমজান ও ঈদ উদযাপন করতে পারে সেজন্য পুষ্টিকর খাদ্যসামগ্রী ও ঈদ উপহার বিতরণ করা।',
    showInNavbar: true,
    showInDonation: true,
    isActive: true,
  },
];

export async function seedCategories(): Promise<void> {
  for (const cat of DEFAULT_CATEGORIES) {
    await Category.updateOne(
      { slug: cat.slug },
      { $setOnInsert: cat },
      { upsert: true }
    );
  }
  console.log(`[Seed] Verified ${DEFAULT_CATEGORIES.length} default categories`);
}

