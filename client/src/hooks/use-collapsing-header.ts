import { useState, useEffect, useCallback, useRef } from "react";

interface UseCollapsingHeaderOptions {
  threshold?: number;
  scrollThreshold?: number;
}

export function useCollapsingHeader(options: UseCollapsingHeaderOptions = {}) {
  const { threshold = 50, scrollThreshold = 10 } = options;
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isCompact, setIsCompact] = useState(false);
  const lastScrollY = useRef(0);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const handleScroll = useCallback((e: Event) => {
    const target = e.target as HTMLElement;
    const currentScrollY = target.scrollTop;
    const scrollDelta = currentScrollY - lastScrollY.current;

    if (currentScrollY > threshold) {
      if (scrollDelta > scrollThreshold) {
        setIsCollapsed(true);
        setIsCompact(true);
      } else if (scrollDelta < -scrollThreshold) {
        setIsCollapsed(false);
      }
    } else {
      setIsCollapsed(false);
      setIsCompact(false);
    }

    lastScrollY.current = currentScrollY;
  }, [threshold, scrollThreshold]);

  const setScrollContainer = useCallback((element: HTMLDivElement | null) => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.removeEventListener("scroll", handleScroll);
    }

    scrollContainerRef.current = element;

    if (element) {
      element.addEventListener("scroll", handleScroll, { passive: true });
    }
  }, [handleScroll]);

  useEffect(() => {
    return () => {
      if (scrollContainerRef.current) {
        scrollContainerRef.current.removeEventListener("scroll", handleScroll);
      }
    };
  }, [handleScroll]);

  return {
    isCollapsed,
    isCompact,
    setScrollContainer,
    headerClassName: `header-collapsible ${isCollapsed ? "header-collapsed" : ""} ${isCompact ? "header-compact" : ""}`,
  };
}
