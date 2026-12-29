"use client";
import { useActionState } from "react";
import { login } from "../actions";

export default function LoginForm({ members }: { members: string[] }) {
  const [error, action, pending] = useActionState(login, "");
  return (
    <form action={action} className="login">
      <h1>Sổ chi tiêu</h1>
      <fieldset>
        <legend>Ai đang dùng máy này?</legend>
        {members.map((m, i) => (
          <label key={m}><input type="radio" name="user" value={m} defaultChecked={i === 0} /> {m}</label>
        ))}
      </fieldset>
      <label className="field">Mật khẩu chung
        <input type="password" name="password" required autoComplete="current-password" />
      </label>
      {error && <p role="alert" className="error">{error}</p>}
      <button className="primary" disabled={pending}>{pending ? "Đang vào…" : "Vào sổ"}</button>
    </form>
  );
}
