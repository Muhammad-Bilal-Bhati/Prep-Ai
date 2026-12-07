import { useEffect, useRef, useState } from 'react'
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BarChart3,
  BookOpenCheck,
  BrainCircuit,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  Code2,
  FileText,
  Flag,
  History,
  House,
  LogOut,
  Menu,
  MessageSquareText,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react'
import api, { getApiError } from './api'

function App() {
  const [token, setToken] = useState(localStorage.getItem('prep-token'))
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('prep-user') || 'null') } catch { return null }
  })
  const [view, setView] = useState('home')
  const [history, setHistory] = useState([])
  const [selectedReport, setSelectedReport] = useState(null)
  const [activeInterview, setActiveInterview] = useState(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (!token) {
      setHistory([])
      return
    }

    let active = true
    api.get('/interview/history')
      .then(({ data }) => {
        if (active) setHistory(data.data)
      })
      .catch((error) => {
        if (active) setNotice(getApiError(error))
      })

    return () => { active = false }
  }, [token])
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false)

  useEffect(() => {
    if (!logoutDialogOpen) return

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setLogoutDialogOpen(false)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [logoutDialogOpen])

  function signOut() {
    localStorage.removeItem('prep-token')
    localStorage.removeItem('prep-user')
    setLogoutDialogOpen(false)
    setToken(null)
    setUser(null)
    setView('home')
    setActiveInterview(null)
  }

  function saveReport(report) {
    setHistory((current) => [report, ...current.filter((item) => item._id !== report._id)])
    setSelectedReport(report)
    setView('report')
  }

  function navigate(nextView) {
    setView(nextView)
    setNotice('')
    setMenuOpen(false)
  }

  if (!token || !user) {
    return <AuthScreen onAuthenticated={(result) => {
      localStorage.setItem('prep-token', result.token)
      localStorage.setItem('prep-user', JSON.stringify(result.user))
      setToken(result.token)
      setUser(result.user)
    }} />
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <a className="brand" href="#home" onClick={(event) => { event.preventDefault(); navigate('home') }}>
          <span className="brand-mark"><BrainCircuit size={21} strokeWidth={2.2} /></span>
          <span>prep<span className="brand-ai">ai</span></span>
        </a>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          <button className={view === 'home' ? 'nav-item active' : 'nav-item'} onClick={() => navigate('home')}><House size={18} /> Overview</button>
          <button className={view === 'history' || view === 'report' ? 'nav-item active' : 'nav-item'} onClick={() => navigate('history')}><History size={18} /> My sessions <span className="nav-count">{history.length}</span></button>
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <div className="tip-icon"><Sparkles size={16} /></div>
            <strong>Small steps, sharp answers.</strong>
            <p>A little practice today goes a long way in your next interview.</p>
          </div>
          <button className="profile-row" onClick={() => setLogoutDialogOpen(true)} title="Sign out">
            <span className="avatar">{user.name?.charAt(0)?.toUpperCase() || 'P'}</span>
            <span className="profile-copy"><strong>{user.name}</strong><small>{user.email}</small></span>
            <LogOut size={17} className="logout-icon" />
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="icon-button mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation">{menuOpen ? <X size={20} /> : <Menu size={20} />}</button>
          <div className="breadcrumb"><span>Workspace</span><span className="crumb-slash">/</span><strong>{view === 'home' ? 'Overview' : view === 'interview' ? 'Live interview' : view === 'report' ? 'Session report' : 'My sessions'}</strong></div>
          <div className="topbar-right"><span className="connection-dot" /> Ready to practice <span className="topbar-divider" /><span className="topbar-date">{new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date())}</span></div>
        </header>

        <div className="page-content">
          {notice && <div className="notice" role="alert"><CircleHelp size={17} />{notice}<button className="notice-close" onClick={() => setNotice('')} aria-label="Dismiss"><X size={16} /></button></div>}
          {view === 'home' && <Dashboard user={user} history={history} onStart={() => navigate('new')} onOpenReport={(report) => { setSelectedReport(report); navigate('report') }} />}
          {view === 'new' && <NewInterview onBack={() => navigate('home')} onStart={(interview) => { setActiveInterview(interview); navigate('interview') }} onError={setNotice} />}
          {view === 'interview' && activeInterview && <InterviewRoom interview={activeInterview} onDone={saveReport} onError={setNotice} onExit={() => navigate('home')} />}
          {view === 'history' && <HistoryPage history={history} onOpen={(report) => { setSelectedReport(report); navigate('report') }} onStart={() => navigate('new')} />}
          {view === 'report' && <ReportPage report={selectedReport} onBack={() => navigate('history')} onStart={() => navigate('new')} />}
        </div>
        <footer className="page-footer"><span>PrepAI</span><span>Make your next answer your best one.</span><a href="mailto:hello@prepai.local">Need a hand?</a></footer>
      </main>
      {logoutDialogOpen && (
        <div className="logout-dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setLogoutDialogOpen(false) }}>
          <section className="logout-dialog" role="dialog" aria-modal="true" aria-labelledby="logout-dialog-title" aria-describedby="logout-dialog-description">
            <button className="logout-dialog-close" onClick={() => setLogoutDialogOpen(false)} aria-label="Close dialog"><X size={18} /></button>
            <span className="logout-dialog-icon"><LogOut size={19} /></span>
            <h2 id="logout-dialog-title">Log out?</h2>
            <p id="logout-dialog-description">You'll need to sign in again to continue your practice.</p>
            <div className="logout-dialog-actions">
              <button className="logout-dialog-cancel" autoFocus onClick={() => setLogoutDialogOpen(false)}>Cancel</button>
              <button className="logout-dialog-confirm" onClick={signOut}><LogOut size={15} /> Log out</button>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}

function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { data } = await api.post(`/auth/${mode}`, mode === 'register' ? { name, email, password } : { email, password })
      onAuthenticated(data)
    } catch (requestError) {
      setError(getApiError(requestError))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-story">
        <a className="brand auth-brand" href="#"><span className="brand-mark"><BrainCircuit size={21} /></span><span>prep<span className="brand-ai">ai</span></span></a>
        <div className="story-copy">
          <div className="eyebrow light-eyebrow"><span /> YOUR NEXT ROLE STARTS HERE</div>
          <h1>Show up ready.<br /><span>Leave an impression.</span></h1>
          <p>Practice the questions that matter. Get thoughtful feedback. Walk into your next interview with a little more confidence.</p>
          <div className="story-points"><span><BadgeCheck size={17} /> Realistic technical questions</span><span><MessageSquareText size={17} /> Feedback after every answer</span></div>
        </div>
        <div className="story-bottom"><span>01 — Practice with purpose</span><span>PREPAI / INTERVIEW STUDIO</span></div>
        <div className="story-stamp"><Sparkles size={20} /><span>YOUR CAREER,<br />IN YOUR HANDS</span></div>
      </section>
      <section className="auth-panel">
        <div className="auth-panel-top"><span>INTERVIEW STUDIO</span><span className="auth-status"><span /> All systems ready</span></div>
        <div className="auth-form-wrap">
          <div className="auth-heading"><span className="eyebrow">LET'S GET STARTED</span><h2>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2><p>{mode === 'login' ? 'Pick up where you left off.' : 'Your next great answer starts with a first step.'}</p></div>
          <form onSubmit={submit} className="auth-form">
            {mode === 'register' && <label>Your name<input autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Ayesha Khan" required /></label>}
            <label>Email address<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required /></label>
            <label>Password<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 6 characters" minLength={6} required /></label>
            {error && <div className="form-error" role="alert">{error}</div>}
            <button className="button button-primary auth-submit" disabled={loading}>{loading ? 'One moment…' : mode === 'login' ? 'Sign in' : 'Create account'}<ArrowRight size={17} /></button>
          </form>
          <div className="auth-switch">{mode === 'login' ? 'New to PrepAI?' : 'Already have an account?'} <button onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }}>{mode === 'login' ? 'Create account' : 'Sign in'}</button></div>
          <div className="auth-privacy"><span className="privacy-mark"><Check size={13} /></span>Your practice stays yours. Sign in securely to continue.</div>
        </div>
        <div className="auth-panel-foot"><span>© {new Date().getFullYear()} PREPAI</span><span>BUILT FOR WHAT'S NEXT</span></div>
      </section>
    </div>
  )
}

