import { useEffect, useRef, useState } from 'react'

/* ---------- helpers ---------- */
const pad = (n) => String(n).padStart(2, '0')

// Map the real 24h day onto a 25h day: same sunrise, one more hour at the end.
function to25(date) {
  const frac = (date.getHours() * 3600 + date.getMinutes() * 60 + date.getSeconds()) / 86400
  const mins = frac * 25 * 60
  return { h: Math.floor(mins / 60), m: Math.floor(mins % 60), frac }
}

function useNow() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])
  return now
}

function useReveal() {
  const ref = useRef(null)
  const [shown, setShown] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || !('IntersectionObserver' in window)) return setShown(true)
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setShown(true), io.disconnect()), { threshold: 0.15 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return [ref, shown]
}

function useCountUp(target) {
  const [value, setValue] = useState(target)
  useEffect(() => {
    const from = value
    const duration = 500
    let frame
    let start
    const animate = (time) => {
      if (start === undefined) start = time
      const progress = Math.min((time - start) / duration, 1)
      const eased = 1 - (1 - progress) ** 3
      setValue(Math.round(from + (target - from) * eased))
      if (progress < 1) frame = requestAnimationFrame(animate)
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setValue(target)
      return
    }
    frame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frame)
  }, [target])
  return value
}

function ImpactCard({ value, label, detail }) {
  const count = useCountUp(value)
  return (
    <article className="impact-card">
      <strong className="impact-value">{count.toLocaleString()}</strong>
      <span className="impact-label">{label}</span>
      <span className="impact-detail">{detail}</span>
    </article>
  )
}

function drawRoundedRect(ctx, x, y, width, height, radius, color) {
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + width, y, x + width, y + height, radius)
  ctx.arcTo(x + width, y + height, x, y + height, radius)
  ctx.arcTo(x, y + height, x, y, radius)
  ctx.arcTo(x, y, x + width, y, radius)
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
}

/* ---------- hero clock ---------- */
function Clock({ frac }) {
  const R = 150
  const ticks = Array.from({ length: 25 }, (_, i) => {
    const a = (i / 25) * 2 * Math.PI - Math.PI / 2
    const last = i === 24
    const r1 = last ? R - 26 : R - 16
    return { i, last, x1: 170 + Math.cos(a) * r1, y1: 170 + Math.sin(a) * r1, x2: 170 + Math.cos(a) * R, y2: 170 + Math.sin(a) * R }
  })
  const handA = frac * 360
  // the 25th hour is the final 1/25 slice of the dial
  const s = (24 / 25) * 2 * Math.PI - Math.PI / 2
  const e = 2 * Math.PI - Math.PI / 2
  const rr = R - 6
  const arc = `M170 170 L${170 + Math.cos(s) * rr} ${170 + Math.sin(s) * rr} A${rr} ${rr} 0 0 1 ${170 + Math.cos(e) * rr} ${170 + Math.sin(e) * rr} Z`
  return (
    <svg className="clock" viewBox="0 0 340 340" role="img" aria-label="A clock dial with 25 hours. The final slice is highlighted.">
      <circle cx="170" cy="170" r={R + 10} fill="none" stroke="var(--ink)" strokeWidth="2" opacity=".15" />
      <path d={arc} fill="var(--lime)" className="slice" />
      {ticks.map((t) => (
        <line key={t.i} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} stroke="var(--ink)" strokeWidth={t.last ? 5 : 2.5} strokeLinecap="round" />
      ))}
      <g style={{ transform: `rotate(${handA}deg)`, transformOrigin: '170px 170px', transition: 'transform 1s linear' }}>
        <line x1="170" y1="170" x2="170" y2="42" stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" />
      </g>
      <circle cx="170" cy="170" r="9" fill="var(--ink)" />
    </svg>
  )
}

