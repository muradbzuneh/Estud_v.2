export type Language = "en" | "am";

export interface Translations {
  // Navigation
  tabHome: string;
  tabExplore: string;
  tabSell: string;
  tabActivity: string;
  tabProfile: string;

  // Header
  campusLabel: string;
  signIn: string;
  signOut: string;
  notifications: string;

  // Hero Section
  heroBadge: string;
  heroLiveCampus: string;
  heroTitle1: string;
  heroTitle2: string;
  heroTitleAccent: string;
  heroSubtitle: string;
  heroExploreBtn: string;
  heroSellBtn: string;
  heroFeature1: string;
  heroFeature2: string;
  heroFeature3: string;

  // Search & Categories
  searchPlaceholder: string;
  catAll: string;
  catLaptops: string;
  catPhones: string;
  catBooks: string;
  catGear: string;
  catDorm: string;
  catMore: string;

  // Home Trust Strip
  trustEscrowTitle: string;
  trustEscrowSub: string;
  trustHubTitle: string;
  trustHubSub: string;
  featuredTitle: string;
  viewAll: string;

  // Explore
  exploreTitle: string;
  exploreSubtitle: string;
  filterByCampus: string;
  change: string;
  sortFeatured: string;
  sortLowestPrice: string;
  sortTopRated: string;
  itemsCount: string;

  // Sell
  sellBannerText: string;
  sellTitle: string;
  sellSubtitle: string;
  step1Photo: string;
  step2Specs: string;
  step3Pricing: string;
  step4Barter: string;
  itemTitleLabel: string;
  categoryLabel: string;
  campusHubLabel: string;
  conditionLabel: string;
  askingPriceLabel: string;
  guaranteedPayoutLabel: string;
  barterToggleLabel: string;
  barterToggleSub: string;
  submitListingBtn: string;

  // SafeTrade Escrow & Activity
  activityTitle: string;
  activitySubtitle: string;
  tabActiveEscrow: string;
  tabListings: string;
  tabSwaps: string;
  tabCompletedEscrow: string;
  secretPinTitle: string;
  secretPinNotice: string;
  pinLockedTitle: string;
  pinLockedDesc: string;
  paymentRejectedTitle: string;
  btnConfirmInspection: string;
  btnReportIssue: string;
  itemDescriptionLabel: string;
  contactOptionalLabel: string;
  pendingAdminLabel: string;
  approvedLiveLabel: string;
  rejectedLabel: string;
  lostFoundTitle: string;
  lostFoundSub: string;
  lostFoundPendingNotice: string;
  btnClaim: string;
  btnReport: string;
  submitBtn: string;
  cancelBtn: string;
  backBtn: string;
  locationLabel: string;
  escrowTotalLabel: string;

  // Profile & Settings
  profileTitle: string;
  trustScoreLabel: string;
  safeTradesLabel: string;
  savedItemsLabel: string;
  savedListingsTitle: string;
  sectionPreferences: string;
  languageSetting: string;
  appVersionTitle: string;
  btnCheckUpdates: string;
  isUpToDate: string;
  campusIntermediarySupport: string;
  safeTradeProtectionGuarantee: string;
}

