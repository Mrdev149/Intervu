export default function Logo({ compact = false, className = '' }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <svg
        className="w-8 h-8 flex-shrink-0"
        viewBox="0 0 32 32"
        fill="none"
        aria-label="InterviewAI"
      >
        <defs>
          <linearGradient id="interviewai-logo" x1="5" y1="27" x2="27" y2="5" gradientUnits="userSpaceOnUse">
            <stop stopColor="#3b82f6" />
            <stop offset="0.52" stopColor="#6d5dfc" />
            <stop offset="1" stopColor="#a855f7" />
          </linearGradient>
        </defs>
        <path
          d="M5.2 24.7 12.8 7.1c.7-1.6 2.6-2.2 4.1-1.4 1.5.8 2 2.7 1.2 4.2l-7.5 17.3"
          stroke="url(#interviewai-logo)"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="m15.5 24.7 7.6-17.6c.7-1.6 2.6-2.2 4.1-1.4 1.5.8 2 2.7 1.2 4.2l-7.5 17.3"
          stroke="url(#interviewai-logo)"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </svg>
      {!compact && (
        <span className="font-display font-bold text-lg text-white">InterviewAI</span>
      )}
    </div>
  );
}
