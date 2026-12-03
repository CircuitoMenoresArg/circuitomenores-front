interface LogoMarcaProps {
  size?: 'sm' | 'md' | 'lg'
}

const SIZE_CLASSES: Record<NonNullable<LogoMarcaProps['size']>, string> = {
  sm: 'h-10 w-10',
  md: 'h-12 w-12',
  lg: 'h-20 w-20',
}

export function LogoMarca({ size = 'md' }: LogoMarcaProps) {
  return (
    <div
      className={`${SIZE_CLASSES[size]} shrink-0 overflow-hidden rounded-full border-2 border-bosque bg-lima shadow-xs`}
    >
      <img
        src="/logo.png"
        alt="Circuito de Menores de Pádel Zona Sur"
        className="h-full w-full scale-[1.18] object-cover"
      />
    </div>
  )
}
