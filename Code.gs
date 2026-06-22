// =====================================================================
// Code.gs -- Google Apps Script backend for WebProg 101
// ---------------------------------------------------------------------
// HOW THIS FITS INTO THE WHOLE APP:
//   The React site (deployed on GitHub Pages) has NO real server of
//   its own -- GitHub Pages only serves static files. So this Apps
//   Script project plays the role of "the backend": it lives inside a
//   Google Sheet, and Google hosts it for free as a "Web App" with its
//   own public URL. The React site talks to that URL using fetch().
//
//   Three places in the React app call into this file:
//     1. src/components/Login.jsx     -> action: "login"
//        (checks roll number + password against the Sheet)
//     2. (future) progress tracking    -> action: "saveProgress"
//        (records which stage/lesson a student has completed)
//     3. (future) quiz results         -> action: "saveQuiz"
//        (records a student's quiz score for a given unit)
//
//   All three requests arrive as a single HTTP POST to the same Web
//   App URL, with a JSON body whose "action" field tells doPost()
//   which of the three behaviours to run -- this is a common pattern
//   for keeping a single Apps Script endpoint multi-purpose.
//
// ONE-TIME SETUP (do this yourself, in the Apps Script editor):
//   1. Create a new Google Sheet, e.g. "WebProg101 Student Data".
//   2. Extensions -> Apps Script. Delete any starter code, paste this
//      whole file in, save.
//   3. In the function dropdown at the top, choose "setupSheets" and
//      click Run once. This creates the 3 tabs this file expects
//      (Students, Progress, QuizResults) with header rows.
//   4. Add your students to the "Students" tab: RollNo | Name | Batch
//      | Password  (one row per student).
//   5. Deploy -> New deployment -> select type "Web app" -> Execute
//      as: Me, Who has access: Anyone -> Deploy. Copy the Web app URL.
//   6. Paste that URL into the GAS_URL constant at the top of
//      src/components/Login.jsx, then redeploy the React site.
// =====================================================================

// ---------------------------------------------------------------------
// SHEET NAMES -- centralised here so the rest of the file never
// hard-codes a raw string. If you ever rename a tab, change it once,
// here, instead of hunting through every function below.
// ---------------------------------------------------------------------
const SHEET_STUDENTS = 'Students'
const SHEET_PROGRESS = 'Progress'
const SHEET_QUIZ = 'QuizResults'

// ---------------------------------------------------------------------
// setupSheets() -- run this ONCE manually from the Apps Script editor.
// It creates the three tabs this backend depends on (if they don't
// already exist) and writes a bold header row into each, so the
// spreadsheet is immediately usable and self-documenting for whoever
// opens it later (you, a colleague, a TA).
// ---------------------------------------------------------------------
function setupSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet()

  // -- Students tab: the "who is allowed to log in" table --
  let students = ss.getSheetByName(SHEET_STUDENTS)
  if (!students) students = ss.insertSheet(SHEET_STUDENTS)
  students.getRange(1, 1, 1, 4).setValues([['RollNo', 'Name', 'Batch', 'Password']])
  students.getRange(1, 1, 1, 4).setFontWeight('bold')

  // -- Progress tab: one row gets appended every time a student
  // finishes a stage of a lesson, so you can see how far each
  // student has gotten through the course over time. --
  let progress = ss.getSheetByName(SHEET_PROGRESS)
  if (!progress) progress = ss.insertSheet(SHEET_PROGRESS)
  progress.getRange(1, 1, 1, 5).setValues([['Timestamp', 'RollNo', 'Unit', 'Stage', 'StageName']])
  progress.getRange(1, 1, 1, 5).setFontWeight('bold')

  // -- QuizResults tab: one row per quiz attempt, so you can compute
  // class averages, spot students who are struggling, etc. --
  let quiz = ss.getSheetByName(SHEET_QUIZ)
  if (!quiz) quiz = ss.insertSheet(SHEET_QUIZ)
  quiz.getRange(1, 1, 1, 5).setValues([['Timestamp', 'RollNo', 'Unit', 'Score', 'Total']])
  quiz.getRange(1, 1, 1, 5).setFontWeight('bold')
}

