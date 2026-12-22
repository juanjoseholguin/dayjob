// The picture people take home: the room they worked in and how each task felt.
import type { Shift } from './shifts'
export type Felt = { feel: number; note: string }[]
const F = '"Bricolage Grotesque Variable"', TAG = ['Not for me', 'It was fine', 'I would do that again'], BG = ['#ffd9dc', '#ffedb0', '#bdf0d2']
export const headline = (l: Felt) => { const n = l.filter(x => x.feel === 2).length, no = l.filter(x => x.feel === 0).length; return n === 3 ? 'I would go back tomorrow.' : n === 2 ? 'I would do most of it again.' : n === 1 ? 'One part of it is me.' : no > 1 ? 'Not my job. Glad I tried it.' : 'Fine for a day. Not for a career.' }
function wrap(x: CanvasRenderingContext2D, t: string, w: number) { const out: string[] = []; let l = ''; for (const k of t.split(' ')) { if (l && x.measureText(l + ' ' + k).width > w) { out.push(l); l = k } else l = l ? l + ' ' + k : k } return [...out, l] }
export function drawCard(job: Shift, log: Felt, room: HTMLCanvasElement) {
  const c = document.createElement('canvas'), x = c.getContext('2d')!; c.width = 1080; c.height = 1350
  const g = x.createLinearGradient(0, 0, 0, 1350); g.addColorStop(0, '#2b1478'); g.addColorStop(1, '#a548d2'); x.fillStyle = g; x.fillRect(0, 0, 1080, 1350)
  x.fillStyle = '#fff'; x.textBaseline = 'alphabetic'; x.letterSpacing = '-2px'; x.font = `800 46px ${F}`; x.fillText('Dayjob', 64, 104); x.letterSpacing = '0px'; x.font = `600 32px ${F}`; x.textAlign = 'right'; x.fillText(`My day as a ${job.job.toLowerCase()}`, 1016, 102); x.textAlign = 'left'
  x.letterSpacing = '-5px'; x.font = `800 104px ${F}`; const L = wrap(x, headline(log), 950); L.forEach((l, i) => x.fillText(l, 60, 226 + i * 98)); x.letterSpacing = '0px'
  x.drawImage(room, 0, 226 + (L.length - 1) * 98 - 10)
  log.forEach((l, i) => { const y = 942 + i * 112; x.fillStyle = '#fff'; x.beginPath(); x.roundRect(64, y, 952, 96, 30); x.fill(); x.fillStyle = '#1a1140'; x.font = `700 34px ${F}`; x.fillText(job.tasks[i].trait.key, 98, y + 60); x.font = `700 28px ${F}`; const w = x.measureText(TAG[l.feel]).width + 48; x.fillStyle = BG[l.feel]; x.beginPath(); x.roundRect(994 - w, y + 20, w, 56, 28); x.fill(); x.fillStyle = '#1a1140'; x.fillText(TAG[l.feel], 994 - w + 24, y + 58) })
  x.fillStyle = '#fff'; x.font = `600 30px ${F}`; x.fillText('Which job would you try for a day?', 64, 1314); x.textAlign = 'right'; x.fillText(location.host.includes('localhost') ? 'dayjob' : location.host, 1016, 1314)
  return c
}
export async function shareCard(c: HTMLCanvasElement, job: Shift): Promise<'shared' | 'saved' | ''> {
  const b = await new Promise<Blob | null>(r => c.toBlob(r, 'image/png')); if (!b) return ''
  const f = new File([b], `dayjob-${job.id}.png`, { type: 'image/png' }), d = { files: [f], text: `I worked a day as a ${job.job.toLowerCase()}. Try it: ${location.origin}` }
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.(d)) { try { await navigator.share(d); return 'shared' } catch { return '' } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return 'saved'
}
