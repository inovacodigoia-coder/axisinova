import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Activity, ArrowDown, ArrowRight, Check, ChevronLeft, ChevronRight, Download, ExternalLink, FlaskConical, Hospital, Layers3, Link2, Loader2, Maximize2, ShieldCheck, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { portfolioModules, portfolioScreens, type PortfolioScreen } from '@/data/portfolio'
import './portfolio.css'

const icons = [FlaskConical, Hospital, Layers3, ShieldCheck]
const journey = ['Recepção', 'Coleta e triagem', 'Análise e atendimento', 'Laudos e cuidado', 'Gestão e comunicação']

export default function PortfolioPage() {
  const [params, setParams] = useSearchParams()
  const selected = params.get('modulo') || 'todos'
  const [screen, setScreen] = useState<PortfolioScreen | null>(null)
  const [exporting, setExporting] = useState(false)
  const [copied, setCopied] = useState(false)
  const gallery = portfolioScreens.filter(s => selected === 'todos' || s.module === selected)
  useEffect(() => {
    const original = document.title
    document.title = 'Portfólio de Soluções Digitais | Axis Inova'
    return () => { document.title = original }
  }, [])
  const download = async () => {
    if (exporting) return
    setExporting(true)
    try {
      const { exportPortfolioPdf } = await import('@/lib/portfolioPdf')
      await exportPortfolioPdf()
      toast.success('Portfólio em PDF pronto para enviar.')
    } catch { toast.error('Não foi possível gerar o PDF. Tente novamente.') }
    finally { setExporting(false) }
  }
  const share = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/portfolio`)
      setCopied(true)
      toast.success('Link do portfólio copiado.')
      window.setTimeout(() => setCopied(false), 3000)
    } catch { toast.error('Copie o endereço desta página para compartilhar.') }
  }
  const move = (direction: number) => {
    if (!screen) return
    const index = portfolioScreens.findIndex(s => s.id === screen.id)
    setScreen(portfolioScreens[(index + direction + portfolioScreens.length) % portfolioScreens.length])
  }
  return <div className="portfolio">
    <a className="sr-only focus:not-sr-only" href="#portfolio-conteudo">Pular para o conteúdo</a>
    <header className="pf-nav">
      <Link to="/" className="pf-brand" aria-label="Axis Inova início"><Activity size={27} /><span>Axis <b>Inova</b></span></Link>
      <nav aria-label="Navegação do portfólio"><a href="#solucoes">Soluções</a><a href="#jornada">Jornada integrada</a><a href="#telas">Telas do sistema</a></nav>
      <Button variant="outline" className="pf-nav-download" onClick={download} disabled={exporting}>{exporting ? <Loader2 className="animate-spin" size={16} /> : <Download size={16} />}<span>{exporting ? 'Gerando PDF…' : 'Baixar portfólio'}</span></Button>
    </header>
    <main id="portfolio-conteudo">
      <section className="pf-hero">
        <div className="pf-hero-copy"><span className="pf-kicker"><span /> PORTFÓLIO DE SOLUÇÕES DIGITAIS</span>
          <h1>Uma operação conectada.<br /><em>Mais tempo para cuidar.</em></h1>
          <p>Tecnologia que integra laboratórios, hospitais e clínicas — da chegada do paciente ao resultado, ao cuidado e à gestão.</p>
          <div className="pf-hero-actions"><a href="#solucoes" className="pf-primary">Explore as soluções <ArrowDown size={17} /></a><button onClick={share} className="pf-share">{copied ? <Check size={17} /> : <Link2 size={17} />}{copied ? 'Link copiado' : 'Compartilhar'}</button></div>
          <div className="pf-hero-tags"><span>LIS + HIS</span><span>Processos integrados</span><span>Gestão por empresa</span></div>
        </div>
        <div className="pf-hero-visual">
          <div className="pf-visual-caption"><span className="pf-live-dot" /> UM ECOSSISTEMA. TODA A JORNADA.</div>
          <button className="pf-hero-screen" onClick={() => setScreen(portfolioScreens[0])} aria-label="Ampliar catálogo de exames"><div className="pf-window"><span /><span /><span /><small>Axis Inova · Catálogo de exames</small></div><img src={portfolioScreens[0].url} alt="Tela do catálogo com parâmetros de hemograma fictício" /></button>
          <button className="pf-floating-screen" onClick={() => setScreen(portfolioScreens[4])} aria-label="Ampliar mapa de leitos"><img src={portfolioScreens[4].url} alt="Mapa de leitos com dados fictícios" /><div><Hospital size={16} /> Hospital & clínica <ArrowRight size={14} /></div></button>
          <div className="pf-visual-foot"><ShieldCheck size={15} /> Telas reais do sistema · Dados fictícios</div>
        </div>
      </section>
      <section className="pf-overview" id="solucoes"><div className="pf-section-heading"><span className="pf-label">O ECOSSISTEMA AXIS INOVA</span><h2>Especializado em cada etapa.<br />Integrado em toda a operação.</h2><p>Conheça os recursos que conectam a rotina assistencial à gestão.</p></div>
        <div className="pf-module-links">{portfolioModules.map((module,i) => { const Icon=icons[i]; return <a key={module.id} href={`#${module.id}`}><span className="pf-module-icon"><Icon size={24}/></span><small>{module.number} / SOLUÇÃO</small><h3>{module.eyebrow.split(' · ')[1]}</h3><span>Conhecer recursos <ArrowRight size={16}/></span></a> })}</div>
      </section>
      <section className="pf-journey" id="jornada"><div><span className="pf-label">SEM PERDER O FIO DO CUIDADO</span><h2>A informação acompanha o paciente.</h2><p>Uma visão da jornada que conecta as equipes, respeitando os diferentes fluxos de laboratório e hospital.</p></div><ol>{journey.map((step,i)=><li key={step}><span>{String(i+1).padStart(2,'0')}</span><strong>{step}</strong>{i<journey.length-1&&<ArrowRight size={17}/>}</li>)}</ol></section>
      <div className="pf-module-sections">{portfolioModules.map((module,i)=>{ const Icon=icons[i]; const images=portfolioScreens.filter(s=>module.screens.some(id=>id===s.id)); return <section id={module.id} className={`pf-module pf-module-${i}`} key={module.id}>
        <div className="pf-module-heading"><div className="pf-number">{module.number}</div><div><span className="pf-label"><Icon size={16}/>{module.eyebrow}</span><h2>{module.title}</h2><p>{module.summary}</p></div></div>
        <div className="pf-module-body"><div className="pf-features">{module.features.map((feature,n)=><article key={feature.title}><span>{String(n+1).padStart(2,'0')}</span><div><h3>{feature.title}</h3><p>{feature.description}</p></div></article>)}</div><div className="pf-module-images">{images.slice(0,2).map(image=><figure key={image.id}><button onClick={()=>setScreen(image)} aria-label={`Ampliar ${image.title}`}><img src={image.url} alt={`${image.title} — tela com dados fictícios`} loading="lazy"/><span><Maximize2 size={16}/> Ampliar tela</span></button><figcaption><strong>{image.title}</strong><span>{image.caption}</span></figcaption></figure>)}{images.length>2&&<a href="#telas" className="pf-more-screens">Mais telas deste módulo na galeria <ArrowRight size={16}/></a>}</div></div>
      </section> })}</div>
      <section id="telas" className="pf-gallery"><div className="pf-gallery-heading"><div><span className="pf-label">VEJA O SISTEMA POR DENTRO</span><h2>Recursos que você pode visualizar.</h2><p>Capturas das telas existentes, preenchidas exclusivamente com dados fictícios para esta apresentação.</p></div><span className="pf-count">11 telas</span></div>
        <div className="pf-filters" role="group" aria-label="Filtrar telas por módulo">{[{id:'todos',label:'Todas as telas'},...portfolioModules.map(m=>({id:m.id,label:m.eyebrow.split(' · ')[1]}))].map(filter=><button key={filter.id} aria-pressed={selected===filter.id} onClick={()=>setParams(prev=>{const next=new URLSearchParams(prev); if(filter.id==='todos')next.delete('modulo');else next.set('modulo',filter.id);return next},{preventScrollReset:true})}>{filter.label}</button>)}</div>
        <div className="pf-gallery-grid">{gallery.map(image=><button key={image.id} onClick={()=>setScreen(image)} className="pf-gallery-card" aria-label={`Ver tela ${image.title}`}><div><img src={image.url} alt={image.title} loading="lazy"/><span><Maximize2 size={19}/></span></div><h3>{image.title}<ArrowRight size={16}/></h3><p>{image.caption}</p></button>)}</div>
        <p className="pf-disclaimer"><ShieldCheck size={17}/> Apresentação ilustrativa. Recursos e integrações dependem da configuração, das permissões e dos módulos habilitados. Nenhum dado real de paciente está exposto.</p>
      </section>
      <section className="pf-closing"><span className="pf-label">TECNOLOGIA A SERVIÇO DA SAÚDE</span><h2>A próxima etapa é conhecer<br />o seu fluxo de trabalho.</h2><p>Leve esta visão para a sua equipe. O portfólio reúne etapas, recursos e telas, sem apresentar valores comerciais.</p><div><button className="pf-primary" onClick={download} disabled={exporting}>{exporting?<Loader2 size={17} className="animate-spin"/>:<Download size={17}/>} {exporting?'Gerando PDF…':'Baixar apresentação em PDF'}</button><button className="pf-share" onClick={share}><Link2 size={17}/>{copied?'Link copiado':'Copiar link para enviar'}</button></div></section>
    </main>
    <footer className="pf-footer"><Link to="/" className="pf-brand"><Activity size={22}/><span>Axis <b>Inova</b></span></Link><span>Inova CodigoIA · Soluções digitais para saúde</span><Link to="/login">Acessar o sistema <ExternalLink size={13}/></Link></footer>
    <Dialog open={!!screen} onOpenChange={open=>!open&&setScreen(null)}><DialogContent className="pf-lightbox max-w-[1150px] max-h-[94vh] overflow-y-auto"><DialogHeader><DialogTitle>{screen?.title}</DialogTitle><DialogDescription>{screen?.caption} Dados exclusivamente fictícios.</DialogDescription></DialogHeader>{screen&&<img src={screen.url} alt={screen.title}/>}<div className="pf-lightbox-nav"><Button variant="outline" onClick={()=>move(-1)}><ChevronLeft size={16}/>Anterior</Button><span>{screen ? portfolioScreens.findIndex(s=>s.id===screen.id)+1 : 0} / {portfolioScreens.length}</span><Button variant="outline" onClick={()=>move(1)}>Próxima<ChevronRight size={16}/></Button></div></DialogContent></Dialog>
  </div>
}
