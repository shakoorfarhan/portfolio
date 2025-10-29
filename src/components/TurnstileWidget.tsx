"use client";

import { useCallback, useEffect, useRef } from "react";
import Script from "next/script";

type Props = {
  siteKey?: string;
  onVerify: (token: string) => void;
  onExpire?: () => void;
  refresh?: number;
};

const TurnstileWidget = ({ siteKey, onVerify, onExpire, refresh }: Props) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);

  const renderWidget = useCallback(() => {
    if (!siteKey) return;
    if (!containerRef.current) return;
    if (typeof window === "undefined") return;
    if (!window.turnstile) return;

    if (widgetIdRef.current) {
      window.turnstile.remove(widgetIdRef.current);
      widgetIdRef.current = null;
    }

    widgetIdRef.current = window.turnstile.render(containerRef.current, {
      sitekey: siteKey,
      theme: "light",
      callback: (token: string) => {
        onVerify(token);
      },
      "expired-callback": () => {
        onExpire?.();
      },
      "error-callback": () => {
        onExpire?.();
      },
    });
  }, [siteKey, onVerify, onExpire]);

  useEffect(() => {
    if (!siteKey) return;

    if (typeof window === "undefined") return;

    window.onTurnstileLoad = () => {
      renderWidget();
    };

    if (window.turnstile) {
      renderWidget();
    }

    return () => {
      if (widgetIdRef.current && window.turnstile) {
        window.turnstile.remove(widgetIdRef.current);
      }
      widgetIdRef.current = null;
    };
  }, [siteKey, renderWidget, refresh]);

  useEffect(() => {
    if (!siteKey) return;
    if (typeof window === "undefined") return;
    if (window.turnstile) {
      renderWidget();
    }
  }, [refresh, renderWidget, siteKey]);

  return (
    <>
      {siteKey ? (
        <>
          <Script
            src="https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onTurnstileLoad"
            async
            defer
          />
          <div ref={containerRef} />
        </>
      ) : null}
    </>
  );
};

export default TurnstileWidget;
