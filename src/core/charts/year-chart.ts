import { formatSignedWholeMoney, formatWholeMoney } from '@/core/format'
import type { ECharts } from './echarts'
import type { ChartColours, ChartEngine } from './time-chart'
import type { YearBar } from './years'

const withAlpha = (rgba: string, alpha: number) => rgba.replace(/[\d.]+\)$/, `${alpha})`)

// How far a finger may drift and still have tapped, in CSS pixels, as on the time charts
const TAP_SLOP = 10

// Diagonal stripes of one colour on transparent, the running year's fill
function stripes(colour: string): HTMLCanvasElement {
  const size = 8
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const context = canvas.getContext('2d')
  if (context) {
    context.strokeStyle = colour
    context.lineWidth = 3
    context.beginPath()
    for (const offset of [-size, 0, size]) {
      context.moveTo(offset, size)
      context.lineTo(offset + size, 0)
    }
    context.stroke()
  }
  return canvas
}

interface Point {
  offsetX: number
  offsetY: number
}

// A bar per calendar year for the balance's change over it, green up and orange down, the running year striped, each
// labelled with its change, and under each year its end balance. A bar or its year picks the year.
export class YearChart {
  private readonly chart: ECharts
  private readonly resize: ResizeObserver
  private readonly colours: ChartColours
  private readonly currency: string
  private pressedAt: Point | undefined

  static load(): Promise<ChartEngine> {
    return import('./echarts')
  }

  constructor(
    echarts: ChartEngine,
    element: HTMLElement,
    colours: ChartColours,
    currency: string,
    onSelect: (year: string) => void,
  ) {
    this.colours = colours
    this.currency = currency
    this.chart = echarts.init(element)
    this.resize = new ResizeObserver(() => this.chart.resize())
    this.resize.observe(element)
    // ECharts takes a quick flick for a click: a pick counts only where the finger lifted where it landed
    const zr = this.chart.getZr()
    zr.on('mousedown', (event: Point) => {
      this.pressedAt = { offsetX: event.offsetX, offsetY: event.offsetY }
    })
    this.chart.on(
      'click',
      (params: { name?: string; value?: unknown; event?: { offsetX: number; offsetY: number } }) => {
        const at = this.pressedAt
        const up = params.event
        if (at && up && Math.hypot(up.offsetX - at.offsetX, up.offsetY - at.offsetY) > TAP_SLOP) return
        // A bar answers its category's name, the axis label its value
        const year = params.name || (typeof params.value === 'string' ? params.value : undefined)
        if (year) onSelect(year)
      },
    )
  }

  setData(bars: YearBar[], selected: string | undefined) {
    const { ink, text, positive, negative, line } = this.colours
    const ends = new Map(bars.map((bar) => [bar.year, bar]))
    this.chart.setOption(
      {
        animation: false,
        grid: { left: 0, right: 0, top: 28, bottom: 0, containLabel: true },
        xAxis: {
          type: 'category',
          data: bars.map((bar) => bar.year),
          triggerEvent: true,
          axisTick: { show: false },
          axisLine: { lineStyle: { color: withAlpha(text, 0.4) } },
          axisLabel: {
            interval: 0,
            margin: 28,
            formatter: (year: string) => {
              const bar = ends.get(year)
              const end = bar ? formatWholeMoney(bar.end, this.currency) : ''
              return `{${year === selected ? 'picked' : 'year'}|${year}}\n{end|${end}}`
            },
            rich: {
              year: { color: ink, fontSize: 13, lineHeight: 20 },
              picked: { color: ink, fontWeight: 'bold', fontSize: 13, lineHeight: 20 },
              end: { color: text, fontSize: 11, lineHeight: 16 },
            },
          },
        },
        yAxis: { type: 'value', show: false },
        series: [
          {
            type: 'bar',
            barMaxWidth: 64,
            emphasis: { disabled: true },
            data: bars.map((bar) => {
              const change = bar.change ?? 0
              const colour = change < 0 ? negative : positive
              return {
                // A year with no change from Core has no bar
                value: bar.change ?? null,
                itemStyle: {
                  color: bar.partial
                    ? 'transparent'
                    : bar.current
                      ? { image: stripes(colour), repeat: 'repeat' }
                      : colour,
                  // The year picked is marked by its band and its label: an outline swallows a bar a few pixels high
                  borderColor: colour,
                  borderWidth: bar.partial || bar.current ? 2 : 0,
                  borderRadius: change < 0 ? [0, 0, 6, 6] : [6, 6, 0, 0],
                },
                label: {
                  show: bar.change !== undefined,
                  position: change < 0 ? 'bottom' : 'top',
                  color: colour,
                  fontWeight: 'bold',
                  formatter: () => formatSignedWholeMoney(change, this.currency),
                },
              }
            }),
            ...(selected !== undefined && {
              markArea: {
                silent: true,
                itemStyle: { color: withAlpha(line, 0.12), borderRadius: 12 },
                data: [[{ xAxis: selected }, { xAxis: selected }]],
              },
            }),
          },
        ],
      },
      { notMerge: true },
    )
  }

  dispose() {
    this.resize.disconnect()
    this.chart.dispose()
  }
}