// ---------------------------------------------------------------------
// doPost(e) -- the single entry point Google calls whenever ANY HTTP
// POST request hits this Web App's URL. `e.postData.contents` is the
// raw JSON text the browser sent (see Login.jsx's fetch() call) --
// we parse it once here, then dispatch to the right helper function
// based on the `action` field, the same way a router in a real web
// server dispatches based on a URL path.
// ---------------------------------------------------------------------
function doPost(e) {
  let body
  try {
    body = JSON.parse(e.postData.contents)
  } catch (err) {
    return jsonResponse({ success: false, message: 'Invalid request body.' })
  }

  switch (body.action) {
    case 'login':
      return handleLogin(body)
    case 'saveProgress':
      return handleSaveProgress(body)
    case 'saveQuiz':
      return handleSaveQuiz(body)
    default:
      return jsonResponse({ success: false, message: 'Unknown action: ' + body.action })
  }
}

// ---------------------------------------------------------------------
// doGet(e) -- Apps Script Web Apps also need to respond to GET (the
// browser sends one automatically if you ever open the Web App URL
// directly). We don't use GET for anything functional, so this just
// returns a friendly confirmation message -- handy for sanity-checking
// that the deployment is live before wiring it into the React app.
// ---------------------------------------------------------------------
function doGet(e) {
  return ContentService.createTextOutput('WebProg101 backend is running.')
}

// ---------------------------------------------------------------------
// handleLogin(body) -- looks up body.rollNo in the Students sheet and
// checks whether body.password matches. Returns the student's Name
// and Batch on success (which Login.jsx then hands up to App.jsx to
// store in localStorage), or success:false with a message otherwise.
// ---------------------------------------------------------------------
function handleLogin(body) {
  const rollNo = String(body.rollNo || '').trim().toUpperCase()
  const password = String(body.password || '').trim()

  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_STUDENTS)
  const rows = sheet.getDataRange().getValues()
  // rows[0] is the header row (RollNo, Name, Batch, Password) -- we
  // skip it by starting the loop at i = 1.
  for (let i = 1; i < rows.length; i++) {
    const [sheetRoll, name, batch, sheetPass] = rows[i]
    if (String(sheetRoll).trim().toUpperCase() === rollNo) {
      // Found the matching roll number -- now check the password.
      if (String(sheetPass).trim() === password) {
        return jsonResponse({ success: true, rollNo: rollNo, name: name, batch: batch })
      } else {
        return jsonResponse({ success: false, message: 'Incorrect password.' })
      }
    }
  }
  // Looped through every row without finding this roll number at all.
  return jsonResponse({ success: false, message: 'Roll number not found. Contact your instructor.' })
}

// ---------------------------------------------------------------------
// handleSaveProgress(body) -- appends one row to the Progress sheet
// every time a student finishes a stage of a lesson. Expected fields
// on `body`: rollNo, unit (e.g. "1.1"), stage (a number, e.g. 3),
// stageName (e.g. "Try It -- Be the Router").
// ---------------------------------------------------------------------
function handleSaveProgress(body) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_PROGRESS)
  sheet.appendRow([
    new Date(),
    String(body.rollNo || '').trim().toUpperCase(),
    body.unit || '',
    body.stage != null ? body.stage : '',
    body.stageName || '',
  ])
  return jsonResponse({ success: true })
}

// ---------------------------------------------------------------------
// handleSaveQuiz(body) -- appends one row to the QuizResults sheet
// every time a student finishes the Stage 6 quiz. Expected fields on
// `body`: rollNo, unit, score (number correct), total (number of
// questions) -- matching the `score`/`QUIZ.length` values computed in
// Stage6Quiz inside Unit1_1_Redesign.jsx.
// ---------------------------------------------------------------------
function handleSaveQuiz(body) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_QUIZ)
  sheet.appendRow([
    new Date(),
    String(body.rollNo || '').trim().toUpperCase(),
    body.unit || '',
    body.score != null ? body.score : '',
    body.total != null ? body.total : '',
  ])
  return jsonResponse({ success: true })
}

// ---------------------------------------------------------------------
// jsonResponse(obj) -- small shared helper so every handler above
// returns its result in EXACTLY the same shape: a Content-Type of
// application/json containing the JSON-stringified object. Without
// setting the MIME type explicitly, the browser's fetch().json() call
// in Login.jsx (and any future caller) would fail to parse the body.
// ---------------------------------------------------------------------
function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON)
}
