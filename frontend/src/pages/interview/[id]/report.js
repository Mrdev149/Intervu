import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { evaluationAPI } from '../../../utils/api';
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { formatDistanceToNow } from 'date-fns';
import clsx from 'clsx';

const REC_STYLES = {
  strong_hire: { label: 'Strong Hire 🚀', bg: 'bg-green-400/10',  border: 'border-green-400/30', text: 'text-green-400' },
  hire:        { label: 'Hire ✅',         bg: 'bg-blue-400/10',   border: 'border-blue-400/30',  text: 'text-blue-400'  },
  borderline:  { label: 'Borderline 🤔',   bg: 'bg-amber-400/10',  border: 'border-amber-400/30', text: 'text-amber-400' },
  no_hire:     { label: 'Not Yet ❌',       bg: 'bg-red-400/10',    border: 'border-red-400/30',   text: 'text-red-400'   },
};

function ScoreRing({ score, size = 120 }) {
  const r = (size / 2) - 10;
  const circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;
  const color = score >= 75 ? '#22c55e' : score >= 50 ? '#f59e0b' : '#ef4444';

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="score-ring">
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#1e2738" strokeWidth="8" />
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth="8"
          strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
          style={{ transition: 'stroke-dasharray 1s ease' }} />
      </svg>
      <div className="absolute text-center">
        <p className="text-2xl font-display font-bold text-white">{score}</p>
        <p className="text-xs text-slate-500">/ 100</p>
      </div>
    </div>
  );
}