function Dashboard({ user, history, onStart, onOpenReport }) {
  const completed = history.length
  const totalAnswers = history.reduce((sum, item) => sum + countAnswered(item.qaList), 0)
  const average = totalAnswers ? history.reduce((sum, item) => sum + (item.overAllScore || 0), 0) / totalAnswers : 0
  const recent = history.slice(0, 3)
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="dashboard page-enter">
      <section className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-line" /> YOUR PRACTICE SPACE</div><h1>{greeting}, {user.name?.split(' ')[0]}<span className="greeting-period">.</span></h1><p>Ready to make your next answer a stronger one?</p></div><div className="welcome-date"><span className="date-day">{String(new Date().getDate()).padStart(2, '0')}</span><span>{new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric' }).format(new Date()).toUpperCase()}</span></div></section>

      <section className="hero-banner">
        <div className="hero-copy"><span className="hero-kicker"><Sparkles size={14} /> YOUR NEXT SESSION</span><h2>Practice that feels<br />like the real thing.</h2><p>Choose your focus and difficulty. We'll bring the questions, you bring your best thinking.</p><button className="button button-light" onClick={onStart}>Start an interview <ArrowRight size={17} /></button></div>
        <div className="hero-graphic" aria-hidden="true"><div className="graphic-grid" /><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit-core"><BrainCircuit size={36} /></div><div className="orbit-tag tag-top"><Code2 size={14} /> TECHNICAL</div><div className="orbit-tag tag-bottom"><Sparkles size={14} /> AI FEEDBACK</div><span className="graphic-index">01 / 03</span></div>
      </section>

      <section className="stats-row" aria-label="Your practice stats"><StatCard label="Sessions completed" value={completed} icon={<BookOpenCheck size={18} />} tone="green" note={completed ? 'Keep the rhythm going' : 'Your first one is waiting'} /><StatCard label="Average answer score" value={totalAnswers ? `${average.toFixed(1)}/10` : '—'} icon={<BarChart3 size={18} />} tone="orange" note={totalAnswers ? 'Per question across sessions' : 'Shows after your first session'} /><StatCard label="Questions answered" value={totalAnswers} icon={<MessageSquareText size={18} />} tone="blue" note="Every answer is progress" /></section>

      <section className="lower-grid"><div className="section-block recent-block"><div className="section-heading"><div><span className="eyebrow">YOUR RECENT WORK</span><h3>Latest sessions</h3></div><button className="text-button" onClick={() => onOpenReport(recent[0])} disabled={!recent.length}>View latest <ArrowRight size={15} /></button></div>
        {recent.length ? <div className="recent-list">{recent.map((item) => <SessionRow key={item._id} report={item} onClick={() => onOpenReport(item)} />)}</div> : <div className="empty-inline"><div className="empty-symbol"><FileText size={20} /></div><div><strong>Your first session starts here</strong><p>Finish a practice interview and your report will show up here.</p></div><button className="icon-button small-arrow" onClick={onStart} aria-label="Start your first interview"><ArrowRight size={18} /></button></div>}
      </div>
      <div className="section-block focus-block"><div className="section-heading"><div><span className="eyebrow">A GOOD PLACE TO START</span><h3>Choose your focus</h3></div></div><div className="focus-items"><button onClick={onStart}><span className="focus-icon focus-code"><Code2 size={18} /></span><span><strong>Technical interview</strong><small>Work through role-specific questions</small></span><ArrowUpRight size={17} /></button><button onClick={onStart}><span className="focus-icon focus-convo"><MessageSquareText size={18} /></span><span><strong>Build your confidence</strong><small>Practice explaining your thinking</small></span><ArrowUpRight size={17} /></button></div></div></section>
      <section className="quote-strip"><span className="quote-mark">“</span><p>Confidence is built one thoughtful answer at a time.</p><span className="quote-attribution">THE PREPAI APPROACH</span><span className="quote-arrow"><ArrowDownLeft size={17} /></span></section>
    </div>
  )
}

