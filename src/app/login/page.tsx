"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const STATIC_CREDENTIALS = {
  username: "admin",
  password: "remotex123"
};

export default function LoginPage() {

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (success) {
      // Set login state and redirect
      if (typeof window !== "undefined") {
        localStorage.setItem("remotex_logged_in", "true");
        setTimeout(() => {
          router.push("/");
        }, 800);
      }
    }
  }, [success, router]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      username === STATIC_CREDENTIALS.username &&
      password === STATIC_CREDENTIALS.password
    ) {
      setSuccess(true);
      setError("");
    } else {
      setError("Invalid credentials. Try admin / remotex123");
      setSuccess(false);
    }
  };

  return (
    <main style={{ minHeight: "100vh", background: "#f7f9fb", fontFamily: "Inter, sans-serif" }}>
      <nav style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "2rem 3rem", background: "#fff", boxShadow: "0 2px 8px #eaeaea" }}>
        <span style={{ fontWeight: 700, fontSize: 28, color: "#2a2a2a", letterSpacing: 1 }}>remotex</span>
        <Link href="/" style={{ textDecoration: "none", color: "#0070f3", fontWeight: 500, fontSize: 18 }}>Home</Link>
      </nav>
      <section style={{ maxWidth: 400, margin: "4rem auto", background: "#fff", borderRadius: 16, boxShadow: "0 2px 12px #e0e7ef", padding: 36 }}>
        <h2 style={{ fontSize: 28, fontWeight: 700, marginBottom: 18, textAlign: "center" }}>Login</h2>
        <form onSubmit={handleLogin}>
          <div style={{ marginBottom: 18 }}>
            <label style={{ display: "block", fontWeight: 500, marginBottom: 6 }}>Username</label>
            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              style={{ width: "100%", padding: 10, borderRadius: 6, border: "1px solid #ddd", fontSize: 16 }}
              autoFocus
            />
          </div>
          <div style={{ marginBottom: 18 }}>
            <label style={{ display: "block", fontWeight: 500, marginBottom: 6 }}>Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              style={{ width: "100%", padding: 10, borderRadius: 6, border: "1px solid #ddd", fontSize: 16 }}
            />
          </div>
          {error && <div style={{ color: "#ff4d4f", marginBottom: 12 }}>{error}</div>}
          {success && <div style={{ color: "#52c41a", marginBottom: 12 }}>Login successful!</div>}
          <button
            type="submit"
            style={{ width: "100%", background: "#0070f3", color: "#fff", border: "none", borderRadius: 8, padding: "12px 0", fontWeight: 600, fontSize: 17, cursor: "pointer", marginTop: 8 }}
          >
            Login
          </button>
        </form>
        <div style={{ marginTop: 24, color: "#888", fontSize: 14, textAlign: "center" }}>
          <div>Demo credentials: <b>admin</b> / <b>remotex123</b></div>
        </div>
      </section>
      <footer style={{ textAlign: "center", color: "#aaa", fontSize: 15, padding: 20 }}>
        &copy; {new Date().getFullYear()} remotex. Make anything remote.
      </footer>
    </main>
  );
}