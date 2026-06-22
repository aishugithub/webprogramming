// ════════════════════════════════════════════════════════════════
// src/components/Login.jsx — Roll number + password sign-in screen
// ────────────────────────────────────────────────────────────────
// How this fits into the app:
//   App.jsx renders <Login onLogin={handleLogin}/> whenever there is
//   no logged-in student in state. This component owns its OWN local
//   form state (the text fields, loading flag, error message) but
//   does NOT own the "is anyone logged in" state — that lives one
//   level up, in App.jsx. When login succeeds, this component calls
//   the `onLogin` callback that App.jsx passed in as a prop, handing
//   the verified student data back up to the parent.
//
//   The actual verification happens server-side: this component POSTs
//   the roll number + password to a Google Apps Script "web app" (a
//   tiny serverless backend backed by a Google Sheet — see Code.gs).
// ════════════════════════════════════════════════════════════════

import { useState } from 'react'

// ── IMPORTANT: Replace this URL after GAS is deployed ──
// This must be the "Web app URL" you get from Apps Script ->
// Deploy -> New deployment -> Web app (see Step 15 of the deployment
// guide). Until replaced, login attempts will fail with "Cannot reach
// server" because this placeholder isn't a real endpoint.
const GAS_URL = 'https://script.googleusercontent.com/macros/echo?user_content_key=AUkAhnREkCtoGZR32UCicm5gUqFIgaiiiza515Q6FakKfPqe5bj7M5wf-6jvGICG-gHlJiCO3SBDfclb6MuzmqWjlgb1xle-hxeowhB7sul8cMG3WUJiXZotPO3HAJjqHqcl8rv8X12NWw65p_qp275fdmo4dRpiv7dTfgcX0m7-beN72ai1u15IK2MOufAfqPH1CMfycvM8IuIxlfsdDFAQRLy9on9dFoq28wQ0km7Bek1tJFvR3HM0RNLpARESfRw7JNiapsq9f51vadloWmsz8sFBe0fbAA&lib=MktThWCdElJ_tol6chNXYJfoPG-HICa5u'

// Centralized color palette for this screen. Keeping colors in one
// object (rather than scattered hex codes everywhere) makes it easy
// to re-theme the whole login page by editing values in one place.
const C = {
  bg: '#0D1117', surface: '#161B22', card: '#1C2333',
  border: '#30363D', blue: '#58A6FF', green: '#3FB950',
  red: '#F85149', muted: '#8B949E', text: '#E6EDF3',
}

