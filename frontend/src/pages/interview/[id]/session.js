import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { interviewAPI } from '../../../utils/api';
import { useAudioRecorder } from '../../../hooks/useAudioRecorder';
import { useSpeechSynthesis } from '../../../hooks/useSpeechSynthesis';
import { useAntiCheat } from '../../../hooks/useAntiCheat';
import toast from 'react-hot-toast';
import clsx from 'clsx';

export default function InterviewSessionPage() {
  const navigate = useNavigate();
  const { id } = useParams();

  const [interview, setInterview]   = useState(null);
  const [currentQ, setCurrentQ]     = useState(null);
  const [qIndex, setQIndex]         = useState(0);
  const [inputMode, setInputMode]   = useState('text');
  const [textAnswer, setTextAnswer] = useState('');
  const [evaluation, setEvaluation] = useState(null);
  const [phase, setPhase]           = useState('loading');
  const [submitting, setSubmitting] = useState(false);
  const [tabWarning, setTabWarning] = useState(null);
  const [timeLeft, setTimeLeft]     = useState(120);

  const timerRef    = useRef(null);
  const interviewRef = useRef(null); // stable ref for interview data

  const recorder = useAudioRecorder();
  const tts      = useSpeechSynthesis();

  const { setWarningCallback } = useAntiCheat(id, { enabled: phase === 'answering' });

  useEffect(() => {
    setWarningCallback((msg, count) => {
      setTabWarning({ msg, count });
      if (count >= 3) toast.error('⚠️ Multiple tab switches detected');
      setTimeout(() => setTabWarning(null), 4000);
    });
  }, [setWarningCallback]);

  // Load interview once id is ready
  useEffect(() => {
    if (!id) return;
    interviewAPI.getById(id)
      .then((r) => {
        setInterview(r.data.interview);
        interviewRef.current = r.data.interview;
        if (r.data.interview.status === 'completed') {
          navigate(`/interview/${id}/report`, { replace: true });
        } else {
          setPhase('ready');
        }
      })
      .catch(() => toast.error('Interview not found'));
  }, [id, navigate]);

  // Cleanup timer on unmount
  useEffect(() => () => clearInterval(timerRef.current), []);

  const startTimer = useCallback(() => {
    clearInterval(timerRef.current);
    setTimeLeft(120);
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) { clearInterval(timerRef.current); return 0; }
        return t - 1;
      });
    }, 1000);
  }, []);

  const loadQuestion = useCallback(async (idx) => {
    setPhase('question');
    setEvaluation(null);
    setTextAnswer('');
    // Reset recorder without calling hook methods in dep array
    recorder.reset();
    tts.cancel();

    try {
      const res = await interviewAPI.getQuestion(id, idx);
      const q   = res.data.question;
      setCurrentQ(q);

      // Always browser TTS now
      if (res.data.audio?.clientTTS?.text) {
        tts.speak(res.data.audio.clientTTS.text, {
          onEnd: () => setPhase('answering'),
        });
        // Safety fallback: if TTS doesn't fire onEnd within 8s, move on anyway
        setTimeout(() => setPhase((p) => p === 'question' ? 'answering' : p), 8000);
      } else {
        setPhase('answering');
      }

      startTimer();
    } catch (err) {
      console.error(err);
      toast.error('Failed to load question — skipping');
      setPhase('answering');
    }
  }, [id, startTimer]); // recorder/tts excluded from deps intentionally (stable refs)

  const startInterview = async () => {
    try {
      await interviewAPI.start(id);
      setQIndex(0);
      loadQuestion(0);
    } catch {
      toast.error('Failed to start interview');
    }
  };

  const submitTextAnswer = async () => {
    if (!textAnswer.trim()) return toast.error('Please type your answer first');
    clearInterval(timerRef.current);
    setSubmitting(true);
    try {
      const res = await interviewAPI.submitAnswer(id, {
        questionId:    currentQ.id,
        answer:        textAnswer,
        questionIndex: qIndex,
        timeTaken:     120 - timeLeft,
      });
      setEvaluation(res.data.evaluation);
      setPhase('evaluated');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to submit answer');
    } finally {
      setSubmitting(false);
    }
  };

  const submitVoiceAnswer = async () => {
    if (!recorder.audioBlob) return toast.error('No recording found');
    clearInterval(timerRef.current);
    setSubmitting(true);

    const formData = new FormData();
    formData.append('audio',         recorder.audioBlob, 'answer.webm');
    formData.append('questionId',    currentQ.id);
    formData.append('questionIndex', qIndex);
    formData.append('timeTaken',     120 - timeLeft);

    try {
      const res = await interviewAPI.submitAudio(id, formData);
      setTextAnswer(res.data.transcription || '');
      setEvaluation(res.data.evaluation);
      setPhase('evaluated');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to process audio');
    } finally {
      setSubmitting(false);
    }
  };

  const goToNext = useCallback(async () => {
    const iv        = interviewRef.current || interview;
    const nextIdx   = qIndex + 1;
    const totalQs   = iv?.questions?.length || 0;

    if (nextIdx >= totalQs) {
      try {
        await interviewAPI.complete(id);
        navigate(`/interview/${id}/report`);
      } catch {
        toast.error('Failed to complete interview');
      }
    } else {
      setQIndex(nextIdx);
      loadQuestion(nextIdx);
    }
  }, [id, qIndex, interview, loadQuestion, router]);

  // ── Render ────────────────────────────────────────────────────────────────
  if (phase === 'loading') {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-400">
          <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
          </svg>
          Loading interview...
        </div>
      </div>
    );
  }

  const totalQs    = interview?.questions?.length || 0;
  const progress   = totalQs > 0 ? (qIndex / totalQs) * 100 : 0;
  const timerColor = timeLeft <= 30 ? 'text-red-400' : timeLeft <= 60 ? 'text-amber-400' : 'text-slate-400';
  const scoreColor = (s) => s >= 7 ? 'text-green-400' : s >= 4 ? 'text-amber-400' : 'text-red-400';

  return (
    <div className="min-h-screen bg-surface flex flex-col">

      {/* Top bar */}
      <div className="fixed top-0 left-0 right-0 z-50 bg-surface-card/95 backdrop-blur border-b border-surface-border px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center">
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18" />
            </svg>
          </div>
          <p className="text-sm font-medium text-white truncate max-w-[200px]">
            {interview?.title || 'Mock Interview'}
          </p>
        </div>
        <div className="flex items-center gap-4">
          {phase === 'answering' && (
            <span className={clsx('font-mono text-sm font-bold', timerColor)}>
              {String(Math.floor(timeLeft / 60)).padStart(2, '0')}:{String(timeLeft % 60).padStart(2, '0')}
            </span>
          )}
          <span className="text-xs text-slate-500 bg-surface px-2.5 py-1 rounded-lg border border-surface-border">
            {qIndex + 1} / {totalQs}
          </span>
        </div>
      </div>

      {/* Progress bar */}
      <div className="fixed top-[57px] left-0 right-0 h-0.5 bg-surface-border z-40">
        <div className="h-full bg-brand-500 transition-all duration-500" style={{ width: `${progress}%` }} />
      </div>

      {/* Anti-cheat warning */}
      {tabWarning && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-red-900/90 border border-red-500 text-red-200 px-5 py-2.5 rounded-xl text-sm font-medium animate-slide-up">
          ⚠️ {tabWarning.msg}
        </div>
      )}

      {/* Content */}
      <div className="flex-1 pt-20 pb-8 px-4 md:px-6 max-w-3xl mx-auto w-full">

        {/* ── READY ── */}
        {phase === 'ready' && (
          <div className="flex flex-col items-center justify-center min-h-[60vh] text-center animate-fade-in">
            <div className="w-20 h-20 rounded-3xl bg-brand-600/20 flex items-center justify-center mb-6 text-4xl">🎯</div>
            <h2 className="text-3xl font-display font-bold text-white mb-2">Ready to Begin?</h2>
            <p className="text-slate-400 mb-1">{totalQs} questions · {interview?.difficulty} difficulty · {interview?.interviewType}</p>
            <p className="text-slate-500 text-sm mb-8 max-w-sm">You have 2 minutes per question. AI evaluates each answer in real time.</p>
            <div className="w-full max-w-xs space-y-3">
              <div className="flex gap-2">
                {['text', 'voice'].map((m) => (
                  <button key={m} onClick={() => setInputMode(m)}
                    className={clsx('flex-1 py-2.5 rounded-xl text-sm font-medium border transition-colors',
                      inputMode === m
                        ? 'border-brand-500 bg-brand-600/20 text-brand-400'
                        : 'border-surface-border text-slate-400 hover:bg-surface-hover')}>
                    {m === 'text' ? '⌨️ Type answers' : '🎙️ Voice answers'}
                  </button>
                ))}
              </div>
              <button onClick={startInterview}
                className="w-full bg-brand-600 hover:bg-brand-700 text-white font-bold py-4 rounded-2xl text-lg transition-colors">
                Start Interview 🚀
              </button>
            </div>
          </div>
        )}

        {/* ── QUESTION / ANSWERING ── */}
        {(phase === 'question' || phase === 'answering') && currentQ && (
          <div className="animate-fade-in">
            <div className="flex items-center gap-2 mb-4">
              <span className={clsx('text-xs font-semibold px-2.5 py-1 rounded-lg',
                currentQ.type === 'technical'  ? 'bg-blue-400/10 text-blue-400' :
                currentQ.type === 'behavioral' ? 'bg-purple-400/10 text-purple-400' :
                                                 'bg-amber-400/10 text-amber-400')}>
                {currentQ.type?.toUpperCase()}
              </span>
              <span className="text-xs text-slate-500">Q{currentQ.number} of {currentQ.total}</span>
            </div>

            <div className="bg-surface-card border border-surface-border rounded-2xl p-6 mb-5">
              {tts.isSpeaking && (
                <div className="flex items-center gap-2 mb-3">
                  <div className="flex items-end gap-0.5 h-4">
                    {[...Array(8)].map((_, i) => (
                      <div key={i} className="waveform-bar w-0.5 bg-brand-400 rounded-full h-full" />
                    ))}
                  </div>
                  <span className="text-xs text-brand-400">Reading question…</span>
                </div>
              )}
              <p className="text-lg text-slate-100 leading-relaxed font-medium">{currentQ.text}</p>
            </div>

            {phase === 'answering' && (
              <>
                <div className="flex gap-2 mb-4">
                  {['text', 'voice'].map((m) => (
                    <button key={m} onClick={() => { setInputMode(m); recorder.reset(); }}
                      className={clsx('px-4 py-1.5 rounded-lg text-sm font-medium border transition-colors',
                        inputMode === m
                          ? 'border-brand-500 bg-brand-600/20 text-brand-400'
                          : 'border-surface-border text-slate-400 hover:bg-surface-hover')}>
                      {m === 'text' ? '⌨️ Type' : '🎙️ Voice'}
                    </button>
                  ))}
                </div>

                {inputMode === 'text' ? (
                  <div>
                    <textarea
                      value={textAnswer}
                      onChange={(e) => setTextAnswer(e.target.value)}
                      placeholder="Type your answer here…"
                      rows={6}
                      className="w-full bg-surface-card border border-surface-border text-slate-100 rounded-xl p-4 text-sm focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 resize-none transition-colors"
                    />
                    <div className="flex gap-3 mt-3">
                      <button onClick={submitTextAnswer} disabled={submitting || !textAnswer.trim()}
                        className="flex-1 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2">
                        {submitting ? (
                          <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg> Evaluating…</>
                        ) : 'Submit Answer'}
                      </button>
                      <button onClick={goToNext} disabled={submitting}
                        className="px-4 py-3 text-slate-400 hover:text-slate-200 text-sm border border-surface-border rounded-xl hover:bg-surface-hover transition-colors disabled:opacity-40">
                        Skip
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center">
                    {recorder.error && (
                      <p className="text-red-400 text-sm mb-4 bg-red-400/10 px-4 py-2 rounded-xl">{recorder.error}</p>
                    )}

                    {!recorder.isRecording && !recorder.audioBlob ? (
                      <button onClick={recorder.startRecording}
                        className="w-24 h-24 rounded-full bg-brand-600 hover:bg-brand-700 text-white flex flex-col items-center justify-center gap-1.5 transition-all hover:scale-105 mx-auto mb-4">
                        <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                            d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 016 0v6a3 3 0 01-3 3z" />
                        </svg>
                        <span className="text-xs font-medium">Tap to Record</span>
                      </button>
                    ) : recorder.isRecording ? (
                      <div className="flex flex-col items-center gap-4 mb-4">
                        <button onClick={recorder.stopRecording}
                          className="w-24 h-24 rounded-full bg-red-600 hover:bg-red-700 text-white flex flex-col items-center justify-center gap-1.5 animate-recording mx-auto">
                          <div className="w-6 h-6 rounded bg-white" />
                          <span className="text-xs font-medium">Stop</span>
                        </button>
                        <span className="text-red-400 text-sm font-mono animate-pulse">
                          ● {recorder.formattedDuration}
                        </span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-3 mb-4">
                        <audio src={recorder.audioUrl} controls className="w-full max-w-xs" />
                        <div className="flex gap-2">
                          <button onClick={recorder.reset}
                            className="px-4 py-2 text-sm border border-surface-border text-slate-400 rounded-xl hover:bg-surface-hover transition-colors">
                            Re-record
                          </button>
                          <button onClick={submitVoiceAnswer} disabled={submitting}
                            className="px-6 py-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold rounded-xl transition-colors flex items-center gap-2">
                            {submitting ? (
                              <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg> Transcribing…</>
                            ) : 'Submit Recording'}
                          </button>
                        </div>
                      </div>
                    )}

                    <button onClick={goToNext} className="text-slate-500 hover:text-slate-300 text-sm">
                      Skip this question
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ── EVALUATED ── */}
        {phase === 'evaluated' && evaluation && (
          <div className="animate-slide-up">
            <div className="text-center mb-5">
              <p className={clsx('text-5xl font-display font-bold mb-1', scoreColor(evaluation.score))}>
                {evaluation.score}/10
              </p>
              <p className="text-slate-400 text-sm">Question Score</p>
            </div>

            <div className="bg-surface-card border border-surface-border rounded-2xl p-6 mb-4">
              <div className="grid grid-cols-3 gap-4 mb-5">
                {[['Relevance', evaluation.relevance], ['Depth', evaluation.depth], ['Clarity', evaluation.clarity]].map(([label, val]) => (
                  <div key={label} className="text-center">
                    <p className={clsx('text-xl font-bold font-display', scoreColor(val))}>{val}/10</p>
                    <p className="text-xs text-slate-500 mt-0.5">{label}</p>
                  </div>
                ))}
              </div>

              <p className="text-slate-300 text-sm leading-relaxed mb-4">{evaluation.feedback}</p>

              {evaluation.strengths?.length > 0 && (
                <div className="mb-3">
                  <p className="text-xs font-semibold text-green-400 mb-1.5">✓ Strengths</p>
                  <ul className="space-y-1">
                    {evaluation.strengths.map((s, i) => (
                      <li key={i} className="text-xs text-slate-400 flex gap-2"><span className="text-green-500">•</span>{s}</li>
                    ))}
                  </ul>
                </div>
              )}
              {evaluation.improvements?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-amber-400 mb-1.5">↑ Improvements</p>
                  <ul className="space-y-1">
                    {evaluation.improvements.map((s, i) => (
                      <li key={i} className="text-xs text-slate-400 flex gap-2"><span className="text-amber-500">•</span>{s}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {textAnswer && (
              <div className="bg-surface-card border border-surface-border rounded-xl p-4 mb-4">
                <p className="text-xs text-slate-500 mb-1.5 font-medium">Your Answer</p>
                <p className="text-sm text-slate-300 leading-relaxed">{textAnswer}</p>
              </div>
            )}

            <button onClick={goToNext}
              className="w-full bg-brand-600 hover:bg-brand-700 text-white font-bold py-4 rounded-2xl transition-colors">
              {qIndex + 1 >= totalQs ? '🏁 Complete Interview' : `Next Question → (${qIndex + 2}/${totalQs})`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
