import { TRACK_CONFIG, SUBFOLDERS } from "./tracks-config.js";

const NAV_STATE_STORAGE_KEY = "kn_last_nav_state_v1";
const DEFAULT_PLAYLIST_FALLBACK = "https://youtube.com/playlist?list=PLYwvZ9pUm1r8&si=c3Oj2-HHSOllOEy2";

function sanitizeExternalUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return DEFAULT_PLAYLIST_FALLBACK;
  const trimmed = rawUrl.trim();
  if (!trimmed) return DEFAULT_PLAYLIST_FALLBACK;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch (_) {}
  return DEFAULT_PLAYLIST_FALLBACK;
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getQuestionCount(questions) {
  try {
    if (typeof questions === "string") {
      const p = JSON.parse(questions);
      return Array.isArray(p) ? p.length : (Array.isArray(p?.questions) ? p.questions.length : 0);
    }
    if (Array.isArray(questions)) return questions.length;
    if (questions && Array.isArray(questions.questions)) return questions.questions.length;
  } catch (_) {}
  return 0;
}

function normalizeMediumLabel(rawMedium) {
  const m = String(rawMedium || "").trim().toLowerCase();
  if (!m || m === "all" || m === "both") return "அனைத்து மொழி வழியும்";
  if (["ta", "tamil", "tm", "தமிழ்", "tamil medium"].includes(m)) return "தமிழ் வழி";
  if (["en", "english", "em", "english medium"].includes(m)) return "English Medium";
  return rawMedium;
}

function getSavedStudentProfile() {
  const keys = ["kn_verified_student_v1", "kn_student_session_v1", "kn_active_student"];
  for (const key of keys) {
    try {
      const raw = localStorage.getItem(key) || sessionStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      const name = parsed?.student_name || parsed?.name || parsed?.full_name || "";
      const roll = parsed?.roll_number || parsed?.rollNo || "";
      const phone = parsed?.phone_number || parsed?.phone || "";
      if (name || roll || phone) {
        return {
          student_name: String(name || "மாணவர்").trim(),
          roll_number: String(roll || "").trim(),
          phone_number: String(phone || "").trim(),
          grade: parsed?.grade ?? "",
          medium: parsed?.medium ?? "",
          target_exam: parsed?.target_exam ?? ""
        };
      }
    } catch (_) {}
  }
  return null;
}

export class KalamnesanNav {
  constructor({ containerId, onStartExam, supabaseClient }) {
    this.container = document.getElementById(containerId);
    this.onStartExam = typeof onStartExam === "function" ? onStartExam : () => {};
    this.supabase = supabaseClient;
    this.state = {
      track: null,
      stream: null,
      competitiveStream: null,
      gradeFilter: null,
      medium: null,
      subject: null,
      bioSubtopic: null,
      socialSubtopic: null,
      subfolder: null
    };
    this.student = getSavedStudentProfile();
    window.__knNavInstance = this;
  }

  saveNavState() {
    try {
      sessionStorage.setItem(NAV_STATE_STORAGE_KEY, JSON.stringify(this.state));
    } catch (_) {}
  }

  restoreSavedNavState() {
    try {
      const raw = sessionStorage.getItem(NAV_STATE_STORAGE_KEY);
      if (!raw) return false;
      const saved = JSON.parse(raw);
      if (!saved || !saved.track || !TRACK_CONFIG[saved.track]) return false;
      this.state = {
        track: saved.track,
        stream: saved.stream || null,
        competitiveStream: saved.competitiveStream || null,
        gradeFilter: saved.gradeFilter || null,
        medium: saved.medium || null,
        subject: saved.subject || null,
        bioSubtopic: saved.bioSubtopic || null,
        socialSubtopic: saved.socialSubtopic || null,
        subfolder: saved.subfolder || null
      };
      if (this.state.subfolder) {
        this.loadTestList();
        return true;
      }
      if (this.state.subject === "social_science" && !this.state.socialSubtopic) {
        this.renderSocialSubtopics();
        return true;
      }
      if ((this.state.subject === "biology" || this.state.subject === "bio") && !this.state.bioSubtopic) {
        this.renderBioSubtopics();
        return true;
      }
      if (this.state.subject) {
        this.renderSubfolders();
        return true;
      }
      if (this.state.medium) {
        this.renderSubjects();
        return true;
      }
      if (this.state.competitiveStream && !this.state.gradeFilter) {
        this.renderCompetitiveGradePicker(this.state.competitiveStream);
        return true;
      }
      this.selectTrack(this.state.track);
      return true;
    } catch (_) {
      return false;
    }
  }

  async syncStudentWithDb() {
    if (!this.student || !this.supabase || !this.supabase.from) return;
    const phone = String(this.student.phone_number || "").trim();
    const roll = String(this.student.roll_number || "").trim();
    const name = String(this.student.student_name || "").trim();
    if (!phone && !roll && !name) return;

    try {
      let rows = [];
      if (phone) {
        const { data } = await this.supabase
          .from("paid_students")
          .select("*")
          .eq("phone_number", phone)
          .limit(1);
        if (Array.isArray(data) && data.length > 0) rows = data;
      }

      if (rows.length === 0 && roll) {
        const { data } = await this.supabase
          .from("paid_students")
          .select("*")
          .ilike("roll_number", roll)
          .limit(1);
        if (Array.isArray(data) && data.length > 0) rows = data;
      }

      if (rows.length === 0 && name && name !== "மாணவர்") {
        const { data } = await this.supabase
          .from("paid_students")
          .select("*")
          .ilike("student_name", `%${name}%`)
          .limit(1);
        if (Array.isArray(data) && data.length > 0) rows = data;
      }

      if (rows.length > 0) {
        const dbRow = rows[0];
        this.student = {
          ...this.student,
          student_name: dbRow.student_name || this.student.student_name,
          roll_number: dbRow.roll_number || this.student.roll_number,
          phone_number: dbRow.phone_number || this.student.phone_number,
          grade: dbRow.grade != null ? String(dbRow.grade) : this.student.grade,
          medium: dbRow.medium || this.student.medium,
          target_exam: dbRow.target_exam || this.student.target_exam
        };
        try {
          localStorage.setItem("kn_verified_student_v1", JSON.stringify(this.student));
        } catch (_) {}
      }
    } catch (_) {}
  }

  async init() {
    if (!this.container) return;
    await this.syncStudentWithDb();

    if (window.location.hash === "#folder" && this.restoreSavedNavState()) {
      await this.loadDemoExams();
      return;
    }
    this.renderHomePage();
    await this.loadDemoExams();
  }

