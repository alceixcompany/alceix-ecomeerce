"use client";
import { useEffect, useRef, useState } from "react";
export function useMobilePanel() {
  const [open, setOpen] = useState(false),
    [mobile, setMobile] = useState(false),
    button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const media = window.matchMedia("(max-width:900px)");
    const change = () => {
      setMobile(media.matches);
      if (!media.matches) setOpen(false);
    };
    change();
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);
  function close() {
    setOpen(false);
    if (mobile) button.current?.focus();
  }
  return { open, mobile, button, setOpen, close };
}
