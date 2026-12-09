// The one module that imports ECharts, and only by a dynamic import(), so it stays its own chunk with its own
// budget and never reaches the first load (§3.6). Registers just what the balance, cashflow and expense charts
// and the breakdown's donut draw with, and the weekday bars' average line.
import { BarChart, LineChart, PieChart } from 'echarts/charts'
import { GridComponent, MarkLineComponent, TooltipComponent } from 'echarts/components'
import { init, use as register } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'

register([LineChart, BarChart, PieChart, GridComponent, TooltipComponent, MarkLineComponent, CanvasRenderer])

export { init }
export type { ECharts } from 'echarts/core'