  getAllowedTracks() {
    const allTracks = Object.entries(TRACK_CONFIG);
    if (!this.student) return allTracks;

    const rawGrade = String(this.student.grade ?? "").trim();
    const rawExam = String(this.student.target_exam ?? "").toUpperCase().trim();

    if (rawGrade === "0" || rawExam === "ALL_ACCESS" || rawExam === "FULL") {
      return allTracks;
    }

    const matched = allTracks.filter(([key]) => {
      if (rawExam.includes("NDA")) return key === "nda";
      if (rawGrade === "10" || rawExam.includes("10-A") || rawExam.includes("10-B") || rawExam.includes("10TH") || rawExam.includes("[10")) return key === "10th";
      if (rawGrade === "12" || rawExam.includes("12-A") || rawExam.includes("12-B") || rawExam.includes("12TH") || rawExam.includes("[12")) return key === "12th";
      if (rawGrade === "11" || rawExam.includes("11-A") || rawExam.includes("11-B") || rawExam.includes("11TH") || rawExam.includes("[11")) return key === "11th";
      if (rawGrade === "9" || rawExam.includes("9-A") || rawExam.includes("9-B") || rawExam.includes("9TH") || rawExam.includes("[9")) return key === "9th";
      if (["6", "7", "8"].includes(rawGrade) || rawExam.includes("6-8") || rawExam.includes("MIDDLE") || rawExam.includes("NMMS")) return key === "6_8";
      if (rawExam.includes("PG TRB") || rawExam.includes("PG_TRB")) return key === "pg_trb";
      if (rawExam.includes("UG TRB") || rawExam.includes("UG_TRB")) return key === "ug_trb";
      if (rawExam.includes("TRB")) return key === "ug_trb" || key === "pg_trb";
      if (rawExam.includes("TET")) return key === "tet";
      if (rawExam.includes("TNPSC") || rawExam.includes("GROUP")) return key === "tnpsc";
      return false;
    });

    if (matched.length > 0) return matched;
    if (!rawGrade && !rawExam) return allTracks;
    return [];
  }

  renderStudentDashboardStrip() {
    if (this.student) {
      const gradeText = this.student.grade && String(this.student.grade) !== "0"
        ? `வகுப்பு: ${this.student.grade}`
        : (this.student.target_exam || "அனுமதிக்கப்பட்ட பிரிவு");
      const medText = normalizeMediumLabel(this.student.medium);

      return `
        <section class="bg-gradient-to-r from-indigo-900 to-indigo-950 text-white rounded-3xl p-5 md:p-6 shadow-xl border border-indigo-700/50 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div class="space-y-1.5">
            <div class="inline-flex items-center gap-1.5 bg-amber-400 text-slate-950 text-[11px] font-extrabold px-3 py-0.5 rounded-full">
              <span>🎓</span>
              <span>தனிப்பயன் மாணவர் முகப்பு (Student Space)</span>
            </div>
            <h3 class="text-lg md:text-xl font-extrabold text-amber-300">
              வணக்கம், ${escapeHtml(this.student.student_name)}!
            </h3>
            <p class="text-xs text-indigo-200 font-medium">
              ${this.student.roll_number ? `பதிவு எண்: <span class="text-white font-bold">${escapeHtml(this.student.roll_number)}</span> • ` : ""}
              அனுமதிக்கப்பட்ட பிரிவு: <span class="text-white font-bold">${escapeHtml(gradeText)}</span> • 
              <span>${escapeHtml(medText)}</span>
            </p>
          </div>
          <div class="flex items-center gap-2.5 flex-wrap">
            <button type="button" id="knOpenStudentResultsBtn"
              class="bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold px-4 py-2.5 rounded-xl transition shadow flex items-center gap-1.5 cursor-pointer">
              <span>📊</span> அலகு வாரியான முடிவுகள் (Unit-wise)
            </button>
            <button type="button" id="knResetStudentSessionBtn"
              class="bg-white/10 hover:bg-white/20 text-white text-xs font-semibold px-3 py-2.5 rounded-xl transition cursor-pointer">
              வெளியேறு (Logout)
            </button>
          </div>
        </section>
      `;
    }

    return `
      <section class="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="space-y-1">
          <h3 class="text-base font-extrabold text-slate-900">📊 மாணவர் அலகு வாரியான தேர்வு முடிவுகள்</h3>
          <p class="text-xs text-slate-600">
            மாணவர் பெயர் அல்லது பதிவு எண்ணைப் பயன்படுத்தி வகுப்பு மற்றும் அலகு வாரியான முடிவுகளைக் காணலாம்.
          </p>
        </div>
        <button type="button" id="knOpenStudentResultsBtn"
          class="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition shadow shrink-0 cursor-pointer">
          முடிவுகளைப் பார்
        </button>
      </section>
    `;
  }

  renderHomePage() {
    if (!this.container) return;
    const allowedTracks = this.getAllowedTracks();

    this.container.innerHTML = `
      <div class="kn-nav-wrapper">
        ${this.renderStudentDashboardStrip()}

        <section class="kn-demo-section" id="knDemoSection">
          <div class="kn-section-header">
            <h3>🎯 Free Demo Tests (மாதிரித் தேர்வுகள்)</h3>
            <p>கட்டணமின்றி மாதிரித் தேர்வுகளை எழுதிப் பாருங்கள்</p>
          </div>
          <div class="kn-demo-grid" id="knDemoGrid">
            <div class="kn-loading">மாதிரித் தேர்வுகள் ஏற்றப்படுகின்றன...</div>
          </div>
        </section>

        <section class="kn-tracks-section">
          <div class="kn-section-header flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3>📚 ${this.student ? "உங்களுக்கான தேர்வுப் பிரிவு (Your Course)" : "வகுப்புகள் & தேர்வுகள் (Choose Category)"}</h3>
              <p>${this.student ? "நீங்கள் அனுமதிக்கப்பட்ட பாடத்திட்டம் மட்டும் கீழே கொடுக்கப்பட்டுள்ளது" : "நீங்கள் தேர்வு எழுத வேண்டிய வகுப்பைத் தேர்ந்தெடுக்கவும்"}</p>
            </div>
            ${this.student && allowedTracks.length !== Object.keys(TRACK_CONFIG).length ? `
              <button type="button" id="knShowAllTracksBtn" class="text-xs text-indigo-600 hover:underline font-bold">
                அனைத்துப் பிரிவுகளையும் காட்டு ▾
              </button>
            ` : ""}
          </div>
          <div class="kn-track-grid" id="knTracksGridContainer">
            ${allowedTracks.length > 0 ? allowedTracks.map(([key, item]) => `
              <div class="kn-track-card" data-track="${key}">
                <h4>${item.label_en}</h4>
                <span>${item.label_ta}</span>
                <span class="kn-track-arrow">➔</span>
              </div>
            `).join("") : `
              <div class="kn-empty">உங்கள் அனுமதிக்குரிய பிரிவுகள் எதுவும் ஒதுக்கப்படவில்லை. ஆசிரியரைத் தொடர்பு கொள்ளவும்.</div>
            `}
          </div>
        </section>
      </div>
    `;

    if (typeof window.syncDemoSectionIntoModal === "function") {
      window.syncDemoSectionIntoModal();
    }

    document.getElementById("knOpenStudentResultsBtn")?.addEventListener("click", () => {
      this.openUnitWiseResultsModal();
    });

    document.getElementById("knResetStudentSessionBtn")?.addEventListener("click", () => {
      localStorage.removeItem("kn_verified_student_v1");
      sessionStorage.removeItem("kn_verified_student_v1");
      window.location.reload();
    });

    document.getElementById("knShowAllTracksBtn")?.addEventListener("click", () => {
      const grid = document.getElementById("knTracksGridContainer");
      if (!grid) return;
      grid.innerHTML = Object.entries(TRACK_CONFIG).map(([key, item]) => `
        <div class="kn-track-card" data-track="${key}">
          <h4>${item.label_en}</h4>
          <span>${item.label_ta}</span>
          <span class="kn-track-arrow">➔</span>
        </div>
      `).join("");
      grid.querySelectorAll(".kn-track-card").forEach((card) => {
        card.addEventListener("click", () => this.selectTrack(card.dataset.track));
      });
    });

    this.container.querySelectorAll(".kn-track-card").forEach((card) => {
      card.addEventListener("click", () => this.selectTrack(card.dataset.track));
    });
  }

