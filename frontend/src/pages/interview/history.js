import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { interviewAPI } from '../../utils/api';
import { formatDistanceToNow } from 'date-fns';
import clsx from 'clsx';

const REC = {
  strong_hire: { label: 'Strong Hire', color: 'text-green-400', bg: 'bg-green-400/10' },
  hire:        { label: 'Hire',        color: 'text-blue-400',  bg: 'bg-blue-400/10'  },
  borderline:  { label: 'Borderline',  color: 'text-amber-400', bg: 'bg-amber-400/10' },
  no_hire:     { label: 'No Hire',     color: 'text-red-400',   bg: 'bg-red-400/10'   },
};

export default function HistoryPage() {
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [page, setPage]             = useState(1);
  const [totalPages, setTotal]      = useState(1);
  const [filter, setFilter]         = useState('all');

  const fetchInterviews = async (p = 1, status = 'all') => {
    setLoading(true);
    try {
      const res = await interviewAPI.list({ page: p, limit: 10, status: status === 'all' ? undefined : status });
      setInterviews(res.data.interviews);
      setTotal(res.data.pages);
    } catch {}
    finally { setLoading(false); }
  };

  useEffect(() => { fetchInterviews(page, filter); }, [page, filter]);

  const scoreColor = (s) => s >= 75 ? 'text-green-400' : s >= 50 ? 'text-amber-400' : 'text-red-400';

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold text-white">Interview History</h1>
          <p className="text-slate-400 mt-1">Review your past sessions and track progress.</p>
        </div>
        <Link to="/interview/new"
          className="bg-brand-600 hover:bg-brand-700 text-black text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors">
          + New
        </Link>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-6">
        {['all', 'completed', 'in_progress'].map((f) => (
          <button key={f} onClick={() => { setFilter(f); setPage(1); }}
            className={clsx('px-4 py-1.5 rounded-lg text-sm font-medium transition-colors capitalize',
              filter === f ? 'bg-brand-600/20 text-brand-400 border border-brand-600/30' : 'text-slate-400 hover:text-slate-200 border border-surface-border hover:bg-surface-hover'
            )}>
            {f.replace('_', ' ')}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="bg-surface-card border border-surface-border rounded-2xl h-20 animate-pulse" />
          ))}
        </div>
      ) : interviews.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-slate-500">No interviews found.</p>
          <Link to="/interview/new" className="text-brand-400 text-sm mt-2 inline-block hover:underline">
            Start your first interview →
          </Link>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {interviews.map((interview) => {
              const rec = REC[interview.recommendation];
              return (
                <Link key={interview._id}
                  to={interview.status === 'completed'
                    ? `/interview/${interview._id}/report`
                    : `/interview/${interview._id}/session`}
                  className="flex items-center gap-4 bg-surface-card border border-surface-border rounded-2xl p-5 hover:bg-surface-hover transition-colors">

                  {/* Score bubble */}
                  <div className={clsx(
                    'w-12 h-12 rounded-xl flex items-center justify-center text-sm font-bold font-display flex-shrink-0',
                    interview.status === 'completed'
                      ? `bg-current/10 ${scoreColor(interview.finalScore)}`
                      : 'bg-amber-400/10 text-amber-400'
                  )}>
                    {interview.status === 'completed' ? interview.finalScore : '…'}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-200 truncate">
                      {interview.title || `${interview.difficulty} ${interview.interviewType} interview`}
                    </p>
                    <div className="flex items-center gap-3 mt-1 flex-wrap">
                      <span className={clsx('text-xs px-2 py-0.5 rounded-md capitalize',
                        interview.status === 'completed' ? 'bg-green-400/10 text-green-400' :
                        interview.status === 'in_progress' ? 'bg-amber-400/10 text-amber-400' :
                        'bg-slate-400/10 text-slate-400'
                      )}>{interview.status.replace('_', ' ')}</span>
                      <span className="text-xs text-slate-500 capitalize">{interview.difficulty}</span>
                      <span className="text-xs text-slate-500">
                        {formatDistanceToNow(new Date(interview.createdAt), { addSuffix: true })}
                      </span>
                    </div>
                  </div>

                  {rec && interview.status === 'completed' && (
                    <span className={clsx('text-xs font-medium px-2.5 py-1 rounded-lg flex-shrink-0', rec.bg, rec.color)}>
                      {rec.label}
                    </span>
                  )}

                  <svg className="w-4 h-4 text-slate-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
              );
            })}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-6">
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
                className="px-4 py-2 text-sm border border-surface-border rounded-xl text-slate-400 hover:bg-surface-hover disabled:opacity-40 transition-colors">
                ← Prev
              </button>
              <span className="px-4 py-2 text-sm text-slate-400">{page} / {totalPages}</span>
              <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                className="px-4 py-2 text-sm border border-surface-border rounded-xl text-slate-400 hover:bg-surface-hover disabled:opacity-40 transition-colors">
                Next →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

