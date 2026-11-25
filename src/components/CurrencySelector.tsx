import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Globe } from 'lucide-react';
import { useCurrency, currencies } from '../context/CurrencyContext';

export default function CurrencySelector() {
  const { currency, setCurrency } = useCurrency();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 bg-paper border-[3px] border-ink rounded-full font-bold text-sm hover:bg-ink hover:text-paper transition-colors"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <Globe className="w-4 h-4" />
        <span className="text-lg">{currency.flag}</span>
        <span className="hidden sm:inline">{currency.code}</span>
        <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute top-full right-0 mt-2 w-64 nx-card text-ink overflow-hidden z-50 max-h-80 overflow-y-auto">
          <div className="p-2">
            <p className="text-xs nx-muted px-3 py-2 font-black font-display uppercase tracking-wider">
              Choisir votre devise
            </p>
            {currencies.map((cur) => (
              <button
                key={cur.code}
                onClick={() => {
                  setCurrency(cur);
                  setIsOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                  currency.code === cur.code
                    ? 'bg-ink text-paper'
                    : 'hover:bg-mist'
                }`}
              >
                <span className="text-xl">{cur.flag}</span>
                <div className="text-left flex-1">
                  <p className="font-bold text-sm">{cur.code}</p>
                  <p className="text-xs opacity-70">{cur.name}</p>
                </div>
                {currency.code === cur.code && (
                  <div className="w-2 h-2 rounded-full bg-paper" />
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
