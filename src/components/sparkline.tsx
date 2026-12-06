import { monotonePath, zeroBasedHeights } from '@/core/charts/sparkline'
import { accentOf } from '@/lib/accent'
import { cn } from '@/lib/utils'

const WIDTH = 100
const HEIGHT = 40

// Fades the whole chart in from the left, so the line stays behind what the card says
const fade = 'linear-gradient(to right, rgb(0 0 0 / 0.2), rgb(0 0 0 / 0.8))'

// A card's background: one value per day, the last one today, the bottom edge zero, in the colour `colorId`
// picks. Its plot area sits under the card's top row and stops short of the right edge, where a dot marks today;
// the fill runs on to the card's bottom.
export function Sparkline({
  values,
  colorId,
  className,
}: {
  values: number[]
  colorId: string
  className?: string
}) {
  if (values.length < 2) return null

  const points = zeroBasedHeights(values).map(
    (height, i) => [(i / (values.length - 1)) * WIDTH, HEIGHT * (1 - height)] as [number, number],
  )
  const curve = monotonePath(points)
  const today = points[points.length - 1]![1]

  return (
    <div
      aria-hidden
      style={{ ...accentOf(colorId), maskImage: fade }}
      className={cn('pointer-events-none text-(--ws)', className)}
    >
      <div className="absolute top-15 right-5 bottom-3 left-0">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          preserveAspectRatio="none"
          className="size-full overflow-visible"
        >
          {/* Taken well below the plot area; the card's rounded edge cuts it off */}
          <path
            d={`${curve} L${WIDTH},${HEIGHT * 2} L0,${HEIGHT * 2} Z`}
            fill="currentColor"
            fillOpacity="0.08"
          />
          <path
            d={curve}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.35"
            strokeWidth="1.5"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {/* Outside the svg, which stretches unevenly and would draw it as an ellipse */}
        <span
          style={{ top: `${(today / HEIGHT) * 100}%` }}
          className="absolute right-0 size-1.75 translate-x-1/2 -translate-y-1/2 rounded-full bg-(--ws) opacity-55"
        />
      </div>
    </div>
  )
}