function StatCard({ label, value, icon, tone, note }) {
  return <article className="stat-card"><span className={`stat-icon ${tone}`}>{icon}</span><span className="stat-label">{label}</span><strong className="stat-value">{value}</strong><span className="stat-note">{note}</span></article>
}

function SessionRow({ report, onClick }) {
  const date = report.updatedAt || report.createdAt
  return <button className="session-row" onClick={onClick}><span className="session-tech"><span className="tech-avatar"><Code2 size={16} /></span><span><strong>{report.techStack}</strong><small>{new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })} · {capitalize(report.difficulty)}</small></span></span><span className="session-score"><strong>{report.overAllScore || 0}/{(report.qaList?.length || report.totalQuestionsLimit || 0) * 10}</strong><small>points</small></span><ArrowRight size={17} className="session-arrow" /></button>
}

function NewInterview({ onBack, onStart, onError }) {
  const [techStack, setTechStack] = useState('JavaScript')
  const [difficulty, setDifficulty] = useState('beginner')
  const [questionCount, setQuestionCount] = useState(5)
  const [timedMode, setTimedMode] = useState(false)
  const [loading, setLoading] = useState(false)

  async function start(event) {
    event.preventDefault()
    setLoading(true)
    try {
      const { data } = await api.post('/interview/start', { techStack: techStack.trim(), difficulty, questionCount: Number(questionCount) })
      onStart({ interviewId: data.interviewId, question: data.question, techStack: techStack.trim(), difficulty, questionCount: Number(questionCount), questionNumber: 1, timedMode, feedback: null })
    } catch (error) {
      onError(getApiError(error))
    } finally {
      setLoading(false)
    }
  }

  return <div className="page-enter setup-page"><button className="back-link" onClick={onBack}><ArrowLeft size={16} /> Back to overview</button><div className="setup-heading"><div className="eyebrow"><span className="eyebrow-line" /> SET YOUR SESSION</div><h1>Let's get you ready.</h1><p>A focused practice session, tailored to what you're working toward.</p></div><div className="setup-layout"><form className="setup-form" onSubmit={start}><div className="setup-step"><span className="step-number">01</span><div className="step-content"><label className="field-label" htmlFor="tech-stack">What are you preparing for?</label><p className="field-help">Pick a language, framework, or role to focus on.</p><div className="input-with-icon"><Code2 size={18} /><input id="tech-stack" value={techStack} onChange={(event) => setTechStack(event.target.value)} placeholder="e.g. JavaScript, React, Python" required maxLength={50} /></div><div className="quick-picks"><span>QUICK PICKS</span>{['JavaScript', 'React', 'Python', 'Node.js'].map((tech) => <button type="button" className={techStack === tech ? 'quick-chip selected' : 'quick-chip'} key={tech} onClick={() => setTechStack(tech)}>{tech}</button>)}</div></div></div>
      <div className="setup-step"><span className="step-number">02</span><div className="step-content"><span className="field-label">Choose your level</span><p className="field-help">We'll meet you where you are.</p><div className="level-options">{[['beginner', 'Getting started', 'Build strong foundations'], ['intermediate', 'Finding my stride', 'Connect concepts with practice'], ['advance', 'Ready for a challenge', 'Go deeper and think bigger']].map(([value, title, description]) => <button type="button" className={`level-option ${difficulty === value ? 'chosen' : ''}`} key={value} onClick={() => setDifficulty(value)}><span className="level-radio">{difficulty === value && <span />}</span><span><strong>{title}</strong><small>{description}</small></span><span className={`level-tag ${value}`}>{value === 'advance' ? 'ADVANCED' : value.toUpperCase()}</span></button>)}</div></div></div>
      <div className="setup-step question-count-step"><span className="step-number">03</span><div className="step-content count-content"><div><label className="field-label" htmlFor="question-count">How much time do you have?</label><p className="field-help">Choose how many questions to practice.</p></div><div className="count-control"><button type="button" onClick={() => setQuestionCount(Math.max(1, questionCount - 1))} aria-label="Fewer questions">−</button><input id="question-count" type="number" min="1" max="10" value={questionCount} onChange={(event) => setQuestionCount(Math.min(10, Math.max(1, Number(event.target.value))))} /><button type="button" onClick={() => setQuestionCount(Math.min(10, questionCount + 1))} aria-label="More questions">+</button><span>QUESTIONS</span></div></div></div>
      <div className="setup-step timer-step"><span className="step-number">04</span><div className="step-content timer-option-content"><div><span className="field-label">Optional question timer</span><p className="field-help">Timed mode gives you 5 minutes per question.</p></div><button type="button" className={`timer-switch ${timedMode ? 'enabled' : ''}`} role="switch" aria-label="Use five minute question timer" aria-checked={timedMode} onClick={() => setTimedMode(!timedMode)}><span className="timer-switch-copy">{timedMode ? 'On' : 'Off'}</span><span className="timer-switch-track"><span /></span></button></div></div>
      <div className="setup-actions"><button type="button" className="text-button" onClick={onBack}>Cancel</button><button className="button button-primary" disabled={loading || !techStack.trim()}>{loading ? 'Preparing your session…' : 'Start practice'}<ArrowRight size={17} /></button></div></form>
      <aside className="setup-aside"><div className="aside-art"><div className="aside-art-grid" /><div className="aside-sun" /><div className="aside-ring" /><BrainCircuit size={35} /></div><div className="aside-detail"><span className="eyebrow">A LITTLE PREVIEW</span><h3>Your practice,<br />your pace.</h3><div className="preview-line"><span><Clock3 size={15} /> {timedMode ? `${questionCount * 5} min max · 5 min each` : `Approx. ${Math.max(3, questionCount * 2)} min`}</span><span><MessageSquareText size={15} /> Personal feedback</span><span><Flag size={15} /> {capitalize(difficulty)} level</span></div></div><div className="aside-foot"><Sparkles size={15} /> Every session is a chance to get sharper.</div></aside></div></div>
}

