import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { evaluationAPI } from '../utils/api';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { formatDistanceToNow } from 'date-fns';
import {
  BarChart3,
  BadgeCheck,
  Bell,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Search,
  SlidersHorizontal,
  Target,
  Trophy,
} from 'lucide-react';

export default function DashboardPage() {
  const { user }  = useAuth();
  const [stats, setStats]     = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    evaluationAPI.getStats()
      .then((r) => setStats(r.data.stats))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const scoreColor = (s) =>
    s >= 75 ? '#22c55e' : s >= 50 ? '#f59e0b' : '#ef4444';

  const recLabel = {
    strong_hire: { label: 'Strong Hire',  color: 'text-green-400', bg: 'bg-green-400/10' },
    hire:        { label: 'Hire',         color: 'text-blue-400',  bg: 'bg-blue-400/10'  },
    borderline:  { label: 'Borderline',   color: 'text-amber-400', bg: 'bg-amber-400/10' },
    no_hire:     { label: 'No Hire',      color: 'text-red-400',   bg: 'bg-red-400/10'   },
  };

  const statCards = [
    { label: 'Total Interviews', value: stats?.total ?? 0, Icon: Target },
    { label: 'Completed', value: stats?.completed ?? 0, Icon: BadgeCheck },
    { label: 'Avg Score', value: stats ? `${stats.averageScore}%` : '0%', Icon: BarChart3 },
    { label: 'Best Score', value: stats ? `${stats.bestScore}%` : '0%', Icon: Trophy },
  ];

  return (
    <div className="py-8 px-6 xl:px-0 max-w-[1014px] mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between gap-6 mb-8">
        <div>
          <h1 className="text-[30px] leading-tight font-display font-bold text-white">
            Welcome back, {user?.name?.split(' ')[0]}
          </h1>
          <p className="text-slate-400 mt-1">Track your interview performance and improve over time.</p>
        </div>
        <div className="hidden lg:flex items-center gap-3">
          <label className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              type="search"
              placeholder="Search"
              className="w-[190px] bg-surface-card border border-surface-border rounded-lg py-2.5 pl-9 pr-3 text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-brand-500"
            />
          </label>
          <button aria-label="Notifications" className="w-10 h-10 rounded-lg border border-surface-border bg-surface-card text-slate-400 hover:text-white flex items-center justify-center">
            <Bell className="w-4 h-4" />
          </button>
          <button aria-label="Calendar" className="w-10 h-10 rounded-lg border border-surface-border bg-surface-card text-slate-400 hover:text-white flex items-center justify-center">
            <CalendarDays className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-3">
        {statCards.map(({ label, value, Icon }) => (
          <div key={label} className="bg-surface-card border border-surface-border rounded-xl p-5 min-h-[118px]">
            <Icon className="w-7 h-7 text-brand-400 mb-3" strokeWidth={1.6} />
            <div className="text-2xl leading-none font-display font-bold text-white">{loading ? '...' : value}</div>
            <div className="text-xs text-slate-500 mt-2">{label}</div>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-[1.06fr_1fr] gap-6 mb-8">
        {/* Score Trend Chart */}
        <div className="bg-surface-card border border-surface-border rounded-xl p-6 min-h-[258px]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-semibold text-white">Score Trend</h2>
            <div className="flex items-center gap-2">
              <button className="flex items-center gap-2 px-3 py-2 rounded-lg border border-surface-border text-xs text-slate-400">
                <CalendarDays className="w-3.5 h-3.5" />
                Last 30 days
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              <button className="flex items-center gap-2 px-3 py-2 rounded-lg border border-surface-border text-xs text-slate-400">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Filters
              </button>
            </div>
          </div>
          {stats?.scoreTrend?.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={stats.scoreTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#242424" />
                <XAxis dataKey="interview" stroke="#475569" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} stroke="#475569" tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ background: '#0d0d0d', border: '1px solid #242424', borderRadius: 8 }}
                  labelStyle={{ color: '#94a3b8' }}
                  itemStyle={{ color: '#6171f3' }}
                />
                <Line type="monotone" dataKey="score" stroke="#6171f3" strokeWidth={2.5}
                  dot={{ fill: '#6171f3', strokeWidth: 0, r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-slate-500 text-sm">
              Complete interviews to see your trend
            </div>
          )}
        </div>

        {/* Quick Start */}
        <div className="bg-surface-card border border-surface-border rounded-xl p-6 min-h-[258px] flex flex-col justify-between">
          <div>
            <h2 className="font-display font-semibold text-white mb-2">Start Practicing</h2>
            <p className="text-slate-400 text-sm mb-6">Upload your resume and start an AI-powered mock interview in minutes.</p>
          </div>
          <div className="space-y-3">
            <Link to="/interview/new"
              className="flex items-center justify-between w-full bg-brand-600 hover:bg-brand-700 text-white font-semibold px-5 py-3.5 rounded-xl transition-colors">
              <span>Start New Interview</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
            <Link to="/resume"
              className="flex items-center justify-between w-full bg-surface hover:bg-surface-hover text-slate-300 font-medium px-5 py-3 rounded-xl border border-surface-border transition-colors text-sm">
              <span>Manage Resumes</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Interviews */}
      {stats?.recentInterviews?.length > 0 && (
        <div className="bg-surface-card border border-surface-border rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-semibold text-white">Recent Interviews</h2>
            <Link to="/interview/history" className="text-brand-400 text-sm hover:text-brand-300">View all →</Link>
          </div>
          <div className="space-y-3">
            {stats.recentInterviews.map((interview) => {
              const rec = recLabel[interview.recommendation];
              return (
                <Link key={interview.id} to={`/interview/${interview.id}/report`}
                  className="flex items-center justify-between p-4 bg-surface rounded-xl hover:bg-surface-hover transition-colors border border-surface-border/50">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold"
                      style={{ background: `${scoreColor(interview.score)}20`, color: scoreColor(interview.score) }}>
                      {interview.score}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-200 capitalize">{interview.difficulty} difficulty</p>
                      <p className="text-xs text-slate-500">{formatDistanceToNow(new Date(interview.date), { addSuffix: true })}</p>
                    </div>
                  </div>
                  {rec && (
                    <span className={`text-xs font-medium px-2.5 py-1 rounded-lg ${rec.bg} ${rec.color}`}>
                      {rec.label}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

