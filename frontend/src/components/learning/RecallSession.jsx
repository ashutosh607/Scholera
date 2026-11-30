import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { GuidedPracticeQuestion } from './GuidedPracticeQuestion';
import { AnimatedNumber, AnimatedAccordion } from '@/components/motion/MotionSystem';
import { HorizontalProgressBar } from '@/components/common/HorizontalProgressBar';

export function RecallSession({ courseId, retention, questions, onSubmitAttempt }) {
  const storageKey = `scholera-recall-demo-student-${courseId}`;
  const [session, setSession] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      return saved && Array.isArray(saved.questionIds) && Array.isArray(saved.results) ? { ...saved, paused: true } : null;
    } catch { return null; }
  });
  const [storageError, setStorageError] = useState('');
  const [pendingResult, setPendingResult] = useState(false);
  const update = next => {
    setSession(next);
    try { if (next) localStorage.setItem(storageKey, JSON.stringify(next)); else localStorage.removeItem(storageKey); setStorageError(''); }
    catch { setStorageError('Session progress cannot be saved on this device. Your submitted answers remain in learning history.'); }
  };
  const complete = session && !pendingResult && session.results.length >= session.questionIds.length;
  const current = session && questions.find(q => q.id === session.questionIds[session.results.length - (pendingResult ? 1 : 0)]);
  const successes = session?.results.filter(r => r.isCorrect && r.independent).length || 0;
  return <section className="rounded-[var(--radius-feature)] border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3" aria-label="Daily recall session">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-[15px] font-semibold text-[var(--ink)]">A few minutes of recall</h2><p className="mt-1 text-[12px] text-[var(--muted)]">Due dates suggest when to practice; they do not mean you have forgotten.</p></div>
      {!session ? <Button variant="accent" size="sm" disabled={!retention.dueItems.some(i => i.question)} onClick={() => update({questionIds:retention.dueItems.filter(i => i.question).map(i => i.question.id),results:[],paused:false})}>Start review session</Button>
        : complete ? <Button variant="outline" size="sm" onClick={() => update(null)}>Finish session</Button>
        : <Button variant="outline" size="sm" onClick={() => { if (!session.paused && pendingResult) setPendingResult(false); update({...session,paused:!session.paused}); }}>{session.paused ? 'Resume review' : 'Pause review'}</Button>}
    </div>
    {session && <HorizontalProgressBar value={session.results.length} max={session.questionIds.length} label="Review session progress" />}
    {session && <p className="text-[12px] text-[var(--muted)]">{session.results.length} of {session.questionIds.length} concepts reviewed</p>}
    {complete && <div role="status" className="rounded-lg bg-[var(--success-bg)] p-3 text-sm"><strong><AnimatedNumber value={successes} /> independent successful recall{successes===1?'':'s'}.</strong> {session.results.length-successes} concept(s) need independent follow-up. Your next review dates now reflect these answers.</div>}
    <AnimatedAccordion open={Boolean(session && !session.paused && !complete)}>
      {current ? <GuidedPracticeQuestion question={current} mode="recall" onSubmitAttempt={payload => {
        const result = onSubmitAttempt(payload);
        return result;
      }} onComplete={result => { setPendingResult(true); update({...session,results:[...session.results,{questionId:current.id,isCorrect:result.isCorrect,independent:result.independent !== false && !result.assisted}]}); }} allowRetry={false} />
        : session && !complete ? <p role="status">This question is no longer available. <button type="button" onClick={() => update({...session,questionIds:session.questionIds.filter((_,i)=>i!==session.results.length)})}>Skip unavailable question</button></p> : null}
    </AnimatedAccordion>
    {pendingResult && !session?.paused && <Button variant="accent" size="sm" onClick={() => setPendingResult(false)}>{session.results.length >= session.questionIds.length ? 'View session summary' : 'Next recall question'}</Button>}
    {storageError && <p role="alert" className="text-sm text-[var(--error)]">{storageError}</p>}
  </section>;
}
