import React, { useEffect, useRef, useState } from 'react';
import type { MarketInsightsWidgetProps } from './MarketInsightsWidget';

const LazyMarketInsightsWidget = React.lazy(() =>
  import('./MarketInsightsWidget')
    .then((m) => ({ default: m.MarketInsightsWidget }))
    .catch(async () => {
      await new Promise((r) => setTimeout(r, 350));
      return import('./MarketInsightsWidget')
        .then((m) => ({ default: m.MarketInsightsWidget }))
        .catch(() => ({ default: (() => null) as React.ComponentType<MarketInsightsWidgetProps> }));
    })
);

class ChartErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  declare state: { hasError: boolean };
  declare props: { children: React.ReactNode };
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {
    // Isolate chart render errors so the host route never recovers synchronously
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

function ChartSkeleton() {
  return (
    <div
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-7 lg:p-8"
      aria-busy="true"
      aria-label="Loading Islamabad and Lahore video conferencing market insights"
    >
      <div className="h-4 w-44 bg-slate-200 rounded mb-2" />
      <div className="h-7 w-80 max-w-full bg-slate-200 rounded mb-5" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pb-5 mb-5 border-b border-slate-200">
        <div className="h-12 bg-slate-100 rounded" />
        <div className="h-12 bg-slate-100 rounded" />
        <div className="h-12 bg-slate-100 rounded" />
        <div className="h-12 bg-slate-100 rounded" />
      </div>
      <div className="h-[300px] sm:h-[330px] w-full bg-slate-50 border border-slate-200/70 rounded-lg" />
    </div>
  );
}

/**
 * Viewport-deferred wrapper so Recharts (vendor-charts chunk) loads only when
 * scrolled near the viewport, adding 0 KB to the initial Homepage JS bundle.
 */
export function DeferredMarketInsights(props: MarketInsightsWidgetProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    if (shouldLoad) return;
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      React.startTransition(() => setShouldLoad(true));
      return;
    }

    const node = containerRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          React.startTransition(() => setShouldLoad(true));
          observer.disconnect();
        }
      },
      { rootMargin: '260px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [shouldLoad]);

  return (
    <div ref={containerRef}>
      {shouldLoad ? (
        <ChartErrorBoundary>
          <React.Suspense fallback={<ChartSkeleton />}>
            <LazyMarketInsightsWidget {...props} />
          </React.Suspense>
        </ChartErrorBoundary>
      ) : (
        <ChartSkeleton />
      )}
    </div>
  );
}