  selectCompetitiveStream(compKey) {
    const normalized = String(compKey || "").toLowerCase();
    if (!["neet", "jee"].includes(normalized)) return;

    this.state.competitiveStream = normalized;
    this.state.stream = normalized;
    this.state.track = "12th";
    this.state.gradeFilter = null;
    this.state.medium = null;
    this.state.subject = null;
    this.state.bioSubtopic = null;
    this.state.socialSubtopic = null;
    this.state.subfolder = null;
    this.saveNavState();
    this.renderCompetitiveGradePicker(normalized);
  }

  renderCompetitiveGradePicker(compKey) {
    if (!this.container) return;
    const isNeet = compKey === "neet";
    const titleEn = isNeet ? "NEET Physics & Science" : "JEE Physics & Maths";
    const titleTa = isNeet ? "நீட் (NEET) — வகுப்பைத் தேர்ந்தெடுக்கவும்" : "ஜே.இ.இ (JEE) — வகுப்பைத் தேர்ந்தெடுக்கவும்";

    this.container.innerHTML = `
      <div class="kn-nav-wrapper">
        <button type="button" class="kn-back-btn" id="knBackCompHome">← முகப்பு</button>
        <div>
          <h3>${titleTa}</h3>
          <p class="text-xs text-slate-500 mt-0.5">${titleEn} • State Board கலக்காமல் 11th &amp; 12th தனித்தனியாக</p>
        </div>
        <div class="kn-track-grid">
          <div class="kn-track-card" data-grade="11">
            <h4>11th Standard (${compKey.toUpperCase()})</h4>
            <span>11-ஆம் வகுப்பு ${compKey.toUpperCase()} தேர்வுகள்</span>
            <span class="kn-track-arrow">➔</span>
          </div>
          <div class="kn-track-card" data-grade="12">
            <h4>12th Standard (${compKey.toUpperCase()})</h4>
            <span>12-ஆம் வகுப்பு ${compKey.toUpperCase()} தேர்வுகள்</span>
            <span class="kn-track-arrow">➔</span>
          </div>
          <div class="kn-track-card" data-grade="ALL">
            <h4>All Classes (${compKey.toUpperCase()})</h4>
            <span>11th &amp; 12th அனைத்து ${compKey.toUpperCase()} தேர்வுகள்</span>
            <span class="kn-track-arrow">➔</span>
          </div>
        </div>
      </div>
    `;

    document.getElementById("knBackCompHome").onclick = () => {
      this.state.competitiveStream = null;
      this.state.gradeFilter = null;
      this.state.stream = null;
      this.saveNavState();
      this.renderHomePage();
      this.loadDemoExams();
    };

    this.container.querySelectorAll(".kn-track-card").forEach((card) => {
      card.addEventListener("click", () => {
        const g = card.dataset.grade;
        this.state.gradeFilter = g;
        this.state.track = g === "11" ? "11th" : "12th";
        this.saveNavState();
        this.renderMediumPicker(["ta", "en"]);
      });
    });
  }

  async fetchStudentResultsData(query) {
    if (!this.supabase || !this.supabase.from) return [];
    const clean = String(query || "").trim();

    try {
      let q = this.supabase
        .from("exam_submissions")
        .select(`
          id,
          exam_id,
          student_name,
          roll_number,
          phone_number,
          grade,
          total_questions,
          correct_count,
          wrong_count,
          unattended_count,
          total_marks_obtained,
          maximum_marks,
          percentage,
          submitted_at,
          exams (
            title,
            exam_title,
            chapter_name,
            sub_category,
            grade
          )
        `);

      if (clean) {
        q = q.or(`student_name.ilike.%${clean}%,roll_number.ilike.%${clean}%,phone_number.ilike.%${clean}%`);
      }

      const { data, error } = await q.order("submitted_at", { ascending: false }).limit(60);
      if (!error && Array.isArray(data) && data.length > 0) {
        return data;
      }
    } catch (_) {}

    try {
      let qFallback = this.supabase
        .from("exam_submissions")
        .select("*");
      if (clean) {
        qFallback = qFallback.or(`student_name.ilike.%${clean}%,roll_number.ilike.%${clean}%,phone_number.ilike.%${clean}%`);
      }
      const { data, error } = await qFallback.order("submitted_at", { ascending: false }).limit(60);
      if (!error && Array.isArray(data) && data.length > 0) {
        return data;
      }
    } catch (_) {}

    return [];
  }