export const translations: Record<Language, Translations> = {
  en: {
    tabHome: "Home",
    tabExplore: "Explore",
    tabSell: "Sell",
    tabActivity: "Activity",
    tabProfile: "Profile",

    campusLabel: "Campus Hub",
    signIn: "Sign In",
    signOut: "Sign Out",
    notifications: "Notifications",

    heroBadge: "Student Marketplace",
    heroLiveCampus: "Campus Live",
    heroTitle1: "Campus",
    heroTitle2: "Marketplace",
    heroTitleAccent: "Verified.",
    heroSubtitle: "Buy, sell & trade safely with campus buyer protection.",
    heroExploreBtn: "Explore",
    heroSellBtn: "Sell",
    heroFeature1: "Direct + P2P SafeTrade",
    heroFeature2: "Optional Seller Contact",
    heroFeature3: "0% Buyer Fee • Custom Post Fee",

    searchPlaceholder: "Search laptops, books, phones...",
    catAll: "All",
    catLaptops: "Laptops",
    catPhones: "Phones",
    catBooks: "Books",
    catGear: "Gear",
    catDorm: "Dorm",
    catMore: "More",

    trustEscrowTitle: "Buyer Protection",
    trustEscrowSub: "Funds held safely until inspection",
    trustHubTitle: "Campus Hubs",
    trustHubSub: "Safe in-person pickup desks",
    featuredTitle: "Featured Items",
    viewAll: "View All",

    exploreTitle: "Explore Listings",
    exploreSubtitle: "Verified campus essentials & gear",
    filterByCampus: "Campus:",
    change: "Change",
    sortFeatured: "Featured",
    sortLowestPrice: "Lowest Price",
    sortTopRated: "Top Rated",
    itemsCount: "items",

    sellBannerText: "0% Buyer Fee • Seller Posting Fee Applies",
    sellTitle: "List Item",
    sellSubtitle: "Post items for online acceptance, pay posting fee, and go live",
    step1Photo: "Photos",
    step2Specs: "Details",
    step3Pricing: "Price",
    step4Barter: "Trade Option",
    itemTitleLabel: "Title *",
    categoryLabel: "Category *",
    campusHubLabel: "Campus *",
    conditionLabel: "Condition *",
    askingPriceLabel: "Price (ETB) *",
    guaranteedPayoutLabel: "Buyer Pays (0% Markup):",
    barterToggleLabel: "Accept item trades",
    barterToggleSub: "Open for exchanges",
    submitListingBtn: "Submit Listing",

    activityTitle: "Protected Orders",
    activitySubtitle: "Track orders, listings & pickup PINs",
    tabActiveEscrow: "Orders",
    tabListings: "Listings",
    tabSwaps: "Swaps",
    tabCompletedEscrow: "Done",
    secretPinTitle: "Inspection PIN",
    secretPinNotice: "Share with the campus desk only after inspecting the item.",
    pinLockedTitle: "PIN Locked",
    pinLockedDesc: "Unlocks after Admin approves your payment.",
    paymentRejectedTitle: "Payment Declined",
    btnConfirmInspection: "Accept Item",
    btnReportIssue: "Report Issue",
    itemDescriptionLabel: "Description *",
    contactOptionalLabel: "Contact Phone (Optional)",
    pendingAdminLabel: "Pending Approval",
    approvedLiveLabel: "Approved • Live",
    rejectedLabel: "Rejected",
    lostFoundTitle: "Lost & Found",
    lostFoundSub: "Reports go live after Admin review",
    lostFoundPendingNotice: "Pending Admin Approval",
    btnClaim: "Claim Item",
    btnReport: "Report Item",
    submitBtn: "Submit",
    cancelBtn: "Cancel",
    backBtn: "Back",
    locationLabel: "Campus",
    escrowTotalLabel: "Total",

    profileTitle: "Profile",
    trustScoreLabel: "SafeTrade Trust Score",
    safeTradesLabel: "Safe Trades",
    savedItemsLabel: "Saved Items",
    savedListingsTitle: "Saved Listings",
    sectionPreferences: "App Preferences & Settings",
    languageSetting: "Language (ቋንቋ)",
    appVersionTitle: "App Version & Updates",
    btnCheckUpdates: "Check for Updates",
    isUpToDate: "Bekise is up to date (v2.5.1)",
    campusIntermediarySupport: "Campus Intermediary Support",
    safeTradeProtectionGuarantee: "SafeTrade Buyer & Seller Protection",
  },
  am: {
    tabHome: "መነሻ",
    tabExplore: "አስስ",
    tabSell: "ሽጥ",
    tabActivity: "እንቅስቃሴ",
    tabProfile: "መገለጫ",

    campusLabel: "የካምፓስ ማዕከል",
    signIn: "ይግቡ",
    signOut: "ይውጡ",
    notifications: "ማሳወቂያዎች",

    heroBadge: "የተማሪዎች ገበያ",
    heroLiveCampus: "ቀጥታ",
    heroTitle1: "የካምፓስ",
    heroTitle2: "ገበያ",
    heroTitleAccent: "የተረጋገጠ።",
    heroSubtitle: "በሴፍ ትሬድ ዋስትና በደህንነት ይግዙ፣ ይሽጡ እና ይለውጡ።",
    heroExploreBtn: "ያስሱ",
    heroSellBtn: "ይሽጡ",
    heroFeature1: "ቀጥታ ወይም P2P SafeTrade",
    heroFeature2: "በምርጫ የሻጭ መገናኛ",
    heroFeature3: "ለገዢ 0% ክፍያ • የማስታወቂያ ክፍያ",

    searchPlaceholder: "ላፕቶፖች፣ መጽሐፍት፣ ስልኮች ይፈልጉ...",
    catAll: "ሁሉም",
    catLaptops: "ላፕቶፖች",
    catPhones: "ስልኮች",
    catBooks: "መጽሐፍት",
    catGear: "ዕቃዎች",
    catDorm: "ዶርም",
    catMore: "ተጨማሪ",

    trustEscrowTitle: "የተጠበቀ ክፍያ",
    trustEscrowSub: "ዕቃው በአካል እስኪፈተሽ ድረስ ክፍያው ደህንነቱ የተጠበቀ ነው",
    trustHubTitle: "የካምፓስ ዴስኮች",
    trustHubSub: "በአካል ተገናኝተው ለመረከብ",
    featuredTitle: "ተመራጭ ዕቃዎች",
    viewAll: "ሁሉንም እይ",

    exploreTitle: "ዝርዝሮችን ያስሱ",
    exploreSubtitle: "የተረጋገጡ የካምፓስ ዕቃዎች",
    filterByCampus: "የተጣራው በ:",
    change: "ቀይር",
    sortFeatured: "ተመራጭ",
    sortLowestPrice: "ዝቅተኛ ዋጋ",
    sortTopRated: "ከፍተኛ ደረጃ",
    itemsCount: "ዕቃዎች",

    sellBannerText: "ለገዢ 0% ክፍያ • ለሻጭ የማስታወቂያ ክፍያ",
    sellTitle: "ዕቃ ይሽጡ",
    sellSubtitle: "ዕቃዎን ለኦንላይን ማረጋገጫ ያስገቡ እና ክፍያ ፈጽመው ይልቀቁ",
    step1Photo: "ፎቶዎች",
    step2Specs: "ዝርዝር",
    step3Pricing: "ዋጋ",
    step4Barter: "የልውውጥ አማራጭ",
    itemTitleLabel: "ስም *",
    categoryLabel: "ምድብ *",
    campusHubLabel: "ካምፓስ *",
    conditionLabel: "ሁኔታ *",
    askingPriceLabel: "ዋጋ (ብር) *",
    guaranteedPayoutLabel: "ክፍያዎ:",
    barterToggleLabel: "የዕቃ ልውውጥ እቀበላለሁ",
    barterToggleSub: "ለልውውጥ ክፍት ነው",
    submitListingBtn: "ይለጥፉ",

    activityTitle: "የተጠበቁ ትዕዛዞች",
    activitySubtitle: "ትዕዛዞችን፣ ዝርዝሮችን እና ፒኖችን ይከታተሉ",
    tabActiveEscrow: "ትዕዛዞች",
    tabListings: "የኔ ዕቃዎች",
    tabSwaps: "ልውውጦች",
    tabCompletedEscrow: "የተጠናቀቁ",
    secretPinTitle: "የመፈተሻ ፒን",
    secretPinNotice: "ይህን ኮድ ዕቃውን ፈትሸው ካረጋገጡ በኋላ ብቻ ለዴስክ ይስጡ።",
    pinLockedTitle: "ፒን ተቆልፏል",
    pinLockedDesc: "አድሚን ክፍያዎን ሲያረጋግጥ ይከፈታል።",
    paymentRejectedTitle: "ክፍያው ተመልሷል",
    btnConfirmInspection: "ተቀብያለሁ",
    btnReportIssue: "ችግር ሪፖርት አድርግ",
    itemDescriptionLabel: "ዝርዝር መግለጫ *",
    contactOptionalLabel: "ስልክ ቁጥር (አማራጭ)",
    pendingAdminLabel: "የአድሚን ማረጋገጫ ይጠብቃል",
    approvedLiveLabel: "ጸድቋል • በገበያ ላይ",
    rejectedLabel: "ተመልሷል",
    lostFoundTitle: "የጠፉና የተገኙ",
    lostFoundSub: "ማስታወቂያዎች በአድሚን ከጸደቁ በኋላ ይታያሉ",
    lostFoundPendingNotice: "የአድሚን ፍቃድ ይጠብቃል",
    btnClaim: "የኔ ነው (ጠይቅ)",
    btnReport: "አዲስ ሪፖርት",
    submitBtn: "ላክ",
    cancelBtn: "ሰርዝ",
    backBtn: "ተመለስ",
    locationLabel: "ካምፓስ",
    escrowTotalLabel: "ጠቅላላ",

    profileTitle: "መገለጫ",
    trustScoreLabel: "የእምነት ደረጃ",
    safeTradesLabel: "የተሳኩ ግብይቶች",
    savedItemsLabel: "የተቀመጡ ዕቃዎች",
    savedListingsTitle: "የተቀመጡ ዝርዝሮች",
    sectionPreferences: "የመተግበሪያ ምርጫዎች እና ቅንብሮች",
    languageSetting: "ቋንቋ (Language)",
    appVersionTitle: "የመተግበሪያ ስሪት እና ዝመናዎች",
    btnCheckUpdates: "አዲስ ስሪት ፈትሽ",
    isUpToDate: "ቤኪሴ አዳዲሱ ስሪት ላይ ነው (v2.5.1)",
    campusIntermediarySupport: "የካምፓስ ደላላ ድጋፍ",
    safeTradeProtectionGuarantee: "የሴፍ ትሬድ የገዢ እና ሻጭ ዋስትና",
  },
};
