import { portfolioModules, portfolioScreens } from '@/data/portfolio'

/** Static commercial content only: never queries patient data or logs a clinical print. */
export async function exportPortfolioPdf() {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [320, 180], compress: true })
  doc.setProperties({ title: 'Portfólio de Soluções Digitais - Axis Inova', author: 'Inova CodigoIA', subject: 'Laboratório, hospital, gestão e conectividade' })
  const ink = [20, 29, 44] as const
  const muted = [90, 103, 122] as const
  const purple = [119, 47, 247] as const
  const cyan = [0, 190, 224] as const
  const clean = (s: string) => s.replace(/[—–]/g, '-').replace(/·/g, '/')
  const text = (s: string, x: number, y: number, size = 11, color: readonly number[] = ink, bold = false, width?: number) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(size); doc.setTextColor(color[0], color[1], color[2])
    doc.text(width ? doc.splitTextToSize(clean(s), width) : clean(s), x, y)
  }
  const footer = () => {
    doc.setDrawColor(225,230,237);doc.line(18,165,302,165)
    text('AXIS INOVA / INOVA CODIGOIA',18,172,8,muted,true)
    text('Telas ilustrativas com dados fictícios. Recursos sujeitos à configuração.',100,172,7,muted)
    text(String(doc.getNumberOfPages()).padStart(2,'0'),295,172,8,muted)
  }
  doc.setFillColor(...ink);doc.rect(0,0,320,180,'F')
  doc.setFillColor(...purple);doc.rect(0,0,4,180,'F')
  text('AXIS INOVA',22,25,16,[255,255,255],true)
  text('PORTFÓLIO DE SOLUÇÕES DIGITAIS',22,53,10,cyan,true)
  text('Uma operação conectada.',22,78,31,[255,255,255],true)
  text('Mais tempo para cuidar.',22,96,31,cyan,true)
  text('Tecnologia integrada para laboratórios, hospitais e clínicas.',22,119,13,[213,222,235])
  text('Da chegada do paciente ao resultado, ao cuidado e à gestão.',22,129,13,[213,222,235])
  text('LIS + HIS  /  FATURAMENTO  /  CONECTIVIDADE',22,156,10,[213,222,235],true)
  for (const module of portfolioModules) {
    doc.addPage(); text(`${module.number} / ${module.eyebrow.toUpperCase()}`,18,20,10,purple,true)
    text(module.title,18,36,24,ink,true)
    text(module.summary,18,47,10,muted,false,280)
    const half = Math.ceil(module.features.length / 2)
    module.features.forEach((feature,index) => {
      const col=index>=half?1:0;const row=index%half;const x=18+col*145;const y=67+row*23
      text(`${String(index+1).padStart(2,'0')}  ${feature.title}`,x,y,10,ink,true,133)
      text(feature.description,x,y+6,8.5,muted,false,133)
    })
    footer()
  }
  for (let i=0;i<portfolioScreens.length;i+=2) {
    doc.addPage();text('O SISTEMA POR DENTRO',18,19,10,purple,true)
    text('Telas reais. Dados exclusivamente fictícios.',18,33,20,ink,true)
    const pair=portfolioScreens.slice(i,i+2)
    for (let j=0;j<pair.length;j++) {
      const image=pair[j];const x=18+j*145
      const response=await fetch(image.url)
      if(!response.ok) throw new Error('Imagem indisponível')
      const bitmap=await createImageBitmap(await response.blob())
      const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height
      const context=canvas.getContext('2d');if(!context) throw new Error('Imagem indisponível')
      context.drawImage(bitmap,0,0);bitmap.close()
      const factor=Math.min(139/canvas.width,100/canvas.height)
      const w=canvas.width*factor,h=canvas.height*factor
      doc.setFillColor(245,247,250);doc.roundedRect(x,43,139,103,2,2,'F')
      doc.addImage(canvas.toDataURL('image/jpeg',.88),'JPEG',x+(139-w)/2,44,w,h,undefined,'FAST')
      text(image.title,x,152,11,ink,true)
      text(image.caption,x,158,7.5,muted,false,139)
      canvas.width=0;canvas.height=0
    }
    footer()
  }
  doc.save('Axis-Inova-Portfolio-de-Solucoes-Digitais.pdf')
}
