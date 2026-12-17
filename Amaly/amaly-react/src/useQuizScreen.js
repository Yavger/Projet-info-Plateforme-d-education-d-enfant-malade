import { useEffect, useRef, useState } from "react";

export default function useQuizScreen() {
  const panel = useRef(null);
  const [active, setActive] = useState(false);
  const [paused, setPaused] = useState(false);
  const [error, setError] = useState("");

  function finish() {
    setActive(false);
    setPaused(false);
    if (panel.current && document.fullscreenElement === panel.current)
      document.exitFullscreen().catch(() => {});
  }

  async function start() {
    setError("");
    try {
      if (document.fullscreenElement !== panel.current) await panel.current.requestFullscreen();
      if (!panel.current || document.hidden || document.fullscreenElement !== panel.current) return;
      setActive(true);
      setPaused(false);
    } catch {
      setError("Plein écran indisponible. Autorise le plein écran ou utilise un navigateur compatible.");
    }
  }

  useEffect(() => {
    if (!active) return;
    const interrupt = () => {
      setPaused(true);
      setActive(false);
    };
    const check = () => {
      if (document.hidden || document.fullscreenElement !== panel.current) interrupt();
    };
    const warn = event => {
      event.preventDefault();
      event.returnValue = true;
    };
    document.addEventListener("fullscreenchange", check);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("blur", interrupt);
    window.addEventListener("beforeunload", warn);
    check();
    return () => {
      document.removeEventListener("fullscreenchange", check);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("blur", interrupt);
      window.removeEventListener("beforeunload", warn);
    };
  }, [active]);

  return { panel, active, paused, start, finish, error };
}
