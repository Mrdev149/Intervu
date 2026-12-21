import { useEffect, useRef, useCallback } from 'react';
import { interviewAPI } from '../utils/api';

export function useAntiCheat(interviewId, { enabled = true } = {}) {
  const tabSwitchCount  = useRef(0);
  const focusLostAt     = useRef(null);
  const warningsRef     = useRef([]);
  const onWarning       = useRef(null);

  const reportEvent = useCallback(async (event, duration) => {
    if (!interviewId) return;
    try {
      await interviewAPI.trackAntiCheat(interviewId, { event, duration });
    } catch {}
  }, [interviewId]);

  const setWarningCallback = useCallback((fn) => {
    onWarning.current = fn;
  }, []);

  useEffect(() => {
    if (!enabled || !interviewId) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        focusLostAt.current = Date.now();
        tabSwitchCount.current += 1;
        const warning = `Tab switch detected (#${tabSwitchCount.current})`;
        warningsRef.current.push({ type: 'tab_switch', time: new Date(), count: tabSwitchCount.current });
        onWarning.current?.(warning, tabSwitchCount.current);
      } else if (focusLostAt.current) {
        const duration = Math.round((Date.now() - focusLostAt.current) / 1000);
        reportEvent('tab_switch', duration);
        focusLostAt.current = null;
      }
    };

    const handleBlur = () => {
      if (!focusLostAt.current) focusLostAt.current = Date.now();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
    };
  }, [enabled, interviewId, reportEvent]);

  // Right-click and keyboard shortcut prevention
  useEffect(() => {
    if (!enabled) return;

    const preventContextMenu = (e) => e.preventDefault();
    const preventKeys = (e) => {
      // Block F12, Ctrl+Shift+I, Ctrl+U
      if (e.key === 'F12' || (e.ctrlKey && e.shiftKey && e.key === 'I') || (e.ctrlKey && e.key === 'u')) {
        e.preventDefault();
      }
    };

    document.addEventListener('contextmenu', preventContextMenu);
    document.addEventListener('keydown', preventKeys);

    return () => {
      document.removeEventListener('contextmenu', preventContextMenu);
      document.removeEventListener('keydown', preventKeys);
    };
  }, [enabled]);

  return { tabSwitchCount: tabSwitchCount.current, warnings: warningsRef.current, setWarningCallback };
}
