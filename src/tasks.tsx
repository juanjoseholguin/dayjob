import { useEffect, useRef, useState } from 'react'
import { DISH, PATIENT, type Line, type Task } from './shifts'
type Cue = (n: string, v?: unknown) => void
type P<T extends Task['kind'] = Task['kind']> = { task: Extract<Task, { kind: T }>; cue: Cue; done: (note: string) => void }
const Next = ({ on, t = 'Continue' }: { on: () => void; t?: string }) => <button className="btn" onClick={on} autoFocus>{t}</button>

export function Triage({ task, cue, done }: P<'triage'>) {
  const [order, set] = useState<string[]>([]), [show, reveal] = useState(false); useEffect(() => cue('reset'), [])
  const tap = (id: string) => { if (show) return; set(o => o.includes(id) ? o.filter(x => x !== id) : [...o, id]); cue('focus', id) }
  const go = () => { reveal(true); order.forEach((id, i) => setTimeout(() => cue('call', id), i * 1300)) }, right = order.filter((id, i) => PATIENT.find(p => p.id === id)!.rank === i + 1).length
  const list = show ? [...PATIENT].sort((a, b) => a.rank - b.rank) : PATIENT
  return <><ul className="cards">{list.map(p => { const n = order.indexOf(p.id) + 1; return <li key={p.id}><button className={n ? 'on' : ''} disabled={show} onClick={() => tap(p.id)} onPointerEnter={() => !show && cue('focus', p.id)}><i>{show ? p.rank : n || ''}</i><span><b>{p.name}</b>{show ? <em className={n === p.rank ? 'ok' : ''}>{n === p.rank ? 'Same as you. ' : `You said ${n}. `}{p.why}</em> : <>{p.c}<small>{p.v}</small></>}</span></button></li> })}</ul>
    {show ? <><p className="why">{task.why}</p><Next on={() => done(right === 4 ? 'You called all four in the right order.' : order[0] === 'dana' ? 'You saw who could not wait.' : 'Dana needed you first. Now you know the sign: trouble breathing.')} /></> : <button className="btn" disabled={order.length < 4} onClick={go}>{order.length < 4 ? `${4 - order.length} to go` : 'Call them in'}</button>}</>
}
export function Talk({ task, cue, done }: P<'talk'>) {
  const [i, setI] = useState(0), [ans, setA] = useState<number | null>(null), [sum, setS] = useState(0); useEffect(() => cue('talk'), []); const l: Line = task.lines[i], a = ans === null ? null : l.options[ans], last = i === task.lines.length - 1
  return <><blockquote><b>{l.who}</b>{l.says}</blockquote><ul className="opts">{l.options.map((o, k) => <li key={o.t}><button disabled={ans !== null} className={ans === k ? 'on' : ans !== null ? 'dim' : ''} onClick={() => { setA(k); setS(s => s + o.good); cue('calm', o.good > 0) }}>{o.t}</button></li>)}</ul>
    {a && <><p className={'back g' + a.good}>{a.back}</p>{last && <p className="why">{task.why}</p>}<Next on={() => { if (last) done(sum >= 4 ? 'You found the right words, twice.' : sum >= 2 ? 'You got through it.' : 'That one stung. It does for everybody at first.'); else { setI(i + 1); setA(null) } }} /></>}</>
}
export function Pick({ task, cue, done }: P<'pick'>) {
  const [on, set] = useState<number[]>([]), [show, reveal] = useState(false); useEffect(() => cue('end'), []); const need = task.items.filter(x => x.ok).length, right = on.filter(k => task.items[k].ok).length
  return <><ul className="chips">{task.items.map((x, k) => { const s = on.includes(k); return <li key={x.t}><button aria-pressed={s} disabled={show || (!s && on.length >= need)} className={(s ? 'on ' : '') + (show ? x.ok ? 'yes' : 'no' : '')} onClick={() => set(o => s ? o.filter(q => q !== k) : [...o, k])}>{x.t}{show && <em>{x.why}</em>}</button></li> })}</ul>
    {show ? <><p className="why">{task.why}</p><Next on={() => done(right === need ? 'All four. Nothing got lost.' : `${right} of ${need}. The next person will ask about the rest.`)} /></> : <button className="btn" disabled={on.length < need} onClick={() => { reveal(true); cue('cheer') }}>{on.length < need ? `Pick ${need - on.length} more` : 'That is it'}</button>}</>
}
const TAPS = [[50, 14], [34, 17], [50, 91], [66, 89], [40, 93], [58, 90]]
export function Spot({ task, done }: P<'spot'>) {
  const [hit, set] = useState(''), [n, setN] = useState(0), [say, setSay] = useState(''); useEffect(() => { const t = setInterval(() => setN(x => Math.min(6, x + 1)), 520); return () => clearInterval(t) }, [])
  const miss: Record<string, string> = { ad: 'They tap it, yes. But it is only loud. Something else is not doing its job.', where: 'They filled this in without trouble.', price: 'Everyone found the price.', rate: 'People land here by mistake, looking for the way forward. So where is the way forward?' }
  const B = (id: string, c: string, x: React.ReactNode) => <button className={c + (hit === id ? ' hit' : '')} disabled={hit === 'go'} onClick={() => { set(id); setSay(miss[id] ?? '') }}>{x}</button>
  return <><div className="phone"><div className="scr">{B('ad', 'ad', <>Win a cruise!<small>Tap to play</small></>)}{B('where', 'f', <><small>From</small>Central</>)}{B('where', 'f', <><small>To</small>Harbour</>)}{B('price', 'pr', <>1 ticket <b>$4.20</b></>)}{B('go', 'go', 'Continue')}{B('rate', 'rate', 'Rate our app')}{TAPS.slice(0, n).map(([x, y], i) => <i key={i} style={{ left: x + '%', top: y + '%' }} />)}</div></div>
    {hit === 'go' ? <><p className="back g2">That is it. The one button they need looks switched off, so they tap whatever is bright.</p><p className="why">{task.why}</p><Next on={() => done('You found the button that looked dead.')} /></> : <p className="back">{say || 'Six taps, zero tickets.'}</p>}</>
}
const BL: Record<string, string> = { offer: 'Cruise offer', rate: 'Rate our app', buy: 'Buy ticket', price: 'Tickets and price', where: 'Where to?' }
export const people = (o: string[]) => { const p = (k: string) => o.indexOf(k); let s = 5; if (p('where') !== 0) s--; if (p('price') < p('where')) s--; if (p('buy') < p('price')) s--; if (p('offer') < p('buy')) s -= 2; if (p('rate') < p('buy')) s--; return Math.max(0, s) }
export function Arrange({ task, cue, done }: P<'arrange'>) {
  const [o, set] = useState(['offer', 'rate', 'where', 'buy', 'price']), [res, setR] = useState<number[]>([]), [busy, setB] = useState(false), drag = useRef<number | null>(null); useEffect(() => cue('order', o), [o])
  const move = (i: number, j: number) => { if (j < 0 || j > 4 || busy) return; set(x => { const y = [...x]; const [k] = y.splice(i, 1); y.splice(j, 0, k); return y }) }, best = res.at(-1) ?? -1
  const test = () => { setB(true); const s = people(o); cue('test', s); setTimeout(() => { setR(r => [...r, s]); setB(false) }, 2400) }
  return <><ol className="blocks">{o.map((k, i) => <li key={k} className={k} draggable={!busy} onDragStart={() => { drag.current = i }} onDragOver={e => { e.preventDefault(); if (drag.current !== null && drag.current !== i) { move(drag.current, i); drag.current = i } }} onDragEnd={() => { drag.current = null }}><span>{BL[k]}</span><button aria-label={`Move ${BL[k]} up`} disabled={!i || busy} onClick={() => move(i, i - 1)}>↑</button><button aria-label={`Move ${BL[k]} down`} disabled={i === 4 || busy} onClick={() => move(i, i + 1)}>↓</button></li>)}</ol>
    {res.length > 0 && <p className={'back g' + (best >= 4 ? 2 : best >= 2 ? 1 : 0)}>Test {res.length}: {best} of 5 bought a ticket. {best === 5 ? 'Nobody got lost.' : best >= 4 ? 'So close.' : people(o) === best ? 'What do people need to see first?' : 'You changed it. Test again.'}</p>}
    {best >= 4 ? <><p className="why">{task.why}</p><div className="two">{best < 5 && <button className="btn ghost" disabled={busy} onClick={test}>Test again</button>}<Next on={() => { cue('cheer'); done(best === 5 ? `Five of five, after ${res.length} ${res.length === 1 ? 'test' : 'tests'}.` : `Four of five after ${res.length} tests. Good enough to ship.`) }} t="Ship it" /></div></> : <button className="btn" disabled={busy} onClick={test}>{busy ? 'They are trying it…' : 'Test with five people'}</button>}</>
}
type Tk = { id: number; d: number; born: number; st: 'wait' | 'cook' | 'out' | 'lost'; cook?: number; from?: number }
const LINE = [3, 0, 5, 1, 2, 4, 0, 3, 1, 5, 2, 1], GAP = 2.7, PAT = 17
export function Rush({ task, cue, done }: P<'rush'>) {
  const [run, setRun] = useState(false), [t, setT] = useState(0), tk = useRef<Tk[]>([]), last = useRef(0), out = useRef(0)
  useEffect(() => { if (!run) return; let raf = 0, t0 = performance.now(); const f = (now: number) => { const q = (now - t0) / 1000, L = tk.current; while (L.length < 12 && q > L.length * GAP) L.push({ id: L.length, d: LINE[L.length], born: q, st: 'wait' }); for (const x of L) { if (x.st === 'wait' && q - x.born > PAT) x.st = 'lost'; if (x.st === 'cook' && q - x.from! > DISH[x.d][1]) { x.st = 'out'; cue('plate', out.current++) } } const b = [0, 1].map(c => L.some(x => x.st === 'cook' && x.cook === c)); if (Math.floor(q * 5) !== last.current) { last.current = Math.floor(q * 5); cue('busy', b) } setT(q); if (L.length === 12 && L.every(x => x.st === 'out' || x.st === 'lost')) { cue('busy', [false, false]); cue('cheer'); setRun(false); return } raf = requestAnimationFrame(f) }; raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf) }, [run])
  const L = tk.current, served = L.filter(x => x.st === 'out').length, lost = L.filter(x => x.st === 'lost').length, over = L.length === 12 && !run
  const give = (x: Tk) => { const c = [0, 1].find(c => !L.some(y => y.st === 'cook' && y.cook === c)); if (c === undefined) return; x.st = 'cook'; x.cook = c; x.from = t }
  if (over) return <><p className="big">{served}<small> of 12 served</small></p><p className={'back g' + (served > 9 ? 2 : served > 6 ? 1 : 0)}>{served === 12 ? 'Nobody left hungry. That almost never happens.' : served > 9 ? 'A good Friday. The ones who left will hear about it.' : 'Rough night. Quick plates first keep the line moving.'}</p><p className="why">{task.why}</p><Next on={() => done(`You got ${served} plates out on a Friday.`)} /></>
  if (!run) return <button className="btn" onClick={() => setRun(true)}>Open the doors</button>
  return <><div className="cooks">{['Marco', 'Ana'].map((n, c) => { const x = L.find(y => y.st === 'cook' && y.cook === c); return <div key={n} className={x ? 'busy' : ''}><b>{n}</b><span>{x ? DISH[x.d][0] : 'Free'}</span><i style={{ width: x ? Math.min(100, (t - x.from!) / DISH[x.d][1] * 100) + '%' : 0 }} /></div> })}</div>
    <ul className="tickets">{L.filter(x => x.st === 'wait').map(x => { const k = 1 - (t - x.born) / PAT; return <li key={x.id}><button onClick={() => give(x)} style={{ '--k': k } as React.CSSProperties} className={k < .35 ? 'hot' : ''}><b>{DISH[x.d][0]}</b><small>{DISH[x.d][1].toFixed(0)} min</small><i /></button></li> })}</ul><p className="score">{served} served{lost ? `, ${lost} left` : ''} · {12 - L.length} more coming</p></>
}
