'use client';

interface Props {
  message?: string;
  progress?: number; // 0~100, 지정하면 프로그레스바 표시
}

export default function SplashScreen({ message = '불러오는 중...', progress }: Props) {
  const progressValue = typeof progress === 'number'
    ? Math.min(100, Math.max(0, progress))
    : undefined;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-50">
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center">
        <div className="splash-mark relative isolate h-40 w-40 min-h-0">
          <img src="/images/splash.png" alt="당직ON" className="relative h-full w-full object-contain" />
        </div>
        <div role="status" className="mt-6 text-sm text-slate-600">{message}</div>

        <div
          className="mt-3 h-1 w-32 max-w-full shrink-0 overflow-hidden rounded-full bg-slate-200"
          role="progressbar"
          aria-label={message}
          aria-valuenow={progressValue}
        >
          <div
            className={`splash-fill h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-400 ${progressValue === undefined ? 'splash-sweep w-1/3' : ''}`}
            style={progressValue === undefined ? undefined : { width: `${progressValue}%` }}
          />
        </div>
      </div>

      <div className="flex shrink-0 justify-center px-6 pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        <img
          src="/images/ITI_logo.svg"
          alt="인천직업전문학교"
          width={628}
          height={99}
          className="h-auto w-44 max-w-full"
        />
      </div>

      <style jsx>{`
        .splash-mark::before {
          position: absolute;
          inset: -1.75rem;
          z-index: -1;
          background: radial-gradient(ellipse at center, rgb(34 211 238 / 24%), transparent 68%);
          content: '';
        }

        .splash-mark {
          animation: splash-enter 480ms cubic-bezier(0.2, 0.75, 0.3, 1) both;
        }

        .splash-fill {
          transition: width 200ms ease-out;
        }

        .splash-sweep {
          animation: splash-sweep 1.35s cubic-bezier(0.4, 0, 0.25, 1) infinite;
        }

        @keyframes splash-enter {
          from {
            opacity: 0.55;
            transform: translateY(8px) scale(0.96);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes splash-sweep {
          from { transform: translateX(-100%); }
          to { transform: translateX(300%); }
        }

        @media (prefers-reduced-motion: reduce) {
          .splash-mark,
          .splash-sweep {
            animation: none;
          }
          .splash-fill {
            transition: none;
          }
        }
      `}</style>
    </div>
  );
}
