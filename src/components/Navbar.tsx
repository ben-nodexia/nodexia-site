import { useState, useEffect } from 'react';
import { Menu, X } from 'lucide-react';
import CurrencySelector from './CurrencySelector';
import ThemeToggle from './ThemeToggle';
import Logo from './Logo';
import { BRAND, whatsappLink } from '../lib/brand';

const navLinks = [
  { label: 'Accueil', href: '#accueil' },
  { label: 'Services', href: '#services' },
  { label: 'Tarifs', href: '#tarifs' },
  { label: 'Projets', href: '#projets' },
  { label: 'Pourquoi nous', href: '#pourquoi' },
  { label: 'Newsletter', href: '/newsletter' },
  { label: 'FAQ', href: '#faq' },
  { label: 'Contact', href: '#contact' },
];

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled ? 'bg-paper border-b-[3px] border-ink py-2' : 'bg-transparent py-4'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4">
          <a href="#accueil" className="shrink-0" aria-label={`${BRAND.name} — accueil`}>
            <Logo alt={BRAND.name} className="h-16 w-auto" width={75} height={64} />
          </a>

          <div className="hidden lg:flex items-center gap-1">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="px-3 py-2 rounded-full font-bold text-sm hover:bg-ink hover:text-paper transition-colors"
              >
                {link.label}
              </a>
            ))}
          </div>

          <div className="hidden lg:flex items-center gap-3">
            <ThemeToggle />
            <CurrencySelector />
            <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="nx-btn nx-btn-primary !py-2.5 !px-5">
              Commander
            </a>
          </div>

          <div className="flex lg:hidden items-center gap-2">
            <ThemeToggle />
            <CurrencySelector />
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="w-11 h-11 inline-flex items-center justify-center rounded-full border-[3px] border-ink bg-paper"
              aria-label={isOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
              aria-expanded={isOpen}
            >
              {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {isOpen && (
          <div className="lg:hidden mt-3 nx-card p-3">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setIsOpen(false)}
                className="block px-4 py-3 rounded-xl font-bold hover:bg-ink hover:text-paper transition-colors"
              >
                {link.label}
              </a>
            ))}
            <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="nx-btn nx-btn-primary w-full mt-2">
              Nous contacter sur WhatsApp
            </a>
          </div>
        )}
      </div>
    </nav>
  );
}
