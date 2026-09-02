import { useEffect, useRef, useState, type MouseEvent } from 'react'

const chapters = [
  { id: 'inicio', label: 'Início' }, { id: 'essencia', label: 'Essência' },
  { id: 'roteiro', label: 'Roteiro' }, { id: 'experiencia', label: 'Experiência' },
  { id: 'reserva', label: 'Reserva' }
]
const frameUrl = (i: number) => `/ezgif-3f1b0fa5921bd5d4-jpg/ezgif-frame-${String(i + 1).padStart(3, '0')}.jpg`

function CinematicCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneRef = useRef<HTMLElement>(null)
  const journeyRef = useRef(false)
  const [loaded, setLoaded] = useState(0)
  useEffect(() => {
    const canvas = canvasRef.current!, scene = sceneRef.current!, ctx = canvas.getContext('2d', { alpha: false })!
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const total = 300, maxCachedFrames = 32
    const images = new Map<number, HTMLImageElement>(), pending = new Set<number>()
    let target = 0, current = 0, shown = -1, raf = 0, mounted = true

    const draw = (requested:number) => {
      let nearest = -1
      for (const [index, image] of images) {
        if (!image.complete || !image.naturalWidth) continue
        if (nearest < 0 || Math.abs(index-requested) < Math.abs(nearest-requested)) nearest=index
      }
      if (nearest < 0 || nearest === shown) return
      const img=images.get(nearest)!,s=Math.max(canvas.width/img.naturalWidth,canvas.height/img.naturalHeight),w=img.naturalWidth*s,h=img.naturalHeight*s
      ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(img,(canvas.width-w)/2,(canvas.height-h)/2,w,h);shown=nearest
    }
    const trimCache = (keep:number) => {
      if (images.size <= maxCachedFrames) return
      const removable=[...images.keys()].filter(index=>index!==shown).sort((a,b)=>Math.abs(b-keep)-Math.abs(a-keep))
      while(images.size>maxCachedFrames&&removable.length){const index=removable.shift()!;const image=images.get(index);if(image)image.src='';images.delete(index)}
    }
    const load = (index:number) => {
      if(index<0||index>=total||images.has(index)||pending.has(index)||pending.size>=20)return
      pending.add(index)
      const img=new Image();img.decoding='async'
      img.onload=()=>{pending.delete(index);if(!mounted)return;images.set(index,img);if(index===0)setLoaded(100);draw(Math.round(current));trimCache(Math.round(current))}
      img.onerror=()=>pending.delete(index)
      img.src=frameUrl(index)
    }
    const requestWindow = (center:number) => {
      load(center)
      for(let distance=1;distance<=6;distance++){load(center+distance);load(center-distance)}
    }
    const resize = () => { const dpr=Math.min(devicePixelRatio,2); canvas.width=Math.round(innerWidth*dpr); canvas.height=Math.round(innerHeight*dpr); shown=-1;draw(Math.round(current)) }
    const update = () => {
      const r=scene.getBoundingClientRect(),distance=Math.max(1,scene.offsetHeight-innerHeight),progress=Math.max(0,Math.min(1,-r.top/distance))
      target=(reduced&&!journeyRef.current?Math.round(progress*11)/11:progress)*(total-1)
    }
    const tick = () => { current=reduced&&!journeyRef.current?target:current+(target-current)*.16;const i=Math.round(current);requestWindow(i);draw(i);raf=requestAnimationFrame(tick) }
    resize();load(0);update();tick()
    addEventListener('scroll',update,{passive:true});addEventListener('resize',resize)
    return()=>{mounted=false;cancelAnimationFrame(raf);images.forEach(image=>image.src='');images.clear();removeEventListener('scroll',update);removeEventListener('resize',resize)}
  },[])

  const startJourney = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault()
    const destination = document.getElementById('essencia')
    if (!destination) return

    const start = window.scrollY
    const end = destination.offsetTop
    const distance = end - start
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const duration = reduced ? 6000 : 12000
    const startedAt = performance.now()
    const root = document.documentElement
    const previousScrollBehavior = root.style.scrollBehavior
    journeyRef.current = true
    root.style.scrollBehavior = 'auto'

    const move = (time: number) => {
      const progress = Math.min((time - startedAt) / duration, 1)
      const eased = -(Math.cos(Math.PI * progress) - 1) / 2
      window.scrollTo(0, start + distance * eased)
      if (progress < 1) {
        requestAnimationFrame(move)
      } else {
        journeyRef.current = false
        root.style.scrollBehavior = previousScrollBehavior
      }
    }

    requestAnimationFrame(move)
  }

  return <section id="inicio" ref={sceneRef} className="cinema"><canvas ref={canvasRef}/><div className="shade"/><div className="hero"><p className="eyebrow">Paris · 48°51′ N</p><h1>Além do destino.</h1><p>Uma viagem desenhada no ritmo da cidade — íntima, inesperada e inteiramente sua.</p><a className="button" href="#essencia" onClick={startJourney}>Iniciar viagem <span>↓</span></a></div><div className="load" style={{opacity:loaded===100?0:1}}><i style={{width:`${loaded}%`}}/></div><a href="#essencia" className="scroll-cue" aria-label="Ir para a próxima seção"><span/>Explore</a></section>
}

