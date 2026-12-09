/* =====================================================================
 * config.js  —  THE ONLY FILE YOU EDIT TO REBRAND FOR A NEW SCHOOL
 * ---------------------------------------------------------------------
 * Change the values below. Every page reads from this object.
 * NEVER put secret keys here: this file is public in the browser.
 * ===================================================================== */
const SCHOOL_CONFIG = {
  // ---- Identity ----
  name: "Attendly - School Attendance Management System",
  shortName: "Attendly",
  tagline: "Excellence in Education",
  logo: "assets/images/logo.svg",           // replace with your logo file
  favicon: "assets/images/favicon.svg",

  // ---- Contact ----
  address: "Hyderabad, Telangana, India",
  phone: "+91 98765 43210",
  email: "info@attendly.demo",
  website: "",
  principal: "Dr. A. Sharma",

  // ---- Academic ----
  academicYear: "2026-2027",

  // ---- Branding colors (used as CSS variables) ----
  primaryColor: "#0B1F4B",    // navy
  secondaryColor: "#C9A24B",  // gold accent

  // ---- Defaults (can later be overridden in Settings page) ----
  workingDays: [1, 2, 3, 4, 5],   // 1 = Monday ... 7 = Sunday
  timings: { start: "08:00", end: "15:00" },

  // ---- SEO / deployment ----
  siteUrl: ""

};

// Do not remove: makes the config readable by every page as window.SCHOOL_CONFIG.
window.SCHOOL_CONFIG = SCHOOL_CONFIG;