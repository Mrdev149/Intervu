import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  MessageSquareText,
  Mic,
  Sparkles,
  UserRound,
} from 'lucide-react';
import Logo from '../components/Logo';

const features = [
  {
    title: 'Tailored role simulation',
    description: 'Practice questions shaped around your resume and target role.',
    icon: UserRound,
  },
  {
    title: 'Real-time voice feedback',
    description: 'Answer naturally and receive clear, actionable feedback.',
    icon: Activity,
  },
  {
    title: 'Personalized interview analytics',
    description: 'Understand your strengths and see what to improve next.',
    icon: BarChart3,
  },
];

function InterviewPreview() {
  return (
    <div className="relative mx-auto mt-14 max-w-3xl">
      <div className="absolute -inset-12 rounded-full bg-brand-600/10 blur-3xl" />
      <div className="relative overflow-hidden rounded-2xl border border-surface-border bg-[#0b0b0f] shadow-2xl shadow-brand-950/40">
        <div className="flex items-center justify-between border-b border-surface-border px-5 py-3">
          <Logo compact />
          <div className="flex items-center gap-2">
            <span className="rounded-md border border-surface-border px-2 py-1 text-[10px] text-slate-500">
              Live session
            </span>
            <span className="rounded-md bg-brand-600/20 px-2 py-1 text-[10px] text-brand-300">
              Voice enabled
            </span>
          </div>
        </div>

        <div className="grid gap-4 p-4 md:grid-cols-[1fr_1.15fr]">
          <div className="rounded-xl border border-surface-border bg-surface-card p-4">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-xs font-medium text-slate-300">Current question</span>
              <span className="rounded-md bg-green-400/10 px-2 py-1 text-[10px] text-green-400">
                In progress
              </span>
            </div>
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-600/20 text-brand-300">
                <Mic className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-200">Voice interview</p>
                <p className="text-[10px] text-slate-500">Question 3 of 8</p>
              </div>
            </div>
            <div className="flex h-10 items-center justify-center gap-1 rounded-lg bg-surface">
              {[14, 22, 10, 26, 18, 30, 12, 24, 16, 28, 11, 20].map((height, index) => (
                <span
                  key={index}
                  className="w-0.5 rounded-full bg-brand-400"
                  style={{ height }}
                />
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-surface-border bg-surface-card p-4">
            <div className="mb-3 flex items-center gap-2">
              <MessageSquareText className="h-4 w-4 text-brand-400" />
              <span className="text-xs font-medium text-slate-300">AI interviewer</span>
            </div>
            <p className="text-sm leading-relaxed text-slate-200">
              Tell me about a challenging project and how you handled the technical
              decisions.
            </p>
            <div className="mt-4 rounded-lg border border-surface-border bg-surface p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[10px] text-slate-500">Answer quality</span>
                <span className="text-xs font-semibold text-brand-300">82%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-surface-border">
                <div className="h-full w-[82%] rounded-full bg-brand-500" />
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-3 border-t border-surface-border p-4 md:grid-cols-3">
          {[
            ['Relevance', '90'],
            ['Depth', '78'],
            ['Clarity', '84'],
          ].map(([label, score]) => (
            <div key={label} className="rounded-lg bg-surface px-3 py-2">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-[10px] text-slate-500">{label}</span>
                <span className="text-xs font-semibold text-slate-200">{score}%</span>
              </div>
              <div className="h-1 overflow-hidden rounded-full bg-surface-border">
                <div
                  className="h-full rounded-full bg-brand-500"
                  style={{ width: `${score}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const scrollToAbout = (event) => {
    event.preventDefault();
    document.getElementById('about')?.scrollIntoView({
      behavior: 'smooth',
      block: 'end',
    });
  };

  return (
    <main className="min-h-screen overflow-hidden bg-surface text-slate-100">
      <header className="border-b border-surface-border/70">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <Link to="/" aria-label="Intervu home">
            <Logo />
          </Link>
          <nav className="flex items-center gap-5 text-sm">
            <a
              href="#about"
              onClick={scrollToAbout}
              className="text-slate-400 transition-colors hover:text-white"
            >
              About
            </a>
            <Link to="/auth/login" className="text-slate-300 transition-colors hover:text-white">
              Login
            </Link>
            <Link
              to="/auth/register"
              className="rounded-lg bg-brand-600 px-4 py-2 font-medium text-black transition-colors hover:bg-brand-500"
            >
              Sign Up
            </Link>
          </nav>
        </div>
      </header>

      <section className="relative px-6 pb-20 pt-20 text-center sm:pt-28">
        <div className="absolute left-1/2 top-20 h-72 w-72 -translate-x-1/2 rounded-full bg-brand-600/10 blur-[100px]" />
        <div className="relative mx-auto max-w-4xl">
          <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-brand-500/20 bg-brand-600/10 px-3 py-1.5 text-xs font-medium text-brand-300">
            <Sparkles className="h-3.5 w-3.5" />
            AI-powered interview practice
          </div>
          <h1 className="text-4xl font-bold leading-tight text-white sm:text-6xl">
            Master your next interview.
            <span className="block text-brand-400">Practice with confidence.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-400 sm:text-lg">
            Upload your resume, answer realistic voice interviews, and receive
            instant feedback designed around your experience.
          </p>
          <div className="mt-8 flex justify-center">
            <Link
              to="/auth/register"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-3.5 font-semibold text-black shadow-lg shadow-brand-700/20 transition-all hover:-translate-y-0.5 hover:bg-brand-500"
            >
              Start practice for free
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-green-400" />
              Free account
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-green-400" />
              Resume-based questions
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-green-400" />
              Instant evaluation
            </span>
          </div>

          <InterviewPreview />
        </div>
      </section>

      <section id="about" className="border-t border-surface-border/70 px-6 py-16">
        <div className="mx-auto max-w-6xl">
          <div className="mb-10 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-400">
              About Intervu
            </p>
            <h2 className="mt-3 text-2xl font-bold text-white sm:text-3xl">
              AI-powered interview practice built around you
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
              Intervu turns your resume and target role into realistic voice interviews.
              Practice naturally, receive instant evaluation, and use clear performance
              insights to improve before your next opportunity.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {features.map(({ title, description, icon: Icon }) => (
              <article
                key={title}
                className="rounded-2xl border border-surface-border bg-surface-card p-6 transition-colors hover:border-brand-600/40"
              >
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-600/15 text-brand-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold text-white">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