export default function ReportPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [report, setReport]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);

  useEffect(() => {
    if (!id) return;
    evaluationAPI.getReport(id)
      .then((r) => setReport(r.data.report))
      .catch(() => navigate('/dashboard'))
      .finally(() => setLoading(false));
  }, [id, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="text-slate-400 animate-pulse text-sm">Loading report...</div>
      </div>
    );
  }

  if (!report) return null;

  const rec = REC_STYLES[report.recommendation] || REC_STYLES.borderline;

  // Build radar chart data from question breakdown
  const radarData = [
    { subject: 'Relevance', A: report.questionBreakdown.reduce((s, q) => s + q.relevance, 0) / (report.questionBreakdown.length || 1) * 10 },
    { subject: 'Depth',     A: report.questionBreakdown.reduce((s, q) => s + q.depth, 0)     / (report.questionBreakdown.length || 1) * 10 },
    { subject: 'Clarity',   A: report.questionBreakdown.reduce((s, q) => s + q.clarity, 0)   / (report.questionBreakdown.length || 1) * 10 },
  ];

  const barData = report.questionBreakdown.map((q, i) => ({
    name: `Q${i + 1}`,
    score: (q.score / 10) * 100,
    type: q.type,
  }));

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="mb-8 flex items-start justify-between">
        <div>
          <Link to="/interview/history" className="text-slate-500 hover:text-slate-300 text-sm flex items-center gap-1 mb-3">
            ← Back to History
          </Link>
          <h1 className="text-3xl font-display font-bold text-white">{report.title}</h1>
          <p className="text-slate-400 mt-1 text-sm">
            {report.completedAt && formatDistanceToNow(new Date(report.completedAt), { addSuffix: true })} ·
            {' '}{report.duration ? `${Math.round(report.duration / 60)} min` : ''} ·
            {' '}{report.difficulty} difficulty
          </p>
        </div>
        <Link to="/interview/new"
          className="hidden md:flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors">
          + New Interview
        </Link>
      </div>

      {/* Score + Recommendation */}
      <div className="grid md:grid-cols-3 gap-4 mb-6">
        <div className="md:col-span-1 bg-surface-card border border-surface-border rounded-2xl p-6 flex flex-col items-center justify-center">
          <ScoreRing score={report.finalScore} size={140} />
          <p className="text-slate-400 text-sm mt-3">Overall Score</p>
        </div>

        <div className="md:col-span-2 bg-surface-card border border-surface-border rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className={clsx('inline-flex px-3 py-1.5 rounded-xl border text-sm font-semibold mb-3', rec.bg, rec.border, rec.text)}>
              {rec.label}
            </div>
            <p className="text-slate-300 text-sm leading-relaxed">{report.overallFeedback}</p>
          </div>

          {/* Integrity */}
          {report.integrity?.tabSwitchCount > 0 && (
            <div className="mt-4 flex items-center gap-2 text-xs text-amber-400 bg-amber-400/10 px-3 py-2 rounded-xl border border-amber-400/20">
              ⚠️ {report.integrity.tabSwitchCount} tab switch{report.integrity.tabSwitchCount > 1 ? 'es' : ''} detected during the interview
            </div>
          )}
        </div>
      </div>

      {/* Strengths + Areas */}
      <div className="grid md:grid-cols-2 gap-4 mb-6">
        <div className="bg-surface-card border border-surface-border rounded-2xl p-6">
          <h3 className="font-display font-semibold text-white mb-3 flex items-center gap-2">
            <span className="text-green-400">✓</span> Strengths
          </h3>
          <ul className="space-y-2">
            {(report.strengths || []).map((s, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                <span className="text-green-400 mt-0.5 flex-shrink-0">•</span>{s}
              </li>
            ))}
          </ul>
        </div>
        <div className="bg-surface-card border border-surface-border rounded-2xl p-6">
          <h3 className="font-display font-semibold text-white mb-3 flex items-center gap-2">
            <span className="text-amber-400">↑</span> Areas to Improve
          </h3>
          <ul className="space-y-2">
            {(report.areasForImprovement || []).map((s, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                <span className="text-amber-400 mt-0.5 flex-shrink-0">•</span>{s}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Charts */}
      <div className="grid md:grid-cols-2 gap-4 mb-6">
        {/* Score per question bar chart */}
        <div className="bg-surface-card border border-surface-border rounded-2xl p-6">
          <h3 className="font-display font-semibold text-white mb-4">Score Per Question</h3>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={barData} barSize={20}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2738" />
              <XAxis dataKey="name" stroke="#475569" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 100]} stroke="#475569" tick={{ fontSize: 11 }} />
              <Tooltip
                contentStyle={{ background: '#161b27', border: '1px solid #1e2738', borderRadius: 8 }}
                formatter={(v) => [`${v}%`, 'Score']}
              />
              <Bar dataKey="score" fill="#6171f3" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Radar chart */}
        <div className="bg-surface-card border border-surface-border rounded-2xl p-6">
          <h3 className="font-display font-semibold text-white mb-4">Performance Profile</h3>
          <ResponsiveContainer width="100%" height={160}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="#1e2738" />
              <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <Radar name="Score" dataKey="A" stroke="#6171f3" fill="#6171f3" fillOpacity={0.3} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Per-Question Breakdown */}
      <div className="bg-surface-card border border-surface-border rounded-2xl p-6 mb-6">
        <h3 className="font-display font-semibold text-white mb-4">Question Breakdown</h3>
        <div className="space-y-3">
          {report.questionBreakdown.map((q, i) => (
            <div key={i} className="border border-surface-border rounded-xl overflow-hidden">
              <button
                onClick={() => setExpanded(expanded === i ? null : i)}
                className="w-full flex items-center justify-between p-4 hover:bg-surface-hover transition-colors text-left">
                <div className="flex items-center gap-3">
                  <span className={clsx(
                    'text-xs font-medium px-2 py-0.5 rounded-md',
                    q.type === 'technical' ? 'bg-blue-400/10 text-blue-400' :
                    q.type === 'behavioral' ? 'bg-purple-400/10 text-purple-400' :
                    'bg-amber-400/10 text-amber-400'
                  )}>{q.type?.toUpperCase()}</span>
                  <span className="text-sm text-slate-300 line-clamp-1">{q.question}</span>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0 ml-3">
                  <span className={clsx(
                    'text-sm font-bold font-display',
                    q.score >= 7 ? 'text-green-400' : q.score >= 4 ? 'text-amber-400' : 'text-red-400'
                  )}>{q.score}/10</span>
                  <svg className={clsx('w-4 h-4 text-slate-500 transition-transform', expanded === i && 'rotate-180')}
                    fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </button>

              {expanded === i && (
                <div className="px-4 pb-4 border-t border-surface-border space-y-4 animate-fade-in">
                  {/* Sub-scores */}
                  <div className="grid grid-cols-3 gap-3 pt-3">
                    {[['Relevance', q.relevance], ['Depth', q.depth], ['Clarity', q.clarity]].map(([label, val]) => (
                      <div key={label} className="text-center">
                        <p className={clsx('text-lg font-bold font-display',
                          val >= 7 ? 'text-green-400' : val >= 4 ? 'text-amber-400' : 'text-red-400'
                        )}>{val}/10</p>
                        <p className="text-xs text-slate-500">{label}</p>
                      </div>
                    ))}
                  </div>

                  {/* Feedback */}
                  {q.feedback && (
                    <p className="text-sm text-slate-300 bg-surface rounded-lg p-3 leading-relaxed">{q.feedback}</p>
                  )}

                  {/* Answer */}
                  {q.answer && (
                    <div>
                      <p className="text-xs font-medium text-slate-500 mb-1.5">Your Answer</p>
                      <p className="text-sm text-slate-400 bg-surface rounded-lg p-3 leading-relaxed">{q.answer}</p>
                    </div>
                  )}

                  {/* Keywords */}
                  {q.keywords?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {q.keywords.map((k) => (
                        <span key={k} className="text-xs bg-green-400/10 text-green-400 px-2 py-0.5 rounded-md">{k}</span>
                      ))}
                      {q.missedKeywords?.map((k) => (
                        <span key={k} className="text-xs bg-red-400/10 text-red-400 px-2 py-0.5 rounded-md line-through">{k}</span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <Link to="/interview/new"
          className="flex-1 text-center bg-brand-600 hover:bg-brand-700 text-white font-bold py-4 rounded-2xl transition-colors">
          Practice Again 🚀
        </Link>
        <Link to="/dashboard"
          className="flex-1 text-center bg-surface-card hover:bg-surface-hover text-slate-300 font-semibold py-4 rounded-2xl border border-surface-border transition-colors">
          Dashboard
        </Link>
      </div>
    </div>
  );
}

