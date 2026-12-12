export const TRACK_CONFIG = {
  "10th": {
    label_en: "10th Standard",
    label_ta: "10-ஆம் வகுப்பு",
    allowed_mediums: ["ta", "en"],
    default_medium: "ta",
    streams: [
      { id: "tn_board", label_en: "State Board TN", label_ta: "தமிழ்நாடு மாநிலப் பாடத்திட்டம்", mediums: ["ta", "en"] },
      { id: "neet_bridge", label_en: "NEET Foundation / Bridge", label_ta: "நீட் அடிப்படைப் பயிற்சி", mediums: ["ta", "en"] },
      { id: "jee_bridge", label_en: "JEE Foundation / Bridge", label_ta: "ஜே.இ.இ அடிப்படைப் பயிற்சி", mediums: ["ta", "en"] },
      { id: "ncert", label_en: "NCERT (English Only)", label_ta: "NCERT (ஆங்கில வழி மட்டும்)", mediums: ["en"] },
      { id: "icse", label_en: "ICSE (English Only)", label_ta: "ICSE (ஆங்கில வழி மட்டும்)", mediums: ["en"] }
    ],
    subjects: [
      { id: "physics", label_en: "Physics", label_ta: "இயற்பியல்" },
      { id: "chemistry", label_en: "Chemistry", label_ta: "வேதியியல்" },
      {
        id: "biology",
        label_en: "Biology",
        label_ta: "உயிரியல்",
        bio_subtopics: [
          { id: "bio_zoology", label_en: "Bio-Zoology", label_ta: "உயிரி-விலங்கியல் (Bio-Zoology)" },
          { id: "bio_botany", label_en: "Bio-Botany", label_ta: "உயிரி-தாவரவியல் (Bio-Botany)" }
        ]
      },
      { id: "maths", label_en: "Mathematics", label_ta: "கணிதம்" },
      {
        id: "social_science",
        label_en: "Social Science",
        label_ta: "சமூக அறிவியல்",
        social_subtopics: [
          { id: "history", label_en: "History", label_ta: "வரலாறு", map_enabled: true },
          { id: "geography", label_en: "Geography", label_ta: "புவியியல்", map_enabled: true },
          { id: "civics", label_en: "Civics", label_ta: "குடிமையியல்", map_enabled: false },
          { id: "economics", label_en: "Economics", label_ta: "பொருளாதாரம்", map_enabled: false }
        ]
      }
    ]
  },
  "9th": {
    label_en: "9th Standard",
    label_ta: "9-ஆம் வகுப்பு",
    allowed_mediums: ["ta", "en"],
    default_medium: "ta",
    streams: [
      { id: "tn_board", label_en: "State Board TN", label_ta: "தமிழ்நாடு மாநிலப் பாடத்திட்டம்", mediums: ["ta", "en"] },
      { id: "foundation", label_en: "Foundation / Bridge", label_ta: "அடிப்படைப் பயிற்சி", mediums: ["ta", "en"] }
    ],
    subjects: [
      { id: "science", label_en: "Science", label_ta: "அறிவியல்" },
      { id: "physics", label_en: "Physics", label_ta: "இயற்பியல்" },
      { id: "maths", label_en: "Mathematics", label_ta: "கணிதம்" },
      {
        id: "social_science",
        label_en: "Social Science",
        label_ta: "சமூக அறிவியல்",
        social_subtopics: [
          { id: "history", label_en: "History", label_ta: "வரலாறு", map_enabled: true },
          { id: "geography", label_en: "Geography", label_ta: "புவியியல்", map_enabled: true },
          { id: "civics", label_en: "Civics", label_ta: "குடிமையியல்", map_enabled: false },
          { id: "economics", label_en: "Economics", label_ta: "பொருளாதாரம்", map_enabled: false }
        ]
      }
    ]
  },
  "6_8": {
    label_en: "Class 6–8 (Middle School)",
    label_ta: "6 முதல் 8-ஆம் வகுப்பு",
    allowed_mediums: ["ta", "en"],
    default_medium: "ta",
    streams: [
      { id: "tn_board", label_en: "State Board TN", label_ta: "தமிழ்நாடு மாநிலப் பாடத்திட்டம்", mediums: ["ta", "en"] },
      { id: "nmms_foundation", label_en: "NMMS & Science Foundation", label_ta: "NMMS & அறிவியல் அடிப்படை", mediums: ["ta", "en"] }
    ],
    subjects: [
      { id: "science", label_en: "General Science", label_ta: "பொது அறிவியல்" },
      { id: "maths", label_en: "Mathematics", label_ta: "கணிதம்" },
      {
        id: "social_science",
        label_en: "Social Science",
        label_ta: "சமூக அறிவியல்",
        social_subtopics: [
          { id: "history", label_en: "History", label_ta: "வரலாறு", map_enabled: true },
          { id: "geography", label_en: "Geography", label_ta: "புவியியல்", map_enabled: true },
          { id: "civics", label_en: "Civics", label_ta: "குடிமையியல்", map_enabled: false },
          { id: "economics", label_en: "Economics", label_ta: "பொருளாதாரம்", map_enabled: false }
        ]
      }
    ]
  },
  "11th": {
    label_en: "11th Standard",
    label_ta: "11-ஆம் வகுப்பு",
    allowed_mediums: ["ta", "en"],
    default_medium: "ta",
    streams: [
      { id: "tn_board", label_en: "State Board TN", label_ta: "தமிழ்நாடு மாநிலப் பாடத்திட்டம்", mediums: ["ta", "en"] },
      { id: "neet", label_en: "NEET", label_ta: "நீட் (NEET)", mediums: ["ta", "en"] },
      { id: "jee", label_en: "JEE", label_ta: "ஜே.இ.இ (JEE)", mediums: ["ta", "en"] },
      { id: "ncert", label_en: "NCERT (English Only)", label_ta: "NCERT (ஆங்கில வழி மட்டும்)", mediums: ["en"] },
      { id: "icse", label_en: "ICSE (English Only)", label_ta: "ICSE (ஆங்கில வழி மட்டும்)", mediums: ["en"] }
    ],
    subjects: [
      { id: "physics", label_en: "Physics", label_ta: "இயற்பியல்" },
      { id: "chemistry", label_en: "Chemistry", label_ta: "வேதியியல்" },
      {
        id: "biology",
        label_en: "Biology",
        label_ta: "உயிரியல்",
        bio_subtopics: [
          { id: "bio_zoology", label_en: "Bio-Zoology", label_ta: "உயிரி-விலங்கியல் (Bio-Zoology)" },
          { id: "bio_botany", label_en: "Bio-Botany", label_ta: "உயிரி-தாவரவியல் (Bio-Botany)" }
        ]
      },
      { id: "maths", label_en: "Mathematics", label_ta: "கணிதம்" }
    ]
  },
  "12th": {
    label_en: "12th Standard",
    label_ta: "12-ஆம் வகுப்பு",
    allowed_mediums: ["ta", "en"],
    default_medium: "ta",
    streams: [
      { id: "tn_board", label_en: "State Board TN", label_ta: "தமிழ்நாடு மாநிலப் பாடத்திட்டம்", mediums: ["ta", "en"] },
      { id: "neet", label_en: "NEET", label_ta: "நீட் (NEET)", mediums: ["ta", "en"] },
      { id: "jee", label_en: "JEE", label_ta: "ஜே.இ.இ (JEE)", mediums: ["ta", "en"] },
      { id: "ncert", label_en: "NCERT (English Only)", label_ta: "NCERT (ஆங்கில வழி மட்டும்)", mediums: ["en"] },
      { id: "icse", label_en: "ICSE (English Only)", label_ta: "ICSE (ஆங்கில வழி மட்டும்)", mediums: ["en"] }
    ],
    subjects: [
      { id: "physics", label_en: "Physics", label_ta: "இயற்பியல்" },
      { id: "chemistry", label_en: "Chemistry", label_ta: "வேதியியல்" },
      {
        id: "biology",
        label_en: "Biology",
        label_ta: "உயிரியல்",
        bio_subtopics: [
          { id: "bio_zoology", label_en: "Bio-Zoology", label_ta: "உயிரி-விலங்கியல் (Bio-Zoology)" },
          { id: "bio_botany", label_en: "Bio-Botany", label_ta: "உயிரி-தாவரவியல் (Bio-Botany)" }
        ]
      },
      { id: "maths", label_en: "Mathematics", label_ta: "கணிதம்" }
    ]
  },
  "nda": {
    label_en: "NDA (National Defence Academy)",
    label_ta: "NDA பாதுகாப்புத் தேர்வு",
    allowed_mediums: ["en", "ta"],
    default_medium: "en",
    streams: [
      { id: "nda_gat_phy", label_en: "GAT & Physics Series", label_ta: "GAT & இயற்பியல் தொடர்", mediums: ["en", "ta"] },
      { id: "nda_maths_series", label_en: "NDA Mathematics Series", label_ta: "NDA கணிதத் தொடர்", mediums: ["en", "ta"] }
    ],
    subjects: [
      { id: "physics", label_en: "Physics", label_ta: "இயற்பியல்" },
      { id: "general_studies", label_en: "General Science, History, Geo & GK", label_ta: "பொது அறிவியல், வரலாறு, புவியியல் & பொது அறிவு" },
      { id: "english", label_en: "English", label_ta: "ஆங்கிலம்" },
      { id: "maths", label_en: "Mathematics", label_ta: "கணிதம்" }
    ]
  },
  "tet": {
    label_en: "TNTET (Paper I & II)",
    label_ta: "TNTET ஆசிரியர் தகுதித் தேர்வு",
    allowed_mediums: ["ta", "en"],
    default_medium: "ta",
    streams: [
      { id: "tet_paper_2", label_en: "TET Paper II (Science / Maths)", label_ta: "TET தாள் II (அறிவியல் / கணிதம்)", mediums: ["ta", "en"] },
      { id: "tet_paper_1", label_en: "TET Paper I", label_ta: "TET தாள் I", mediums: ["ta", "en"] }
    ],
    subjects: [
      { id: "science", label_en: "Science & Physics", label_ta: "அறிவியல் & இயற்பியல்" },
      { id: "maths", label_en: "Mathematics", label_ta: "கணிதம்" },
      { id: "child_dev", label_en: "Child Development & Pedagogy", label_ta: "உளவியல் & கற்பித்தல் முறை" }
    ]
  },
  "tnpsc": {
    label_en: "TNPSC (Groups 1, 2 & 4)",
    label_ta: "TNPSC குரூப் 1, 2 & 4",
    allowed_mediums: ["ta", "en"],
    default_medium: "ta",
    streams: [
      { id: "tnpsc_group_4", label_en: "Group 4 & VAO", label_ta: "குரூப் 4 & VAO", mediums: ["ta", "en"] },
      { id: "tnpsc_group_2", label_en: "Group 2 & 2A", label_ta: "குரூப் 2 & 2A", mediums: ["ta", "en"] },
      { id: "tnpsc_group_1", label_en: "Group 1", label_ta: "குரூப் 1", mediums: ["ta", "en"] }
    ],
    subjects: [
      { id: "general_science", label_en: "General Science (Physics & Bio)", label_ta: "பொது அறிவியல்" },
      { id: "tamil_english", label_en: "General Tamil / English", label_ta: "பொதுத் தமிழ் / ஆங்கிலம்" },
      { id: "general_studies", label_en: "General Studies & Aptitude", label_ta: "பொது அறிவு & திறனறிவு" }
    ]
  },
  "ug_trb": {
    label_en: "UG TRB Physics",
    label_ta: "UG TRB இயற்பியல்",
    allowed_mediums: ["en"],
    default_medium: "en",
    streams: [
      { id: "ug_trb_stream", label_en: "UG TRB (English Only)", label_ta: "UG TRB (ஆங்கில வழி மட்டும்)", mediums: ["en"] }
    ],
    subjects: [
      { id: "physics", label_en: "Physics", label_ta: "இயற்பியல்" }
    ]
  },
  "pg_trb": {
    label_en: "PG TRB Physics",
    label_ta: "PG TRB இயற்பியல்",
    allowed_mediums: ["en"],
    default_medium: "en",
    streams: [
      { id: "pg_trb_stream", label_en: "PG TRB (English Only)", label_ta: "PG TRB (ஆங்கில வழி மட்டும்)", mediums: ["en"] }
    ],
    subjects: [
      { id: "physics", label_en: "Physics", label_ta: "இயற்பியல்" }
    ]
  }
};

export const SUBFOLDERS = [
  { id: "unit_wise", label_en: "Unit-wise Tests", label_ta: "அலகு வாரியான தேர்வுகள்", icon: "📚" },
  { id: "pyq", label_en: "Previous Year Questions (PYQ)", label_ta: "முந்தைய ஆண்டு வினாக்கள்", icon: "🏛️" },
  { id: "created", label_en: "Kalamnesan Master Created", label_ta: "பிரத்யேகமாக உருவாக்கப்பட்டவை", icon: "✨" },
  { id: "revision", label_en: "Quick Revision Tests", label_ta: "திருப்புதல் தேர்வுகள்", icon: "⚡" },
  { id: "map", label_en: "Map Tests", label_ta: "வரைபடத் தேர்வுகள்", icon: "🗺️" }
];
