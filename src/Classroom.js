// "Assign in Google Classroom" (per Rich, 2026-11-29: Tier 1 of the Classroom plan).
//
// A teacher posts a link that opens Edusim content straight into a class as an assignment or
// material, through Google Classroom's own share page. It is a PLAIN LINK opened in a new tab:
// Google's share-button script is deliberately not used, because the IT brief promises the apps
// load nothing from Google, and with a plain link Google hears nothing until the teacher clicks.
// Students need no Google sign-in in Edusim; the link they click is the ordinary ?world= /
// ?project= / ?inspect= address, which carries an id, never an address of its own.
//
// Used by the World Database and Model Database panels (main app and HiFi) and by Edusim Stages'
// Project Database. The gallery pages and the generated site pages build the same address in
// PHP / at build time.
export const CLASSROOM_SHARE = 'https://classroom.google.com/share?url=';

export function classroomShareUrl(url) {
  return CLASSROOM_SHARE + encodeURIComponent(url);
}

// An address in the app the page is running, absolute, with `query` (e.g. '?world=12'). Absolute
// because it is pasted into someone else's site.
export function appLink(query, path = '') {
  return new URL(`${path}${query}`, `${window.location.origin}${window.location.pathname}`).href;
}

// An <a> that opens the Classroom share page for `url` in a new tab.
export function classroomLink(url, { text = '🎓 Assign in Google Classroom', className = '', title = 'Post this to a Google Classroom class as an assignment or material' } = {}) {
  const a = document.createElement('a');
  a.href = classroomShareUrl(url);
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.textContent = text;
  a.title = title;
  if (className) a.className = className;
  return a;
}
