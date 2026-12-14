'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import axios from 'axios';

export default function TopLoadingBar() {
  const pathname = usePathname();
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);

  const activeCountRef = useRef(0);
  const trickleTimerRef = useRef(null);
  const hideTimerRef = useRef(null);
  const navTimerRef = useRef(null);
  const prevPathRef = useRef(pathname);

  const clearTimers = useCallback(() => {
    if (trickleTimerRef.current) {
      clearInterval(trickleTimerRef.current);
      trickleTimerRef.current = null;
    }
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const startBar = useCallback(() => {
    clearTimers();
    setVisible(true);
    setProgress((prev) => (prev > 12 && prev < 90 ? prev : 18));

    trickleTimerRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 88) return prev;
        const step = prev < 45 ? 10 : prev < 70 ? 5 : 2;
        return Math.min(88, prev + step);
      });
    }, 180);
  }, [clearTimers]);

  const finishBar = useCallback(() => {
    if (activeCountRef.current > 0) return;
    if (trickleTimerRef.current) {
      clearInterval(trickleTimerRef.current);
      trickleTimerRef.current = null;
    }
    setProgress(100);
    hideTimerRef.current = setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 260);
  }, []);

  const beginTask = useCallback(() => {
    activeCountRef.current += 1;
    if (activeCountRef.current === 1) {
      startBar();
    }
  }, [startBar]);

  const endTask = useCallback(() => {
    activeCountRef.current = Math.max(0, activeCountRef.current - 1);
    if (activeCountRef.current === 0) {
      finishBar();
    }
  }, [finishBar]);

  useEffect(() => {
    if (prevPathRef.current !== pathname) {
      prevPathRef.current = pathname;
      if (navTimerRef.current) {
        clearTimeout(navTimerRef.current);
        navTimerRef.current = null;
      }
      finishBar();
    }
  }, [pathname, finishBar]);

  useEffect(() => {
    const handleLinkClick = (event) => {
      if (
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const anchor = event.target?.closest?.('a[href]');
      if (!anchor) return;
      if (anchor.target === '_blank' || anchor.hasAttribute('download')) return;

      const href = anchor.getAttribute('href') || '';
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) {
        return;
      }

      try {
        const targetUrl = new URL(href, window.location.origin);
        if (
          targetUrl.origin === window.location.origin &&
          targetUrl.pathname !== window.location.pathname
        ) {
          startBar();
          if (navTimerRef.current) clearTimeout(navTimerRef.current);
          navTimerRef.current = setTimeout(() => finishBar(), 2500);
        }
      } catch {
        // Ignore invalid URLs
      }
    };

    document.addEventListener('click', handleLinkClick, true);
    return () => document.removeEventListener('click', handleLinkClick, true);
  }, [startBar, finishBar]);

  useEffect(() => {
    const reqInterceptor = axios.interceptors.request.use(
      (config) => {
        beginTask();
        return config;
      },
      (error) => {
        endTask();
        return Promise.reject(error);
      }
    );

    const resInterceptor = axios.interceptors.response.use(
      (response) => {
        endTask();
        return response;
      },
      (error) => {
        endTask();
        return Promise.reject(error);
      }
    );

    const ownFetchDescriptor = Object.getOwnPropertyDescriptor(window, 'fetch');
    const rawFetch = typeof window.fetch === 'function' ? window.fetch.bind(window) : null;
    let fetchPatched = false;

    if (rawFetch) {
      const wrappedFetch = async (...args) => {
        const url = typeof args[0] === 'string' ? args[0] : args[0]?.url || '';
        const shouldTrack = !url.includes('/_next/');
        if (shouldTrack) beginTask();
        try {
          return await rawFetch(...args);
        } finally {
          if (shouldTrack) endTask();
        }
      };

      try {
        Object.defineProperty(window, 'fetch', {
          configurable: true,
          enumerable: true,
          writable: true,
          value: wrappedFetch,
        });
        fetchPatched = true;
      } catch {
        // Ignore if window.fetch is non-configurable in hardened realms
      }
    }

    return () => {
      axios.interceptors.request.eject(reqInterceptor);
      axios.interceptors.response.eject(resInterceptor);
      if (fetchPatched) {
        try {
          if (ownFetchDescriptor) {
            Object.defineProperty(window, 'fetch', ownFetchDescriptor);
          } else {
            delete window.fetch;
          }
        } catch {
          // Ignore restore failure
        }
      }
      clearTimers();
      if (navTimerRef.current) clearTimeout(navTimerRef.current);
    };
  }, [beginTask, endTask, clearTimers]);

  return (
    <div
      role="progressbar"
      aria-label="Page and network activity"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress)}
      aria-hidden={!visible}
      className="fixed top-0 left-0 right-0 z-[100] h-[3px] pointer-events-none overflow-hidden"
    >
      <div
        className="h-full w-full origin-left bg-gradient-to-r from-amber-400 via-sky-400 to-amber-300 shadow-[0_0_10px_rgba(252,180,31,0.65)] transition-[transform,opacity] duration-200 ease-out"
        style={{
          transform: `scaleX(${progress / 100})`,
          opacity: visible ? 1 : 0,
        }}
      />
    </div>
  );
}
