import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { resumeAPI, interviewAPI } from '../../utils/api';
import toast from 'react-hot-toast';
import clsx from 'clsx';

const types = [
  { id: 'mixed',     label: 'Mixed',     desc: 'Technical + Behavioral (Recommended)', icon: '🎯' },
  { id: 'technical', label: 'Technical', desc: 'Focus on coding & system design',       icon: '💻' },
  { id: 'behavioral',label: 'Behavioral',desc: 'STAR questions, leadership, teamwork',  icon: '🤝' },
];

const difficulties = [
  { id: 'easy',   label: 'Entry Level', desc: 'Fundamentals & basics',     color: 'text-green-400' },
  { id: 'medium', label: 'Mid Level',   desc: 'Practical application',      color: 'text-amber-400' },
  { id: 'hard',   label: 'Senior',      desc: 'System design & advanced',   color: 'text-red-400' },
];

export default function NewInterviewPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryResumeId = searchParams.get('resumeId');

  const [resumes, setResumes]       = useState([]);
  const [selectedResume, setResume] = useState(queryResumeId || '');
  const [interviewType, setType]    = useState('mixed');
  const [difficulty, setDiff]       = useState('medium');
  const [jobRole, setJobRole]       = useState('');
  const [questions, setQuestions]   = useState(8);
  const [loading, setLoading]       = useState(false);

  useEffect(() => {
    resumeAPI.list().then((r) => {
      const processed = r.data.resumes.filter((r) => r.isProcessed);
      setResumes(processed);
      if (!selectedResume && processed.length > 0) setResume(processed[0]._id);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (queryResumeId) setResume(queryResumeId);
  }, [queryResumeId]);

  const handleStart = async () => {
    if (!selectedResume) return toast.error('Please select a resume first');
    setLoading(true);
    try {
      const res = await interviewAPI.create({
        resumeId:      selectedResume,
        interviewType,
        difficulty,
        jobRole:       jobRole.trim() || undefined,
        totalQuestions: questions,
      });
      toast.success('Interview created!');
      navigate(`/interview/${res.data.interview._id}/session`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create interview');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-white">New Interview</h1>
        <p className="text-slate-400 mt-1">Configure your mock interview session.</p>
      </div>

      <div className="space-y-6">
        {/* Resume Select */}
        <section className="bg-surface-card border border-surface-border rounded-2xl p-6">
          <h2 className="font-display font-semibold text-white mb-4">Select Resume</h2>
          {resumes.length === 0 ? (
            <div className="text-center py-6">
              <p className="text-slate-500 text-sm mb-3">No processed resumes found.</p>
              <a href="/resume" className="text-brand-400 text-sm hover:underline">Upload a resume first →</a>
            </div>
          ) : (
            <div className="space-y-2">
              {resumes.map((r) => (
                <label key={r._id}
                  className={clsx(
                    'flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors',
                    selectedResume === r._id
                      ? 'border-brand-500 bg-brand-600/10'
                      : 'border-surface-border hover:bg-surface-hover'
                  )}>
                  <input type="radio" name="resume" value={r._id} checked={selectedResume === r._id}
                    onChange={() => setResume(r._id)} className="sr-only" />
                  <div className={clsx(
                    'w-4 h-4 rounded-full border-2 flex-shrink-0 flex items-center justify-center',
                    selectedResume === r._id ? 'border-brand-500' : 'border-slate-600'
                  )}>
                    {selectedResume === r._id && (
                      <div className="w-2 h-2 rounded-full bg-brand-500" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-200">{r.originalName}</p>
                    <p className="text-xs text-slate-500">{r.parsed?.skills?.length || 0} skills detected</p>
                  </div>
                </label>
              ))}
            </div>
          )}
        </section>

        {/* Job Role */}
        <section className="bg-surface-card border border-surface-border rounded-2xl p-6">
          <h2 className="font-display font-semibold text-white mb-4">Target Role <span className="text-slate-500 font-normal text-sm">(optional)</span></h2>
          <input type="text" value={jobRole} onChange={(e) => setJobRole(e.target.value)}
            placeholder="e.g. Senior React Developer, Data Scientist..."
            className="w-full bg-surface border border-surface-border text-slate-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-colors" />
        </section>

        {/* Interview Type */}
        <section className="bg-surface-card border border-surface-border rounded-2xl p-6">
          <h2 className="font-display font-semibold text-white mb-4">Interview Type</h2>
          <div className="grid gap-2">
            {types.map((t) => (
              <label key={t.id}
                className={clsx(
                  'flex items-center gap-4 p-4 rounded-xl border cursor-pointer transition-colors',
                  interviewType === t.id ? 'border-brand-500 bg-brand-600/10' : 'border-surface-border hover:bg-surface-hover'
                )}>
                <input type="radio" name="type" checked={interviewType === t.id}
                  onChange={() => setType(t.id)} className="sr-only" />
                <span className="text-xl">{t.icon}</span>
                <div>
                  <p className="text-sm font-semibold text-slate-200">{t.label}</p>
                  <p className="text-xs text-slate-500">{t.desc}</p>
                </div>
              </label>
            ))}
          </div>
        </section>

        {/* Difficulty */}
        <section className="bg-surface-card border border-surface-border rounded-2xl p-6">
          <h2 className="font-display font-semibold text-white mb-4">Difficulty</h2>
          <div className="grid grid-cols-3 gap-3">
            {difficulties.map((d) => (
              <label key={d.id}
                className={clsx(
                  'flex flex-col items-center gap-1.5 p-4 rounded-xl border cursor-pointer transition-colors text-center',
                  difficulty === d.id ? 'border-brand-500 bg-brand-600/10' : 'border-surface-border hover:bg-surface-hover'
                )}>
                <input type="radio" name="diff" checked={difficulty === d.id}
                  onChange={() => setDiff(d.id)} className="sr-only" />
                <p className={clsx('text-sm font-semibold', d.color)}>{d.label}</p>
                <p className="text-xs text-slate-500">{d.desc}</p>
              </label>
            ))}
          </div>
        </section>

        {/* Number of Questions */}
        <section className="bg-surface-card border border-surface-border rounded-2xl p-6">
          <h2 className="font-display font-semibold text-white mb-4">
            Number of Questions: <span className="text-brand-400">{questions}</span>
          </h2>
          <input type="range" min={3} max={15} value={questions} onChange={(e) => setQuestions(+e.target.value)}
            className="w-full accent-brand-500" />
          <div className="flex justify-between text-xs text-slate-500 mt-1">
            <span>3 (Quick)</span><span>8 (Standard)</span><span>15 (Full)</span>
          </div>
        </section>

        {/* Start Button */}
        <button onClick={handleStart} disabled={loading || !selectedResume}
          className="w-full bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-bold py-4 rounded-2xl text-lg transition-colors flex items-center justify-center gap-3">
          {loading ? (
            <>
              <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
              </svg>
              Generating Questions...
            </>
          ) : (
            <>🚀 Start Interview</>
          )}
        </button>
      </div>
    </div>
  );
}

