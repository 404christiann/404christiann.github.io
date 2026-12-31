import { useEffect, useRef } from 'react'
import { watchInView } from '../../kit/in-view'
import { Ball, BALL_SHAPE, type BallApi } from './ball'
import { startSaccades } from './idle'
import { Trophy, type TrophyApi } from './trophy'

// The trophy and ball from Onzio's contact form, standing on the assistant's
// top edge. The ball rolls in and bumps the trophy the first time it is seen,
// then they read along with the chat and celebrate when the changes apply.

export type Phase = 'home' | 'draft' | 'sent' | 'thinking' | 'reply' | 'card' | 'press' | 'applied' | 'clear'

type Step = [ms: number, run: () => void]
type Look = [lon: number, lat: number]

/** Where they look at each step, in degrees: the composer, the thread, the card. */
const READING: Partial<Record<Phase, Look>> = {
  draft: [-4, -24],
  sent: [16, -14],
  thinking: [-18, -14],
  reply: [-8, -18],
  card: [4, -24],
  press: [10, -24],
}

/** The right-hand outline of the trophy's base in its 1254px render. The rolling ball meets the first point it reaches. */
const BASE: Look[] = [[872, 945], [872, 1020], [872, 1100], [888, 1110], [898, 1120], [904, 1140], [900, 1160], [893, 1170]]
const TROPHY_BOX = 1254
/** In ball boxes: where the roll starts, its deceleration, and the speed it keeps off the trophy's base. */
const ROLL = { from: 1.4, decel: 2.4, restitution: 0.42 }

export function Mascots({ phase, still }: { phase: Phase; still: boolean }) {
  const root = useRef<HTMLDivElement>(null)
  const trophyCell = useRef<HTMLSpanElement>(null)
  const ballCell = useRef<HTMLSpanElement>(null)
  const mover = useRef<HTMLSpanElement>(null)
  const trophy = useRef<TrophyApi>(null)
  const ball = useRef<BallApi>(null)
  const cue = useRef<(phase: Phase) => void>(null)

  useEffect(() => {
    const t = trophy.current, b = ball.current, el = root.current, cup = trophyCell.current, cell = ballCell.current, roller = mover.current
    const stage = el?.closest<HTMLElement>('.ss-stage')
    if (!t || !b || !el || !cup || !cell || !roller || !stage) return

    let now: Phase = 'home'
    let ready = still, busyUntil = 0, raf = 0
    let beats: number[] = [], stops: (() => void)[] = []
    const both = (run: (face: BallApi | TrophyApi) => void) => { run(t); run(b) }

    const stopIdle = () => { stops.forEach((stop) => stop()); stops = [] }
    const settle = () => {
      stopIdle()
      if (still) return
      const at = READING[now]
      if (at) both((face) => face.look(at[0], at[1], 'smooth'))
      else stops = [startSaccades(t, { every: [2800, 5200] }), startSaccades(b, { every: [2400, 4800] })]
    }
    const act = (ms: number, steps: Step[]) => {
      stopIdle()
      beats.forEach(clearTimeout)
      both((face) => face.squint(false))
      busyUntil = performance.now() + ms
      beats = [...steps, [ms, settle] as Step].map(([at, run]) => window.setTimeout(run, at))
    }

    const celebrate = () => act(2600, [
      [0, () => { b.look(-10, 6); b.squint(true); b.hop(34) }],
      [130, () => { t.look(0, 8); t.squint(true); t.hop(46, 6) }],
      [700, () => b.hop(24)],
      [1500, () => { b.look(-28, 4); t.look(28, 6) }],
      [2200, () => both((face) => face.squint(false))],
    ])

    cue.current = (next) => {
      now = next
      if (!ready) return
      if (next === 'applied') celebrate()
      else if (performance.now() >= busyUntil) {
        settle()
        if (next === 'sent') t.blink()
        if (next === 'card') b.blink({ twice: true })
      }
    }

    const rollIn = (onBump: (speed: number) => void, onRest: () => void) => {
      const k = cup.offsetWidth / TROPHY_BOX, size = cell.offsetWidth, r = BALL_SHAPE.r * size
      const cx = cell.offsetLeft + BALL_SHAPE.x * size, cy = cell.offsetTop + BALL_SHAPE.ground * size - r
      let touch = -Infinity
      for (const [px, py] of BASE) {
        const dy = cy - (cup.offsetTop + py * k)
        if (Math.abs(dy) < r) touch = Math.max(touch, cup.offsetLeft + px * k + Math.sqrt(r * r - dy * dy))
      }
      const gap = cx - touch, bump = gap > 1 && gap < size
      // Solved backwards so the ball comes to rest exactly on its spot
      const a = ROLL.decel * size, x0 = ROLL.from * size, hit = bump ? Math.sqrt(2 * a * gap) / ROLL.restitution : 0
      let x = x0, v = -Math.sqrt(hit * hit + 2 * a * (x0 + (bump ? gap : 0))), bounced = !bump, last = performance.now()
      const start = last
      const frame = (time: number) => {
        let dt = Math.min(0.05, (time - last) / 1000)
        last = time
        while (dt > 0 && v !== 0) {
          const h = Math.min(0.004, dt), dir = Math.sign(v)
          dt -= h
          v -= dir * a * h
          if (Math.sign(v) !== dir) v = 0
          x += v * h
          if (!bounced && x <= -gap) { x = -gap; bounced = true; onBump(-v / size); v = -v * ROLL.restitution }
        }
        if (v === 0) x = 0
        roller.style.transform = x ? `translateX(${x.toFixed(2)}px)` : ''
        roller.style.opacity = String(Math.min(1, (time - start) / 160))
        // Rolling without slipping: it turns by the distance over its radius
        b.roll?.((x / r) * (180 / Math.PI))
        if (v === 0) onRest()
        else raf = requestAnimationFrame(frame)
      }
      raf = requestAnimationFrame(frame)
    }

    let unwatch = () => {}
    const greet = (inView: boolean) => {
      if (!inView) return
      unwatch()
      t.look(26, -2)
      rollIn((speed) => {
        t.rock(-Math.min(6, Math.max(2, speed * 1.5)))
        t.blink(); t.look(30, -12); b.blink()
      }, () => {
        const hello: Step[] = [
          [120, () => { b.look(-28, 2); t.look(28, 4) }],
          [420, () => { b.squint(true); b.hop(30) }],
          [560, () => { t.squint(true); t.hop(26) }],
          [1300, () => both((face) => face.squint(false))],
        ]
        ready = true
        act(1400, hello)
      })
    }
    if (still) roller.style.opacity = '1'
    else unwatch = watchInView(stage, greet)

    return () => {
      unwatch(); stopIdle(); beats.forEach(clearTimeout); cancelAnimationFrame(raf)
    }
  }, [still])

  useEffect(() => { cue.current?.(phase) }, [phase])

  return (
    <div ref={root} className="oz-mascots">
      <span ref={trophyCell} className="oz-mascot oz-mascot--trophy"><Trophy ref={trophy} /></span>
      <span ref={ballCell} className="oz-mascot oz-mascot--ball">
        <span ref={mover} className="oz-mascot__mover"><Ball ref={ball} /></span>
      </span>
    </div>
  )
}
