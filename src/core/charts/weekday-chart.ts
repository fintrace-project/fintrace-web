import { formatDayOfWeek, formatSignedPercent, formatWholeMoney } from '@/core/format'
import { t } from '@/core/i18n'
import type { WeekdayBar } from '@/core/weekdays'
import type { ECharts } from './echarts'
import type { ChartColours, ChartEngine } from './time-chart'

// One of the design tokens, which arrive as rgba(), at another alpha
const withAlpha = (rgba: string, alpha: number) => rgba.replace(/[\d.]+\)$/, `${alpha})`)

// Seven bars of Core's averages, Monday first, each labelled with its figure so nothing waits on a tooltip, and
// under each weekday how far it stands from the daily mean. The weekdays above the mean in the workspace's accent,
// the rest a tint of it; the mean itself a dashed line, its figure above the line's start.
export class WeekdayChart {
  private readonly chart: ECharts
  private readonly resize: ResizeObserver
  private readonly colours: ChartColours
  private readonly currency: string
  private perDay?: number

  static load(): Promise<ChartEngine> {
    return import('./echarts')
  }

  constructor(echarts: ChartEngine, element: HTMLElement, colours: ChartColours, currency: string) {
    this.colours = colours
    this.currency = currency
    this.chart = echarts.init(element)
    this.resize = new ResizeObserver(() => {
      this.chart.resize()
      this.placeMean()
    })
    this.resize.observe(element)
  }

  setData(bars: WeekdayBar[], perDay?: number) {
    this.perDay = perDay
    const { line, text, ink, surface, positive, negative } = this.colours
    const money = (amount: number) => formatWholeMoney(amount, this.currency)
    // Core's ratio to the mean, read as a change from it: 2.31 is +131%
    // Spending over the mean in the expense colour, under it in the income one, a change that rounds to none muted
    const changes = bars.map(({ ratio }) => {
      if (ratio === undefined) return ''
      const change = formatSignedPercent(ratio - 1)
      const style = change === formatSignedPercent(0) ? 'flat' : ratio > 1 ? 'up' : 'down'
      return `{${style}|${change}}`
    })
    this.chart.setOption(
      {
        animation: false,
        // A strip on the left for the mean's figure, clear of Monday's bar
        grid: { left: perDay === undefined ? 0 : 44, right: 0, top: 24, bottom: 0, containLabel: true },
        xAxis: {
          type: 'category',
          data: bars.map((bar) => formatDayOfWeek(bar.weekday)),
          axisTick: { show: false },
          axisLine: { show: false },
          axisLabel: {
            // Every weekday named, however narrow: ECharts otherwise drops labels it thinks will collide
            interval: 0,
            formatter: (day: string, index: number) => `{day|${day}}\n${changes[index]}`,
            rich: {
              day: { color: ink, fontWeight: 'bold', fontSize: 12, lineHeight: 18 },
              up: { color: negative, fontSize: 10, lineHeight: 14 },
              down: { color: positive, fontSize: 10, lineHeight: 14 },
              flat: { color: text, fontSize: 10, lineHeight: 14 },
            },
          },
        },
        yAxis: { type: 'value', show: false },
        series: [
          {
            type: 'bar',
            barMaxWidth: 56,
            emphasis: { disabled: true },
            label: {
              show: true,
              position: 'top',
              color: ink,
              fontWeight: 'bold',
              // On the card's own colour, so the mean's line passes behind a figure rather than through it
              backgroundColor: surface,
              padding: [1, 3],
              formatter: ({ value }: { value: number }) => money(value),
            },
            data: bars.map((bar) => ({
              value: bar.average,
              // Tinted by the colour's alpha: an opacity would fade the bar's figure along with it
              itemStyle: {
                color: (bar.ratio ?? 0) > 1 ? line : withAlpha(line, 0.25),
                borderRadius: [6, 6, 0, 0],
              },
            })),
            // Core's daily mean, the line the marked bars stand above
            ...(perDay !== undefined && {
              markLine: {
                // Under the bars and their figures: a mark line draws over its series by default (z 5)
                z: 1,
                silent: true,
                symbol: 'none',
                // The figure alone, on the line where it runs through the strip
                label: {
                  position: 'insideStartTop',
                  distance: 2,
                  color: text,
                  fontSize: 10,
                  formatter: () => money(perDay),
                },
                // Faded by its colour's alpha: an opacity here would fade the figure along with the line
                lineStyle: { type: 'dashed', color: withAlpha(text, 0.6), width: 1 },
                data: [{ yAxis: perDay }],
              },
            }),
          },
        ],
      },
      { notMerge: true },
    )
    this.placeMean()
  }

  // A mark line spans only the plot, so the mean's is redrawn edge to edge in pixels to run under the strip. Drawn
  // twice in one place, as a line has one label: the figure above it, "average" below
  private placeMean() {
    if (this.perDay === undefined) return
    const y = this.chart.convertToPixel({ yAxisIndex: 0 }, this.perDay)
    const end = { x: this.chart.getWidth(), y }
    const below = { position: 'insideStartBottom', formatter: () => t('statistics.habits.weekdaysMean') }
    this.chart.setOption({
      series: [
        {
          markLine: {
            data: [
              [{ x: 0, y }, end],
              [{ x: 0, y, label: below }, end],
            ],
          },
        },
      ],
    })
  }

  dispose() {
    this.resize.disconnect()
    this.chart.dispose()
  }
}
