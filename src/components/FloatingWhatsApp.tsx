import { whatsappLink } from '../lib/brand';
import { WhatsAppIcon } from './SocialIcons';

export default function FloatingWhatsApp() {
  return (
    <a
      href={whatsappLink()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Discuter sur WhatsApp"
      className="group fixed bottom-5 right-5 z-50 w-16 h-16 rounded-full bg-mint text-[#151515] border-[4px] border-paper outline outline-[3px] outline-ink flex items-center justify-center shadow-[5px_5px_0_rgba(17,17,17,0.25)] hover:-translate-y-1 transition-transform"
    >
      <WhatsAppIcon className="w-8 h-8" />
      <span className="pointer-events-none absolute right-full mr-3 whitespace-nowrap px-4 py-2 rounded-full bg-paper text-ink border-[3px] border-ink font-bold text-sm opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity">
        Discuter sur WhatsApp
      </span>
    </a>
  );
}