export default function Login({ onLogin }) {
  // Controlled-input state: React, not the DOM, is the source of truth
  // for what's currently typed into each field.
  const [rollNo, setRollNo] = useState('')
  const [password, setPassword] = useState('')
  // `loading` disables the button + shows "Verifying..." while we wait
  // for the network request to the backend to finish.
  const [loading, setLoading] = useState(false)
  // Holds a human-readable error message to display, or '' for none.
  const [error, setError] = useState('')

  // Runs when the student clicks "Sign In →" (or presses Enter — see
  // handleKey below).
  async function handleLogin() {
    // Basic client-side validation BEFORE making any network call —
    // saves a round-trip to the server for an obviously-incomplete form.
    if (!rollNo.trim() || !password.trim()) {
      setError('Please enter both roll number and password.')
      return
    }
    setLoading(true)
    setError('')
    try {
      // Send the credentials to the Google Apps Script backend as a
      // POST request. GAS web apps expect a plain-text body containing
      // JSON (hence 'Content-Type': 'text/plain' rather than
      // 'application/json' — this avoids a CORS preflight that Apps
      // Script doesn't handle well).
      const res = await fetch(GAS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({
          action: 'login',
          // Normalize roll number: trim whitespace, uppercase it, so
          // "cse2024001 " and "CSE2024001" are treated identically.
          rollNo: rollNo.trim().toUpperCase(),
          password: password.trim(),
        }),
      })
      // Parse the JSON response body the backend sent back.
      const data = await res.json()
      if (data.success) {
        // Hand the verified student identity back up to App.jsx, which
        // will save it to localStorage and switch the screen to the
        // lesson content.
        onLogin({
          rollNo: data.rollNo,
          name: data.name,
          batch: data.batch,
        })
      } else {
        // Backend explicitly rejected the credentials — show its message
        // (or a generic fallback if none was provided).
        setError(data.message || 'Invalid roll number or password.')
      }
    } catch (e) {
      // This branch fires for network-level failures: GAS_URL still a
      // placeholder, no internet connection, CORS issues, etc.
      setError('Cannot reach server. Please check your connection.')
    } finally {
      // Always re-enable the form, whether login succeeded or failed.
      setLoading(false)
    }
  }

  // Quality-of-life: let students press Enter in either field instead
  // of having to click the button with the mouse.
  function handleKey(e) {
    if (e.key === 'Enter') handleLogin()
  }

  return (
    // Full-viewport-height dark background, centering the login card
    // both horizontally and vertically regardless of screen size.
    <div style={{
      minHeight: '100vh', background: C.bg,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: "'Segoe UI', system-ui, sans-serif",
    }}>
      {/* The card itself: fixed max-width so it looks good on both
          phone and desktop screens. */}
      <div style={{
        background: C.surface, border: `1px solid ${C.border}`,
        borderRadius: 16, padding: '40px 36px', width: '100%', maxWidth: 400,
      }}>
        {/* ── Branding header ── */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontSize: 44, marginBottom: 10 }}>🌐</div>
          <div style={{ color: C.blue, fontFamily: 'monospace', fontSize: 12, letterSpacing: 3, marginBottom: 4 }}>
            WEBPROG 101
          </div>
          <div style={{ color: C.text, fontSize: 20, fontWeight: 700 }}>
            Sri Ramachandra FEAT
          </div>
          <div style={{ color: C.muted, fontSize: 13, marginTop: 4 }}>
            Web Programming Course · Sign In
          </div>
        </div>

        {/* ── Roll number field ── */}
        <div style={{ marginBottom: 16 }}>
          <label style={{ color: C.muted, fontSize: 11, fontFamily: 'monospace', letterSpacing: 1, display: 'block', marginBottom: 6 }}>
            ROLL NUMBER
          </label>
          <input
            value={rollNo}
            // Every keystroke updates React state, which re-renders the
            // input with the new value — this is what "controlled
            // input" means in React.
            onChange={e => setRollNo(e.target.value)}
            onKeyDown={handleKey}
            placeholder="e.g. CSE2024001"
            style={{
              width: '100%', background: C.card, border: `1px solid ${C.border}`,
              borderRadius: 8, padding: '11px 14px', color: C.text,
              fontSize: 14, fontFamily: 'monospace', outline: 'none',
              boxSizing: 'border-box', transition: 'border 0.2s',
            }}
          />
        </div>

        {/* ── Password field ── */}
        <div style={{ marginBottom: 24 }}>
          <label style={{ color: C.muted, fontSize: 11, fontFamily: 'monospace', letterSpacing: 1, display: 'block', marginBottom: 6 }}>
            PASSWORD
          </label>
          <input
            // type="password" masks the characters as dots in the browser.
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Your password"
            style={{
              width: '100%', background: C.card, border: `1px solid ${C.border}`,
              borderRadius: 8, padding: '11px 14px', color: C.text,
              fontSize: 14, fontFamily: 'inherit', outline: 'none',
              boxSizing: 'border-box', transition: 'border 0.2s',
            }}
          />
        </div>

        {/* ── Error banner: only rendered when `error` is non-empty ── */}
        {error && (
          <div style={{
            background: C.red + '11', border: `1px solid ${C.red}33`,
            borderLeft: `3px solid ${C.red}`, borderRadius: 6,
            padding: '10px 14px', marginBottom: 16,
            color: C.red, fontSize: 13, lineHeight: 1.5,
          }}>
            ⚠️ {error}
          </div>
        )}

        {/* ── Submit button ── */}
        <button
          onClick={handleLogin}
          disabled={loading}
          style={{
            width: '100%', background: loading ? C.border : C.blue,
            color: loading ? C.muted : '#000', border: 'none',
            borderRadius: 8, padding: '13px', fontSize: 15,
            fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer',
            fontFamily: 'inherit', transition: 'all 0.2s', letterSpacing: 0.3,
          }}
        >
          {loading ? 'Verifying...' : 'Sign In →'}
        </button>

        {/* ── Helper note for students who get stuck ── */}
        <div style={{ marginTop: 20, padding: '14px', background: C.card, borderRadius: 8, border: `1px solid ${C.border}` }}>
          <div style={{ color: C.muted, fontSize: 12, lineHeight: 1.7 }}>
            🔑 Your password is provided by your instructor.<br />
            📧 Contact your professor if you cannot log in.
          </div>
        </div>
      </div>
    </div>
  )
}