/* ---------- sections ---------- */
function Nav() {
  const [menuOpen, setMenuOpen] = useState(false)
  const toggleRef = useRef(null)
  const closeMenu = () => setMenuOpen(false)
  const handleKeyDown = (event) => {
    if (event.key === 'Escape' && menuOpen) {
      closeMenu()
      toggleRef.current?.focus()
    }
  }

  return (
    <header className="nav" onKeyDown={handleKeyDown}>
      <a href="#top" className="logo" onClick={closeMenu}>The 25th Hour</a>
      <button
        ref={toggleRef}
        className="menu-toggle"
        type="button"
        aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
        aria-expanded={menuOpen}
        aria-controls="primary-menu"
        onClick={() => setMenuOpen(!menuOpen)}
      >
        <span className="menu-icon" aria-hidden="true" />
      </button>
      <nav id="primary-menu" className={menuOpen ? 'is-open' : ''} aria-label="Primary">
        <a href="#how" onClick={closeMenu}>How it works</a>
        <a href="#spend" onClick={closeMenu}>Your hour</a>
        <a href="#faq" onClick={closeMenu}>Questions</a>
        <a href="#join" className="btn btn-sm" onClick={closeMenu}>Claim my hour</a>
      </nav>
    </header>
  )
}

function Hero() {
  const now = useNow()
  const { h, m, frac } = to25(now)
  const real = `${pad(now.getHours())}:${pad(now.getMinutes())}`
  const inBonus = h >= 24
  return (
    <section className="hero" id="top">
      <div className="hero-copy">
        <h1>What would you do if today had one more hour?</h1>
        <p className="lede">You don't need more energy. You need more time.</p>
        <div className="cta-row">
          <a href="#join" className="btn">Claim tonight’s hour</a>
          <a href="#spend" className="link">See what you could do with it</a>
        </div>
      </div>
      <div className="hero-clock">
        <Clock frac={frac} />
        <div className="readout" aria-live="off">
          <div className="big">{pad(h)}:{pad(m)}</div>
          <div className="small">
            {inBonus ? 'You are inside the 25th hour right now.' : `It is ${real} on your old clock. On ours, the day has ${(25 - h - m / 60).toFixed(1)} hours left.`}
          </div>
        </div>
      </div>
    </section>
  )
}

