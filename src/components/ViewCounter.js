import React, { useEffect, useRef, useState } from 'react';
import { Eye } from 'lucide-react';

function ViewCounter({ count, loading = false }) {
  const [displayCount, setDisplayCount] = useState(
    typeof count === 'number' ? count : 0
  );
  const previousRef = useRef(typeof count === 'number' ? count : 0);

  useEffect(() => {
    if (typeof count !== 'number') return undefined;

    const reduceMotion =
      (typeof process !== 'undefined' && process.env.NODE_ENV === 'test') ||
      (typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

    if (reduceMotion) {
      previousRef.current = count;
      setDisplayCount(count);
      return undefined;
    }

    const startValue = previousRef.current;
    const diff = count - startValue;
    if (diff === 0) {
      setDisplayCount(count);
      return undefined;
    }

    let frameId = 0;
    const durationMs = 550;
    const startTime = performance.now();

    const step = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayCount(Math.round(startValue + diff * eased));
      if (progress < 1) {
        frameId = window.requestAnimationFrame(step);
      } else {
        previousRef.current = count;
        setDisplayCount(count);
      }
    };

    frameId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(frameId);
      previousRef.current = count;
    };
  }, [count]);

  const formatted =
    typeof count === 'number'
      ? displayCount.toLocaleString('en-IN')
      : loading
      ? '—'
      : '—';

  return (
    <span
      className="view-counter"
      aria-label={
        typeof count === 'number'
          ? `${count.toLocaleString('en-IN')} total portfolio views`
          : 'Total portfolio views'
      }
      title="Total portfolio views"
    >
      <Eye className="view-counter-eye" size={16} aria-hidden="true" />
      <span className="view-counter-num" data-testid="public-view-count">
        {formatted}
      </span>
    </span>
  );
}

export default ViewCounter;
