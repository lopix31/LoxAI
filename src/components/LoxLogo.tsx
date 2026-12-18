interface LoxLogoProps {
  compact?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function LoxLogo({ compact = false, size = 'md' }: LoxLogoProps) {
  const iconSize = size === 'sm' ? 'size-7' : size === 'lg' ? 'size-11' : 'size-8';

  return (
    <div className="flex items-center gap-2.5 select-none">
      <img
        src={`${import.meta.env.BASE_URL}favicon.png`}
        alt="LoxAI"
        className={`${iconSize} shrink-0 rounded-lg object-contain`}
      />
      {!compact && (
        <div className="leading-none">
          <div className="font-display text-[22px] tracking-tight text-foreground">LoxAI</div>
          <div className="mt-0.5 text-[10px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
            Senin zekâ ortağın
          </div>
        </div>
      )}
    </div>
  );
}
