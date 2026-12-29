interface BrandMarkProps {
  compact?: boolean;
  showDepartment?: boolean;
}

export function CadburyLogoLockup({ compact = false, showDepartment = true }: BrandMarkProps) {
  return (
    <div className="flex flex-col items-start gap-1.5 select-none">
      <div
        className={`inline-block rounded-lg border border-white/85 ${
          compact ? 'px-3 py-1' : 'px-4 py-1.5'
        }`}
      >
        <span
          className={`font-display font-light lowercase tracking-wide text-white leading-none ${
            compact ? 'text-base' : 'text-xl sm:text-2xl'
          }`}
        >
          cadbury sixth form college
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-white/95">
        <span className={`${compact ? 'text-[10px]' : 'text-[11px]'} tracking-[0.16em] uppercase font-medium`}>
          SERVING THE CITY OF BIRMINGHAM
        </span>
        {showDepartment && (
          <>
            <span aria-hidden="true" className="text-white/60">·</span>
            <span className={`${compact ? 'text-[10px]' : 'text-xs'} text-white/90`}>
              Young People&apos;s Academy · Digital Department
            </span>
          </>
        )}
      </div>
      {!compact && (
        <p className="text-xs text-white/90 font-medium">
          Proud to be part of <span className="font-semibold tracking-wide">THE SANDWELL COLLEGES</span>
        </p>
      )}
    </div>
  );
}
