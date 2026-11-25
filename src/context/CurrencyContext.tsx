import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

// Taux de conversion basés sur USD (mise à jour approximative)
// 1 USD = X devise locale
const exchangeRates: Record<string, number> = {
  USD: 1,
  EUR: 0.92,
  XAF: 605,      // Franc CFA CEMAC (Cameroun, Congo, Gabon, etc.)
  XOF: 605,      // Franc CFA BCEAO (Sénégal, Côte d'Ivoire, etc.)
  CDF: 2800,     // Franc Congolais (RDC)
  NGN: 1550,     // Naira Nigérian
  GHS: 15.5,     // Cedi Ghanéen
  KES: 153,      // Shilling Kenyan
  ZAR: 18.5,     // Rand Sud-Africain
  MAD: 10,       // Dirham Marocain
  TND: 3.1,      // Dinar Tunisien
  DZD: 135,      // Dinar Algérien
  EGP: 49,       // Livre Égyptienne
  GBP: 0.79,     // Livre Sterling
  CAD: 1.36,     // Dollar Canadien
  CHF: 0.88,     // Franc Suisse
};

// Prix de base en USD
export const basePricesUSD = {
  vitrineBasic: 80,
  vitrinePro: 160,
  ecommerce: 240,
  application: 320,
};

interface Currency {
  code: string;
  name: string;
  symbol: string;
  flag: string;
}

export const currencies: Currency[] = [
  { code: 'USD', name: 'Dollar US', symbol: '$', flag: '🇺🇸' },
  { code: 'EUR', name: 'Euro', symbol: '€', flag: '🇪🇺' },
  { code: 'CDF', name: 'Franc Congolais', symbol: 'FC', flag: '🇨🇩' },
  { code: 'XAF', name: 'Franc CFA (CEMAC)', symbol: 'FCFA', flag: '🇨🇲' },
  { code: 'XOF', name: 'Franc CFA (BCEAO)', symbol: 'FCFA', flag: '🇸🇳' },
  { code: 'NGN', name: 'Naira', symbol: '₦', flag: '🇳🇬' },
  { code: 'GHS', name: 'Cedi', symbol: '₵', flag: '🇬🇭' },
  { code: 'KES', name: 'Shilling Kenyan', symbol: 'KSh', flag: '🇰🇪' },
  { code: 'ZAR', name: 'Rand', symbol: 'R', flag: '🇿🇦' },
  { code: 'MAD', name: 'Dirham', symbol: 'DH', flag: '🇲🇦' },
  { code: 'TND', name: 'Dinar Tunisien', symbol: 'DT', flag: '🇹🇳' },
  { code: 'DZD', name: 'Dinar Algérien', symbol: 'DA', flag: '🇩🇿' },
  { code: 'EGP', name: 'Livre Égyptienne', symbol: 'E£', flag: '🇪🇬' },
  { code: 'GBP', name: 'Livre Sterling', symbol: '£', flag: '🇬🇧' },
  { code: 'CAD', name: 'Dollar Canadien', symbol: 'CA$', flag: '🇨🇦' },
  { code: 'CHF', name: 'Franc Suisse', symbol: 'CHF', flag: '🇨🇭' },
];

interface CurrencyContextType {
  currency: Currency;
  setCurrency: (currency: Currency) => void;
  convertPrice: (priceUSD: number) => string;
  formatPrice: (priceUSD: number) => { amount: string; symbol: string };
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrency] = useState<Currency>(currencies[2]); // CDF par défaut (RDC)

  // Détecter le pays de l'utilisateur au chargement
  useEffect(() => {
    const detectCountry = async () => {
      try {
        const response = await fetch('https://ipapi.co/json/');
        const data = await response.json();
        const countryCode = data.country_code;
        
        // Mapper le pays à la devise
        const countryToCurrency: Record<string, string> = {
          CD: 'CDF', // RDC
          CG: 'XAF', // Congo-Brazzaville
          CM: 'XAF', // Cameroun
          GA: 'XAF', // Gabon
          TD: 'XAF', // Tchad
          CF: 'XAF', // Centrafrique
          GQ: 'XAF', // Guinée Équatoriale
          SN: 'XOF', // Sénégal
          CI: 'XOF', // Côte d'Ivoire
          ML: 'XOF', // Mali
          BF: 'XOF', // Burkina Faso
          NE: 'XOF', // Niger
          TG: 'XOF', // Togo
          BJ: 'XOF', // Bénin
          GW: 'XOF', // Guinée-Bissau
          NG: 'NGN', // Nigeria
          GH: 'GHS', // Ghana
          KE: 'KES', // Kenya
          ZA: 'ZAR', // Afrique du Sud
          MA: 'MAD', // Maroc
          TN: 'TND', // Tunisie
          DZ: 'DZD', // Algérie
          EG: 'EGP', // Égypte
          GB: 'GBP', // Royaume-Uni
          FR: 'EUR', // France
          BE: 'EUR', // Belgique
          DE: 'EUR', // Allemagne
          CA: 'CAD', // Canada
          CH: 'CHF', // Suisse
          US: 'USD', // États-Unis
        };

        const currencyCode = countryToCurrency[countryCode] || 'USD';
        const detectedCurrency = currencies.find(c => c.code === currencyCode);
        if (detectedCurrency) {
          setCurrency(detectedCurrency);
        }
      } catch (error) {
        // En cas d'erreur, garder CDF par défaut
        console.log('Détection pays échouée, utilisation de CDF');
      }
    };

    detectCountry();
  }, []);

  const convertPrice = (priceUSD: number): string => {
    const rate = exchangeRates[currency.code] || 1;
    const convertedPrice = priceUSD * rate;
    
    // Formater le prix selon la devise
    if (currency.code === 'USD' || currency.code === 'EUR' || currency.code === 'GBP' || currency.code === 'CHF') {
      return convertedPrice.toFixed(0);
    }
    // Pour les grandes valeurs, arrondir aux milliers
    if (convertedPrice >= 1000) {
      return Math.round(convertedPrice / 1000) * 1000 + '';
    }
    return Math.round(convertedPrice) + '';
  };

  const formatPrice = (priceUSD: number) => {
    const amount = convertPrice(priceUSD);
    // Formatter avec séparateurs de milliers
    const formattedAmount = Number(amount).toLocaleString('fr-FR');
    return { amount: formattedAmount, symbol: currency.symbol };
  };

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, convertPrice, formatPrice }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (context === undefined) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return context;
}
