"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** The bank's notification can land just after the page opens, or while the phone shows another app. */
export default function KeepFresh() {
  const router = useRouter();
  useEffect(() => {
    const onShow = () => document.visibilityState === "visible" && router.refresh();
    const timer = setTimeout(onShow, 5000);
    document.addEventListener("visibilitychange", onShow);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onShow);
    };
  }, [router]);
  return null;
}
