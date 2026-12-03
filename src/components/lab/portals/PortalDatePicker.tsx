import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { CalendarIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

export function PortalDatePicker({ label, value, onChange }: {
  label: string; value: string; onChange: (value: string) => void
}) {
  const date = value ? parseISO(value) : undefined
  return (
    <div className="space-y-1 min-w-0">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" aria-label={label} className="w-full justify-start gap-2 font-normal">
            <CalendarIcon className="h-4 w-4 shrink-0" />
            {date ? format(date, 'dd/MM/yyyy') : 'Selecionar data'}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar mode="single" locale={ptBR} selected={date} defaultMonth={date}
            onSelect={(selected) => { if (selected) onChange(format(selected, 'yyyy-MM-dd')) }}
            initialFocus className="p-3 pointer-events-auto" />
        </PopoverContent>
      </Popover>
    </div>
  )
}