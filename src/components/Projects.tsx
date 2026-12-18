import { Gamepad2, Globe, Smartphone, ArrowUpRight, Plus } from 'lucide-react';
import { tone } from '../lib/tone';
import { PROJECTS, type Project } from '../lib/projects';
import { BRAND, whatsappLink } from '../lib/brand';

const ICONS = { game: Gamepad2, web: Globe, app: Smartphone };
const STATUS = { 'en-ligne': 'En ligne', 'en-developpement': 'En développement' };

function ProjectCard({ project, index }: { project: Project; index: number }) {
  const Icon = ICONS[project.icon];
  const live = Boolean(project.url);
  const external = live && project.url!.startsWith('http');
  const hasSeparateLiveUrl = Boolean(project.liveUrl && project.url?.startsWith('/projets/'));

  return (
    <article className={`nx-card nx-card-hover overflow-hidden flex flex-col ${tone(index + 2)}`}>
      <div
        className={`relative bg-mist border-b-[3px] border-ink flex items-center justify-center overflow-hidden ${
          project.image ? 'aspect-[16/10]' : 'h-44'
        }`}
      >
        {project.image ? (
          <img
            src={project.image}
            alt={`${project.title} — ${project.category}`}
            width={800}
            height={500}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <>
            <div className="absolute inset-0 nx-dots" aria-hidden="true" />
            <Icon className="relative w-20 h-20" strokeWidth={1.75} aria-hidden="true" />
          </>
        )}
        <span className="absolute top-4 left-4 nx-chip !text-[0.65rem] !py-1">{project.category}</span>
        <span
          className={`absolute top-4 right-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border-2 border-ink ${
            project.status === 'en-ligne' ? 'bg-mint text-[#151515]' : 'bg-sun text-[#151515]'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full bg-[#151515] ${project.status === 'en-ligne' ? '' : 'animate-pulse'}`}
          />
          {STATUS[project.status]}
        </span>
      </div>
      <div className="p-6 flex flex-col flex-1">
        <h3 className="font-display font-black uppercase tracking-wide text-xl mb-2">{project.title}</h3>
        <p className="nx-muted text-sm leading-relaxed mb-4">{project.description}</p>
        <ul className="flex flex-wrap gap-2 mb-6">
          {project.tags.map((tag, i) => (
            <li key={tag} className={`px-2.5 py-0.5 rounded-full border-2 nx-border-tone text-xs font-bold ${tone(i)}`}>
              {tag}
            </li>
          ))}
        </ul>
        <div className="mt-auto flex flex-col gap-2">
          {live ? (
            <a
              href={project.url}
              target={external ? '_blank' : undefined}
              rel={external ? 'noopener noreferrer' : undefined}
              className="nx-btn nx-btn-primary w-full"
            >
              {external ? 'Voir le projet' : project.url!.startsWith('/projets/') ? 'Voir la fiche' : 'Voir le site'}{' '}
              <ArrowUpRight className="w-4 h-4" />
            </a>
          ) : (
            <span className="nx-btn nx-btn-ghost w-full" aria-disabled="true">
              Bientôt disponible
            </span>
          )}
          {hasSeparateLiveUrl && (
            <a
              href={project.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="nx-btn nx-btn-ghost !py-2.5 !text-xs w-full"
            >
              Accéder directement au site <ArrowUpRight className="w-4 h-4" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

export default function Projects() {
  return (
    <section id="projets" className="relative py-24 bg-mist">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-14">
          <span className="nx-chip nx-tone-5 mb-4">Nos projets</span>
          <h2 className="nx-title text-3xl sm:text-4xl lg:text-5xl mb-4">Ce que nous construisons</h2>
          <p className="nx-muted text-lg max-w-2xl mx-auto">
            Nos propres créations : la preuve de ce que nous pouvons faire pour vous.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {PROJECTS.map((project, index) => (
            <ProjectCard key={project.title} project={project} index={index} />
          ))}
          <a
            href={whatsappLink(`Bonjour ${BRAND.name} ! 👋 J'aimerais vous confier un projet.`)}
            target="_blank"
            rel="noopener noreferrer"
            className="nx-card nx-card-hover border-dashed flex flex-col items-center justify-center text-center p-10 min-h-72"
          >
            <span className="nx-icon nx-tone-1 mb-5">
              <Plus className="w-6 h-6" />
            </span>
            <span className="font-display font-black uppercase tracking-wide text-xl mb-2">Votre projet ici</span>
            <span className="nx-accent text-2xl">On commence quand vous voulez.</span>
          </a>
        </div>
      </div>
    </section>
  );
}
