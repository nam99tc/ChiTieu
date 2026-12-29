"use client";
import { useEffect, useRef, useState } from "react";

type Recognition = {
  lang: string;
  onresult: (e: { results: { 0: { transcript: string } }[] }) => void;
  onerror: () => void;
  onend: () => void;
  start: () => void;
  stop: () => void;
};
type Win = { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };

const engine = () => {
  const w = window as unknown as Win;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

export default function Mic({ onText, onKeyboard }: { onText: (text: string) => void; onKeyboard: () => void }) {
  const [listening, setListening] = useState(false);
  const [useKeyboard, setUseKeyboard] = useState(false);
  const active = useRef<Recognition | null>(null);
  useEffect(() => () => active.current?.stop(), []);

  const toggle = () => {
    if (listening) return active.current?.stop();
    const Engine = engine();
    if (!Engine) {
      // Some iPhone browsers have no speech API; the keyboard has its own microphone.
      setUseKeyboard(true);
      return onKeyboard();
    }
    const r = new Engine();
    active.current = r;
    r.lang = "vi-VN";
    r.onresult = (e) => onText(e.results[0][0].transcript);
    r.onerror = () => setUseKeyboard(true);
    r.onend = () => setListening(false);
    setUseKeyboard(false);
    setListening(true);
    r.start();
  };

  return (
    <>
      <button type="button" onClick={toggle} aria-pressed={listening}>{listening ? "Đang nghe, bấm để dừng" : "Bấm để nói"}</button>
      {useKeyboard && <p className="hint" role="status">Bấm hình mic trên bàn phím rồi nói, chữ sẽ tự điền vào ô.</p>}
    </>
  );
}
