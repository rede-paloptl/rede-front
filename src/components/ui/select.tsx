// components/ui/select.tsx
import * as React from 'react'
import { cva } from 'class-variance-authority'
import { cn } from '@/lib/utils'
import { Check, ChevronDown, Search } from 'lucide-react'
import { createPortal } from 'react-dom';
import { filterOptions } from './input-select'
import { popoverPositionStyle, useAnchoredPopover, useScrollHighlightedIntoView } from './use-anchored-popover'

// Altura do campo de pesquisa, descontada a lista para o menu caber no ecra.
const SEARCH_FIELD_HEIGHT = 48

const selectTriggerVariants = cva(
  'w-full inline-flex items-center justify-between font-medium transition-all rounded-lg bg-transparent text-rede-white border border-white/90 focus:outline-none disabled:cursor-not-allowed disabled:opacity-40 text-left',
  {
    variants: {
      size: {
        sm: 'h-8 px-4 text-[12px]',
        md: 'h-9 px-5 text-[13px]',
        lg: 'h-11 px-6 text-[14px]',
        xl: 'h-13 px-8 text-[15px]',
      },
    },
    defaultVariants: { size: 'lg' },
  }
)

const satelliteVariants = cva(
  'inline-flex items-center justify-center rounded-full transition-all shrink-0 aspect-square bg-transparent text-rede-white border border-white/90 disabled:cursor-not-allowed',
  {
    variants: {
      size: {
        sm: 'h-8 w-8',
        md: 'h-9 w-9',
        lg: 'h-11 w-11',
        xl: 'h-13 w-13',
      },
    },
    defaultVariants: { size: 'lg' },
  }
)

const variantStyles = {
  primary: {
    open: 'border-rede-yellow text-rede-yellow',
    popover: 'border-rede-yellow',
    checkFill: 'border-rede-yellow bg-rede-yellow text-rede-surface',
    checkEmpty: 'border-rede-yellow/40',
    selected: 'bg-rede-yellow text-rede-surface hover:bg-rede-yellow/90 hover:text-rede-surface',
  },
  secondary: {
    open: 'border-white text-rede-white',
    popover: 'border-white',
    checkFill: 'border-white bg-white text-rede-surface',
    checkEmpty: 'border-white/40',
    selected: 'bg-white text-rede-surface hover:bg-white/90 hover:text-rede-surface',
  },
  danger: {
    open: 'border-rede-red text-rede-red',
    popover: 'border-rede-red',
    checkFill: 'border-rede-red bg-rede-red text-rede-white',
    checkEmpty: 'border-rede-red/40',
    selected: 'bg-rede-red text-rede-white hover:bg-rede-red/90 hover:text-rede-white',
  },
}

export interface SelectOption {
  value: string
  label: string
  // Número opcional mostrado à direita da opção (ex.: resultados por filtro).
  count?: number
}

// Os selects não têm botão próprio para desmarcar, por isso a opção de repor
// entra no topo da lista — mas só quando já existe algo escolhido, para que o
// placeholder continue visível e a lista original fique intacta enquanto o
// filtro está vazio. Devolve sempre um array novo: nunca altera o original.
export const withClearOption = (
  options: SelectOption[],
  selectedValue: string,
  label: string,
): SelectOption[] =>
  selectedValue ? [{ label, value: '' }, ...options] : options

// Variante para filtros em que "todos" é um estado de pleno direito e não a
// ausência de escolha: a opção fica sempre no topo e, com o valor vazio, é ela
// que aparece no trigger (com o visto) em vez do placeholder.
export const withAllOption = (
  options: SelectOption[],
  label: string,
  count?: number,
): SelectOption[] => [{ label, value: '', count }, ...options]

