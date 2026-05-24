// Heureum Slider — base-ui slider에 시안 톤 적용.
// Track: line(베이지) / Indicator(채워진 부분): tang(탠저린) / Thumb: tang dot + paper border + soft glow.

import { Slider as SliderPrimitive } from "@base-ui/react/slider";

import { cn } from "@/lib/utils";

function Slider({
  className,
  defaultValue,
  value,
  min = 0,
  max = 100,
  ...props
}: SliderPrimitive.Root.Props) {
  const _values = Array.isArray(value)
    ? value
    : Array.isArray(defaultValue)
      ? defaultValue
      : [min, max];

  return (
    <SliderPrimitive.Root
      className={cn("data-horizontal:w-full data-vertical:h-full", className)}
      data-slot="slider"
      defaultValue={defaultValue}
      value={value}
      min={min}
      max={max}
      thumbAlignment="edge"
      {...props}
    >
      <SliderPrimitive.Control className="relative flex w-full touch-none items-center select-none data-disabled:opacity-50 data-vertical:h-full data-vertical:min-h-40 data-vertical:w-auto data-vertical:flex-col">
        <SliderPrimitive.Track
          data-slot="slider-track"
          className="relative grow overflow-hidden rounded-full select-none data-horizontal:h-1.5 data-horizontal:w-full data-vertical:h-full data-vertical:w-1.5"
          style={{ background: "var(--line)" }}
        >
          <SliderPrimitive.Indicator
            data-slot="slider-range"
            className="select-none data-horizontal:h-full data-vertical:w-full"
            style={{
              background: "var(--tang)",
              transition: "width var(--duration-fast) var(--ease-out-soft)",
            }}
          />
        </SliderPrimitive.Track>
        {Array.from({ length: _values.length }, (_, index) => (
          <SliderPrimitive.Thumb
            data-slot="slider-thumb"
            key={index}
            className="relative block size-5 shrink-0 rounded-full select-none transition-transform after:absolute after:-inset-2 hover:scale-[1.08] focus-visible:scale-[1.08] focus-visible:outline-hidden active:scale-[1.05] disabled:pointer-events-none disabled:opacity-50"
            style={{
              background: "var(--tang)",
              border: "2.5px solid var(--paper)",
              boxShadow: "0 2px 6px rgba(255, 90, 31, 0.35)",
            }}
          />
        ))}
      </SliderPrimitive.Control>
    </SliderPrimitive.Root>
  );
}

export { Slider };
