"use client";
import { useEffect, useState } from "react";
export default function Page() {
  const [rows, setRows] = useState<any[]>([]);
  const [msg, setMsg] = useState("Loading…");
  useEffect(() => {
    const email = localStorage.getItem("email") || "";
    fetch(`/api/pharmacy/hr?module=recruitment&email=${encodeURIComponent(email)}`)
      .then((r) => r.json())
      .then((d) => { setRows(d.rows || []); setMsg(d.setup || (d.rows?.length ? "" : "Ekhono kono record nai.")); })
      .catch(() => setMsg("Load hoyni, abar try koro."));
  }, []);
  return (
    <main style={{ padding:24, maxWidth:1000, margin:"0 auto" }}>
      <a href="/pharmacy/hr">← Pharmacy HR</a>
      <h1 style={{ fontSize:26, fontWeight:900, marginTop:12 }}>Recruitment</h1>
      {msg && <p style={{ color:"#64748b" }}>{msg}</p>}
      <div style={{ display:"grid", gap:10, marginTop:16 }}>
        {rows.map((r) => (
          <div key={r.id} style={{ padding:16, borderRadius:14, background:"#fff", border:"1px solid #e2e8f0" }}>
            <pre style={{ whiteSpace:"pre-wrap", fontSize:13 }}>{JSON.stringify(r, null, 2)}</pre>
          </div>
        ))}
      </div>
    </main>
  );
}