  openUnitWiseResultsModal() {
    const defaultSearch = this.student?.roll_number || (this.student?.student_name && this.student.student_name !== "மாணவர்" ? this.student.student_name : "");

    const modal = document.createElement("div");
    modal.className = "kn-modal-overlay";
    modal.innerHTML = `
      <div class="kn-modal-box max-w-3xl w-full">
        <div class="kn-modal-header">
          <h4>📊 மாணவர் & அலகு வாரியான தேர்வு முடிவுகள் (Unit-wise Results)</h4>
          <button type="button" class="kn-modal-close">✖</button>
        </div>
        <div class="p-5 space-y-4 max-h-[82vh] overflow-y-auto">
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div class="sm:col-span-2 flex gap-2">
              <input id="knResultSearchInput" type="text" value="${escapeHtml(defaultSearch)}"
                placeholder="மாணவர் பெயர் / Roll No / Phone உள்ளிடவும்..."
                class="flex-1 border border-slate-300 rounded-xl px-3.5 py-2 text-xs md:text-sm focus:outline-none focus:border-indigo-600" />
              <button type="button" id="knResultSearchBtn"
                class="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2 rounded-xl cursor-pointer">
                தேடு
              </button>
            </div>
            <div>
              <select id="knClassFilterSelect" class="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-600 bg-white">
                <option value="ALL">அனைத்து வகுப்புகளும் (All Classes)</option>
                <option value="12">Class 12</option>
                <option value="11">Class 11</option>
                <option value="10">Class 10</option>
                <option value="9">Class 9</option>
                <option value="6-8">Class 6–8</option>
                <option value="TRB">UG / PG TRB</option>
                <option value="TNPSC">TNPSC / TET</option>
              </select>
            </div>
          </div>

          <div id="knResultsDynamicContainer" class="text-sm text-slate-600 pt-2">
            பெயர் அல்லது பதிவு எண்ணைக் கொடுத்து "தேடு" பொத்தானை அழுத்தவும்.
          </div>
        </div>
      </div>
    `;

    const closeModal = () => modal.remove();
    modal.querySelector(".kn-modal-close").onclick = closeModal;
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });

    const searchInput = modal.querySelector("#knResultSearchInput");
    const searchBtn = modal.querySelector("#knResultSearchBtn");
    const classFilter = modal.querySelector("#knClassFilterSelect");
    const container = modal.querySelector("#knResultsDynamicContainer");

    let loadedRows = [];

    const renderGroupedResults = () => {
      const selectedGrade = classFilter.value;
      let filtered = loadedRows;

      if (selectedGrade !== "ALL") {
        filtered = filtered.filter((r) => {
          const rowGrade = String(r.grade || r.exams?.grade || "");
          const title = String(r.exams?.exam_title || r.exams?.title || r.exam_title || r.title || "").toUpperCase();
          if (selectedGrade === "TRB") return title.includes("TRB") || rowGrade.includes("TRB");
          if (selectedGrade === "TNPSC") return title.includes("TNPSC") || title.includes("TET");
          if (selectedGrade === "6-8") return ["6", "7", "8"].includes(rowGrade) || title.includes("6-8");
          return rowGrade === selectedGrade || title.includes(selectedGrade + "TH") || title.includes("CLASS " + selectedGrade);
        });
      }

      if (!filtered.length) {
        container.innerHTML = `<div class="kn-empty text-center py-6">தேர்வு முடிவுகள் எதுவும் கிடைக்கவில்லை.</div>`;
        return;
      }

      const unitGroups = {};
      filtered.forEach((r) => {
        let unitName = r.exams?.chapter_name || r.exams?.sub_category || r.chapter_name || r.unit_name || "";
        if (!unitName) {
          const title = String(r.exams?.exam_title || r.exams?.title || r.exam_title || r.title || "");
          const match = title.match(/அலகு\s*\d+|UNIT\s*\d+|CHAPTER\s*\d+/i);
          unitName = match ? match[0].toUpperCase() : "பொது / அலகு வாரியான தேர்வுகள்";
        }
        if (!unitGroups[unitName]) unitGroups[unitName] = [];
        unitGroups[unitName].push(r);
      });

      let html = `<div class="space-y-4">`;
      for (const [unit, rows] of Object.entries(unitGroups)) {
        html += `
          <div class="border border-slate-200 rounded-2xl bg-slate-50 p-3.5 space-y-2.5">
            <div class="flex items-center justify-between border-b border-slate-200 pb-2">
              <span class="font-extrabold text-xs text-indigo-900 flex items-center gap-1.5">
                <span>📖</span> ${escapeHtml(unit)}
              </span>
              <span class="text-[11px] font-bold bg-white text-slate-600 px-2 py-0.5 rounded-full border border-slate-200">
                ${rows.length} தேர்வுகள்
              </span>
            </div>
            <div class="grid grid-cols-1 gap-2">
              ${rows.map((r) => {
                const sName = r.student_name || r.name || "மாணவர்";
                const examTitle = r.exams?.exam_title || r.exams?.title || r.exam_title || r.title || "தேர்வு";
                const score = r.total_marks_obtained ?? r.correct_count ?? 0;
                const total = r.maximum_marks ?? r.total_questions ?? 0;
                const pct = r.percentage != null && r.percentage !== ""
                  ? Math.round(Number(r.percentage))
                  : (Number(total) > 0 ? Math.round((Number(score) / Number(total)) * 100) : null);
                const rawDate = r.submitted_at || r.created_at;
                const dateStr = rawDate ? new Date(rawDate).toLocaleDateString("ta-IN") : "";

                return `
                  <div class="bg-white border border-slate-200/80 rounded-xl p-3 flex items-center justify-between gap-3 shadow-xs">
                    <div class="space-y-0.5">
                      <div class="font-bold text-slate-900 text-xs md:text-sm">${escapeHtml(examTitle)}</div>
                      <div class="text-[11px] text-slate-500 font-medium">
                        ${escapeHtml(sName)} ${r.roll_number ? `(${escapeHtml(r.roll_number)})` : ""} ${dateStr ? `• ${escapeHtml(dateStr)}` : ""}
                      </div>
                      ${r.correct_count != null ? `
                        <div class="text-[10px] text-slate-400">
                          சரி: ${escapeHtml(r.correct_count)} • தவறு: ${escapeHtml(r.wrong_count ?? 0)} • விடுபட்டவை: ${escapeHtml(r.unattended_count ?? 0)}
                        </div>
                      ` : ""}
                    </div>
                    <div class="text-right shrink-0">
                      <span class="inline-block bg-indigo-50 border border-indigo-200 text-indigo-900 font-extrabold text-xs px-2.5 py-1 rounded-lg">
                        ${escapeHtml(score)}${Number(total) > 0 ? ` / ${escapeHtml(total)}` : ""}
                      </span>
                      ${pct !== null ? `
                        <div class="text-[10px] font-bold ${pct >= 60 ? "text-emerald-600" : "text-amber-600"} mt-0.5">
                          ${pct}%
                        </div>
                      ` : ""}
                    </div>
                  </div>
                `;
              }).join("")}
            </div>
          </div>
        `;
      }
      html += `</div>`;
      container.innerHTML = html;
    };

    const doSearch = async () => {
      const q = searchInput.value.trim();
      container.innerHTML = `<div class="kn-loading py-6 text-center">தேர்வு முடிவுகள் அலகு வாரியாகத் தொகுக்கப்படுகின்றன...</div>`;
      loadedRows = await this.fetchStudentResultsData(q);
      renderGroupedResults();
    };

    searchBtn.addEventListener("click", doSearch);
    classFilter.addEventListener("change", renderGroupedResults);
    searchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") doSearch();
    });

    document.body.appendChild(modal);
    if (defaultSearch) doSearch();
  }

  async loadDemoExams() {
    const demoGrid = document.getElementById("knDemoGrid");
    if (!demoGrid) return;

    if (!this.supabase) {
      demoGrid.innerHTML = `<div class="kn-empty">தற்போது மாதிரித் தேர்வுகள் இல்லை.</div>`;
      return;
    }

    try {
      if (typeof this.supabase.rpc === "function") {
        const { data, error } = await this.supabase.rpc("get_demo_exams");
        if (!error && Array.isArray(data) && data.length > 0) {
          this.renderDemoCards(demoGrid, data);
          return;
        }
      }

      if (this.supabase.from) {
        const { data: rows } = await this.supabase
          .from("exams")
          .select("id, title, exam_title, duration_minutes, pre_test_video_url, questions")
          .eq("is_demo", true);
        if (Array.isArray(rows) && rows.length > 0) {
          const mapped = rows.map((r) => ({
            ...r,
            question_count: getQuestionCount(r.questions)
          }));
          this.renderDemoCards(demoGrid, mapped);
          return;
        }
      }

      demoGrid.innerHTML = `<div class="kn-empty">தற்போது மாதிரித் தேர்வுகள் இல்லை.</div>`;
    } catch (_) {
      demoGrid.innerHTML = `<div class="kn-empty">மாதிரித் தேர்வுகளை ஏற்ற முடியவில்லை.</div>`;
    }
  }

  renderDemoCards(demoGrid, list) {
    demoGrid.innerHTML = list.map((exam) => `
      <div class="kn-demo-card">
        <div class="kn-badge">Demo</div>
        <h4>${exam.title || exam.exam_title || "Demo Test"}</h4>
        <p>Questions: ${exam.question_count ?? 0} | Duration: ${exam.duration_minutes ?? 15} mins</p>
        <div class="kn-demo-actions">
          ${exam.pre_test_video_url ? `
            <button type="button" class="kn-btn-video" data-video="${encodeURIComponent(exam.pre_test_video_url)}">▶ Video</button>
          ` : ""}
          <button type="button" class="kn-btn-start-demo" data-exam-id="${encodeURIComponent(exam.id)}">Take Demo</button>
        </div>
      </div>
    `).join("");

    if (typeof window.syncDemoSectionIntoModal === "function") {
      window.syncDemoSectionIntoModal();
    }

    demoGrid.querySelectorAll(".kn-btn-video").forEach((b) => {
      b.addEventListener("click", () => this.showVideoModal(decodeURIComponent(b.dataset.video || "")));
    });
    demoGrid.querySelectorAll(".kn-btn-start-demo").forEach((b) => {
      b.addEventListener("click", () => {
        this.saveNavState();
        this.onStartExam(decodeURIComponent(b.dataset.examId || ""), { isDemo: true });
      });
    });
  }

  selectTrack(trackId) {
    const cfg = TRACK_CONFIG[trackId];
    if (!cfg) return;

    this.state.track = trackId;
    this.state.stream = null;
    this.state.competitiveStream = null;
    this.state.gradeFilter = null;
    this.state.medium = null;
    this.state.subject = null;
    this.state.bioSubtopic = null;
    this.state.socialSubtopic = null;
    this.state.subfolder = null;
    this.saveNavState();

    if (Array.isArray(cfg.streams) && cfg.streams.length > 1) {
      this.renderStreamPicker(cfg);
    } else if (Array.isArray(cfg.streams) && cfg.streams.length === 1) {
      this.selectStream(cfg.streams[0].id);
    } else if (cfg.allowed_mediums.length === 1 && cfg.allowed_mediums[0] === "en") {
      this.state.medium = "en";
      this.saveNavState();
      this.renderSubjects();
    } else {
      this.renderMediumPicker(["ta", "en"]);
    }
  }

  renderStreamPicker(cfg) {
    if (!this.container) return;
    this.container.innerHTML = `
      <div class="kn-nav-wrapper">
        <button type="button" class="kn-back-btn" id="knBackTrack">← Back</button>
        <h3>பாடத்திட்டம் / பிரிவைத் தேர்ந்தெடுக்கவும் (Select Board / Stream)</h3>
        <div class="kn-track-grid">
          ${cfg.streams.map((st) => `
            <div class="kn-track-card" data-stream="${st.id}">
              <h4>${st.label_en}</h4>
              <span>${st.label_ta}</span>
              <span class="kn-track-arrow">➔</span>
            </div>
          `).join("")}
        </div>
      </div>
    `;
    document.getElementById("knBackTrack").onclick = () => {
      this.renderHomePage();
      this.loadDemoExams();
    };
    this.container.querySelectorAll(".kn-track-card").forEach((c) => {
      c.addEventListener("click", () => this.selectStream(c.dataset.stream));
    });
  }

  selectStream(streamId) {
    const cfg = TRACK_CONFIG[this.state.track];
    if (!cfg) return;
    this.state.stream = streamId;
    if (streamId === "neet" || streamId === "jee") {
      this.state.competitiveStream = streamId;
      this.state.gradeFilter = this.state.track === "11th" ? "11" : "12";
    } else {
      this.state.competitiveStream = null;
      this.state.gradeFilter = null;
    }
    this.saveNavState();

    const streamObj = (cfg.streams || []).find((s) => s.id === streamId);
    const allowed = (streamObj && Array.isArray(streamObj.mediums))
      ? streamObj.mediums
      : cfg.allowed_mediums;

    if (allowed.length === 1 && allowed[0] === "en") {
      this.state.medium = "en";
      this.saveNavState();
      this.renderSubjects();
    } else {
      this.renderMediumPicker(allowed);
    }
  }

  renderMediumPicker(allowedMediums = ["ta", "en"]) {
    if (!this.container) return;
    const allowTa = allowedMediums.includes("ta");
    const allowEn = allowedMediums.includes("en");
    const compBadge = this.state.competitiveStream
      ? ` • ${this.state.competitiveStream.toUpperCase()} (${this.state.gradeFilter === "ALL" ? "11th & 12th" : `Class ${this.state.gradeFilter}`})`
      : "";

    this.container.innerHTML = `
      <div class="kn-nav-wrapper">
        <button type="button" class="kn-back-btn" id="knBackMedParent">← Back</button>
        <h3>தேர்வு மொழியைத் தேர்ந்தெடுக்கவும் (Select Medium)${escapeHtml(compBadge)}</h3>
        <div class="kn-medium-grid">
          ${allowTa ? `<div class="kn-med-card" data-med="ta"><h4>தமிழ் வழி (Tamil Medium)</h4></div>` : ""}
          ${allowEn ? `<div class="kn-med-card" data-med="en"><h4>English Medium</h4></div>` : ""}
        </div>
      </div>
    `;
    document.getElementById("knBackMedParent").onclick = () => {
      if (this.state.competitiveStream && this.state.gradeFilter) {
        this.renderCompetitiveGradePicker(this.state.competitiveStream);
        return;
      }
      const cfg = TRACK_CONFIG[this.state.track];
      if (cfg && Array.isArray(cfg.streams) && cfg.streams.length > 1) {
        this.renderStreamPicker(cfg);
      } else {
        this.renderHomePage();
        this.loadDemoExams();
      }
    };
    this.container.querySelectorAll(".kn-med-card").forEach((c) => {
      c.addEventListener("click", () => {
        this.state.medium = c.dataset.med;
        this.saveNavState();
        this.renderSubjects();
      });
    });
  }

  renderSubjects() {
    if (!this.container) return;
    const cfg = TRACK_CONFIG[this.state.track];
    if (!cfg) return;

    this.container.innerHTML = `
      <div class="kn-nav-wrapper">
        <button type="button" class="kn-back-btn" id="knBackSubParent">← Back</button>
        <h3>பாடத்தைத் தேர்ந்தெடுக்கவும் (Choose Subject)</h3>
        <div class="kn-track-grid">
          ${cfg.subjects.map((s) => `
            <div class="kn-subject-card" data-sub="${s.id}">
              <h4>${this.state.medium === "ta" ? s.label_ta : s.label_en}</h4>
            </div>
          `).join("")}
        </div>
      </div>
    `;
    document.getElementById("knBackSubParent").onclick = () => {
      const streamObj = (cfg.streams || []).find((s) => s.id === this.state.stream);
      const allowed = (streamObj && Array.isArray(streamObj.mediums)) ? streamObj.mediums : cfg.allowed_mediums;
      if (allowed.length === 1 && allowed[0] === "en") {
        if (this.state.competitiveStream) {
          this.renderCompetitiveGradePicker(this.state.competitiveStream);
        } else if (Array.isArray(cfg.streams) && cfg.streams.length > 1) {
          this.renderStreamPicker(cfg);
        } else {
          this.renderHomePage();
          this.loadDemoExams();
        }
      } else {
        this.renderMediumPicker(allowed);
      }
    };
    this.container.querySelectorAll(".kn-subject-card").forEach((c) => {
      c.addEventListener("click", () => {
        this.state.subject = c.dataset.sub;
        this.state.bioSubtopic = null;
        this.state.socialSubtopic = null;
        this.state.subfolder = null;
        this.saveNavState();
        if (this.state.subject === "social_science") {
          this.renderSocialSubtopics();
        } else if (this.state.subject === "biology" || this.state.subject === "bio") {
          this.renderBioSubtopics();
        } else {
          this.renderSubfolders();
        }
      });
    });
  }

  renderBioSubtopics() {
    if (!this.container) return;
    const cfg = TRACK_CONFIG[this.state.track];
    const bioObj = (cfg?.subjects || []).find((s) => s.id === "biology" || s.id === "bio");
    const subtopics = Array.isArray(bioObj?.bio_subtopics) && bioObj.bio_subtopics.length > 0
      ? bioObj.bio_subtopics
      : [
          { id: "bio_zoology", label_en: "Bio-Zoology", label_ta: "உயிரி-விலங்கியல் (Bio-Zoology)" },
          { id: "bio_botany", label_en: "Bio-Botany", label_ta: "உயிரி-தாவரவியல் (Bio-Botany)" }
        ];

    this.container.innerHTML = `
      <div class="kn-nav-wrapper">
        <button type="button" class="kn-back-btn" id="knBackBioParent">← Back</button>
        <h3>உயிரியல் பிரிவைத் தேர்ந்தெடுக்கவும் (Bio-Zoology & Bio-Botany)</h3>
        <div class="kn-track-grid">
          ${subtopics.map((st) => `
            <div class="kn-subject-card" data-bio-sub="${st.id}">
              <h4>${this.state.medium === "ta" ? st.label_ta : st.label_en}</h4>
              <span class="text-xs text-slate-500 mt-1 block">${this.state.medium === "ta" ? st.label_en : st.label_ta}</span>
            </div>
          `).join("")}
        </div>
      </div>
    `;

    document.getElementById("knBackBioParent").onclick = () => {
      this.state.subject = null;
      this.state.bioSubtopic = null;
      this.saveNavState();
      this.renderSubjects();
    };

    this.container.querySelectorAll(".kn-subject-card").forEach((c) => {
      c.addEventListener("click", () => {
        this.state.bioSubtopic = c.dataset.bioSub;
        this.state.subfolder = null;
        this.saveNavState();
        this.renderSubfolders();
      });
    });
  }

  renderSocialSubtopics() {
    if (!this.container) return;
    const cfg = TRACK_CONFIG[this.state.track];
    const socialObj = (cfg?.subjects || []).find((s) => s.id === "social_science");
    const subtopics = Array.isArray(socialObj?.social_subtopics) ? socialObj.social_subtopics : [];

    this.container.innerHTML = `
      <div class="kn-nav-wrapper">
        <button type="button" class="kn-back-btn" id="knBackSocialParent">← Back</button>
        <h3>சமூக அறிவியல் பிரிவைத் தேர்ந்தெடுக்கவும் (Social Science)</h3>
        <div class="kn-track-grid">
          ${subtopics.map((st) => `
            <div class="kn-subject-card" data-social-sub="${st.id}">
              <h4>${this.state.medium === "ta" ? st.label_ta : st.label_en}</h4>
              <span class="text-xs text-slate-500 mt-1 block">${this.state.medium === "ta" ? st.label_en : st.label_ta}</span>
            </div>
          `).join("")}
        </div>
      </div>
    `;

    document.getElementById("knBackSocialParent").onclick = () => {
      this.state.subject = null;
      this.state.socialSubtopic = null;
      this.saveNavState();
      this.renderSubjects();
    };

    this.container.querySelectorAll(".kn-subject-card").forEach((c) => {
      c.addEventListener("click", () => {
        this.state.socialSubtopic = c.dataset.socialSub;
        this.state.subfolder = null;
        this.saveNavState();
        this.renderSubfolders();
      });
    });
  }

  isMapAllowedForCurrentSelection() {
    if (this.state.subject !== "social_science") return false;
    const cfg = TRACK_CONFIG[this.state.track];
    const socialObj = (cfg?.subjects || []).find((s) => s.id === "social_science");
    const subtopicObj = (socialObj?.social_subtopics || []).find((st) => st.id === this.state.socialSubtopic);
    return !!(subtopicObj && subtopicObj.map_enabled);
  }

  renderSubfolders() {
    if (!this.container) return;
    this.state.subfolder = null;
    this.saveNavState();

    const mapAllowed = this.isMapAllowedForCurrentSelection();
    const visibleFolders = SUBFOLDERS.filter((f) => f.id !== "map" || mapAllowed);

    this.container.innerHTML = `
      <div class="kn-nav-wrapper">
        <button type="button" class="kn-back-btn" id="knBackFolderParent">← Back</button>
        <h3>பிரிவைத் தேர்ந்தெடுக்கவும் (Select Test Folder)</h3>
        <div class="kn-folder-grid">
          ${visibleFolders.map((f) => `
            <div class="kn-subfolder-card" data-folder="${f.id}">
              <span class="kn-f-icon">${f.icon}</span>
              <h4>${this.state.medium === "ta" ? f.label_ta : f.label_en}</h4>
            </div>
          `).join("")}
        </div>
      </div>
    `;
    document.getElementById("knBackFolderParent").onclick = () => {
      if (this.state.subject === "social_science") {
        this.state.socialSubtopic = null;
        this.saveNavState();
        this.renderSocialSubtopics();
      } else if (this.state.subject === "biology" || this.state.subject === "bio") {
        this.state.bioSubtopic = null;
        this.saveNavState();
        this.renderBioSubtopics();
      } else {
        this.renderSubjects();
      }
    };
    this.container.querySelectorAll(".kn-subfolder-card").forEach((c) => {
      c.addEventListener("click", () => {
        this.state.subfolder = c.dataset.folder;
        this.saveNavState();
        this.loadTestList();
      });
    });
  }

  matchesSelectedSubject(examRow) {
    const subKey = String(this.state.subject || "").toLowerCase().trim();
    if (!subKey) return true;

    const titleUpper = String(examRow.exam_title || examRow.title || "").toUpperCase();
    const isSocial = titleUpper.includes("SOCIAL") || titleUpper.includes("சமூக") || titleUpper.includes("HISTORY") || titleUpper.includes("வரலாறு") || titleUpper.includes("GEOGRAPHY") || titleUpper.includes("புவியியல்") || titleUpper.includes("CIVICS") || titleUpper.includes("குடிமையியல்") || titleUpper.includes("POLITY") || titleUpper.includes("ECONOMICS") || titleUpper.includes("பொருளாதாரம்");
    const isMath = titleUpper.includes("MATH") || titleUpper.includes("கணிதம்") || titleUpper.includes("APTITUDE");
    const isTamilOrEng = titleUpper.includes("TAMIL") || titleUpper.includes("தமிழ்") || titleUpper.includes("ENGLISH");
    const isChildDev = titleUpper.includes("PEDAGOGY") || titleUpper.includes("PSYCHO") || titleUpper.includes("உளவியல்");
    const isScienceOrPhy =
      titleUpper.includes("SCIENCE") ||
      titleUpper.includes("அறிவியல்") ||
      titleUpper.includes("(PHY)") ||
      titleUpper.includes("(CHE)") ||
      titleUpper.includes("(BIO)") ||
      titleUpper.includes("PHYSICS") ||
      titleUpper.includes("CHEMISTRY") ||
      titleUpper.includes("BIOLOGY");
    const isChe = titleUpper.includes("(CHE)") || titleUpper.includes("CHEM") || titleUpper.includes("வேதியியல்");
    const isZoo = titleUpper.includes("ZOO") || titleUpper.includes("விலங்கியல்");
    const isBot = titleUpper.includes("BOT") || titleUpper.includes("தாவரவியல்");
    const isBio = titleUpper.includes("(BIO)") || titleUpper.includes("BIO") || titleUpper.includes("உயிரியல்") || isZoo || isBot;

    if (subKey.includes("social")) {
      if (!isSocial) return false;
      const stKey = String(this.state.socialSubtopic || "").toLowerCase().trim();
      if (!stKey) return true;
      if (stKey === "history") return titleUpper.includes("HISTORY") || titleUpper.includes("வரலாறு");
      if (stKey === "geography") return titleUpper.includes("GEOGRAPHY") || titleUpper.includes("புவியியல்");
      if (stKey === "civics") return titleUpper.includes("CIVICS") || titleUpper.includes("குடிமையியல்") || titleUpper.includes("POLITY");
      if (stKey === "economics") return titleUpper.includes("ECONOMICS") || titleUpper.includes("பொருளாதாரம்");
      return true;
    }
    if (subKey === "general_studies") {
      return isSocial || isScienceOrPhy || titleUpper.includes("GK") || titleUpper.includes("CURRENT") || titleUpper.includes("DEFENCE");
    }
    if (subKey.includes("tamil") || subKey.includes("english")) return isTamilOrEng;
    if (subKey.includes("child")) return isChildDev;
    if (subKey.includes("math")) return isMath && !isScienceOrPhy && !isSocial;
    if (subKey.includes("chem")) return isChe && !isMath;
    if (subKey.includes("bio")) {
      if (!isBio || isMath) return false;
      const bioKey = String(this.state.bioSubtopic || "").toLowerCase().trim();
      if (bioKey === "bio_zoology") return isZoo || (!isBot && !titleUpper.includes("BOTANY"));
      if (bioKey === "bio_botany") return isBot || (!isZoo && !titleUpper.includes("ZOOLOGY"));
      return true;
    }
    if (subKey.includes("sci") || subKey.includes("phy")) {
      if (isMath && !isScienceOrPhy) return false;
      if (isSocial && !isScienceOrPhy) return false;
      return isScienceOrPhy || (!isChe && !isBio);
    }
    return true;
  }

  filterExamsByStreamAndGrade(rows) {
    const gradeMap = { "6_8": 7, "9th": 9, "10th": 10, "11th": 11, "12th": 12 };
    const isTrbTrack = this.state.track === "ug_trb" || this.state.track === "pg_trb";
    const medUpper = this.state.medium === "en" ? "ENGLISH" : "TAMIL";
    const subfolderKey = this.state.subfolder || "unit_wise";
    const activeStream = this.state.competitiveStream || this.state.stream || "";

    return (rows || [])
      .filter((e) => e.is_published !== false)
      .filter((e) => {
        const rowGrade = parseInt(e.grade) || 0;
        const rowType = String(e.exam_type || "BOARD").toUpperCase();
        const titleText = String(e.exam_title || e.title || "").toUpperCase();

        if (activeStream === "neet") {
          const isNeetRow = rowType.includes("NEET") || titleText.includes("NEET");
          if (!isNeetRow) return false;
          if (this.state.gradeFilter && this.state.gradeFilter !== "ALL") {
            const targetG = parseInt(this.state.gradeFilter, 10);
            if (rowGrade !== targetG) return false;
          }
        } else if (activeStream === "jee") {
          const isJeeRow = rowType.includes("JEE") || titleText.includes("JEE");
          if (!isJeeRow) return false;
          if (this.state.gradeFilter && this.state.gradeFilter !== "ALL") {
            const targetG = parseInt(this.state.gradeFilter, 10);
            if (rowGrade !== targetG) return false;
          }
        } else if (activeStream === "tn_board") {
          if (!rowType.includes("BOARD") && !rowType.includes("STATE")) return false;
          const gradeNum = gradeMap[this.state.track] || null;
          if (gradeNum && rowGrade !== gradeNum) return false;
        } else if (this.state.track === "nda") {
          if (!titleText.includes("NDA") && !rowType.includes("NDA")) return false;
          if (this.state.stream === "nda_maths_series" && this.state.subject !== "maths") return false;
        } else if (this.state.track === "tet") {
          if (!titleText.includes("TET") && !rowType.includes("TET")) return false;
        } else if (this.state.track === "tnpsc") {
          if (!titleText.includes("TNPSC") && !titleText.includes("GROUP") && !rowType.includes("TNPSC")) return false;
        } else if (this.state.track === "6_8") {
          if (![6, 7, 8].includes(rowGrade) && !titleText.includes("6-8") && !titleText.includes("NMMS")) return false;
        } else if (isTrbTrack) {
          if ([6, 7, 8, 9, 10, 11, 12].includes(rowGrade)) return false;
          const trbTag = this.state.track === "pg_trb" ? "PG TRB" : "UG TRB";
          const hasTrbLabel = titleText.includes("TRB") || rowType.includes("TRB");
          if (hasTrbLabel && !titleText.includes(trbTag) && !rowType.includes(trbTag.replace(" ", "_"))) return false;
        } else {
          const gradeNum = gradeMap[this.state.track] || null;
          if (gradeNum && rowGrade !== gradeNum) return false;
        }

        const rowMed = String(e.medium || "TAMIL").toUpperCase();
        if (this.state.medium && rowMed !== medUpper && rowMed !== "ALL" && rowMed !== "BOTH") return false;

        if (!this.matchesSelectedSubject(e)) return false;

        const rawSub = String(e.sub_category || e.chapter_name || "").toUpperCase();

        if (subfolderKey === "map") return rawSub.includes("MAP") || titleText.includes("MAP") || titleText.includes("வரைபடம்");
        if (subfolderKey === "pyq") return rawSub.includes("PYQ") || titleText.includes("PYQ");
        if (subfolderKey === "created") return rawSub.includes("CREAT") || rawSub.includes("INTERNAL") || titleText.includes("CREAT") || titleText.includes("உள்");
        if (subfolderKey === "revision") return rawSub.includes("COMBO") || rawSub.includes("MODEL") || titleText.includes("COMBO") || titleText.includes("மாதிரி");
        return !rawSub.includes("PYQ") && !rawSub.includes("CREAT") && !rawSub.includes("COMBO") && !rawSub.includes("MODEL") && !rawSub.includes("MAP");
      })
      .map((r) => ({
        ...r,
        question_count: r.question_count ?? getQuestionCount(r.questions)
      }));
  }

  async fetchLegacyMatchingExams() {
    if (!this.supabase || !this.supabase.from) return [];
    try {
      const { data, error } = await this.supabase
        .from("exams")
        .select("*")
        .order("created_at", { ascending: false });

      if (error || !Array.isArray(data)) return [];
      return this.filterExamsByStreamAndGrade(data);
    } catch (_) {
      return [];
    }
  }

  async loadTestList() {
    if (!this.container) return;
    this.saveNavState();
    const gradeLabel = this.state.competitiveStream
      ? (this.state.gradeFilter === "ALL" ? "11th & 12th" : `Class ${this.state.gradeFilter}`)
      : this.state.track;
    const folderLabel = [this.state.competitiveStream?.toUpperCase(), gradeLabel, this.state.subject, this.state.bioSubtopic, this.state.socialSubtopic, this.state.subfolder].filter(Boolean).join(" / ");

    this.container.innerHTML = `
      <div class="kn-nav-wrapper">
        <button type="button" class="kn-back-btn" id="knBackTestList">← Back</button>
        <div>
          <h3>தேர்வுகள் பட்டியல் (Available Tests)</h3>
          <p class="text-xs text-slate-500 mt-0.5">📂 ${escapeHtml(folderLabel || "All Tests")}</p>
        </div>
        <div id="knTestListContainer" class="kn-test-grid">
          <div class="kn-loading">தேர்வுகள் ஏற்றப்படுகின்றன...</div>
        </div>
      </div>
    `;
    document.getElementById("knBackTestList").onclick = () => this.renderSubfolders();

    const container = document.getElementById("knTestListContainer");
    if (!container) return;

    let examsToRender = [];
    const isStrictStream = this.state.competitiveStream === "neet" || this.state.competitiveStream === "jee";

    if (!isStrictStream && this.state.subfolder !== "map" && !this.state.bioSubtopic) {
      try {
        if (this.supabase && typeof this.supabase.rpc === "function") {
          const { data, error } = await this.supabase.rpc("get_exams_by_folder", {
            p_track: this.state.track,
            p_subject: this.state.subject,
            p_subfolder: this.state.subfolder,
            p_medium: this.state.medium
          });
          if (!error && Array.isArray(data) && data.length > 0) {
            examsToRender = this.filterExamsByStreamAndGrade(data);
          }
        }
      } catch (_) {}
    }

    if (examsToRender.length === 0) {
      examsToRender = await this.fetchLegacyMatchingExams();
    }

    if (examsToRender.length === 0) {
      const label = isStrictStream ? `${this.state.competitiveStream.toUpperCase()} (${gradeLabel})` : "இப்பிரிவில்";
      container.innerHTML = `<div class="kn-empty">${escapeHtml(label)} தற்போது தேர்வுகள் எதுவும் பதிவேற்றப்படவில்லை.</div>`;
      return;
    }

    container.innerHTML = examsToRender.map((exam) => `
      <div class="kn-test-card">
        <h4>${exam.title || exam.exam_title || "Physics Test"}</h4>
        <p>வினாக்கள்: ${exam.question_count ?? getQuestionCount(exam.questions)} | நேரம்: ${exam.duration_minutes ?? 15} நிமிடம்</p>
        <div class="kn-test-actions">
          ${exam.pre_test_video_url ? `
            <button type="button" class="kn-btn-video" data-video="${encodeURIComponent(exam.pre_test_video_url)}">▶ முன் தயாரிப்பு வீடியோ</button>
          ` : ""}
          <button type="button" class="kn-btn-start" data-exam-id="${encodeURIComponent(exam.id)}">Start Exam</button>
        </div>
      </div>
    `).join("");

    container.querySelectorAll(".kn-btn-video").forEach((b) => {
      b.addEventListener("click", () => this.showVideoModal(decodeURIComponent(b.dataset.video || "")));
    });
    container.querySelectorAll(".kn-btn-start").forEach((b) => {
      b.addEventListener("click", () => {
        this.saveNavState();
        this.onStartExam(decodeURIComponent(b.dataset.examId || ""), { isDemo: false });
      });
    });
  }

  showVideoModal(url) {
    const safeUrl = sanitizeExternalUrl(url);

    const modal = document.createElement("div");
    modal.className = "kn-modal-overlay";
    modal.innerHTML = `
      <div class="kn-modal-box">
        <div class="kn-modal-header">
          <h4>Pre-Test Concept Video</h4>
          <button type="button" class="kn-modal-close">✖</button>
        </div>
        <div class="p-6 text-center space-y-4">
          <p class="text-sm text-slate-700 font-semibold">
            YouTube பாதுகாப்புக் கட்டுப்பாடு காரணமாக உள்ளே (iframe) திறக்காமல், புதிய Tab-ல் YouTube பிளேலிஸ்ட்டைத் திறக்கவும்:
          </p>
          <div class="flex items-center justify-center gap-3 flex-wrap">
            <a href="${safeUrl}" target="_blank" rel="noopener noreferrer"
               class="inline-block bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-5 py-2.5 rounded-xl no-underline">
              ▶ YouTube-ல் திற (Part 1 &amp; Part 2)
            </a>
            <button type="button" class="kn-back-btn kn-modal-close-btn">மூடுக</button>
          </div>
        </div>
      </div>
    `;
    modal.querySelector(".kn-modal-close").onclick = () => modal.remove();
    modal.querySelector(".kn-modal-close-btn").onclick = () => modal.remove();
    modal.addEventListener("click", (e) => {
      if (e.target === modal) modal.remove();
    });
    document.body.appendChild(modal);
  }
}
