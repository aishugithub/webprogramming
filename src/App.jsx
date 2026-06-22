// src/App.jsx -- The root component: gatekeeper + page layout
// ----------------------------------------------------------------
// Big picture of how this fits into the whole app:
//   main.jsx  ->  renders  ->  App.jsx (THIS FILE)
//                              |- if no student logged in -> <Login/>
//                              `- if logged in            -> header bar
//                                                              + <Unit1_1/>
// App.jsx is the "traffic controller" of the site: it decides which
// screen the visitor sees, and it owns the single source of truth for
// "who is currently logged in" (the `student` state below).

// useState  -> lets this component remember data (the logged-in student)
//              across re-renders.
// useEffect -> lets this component run code automatically right after
//              it first appears on screen (here: checking localStorage
//              for a previously-saved login, so refreshing the page
//              doesn't log the student out).
import { useState, useEffect } from 'react'

// The login form screen (roll number + password), shown when nobody
// is logged in yet. It talks to the Google Apps Script backend.
import Login from './components/Login'

// The actual lesson content for this unit. This is the file the
// instructor authored and that gets swapped out per-unit/per-lesson.
import Unit1_1 from './components/Unit1_1_Redesign'

export default function App() {
  // `student` holds either `null` (nobody logged in) or an object like
  // { rollNo, name, batch } once a student has successfully logged in.
  // Whichever screen we show is entirely driven by this one variable.
  const [student, setStudent] = useState(null)

  // Runs ONCE, immediately after the very first render (empty [] means
  // "no dependencies, so never re-run this automatically").
  // Purpose: if the student logged in earlier and the browser still has
  // that login saved in localStorage, restore it automatically instead
  // of forcing them to log in again every time they reopen the page.
  useEffect(() => {
    const saved = localStorage.getItem('wp_student')
    if (saved) setStudent(JSON.parse(saved))
  }, [])

  // Called by <Login/> the moment the backend confirms valid credentials.
  // We do two things: (1) persist the login to localStorage so it
  // survives a page refresh, and (2) update React state so the UI
  // immediately switches from the Login screen to the lesson screen.
  function handleLogin(studentData) {
    localStorage.setItem('wp_student', JSON.stringify(studentData))
    setStudent(studentData)
  }

  // Called when the student clicks "Logout". Clears the saved session
  // from localStorage AND resets React state -- both must happen, or a
  // page refresh would silently log them back in.
  function handleLogout() {
    localStorage.removeItem('wp_student')
    setStudent(null)
  }

  // -- Gatekeeper logic --
  // If nobody is logged in, render ONLY the Login screen -- nothing
  // else in this component (header bar, lesson) gets shown at all.
  if (!student) {
    return <Login onLogin={handleLogin} />
  }

  // -- Logged-in layout --
  // Once we reach this point, `student` is guaranteed to be a real
  // object, so it's safe to read student.name / student.rollNo below.
  return (
    <div>
      {/* Fixed top-right bar: shows who's logged in + a logout button.
          `position: fixed` keeps it pinned to the viewport even while
          the lesson content below scrolls. */}
      <div style={{
        position: 'fixed', top: 0, right: 0, zIndex: 200,
        padding: '8px 16px', display: 'flex', alignItems: 'center', gap: 12,
        background: '#161B22', borderBottom: '1px solid #30363D',
      }}>
        <span style={{ color: '#8B949E', fontSize: 13 }}>
          {/* Friendly identity readout pulled straight from the student object */}
          {student.name} - {student.rollNo}
        </span>
        <button onClick={handleLogout} style={{
          background: 'transparent', border: '1px solid #30363D',
          color: '#8B949E', borderRadius: 6, padding: '4px 12px',
          fontSize: 12, cursor: 'pointer', fontFamily: 'inherit',
        }}>Logout</button>
      </div>

      {/* paddingTop pushes the lesson content down so it doesn't sit
          underneath the fixed header bar above. */}
      <div style={{ paddingTop: 40 }}>
        {/* The actual lesson. We pass the logged-in student down as a
            prop so the lesson component can, e.g., save progress to
            the backend tagged with this student's roll number. */}
        <Unit1_1 student={student} />
      </div>
    </div>
  )
}