export default function App(){
 const [active,setActive]=useState('inicio'),[progress,setProgress]=useState(0),[open,setOpen]=useState(false)
 useEffect(()=>{const obs=new IntersectionObserver(e=>e.forEach(x=>x.isIntersecting&&setActive(x.target.id)),{rootMargin:'-40% 0px -50%'});chapters.forEach(c=>{const el=document.getElementById(c.id);if(el)obs.observe(el)});const scroll=()=>setProgress(scrollY/(document.documentElement.scrollHeight-innerHeight)*100);addEventListener('scroll',scroll,{passive:true});scroll();return()=>{obs.disconnect();removeEventListener('scroll',scroll)}},[])
 return <><div className="progress" style={{transform:`scaleX(${progress/100})`}}/><header className={progress>1?'scrolled':''}><a className="brand" href="#inicio">LUMIÈRE<small>VOYAGES</small></a><button className="menu" onClick={()=>setOpen(!open)} aria-expanded={open} aria-label="Abrir navegação"><span/><span/></button><nav className={open?'open':''}>{chapters.map(c=><a key={c.id} href={`#${c.id}`} aria-current={active===c.id?'page':undefined} onClick={()=>setOpen(false)}>{c.label}</a>)}</nav><a className="header-cta" href="#reserva">Planejar viagem</a></header><main><CinematicCanvas/><section id="essencia" className="chapter light reveal"><div className="kicker">01 · A essência</div><div className="statement"><h2>Paris não se visita.<br/><em>Paris se sente.</em></h2><p>Da primeira luz sobre o Sena ao último brinde em Saint-Germain, criamos espaço para aquilo que nenhum roteiro consegue prever.</p></div><div className="facts"><article><b>12</b><span>arrondissements<br/>para descobrir</span></article><article><b>24h</b><span>de curadoria<br/>durante a viagem</span></article><article><b>1</b><span>jornada<br/>verdadeiramente sua</span></article></div></section><section id="roteiro" className="chapter dark"><div className="kicker">02 · Seu roteiro</div><div className="cards"><article className="wide"><span>01</span><h3>O Paris que só acontece uma vez.</h3><p>Endereços reservados, encontros improváveis e tempo suficiente para se perder.</p></article><article><span>02</span><h3>Curadoria humana</h3><p>Cada escolha nasce de uma conversa, nunca de um pacote.</p></article><article><span>03</span><h3>Ritmo particular</h3><p>Manhãs lentas. Noites longas. Nenhuma pressa emprestada.</p></article></div></section><section id="experiencia" className="chapter visual"><div className="visual-copy"><div className="kicker">03 · A experiência</div><h2>Entre o céu<br/>e a cidade.</h2><p>Chegue como viajante. Parta com a sensação de ter vivido aqui.</p></div></section><section id="reserva" className="chapter final"><p className="eyebrow">Sua história começa aqui</p><h2>Paris espera<br/><em>por você.</em></h2><p>Conte-nos como imagina a sua viagem. Nós cuidamos do que ainda não foi imaginado.</p><a className="button light-button" href="mailto:henrique.bardella@gmail.com">Começar uma conversa <span>↗</span></a><footer><div className="brand">LUMIÈRE<small>VOYAGES</small></div><span>Paris · São Paulo · Desde 2026</span><span>henrique.bardella@gmail.com</span></footer></section></main></>
}
