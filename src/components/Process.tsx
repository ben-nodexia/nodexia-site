import { MessageSquare, FileSearch, Rocket, ThumbsUp } from 'lucide-react';
import { tone } from '../lib/tone';

const steps = [
  { icon: <MessageSquare className="w-6 h-6" />, title: 'Vous nous écrivez', description: 'Décrivez votre besoin sur WhatsApp ou via le formulaire, même en quelques mots.' },
  { icon: <FileSearch className="w-6 h-6" />, title: 'Devis gratuit', description: 'Nous vous envoyons rapidement un devis clair et détaillé.' },
  { icon: <Rocket className="w-6 h-6" />, title: 'Réalisation', description: 'Nous construisons votre projet et vous tenons informé à chaque étape.' },
  { icon: <ThumbsUp className="w-6 h-6" />, title: 'Livraison & suivi', description: 'Votre projet est en ligne, avec un support après livraison inclus.' },
];

export default function Process() {
  return (
    <section className="relative py-24 bg-mist">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-14">
          <span className="nx-chip nx-tone-3 mb-4">Comment ça marche</span>
          <h2 className="nx-title text-3xl sm:text-4xl lg:text-5xl mb-4">Simple comme 1, 2, 3, 4</h2>
          <p className="nx-muted text-lg max-w-2xl mx-auto">Un processus clair, de votre idée jusqu'à la mise en ligne.</p>
        </div>

        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map((step, index) => (
            <li key={step.title} className={`nx-card p-6 relative ${tone(index)}`}>
              <span className="absolute -top-5 -right-3 w-12 h-12 rounded-full nx-fill border-[4px] border-paper outline outline-[3px] outline-ink flex items-center justify-center font-display font-black">
                {index + 1}
              </span>
              <span className="nx-icon mb-5">{step.icon}</span>
              <h3 className="font-display font-black uppercase tracking-wide text-lg mb-2">{step.title}</h3>
              <p className="text-sm nx-muted leading-relaxed">{step.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
