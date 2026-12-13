"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

export type Language = "en" | "am";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: string) => string;
}

export const TRANSLATIONS: Record<Language, Record<string, string>> = {
  en: {
    // Top Banner
    "banner.text": "Bekise Student Marketplace: 0% Buyer Fee! Pay one-time listing fee, get reviewed, and sell directly or with Buyer Protection.",
    "banner.button": "Post an Item",

    // Navbar
    "nav.home": "Home",
    "nav.explore": "Explore",
    "nav.categories": "Categories",
    "nav.deals": "Deals",
    "nav.howItWorks": "How it Works",
    "nav.activity": "Activity",
    "nav.sell": "Sell",
    "nav.mobileApp": "Mobile App",
    "nav.searchPlaceholder": "Search for books, laptops, phones...",
    "nav.notifications": "Notifications",
    "nav.wishlist": "Wishlist",
    "nav.signIn": "Sign In",
    "nav.catElectronics": "Electronics & Computing",
    "nav.catBooks": "Books & Study Materials",
    "nav.catPhones": "Phones & Accessories",
    "nav.catFashion": "Campus Fashion & Dorm",

    // Hero Section
    "hero.badge": "Student Marketplace",
    "hero.title1": "Buy, Sell and",
    "hero.title2": "Exchange with",
    "hero.title3": "Confidence.",
    "hero.subtitle": "A trusted marketplace for students to find great deals on educational and everyday items across Ethiopian universities.",
    "hero.btnExplore": "Explore Marketplace",
    "hero.btnSell": "Start Selling",
    "hero.trustVerified": "Verified Listings",
    "hero.trustFee": "0% Buyer Fee",
    "hero.trustCommunity": "Direct + Protected Checkout",
    "hero.floatDeals": "Great Deals",
    "hero.floatDealsSub": "for Students",
    "hero.floatSafe": "Buy • Sell",
    "hero.floatSafeSub": "Safe Exchange",
    "hero.floatBooks": "Books & Gadgets",
    "hero.floatBooksSub": "Campus Verified",

    // Categories
    "cat.all": "All Categories",
    "cat.books": "Books & Study",
    "cat.laptops": "Laptops & Computers",
    "cat.phones": "Phones & Accessories",
    "cat.fashion": "Fashion",
    "cat.furniture": "Furniture",
    "cat.sports": "Sports & Fitness",
    "cat.more": "More",

    // Featured Products
    "products.title": "Featured for Students",
    "products.subtitle": "Hand-checked campus gear from verified university students across Ethiopia.",
    "products.viewAll": "View All Products",
    "products.showLess": "Show Less",
    "products.buyBtn": "Order",
    "products.viewBtn": "View",
    "products.noResults": "No student listings matched your criteria.",
    "products.clearFilters": "Clear filters & view all products",
    "products.orderEscrow": "Buy with Buyer Protection",
    "products.saveFavorite": "Save to favorites",
    "products.currency": "ETB",
    "products.promoTitle": "Sell Your Items",
    "products.promoDesc": "Turn your unused books, tech, and dorm essentials into cash. Buyers pay 0% extra; simple posting fee for sellers.",
    "products.promoBtn": "Start Selling",

    // Latest Products
    "latest.title": "Latest Products",
    "latest.subtitle": "Recently approved student listings ready for campus pickup.",
    "latest.browseAll": "View All Listings",
    "latest.viewItem": "View Details",

    // How it works
    "hiw.title": "How Buying & Selling Works on Bekise",
    "hiw.subtitle": "Post in minutes, pay the one-time listing fee via TXSure, get Admin approval, then sell directly or with Buyer Protection.",
    "hiw.step1Title": "Submit Listing & Pay Once",
    "hiw.step1Desc": "Post your item details, price, and optional contact info, then pay the one-time listing fee via TXSure.",
    "hiw.step2Title": "Quick Admin Review",
    "hiw.step2Desc": "Admin checks your photos and description once to keep the marketplace clean and spam-free.",
    "hiw.step3Title": "Go Live Everywhere",
    "hiw.step3Desc": "Once approved, your item appears across all campuses automatically — no extra fee steps needed.",
    "hiw.step4Title": "Direct Contact or Protected Pay",
    "hiw.step4Desc": "Buyers pay 0% marketplace markup — message the seller directly or pay safely with a 4-digit Pickup Code.",

    // Bekise Services
    "services.title": "Bekise Services",
    "services.subtitle": "Everything university students need to buy, trade, and recover campus essentials in one trusted platform.",
    "services.sellTitle": "Sell Your Items",
    "services.sellDesc": "List textbooks, laptops, phones, and dorm gear in minutes. Get online review, pay a transparent posting fee, and sell with 0% buyer markup.",
    "services.sellCta": "Start Selling",
    "services.exchangeTitle": "Item Exchange",
    "services.exchangeDesc": "Swap study materials, electronics, or campus gear directly with fellow students and optionally balance the difference with ETB top-up.",
    "services.exchangeCta": "Browse Items to Swap",
    "services.lostFoundTitle": "Lost & Found",
    "services.lostFoundDesc": "Report misplaced student IDs, calculators, keys, or devices and verify ownership claims safely through campus handover hubs.",
    "services.lostFoundCta": "Open Lost & Found",
    "services.ctaTitle": "Take Bekise Anywhere on Campus",
    "services.ctaSubtitle": "Get instant listing approvals, in-app handover PINs, and campus lost & found alerts on Android.",
    "services.ctaAndroid": "Download Android App",

    // Footer
    "footer.desc": "The premier student-to-student marketplace in Ethiopia. Buy, sell, and exchange educational materials, electronics, and campus living goods with managed buyer protection.",
    "footer.supported": "Supported: Telebirr • CBE Birr • Commercial Bank of Ethiopia",
    "footer.copyright": "Bekise Technologies PLC. Built for Ethiopian University Students.",
  },
  am: {
    // Top Banner
    "banner.text": "Bekise የተማሪዎች ገበያ፡ ለገዢ 0% ክፍያ! እቃዎን ሲያስገቡ አንድ ጊዜ የማስታወቂያ ክፍያ ይክፈሉ እና በቀጥታ ወይም በገዢ ጥበቃ ይሽጡ!",
    "banner.button": "ዕቃ ለጥፍ",

    // Navbar
    "nav.home": "ዋና ገጽ",
    "nav.explore": "አስስ",
    "nav.categories": "ምድቦች",
    "nav.deals": "ልዩ ቅናሾች",
    "nav.howItWorks": "አሰራር",
    "nav.activity": "እንቅስቃሴ",
    "nav.sell": "ሽጥ",
    "nav.mobileApp": "የስልክ መተግበሪያ",
    "nav.searchPlaceholder": "መጽሐፍት፣ ላፕቶፖች፣ ስልኮችን ይፈልጉ...",
    "nav.notifications": "ማሳወቂያዎች",
    "nav.wishlist": "የተወደዱ",
    "nav.signIn": "ግባ",
    "nav.catElectronics": "ኤሌክትሮኒክስ እና ኮምፒውተር",
    "nav.catBooks": "መጽሐፍት እና የጥናት ዕቃዎች",
    "nav.catPhones": "ስልኮች እና መለዋወጫዎች",
    "nav.catFashion": "የካምፓስ ፋሽን እና ዶርም",

    // Hero Section
    "hero.badge": "የተማሪዎች የገበያ ቦታ",
    "hero.title1": "በሙሉ እምነት",
    "hero.title2": "ይግዙ፣ ይሽጡ እና",
    "hero.title3": "ይለዋወጡ።",
    "hero.subtitle": "በኢትዮጵያ ዩኒቨርሲቲዎች ውስጥ ተማሪዎች የትምህርት እና የዕለት ተዕለት ዕቃዎችን በጥሩ ዋጋ የሚያገኙበት የታመነ የገበያ ቦታ።",
    "hero.btnExplore": "ገበያውን አስስ",
    "hero.btnSell": "መሸጥ ጀምር",
    "hero.trustVerified": "የተረጋገጡ ዕቃዎች",
    "hero.trustFee": "ለገዢ 0% ክፍያ",
    "hero.trustCommunity": "ቀጥታ ወይም በጥበቃ መግዛት",
    "hero.floatDeals": "ምርጥ ቅናሾች",
    "hero.floatDealsSub": "ለተማሪዎች",
    "hero.floatSafe": "ግዢ እና ሽያጭ",
    "hero.floatSafeSub": "አስተማማኝ ልውውጥ",
    "hero.floatBooks": "መጽሐፍት እና መሣሪያዎች",
    "hero.floatBooksSub": "በካምፓስ የተረጋገጠ",

    // Categories
    "cat.all": "ሁሉም ምድቦች",
    "cat.books": "መጽሐፍት እና ጥናት",
    "cat.laptops": "ላፕቶፖች እና ኮምፒውተሮች",
    "cat.phones": "ስልኮች እና መለዋወጫዎች",
    "cat.fashion": "ፋሽን",
    "cat.furniture": "የዶርም ፈርኒቸር",
    "cat.sports": "ስፖርት እና ጤና",
    "cat.more": "ተጨማሪ",

    // Featured Products
    "products.title": "ለተማሪዎች የቀረቡ ምርቶች",
    "products.subtitle": "በኢትዮጵያ ዩኒቨርሲቲ ተማሪዎች የቀረቡ የተረጋገጡ ዕቃዎች።",
    "products.viewAll": "ሁሉንም ምርቶች እይ",
    "products.showLess": "ያነሰ አሳይ",
    "products.buyBtn": "እዘዝ",
    "products.viewBtn": "እይ",
    "products.noResults": "የፈለጉትን መስፈርት የሚያሟላ ዕቃ አልተገኘም።",
    "products.clearFilters": "ሁሉንም ምርቶች አሳይ",
    "products.orderEscrow": "በBekise አስተማማኝ ጥበቃ እዘዝ",
    "products.saveFavorite": "ወደ ተወዳጆች ጨምር",
    "products.currency": "ብር",
    "products.promoTitle": "የማይጠቀሙትን ዕቃ ይሽጡ",
    "products.promoDesc": "መጽሐፍት፣ ኤሌክትሮኒክስ እና የዶርም ዕቃዎችዎን ይሽጡ። ገዢዎች 0% ተጨማሪ ክፍያ፤ ለሻጮች ቀላል የማስታወቂያ ክፍያ።",
    "products.promoBtn": "መሸጥ ጀምር",

    // Latest Products
    "latest.title": "አዳዲስ ምርቶች",
    "latest.subtitle": "በቅርቡ የተረጋገጡ እና ለካምፓስ ርክክብ ዝግጁ የሆኑ የተማሪ ዕቃዎች።",
    "latest.browseAll": "ሁሉንም ይመልከቱ",
    "latest.viewItem": "ዝርዝር ይመልከቱ",

    // How it works
    "hiw.title": "Bekise እንዴት ይሰራል?",
    "hiw.subtitle": "ዕቃዎን በደቂቃ ይለጥፉ፣ አንድ ጊዜ የማስታወቂያ ክፍያ በTXSure ይክፈሉ፣ እና አድሚን ሲያጸድቀው ወዲያውኑ ይሸጡ።",
    "hiw.step1Title": "ዕቃ መመዝገብ እና መክፈል",
    "hiw.step1Desc": "የዕቃዎን ፎቶ፣ ዋጋ እና በምርጫ ስልክዎን ያስገቡና አንድ ጊዜ የማስታወቂያ ክፍያ ይክፈሉ።",
    "hiw.step2Title": "የአድሚን ማረጋገጫ",
    "hiw.step2Desc": "አስተዳዳሪዎች የዕቃዎን ፎቶና ዝርዝር ይፈትሻሉ — ተጨማሪ የክፍያ ዙር አይጠየቅም።",
    "hiw.step3Title": "በቀጥታ መልቀቅ",
    "hiw.step3Desc": "አድሚን ሲያጸድቀው ዕቃዎ በሁሉም ካምፓሶች ወዲያውኑ ይታያል።",
    "hiw.step4Title": "ቀጥታ ወይም በገዢ ጥበቃ",
    "hiw.step4Desc": "ገዢዎች 0% ተጨማሪ ክፍያ ይከፍላሉ — ሻጩን በቀጥታ ያግኙ ወይም በጥበቃ ክፍያ ይጠቀሙ።",

    // Bekise Services
    "services.title": "የቤኪሴ አገልግሎቶች",
    "services.subtitle": "ተማሪዎች ዕቃ ለመሸጥ፣ ለመለዋወጥ እና የጠፉ ንብረቶችን ለማግኘት የሚያስፈልጋቸው ሁሉ በአንድ ቦታ።",
    "services.sellTitle": "ዕቃ መሸጥ",
    "services.sellDesc": "መጽሐፍትን፣ ላፕቶፖችን፣ ስልኮችን እና የዶርም ዕቃዎችን በደቂቃ ይለጥፉ፤ በማረጋገጫና በቀላል የማስታወቂያ ክፍያ በፍጥነት ይሽጡ።",
    "services.sellCta": "መሸጥ ጀምር",
    "services.exchangeTitle": "የዕቃ ልውውጥ",
    "services.exchangeDesc": "የጥናት መሣሪያዎችን ወይም ኤሌክትሮኒክስን ከተማሪዎች ጋር በቀጥታ ይለዋወጡ፤ ልዩነት ካለ በብር ማካካስ ይችላሉ።",
    "services.exchangeCta": "የልውውጥ ዕቃዎችን ይመልከቱ",
    "services.lostFoundTitle": "የጠፉና የተገኙ",
    "services.lostFoundDesc": "የጠፋ መታወቂያ፣ ካልኩሌተር፣ ቁልፍ ወይም ስልክ ያመልክቱ፤ የተገኘውንም በካምፓስ መረከቢያ ማዕከል ለባለቤቱ በደህንነት ያስረክቡ።",
    "services.lostFoundCta": "የጠፉና የተገኙ ገጽ",
    "services.ctaTitle": "ቤኪሴን በስልክዎ ይጠቀሙ",
    "services.ctaSubtitle": "የማረጋገጫ ማሳወቂያዎችን፣ የመረከቢያ ፒኖችን እና የጠፉ ዕቃዎችን በፍጥነት በአንድሮይድ መተግበሪያ ያግኙ።",
    "services.ctaAndroid": "አንድሮይድ መተግበሪያ አውርድ",

    // Footer
    "footer.desc": "በኢትዮጵያ ቀዳሚው የተማሪ ለተማሪ የገበያ ቦታ። የትምህርት መሣሪያዎችን፣ ኤሌክትሮኒክስ እና የካምፓስ ዕቃዎችን በአስተማማኝ ኤስክሮው ይግዙ፣ ይሽጡ እና ይለዋወጡ።",
    "footer.supported": "የሚደገፉ፡ ቴሌብር • ሲቢኢ ብር • የኢትዮጵያ ንግድ ባንክ",
    "footer.copyright": "ቤኪሴ ቴክኖሎጂስ ኃ/የተ/የግ/ማህበር። ለኢትዮጵያ ዩኒቨርሲቲ ተማሪዎች የተዘጋጀ።",
  },
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>("en");

  useEffect(() => {
    const saved = (localStorage.getItem("bekise_language") || localStorage.getItem("estud_language")) as Language;
    if (saved === "en" || saved === "am") {
      setLanguageState(saved);
    }
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem("bekise_language", lang);
  };

  const toggleLanguage = () => {
    const next = language === "en" ? "am" : "en";
    setLanguage(next);
  };

  const t = (key: string): string => {
    return TRANSLATIONS[language]?.[key] || TRANSLATIONS.en[key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
