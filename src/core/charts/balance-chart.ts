import { formatMoney } from '@/core/format'
import { TimeChart, ts, type ChartBody } from './time-chart'

// A point is a bucket's end and the balance Core computed for it; partial when a converted balance leaves one of
// its currencies out
export type BalancePoint = [date: string, value: number, partial?: boolean]

// One currency's balance, or every currency's converted, as a step line; a partial point drawn as a hollow mark
export class BalanceChart extends TimeChart<BalancePoint> {
  protected body(points: BalancePoint[]): ChartBody {
    const { currency, colours } = this.options
    return {
      tooltip: {
        trigger: 'axis',
        valueFormatter: (value: number) => formatMoney(value, currency).replace('-', '−'),
      },
      yAxis: this.valueAxis({ scale: true }),
      series: [
        {
          type: 'line',
          name: currency,
          data: points.map(([date, value, partial]) =>
            partial
              ? { value: [ts(date), value], symbol: 'emptyCircle', symbolSize: 7, itemStyle: { opacity: 1 } }
              : [ts(date), value],
          ),
          // Only a partial point carries a symbol; the rest stay a plain line
          symbol: 'none',
          showAllSymbol: true,
          step: 'end',
          lineStyle: { width: 2, color: colours.line },
          itemStyle: { color: colours.line },
          areaStyle: { color: colours.line, opacity: 0.12 },
        },
      ],
    }
  }
}
