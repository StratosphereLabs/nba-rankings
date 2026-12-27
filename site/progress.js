const eastern = new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'})
export const dayOf = data => eastern.format(new Date(data.updated))
const shift = (day,n) => new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10)

export function previousWeek(data) {
  if (!data.history) return null
  const date = shift(dayOf(data),-7)
  const rows = data.history[date]
  return rows ? {date,ranks:new Map(rows.map(([id],i)=>[id,i+1]))} : null
}

export function weeklyPoints(data,p) {
  if (!data.history) return []
  const today = dayOf(data)
  const first = Object.keys(data.history).sort()[0]
  const points = []
  // Completed Saturdays plus the current, possibly partial week.
  for (let day=shift(today,-(new Date(today).getUTCDay()+1)); day>=first; day=shift(day,-7)) {
    const rows = data.history[day]
    const i = rows?.findIndex(([id])=>id===p.id) ?? -1
    points.unshift({label:day, rank:i<0?null:i+1, overall:rows?.[i]?.[1],
      status:i>=0 ? null : rows?'Unranked':'No snapshot'})
  }
  points.push({label:today,rank:p.rank,overall:p.overall})
  return points.map(point=>({...point,tick:point.label.slice(5).replace('-','/')}))
}

export function chart(target, series) {
  const points = series.slice()
  while (points.length && !points[0].rank && !points[0].status) points.shift()
  while (points.length && !points.at(-1).rank) points.pop()
  if (!points.length) {
    target.textContent = series.length ? 'No ranked seasons available.' : 'Weekly rankings were not recorded for this season.'
    return
  }
  const ranked = points.filter(p=>p.rank)
  const ranks = ranked.map(p=>p.rank), ratings = ranked.map(p=>p.overall)
  const best = Math.min(...ranks)
  const step = Math.max(1,Math.ceil((Math.max(...ranks)-best)/4))
  const top = Math.max(1,best-Math.floor(step/2))
  const rankStep = Math.ceil((Math.max(...ranks)-top)/4) || 1
  const low = Math.floor(Math.min(...ratings)*10)/10
  const ratingStep = Math.max(.1,Math.ceil((Math.max(...ratings)-low)*2.5)/10)
  const x = i=>points.length===1?200:40+320*i/(points.length-1)
  const y = (p,key)=>key==='rank'?14+32*(p.rank-top)/rankStep:142-32*(p.overall-low)/ratingStep
  let grid='', lines=''
  for(let i=0;i<=4;i++) {
    const h = 14+i*32
    grid += `<path d="M40 ${h}h320" stroke="var(--line)"/>
      <text class="position" x="34" y="${h+4}" text-anchor="end">#${top+i*rankStep}</text>
      <text class="rating" x="366" y="${h+4}">${(low+(4-i)*ratingStep).toFixed(1)}</text>`
  }
  for (let i=0;i<points.length;i++) {
    grid += `<path d="M${x(i)} 143v4" stroke="currentColor"/>`
  }
  const ticks = Math.min(points.length,5)
  for(let j=0;j<ticks;j++) {
    const i = Math.round(j*(points.length-1)/Math.max(1,ticks-1))
    grid += `<text x="${x(i)}" y="164" text-anchor="middle">${points[i].tick}</text>`
  }
  for(const key of ['rank','overall']) {
    let path='',dots=''
    points.forEach((p,i)=>{
      if (!p.rank) return
      const h = y(p,key)
      path += (points[i-1]?.rank?'L':'M')+x(i)+' '+h
      dots += `<circle cx="${x(i)}" cy="${h}" r="3"/>`
    })
    lines += `<g class="${key==='rank'?'position':'rating'}"><path d="${path}" fill="none" stroke="currentColor" stroke-width="2.5"/>${dots}</g>`
  }
  target.innerHTML = `<div class="readout"><b></b><span class="position"></span><span class="rating"></span></div>
    <svg viewBox="0 0 400 172" role="slider" aria-label="${target.previousElementSibling.textContent}" tabindex="0"
    aria-valuemin="1" aria-valuemax="${points.length}">${grid}<line y1="8" y2="148" stroke="currentColor" stroke-dasharray="3 3"/>${lines}</svg>`
  const svg = target.querySelector('svg'), marker = svg.querySelector('line')
  const [date,rank,rating] = target.firstElementChild.children
  let index
  function show(i) {
    index = Math.max(0,Math.min(points.length-1,i))
    const p = points[index]
    marker.setAttribute('x1',x(index))
    marker.setAttribute('x2',x(index))
    date.textContent = p.label
    rank.textContent = p.rank ? 'League rank #'+p.rank : p.status || 'League rank —'
    rating.textContent = 'Overall '+(p.rank?p.overall.toFixed(3):'—')
    svg.setAttribute('aria-valuenow',index+1)
    svg.setAttribute('aria-valuetext',[date,rank,rating].map(el=>el.textContent).join(', '))
  }
  svg.onpointermove = svg.onpointerdown = event=>{
    const rect = svg.getBoundingClientRect()
    show(Math.round(((event.clientX-rect.left)*400/rect.width-40)/320*(points.length-1)))
  }
  svg.onkeydown = event=>{
    const next = {ArrowLeft:index-1,ArrowRight:index+1,Home:0,End:points.length-1}[event.key]
    if (Number.isInteger(next)) {
      event.preventDefault()
      show(next)
    }
  }
  show(points.length-1)
  if (ranked.length===1) target.append('Only one ranked observation available.')
}
