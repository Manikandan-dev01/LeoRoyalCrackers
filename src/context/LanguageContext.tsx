import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export type AppLanguage = "en" | "ta";

const STORAGE_KEY = "leo_app_language";

const TRANSLATIONS = {
  en: {
    // Navbar
    marquee:
      "🎉 Welcome to Leo Royal Crackers! Big Diwali Sale is Live - Get up to 90% OFF on all crackers! Order now and celebrate with joy! 🎇",
    active: "Active",
    closed: "Closed",
    logout: "Logout",
    backToHome: "Back to Home",

    // Sidebar
    mainMenu: "MAIN MENU",
    storeManagement: "STORE MANAGEMENT",
    home: "Home",
    product: "Product",
    addOffers: "AddOffers",
    customer: "Customer",
    invoice: "Invoice",
    signup: "Signup",
    about: "About",
    hot: "HOT",
    tagline: "Sparkle more, spend less",
    adminAccess: "Admin Access",
    seasonBadge: "🎆 Diwali Season 2026 • Sattur",
    logoutSession: "Logout Session",

    // Categories
    Sparklers: "Sparklers",
    Rockets: "Rockets",
    Chakras: "Chakras",
    "Flower Pots": "Flower Pots",
    "Atom Bombs": "Atom Bombs",
    "Combo Offer": "Combo Offer",
    Others: "Others",
    all: "All",

    // ProductList
    addToCart: "Add to Cart",
    viewOffer: "View Offer",
    items: "items",
    upTo: "Up to",
    off: "OFF",
    offLower: "off",
    noImage: "No Image Available",
    solidIn: "Solid In",
    solidOut: "Solid Out",
    searchPlaceholder: "Search product or type...",
    noProductsTitle: "No products found",
    comboPrefix: "Combo",

    // ContactUs
    brandDescription:
      "Bringing light, happiness and celebration to every special occasion with our quality crackers and festive collections.",
    contactUsHeading: "CONTACT US",
    addressHeading: "ADDRESS",
    findUsHeading: "FIND US",
  },
  ta: {
    // Navbar
    marquee:
      "🎉 லியோ ராயல் கிராக்கர்ஸுக்கு நல்வரவு! மாபெரும் தீபாவளி விற்பனை நடைபெறுகிறது - அனைத்து பட்டாசுகளுக்கும் 90% வரை தள்ளுபடி! இப்போதே ஆர்டர் செய்யுங்கள்! 🎇",
    active: "திறந்தது",
    closed: "மூடியது",
    logout: "வெளியேறு",
    backToHome: "முகப்புக்கு செல்லவும்",

    // Sidebar
    mainMenu: "முக்கிய மெனு",
    storeManagement: "கடை மேலாண்மை",
    home: "முகப்பு",
    product: "பொருட்கள்",
    addOffers: "சலுகைகள்",
    customer: "வாடிக்கையாளர்",
    invoice: "பில் / ரசீது",
    signup: "பதிவு செய்க",
    about: "எங்களைப் பற்றி",
    hot: "சிறப்பு",
    tagline: "அதிக ஒளி, குறைந்த விலை",
    adminAccess: "நிர்வாகி அணுகல்",
    seasonBadge: "🎆 தீபாவளி 2026 • சாத்தூர்",
    logoutSession: "வெளியேறவும்",

    // Categories
    Sparklers: "மத்தாப்பு",
    Rockets: "ராக்கெட்",
    Chakras: "சக்கரம்",
    "Flower Pots": "புஷ்வாணம்",
    "Atom Bombs": "அணுகுண்டு",
    "Combo Offer": "காம்போ ஆஃபர்",
    Others: "மற்றவை",
    all: "அனைத்தும்",

    // ProductList
    addToCart: "கார்ட்டில் சேர்",
    viewOffer: "பார்",
    items: "வகை",
    upTo: "வரை",
    off: "தள்ளுபடி",
    offLower: "தள்ளுபடி",
    noImage: "படம் இல்லை",
    solidIn: "இருப்பு",
    solidOut: "காலி",
    searchPlaceholder: "பட்டாசு அல்லது வகையைத் தேடு...",
    noProductsTitle: "பொருட்கள் இல்லை",
    comboPrefix: "காம்போ",

    // ContactUs
    brandDescription:
      "எங்கள் தரமான பட்டாசுகள் மற்றும் பண்டிகை தொகுப்புகளுடன் ஒவ்வொரு சிறப்பு நிகழ்விலும் ஒளி, மகிழ்ச்சி மற்றும் கொண்டாட்டத்தை வழங்குகிறோம்.",
    contactUsHeading: "தொடர்பு கொள்ள",
    addressHeading: "முகவரி",
    findUsHeading: "எங்களை கண்டறிய",
  },
} as const;

export type TranslationKey = keyof typeof TRANSLATIONS.en;

interface LanguageContextType {
  language: AppLanguage;
  isTamil: boolean;
  setLanguage: (lang: AppLanguage) => void;
  toggleLanguage: () => void;
  t: (key: TranslationKey) => string;
  translateCategory: (category: string) => string;
}

const LanguageContext = createContext<LanguageContextType>({
  language: "en",
  isTamil: false,
  setLanguage: () => {},
  toggleLanguage: () => {},
  t: (key) => TRANSLATIONS.en[key],
  translateCategory: (category) => category,
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<AppLanguage>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved === "ta" ? "ta" : "en";
    } catch {
      return "en";
    }
  });

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // Ignore storage errors
    }
  }, [language]);

  const setLanguage = useCallback((lang: AppLanguage) => {
    setLanguageState(lang);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => (prev === "en" ? "ta" : "en"));
  }, []);

  const t = useCallback(
    (key: TranslationKey): string => TRANSLATIONS[language][key] ?? TRANSLATIONS.en[key],
    [language]
  );

  const translateCategory = useCallback(
    (category: string): string => {
      if (language !== "ta") return category;
      const dict = TRANSLATIONS.ta as Record<string, string>;
      return dict[category] || category;
    },
    [language]
  );

  return (
    <LanguageContext.Provider
      value={{
        language,
        isTamil: language === "ta",
        setLanguage,
        toggleLanguage,
        t,
        translateCategory,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