function InterviewRoom({ interview, onDone, onError, onExit }) {
  const [session, setSession] = useState(interview)
  const [answer, setAnswer] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [loadingReport, setLoadingReport] = useState(false)
  const [timeLeft, setTimeLeft] = useState(interview.timedMode ? 300 : null)
  const [timedOutNotice, setTimedOutNotice] = useState(false)
  const timeoutHandled = useRef(false)
  const progress = Math.round(((session.questionNumber - 1) / session.questionCount) * 100)

  useEffect(() => {
    if (!session.timedMode || session.feedback || submitting) return undefined

    let interval
    interval = window.setInterval(() => {
      setTimeLeft((remaining) => {
        if (remaining <= 1) {
          window.clearInterval(interval)
          return 0
        }
        return remaining - 1
      })
    }, 1000)

    return () => window.clearInterval(interval)
  }, [session.questionNumber, session.timedMode, session.feedback, submitting])

  useEffect(() => {
    if (!session.timedMode || timeLeft !== 0 || session.feedback || timeoutHandled.current) return

    timeoutHandled.current = true
    setSubmitting(true)
    api.post('/interview/submit', { interviewId: session.interviewId, timedOut: true })
      .then(async ({ data }) => {
        if (data.isCompleted) {
          const { data: reportData } = await api.get(`/interview/report/${session.interviewId}`)
          onDone(reportData.data)
          return
        }

        timeoutHandled.current = false
        setAnswer('')
        setTimeLeft(300)
        setTimedOutNotice(true)
        window.setTimeout(() => setTimedOutNotice(false), 4000)
        setSession((current) => ({
          ...current,
          question: data.nextQuestion,
          questionNumber: current.questionNumber + 1,
          feedback: null,
          nextQuestion: null,
        }))
      })
      .catch((error) => onError(getApiError(error)))
      .finally(() => setSubmitting(false))
  }, [session.timedMode, session.interviewId, session.questionNumber, session.feedback, timeLeft, onDone, onError])

  async function submit(event) {
    event.preventDefault()
    if (!answer.trim() || (session.timedMode && timeLeft === 0)) return
    setSubmitting(true)
    try {
      const { data } = await api.post('/interview/submit', { interviewId: session.interviewId, answer: answer.trim() })
      setSession((current) => ({ ...current, feedback: { text: data.feedback, score: data.score, overallScore: data.overallScore }, nextQuestion: data.nextQuestion, completed: data.isCompleted }))
    } catch (error) {
      onError(getApiError(error))
    } finally {
      setSubmitting(false)
    }
  }

  async function continueOrFinish() {
    if (session.completed) {
      setLoadingReport(true)
      try {
        const { data } = await api.get(`/interview/report/${session.interviewId}`)
        onDone(data.data)
      } catch (error) {
        onError(getApiError(error))
      } finally {
        setLoadingReport(false)
      }
      return
    }
    timeoutHandled.current = false
    if (session.timedMode) setTimeLeft(300)
    setSession((current) => ({ ...current, question: current.nextQuestion, questionNumber: current.questionNumber + 1, feedback: null, nextQuestion: null }))
    setAnswer('')
  }

  const formattedTime = timeLeft === null ? '' : `${Math.floor(timeLeft / 60)}:${String(timeLeft % 60).padStart(2, '0')}`

  return <div className="page-enter live-page"><button className="back-link" onClick={onExit}><ArrowLeft size={16} /> Leave session</button><div className="live-heading"><div><div className="eyebrow"><span className="live-pulse" /> LIVE PRACTICE</div><h1>{session.techStack}<span className="greeting-period">.</span></h1><p>{capitalize(session.difficulty)} level <span className="dot-separator">·</span> {session.timedMode ? 'Five minutes per question.' : 'Take your time and think out loud.'}</p></div><div className="live-session-chip"><span className="live-chip-dot" /> SESSION IN PROGRESS</div></div>
    <div className="live-progress"><div className="progress-meta"><span>QUESTION <strong>{String(session.questionNumber).padStart(2, '0')}</strong> <span className="muted">/ {String(session.questionCount).padStart(2, '0')}</span></span><span>{progress}% COMPLETE</span></div><div className="progress-track"><span style={{ width: `${Math.max(7, progress)}%` }} /></div></div>
    {timedOutNotice && <div className="timeout-notice"><Clock3 size={16} /><span><strong>Time's up.</strong> Previous question scored 0/10; the next question is ready.</span></div>}
    <div className="interview-layout"><section className="question-panel"><div className="panel-topline"><span><CircleHelp size={16} /> YOUR QUESTION</span><span>{capitalize(session.techStack)} · {capitalize(session.difficulty)}</span>{session.timedMode && <span className={`timer-chip ${timeLeft <= 60 ? 'urgent' : ''}`} role="timer" aria-label={`${formattedTime} remaining`}><Clock3 size={15} />{formattedTime}</span>}</div><h2>{session.question}</h2><div className="question-nudge"><span className="nudge-icon"><Sparkles size={16} /></span><span>{session.timedMode ? 'You have five minutes. Structure your thoughts, then share your answer.' : 'Take a breath. Structure your thoughts, then share your answer.'}</span></div></section><div className="answer-column"><form className="answer-panel" onSubmit={submit}><div className="answer-panel-head"><label htmlFor="answer">Your answer</label><span>{session.timedMode && timeLeft <= 60 ? 'ONE MINUTE LEFT' : 'THINK IT THROUGH'}</span></div><textarea id="answer" value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder="Start with the key idea, then explain your reasoning…" disabled={Boolean(session.feedback) || submitting || (session.timedMode && timeLeft === 0)} required /><div className="answer-panel-foot"><span>{answer.trim().split(/\s+/).filter(Boolean).length} words</span>{!session.feedback && <button className="button button-primary" disabled={submitting || !answer.trim() || (session.timedMode && timeLeft === 0)}>{submitting ? 'Reviewing…' : 'Submit answer'}<Send size={15} /></button>}</div></form>
      {session.feedback && <section className="feedback-panel page-enter"><div className="feedback-top"><span className="feedback-mark"><Sparkles size={17} /></span><div><span className="eyebrow">THOUGHTFUL FEEDBACK</span><h3>Good work showing up.</h3></div><div className="feedback-score"><strong>{session.feedback.score}/10</strong><small>THIS ANSWER</small></div></div><p>{session.feedback.text}</p><div className="feedback-bottom"><span><BarChart3 size={15} /> Overall <strong>{session.feedback.overallScore}/{session.questionNumber * 10}</strong></span><button className="button button-primary" onClick={continueOrFinish} disabled={loadingReport}>{loadingReport ? 'Loading report…' : session.completed ? 'See your report' : 'Next question'}{session.completed ? <ArrowRight size={16} /> : <ArrowRight size={16} />}</button></div></section>}
    </div></div><div className="live-footnote"><span><RotateCcw size={14} /> There are no wrong turns in practice.</span><span>Your answers are reviewed securely.</span></div></div>
}

function HistoryPage({ history, onOpen, onStart }) {
  const answerCount = history.reduce((sum, item) => sum + countAnswered(item.qaList), 0)
  return <div className="page-enter history-page"><div className="history-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> KEEP YOUR MOMENTUM</div><h1>My sessions<span className="greeting-period">.</span></h1><p>Your practice history, all in one place.</p></div><button className="button button-primary" onClick={onStart}><Play size={15} fill="currentColor" /> New session</button></div><div className="history-summary"><span className="history-summary-icon"><History size={19} /></span><span><strong>{history.length} completed {history.length === 1 ? 'session' : 'sessions'}</strong><small>{history.length ? 'Every rep is moving you forward.' : 'Your first practice session is one click away.'}</small></span><span className="summary-total">{answerCount}<small>ANSWERS</small></span></div>{history.length ? <div className="history-table-wrap"><div className="history-table-head"><span>SESSION</span><span>QUESTIONS</span><span>DATE</span><span>SCORE</span><span /></div>{history.map((item) => <button className="history-table-row" key={item._id} onClick={() => onOpen(item)}><span className="history-title"><span className="tech-avatar"><Code2 size={16} /></span><span><strong>{item.techStack}</strong><small>{capitalize(item.difficulty)} level</small></span></span><span className="table-data">{item.qaList?.length || 0} questions</span><span className="table-data">{new Date(item.updatedAt || item.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span><span className="table-score">{item.overAllScore || 0}/{(item.qaList?.length || item.totalQuestionsLimit || 0) * 10}<small> pts</small></span><ArrowRight size={17} className="session-arrow" /></button>)}</div> : <div className="history-empty"><div className="empty-symbol"><History size={23} /></div><h3>Your next step starts here.</h3><p>Completed interview sessions and their feedback will appear here.</p><button className="button button-primary" onClick={onStart}>Start your first session <ArrowRight size={16} /></button></div>}</div>
}

function ReportPage({ report, onBack, onStart }) {
  if (!report) return <div className="page-enter history-empty"><div className="empty-symbol"><FileText size={23} /></div><h3>No report selected.</h3><p>Finish a session to see your detailed feedback.</p><button className="button button-primary" onClick={onBack}>Go to sessions <ArrowRight size={16} /></button></div>
  const total = report.qaList?.length || 0
  const answered = countAnswered(report.qaList)
  const possible = total * 10
  const percent = possible ? Math.min(100, Math.round((report.overAllScore / possible) * 100)) : 0
  return <div className="page-enter report-page"><button className="back-link" onClick={onBack}><ArrowLeft size={16} /> Back to sessions</button><div className="report-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> SESSION COMPLETE</div><h1>Look how far you got<span className="greeting-period">.</span></h1><p>A thoughtful review of your {report.techStack} practice session.</p></div><button className="button button-primary" onClick={onStart}><RotateCcw size={16} /> Practice again</button></div>
    <section className="report-overview"><div className="report-score-wrap"><div className="score-ring" style={{ '--score': `${percent}%` }}><div><strong>{report.overAllScore || 0}</strong><small>OF {possible} PTS</small></div></div><span>OVERALL SCORE</span></div><div className="report-overview-divider" /><div className="report-facts"><div><span className="eyebrow">FOCUS AREA</span><strong><Code2 size={17} /> {report.techStack}</strong></div><div><span className="eyebrow">LEVEL</span><strong>{capitalize(report.difficulty)}</strong></div><div><span className="eyebrow">QUESTIONS</span><strong><MessageSquareText size={17} /> {answered} answered / {total}</strong></div><div><span className="eyebrow">COMPLETED</span><strong><Clock3 size={16} /> {new Date(report.updatedAt || report.createdAt).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}</strong></div></div><div className="report-note"><Sparkles size={16} /><span><strong>Progress, not perfection.</strong><small>Every answer helped you build a little more confidence.</small></span></div></section>
    <div className="report-answers-heading"><div><div className="eyebrow">QUESTION BY QUESTION</div><h2>Your answer review</h2></div><span>{total} QUESTIONS</span></div><div className="report-answers">{(report.qaList || []).map((item, index) => <article className="report-answer" key={`${report._id}-${index}`}><div className="report-answer-head"><span className="answer-index">{String(index + 1).padStart(2, '0')}</span><span className="report-answer-question">{item.question}</span><span className="answer-points">{item.score || 0}<small> / 10 PTS</small></span></div><div className="answer-review-grid"><div><span className="eyebrow">YOUR RESPONSE</span><p>{item.timedOut ? 'Time expired. No answer was submitted.' : item.userAnswer || 'No answer recorded.'}</p></div><div><span className="eyebrow"><Sparkles size={13} /> AI FEEDBACK</span><p>{item.aiFeedback || 'No feedback available for this answer.'}</p></div></div></article>)}</div><div className="report-end"><span><BadgeCheck size={17} /> Session completed. Nicely done.</span><button className="text-button" onClick={onStart}>Start another <ArrowRight size={15} /></button></div></div>
}

function countAnswered(qaList = []) {
  return qaList.filter((item) => !item.timedOut && item.userAnswer?.trim()).length
}

function capitalize(value = '') {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

export default App