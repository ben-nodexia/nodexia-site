import { BRAND, whatsappLink } from '../lib/brand';
import Logo from './Logo';
import { InstagramIcon, FacebookIcon, WhatsAppIcon, GitHubIcon } from './SocialIcons';

const services = ['Sites vitrine', 'Boutiques en ligne', 'Applications mobiles', 'Applications web', 'Systèmes sur mesure', 'Maintenance'];
const navigation = [
  { label: 'Accueil', href: '/#accueil' },
  { label: 'Services', href: '/#services' },
  { label: 'Tarifs', href: '/#tarifs' },
  { label: 'Projets', href: '/#projets' },
  { label: 'Newsletter', href: '/newsletter' },
  { label: 'FAQ', href: '/#faq' },
  { label: 'Contact', href: '/#contact' },
];
const socials = [
  { label: 'Instagram', href: BRAND.instagram.url, icon: <InstagramIcon /> },
  { label: 'Facebook', href: BRAND.facebook.url, icon: <FacebookIcon /> },
  { label: 'GitHub', href: BRAND.github.url, icon: <GitHubIcon /> },
  { label: 'Chaîne WhatsApp', href: BRAND.whatsappChannel, icon: <WhatsAppIcon /> },
];

export default function Footer() {
  return (
    <footer className="nx-footer">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid sm:grid-cols-2 lg:grid-cols-4 gap-10">
        <div>
          <Logo variant="dark" alt={BRAND.name} className="h-24 w-auto mb-4" width={113} height={96} lazy />
          <p className="nx-accent text-lg mb-2">{BRAND.slogan}.</p>
          <p className="text-sm nx-muted-dark mb-5">Développement web, applications, services et systèmes informatiques en ligne.</p>
          <div className="flex gap-3">
            {socials.map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={s.label}
                className="w-11 h-11 rounded-full border-[3px] border-current flex items-center justify-center hover:bg-[var(--nx-footer-fg)] hover:text-[var(--nx-footer-bg)] transition-colors"
              >
                {s.icon}
              </a>
            ))}
          </div>
        </div>

        <div>
          <h3 className="font-display font-black uppercase tracking-widest text-sm mb-4">Services</h3>
          <ul className="space-y-2 text-sm nx-muted-dark">
            {services.map((item) => (
              <li key={item}><a href="/#services" className="hover:text-[var(--nx-footer-fg)] transition-colors">{item}</a></li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="font-display font-black uppercase tracking-widest text-sm mb-4">Navigation</h3>
          <ul className="space-y-2 text-sm nx-muted-dark">
            {navigation.map((item) => (
              <li key={item.href}><a href={item.href} className="hover:text-[var(--nx-footer-fg)] transition-colors">{item.label}</a></li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="font-display font-black uppercase tracking-widest text-sm mb-4">Contact</h3>
          <ul className="space-y-2 text-sm nx-muted-dark">
            <li><a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="hover:text-[var(--nx-footer-fg)] transition-colors">WhatsApp : {BRAND.whatsappDisplay}</a></li>
            <li><a href={`mailto:${BRAND.email}`} className="hover:text-[var(--nx-footer-fg)] transition-colors break-all">{BRAND.email}</a></li>
            <li>Service 100 % en ligne</li>
            <li>{BRAND.hours}</li>
          </ul>
        </div>
      </div>
      <div className="border-t-2 border-current/15">
        <p className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 text-sm nx-muted-dark text-center">
          © {new Date().getFullYear()} {BRAND.name}. Tous droits réservés.
        </p>
      </div>
    </footer>
  );
}