const STEPS = [
  ['Pick your hour', 'Choose where the extra 60 minutes sits: after dinner, before dawn, or whenever you need it most.'],
  ['Go quiet', 'At the start of your hour, notifications pause and the world’s schedule stands still for you.'],
  ['Spend it freely', 'Work, rest, call someone, start the thing you keep postponing. When it ends, tomorrow begins as usual.'],
]
function How() {
  const [ref, shown] = useReveal()
  return (
    <section className="section" id="how" ref={ref}>
      <h2>Three steps. Sixty minutes.</h2>
      <div className="how-copy">
        <p className="how-emotional">Remember the thing you keep saying you'll do tomorrow?</p>
        <p className="how-supporting">No emails. No calls. No one asking for anything.</p>
      </div>
      <ol className={`steps ${shown ? 'in' : ''}`}>
        {STEPS.map(([t, d], i) => (
          <li key={t} style={{ '--d': `${i * 140}ms` }}>
            <span className="num" aria-hidden="true">{i + 1}</span>
            <h3>{t}</h3>
            <p>{d}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

const USES = [
  { k: 'study', label: 'Study', color: '#b7f03a', line: 'One lesson, one chapter, one new thing learned. Small steps add up.' },
  { k: 'family', label: 'Family', color: '#f2a65a', line: 'Dinner without checking the clock. Bedtime stories that finish.' },
  { k: 'sleep', label: 'Sleep', color: '#9db7ff', line: 'A calmer night or a slower morning. Give yourself room to rest.' },
  { k: 'hobby', label: 'My hobby', color: '#7cc4a0', line: 'Pick up the guitar, a sketchbook, or whatever you miss doing.' },
]
function Spend({ hourId }) {
  const [mins, setMins] = useState({ study: 20, family: 20, sleep: 10, hobby: 10 })
  const [downloadStatus, setDownloadStatus] = useState('idle')
  const selectedHour = HOUR_OPTIONS.find((option) => option.id === hourId)
  const total = Object.values(mins).reduce((a, b) => a + b, 0)
  const left = 60 - total
  const set = (k, v) => {
    const others = total - mins[k]
    setMins({ ...mins, [k]: Math.min(v, 60 - others) })
  }
  const top = USES.reduce((a, b) => (mins[b.k] > mins[a.k] ? b : a))
  const yearlyMinutes = total * 365
  const downloadCard = () => {
    if (!selectedHour) {
      setDownloadStatus('missing-time')
      return
    }

    setDownloadStatus('loading')
    const canvas = document.createElement('canvas')
    canvas.width = 1200
    canvas.height = 1000
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      setDownloadStatus('error')
      return
    }

    ctx.fillStyle = '#0b2e1b'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    drawRoundedRect(ctx, 48, 48, 1104, 904, 36, '#123b25')
    drawRoundedRect(ctx, 96, 90, 12, 112, 6, '#b7f03a')

    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#b7f03a'
    ctx.font = '700 22px Arial, sans-serif'
    ctx.fillText('A LITTLE MORE TIME, FOR YOU', 136, 112)
    ctx.fillStyle = '#f6f8ef'
    ctx.font = '700 70px Arial, sans-serif'
    ctx.fillText('My 25th Hour', 136, 174)

    drawRoundedRect(ctx, 96, 245, 1008, 148, 24, '#0b2e1b')
    ctx.fillStyle = '#b7f03a'
    ctx.font = '700 22px Arial, sans-serif'
    ctx.fillText('YOUR HOUR STARTS', 136, 290)
    ctx.fillStyle = '#f6f8ef'
    ctx.font = '700 52px Arial, sans-serif'
    ctx.fillText(selectedHour.start, 136, 350)

    ctx.fillStyle = '#b7f03a'
    ctx.font = '700 22px Arial, sans-serif'
    ctx.fillText('MY DAILY PLAN', 96, 450)
    USES.forEach((use, index) => {
      const y = 486 + index * 64
      drawRoundedRect(ctx, 96, y, 1008, 54, 14, '#17432b')
      ctx.fillStyle = '#f6f8ef'
      ctx.font = '600 26px Arial, sans-serif'
      ctx.fillText(use.label, 124, y + 27)
      ctx.fillStyle = '#b7f03a'
      ctx.textAlign = 'right'
      ctx.fillText(`${mins[use.k]} min`, 1072, y + 27)
      ctx.textAlign = 'left'
    })

    drawRoundedRect(ctx, 96, 770, 1008, 142, 24, '#b7f03a')
    ctx.fillStyle = '#0b2e1b'
    ctx.font = '700 22px Arial, sans-serif'
    ctx.fillText('IN A YEAR', 136, 812)
    ctx.font = '700 48px Arial, sans-serif'
    ctx.fillText('365 extra hours', 136, 864)
    ctx.fillStyle = '#b9cbbd'
    ctx.font = '400 18px Arial, sans-serif'
    ctx.fillText('The 25th Hour', 96, 930)

    canvas.toBlob((blob) => {
      if (!blob) {
        setDownloadStatus('error')
        return
      }

      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'my-25th-hour.png'
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      setDownloadStatus('done')
    }, 'image/png')
  }
  const downloadMessage = downloadStatus === 'done'
    ? 'Your 25th Hour card has been downloaded.'
    : downloadStatus === 'error'
      ? 'Could not create the PNG. Please try again.'
      : downloadStatus === 'loading'
        ? 'Preparing your PNG.'
        : !selectedHour
          ? 'Choose a start time in the section below to enable your download.'
          : ''

  return (
    <section className="section dark" id="spend">
      <div className="spend-head">
        <h2>Drag the sliders. See what a year of your hour looks like.</h2>
      </div>
      <div className="spend">
        <div className="sliders">
          {USES.map((u) => (
            <label key={u.k} className="slider">
              <span className="row"><span><i style={{ background: u.color }} />{u.label}</span><b>{mins[u.k]} min</b></span>
              <input type="range" min="0" max="60" step="5" value={mins[u.k]} onChange={(e) => set(u.k, +e.target.value)} style={{ '--c': u.color }} />
            </label>
          ))}
          <p className="left" role="status">{left > 0 ? `${left} minutes still unplanned.` : 'All 60 minutes planned.'}</p>
          <div className="impact">
            <p className="impact-intro">Your planned time in a year could become:</p>
            <div className="impact-cards">
              <ImpactCard value={Math.floor(yearlyMinutes / 300)} label="books read" detail="at 5 hours per book" />
              <ImpactCard value={Math.floor(yearlyMinutes / 60)} label="language hours" detail="of focused practice" />
              <ImpactCard value={Math.floor(yearlyMinutes / 45)} label="workouts" detail="at 45 minutes each" />
            </div>
            <button className="btn card-download" type="button" onClick={downloadCard} disabled={!selectedHour || downloadStatus === 'loading'} aria-busy={downloadStatus === 'loading'}>
              {downloadStatus === 'loading' ? 'Preparing your card…' : 'Download my 25th hour card'}
            </button>
            <p className="download-status" role="status" aria-live="polite">{downloadMessage}</p>
          </div>
        </div>
        <div className="result">
          <div className="bar" aria-hidden="true">
            {USES.map((u) => <span key={u.k} style={{ width: `${(mins[u.k] / 60) * 100}%`, background: u.color }} />)}
          </div>
          <p className="story"><strong>{top.label}</strong> leads your hour. {top.line}</p>
          <p className="stat">That's 15 full days a year, just for you.</p>
        </div>
      </div>
    </section>
  )
}

const DAY_PARTS = ['Morning', 'Afternoon', 'Evening', 'Night']

function DayWithExtraHour() {
  const [ref, shown] = useReveal()
  return (
    <section className="section day-section" ref={ref} aria-labelledby="day-heading">
      <h2 id="day-heading">Your day, with one more hour</h2>
      <p className="lede">The 24 hours you know, followed by a little time that is just yours.</p>
      <figure className={`day-visual${shown ? ' in' : ''}`}>
        <div className="day-track" role="img" aria-label="A normal 24-hour day, from morning through night, followed by a glowing 25th hour.">
          <div className="day-main" aria-hidden="true">
            {DAY_PARTS.map((part) => <span key={part} />)}
          </div>
          <span className="day-bonus" aria-hidden="true" />
        </div>
        <figcaption className="day-labels" aria-hidden="true">
          <span className="day-base-labels">
            {DAY_PARTS.map((part) => <span key={part}>{part}</span>)}
          </span>
          <span className="day-extra-label">25th hour</span>
        </figcaption>
      </figure>
    </section>
  )
}

const HOUR_OPTIONS = [
  {
    id: 'after-dinner',
    label: 'After dinner',
    time: '8:00 to 9:00 PM',
    start: '8:00 PM',
    note: 'When the dishes are done and the day starts to soften.',
    line: 'Let the day be done. This little hour is yours to share, or keep.',
    glow: '#b7f03a',
  },
  {
    id: 'before-dawn',
    label: 'Before dawn',
    time: '5:00 to 6:00 AM',
    start: '5:00 AM',
    note: 'A quiet start, before the world wakes up.',
    line: 'Before the world asks anything of you, take a little time for yourself.',
    glow: '#7cc4a0',
  },
  {
    id: 'midnight',
    label: 'Midnight',
    time: '12:00 to 1:00 AM',
    start: '12:00 AM',
    note: 'A pause at the edge of one day and the next.',
    line: 'When everything goes still, make a little room for what matters to you.',
    glow: '#d5f786',
  },
]

function HourPicker({ hourId, onHourChange }) {
  const selected = HOUR_OPTIONS.find((option) => option.id === hourId)
  return (
    <section className="section hour-section" id="your-hour">
      <div className="hour-head">
        <h2>When will your hour be?</h2>
        <p className="lede">Choose the moment that feels like it could belong to you.</p>
      </div>
      <div className="hour-options" role="group" aria-label="Choose when your hour happens">
        {HOUR_OPTIONS.map((option) => (
          <button
            key={option.id}
            className={`hour-option${hourId === option.id ? ' selected' : ''}`}
            type="button"
            aria-pressed={hourId === option.id}
            onClick={() => onHourChange(option.id)}
            style={{ '--hour-glow': option.glow }}
          >
            <span className="hour-option-label">{option.label}</span>
            <span className="hour-option-time">{option.time}</span>
            <span className="hour-option-note">{option.note}</span>
          </button>
        ))}
      </div>
      <div className="your-hour-card" style={{ '--hour-glow': selected ? selected.glow : '#b7f03a' }}>
        <div className="your-hour-copy" key={selected ? selected.id : 'unselected'} role="status" aria-live="polite">
          <span className="your-hour-kicker">Your hour</span>
          {selected ? (
            <>
              <h3>{selected.time}</h3>
              <p>{selected.line}</p>
            </>
          ) : (
            <>
              <h3>Choose your moment</h3>
              <p>Select a time above or in the sign-up form to see when your hour will begin.</p>
            </>
          )}
        </div>
      </div>
    </section>
  )
}

const QUOTES = [
  ['I took my guitar out of its cover for the first time in a year. My fingers hurt, but I played one full song.', 'Divya, engineering student'],
  ["I sat with my son while he did his homework. Normally I'm on the road till he's asleep.", 'Suresh, auto driver'],
  ['After my night shift I slept first, then called my mother. She said I sounded different.', 'Kavitha, nurse'],
]
function Voices() {
  return (
    <section className="section voices">
      <h2>What people did with theirs</h2>
      <div className="quotes">
        {QUOTES.map(([q, a], i) => (
          <figure key={a} className={`q q${i}`}>
            <blockquote>{q}</blockquote>
            <figcaption>{a}</figcaption>
          </figure>
        ))}
      </div>
      <p className="quote-note">Imagined stories from a fictional service.</p>
    </section>
  )
}

const FAQ = [
  ['Is the hour really extra?', 'Yes. Your 24 hours stay untouched. The 25th hour is added after them, so sleep, work and meals keep their places.'],
  ['Do I have to use it productively?', 'No. The hour has no goals, streaks or scores. Use it however you like, including not using it.'],
  ['What happens to my notifications?', 'They wait. Messages are held quietly and delivered when your hour ends.'],
  ['Can I move my hour?', 'Anytime. Change when it starts from the app and the change applies from the next day.'],
]
function Faq() {
  const [open, setOpen] = useState(0)
  return (
    <section className="section faq" id="faq">
      <h2>Questions, answered</h2>
      {FAQ.map(([q, a], i) => (
        <div key={q} className={`item ${open === i ? 'open' : ''}`}>
          <button aria-expanded={open === i} aria-controls={`f${i}`} onClick={() => setOpen(open === i ? -1 : i)}>
            {q}<span aria-hidden="true">{open === i ? '–' : '+'}</span>
          </button>
          <div id={`f${i}`} className="ans"><p>{a}</p></div>
        </div>
      ))}
    </section>
  )
}

function maskEmail(email) {
  const [local, domain] = email.split('@')
  return `${local[0]}****@${domain}`
}

function Join({ hourId, onHourChange }) {
  const [email, setEmail] = useState('')
  const [state, setState] = useState('idle')
  const submitTimer = useRef(null)
  const successRef = useRef(null)
  const selectedHour = HOUR_OPTIONS.find((option) => option.id === hourId)

  useEffect(() => {
    if (hourId && state === 'time-error') setState('idle')
  }, [hourId, state])

  useEffect(() => () => {
    if (submitTimer.current !== null) window.clearTimeout(submitTimer.current)
  }, [])

  useEffect(() => {
    if (state === 'done') successRef.current?.focus()
  }, [state])

  const submit = (e) => {
    e.preventDefault()
    if (!selectedHour) {
      setState('time-error')
      return
    }

    const normalizedEmail = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setState('error')
      return
    }

    setEmail(normalizedEmail)
    setState('loading')
    submitTimer.current = window.setTimeout(() => {
      submitTimer.current = null
      setState('done')
    }, 650)
  }

  return (
    <section className="section join" id="join">
      <h2>Tomorrow could have 25 hours. What will you do with yours?</h2>
      {state === 'done' ? (
        <div className="join-success" role="status" tabIndex="-1" ref={successRef}>
          <p>Your hour starts at {selectedHour.start}. We’ll email you when it’s ready.</p>
          <p className="confirmation-email">Confirmation for {maskEmail(email)}</p>
        </div>
      ) : (
        <form onSubmit={submit} noValidate aria-busy={state === 'loading'}>
          <label htmlFor="hour-start">When should your hour start?</label>
          <select
            id="hour-start"
            className="hour-start"
            value={hourId || ''}
            onChange={(e) => onHourChange(e.target.value)}
            disabled={state === 'loading'}
            required
            aria-invalid={state === 'time-error'}
            aria-describedby="hour-error"
          >
            <option value="" disabled>Choose a time</option>
            {HOUR_OPTIONS.map((option) => (
              <option key={option.id} value={option.id}>{option.label} — {option.start}</option>
            ))}
          </select>
          <p id="hour-error" className="err" role="alert">{state === 'time-error' ? 'Choose when your hour should start before submitting.' : ''}</p>
          <label htmlFor="email">Email address</label>
          <div className="field">
            <input id="email" type="email" placeholder="you@example.com" value={email} required disabled={state === 'loading'} onChange={(e) => { setEmail(e.target.value); if (state === 'error') setState('idle') }} aria-invalid={state === 'error'} aria-describedby="err" />
            <button className="btn dark-btn" type="submit" disabled={state === 'loading'} aria-busy={state === 'loading'}>
              {state === 'loading' && <span className="spinner" aria-hidden="true" />}
              {state === 'loading' ? 'Sending…' : 'Claim my hour'}
            </button>
          </div>
          <p id="err" className="err" role="alert">{state === 'error' ? 'Enter a valid email address, like name@example.com.' : ''}</p>
        </form>
      )}
      <ul className="join-trust">
        <li>No payment. No spam. Just your hour.</li>
        <li>Change your hour time whenever you like.</li>
        <li>Doing nothing counts too.</li>
      </ul>
    </section>
  )
}

export default function App() {
  const [hourId, setHourId] = useState('')
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <How />
        <Spend hourId={hourId} />
        <DayWithExtraHour />
        <HourPicker hourId={hourId} onHourChange={setHourId} />
        <Voices />
        <Faq />
        <Join hourId={hourId} onHourChange={setHourId} />
      </main>
      <footer className="site-footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <a className="footer-logo" href="#top">The 25th Hour</a>
          </div>
          <dl className="footer-team">
            <div>
              <dt>Team name</dt>
              <dd>PIXORA</dd>
            </div>
            <div>
              <dt>Team ID</dt>
              <dd>TEAM-26-0010</dd>
            </div>
            <div>
              <dt>Participant 1</dt>
              <dd>DEEPIKA D</dd>
            </div>
            <div>
              <dt>Participant 2</dt>
              <dd>HAMSAVENI BG</dd>
            </div>
          </dl>
          <nav className="footer-links" aria-label="Quick links">
            <h2>Quick links</h2>
            <a href="#how">How it works</a>
            <a href="#your-hour">Your hour</a>
            <a href="#faq">Questions</a>
          </nav>
        </div>
        <p className="footer-note">The 25th Hour is a fictional concept.</p>
      </footer>
    </>
  )
}
