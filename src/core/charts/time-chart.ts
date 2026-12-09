import { isoDate, localDate } from '@/core/dates'
import { formatCompact, formatShortDate } from '@/core/format'
import type { ECharts } from './echarts'
import type { DateWindow } from './windows'

// Read by the page from the design tokens, so the chart follows the workspace's accent and the theme
export interface ChartColours {
  line: string
  ink: string
  text: string
  grid: string
  positive: string
  negative: string
  // The card the chart sits on
  surface: string
}

export interface TimeChartOptions {
  currency: string
  colours: ChartColours
  // A glance in a panel: smaller labels and tighter margins
  compact?: boolean
}

export type ChartEngine = typeof import('./echarts')

export const ts = (iso: string) => localDate(iso).getTime()

// How far a finger may drift and still have tapped, in CSS pixels
const TAP_SLOP = 10

interface Point {
  offsetX: number
  offsetY: number
}

// What a kind of chart adds to the shared frame: its series, its value axis and its tooltip
export interface ChartBody {
  series: object[]
  yAxis: object
  tooltip: object
}

// Owns one ECharts instance drawing one currency over time, exactly the points and bounds it is given. No chart
// takes a gesture: a period is picked by the page's controls (§3.6).
export abstract class TimeChart<P> {
  protected readonly options: TimeChartOptions
  private readonly chart: ECharts
  private readonly resize: ResizeObserver
  // A touch screen or a mouse, re-read whenever it changes: a laptop's touchscreen, a tablet's keyboard
  private readonly coarse = matchMedia('(pointer: coarse)')
  private points: P[] = []
  private extent: [number, number] = [0, 0]
  private touchedAt: { x: number; y: number } | undefined

  // ECharts arrives by import(), as its own chunk with its own budget (§3.6). Loaded apart from creating the
  // chart, so a caller unmounted meanwhile creates nothing: init() on an element that already holds a chart
  // hands back that chart, and disposing a late one would dispose the live one with it.
  static load(): Promise<ChartEngine> {
    return import('./echarts')
  }

  constructor(echarts: ChartEngine, element: HTMLElement, options: TimeChartOptions) {
    this.options = options
    this.chart = echarts.init(element)
    this.resize = new ResizeObserver(() => this.chart.resize())
    this.resize.observe(element)
    this.coarse.addEventListener('change', this.redraw)
    // ECharts takes any touch under 300 ms for a click, however far it travelled, so a quick flick scrolling the
    // page would open the tooltip: on touch it is opened here, for a finger lifted where it landed
    const zr = this.chart.getZr()
    zr.on('mousedown', (event: Point) => {
      this.touchedAt = { x: event.offsetX, y: event.offsetY }
    })
    zr.on('click', (event: Point) => {
      const at = this.touchedAt
      if (!this.coarse.matches || !at) return
      if (Math.hypot(event.offsetX - at.x, event.offsetY - at.y) > TAP_SLOP) return
      this.chart.dispatchAction({ type: 'showTip', x: event.offsetX, y: event.offsetY })
    })
  }

  setData(points: P[], bounds: DateWindow) {
    this.points = points
    this.extent = [ts(bounds.from), ts(bounds.to)]
    this.redraw()
  }

  dispose() {
    this.resize.disconnect()
    this.coarse.removeEventListener('change', this.redraw)
    this.chart.dispose()
  }

  protected abstract body(points: P[]): ChartBody

  protected axisLabel() {
    return { color: this.options.colours.text, ...(this.options.compact ? { fontSize: 10 } : {}) }
  }

  // Compact and without the currency, which the panel's title names; the tooltip carries the full figure
  protected valueAxis(extra: object = {}) {
    return {
      type: 'value',
      splitLine: { lineStyle: { color: this.options.colours.grid } },
      axisLabel: { ...this.axisLabel(), formatter: formatCompact },
      ...extra,
    }
  }

  private readonly redraw = () => {
    this.chart.setOption(this.option(), { notMerge: true })
  }

  private option() {
    const { compact } = this.options
    const [min, max] = this.extent
    const body = this.body(this.points)
    return {
      animation: false,
      grid: { left: 4, right: compact ? 4 : 12, top: compact ? 8 : 12, bottom: 4, containLabel: true },
      // Labels that would collide are dropped rather than run together on a narrow screen
      xAxis: {
        type: 'time',
        min,
        max,
        axisLabel: { ...this.axisLabel(), hideOverlap: true },
        splitLine: { show: false },
      },
      ...body,
      // Nothing lights up under a finger scrolling past
      series: body.series.map((series) => ({ ...series, emphasis: { disabled: true } })),
      tooltip: {
        // A finger moving over a chart is scrolling the page: on touch only the tap above opens the tooltip
        triggerOn: this.coarse.matches ? 'none' : 'mousemove|click',
        axisPointer: {
          label: { formatter: (p: { value: number }) => formatShortDate(isoDate(new Date(p.value))) },
        },
        ...body.tooltip,
      },
    }
  }
}