export interface SelectProps {
  options: SelectOption[]
  value?: string
  onChange?: (value: string) => void
  placeholder?: string
  disabled?: boolean
  size?: 'sm' | 'md' | 'lg' | 'xl'
  variant?: 'primary' | 'secondary' | 'danger'
  className?: string
  triggerClassName?: string
  satelliteClassName?: string
  popoverClassName?: string
  /** Campo de pesquisa no menu: presente em todas as listas, salvo indicação. */
  searchable?: boolean
  searchPlaceholder?: string
  emptyMessage?: string
  /** Opção para o texto pesquisado, quando nenhuma da lista serve. */
  createOption?: (query: string) => SelectOption | null
  /** Substitui o corpo do select; a seta passa a ser o único botão que abre a lista. */
  children?: React.ReactNode
  /** Nome da seta para leitores de ecrã, quando há `children`. */
  toggleLabel?: string
  /** O que aparece no campo para o valor escolhido (por omissão, o rótulo da opção). */
  renderValue?: (value: string, option?: SelectOption) => React.ReactNode
  /** Nome do botão para leitores de ecrã (ex.: quando o campo só mostra o indicativo). */
  ariaLabel?: string
  id?: string
}

export const Select = ({
  options,
  value,
  onChange,
  placeholder = 'Selecione uma opção...',
  disabled,
  size = 'lg',
  variant = 'primary',
  className,
  triggerClassName,
  satelliteClassName,
  popoverClassName,
  searchable: isSearchable = true,
  searchPlaceholder = 'Pesquisar...',
  emptyMessage = 'Nenhum resultado',
  createOption,
  children,
  toggleLabel,
  renderValue,
  ariaLabel,
  id,
}: SelectProps) => {
  const [isOpen, setIsOpen] = React.useState(false)
  const [query, setQuery] = React.useState('')
  const [highlightedIndex, setHighlightedIndex] = React.useState(0)
  const listRef = React.useRef<HTMLUListElement>(null)

  const close = React.useCallback(() => {
    setIsOpen(false)
    setQuery('')
  }, [])
  // anchorRef engloba trigger + chevron
  const { coords, containerRef, anchorRef, popoverRef } = useAnchoredPopover(isOpen, close)

  useScrollHighlightedIntoView(listRef, isOpen, highlightedIndex)

  const selectedOption = options.find((opt) => opt.value === value)
  // Com renderValue, um valor fora da lista (ex.: indicativo escrito) tambem aparece.
  const hasValue = renderValue ? Boolean(value) : Boolean(selectedOption)
  const v = variantStyles[variant]

  // A opcao de repor ("Todos...") fica sempre visivel, mesmo a pesquisar.
  const filteredOptions = React.useMemo(() => {
    if (!isSearchable || !query.trim()) return options

    const matches = new Set(filterOptions(options, query))
    const filtered = options.filter((option, index) => matches.has(option) || (index === 0 && option.value === ''))
    const created = matches.size === 0 ? createOption?.(query) : null

    return created ? [...filtered, created] : filtered
  }, [options, query, isSearchable, createOption])

  const open = () => {
    setIsOpen(true)
    setQuery('')
    setHighlightedIndex(Math.max(options.findIndex((opt) => opt.value === value), 0))
  }

  const toggle = () => (isOpen ? close() : open())

  const selectOption = (option: SelectOption) => {
    onChange?.(option.value)
    close()
  }

  const handleSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setHighlightedIndex((i) => Math.min(i + 1, filteredOptions.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setHighlightedIndex((i) => Math.max(i - 1, 0))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const option = filteredOptions[highlightedIndex]
      if (option) selectOption(option)
    }
  }

  React.useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, close])


  return (
    <div ref={containerRef} className={cn('relative inline-flex flex-col w-full gap-2', className)}>
      <div ref={anchorRef} className="inline-flex items-center w-full">

        {/* CORPO DO SELECT */}
        {children ?? (
          <button
            type="button"
            id={id}
            disabled={disabled}
            aria-haspopup="listbox"
            aria-expanded={isOpen}
            aria-label={ariaLabel}
            onClick={toggle}
            className={cn(
              selectTriggerVariants({ size }),
              triggerClassName,
              isOpen && v.open,
            )}
          >
            <span className={cn(!hasValue && 'opacity-40 text-[12px] leading-4')}>
              {!hasValue
                ? placeholder
                : renderValue
                  ? renderValue(value ?? '', selectedOption)
                  : selectedOption?.label}
            </span>
          </button>
        )}

        {/* SATÉLITE (CHEVRON) */}
        <button
          type="button"
          disabled={disabled}
          // Repete o trigger: fora da ordem de tabulação e do leitor de ecrã.
          {...(children
            ? { 'aria-label': toggleLabel, 'aria-haspopup': 'listbox' as const, 'aria-expanded': isOpen }
            : { tabIndex: -1, 'aria-hidden': true })}
          onClick={toggle}
          className={cn(
            satelliteVariants({ size }),
            satelliteClassName,
            isOpen && v.open,
          )}
        >
          <ChevronDown
            className={cn('transition-transform duration-200', isOpen && 'rotate-180')}
          />
        </button>
      </div>

      {isOpen && createPortal(
        <div
          ref={popoverRef}
          style={popoverPositionStyle(coords)}
          className={cn(
            'z-[9999] overflow-hidden rounded-2xl border bg-rede-surface p-1.5 shadow-xl',
            popoverClassName,
            v.popover,
          )}
        >
          {isSearchable && (
            <div className="mb-1.5 flex h-10 items-center gap-2 border-b border-white/10 px-3">
              <Search width={14} height={14} aria-hidden="true" className="shrink-0 text-rede-white/40" />
              <input
                type="text"
                autoFocus
                value={query}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                onChange={(event) => {
                  setQuery(event.target.value)
                  setHighlightedIndex(0)
                }}
                onKeyDown={handleSearchKeyDown}
                className="h-full w-full bg-transparent text-[14px] text-rede-white placeholder:text-rede-white/40 focus:outline-none"
              />
            </div>
          )}
          <ul
            ref={listRef}
            role="listbox"
            style={{ maxHeight: isSearchable ? Math.max(coords.maxHeight - SEARCH_FIELD_HEIGHT, 120) : coords.maxHeight }}
            className="max-h-80 overflow-y-auto space-y-1
      [&::-webkit-scrollbar]:w-2
      [&::-webkit-scrollbar]:h-3
      [&::-webkit-scrollbar-track]:bg-transparent
      [&::-webkit-scrollbar-thumb]:bg-rede-yellow
      [&::-webkit-scrollbar-thumb]:rounded-full
    ">
            {filteredOptions.length === 0 && (
              <li className="px-4 py-2.5 text-[13px] text-rede-white/40">{emptyMessage}</li>
            )}
            {filteredOptions.map((option, index) => {
              const isSelected = option.value === value
              const isHighlighted = isSearchable && index === highlightedIndex
              // A opção de repor ("Todos...") fica separada das escolhas concretas.
              const isResetOption =
                index === 0 && option.value === '' && filteredOptions.length > 1
              return (
                <li
                  key={option.value}
                  role="presentation"
                  data-option-index={index}
                  className={cn(isResetOption && 'border-b border-white/10 pb-1')}
                >
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setHighlightedIndex(index)}
                    onClick={() => selectOption(option)}
                    className={cn(
                      'w-full text-left px-4 py-2.5 rounded-xl text-[14px] font-medium transition-all duration-150',
                      'text-rede-white/70 hover:bg-white/5 hover:text-rede-white',
                      isHighlighted && !isSelected && 'bg-white/5 text-rede-white',
                      isSelected && v.selected,
                    )}
                  >
                    <div className="flex items-center justify-between gap-3 w-full">
                      <span>{option.label}</span>
                      <span className="flex shrink-0 items-center gap-2">
                        {option.count !== undefined && (
                          <span
                            className={cn(
                              'text-[12px] tabular-nums',
                              isSelected ? 'opacity-70' : 'text-rede-white/40',
                            )}
                          >
                            {option.count}
                          </span>
                        )}
                        {isSelected && <Check width={16} height={16} />}
                      </span>
                    </div>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>,
        document.body   
      )}
    </div>
  )
}

Select.displayName = 'Select'