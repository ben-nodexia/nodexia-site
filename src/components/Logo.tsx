// Logo Nodexia : version principale en mode clair, version « dark » en mode sombre.
interface Props { className?: string; width: number; height: number; alt?: string; lazy?: boolean; variant?: 'auto' | 'dark' }

export default function Logo({ className = '', width, height, alt = 'Nodexia', lazy, variant = 'auto' }: Props) {
  const common = { width, height, loading: lazy ? ('lazy' as const) : undefined, decoding: 'async' as const };
  if (variant === 'dark') return <img src="/brand/nodexia-logo-dark-transparent.svg" alt={alt} className={className} {...common} />;
  return (
    <>
      <img src="/brand/nodexia-logo-transparent.svg" alt={alt} className={`nx-only-light ${className}`} {...common} />
      <img src="/brand/nodexia-logo-dark-transparent.svg" alt={alt} className={`nx-only-dark ${className}`} {...common} />
    </>
  );
}
