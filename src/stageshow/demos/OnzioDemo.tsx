import { useCallback, useLayoutEffect, useRef, type CSSProperties } from 'react'
import { Stage, type Act } from '../kit'
import { useReducedMotion } from '../kit/reduced-motion'
import { Icon } from './onzio/icons'
import { Mascots, type Phase } from './onzio/Mascots'
import { ThinkingBall } from './onzio/thinking-ball'
import crest from './onzio/assets/rose-city-crest.webp'
import './onzio.css'

// The Onzio Assistant from onziofutbol.com: tell it what changed, review the
// change card, apply. The copy, timing and motion come from the site's own
// chat. It loops: the finished chat clears back to the start screen.

type S = { phase: Phase }

const ORDER: Phase[] = ['home', 'draft', 'sent', 'thinking', 'reply', 'card', 'press', 'applied', 'clear']
const QUESTION = "Move Saturday's game against TFT FC to 7:00 PM."
const ANSWER = "Here's the update: Saturday's game against TFT FC moves to 7:00 PM.".split(' ')
const WORD_MS = 45

const initial: S = { phase: 'home' }
const poster: S = { phase: 'applied' }

const ROWS = [
  { icon: 'crest', title: 'Schedule', detail: 'vs TFT FC, Saturday' },
  { icon: 'globe', title: 'Homepage', detail: 'Next home match' },
] as const

async function story(a: Act<S>) {
  a.put({ phase: 'draft' })
  await a.wait(1300)
  a.put({ phase: 'sent' })
  await a.wait(600)
  a.put({ phase: 'thinking' })
  await a.wait(2500)
  a.put({ phase: 'reply' })
  await a.wait(ANSWER.length * WORD_MS + 450)
  a.put({ phase: 'card' })
  await a.wait(2800)
  a.put({ phase: 'press' })
  await a.wait(240)
  a.put({ phase: 'applied' })
  await a.wait(5500)
  a.put({ phase: 'clear' })
  await a.wait(320)
  a.put({ phase: 'home' })
  await a.wait(700)
}

export default function OnzioDemo() {
  const still = useReducedMotion()
  // The first time, the chat waits for the ball to roll in
  const greeted = useRef(false)
  const script = useCallback(async (a: Act<S>) => {
    await a.wait(greeted.current ? 900 : 3000)
    greeted.current = true
    await story(a)
  }, [])

  return (
    <Stage width={592} height={584} compact={{ below: 440, width: 342, height: 582 }} fill initial={initial} poster={poster} script={script} className="oz">
      {({ phase }) => (
        <>
          <Mascots phase={phase} still={still} />
          <Assistant phase={phase} />
        </>
      )}
    </Stage>
  )
}

function Assistant({ phase }: { phase: Phase }) {
  const at = (from: Phase) => ORDER.indexOf(phase) >= ORDER.indexOf(from)
  const draft = useRef<HTMLSpanElement>(null)
  const sent = useRef<HTMLParagraphElement>(null)

  // The sent words lift out of the composer and land as the message
  useLayoutEffect(() => {
    const words = draft.current, pill = sent.current
    if (phase !== 'sent' || !words || !pill) return
    const from = words.getBoundingClientRect(), to = pill.getBoundingClientRect(), pad = getComputedStyle(pill)
    const scale = to.width / pill.offsetWidth || 1
    const dx = (from.left - to.left) / scale - parseFloat(pad.paddingLeft), dy = (from.top - to.top) / scale - parseFloat(pad.paddingTop)
    pill.animate([
      { transform: `translate(${dx}px, ${dy}px)`, backgroundColor: 'rgb(227 241 231 / 0)', color: '#0d0d0d', offset: 0 },
      { backgroundColor: 'rgb(227 241 231 / 0)', offset: 0.35 },
      { transform: 'none', backgroundColor: 'rgb(227 241 231)', color: '#0f2a1b' },
    ], { duration: 680, easing: 'cubic-bezier(.32, .72, 0, 1)' })
  }, [phase])

  return (
    <div className="oz-panel" data-started={(at('sent') && phase !== 'clear') || undefined}>
      <div className="oz-head">Onzio Assistant</div>

      <p className="oz-greeting">What changed this week?</p>

      <div className="oz-thread" data-clear={phase === 'clear' || undefined}>
        {at('sent') && <p ref={sent} className="oz-sent">{QUESTION}</p>}
        {phase === 'thinking' && (
          <p className="oz-thinking"><span className="oz-thinking__ball"><ThinkingBall /></span><span className="oz-shimmer">Thinking</span></p>
        )}
        {at('reply') && (
          <p className="oz-reply">
            {ANSWER.map((word, i) => <span key={i} style={{ '--i': i } as CSSProperties}>{word} </span>)}
          </p>
        )}
        {at('card') && <ChangeCard pressed={phase === 'press'} applied={at('applied')} />}
      </div>

      <div className="oz-dock">
        <div className="oz-composer">
          <span className="oz-tool"><Icon name="plus" size={18} /></span>
          <span className="oz-field">
            <span className="oz-placeholder" data-hidden={phase === 'draft' || undefined}>Tell Onzio what changed…</span>
            {(phase === 'draft' || phase === 'sent') && <span ref={draft} className="oz-draft" data-leaving={phase === 'sent' || undefined}>{QUESTION}</span>}
          </span>
          <span className="oz-tool oz-tool--mic"><Icon name="mic" size={18} /></span>
          <span className="oz-tool oz-send" data-on={phase === 'draft' || phase === 'sent' || undefined} data-press={phase === 'sent' || undefined}><Icon name="arrowUp" size={17} /></span>
        </div>
      </div>
    </div>
  )
}

function ChangeCard({ pressed, applied }: { pressed: boolean; applied: boolean }) {
  return (
    <div className="oz-card" data-applied={applied || undefined}>
      <div className="oz-card__head">
        <span className="oz-tile"><Icon name="calendar" size={18} /></span>
        <span className="oz-card__titles"><b>2 changes ready</b><span>Review, then apply to your public site.</span></span>
        <span className="oz-status"><span aria-hidden={applied}>Waiting for you</span><span aria-hidden={!applied}>Applied</span></span>
      </div>
      {ROWS.map((row, i) => (
        <div key={row.title} className="oz-row" style={{ '--i': i } as CSSProperties}>
          <span className="oz-tile">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {row.icon === 'crest' ? <img src={crest.src} alt="" width={20} height={20} /> : <Icon name={row.icon} size={17} />}
          </span>
          <span className="oz-row__name"><b>{row.title}</b><span>{row.detail}</span></span>
          <span className="oz-row__change"><span data-was>5:30 PM</span><Icon name="arrowRight" size={13} /><span>7:00 PM</span></span>
          <span className="oz-check"><Icon name="check" size={13} /></span>
        </div>
      ))}
      <div className="oz-card__foot">
        <p className="oz-done" aria-hidden={!applied}><span className="oz-check"><Icon name="check" size={13} /></span>2 changes applied</p>
        <span className="oz-apply" data-press={pressed || undefined}><Icon name="check" size={16} />Apply 2 changes</span>
      </div>
    </div>
  )
}
