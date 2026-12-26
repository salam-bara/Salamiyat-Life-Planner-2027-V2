import * as C from "./core.js";

const activeAreas = () => s.areas.filter((a) => !a.hidden);
function areaPicker() {
  return el(
    "fieldset",
    { class: "wide" },
    el(
      "legend",
      {},
      tr(
        "Which areas would you like to track?",
        "ما الجوانب التي ترغب في متابعتها؟",
      ),
    ),
    p(
      tr(
        "Choose one or more. You can change your selection in Settings without losing history.",
        "اختر جانباً واحداً أو أكثر. يمكنك تعديل اختيارك في الإعدادات مع الاحتفاظ بالسجل.",
      ),
      "hint",
    ),
    grid(
      s.areas.map((a) =>
        el(
          "label",
          { class: "pick" },
          el("input", {
            type: "checkbox",
            name: "areas",
            value: a.id,
            checked: !a.hidden,
          }),
          area(a.id),
        ),
      ),
    ),
  );
}
function result(x) {
  return el(
    "div",
    { class: "list-item" },
    el(
      "strong",
      {},
      x.title + (x.archived ? tr(" (archived)", " (مؤرشف)") : ""),
    ),
    p(
      tr("Actual / original target", "الفعلي / الهدف الأصلي") +
        " · " +
        (x.actual ?? "—") +
        " / " +
        x.target +
        " " +
        x.unit +
        " · " +
        (x.percent == null ? "—" : Math.round(x.percent) + "%"),
    ),
    x.observed ? p(tr("Measured on ", "تاريخ القياس ") + x.observed) : null,
    p(tr("Scheduled tasks", "المهام المجدولة") + " · " + x.scheduled, "muted"),
  );
}
function compare(id) {
  const rows = s.audits
    .filter((a) => a.areaId === id)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-2);
  if (rows.length < 2) return null;
  return el(
    "div",
    {},
    h(tr("Last two assessments", "آخر تقييمين")),
    rows.map((a) =>
      el(
        "div",
        {},
        p(a.date + " · " + a.current + "/10"),
        el(
          "div",
          { class: "progress" },
          el("span", { style: "width:" + a.current * 10 + "%" }),
        ),
      ),
    ),
  );
}
const $ = (id) => document.getElementById(id),
  store = C.storage({
    getItem: (k) => globalThis.localStorage.getItem(k),
    setItem: (k, v) => globalThis.localStorage.setItem(k, v),
    removeItem: (k) => globalThis.localStorage.removeItem(k),
  });
let s,
  loadError = false;
try {
  s = store.load();
} catch {
  s = C.fresh();
  loadError = true;
}
const tr = (en, ar) => (s.profile.language === "ar" ? ar : en),
  T = (k) => C.translate(s.profile.language, k),
  area = (k) => {
    const a = s.areas.find((x) => x.id === k);
    return a
      ? ({
          health: "💚",
          mental: "🧠",
          spiritual: "✨",
          finance: "💰",
          career: "💼",
          learning: "📚",
          relationships: "🤝",
          home: "🏡",
          selfcare: "🌿",
          travel: "🧭",
          hobbies: "🎨",
        }[a.key] ?? "") +
          " " +
          (a.label || T(a.key))
      : k;
  },
  goalName = (k) => s.goals.find((g) => g.id === k)?.title ?? k;
const localDay = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  },
  first = () => (localDay() < "2027-01-01" ? "2027-01-01" : localDay()),
  endYear = () => first().slice(0, 4) + "-12-31";
let route = "",
  editId = null,
  auditArea = null,
  filters = {
    quarter: "2027-Q1",
    month: first().slice(0, 7),
    week: first(),
    day: first(),
    wheel: localDay(),
    metric: "current",
  },
  toastTimer;
const screens = {
  planner: ["My Planner", "مخططي", "▦"],
  reminders: ["Reminders", "التذكيرات", "◷"],
  annual: ["Annual Plan", "الخطة السنوية", "▣"],
  welcome: ["Welcome", "أهلاً بك", "✦"],
  home: ["Today", "اليوم", "⌂"],
  settings: ["Personalisation & Settings", "التخصيص والإعدادات", "⚙"],
  themes: ["Theme Selection", "الألوان والمظهر", "◈"],
  audit: ["Life Audit", "تقييم الحياة", "◎"],
  wheel: ["Life Wheel", "عجلة الحياة", "◉"],
  builder: ["Goal Builder", "بناء الأهداف", "＋"],
  vision: ["Annual Vision", "رؤية السنة", "✧"],
  goals: ["My Goals", "أهدافي", "◇"],
  quarter: ["Quarterly Plans", "الخطط الربعية", "▦"],
  month: ["Monthly Plans", "الخطط الشهرية", "▤"],
  week: ["Weekly Tasks", "المهام الأسبوعية", "☷"],
  habits: ["Daily Habits", "العادات اليومية", "✓"],
  progress: ["My Progress", "تقدمي", "↗"],
  reviews: ["Reviews & Accountability", "المراجعات والمساءلة", "▣"],
  letter: ["Letter to My Future Self", "رسالة إلى نفسي المستقبلية", "✉"],
  backup: ["Backup & Restore", "النسخ الاحتياطي والاستعادة", "⇩"],
  privacy: ["Privacy & Data Management", "الخصوصية وإدارة البيانات", "▧"],
  about: ["About Salamiyat", "عن سلاميات", "ⓘ"],
  more: ["More", "المزيد", "☰"],
  help: ["Help", "المساعدة", "?"],
};
const groups = [
  [
    ["Start here", "البداية"],
    ["home", "settings", "themes", "reminders", "more"],
  ],
  [
    ["Reflect", "التأمل"],
    ["audit", "wheel", "vision"],
  ],
  [
    ["Plan", "التخطيط"],
    [
      "planner",
      "annual",
      "builder",
      "goals",
      "quarter",
      "month",
      "week",
      "habits",
    ],
  ],
  [
    ["Grow", "التقدم"],
    ["progress", "reviews", "letter"],
  ],
  [
    ["Your data", "بياناتك"],
    ["backup", "privacy", "about", "help"],
  ],
];
const title = (k) => tr(...screens[k].slice(0, 2));
function el(tag, props = {}, ...children) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === null || v === undefined) continue;
    if (k === "class") n.className = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else if (k === "text") n.textContent = v;
    else if (k === "checked" || k === "disabled" || k === "required") n[k] = v;
    else n.setAttribute(k, v);
  }
  for (const child of children.flat(Infinity)) {
    if (child !== null && child !== undefined)
      n.append(
        child instanceof Node ? child : document.createTextNode(String(child)),
      );
  }
  return n;
}
const p = (txt, cls = "") => el("p", { class: cls }, txt),
  h = (txt) => el("h2", {}, txt),
  card = (...nodes) => el("section", { class: "card" }, nodes),
  actions = (...nodes) => el("div", { class: "actions" }, nodes),
  empty = (txt) => p(txt, "empty"),
  notice = (txt, err = false) => p(txt, "notice" + (err ? " error" : "")),
  grid = (...nodes) => el("div", { class: "grid" }, nodes),
  row = (...nodes) => el("div", { class: "row" }, nodes);
function button(txt, fn, cls = "", attrs = {}) {
  return el(
    "button",
    {
      type: "button",
      class: cls,
      onclick: () => {
        try {
          fn();
        } catch (e) {
          error(e);
        }
      },
      ...attrs,
    },
    txt,
  );
}
const nav = (k, label = title(k), cls = "") =>
  button(
    label,
    () => {
      if (k === "builder") {
        editId = null;
        if (route === k) {
          render();
          return;
        }
      }
      go(k);
    },
    cls,
    {
      "data-route": k,
      "aria-current":
        ({
          annual: "planner",
          quarter: "planner",
          month: "planner",
          week: "planner",
          habits: "planner",
          builder: "goals",
          vision: "goals",
          reviews: "progress",
        }[route] ||
          (["home", "planner", "goals", "progress"].includes(route)
            ? route
            : "more")) === k
          ? "page"
          : null,
    },
  );
function error(e) {
  let m = e?.message ?? String(e);
  if (s.profile.language === "ar") {
    m =
      {
        "Invalid parent": "اختر هدفاً رئيسياً مستقلاً من نفس الجانب.",
        "Invalid schedule": "راجع التواريخ وعدد المراحل والأيام المتاحة.",
        "Invalid milestone": "اختر تاريخ المرحلة الصحيح.",
        "History locked":
          "لا يمكن تغيير قياس هدف له سجل. أرشفه وأنشئ هدفاً جديداً.",
        "Choose an area": "اختر جانباً واحداً على الأقل.",
        "Goal has history; archive it instead":
          "لهذا الهدف سجل سابق؛ استخدم الأرشفة بدلاً من الحذف.",
        "Remove or reassign goals first":
          "احذف الأهداف المرتبطة أو انقلها أولاً.",
        "Area has task history": "لهذا الجانب سجل مهام.",
        "Target equals baseline": "يجب أن تختلف القيمة المستهدفة عن الحالية.",
        "Required text": "يرجى إدخال النص المطلوب.",
        "Invalid range": "تحقق من ترتيب التواريخ.",
        "Invalid date": "التاريخ غير صالح.",
        "Invalid number": "تحقق من القيم الرقمية.",
        "Plan at most 367 days": "مدة الخطة القصوى ٣٦٧ يوماً.",
        "Past plan": "لا يمكن إعادة إنشاء مهام ماضية.",
        "Invalid settings": "الإعدادات غير صالحة.",
        "Invalid colours": "الألوان غير صالحة.",
        "Too many milestone steps for date range":
          "عدد المراحل أكبر من عدد أيام الفترة.",
      }[m] ?? "تعذر إتمام العملية. تحقق من المدخلات أو الملف ومساحة التخزين.";
  }
  showToast(
    m === "History locked"
      ? "Archive this goal and create a new one to change a recorded measure."
      : m,
    true,
  );
}
function showToast(txt, err = false) {
  const n = $("toast");
  n.textContent = txt;
  n.hidden = false;
  n.setAttribute("role", err ? "alert" : "status");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (n.hidden = true), 5500);
}
const saved = () => tr("Saved on this device.", "تم الحفظ على هذا الجهاز.");
let stale = false;
window.addEventListener("storage", (e) => {
  if (e.key === "salamiyat.life.v1" || e.key === null) {
    stale = true;
    showToast(
      tr(
        "Data changed in another tab. Reload before saving.",
        "تغيرت البيانات في نافذة أخرى. أعد التحميل قبل الحفظ.",
      ),
      true,
    );
  }
});
function change(fn, msg = saved(), refresh = true) {
  if (stale)
    throw Error(
      tr(
        "Reload to see changes in another tab.",
        "أعد التحميل لعرض التعديلات الأخرى.",
      ),
    );
  if (loadError)
    throw Error(
      tr(
        "Restore a valid backup or reset before saving.",
        "استعد نسخة صحيحة أو أعد الضبط قبل الحفظ.",
      ),
    );
  const draft = JSON.parse(JSON.stringify(s));
  const result = fn(draft);
  store.save(draft);
  s = draft;
  if (refresh) render();
  if (msg)
    showToast(
      msg === "Saved on this device." || msg === "تم الحفظ على هذا الجهاز."
        ? saved()
        : msg,
    );
  return result;
}
let dirty = false;
$("main").addEventListener("input", (e) => {
  if (
    e.target.form &&
    [
      "settings",
      "vision",
      "letter",
      "reviews",
      "builder",
      "progress",
      "habits",
      "reminders",
      "home",
      "week",
    ].includes(route) &&
    !(route === "builder" && !editId)
  )
    dirty = true;
});
window.addEventListener("beforeunload", (e) => {
  if (dirty) {
    e.preventDefault();
    e.returnValue = true;
  }
});
function go(k) {
  if (
    dirty &&
    !confirm(
      tr("Leave without saving these changes?", "الخروج دون حفظ التعديلات؟"),
    )
  )
    return;
  dirty = false;
  if (!screens[k]) k = "home";
  if (k === "builder" && route !== "goals") editId = null;
  const key = {
    quarter: "quarter",
    month: "month",
    week: "week",
    habits: "day",
  }[k];
  const param =
    k === "annual"
      ? annualYear
      : key
        ? filters[key]
        : k === "builder"
          ? editId
          : null;
  location.hash = k + (param ? "?v=" + encodeURIComponent(param) : "");
  if (route !== k) {
    route = k;
    render();
    window.scrollTo(0, 0);
    $("main").focus({ preventScroll: true });
  }
}

function openRange(from, to) {
  filters.day = from;
  filters.week = from;
  filters.month = from.slice(0, 7);
  filters.quarter = from.slice(0, 4) + "-Q" + Math.ceil(+from.slice(5, 7) / 3);
  annualYear = from.slice(0, 4);
  go("quarter");
}
let annualYear = "2027";
function generate(from, to, previous) {
  if (from < localDay()) throw Error("Past plan");
  const draft = structuredClone(s);
  const { warnings } = C.plan(draft, from, to);
  const count = (data) =>
    data.tasks.filter((t) => !t.extra && t.date >= from && t.date <= to).length;
  if (
    !confirm(
      from +
        " → " +
        to +
        " · " +
        tr("Shared tasks", "مهام مشتركة") +
        " " +
        count(s) +
        " → " +
        count(draft) +
        " · " +
        tr("Unscheduled", "غير مجدولة") +
        " " +
        warnings.reduce((a, w) => a + w.unscheduled, 0),
    )
  )
    return;
  if (previous && previous.from + "_" + previous.to !== from + "_" + to)
    draft.planRanges.find((x) => x.id === previous.id).archived = true;
  change((d) => Object.assign(d, draft));
  openRange(from, to);
}
function planner() {
  const editor = (r) =>
    form(
      [
        dt(
          "from",
          tr("From", "من"),
          r?.from > localDay() ? r.from : r ? localDay() : first(),
        ),
        dt("to", tr("To", "إلى"), r?.to || endYear()),
      ],
      (f) => generate(V(f).from, V(f).to, r),
      tr("Generate / update plan", "إنشاء / تحديث الخطة"),
    );
  return [
    nav("goals"),
    ...section(
      "planner",
      tr("Your saved planning windows", "فترات التخطيط المحفوظة"),
    ),
    card(
      editor(),
      p(
        tr(
          "Windows share tasks. Changing dates archives the old view and retains tasks outside the new dates. Hidden areas are excluded on regeneration.",
          "الفترات تشترك بالمهام. تغيير التواريخ يؤرشف العرض القديم ويحفظ المهام خارجه. تستثنى الجوانب المخفية عند التجديد.",
        ),
      ),
    ),
    actions(
      ...["annual", "quarter", "month", "week", "habits"].map((k) => nav(k)),
    ),
    ...(s.planRanges ?? [])
      .slice()
      .reverse()
      .map((r) => {
        const list = s.tasks.filter(
          (t) => !t.extra && t.date >= r.from && t.date <= r.to,
        );
        return card(
          h(r.from + " → " + r.to),
          p(
            [
              r.inferred
                ? tr("Recovered", "مسترجعة")
                : r.archived
                  ? tr("Archived", "مؤرشفة")
                  : localDay() < r.from
                    ? tr("Upcoming", "قادمة")
                    : localDay() > r.to
                      ? tr("Ended", "انتهت")
                      : tr("Active", "نشطة"),
              list.filter((t) => t.status === "completed").length +
                " / " +
                list.length,
              tr("Unscheduled", "غير مجدولة") + " " + (r.unscheduled ?? "—"),
            ].join(" · "),
          ),
          actions(
            button(tr("View my plan", "عرض خطتي"), () =>
              openRange(r.from, r.to),
            ),
            button(
              r.archived
                ? tr("Restore", "استعادة")
                : tr("Archive view", "أرشفة العرض"),
              () =>
                change(
                  (d) =>
                    (d.planRanges.find((x) => x.id === r.id).archived =
                      !r.archived),
                ),
            ),
          ),
          !r.archived && r.to >= localDay()
            ? el(
                "details",
                {},
                el("summary", {}, tr("Edit my plan", "تعديل خطتي")),
                editor(r),
              )
            : null,
          el(
            "details",
            {},
            el("summary", {}, tr("Scheduled days", "أيام الخطة")),
            actions(
              ...[...new Set(list.map((t) => t.date))].map((d) =>
                button(d, () => {
                  filters.day = d;
                  go("habits");
                }),
              ),
            ),
          ),
        );
      }),
    warnings(),
  ];
}
function annual() {
  return [
    ...section(
      "annual",
      tr("Choose a quarter to drill down", "اختر ربعاً لعرض التفاصيل"),
    ),
    card(
      form(
        [num("year", tr("Year", "السنة"), +annualYear, 1900, 2200)],
        (f) => {
          annualYear = String(V(f).year);
          go("annual");
          render();
        },
        tr("Show year", "عرض السنة"),
      ),
      p(s.vision),
      ...[1, 2, 3, 4].map((q) => {
        const key = annualYear + "-Q" + q,
          ts = s.tasks.filter((t) => t.quarter === key && !t.extra);
        return card(
          h(key),
          p(
            ts.filter((t) => t.status === "completed").length +
              " / " +
              ts.length,
          ),
          button(tr("View quarter", "عرض الربع"), () => {
            filters.quarter = key;
            go("quarter");
          }),
        );
      }),
      nav("planner", tr("Go to my plans", "خططي")),
    ),
  ];
}
function todayPage() {
  const [intro, ...dashboard] = home();
  const busy = s.tasks.some((t) => t.date === localDay());
  return [
    intro,
    busy ? null : dashboard.shift(),
    dueReviews(),
    card(
      h(tr("Today’s tasks and habits", "مهام وعادات اليوم")),
      p(localDay()),
      ...s.tasks.filter((t) => t.date === localDay()).map(taskCard),
      actions(
        nav("planner"),
        nav("progress", tr("Record achievement", "سجل إنجازاً")),
        nav("reminders"),
      ),
    ),
    card(
      h(tr("Up next", "القادم")),
      ...s.tasks
        .filter((t) => t.status === "planned" && t.date > localDay())
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 3)
        .map((t) =>
          button(t.date + " · " + t.title, () => {
            filters.day = t.date;
            go("habits");
          }),
        ),
      actions(
        ...reminderDefs
          .filter(
            ([k]) =>
              !s.paused &&
              reminderRule(k).enabled &&
              s.reminderDelivered?.[k] === localDay(),
          )
          .map(([k, en, ar]) => nav(reminderRoute(k), tr(en, ar))),
      ),
    ),
    ...dashboard,
    el(
      "details",
      { class: "card", open: s.setupSkipped ? true : null },
      el("summary", {}, tr("Resume setup", "متابعة الإعداد")),
      actions(
        ...Object.entries({
          welcome: !s.welcomeDraft && !s.setupSkipped,
          settings: s.profile.name,
          themes: s.profile.theme,
          audit: s.audits.length,
          wheel: s.audits.length,
          vision: s.vision,
          letter: s.letters.length,
          goals: s.goals.length,
          planner: s.planRanges?.length,
        }).map(([k, v]) => nav(k, (v ? "✓ " : "○ ") + title(k))),
      ),
    ),
  ];
}
const reminderDefs = [
  ["morning", "Morning planning", "التخطيط الصباحي"],
  ["evening", "Evening progress", "التقدم المسائي"],
  ["goal", "Goals", "الأهداف"],
  ["habit", "Habits", "العادات"],
  ["weekly", "Weekly review", "المراجعة الأسبوعية"],
  ["monthly", "Monthly review", "المراجعة الشهرية"],
  ["quarterly", "Quarterly review", "المراجعة الربعية"],
  ["annual", "Annual review", "المراجعة السنوية"],
  ["backup", "Backup", "النسخ الاحتياطي"],
];
function reminderRule(k) {
  return (
    s.reminders?.[k] ?? {
      enabled: k === "evening" && !!s.profile.reminder,
      time:
        k === "morning"
          ? "08:00"
          : (k === "evening" && s.profile.reminder) || "20:00",
      weekday: 6,
    }
  );
}
function reminderRoute(k) {
  return ["weekly", "monthly", "quarterly", "annual"].includes(k)
    ? "reviews"
    : k === "backup"
      ? "backup"
      : k === "evening"
        ? "progress"
        : "home";
}
function reminderDays(k, r) {
  const days = [];
  for (let i = 0; i <= 366; i++) {
    const day = C.addDays(localDay(), i),
      d = C.date(day);
    if (["weekly", "backup"].includes(k) && d.getUTCDay() !== r.weekday)
      continue;
    if (
      ["monthly", "quarterly", "annual"].includes(k) &&
      C.bounds(k, day)[1] !== day
    )
      continue;
    if (
      ["goal", "habit"].includes(k) &&
      !s.tasks.some(
        (t) =>
          t.date === day &&
          t.kind === (k === "habit" ? "habit" : "task") &&
          t.status === "planned",
      )
    )
      continue;
    days.push(day);
  }
  return days;
}
function exportRules() {
  const events = [];
  if (!s.paused)
    for (const [k] of reminderDefs) {
      const r = reminderRule(k);
      if (r.enabled)
        for (const d of reminderDays(k, r))
          events.push([d + "T" + r.time, reminderRoute(k)]);
    }
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(events)], { type: "application/json" }),
  );
  el("a", { href: url, download: "Salamiyat-reminders.json" }).click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
function reminders() {
  return [
    ...section(
      "reminders",
      tr(
        "In-app reminders; closed-app delivery is not supported.",
        "تذكيرات داخل التطبيق؛ لا يدعم التنبيه عند الإغلاق.",
      ),
    ),
    card(
      actions(
        button(
          s.paused
            ? tr("Resume reminders", "تشغيل التذكيرات")
            : tr("Pause all", "إيقاف الكل"),
          () => change((d) => (d.paused = !d.paused)),
        ),
        "Notification" in window
          ? button(
              tr("System alerts while open", "تنبيهات النظام أثناء الفتح") +
                " · " +
                Notification.permission,
              async () => {
                try {
                  await Notification.requestPermission();
                  render();
                } catch (e) {
                  error(e);
                }
              },
            )
          : null,
      ),
      el(
        "details",
        {},
        el("summary", {}, tr("Android transfer", "نقل إلى أندرويد")),
        p(
          tr(
            "Requires the separate Android integration. Reimport after changes or to cancel. Includes dates and destinations for one year.",
            "يتطلب إضافة أندرويد المنفصلة. أعد الاستيراد بعد التعديل أو للإلغاء. يشمل التواريخ والوجهات لسنة.",
          ),
        ),
        button(tr("Export schedule", "تصدير الجدول"), exportRules),
      ),
    ),
    ...reminderDefs.map(([k, en, ar]) => {
      const r = reminderRule(k);
      const next =
        r.enabled && !s.paused
          ? reminderDays(k, r).find(
              (d) => d > localDay() || s.reminderDelivered?.[k] !== d,
            )
          : null;
      return card(
        h(tr(en, ar)),
        next ? p(tr("Next · ", "التالي · ") + next + " · " + r.time) : null,
        nav(reminderRoute(k)),
        form(
          [
            select("enabled", tr("Enabled", "مفعّل"), r.enabled ? "yes" : "no", [
              ["yes", tr("Yes", "نعم")],
              ["no", tr("No", "لا")],
            ]),
            input("time", tr("Time", "الوقت"), {
              type: "time",
              value: r.time,
              required: true,
            }),
            ["weekly", "backup"].includes(k)
              ? num(
                  "weekday",
                  tr(
                    "Weekly day (0 Sunday – 6 Saturday)",
                    "اليوم الأسبوعي (٠ الأحد – ٦ السبت)",
                  ),
                  r.weekday,
                  0,
                  6,
                )
              : null,
          ],
          (f) => {
            const x = V(f);
            change((d) => {
              d.reminders ??= {};
              d.reminders[k] = {
                enabled: x.enabled === "yes",
                time: x.time,
                weekday: +(x.weekday ?? 6),
              };
            });
          },
        ),
      );
    }),
  ];
}
function checkReminders() {
  if (document.hidden || loadError || s.paused) return;
  const now = new Date(),
    day = localDay(),
    time = now.toTimeString().slice(0, 5),
    last =
      new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() ===
      now.getDate();
  const due = [];
  for (const [k, en, ar] of reminderDefs) {
    const r =
      s.reminders?.[k] ??
      (k === "evening" && s.profile.reminder
        ? { enabled: true, time: s.profile.reminder }
        : null);
    if (!r?.enabled || time < r.time || s.reminderDelivered?.[k] === day)
      continue;
    if (["weekly", "backup"].includes(k) && now.getDay() !== r.weekday)
      continue;
    if (
      (k === "monthly" && !last) ||
      (k === "quarterly" && (!last || (now.getMonth() + 1) % 3)) ||
      (k === "annual" && (!last || now.getMonth() !== 11))
    )
      continue;
    if (
      (k === "goal" &&
        !s.tasks.some(
          (t) => t.date === day && t.kind === "task" && t.status === "planned",
        )) ||
      (k === "habit" &&
        !s.tasks.some(
          (t) => t.date === day && t.kind === "habit" && t.status === "planned",
        ))
    )
      continue;
    due.push([k, tr(en, ar)]);
  }
  if (due.length) {
    try {
      change(
        (d) => {
          d.reminderDelivered ??= {};
          for (const [k] of due) d.reminderDelivered[k] = day;
        },
        null,
        false,
      );
      showToast(
        [s.profile.name, ...due.map((x) => x[1])].filter(Boolean).join(" · "),
      );
      if (
        "Notification" in window &&
        Notification.permission === "granted" &&
        navigator.serviceWorker
      )
        navigator.serviceWorker.ready
          .then((reg) =>
            reg.showNotification("Salamiyat", {
              body: tr("Your planner reminder", "تذكير من مخططك"),
              tag: "sal-" + day,
              data: reminderRoute(due[0][0]),
            }),
          )
          .catch(() => {});
    } catch (e) {
      error(e);
    }
  }
}

const num = (name, label, value, min, max, step = 1, required = true) =>
  input(name, label, { type: "number", value, min, max, step, required });
const text = (name, label, value = "", required = false, wide = false) =>
  input(name, label, { value, required, wide, maxlength: 300 });
const ta = (name, label, value = "", required = false) =>
  input(name, label, {
    type: "textarea",
    value,
    wide: true,
    required,
    maxlength: 10000,
  });
const dt = (name, label, value) =>
  input(name, label, { type: "date", value, required: true });
const select = (name, label, value, choices) =>
  input(name, label, { value, choices, required: true });
const V = (f) => Object.fromEntries(new FormData(f));
const n = (v) => (v === "" ? null : Number(v));
const vals = (f, keys) => {
  const x = V(f);
  for (const k of keys) x[k] = n(x[k]);
  return x;
};
function form(fields, onSubmit, label = tr("Save", "حفظ"), extras = []) {
  const f = el(
    "form",
    {
      onsubmit: (e) => {
        e.preventDefault();
        try {
          onSubmit(f);
        } catch (err) {
          error(err);
        }
      },
    },
    el("div", { class: "fields" }, fields),
    actions(el("button", { type: "submit", class: "primary" }, label), extras),
  );
  return f;
}
const choice = (...items) => items.map(([v, e, a]) => [v, tr(e, a)]),
  modes = () => Object.keys(C.modes).map((k) => [k, T(k)]),
  areas = () => activeAreas().map((a) => [a.id, area(a.id)]),
  types = () =>
    choice(
      ["numeric", "Numeric", "رقمي"],
      ["qualitative", "Qualitative", "نوعي"],
      ["habit", "Habit", "عادة"],
      ["milestone", "Milestone", "مراحل"],
    );
const periods = () =>
  choice(
    ["daily", "Daily", "يومية"],
    ["weekly", "Weekly", "أسبوعية"],
    ["monthly", "Monthly", "شهرية"],
    ["quarterly", "Quarterly", "ربعية"],
    ["annual", "Annual", "سنوية"],
  );
const metrics = () =>
  choice(
    ["current", "Current level", "المستوى الحالي"],
    ["satisfaction", "Satisfaction", "الرضا"],
  );
function section(k, subtitle) {
  return [
    el(
      "div",
      { class: "intro" },
      p("سلاميات | Salamiyat", "eyebrow"),
      el("h1", {}, title(k)),
      p(subtitle, "muted"),
    ),
  ];
}
function profileFields(onboarding = false) {
  const p = s.profile;
  return [
    text("name", tr("Your name (optional)", "اسمك (اختياري)"), p.name),
    select("language", tr("Language", "اللغة"), p.language, [
      ["en", "English"],
      ["ar", "العربية"],
    ]),
    ta(
      "motivation",
      tr("What motivates you? (optional)", "ما الذي يحفزك؟ (اختياري)"),
      p.motivation,
    ),
    select("mode", tr("Planning pace", "وتيرة التخطيط"), p.mode, modes()),
    num(
      "weeklyMinutes",
      tr("Available minutes per week", "الدقائق المتاحة أسبوعياً"),
      p.weeklyMinutes,
      0,
      10080,
    ),
    num(
      "energy",
      tr("Energy level (1–10)", "مستوى الطاقة (١–١٠)"),
      p.energy,
      1,
      10,
    ),
    num(
      "budget",
      tr(
        "Budget for planning window (optional)",
        "ميزانية فترة التخطيط (اختياري)",
      ),
      p.budget,
      0,
      1e12,
      0.01,
      false,
    ),
    ...(!onboarding
      ? [
          select(
            "appearance",
            tr("Appearance", "المظهر"),
            p.appearance,
            choice(["light", "Light", "فاتح"], ["dark", "Dark", "داكن"]),
          ),
        ]
      : []),
  ];
}
function saveProfile(f, next) {
  change((d) => {
    const data = new FormData(f),
      ids = data.getAll("areas");
    if (!ids.length && d.areas.length) throw Error("Choose an area");
    d.areas.forEach((a) => (a.hidden = !ids.includes(a.id)));
    const x = next ? V(f) : vals(f, ["weeklyMinutes", "energy", "budget"]);
    delete x.areas;
    C.settings(d, x);
    delete d.welcomeDraft;
    if (next) {
      d.onboarded = true;
      delete d.setupSkipped;
    }
  });
  if (next) go(next);
}
function welcome() {
  return [
    ...section(
      "welcome",
      tr(
        "A quiet space to build a life that feels right for you.",
        "مساحة هادئة لتبني حياة تناسبك.",
      ),
    ),
    el(
      "section",
      { class: "card hero" },
      p("2027 · " + tr("A fresh chapter", "فصل جديد"), "eyebrow"),
      h(tr("Your Life. Your Goals. Your Pace.", "حياتك. أهدافك. على وتيرتك.")),
      p(
        tr(
          "Reflect, choose your own priorities, and make a realistic plan. No account. Your data stays on this device.",
          "تأمل وحدد أولوياتك وابنِ خطة واقعية. دون حساب. بياناتك تبقى على جهازك.",
        ),
      ),
    ),
    card(
      h(tr("Make it yours", "اجعله مساحتك")),
      form(
        [...profileFields(true).slice(0, 2), areaPicker()],
        (f) => saveProfile(f, "themes"),
        tr("Save & choose a theme", "حفظ واختيار المظهر"),
        [
          nav("about"),
          button(tr("Skip for now", "تخطَّ الآن"), () => {
            change((d) => {
              d.onboarded = true;
              d.setupSkipped = true;
            }, null);
            go("home");
          }),
        ],
      ),
    ),
  ];
}
function settings() {
  return [
    notice(
      tr(
        "Hidden areas keep their history. Future plan generation skips them.",
        "يُحفظ سجل الجوانب المخفية وتُستثنى عند إنشاء الخطط.",
      ),
    ),
    ...section(
      "settings",
      tr(
        "Adjust your time, energy and preferences whenever life changes.",
        "عدّل الوقت والطاقة والتفضيلات كلما تغيرت ظروف الحياة.",
      ),
    ),
    card(
      form([...profileFields(), areaPicker()], (f) => saveProfile(f)),
      notice(
        tr(
          "Changing capacity does not change saved tasks until you regenerate a future planning window. Budget applies to that window; no currency conversion.",
          "تعديل القدرة لا يغيّر المهام المحفوظة حتى تعيد إنشاء فترة مستقبلية. الميزانية للفترة المختارة دون تحويل عملات.",
        ),
      ),
      actions(nav("themes"), nav("reminders")),
    ),
    card(
      h(tr("Help & data", "المساعدة والبيانات")),
      el(
        "div",
        { class: "stack" },
        nav("backup"),
        nav("privacy"),
        nav("help"),
        nav("about"),
      ),
    ),
  ];
}
const themeAr = {
  lavender: "حلم اللافندر",
  ocean: "نسيم المحيط",
  rose: "حديقة الورد",
  sage: "هدوء الميرمية",
  beige: "بيج دافئ",
  burgundy: "أناقة العنابي",
  midnight: "أزرق منتصف الليل",
  minimalist: "بساطة",
  peach: "وهج الخوخ",
};
function themes() {
  const custom = s.profile.customColors;
  return [
    ...section(
      "themes",
      tr(
        "Nine palettes, light or dark, and your own colours.",
        "تسع لوحات ألوان، وضع فاتح أو داكن، وألوانك الخاصة.",
      ),
    ),
    card(
      h(tr("Appearance", "المظهر")),
      actions(
        ...["light", "dark"].map((k) =>
          button(
            tr(
              k === "light" ? "Light mode" : "Dark mode",
              k === "light" ? "الوضع الفاتح" : "الوضع الداكن",
            ),
            () => change((d) => C.settings(d, { appearance: k })),
            "",
            { "aria-pressed": String(s.profile.appearance === k) },
          ),
        ),
      ),
    ),
    card(
      h(tr("Choose a palette", "اختر لوحة ألوان")),
      el(
        "div",
        { class: "theme-grid" },
        Object.entries(C.themes).map(([k, [name, a, b]]) =>
          el(
            "button",
            {
              type: "button",
              class: "theme-card",
              "aria-pressed": String(
                s.profile.theme === k && !Object.keys(custom).length,
              ),
              "data-theme": k,
              onclick: () => {
                try {
                  change((d) => C.settings(d, { theme: k, customColors: {} }));
                } catch (e) {
                  error(e);
                }
              },
            },
            el(
              "span",
              { class: "swatches" },
              el("i", { style: `background:${a}` }),
              el("i", { style: `background:${b}` }),
            ),
            tr(name, themeAr[k]),
          ),
        ),
      ),
    ),
    card(
      h(tr("Custom colours", "ألوان مخصصة")),
      form(
        [
          input("accent", tr("Accent colour", "لون التمييز"), {
            type: "color",
            value: custom.accent ?? C.themes[s.profile.theme][1],
          }),
          input("background", tr("Background colour", "لون الخلفية"), {
            type: "color",
            value: custom.background ?? C.themes[s.profile.theme][2],
          }),
        ],
        (f) => change((d) => C.settings(d, { customColors: V(f) })),
        tr("Apply custom colours", "تطبيق الألوان"),
        [
          button(tr("Reset custom colours", "إلغاء التخصيص"), () =>
            change((d) => C.settings(d, { customColors: {} })),
          ),
        ],
      ),
      p(
        tr(
          "Text contrast is adjusted automatically. Dark mode tints the selected background.",
          "يتم ضبط تباين النص تلقائياً. يخفف الوضع الداكن لون الخلفية المختارة.",
        ),
        "hint",
      ),
      actions(nav("home", tr("Go to dashboard", "إلى الرئيسية"), "primary")),
    ),
  ];
}
function home() {
  const active = s.goals.filter((g) => !g.archived),
    today = s.tasks.filter((t) => !t.extra && t.date === localDay()),
    audited = C.wheel(s, localDay()).filter((a) => a.current !== null).length;
  return [
    ...section(
      "home",
      tr("Your Life. Your Goals. Your Pace.", "حياتك. أهدافك. على وتيرتك."),
    ),
    el(
      "section",
      { class: "card hero" },
      p(tr("YOUR SPACE · 2027", "مساحتك · ٢٠٢٧"), "eyebrow"),
      h(
        s.profile.name
          ? tr(`Hello, ${s.profile.name}`, `أهلاً، ${s.profile.name}`)
          : tr("Welcome to your life planner", "أهلاً بك في مخطط حياتك"),
      ),
      p(
        s.profile.motivation ||
          tr(
            "Small steps, meaningful change. Choose where to begin.",
            "خطوات صغيرة، تغيير ذو معنى. اختر نقطة البداية.",
          ),
      ),
      actions(
        s.goalDraft
          ? nav("builder", tr("Resume goal draft", "متابعة مسودة الهدف"))
          : null,
        nav("audit", tr("Reflect on your life", "قيّم حياتك"), "primary"),
        nav("builder", tr("Build a goal", "أنشئ هدفاً")),
      ),
    ),
    grid(
      ...[
        [
          audited + "/" + activeAreas().length,
          tr("Areas assessed", "جوانب تم تقييمها"),
          "wheel",
        ],
        [active.length, tr("Active goals", "أهداف نشطة"), "goals"],
        [today.length, tr("Tasks today", "مهام اليوم"), "week"],
        [s.reviews.length, tr("Saved reviews", "مراجعات محفوظة"), "reviews"],
      ].map(([v, l, k]) =>
        card(p(l, "muted"), p(v, "stat"), nav(k, tr("Open", "فتح"))),
      ),
    ),
    card(
      h(tr("Your next steps", "خطواتك التالية")),
      el(
        "div",
        { class: "stack" },
        nav("vision"),
        nav("goals", tr("Generate your plan", "إنشاء خطتك")),
        nav("habits"),
        nav("progress"),
        nav("reviews"),
      ),
    ),
    ...(s.vision ? [card(h(title("vision")), p(s.vision, "preline"))] : []),
    card(
      h(tr("Your privacy matters", "خصوصيتك مهمة")),
      p(
        tr(
          "No sign-in. Local storage only. Keep a backup of your progress.",
          "دون تسجيل دخول. تخزين محلي فقط. احتفظ بنسخة احتياطية.",
        ),
      ),
      actions(nav("settings", tr("Settings", "الإعدادات"))),
    ),
  ];
}
function audit() {
  const selected = activeAreas().some((a) => a.id === auditArea)
    ? auditArea
    : activeAreas()[0]?.id;
  const old = s.audits
    .filter((a) => a.areaId === selected)
    .slice()
    .reverse()
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  const list = card(
    h(tr("Manage life areas", "إدارة جوانب الحياة")),
    form(
      [text("label", tr("New area name", "اسم الجانب الجديد"), "", true)],
      (f) =>
        change((d) => {
          const a = C.addArea(d, V(f).label);
          auditArea = a.id;
        }),
      tr("Add area", "إضافة جانب"),
    ),
    el(
      "div",
      { class: "stack" },
      s.areas.map((a) =>
        el(
          "details",
          {},
          el("summary", {}, area(a.id)),
          form(
            [
              text(
                "label",
                tr("Rename area", "إعادة تسمية الجانب"),
                area(a.id),
                true,
              ),
            ],
            (f) => change((d) => C.renameArea(d, a.id, V(f).label)),
            tr("Rename", "إعادة تسمية"),
            [
              button(
                tr("Remove area", "حذف الجانب"),
                () => {
                  if (
                    confirm(
                      tr(
                        "Remove this area and its audit history?",
                        "حذف هذا الجانب وسجل تقييمه؟",
                      ),
                    )
                  )
                    change((d) => C.removeArea(d, a.id));
                },
                "danger",
              ),
            ],
          ),
        ),
      ),
    ),
  );
  const fields = [
    select("areaId", tr("Life area", "جانب الحياة"), selected ?? "", areas()),
    dt("date", tr("Assessment date", "تاريخ التقييم"), localDay()),
    ...["current", "satisfaction", "importance", "energy"].map((k, i) =>
      num(
        k,
        tr(
          [
            "Current level (1–10)",
            "Satisfaction (1–10)",
            "Importance (1–10)",
            "Energy (1–10)",
          ][i],
          [
            "المستوى الحالي (١–١٠)",
            "الرضا (١–١٠)",
            "الأهمية (١–١٠)",
            "الطاقة (١–١٠)",
          ][i],
        ),
        old?.[k] ?? "",
        1,
        10,
      ),
    ),
    num(
      "weeklyMinutes",
      tr(
        "Available weekly minutes for this area",
        "الدقائق الأسبوعية المتاحة لهذا الجانب",
      ),
      old?.weeklyMinutes ?? "",
      0,
      10080,
    ),
    num(
      "budget",
      tr("Area budget (optional)", "ميزانية الجانب (اختياري)"),
      old?.budget ?? "",
      0,
      1e12,
      0.01,
      false,
    ),
    ta("challenges", tr("Challenges", "التحديات"), old?.challenges),
    ta(
      "improvements",
      tr("Desired improvements", "التحسينات المطلوبة"),
      old?.improvements,
    ),
    ta(
      "resources",
      tr("Resources & support", "الموارد والدعم"),
      old?.resources,
    ),
  ];
  for (const field of fields) {
    const c = field.querySelector("input,textarea,select");
    if (!["current", "date", "areaId"].includes(c.name)) c.required = false;
    if (c.name !== "areaId")
      c.value =
        s.areas.find((a) => a.id === selected)?.draft?.[c.name] ??
        (c.name === "date" ? localDay() : "");
  }
  const f = form(
    fields,
    (f) => {
      const x = vals(f, [
        "current",
        "satisfaction",
        "importance",
        "energy",
        "weeklyMinutes",
        "budget",
      ]);
      auditArea = x.areaId;
      change((d) => {
        C.audit(d, x.areaId, x);
        delete d.areas.find((a) => a.id === x.areaId).draft;
      });
    },
    tr("Save assessment", "حفظ التقييم"),
  );
  f.oninput = (e) => {
    if (e.target.name !== "areaId")
      try {
        change(
          (d) => (d.areas.find((a) => a.id === selected).draft = V(f)),
          null,
          false,
        );
      } catch (err) {
        error(err);
      }
  };
  f.elements.areaId.addEventListener("change", () => {
    auditArea = f.elements.areaId.value;
    render();
  });
  return [
    ...section(
      "audit",
      tr(
        "Only the current level is required for the selected date and area. Drafts are saved on this device.",
        "يكفي تحديد المستوى الحالي للجانب والتاريخ المختارين. تُحفظ المسودات على جهازك.",
      ),
    ),
    selected
      ? card(
          h(
            old
              ? tr("Reassessment", "إعادة التقييم")
              : tr("Initial assessment", "التقييم الأولي"),
          ),
          old
            ? p(
                `${tr("Previous assessment", "التقييم السابق")}: ${old.date} · ${old.current}/10 · ${tr("Satisfaction", "الرضا")}: ${old.satisfaction ?? "—"}/10`,
              )
            : null,
          compare(selected),
          f,
          actions(
            nav("wheel"),
            button(
              tr(
                "Need a break? Continue later",
                "هل تشعر بالملل؟ خذ استراحة وأكمل لاحقاً",
              ),
              () => {
                go("home");
                showToast(
                  tr(
                    "One small step is enough for today.",
                    "خطوة صغيرة تكفي اليوم.",
                  ),
                );
              },
            ),
          ),
        )
      : empty(tr("Add a life area first.", "أضف جانباً أولاً.")),
    card(
      h(tr("Assessment history", "سجل التقييمات")),
      s.audits.length
        ? s.audits
            .slice()
            .reverse()
            .map((a) =>
              el(
                "details",
                { class: "list-item" },
                el(
                  "summary",
                  {},
                  `${area(a.areaId)} · ${a.date} · ${a.current}/10`,
                ),
                p(
                  `${tr("Satisfaction", "الرضا")}: ${a.satisfaction ?? "—"} · ${tr("Importance", "الأهمية")}: ${a.importance ?? "—"} · ${tr("Energy", "الطاقة")}: ${a.energy ?? "—"}`,
                ),
                p(
                  `${tr("Weekly minutes", "الدقائق الأسبوعية")}: ${a.weeklyMinutes ?? "—"} · ${tr("Budget", "الميزانية")}: ${a.budget ?? "—"}`,
                ),
                p(a.challenges, "preline"),
                p(a.improvements, "preline"),
                p(a.resources, "preline"),
              ),
            )
        : empty(tr("No assessments yet.", "لا توجد تقييمات بعد.")),
    ),
    list,
  ];
}
function wheel() {
  const values = C.wheel(s, filters.wheel),
    metric = filters.metric;
  const ns = "http://www.w3.org/2000/svg";
  const svgEl = (tag, attrs = {}, txt) => {
    const e = document.createElementNS(ns, tag);
    Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
    if (txt) e.textContent = txt;
    return e;
  };
  const svg = svgEl("svg", {
    viewBox: "0 0 340 340",
    class: "wheel",
    role: "group",
    "aria-label": title("wheel"),
  });
  const pt = (i, r) => [
    170 +
      r *
        Math.cos(-Math.PI / 2 + (i * 2 * Math.PI) / Math.max(values.length, 1)),
    170 +
      r *
        Math.sin(-Math.PI / 2 + (i * 2 * Math.PI) / Math.max(values.length, 1)),
  ];
  for (let i = 1; i <= 5; i++)
    svg.append(svgEl("circle", { cx: 170, cy: 170, r: i * 25, fill: "none" }));
  for (let i = 0; i < values.length; i++) {
    const [x, y] = pt(i, 125);
    svg.append(svgEl("line", { x1: 170, y1: 170, x2: x, y2: y }));
    const [tx, ty] = pt(i, 144);
    svg.append(
      svgEl(
        "text",
        { x: tx, y: ty + 4, "text-anchor": "middle" },
        String(i + 1),
      ),
    );
  }
  if (values.length >= 3 && values.every((v) => v[metric] !== null))
    svg.append(
      svgEl("polygon", {
        points: values
          .map((v, i) => pt(i, v[metric] * 12.5).join(","))
          .join(" "),
      }),
    );
  const open = (k) => {
    auditArea = k;
    go("audit");
  };
  values.forEach((v, i) => {
    const [cx, cy] = pt(i, v[metric] === null ? 125 : v[metric] * 12.5);
    const dot = svgEl("circle", {
      cx,
      cy,
      r: 6,
      class: v[metric] === null ? "missing" : "dot",
      tabindex: 0,
      role: "button",
      "aria-label": `${area(v.areaId)}: ${v[metric] ?? tr("Not assessed", "لم يُقيَّم")}`,
    });
    dot.addEventListener("click", () => open(v.areaId));
    dot.addEventListener("keydown", (e) => {
      if (["Enter", " "].includes(e.key)) {
        e.preventDefault();
        open(v.areaId);
      }
    });
    svg.append(dot);
  });
  return [
    ...section(
      "wheel",
      tr(
        "A visual snapshot of your latest assessments. Tap an area to update it.",
        "صورة مرئية لآخر تقييماتك. اضغط على الجانب لتحديثه.",
      ),
    ),
    card(
      form(
        [
          dt("asOf", tr("As of date", "حتى تاريخ"), filters.wheel),
          select("metric", tr("Measure", "المقياس"), metric, metrics()),
        ],
        (f) => {
          const v = V(f);
          filters.wheel = v.asOf;
          filters.metric = v.metric;
          render();
        },
        tr("Update view", "تحديث العرض"),
      ),
      svg,
      p(
        tr(
          "Hollow dots mean no assessment; they are not zero scores. The polygon needs at least three areas with a score for each.",
          "النقاط الفارغة تعني عدم وجود تقييم وليست درجة صفر. يتطلب الشكل الممتلئ ثلاثة جوانب على الأقل ودرجة لكل جانب في المقياس المختار.",
        ),
        "hint",
      ),
      el(
        "div",
        { class: "wheel-key" },
        values.map((v, i) =>
          button(`${i + 1}. ${area(v.areaId)} · ${v[metric] ?? "—"}`, () =>
            open(v.areaId),
          ),
        ),
      ),
    ),
    actions(nav("audit", tr("Assess life areas", "تقييم الجوانب"), "primary")),
  ];
}
function builder() {
  const g = s.goals.find((x) => x.id === editId),
    defaultArea = g?.areaId ?? activeAreas()[0]?.id;
  if (!defaultArea)
    return [
      ...section(
        "builder",
        tr("Create a meaningful goal.", "أنشئ هدفاً ذا معنى."),
      ),
      empty(tr("Add a life area first.", "أضف جانباً أولاً.")),
      nav("audit"),
    ];
  const fields = [
    h(tr("1 · Goal", "١ · الهدف")),
    select(
      "areaId",
      tr("Life area", "جانب الحياة"),
      defaultArea,
      areas().concat(
        g && !activeAreas().some((a) => a.id === g.areaId)
          ? [[g.areaId, area(g.areaId)]]
          : [],
      ),
    ),
    input(
      "parentGoalId",
      tr("Main goal · same area", "الهدف الرئيسي · نفس الجانب"),
      {
        value: g?.parentGoalId || "",
        choices: [
          ["", tr("Independent main goal", "هدف رئيسي مستقل")],
          ...s.goals
            .filter((v) => v !== g && !v.parentGoalId)
            .map((v) => [v.id, area(v.areaId) + " · " + v.title]),
        ],
      },
    ),
    select(
      "type",
      tr("Goal type", "نوع الهدف"),
      g?.type ?? "qualitative",
      types(),
    ),
    text("title", tr("Goal title", "عنوان الهدف"), g?.title, true, true),
    h(tr("2 · Measure", "٢ · القياس")),
    text(
      "indicator",
      tr("Success indicator", "مؤشر النجاح"),
      g?.indicator,
      true,
      true,
    ),
    h(tr("3 · Timing and capacity", "٣ · الوقت والقدرة")),
    dt("start", tr("Start date", "تاريخ البداية"), g?.start ?? first()),
    dt("end", tr("Target date", "التاريخ المستهدف"), g?.end ?? endYear()),
    select(
      "priority",
      tr("Priority", "الأولوية"),
      g?.priority ?? 2,
      choice(
        ["1", "Low", "منخفضة"],
        ["2", "Medium", "متوسطة"],
        ["3", "High", "عالية"],
      ),
    ),
    num(
      "minutes",
      tr("Minutes per occurrence", "الدقائق لكل مرة"),
      g?.minutes ?? 30,
      1,
      1440,
    ),
    num(
      "cost",
      tr("Cost per occurrence", "التكلفة لكل مرة"),
      g?.cost ?? 0,
      0,
      1e12,
      0.01,
    ),
    h(tr("4 · Repeat", "٤ · التكرار")),
    select("cycle", tr("Repeat", "التكرار"), g?.cycle ?? "weekly", periods()),
    num(
      "frequency",
      tr("Units per period", "عدد الوحدات في الفترة"),
      g?.frequency ?? 1,
      1,
      1000000,
    ),
    input("once", tr("One date only (optional)", "تاريخ واحد فقط (اختياري)"), {
      type: "date",
      value: g?.rule?.once,
    }),
    ...["days", "months", "quarters"].map((k, i) =>
      el(
        "fieldset",
        { class: "wide picks" },
        el(
          "legend",
          {},
          [
            tr("Weekdays", "أيام الأسبوع"),
            tr("Months", "الشهور"),
            tr("Quarters", "الأرباع"),
          ][i],
        ),
        Array.from({ length: [7, 12, 4][i] }, (_, j) => {
          const v = i ? j + 1 : j;
          return el(
            "label",
            {},
            el("input", {
              type: "checkbox",
              name: k,
              value: v,
              checked: g?.rule?.[k].includes(v),
            }),
            i
              ? String(v)
              : new Intl.DateTimeFormat(s.profile.language, {
                  weekday: "short",
                  timeZone: "UTC",
                }).format(new Date(Date.UTC(2027, 0, 3 + j))),
          );
        }),
      ),
    ),
    p(
      tr(
        "Leave filters empty for all dates. Units are spread across eligible days. Use Daily for every selected day.",
        "اترك الخيارات فارغة لكل التواريخ. توزع الوحدات على الأيام المتاحة. اختر يومياً لكل يوم محدد.",
      ),
    ),
    text(
      "unit",
      tr("Unit (e.g. books or sessions)", "الوحدة (مثل كتاب أو جلسة)"),
      g?.unit,
    ),
    text(
      "current",
      tr("Current value / situation", "القيمة / الوضع الحالي"),
      g?.current,
    ),
    text(
      "target",
      tr("Target value / situation", "القيمة / الوضع المستهدف"),
      g?.target,
    ),
    ta(
      "steps",
      tr("Milestone steps (one per line)", "مراحل الهدف (كل مرحلة في سطر)"),
      g?.steps.join("\n"),
    ),
    ta("resources", tr("Resources & support", "الموارد والدعم"), g?.resources),
    ta("challenges", tr("Challenges", "التحديات"), g?.challenges),
  ];
  const f = form(
    fields,
    (f) => {
      const x = vals(f, ["priority", "minutes", "cost", "frequency"]);
      x.steps = x.steps
        .split("\n")
        .map((t) => t.trim())
        .filter(Boolean);
      if (x.type === "numeric") {
        if (x.current.trim() === "" || x.target.trim() === "")
          throw Error("Required text");
        x.current = Number(x.current);
        x.target = Number(x.target);
      }
      const data = new FormData(f),
        rule = { once: x.once };
      for (const key of ["days", "months", "quarters"])
        rule[key] = data.getAll(key).map(Number);
      if (x.type === "milestone") {
        x.frequency = 1;
        x.cycle = "weekly";
      }
      x.rule =
        rule.once ||
        rule.days.length ||
        rule.months.length ||
        rule.quarters.length ||
        (x.type !== "milestone" &&
          (x.cycle !== "weekly" || x.frequency !== 1 || x.type === "habit"))
          ? rule
          : null;
      if (x.rule && !C.dates({ rule: x.rule }, x.start, x.end).length)
        throw Error("Invalid schedule");
      if (x.type !== "milestone") x.steps = [];
      change((d) => {
        if (g) C.editGoal(d, g.id, x);
        else {
          C.goal(d, x);
          delete d.goalDraft;
        }
      });
      editId = null;
      go("goals");
    },
    g ? tr("Save changes", "حفظ التعديلات") : tr("Create goal", "إنشاء الهدف"),
    [nav("goals", tr("Cancel", "إلغاء"))],
  );
  const applyType = () => {
    const type = f.elements.type.value;
    for (const [k, show] of [
      ["cycle", type !== "milestone"],
      ["frequency", type !== "milestone"],
      ["steps", type === "milestone"],
    ])
      f.elements[k].closest("label").hidden = !show;
    for (const k of ["current", "target"]) {
      f.elements[k].type = type === "numeric" ? "number" : "text";
      f.elements[k].step = "any";
      f.elements[k].required = type === "numeric";
    }
  };
  f.elements.type.addEventListener("change", applyType);
  if (!g && s.goalDraft) {
    for (const c of f.elements)
      if (c.name && Object.hasOwn(s.goalDraft, c.name)) {
        const values = s.goalDraft[c.name];
        if (c.type === "checkbox") c.checked = values.includes(c.value);
        else c.value = values[0] ?? "";
      }
  }
  if (!g) {
    f.addEventListener("input", () => {
      try {
        const data = new FormData(f);
        change(
          (d) =>
            (d.goalDraft = Object.fromEntries(
              [...data.keys()].map((k) => [k, data.getAll(k)]),
            )),
          null,
          false,
        );
      } catch (e) {
        error(e);
      }
    });
    f.append(
      actions(
        button(tr("Save draft and exit", "حفظ المسودة والخروج"), () => {
          f.dispatchEvent(new Event("input"));
          go("home");
        }),
        button(tr("Discard draft", "حذف المسودة"), () => {
          if (confirm(tr("Clear this draft?", "حذف المسودة؟")))
            change((d) => delete d.goalDraft);
        }),
      ),
    );
  }
  applyType();
  return [
    ...section(
      "builder",
      tr(
        "Choose a goal type, success measure and a realistic commitment.",
        "اختر نوع الهدف ومؤشر النجاح والتزاماً واقعياً.",
      ),
    ),
    card(
      h(g ? tr("Edit goal", "تعديل الهدف") : tr("New goal", "هدف جديد")),
      p(
        tr(
          "Starter suggestions are optional and editable. No goals are created automatically.",
          "الاقتراحات اختيارية وقابلة للتعديل. لا يتم إنشاء أهداف تلقائياً.",
        ),
        "hint",
      ),
      button(tr("Use an area suggestion", "استخدم اقتراحاً للجانب"), () => {
        const a = s.areas.find((a) => a.id === f.elements.areaId.value);
        const v = C.suggestions[a?.key];
        if (v) f.elements.title.value = v[s.profile.language === "ar" ? 1 : 0];
        else
          showToast(
            tr(
              "Write your own title for this area.",
              "اكتب عنواناً خاصاً بهذا الجانب.",
            ),
          );
      }),
      f,
    ),
    notice(
      tr(
        "Saving edits clears unreported tasks. Generate a new plan afterwards. Recorded measures are locked to protect history.",
        "يُزيل التعديل المهام غير المسجّلة. أعد إنشاء الخطة بعد الحفظ. تُحمى مقاييس الأهداف التي لها سجل من التغيير.",
      ),
    ),
  ];
}
function vision() {
  return [
    ...section(
      "vision",
      tr(
        "Describe what you want your year to feel like.",
        "صف كيف تريد أن يكون عامك.",
      ),
    ),
    card(
      form(
        [ta("vision", tr("My annual vision", "رؤيتي السنوية"), s.vision)],
        (f) => change((d) => C.setVision(d, V(f).vision)),
      ),
      actions(nav("goals")),
    ),
  ];
}
function warnings() {
  return (s.planWarnings ?? []).length
    ? card(
        h(tr("Scheduling limits", "حدود الجدولة")),
        p(
          tr(
            "These occurrences did not fit your time, energy or budget. They are not forced into the next period.",
            "هذه المرات لم تتناسب مع وقتك أو طاقتك أو ميزانيتك. لا يتم ترحيلها تلقائياً.",
          ),
        ),
        (s.planWarnings ?? []).map((w) =>
          p(
            `${goalName(w.goalId)}: ${w.unscheduled} ${tr("unscheduled", "غير مجدولة")}`,
            "notice",
          ),
        ),
      )
    : null;
}
function goals() {
  const visible = s.goals.filter(
    (g) =>
      (!filters.area || filters.area === g.areaId) &&
      (!filters.active || !g.archived),
  );
  const sorted = s.areas.flatMap((a) =>
    visible
      .filter((g) => g.areaId === a.id)
      .sort(
        (a, b) =>
          (a.parentGoalId || a.id).localeCompare(b.parentGoalId || b.id) ||
          Number(!!a.parentGoalId) - Number(!!b.parentGoalId),
      ),
  );
  return [
    actions(nav("vision"), nav("planner"), nav("progress")),
    ...section(
      "goals",
      tr(
        "Your goals and a plan that fits your time and energy.",
        "التزاماتك وخطة تراعي قدرتك.",
      ),
    ),
    card(
      h(tr("Generate a planning window", "إنشاء فترة تخطيط")),
      p(
        tr(
          "Replaces only unreported planned tasks inside the selected future window. Recorded tasks are preserved.",
          "يستبدل فقط المهام المخططة غير المسجلة ضمن الفترة المستقبلية المختارة. يحافظ على المهام المسجلة.",
        ),
        "hint",
      ),
      form(
        [
          dt("from", tr("From", "من"), first()),
          dt("to", tr("To", "إلى"), endYear()),
        ],
        (f) => {
          const { from, to } = V(f);
          generate(from, to);
        },
        tr("Generate plan", "إنشاء الخطة"),
      ),
      actions(nav("quarter"), nav("month"), nav("week"), nav("habits")),
    ),
    warnings(),
    card(
      row(
        h(tr("Your goals", "أهدافك")),
        button(
          tr("Add goal", "إضافة هدف"),
          () => {
            editId = null;
            go("builder");
          },
          "primary",
        ),
      ),
      actions(
        input("filter", tr("Life area", "جانب الحياة"), {
          choices: [
            ["", tr("All areas", "كل الجوانب")],
            ...s.areas.map((a) => [a.id, area(a.id)]),
          ],
          value: filters.area || "",
          onchange: (e) => {
            filters.area = e.target.value;
            render();
          },
        }),
        button(
          filters.active
            ? tr("Include archived", "إظهار المؤرشفة")
            : tr("Active only", "النشطة فقط"),
          () => {
            filters.active = !filters.active;
            render();
          },
        ),
      ),
      sorted.length
        ? sorted.map((g, i) =>
            el(
              "article",
              { class: g.parentGoalId ? "list-item supporting" : "list-item" },
              sorted[i - 1]?.areaId !== g.areaId ? h(area(g.areaId)) : null,
              row(
                el("h3", {}, g.title),
                el(
                  "span",
                  { class: "badge" },
                  g.archived ? tr("Archived", "مؤرشف") : area(g.areaId),
                ),
              ),
              relations(g),
              result(C.summary(s, g, g.start, g.end)),
              p(
                `${types().find((x) => x[0] === g.type)?.[1]} · ${g.start} → ${g.end} · ${tr("Priority", "الأولوية")} ${g.priority}`,
                "muted",
              ),
              p(`${tr("Success indicator", "مؤشر النجاح")}: ${g.indicator}`),
              g.type === "habit"
                ? p(
                    `${tr("Original target", "الهدف الأصلي")}: ${g.frequency} ${g.unit || ""} · ${periods().find((x) => x[0] === (g.cycle ?? "weekly"))[1]}`,
                  )
                : null,
              p(
                `${g.minutes} ${tr("min / occurrence", "دقيقة لكل مرة")} · ${tr("Cost", "التكلفة")}: ${g.cost}`,
                "muted",
              ),
              g.type === "numeric"
                ? p(`${g.current} → ${g.target}`)
                : p([g.current, g.target].filter(Boolean).join(" → ")),
              g.steps.length ? p(g.steps.join("\n"), "preline") : null,
              g.resources
                ? p(`${tr("Resources", "الموارد")}: ${g.resources}`)
                : null,
              g.challenges
                ? p(`${tr("Challenges", "التحديات")}: ${g.challenges}`)
                : null,
              actions(
                button(tr("Edit", "تعديل"), () => {
                  editId = g.id;
                  go("builder");
                }),
                button(
                  g.archived
                    ? tr("Reactivate", "إعادة تفعيل")
                    : tr("Archive", "أرشفة"),
                  () => {
                    if (
                      confirm(
                        tr(
                          "Change goal archive status? Planned tasks may be removed.",
                          "تغيير حالة الأرشفة؟ قد تُحذف المهام المخططة.",
                        ),
                      )
                    )
                      change((d) => C.archiveGoal(d, g.id, !g.archived));
                  },
                ),
                button(
                  tr("Delete", "حذف"),
                  () => {
                    if (
                      confirm(
                        tr(
                          "Delete this goal and its unreported tasks?",
                          "حذف الهدف ومهامه غير المسجلة؟",
                        ),
                      )
                    )
                      change((d) => C.deleteGoal(d, g.id));
                  },
                  "danger",
                ),
              ),
            ),
          )
        : empty(
            tr(
              "No goals yet. Start with one that matters.",
              "لا توجد أهداف بعد. ابدأ بهدف مهم لك.",
            ),
          ),
    ),
  ];
}
function taskCard(t) {
  const g = s.goals.find((x) => x.id === t.goalId);
  const measured = s.progressEntries?.find(
    (x) => x.goalId === g.id && x.date === t.date,
  );
  const allow = () =>
    t.amount == null ||
    confirm(
      tr(
        "Replace the recorded amount with status only?",
        "استبدال الكمية المسجلة بالحالة فقط؟",
      ),
    );
  const states = ["planned", ...C.statuses].map((k) => [k, T(k)]);
  return el(
    "article",
    { class: "task" },
    row(
      el("h3", {}, t.title + (t.quantity > 1 ? " × " + t.quantity : "")),
      el("span", { class: "badge" }, T(t.status)),
    ),
    p(
      `${t.date} · ${area(t.areaId)} · ${t.minutes} ${tr("min", "دقيقة")} · ${tr("Cost", "التكلفة")} ${t.cost}`,
      "muted",
    ),
    p(
      `${t.indicator}${t.target === null ? "" : ": " + Number(t.target.toFixed(2))}`,
    ),
    measured ? p(measured.value + " " + g.unit) : null,
    g.archived
      ? null
      : el(
          "details",
          {},
          el("summary", {}, tr("Record achievement", "سجل إنجازاً")),
          actualForm(g, t.date),
        ),
    t.amount != null
      ? p(tr("Recorded units", "الوحدات المسجّلة") + " · " + t.amount)
      : null,
    !g.archived && t.status !== "completed"
      ? button(
          tr("Mark completed", "تم الإنجاز"),
          () =>
            allow() &&
            change((d) => C.record(d, t.id, "completed", t.notes ?? "")),
          "primary",
        )
      : null,
    g.archived
      ? null
      : form(
          [
            select("status", tr("Status", "الحالة"), t.status, states),
            text("notes", tr("Notes", "ملاحظات"), t.notes),
          ],
          (f) => {
            const x = V(f);
            change((d) => {
              if (x.status === t.status) {
                d.tasks.find((v) => v.id === t.id).notes = x.notes;
                return;
              }
              if (!allow()) throw Error(tr("No changes", "لا تغييرات"));
              if (x.status === "planned" && t.extra) {
                d.tasks = d.tasks.filter((v) => v.id !== t.id);
                return;
              }
              if (x.status === "planned") {
                const task = d.tasks.find((v) => v.id === t.id);
                delete task.amount;
                task.status = "planned";
                task.notes = x.notes;
              } else C.record(d, t.id, x.status, x.notes);
            });
          },
          tr("Save status", "حفظ الحالة"),
        ),
  );
}
const weekStart = (d) => C.addDays(d, -((C.date(d).getUTCDay() + 6) % 7));
function lowerPeriods(k, selected) {
  let days = [],
    next;
  if (k === "quarter") {
    next = "month";
    days = [1, 2, 3].map(
      (i) =>
        selected.slice(0, 5) +
        String((+selected.at(-1) - 1) * 3 + i).padStart(2, "0"),
    );
  } else if (k === "month") {
    next = "week";
    const [a, b] = C.bounds("monthly", selected + "-01");
    for (let d = weekStart(a); d <= b; d = C.addDays(d, 7)) days.push(d);
  } else if (k === "week") {
    next = "habits";
    days = Array.from({ length: 7 }, (_, i) =>
      C.addDays(weekStart(selected), i),
    );
  } else return nav("week");
  return actions(
    ...days.map((day) =>
      button(day, () => {
        filters[next === "habits" ? "day" : next] = day;
        go(next);
      }),
    ),
  );
}
function planScreen(k) {
  let selected, field, groupKey, groupsMap;
  const tasks = s.tasks;
  if (k === "quarter") {
    selected = filters.quarter;
    const years = [
      ...new Set([
        "2027",
        ...tasks.map((t) => t.date.slice(0, 4)),
        selected.slice(0, 4),
      ]),
    ].sort();
    field = select(
      "period",
      tr("Quarter", "الربع"),
      selected,
      years.flatMap((y) =>
        [1, 2, 3, 4].map((q) => [
          `${y}-Q${q}`,
          `${y} · ${tr("Q", "الربع ")}${q}`,
        ]),
      ),
    );
    groupsMap = tasks.filter((t) => t.quarter === selected);
    groupKey = "month";
  } else if (k === "month") {
    selected = filters.month;
    field = input("period", tr("Month", "الشهر"), {
      type: "month",
      value: selected,
      required: true,
    });
    groupsMap = tasks.filter((t) => t.month === selected);
    groupKey = "week";
  } else if (k === "week") {
    selected = filters.week;
    field = dt(
      "period",
      tr("Choose any day in the week", "اختر أي يوم في الأسبوع"),
      selected,
    );
    groupsMap = tasks.filter((t) => t.week === weekStart(selected));
    groupKey = "date";
  } else {
    selected = filters.day;
    field = dt("period", tr("Day", "اليوم"), selected);
    groupsMap = tasks.filter((t) => t.date === selected);
    groupKey = "date";
  }
  const grouped = groupsMap.reduce(
    (a, t) => ((a[t[groupKey]] ??= []).push(t), a),
    Object.create(null),
  );
  return [
    ...section(
      k,
      tr(
        "Work at your own pace. Record what happened, including rest.",
        "اعمل وفق وتيرتك. سجّل ما حدث، بما في ذلك الراحة.",
      ),
    ),
    card(
      lowerPeriods(k, selected),
      form(
        [field],
        (f) => {
          filters[k === "habits" ? "day" : k] = V(f).period;
          go(k);
          render();
        },
        tr("Show period", "عرض الفترة"),
      ),
      k === "week"
        ? p(
            `${weekStart(selected)} → ${C.addDays(weekStart(selected), 6)}`,
            "muted",
          )
        : null,
      row(
        p(`${groupsMap.length} ${tr("occurrences", "مهام / عادات")}`, "stat"),
        p(
          `${groupsMap.reduce((n, t) => n + (t.extra ? 0 : t.minutes), 0)} ${tr("planned minutes", "دقيقة مخططة")}`,
          "muted",
        ),
      ),
      actions(
        nav("planner", tr("Generate / update plan", "إنشاء / تحديث الخطة")),
      ),
    ),
    ...Object.entries(grouped).map(([label, ts]) =>
      card(
        h(label),
        k === "habits"
          ? null
          : button(
              title({ quarter: "month", month: "week", week: "habits" }[k]),
              () => {
                filters[groupKey === "date" ? "day" : groupKey] = label;
                go({ quarter: "month", month: "week", week: "habits" }[k]);
              },
            ),
        k === "week" || k === "habits"
          ? ts.map(taskCard)
          : el(
              "details",
              {},
              el("summary", {}, ts.length + " · " + tr("Tasks", "المهام")),
              ts.map((t) => p(t.date + " · " + t.title + " · " + T(t.status))),
            ),
      ),
    ),
    groupsMap.length
      ? null
      : empty(
          tr(
            "No scheduled items in this period. Choose another date or generate a plan from your goals.",
            "لا توجد عناصر مجدولة في هذه الفترة. اختر تاريخاً آخر أو أنشئ خطة من أهدافك.",
          ),
        ),
    warnings(),
  ];
}
function historyItem(t, g) {
  return el(
    "div",
    { class: "list-item" },
    p(
      t.date +
        " · " +
        T(t.status) +
        " · " +
        (g.type === "numeric" ? "" : C.credit(t) + " " + (g.unit || "")) +
        " " +
        (t.notes || ""),
    ),
    actions(
      button(title("habits"), () => {
        filters.day = t.date;
        go("habits");
      }),
      g.archived
        ? null
        : button(
            tr("Clear record", "مسح التسجيل"),
            () => {
              if (
                confirm(
                  tr(
                    "Remove this achievement and its notes?",
                    "مسح الإنجاز وملاحظاته؟",
                  ),
                )
              )
                change((d) => {
                  if (t.extra) d.tasks = d.tasks.filter((v) => v.id !== t.id);
                  else {
                    const row = d.tasks.find((v) => v.id === t.id);
                    delete row.amount;
                    delete row.notes;
                    row.status = "planned";
                  }
                });
            },
            "danger",
          ),
    ),
  );
}
function live(g) {
  const anchor =
    localDay() < g.start ? g.start : localDay() > g.end ? g.end : localDay();
  const [a, b] =
    g.type === "habit"
      ? C.bounds(g.cycle ?? "weekly", anchor)
      : [g.start, g.end];
  const rows = s.tasks
    .filter((t) => t.goalId === g.id && t.status !== "planned")
    .sort((a, b) => b.date.localeCompare(a.date));
  return [
    [p(a + " → " + b), result(C.summary(s, g, a, b))],
    rows.length
      ? el(
          "details",
          {},
          el("summary", {}, tr("Activity history", "سجل النشاط")),
          rows.map((t) => historyItem(t, g)),
        )
      : null,
  ];
}
function description(g) {
  const parts = [
    periods().find((x) => x[0] === (g.cycle || "weekly"))[1] +
      " × " +
      g.frequency,
  ];
  if (g.type === "milestone")
    parts[0] = tr("One completion per step", "إنجاز واحد لكل مرحلة");
  if (g.rule) {
    const { once, days, months, quarters } = g.rule;
    if (once) parts.push(once);
    if (days.length)
      parts.push(
        days
          .map((i) =>
            new Intl.DateTimeFormat(s.profile.language, {
              weekday: "short",
              timeZone: "UTC",
            }).format(new Date(Date.UTC(2027, 0, 3 + i))),
          )
          .join(" / "),
      );
    if (months.length) parts.push(tr("Months ", "الشهور ") + months.join(", "));
    if (quarters.length)
      parts.push(tr("Quarters ", "الأرباع ") + quarters.join(", "));
  }
  return p(parts.join(" · "), "hint");
}
function relations(g) {
  const main = s.goals.find((x) => x.id === g.parentGoalId);
  const children = s.goals.filter((x) => x.parentGoalId === g.id);
  return [
    description(g),
    main ? p(tr("Supports ", "يدعم ") + main.title) : null,
    children.length
      ? el(
          "details",
          {},
          el(
            "summary",
            {},
            tr(
              "Supporting goals · measured separately",
              "أهداف داعمة · قياس مستقل",
            ),
          ),
          children.map((x) => result(C.summary(s, x, x.start, x.end))),
        )
      : null,
    g.archived
      ? null
      : el(
          "details",
          {
            open:
              route === "progress" &&
              new URLSearchParams(location.hash.split("?")[1]).get("goal") ===
                g.id
                ? true
                : null,
          },
          el("summary", {}, tr("Record achievement", "سجل إنجازاً")),
          actualForm(g),
        ),
    route === "goals"
      ? button(title("progress"), () => {
          location.hash = "progress?goal=" + encodeURIComponent(g.id);
        })
      : null,
  ];
}
function actualForm(g, chosen) {
  const numeric = g.type === "numeric",
    binary = ["milestone", "qualitative"].includes(g.type),
    day =
      chosen ??
      (localDay() < g.start
        ? g.start
        : localDay() > g.end
          ? g.end
          : localDay());
  const f = form(
    [
      g.type === "milestone"
        ? select(
            "date",
            tr("Milestone", "المرحلة"),
            C.milestones(g).has(day) ? day : [...C.milestones(g).keys()][0],
            [...C.milestones(g)].map(([d, i]) => [
              d,
              d + " · " + (g.steps[i] || g.title),
            ]),
          )
        : dt("date", tr("Date", "التاريخ"), day),
      binary
        ? select(
            "value",
            tr("Completion", "الإنجاز"),
            "0",
            choice(
              ["0", "Not complete", "غير مكتمل"],
              ["1", "Complete", "مكتمل"],
            ),
          )
        : num(
            "value",
            tr("Actual value", "القيمة الفعلية") +
              " · " +
              (g.unit || g.indicator),
            "",
            numeric ? -1e12 : 0,
            1e12,
            "any",
          ),
      ta("notes", tr("Notes", "ملاحظات")),
    ],
    (f) => {
      const x = vals(f, ["value"]);
      change((d) =>
        numeric
          ? C.logProgress(d, g.id, x.value, x.date, x.notes)
          : C.logActual(d, g, x.date, x.value, x.notes),
      );
    },
    tr("Save daily value", "حفظ قيمة اليوم"),
  );
  const c = f.elements.date;
  c.min = g.start;
  c.max = g.end;
  const preview = el("div", { "aria-live": "polite" });
  c.onchange = () => {
    if (!c.value || !c.validity.valid) return;
    if (g.type === "habit") {
      const [a, b] = C.bounds(g.cycle ?? "weekly", c.value);
      preview.replaceChildren(p(a + " → " + b), result(C.summary(s, g, a, b)));
    }
    const t = numeric
      ? (s.progressEntries ?? [])
          .slice()
          .reverse()
          .find((t) => t.goalId === g.id && t.date === c.value)
      : s.tasks.find(
          (t) =>
            t.goalId === g.id && t.date === c.value && t.status !== "planned",
        );
    f.elements.value.value = binary
      ? Number(t?.status === "completed")
      : t
        ? numeric
          ? t.value
          : C.credit(t)
        : "";
    f.elements.notes.value = t?.notes ?? "";
  };
  c.onchange();
  return [
    preview,
    g.type === "habit"
      ? p(
          tr(
            "Targets are spread across calendar periods. Even a shortened first or last period carries the full target.",
            "تُوزَّع الوحدات على أيام الفترة التقويمية. يبقى الهدف كاملاً حتى لو قصرت الفترة الأولى أو الأخيرة.",
          ),
          "hint",
        )
      : null,
    p(
      tr(
        "Saving replaces the value for this date.",
        "يستبدل الحفظ القيمة المسجّلة لهذا التاريخ.",
      ),
      "hint",
    ),
    f,
  ];
}
function comparison() {
  const [a, b] = C.bounds(filters.comparison, filters.anchor);
  return [C.bounds(filters.comparison, C.addDays(a, -1)), [a, b]].map(
    ([start, end]) =>
      el(
        "details",
        { open: true },
        el("summary", {}, start + " → " + end),
        s.goals
          .map((g) => C.summary(s, g, start, end))
          .filter(Boolean)
          .map(result),
      ),
  );
}
function progress() {
  return [
    card(
      h(tr("Compare periods", "مقارنة الفترات")),
      form(
        [
          select(
            "period",
            tr("Period", "الفترة"),
            filters.comparison || "monthly",
            periods(),
          ),
          dt("anchor", tr("As of", "حتى"), filters.anchor || localDay()),
        ],
        (f) => {
          filters.comparison = V(f).period;
          filters.anchor = V(f).anchor;
          render();
        },
        tr("Compare", "قارن"),
      ),
      filters.comparison ? comparison() : null,
    ),
    actions(
      nav("reviews"),
      nav("letter"),
      nav("progress", tr("All goals", "كل الأهداف")),
    ),
    ...section(
      "progress",
      tr(
        "Measure change without comparing yourself to anyone else.",
        "قس التغيير دون مقارنة نفسك بأي شخص آخر.",
      ),
    ),
    s.goals.length
      ? null
      : empty(
          tr(
            "Create a goal to start tracking progress.",
            "أنشئ هدفاً لبدء متابعة التقدم.",
          ),
        ),
    ...s.goals
      .filter((g) => {
        const key = new URLSearchParams(location.hash.split("?")[1]).get(
          "goal",
        );
        return !key || g.id === key;
      })
      .map((g) => {
        const last = C.latestProgress(s, g.id),
          entries = (s.progressEntries ?? [])
            .filter((p) => p.goalId === g.id)
            .slice()
            .reverse()
            .sort((a, b) => b.date.localeCompare(a.date));
        return card(
          row(
            h(g.title),
            el(
              "span",
              { class: "badge" },
              g.archived ? tr("Archived", "مؤرشف") : area(g.areaId),
            ),
          ),
          p(g.indicator, "muted"),
          relations(g),
          ...live(g),
          g.type === "numeric" && last
            ? el(
                "div",
                {},
                p(`${last.percent.toFixed(1)}%`, "stat"),
                el(
                  "div",
                  {
                    class: "progress",
                    role: "progressbar",
                    "aria-label": g.title,
                    "aria-valuenow": last.percent,
                    "aria-valuemin": 0,
                    "aria-valuemax": 100,
                  },
                  el("span", { style: `width:${last.percent}%` }),
                ),
                p(`${last.date} · ${last.value}`, "muted"),
              )
            : null,
          g.type === "numeric"
            ? p(
                `${tr("Baseline", "القيمة الأولية")}: ${g.current} → ${tr("Target", "المستهدف")}: ${g.target}`,
              )
            : null,
          entries.length
            ? el(
                "details",
                {},
                el(
                  "summary",
                  {},
                  g.type === "numeric"
                    ? tr("Progress history", "سجل التقدم")
                    : tr("Earlier estimates", "تقديرات سابقة"),
                ),
                entries.map((x) =>
                  el(
                    "div",
                    { class: "list-item" },
                    row(
                      p(`${x.date} · ${x.value} · ${x.percent.toFixed(1)}%`),
                      button(
                        tr("Delete entry", "حذف التسجيل"),
                        () => {
                          if (
                            confirm(
                              tr("Delete this entry?", "حذف هذا التسجيل؟"),
                            )
                          )
                            change((d) => C.removeProgress(d, x.id));
                        },
                        "danger",
                      ),
                    ),
                    p(x.notes, "preline"),
                  ),
                ),
              )
            : null,
        );
      }),
    actions(nav("builder")),
  ];
}
function reviewBounds(period, day) {
  const d = C.date(day),
    y = d.getUTCFullYear(),
    m = d.getUTCMonth();
  if (period === "daily") return [day, day];
  if (period === "weekly") {
    const a = weekStart(day);
    return [a, C.addDays(a, 6)];
  }
  if (period === "annual") return [`${y}-01-01`, `${y}-12-31`];
  const start = period === "quarterly" ? Math.floor(m / 3) * 3 : m;
  const end = start + (period === "quarterly" ? 3 : 1);
  return [
    C.iso(new Date(Date.UTC(y, start, 1))),
    C.iso(new Date(Date.UTC(y, end, 0))),
  ];
}
function dueReviews() {
  const day = localDay();
  const due = periods().filter(([k]) => {
    const [from, to] = C.bounds(k, day);
    return (
      day === to &&
      !s.reviews.some((r) => r.period === k && r.from === from && r.to === to)
    );
  });
  return due.length
    ? card(
        h(tr("Reviews due today", "مراجعات مستحقة اليوم")),
        actions(
          ...due.map(([k, label]) =>
            button(label, () => {
              location.hash = "reviews?period=" + k;
            }),
          ),
        ),
      )
    : null;
}
function reviews() {
  const f = form(
    [
      select(
        "period",
        tr("Review frequency", "نوع المراجعة"),
        "weekly",
        periods(),
      ),
      dt(
        "anchor",
        tr("Choose a day in the period", "اختر يوماً ضمن الفترة"),
        localDay(),
      ),
      dt("from", tr("From", "من"), weekStart(localDay())),
      dt("to", tr("To", "إلى"), C.addDays(weekStart(localDay()), 6)),
      ta(
        "notes",
        tr(
          "Wins, challenges and next steps",
          "الإنجازات والتحديات والخطوات التالية",
        ),
      ),
    ],
    (f) => {
      const x = V(f);
      change((d) => C.review(d, x.period, x.from, x.to, x.notes));
    },
    tr("Save review", "حفظ المراجعة"),
  );
  const setDates = () => {
    if (!f.elements.anchor.value) return;
    const [a, b] = reviewBounds(
      f.elements.period.value,
      f.elements.anchor.value,
    );
    f.elements.from.value = a;
    f.elements.to.value = b;
  };
  f.elements.anchor.addEventListener("change", setDates);
  f.elements.period.addEventListener("change", setDates);
  const selected = new URLSearchParams(location.hash.split("?")[1]).get(
    "period",
  );
  if (C.cycles.includes(selected)) {
    f.elements.period.value = selected;
    setDates();
  }
  const preview = el(
    "details",
    {},
    el("summary", {}, tr("Preview results", "معاينة النتائج")),
  );
  const refresh = () => {
    try {
      const { period, from, to } = V(f),
        r = C.review(structuredClone(s), period, from, to);
      preview.replaceChildren(
        el("summary", {}, tr("Preview results", "معاينة النتائج")),
        p(from + " → " + to),
        ...r.results.map(result),
      );
    } catch {
      preview.replaceChildren(p(tr("Check dates", "راجع التواريخ")));
    }
  };
  f.addEventListener("change", refresh);
  refresh();
  return [
    dueReviews(),
    actions(nav("letter"), nav("progress")),
    ...section(
      "reviews",
      tr(
        "Reflect daily, weekly, monthly, quarterly or annually.",
        "راجع تقدمك يومياً أو أسبوعياً أو شهرياً أو ربعياً أو سنوياً.",
      ),
    ),
    card(
      f,
      preview,
      p(
        tr(
          "Habits count units due in the selected dates. Numeric goals show the latest reading through the end date. Other goals show cumulative completion through the end date.",
          "تُحسب للعادات الوحدات المستحقة ضمن التواريخ المختارة. تعرض الأهداف الرقمية آخر قراءة في الفترة، وتعرض الأهداف الأخرى الإنجاز التراكمي حتى نهايتها.",
        ),
        "hint",
      ),
      notice(
        tr(
          "Scheduled task completion = (completed + half of partial) ÷ all scheduled tasks. This is not original goal achievement or a life score.",
          "نسبة إنجاز المهام المجدولة = (المكتمل + نصف المكتمل جزئياً) ÷ جميع المهام المجدولة. ليست نسبة تحقيق الهدف الأصلي أو مقياساً للحياة.",
        ),
      ),
    ),
    card(
      h(tr("Saved review snapshots", "المراجعات المحفوظة")),
      s.reviews.length
        ? s.reviews
            .slice()
            .reverse()
            .map((r) =>
              el(
                "article",
                { class: "list-item" },
                row(
                  el("h3", {}, periods().find((x) => x[0] === r.period)?.[1]),
                  el("span", { class: "badge" }, `${r.from} → ${r.to}`),
                ),
                r.results
                  ? r.results.map(result)
                  : notice(
                      tr(
                        "Earlier review · original calculation retained",
                        "مراجعة سابقة · احتُفظ بطريقة الحساب الأصلية",
                      ),
                    ),
                h(tr("Scheduled completion", "إنجاز المهام المجدولة")),
                p(
                  r.completion === null
                    ? tr("No completion ratio yet", "لا توجد نسبة إنجاز بعد")
                    : `${r.completion.toFixed(1)}%`,
                  "stat",
                ),
                p(
                  [
                    ...Object.entries(r.counts).map(
                      ([k, v]) => `${T(k)}: ${v}`,
                    ),
                    `${tr("Unreported", "غير مسجلة")}: ${r.unreported}`,
                  ].join(" · "),
                  "muted",
                ),
                p(r.notes, "preline"),
              ),
            )
        : empty(tr("No reviews saved yet.", "لا توجد مراجعات محفوظة بعد.")),
    ),
  ];
}
function letter() {
  return [
    ...section(
      "letter",
      tr(
        "Write something meaningful for a future version of yourself.",
        "اكتب شيئاً ذا معنى لنفسك في المستقبل.",
      ),
    ),
    card(
      form(
        [
          dt("openOn", tr("Opening date", "تاريخ الفتح"), endYear()),
          ta("body", tr("Dear future me…", "إلى نفسي المستقبلية…"), "", true),
        ],
        (f) => {
          const x = V(f);
          change((d) => C.letter(d, x.body, x.openOn));
        },
        tr("Seal letter", "إغلاق الرسالة"),
      ),
      notice(
        tr(
          "The opening date is a gentle interface lock, not encryption. Your backup contains the letter text.",
          "تاريخ الفتح قيد في الواجهة وليس تشفيراً. النسخة الاحتياطية تحتوي نص الرسالة.",
        ),
      ),
    ),
    card(
      h(tr("Your letters", "رسائلك")),
      s.letters.length
        ? s.letters.map((l) => {
            const body = C.readLetter(s, l.id, localDay());
            return el(
              "article",
              { class: "list-item" },
              row(
                el("h3", {}, `${tr("Open on", "تفتح في")} ${l.openOn}`),
                el(
                  "span",
                  { class: "badge" },
                  body === null
                    ? tr("Sealed", "مغلقة")
                    : tr("Ready to open", "جاهزة للفتح"),
                ),
              ),
              body === null
                ? p(
                    tr("Come back on the opening date.", "عد في تاريخ الفتح."),
                    "muted",
                  )
                : el(
                    "details",
                    {},
                    el("summary", {}, tr("Read letter", "قراءة الرسالة")),
                    p(body, "preline"),
                  ),
              actions(
                button(
                  tr("Delete letter", "حذف الرسالة"),
                  () => {
                    if (
                      confirm(
                        tr(
                          "Permanently delete this letter?",
                          "حذف هذه الرسالة نهائياً؟",
                        ),
                      )
                    )
                      change((d) => {
                        d.letters = d.letters.filter((x) => x.id !== l.id);
                      });
                  },
                  "danger",
                ),
              ),
            );
          })
        : empty(tr("No letters yet.", "لا توجد رسائل بعد.")),
    ),
  ];
}
function downloadBackup() {
  if (loadError)
    throw Error(
      tr(
        "Saved data could not be read. Restore or reset first.",
        "تعذرت قراءة البيانات المحفوظة. استعد نسخة أو أعد الضبط أولاً.",
      ),
    );
  const blob = new Blob([C.backup(s)], { type: "application/json" }),
    url = URL.createObjectURL(blob),
    a = el("a", {
      href: url,
      download: `Salamiyat-Life-Planner-${localDay()}.json`,
    });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(tr("Backup exported.", "تم تصدير النسخة الاحتياطية."));
}
function downloadActivity() {
  if (loadError) throw Error(tr("Restore data first.", "استعد البيانات أولاً."));
  const quote = (v) => {
    let t = String(v ?? "");
    if (typeof v === "string" && /^[\s]*[=+@-]/.test(t)) t = "'" + t;
    return '"' + t.replaceAll('"', '""') + '"';
  };
  const rows = [
    ["date", "goal", "area", "status", "completion_score", "actual_amount"],
    ...(s.progressEntries ?? []).map((x) => [
      x.date,
      goalName(x.goalId),
      area(s.goals.find((g) => g.id === x.goalId).areaId),
      "measurement",
      "",
      x.value,
    ]),
    ...s.tasks.map((t) => [
      t.date,
      goalName(t.goalId),
      area(t.areaId),
      t.status,
      {
        completed: 1,
        partial: 0.5,
        postponed: 0,
        rest: 0,
        modified: 0,
        cancelled: 0,
        planned: null,
      }[t.status] ?? "",
      t.amount ?? "",
    ]),
  ];
  const url = URL.createObjectURL(
    new Blob(
      ["\ufeff" + rows.map((r) => r.map(quote).join(",")).join("\r\n")],
      { type: "text/csv;charset=utf-8" },
    ),
  );
  const a = el("a", {
    href: url,
    download: `Salamiyat-Activity-${localDay()}.csv`,
  });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function backup() {
  const f = el(
    "form",
    {
      onsubmit: async (e) => {
        e.preventDefault();
        try {
          const file = f.elements.backupFile.files[0];
          if (!file) throw Error(tr("Choose a JSON file.", "اختر ملف JSON."));
          if (file.size > 20 * 1024 * 1024)
            throw Error(
              tr(
                "Backup is larger than 20 MB.",
                "حجم النسخة أكبر من ٢٠ ميغابايت.",
              ),
            );
          const raw = await file.text();
          C.restore(raw);
          if (
            !confirm(
              tr(
                "Replace all current planner data with this backup?",
                "استبدال جميع بيانات المخطط بهذه النسخة؟",
              ),
            )
          )
            return;
          s = store.restore(raw);
          stale = false;
          filters.area = null;
          loadError = false;
          editId = null;
          auditArea = null;
          render();
          showToast(tr("Backup restored.", "تمت استعادة النسخة."));
        } catch (e) {
          error(e);
        }
      },
    },
    el(
      "div",
      { class: "fields" },
      input("backupFile", tr("Choose JSON backup", "اختر نسخة JSON"), {
        type: "file",
        accept: ".json,application/json",
        required: true,
        wide: true,
      }),
    ),
    actions(
      el(
        "button",
        { type: "submit", class: "primary" },
        tr("Validate & restore", "تحقق واستعد"),
      ),
    ),
  );
  return [
    ...section(
      "backup",
      tr(
        "Keep a copy of your planner in a safe place.",
        "احتفظ بنسخة من مخططك في مكان آمن.",
      ),
    ),
    card(
      h(tr("Export your data", "تصدير البيانات")),
      p(
        tr(
          "Download a JSON file containing your profile, plans, assessments, reviews, letters and progress.",
          "نزّل ملف JSON يحوي ملفك الشخصي وخططك وتقييماتك ومراجعاتك ورسائلك وتقدمك.",
        ),
      ),
      button(
        tr("Download JSON backup", "تنزيل نسخة JSON"),
        downloadBackup,
        "primary",
      ),
      button(tr("Export activity CSV", "تصدير النشاط CSV"), downloadActivity),
      p(
        tr(
          "CSV is for analysis only; use JSON for restoration.",
          "ملف CSV للتحليل فقط؛ استخدم JSON للاستعادة.",
        ),
      ),
    ),
    card(
      h(tr("Restore data", "استعادة البيانات")),
      p(
        tr(
          "A valid backup replaces the entire current planner after confirmation. Invalid files leave saved data unchanged.",
          "تستبدل النسخة الصحيحة المخطط الحالي بالكامل بعد التأكيد. لا تغيّر الملفات غير الصالحة البيانات المحفوظة.",
        ),
      ),
      f,
      notice(
        tr(
          "Backups are not encrypted. Keep them private.",
          "النسخ الاحتياطية غير مشفرة. حافظ على خصوصيتها.",
        ),
      ),
    ),
  ];
}
function privacy() {
  return [
    ...section(
      "privacy",
      tr("You are in control of your own data.", "أنت تتحكم ببياناتك."),
    ),
    card(
      h(tr("How storage works", "كيف يعمل التخزين")),
      p(
        tr(
          "No registration, no analytics, no paid APIs and no server-side account. Planner records are stored in local storage in this browser profile. The app downloads its own static files for offline use.",
          "لا تسجيل ولا تحليلات ولا خدمات مدفوعة ولا حساب على الخادم. تحفظ سجلات المخطط محلياً في ملف المتصفح هذا. ينزّل التطبيق ملفاته الثابتة للعمل دون اتصال.",
        ),
      ),
      p(
        tr(
          "Local storage is not encrypted. Anyone with access to your browser profile or exported backup may read it. Private browsing, browser cleanup or storage limits may remove it. Back up regularly.",
          "التخزين المحلي غير مشفر. قد يقرأه من لديه وصول إلى ملف متصفحك أو النسخة المصدرة. قد يزيله التصفح الخاص أو تنظيف المتصفح أو حدود التخزين. انسخ بياناتك دورياً.",
        ),
      ),
      p(
        tr(
          "No automatic cross-device sync. To move devices, export a backup and restore it on the other device.",
          "لا توجد مزامنة تلقائية بين الأجهزة. للنقل صدّر نسخة واستعدها على الجهاز الآخر.",
        ),
      ),
      actions(
        nav("backup", tr("Export or restore", "تصدير أو استعادة"), "primary"),
      ),
    ),
    card(
      h(tr("Reset planner", "إعادة ضبط المخطط")),
      p(
        tr(
          "Permanently removes this planner’s local data, not other apps or your exported backups.",
          "يحذف بيانات هذا المخطط المحلية نهائياً، وليس التطبيقات الأخرى أو النسخ المصدرة.",
        ),
      ),
      button(
        tr("Erase all planner data", "مسح جميع بيانات المخطط"),
        () => {
          if (
            !confirm(
              tr(
                "Erase all your planner data? This cannot be undone without a backup.",
                "مسح جميع بيانات المخطط؟ لا يمكن التراجع دون نسخة احتياطية.",
              ),
            )
          )
            return;
          if (!confirm(tr("Confirm permanent deletion.", "أكد الحذف النهائي.")))
            return;
          store.clear();
          stale = false;
          filters.area = null;
          s = C.fresh();
          loadError = false;
          editId = null;
          auditArea = null;
          go("welcome");
          render();
          showToast(tr("Planner reset.", "تمت إعادة الضبط."));
        },
        "danger",
      ),
    ),
  ];
}
function about() {
  return [
    ...section(
      "about",
      tr("Your Life. Your Goals. Your Pace.", "حياتك. أهدافك. على وتيرتك."),
    ),
    card(
      h(tr("About Salamiyat", "عن سلاميات")),
      p(
        tr(
          "Salamiyat is an independent creative space founded by Salam, combining creativity, technology and personal development.",
          "سلاميات مساحة إبداعية مستقلة أسستها سلام، تجمع بين الإبداع والتكنولوجيا وتطوير الذات.",
        ),
      ),
      p(
        tr(
          "Life Planner helps you turn personal priorities into practical actions.",
          "يساعدك مخطط الحياة على تحويل أولوياتك إلى خطوات عملية.",
        ),
      ),
      el(
        "a",
        {
          href: "https://www.instagram.com/salamiyat.world/",
          target: "_blank",
          rel: "noopener noreferrer",
        },
        "Instagram · @salamiyat.world",
      ),
      p("v1.0.0 RC2"),
      el(
        "a",
        { href: "mailto:salamiyat.world@gmail.com" },
        "salamiyat.world@gmail.com",
      ),
    ),
    card(
      h(tr("How to use the planner", "كيفية استخدام المخطط")),
      p(
        tr(
          "Personalise → Assess → Set goals → Plan → Act → Track → Review → Improve",
          "خصّص ← قيّم ← حدّد أهدافك ← خطّط ← نفّذ ← تابع ← راجع ← حسّن",
        ),
      ),
      p(
        tr(
          "Choose Habit for a repeating goal. Enter the units per period, then generate a plan. Mark a task once or enter the daily total in Progress Tracking.",
          "اختر «عادة» لهدف متكرر. حدّد عدد الوحدات في الفترة ثم أنشئ خطة. سجّل إنجاز المهمة مرة واحدة أو أدخل حصيلة اليوم في متابعة التقدم.",
        ),
      ),
      actions(
        nav("settings"),
        nav("audit"),
        nav("goals"),
        nav("progress"),
        nav("reviews"),
      ),
    ),
    card(
      h(tr("Privacy and backups", "الخصوصية والنسخ الاحتياطي")),
      p(
        tr(
          "Data stays in this browser. Export backups regularly; they are not encrypted.",
          "تبقى البيانات في هذا المتصفح. صدّر نسخاً احتياطية بانتظام؛ فهي غير مشفرة.",
        ),
      ),
      p(
        tr(
          "Closed-app reminders are not supported in this build.",
          "لا يدعم هذا الإصدار التذكيرات عند إغلاق التطبيق.",
        ),
      ),
      actions(nav("privacy"), nav("backup")),
    ),
  ];
}
function help() {
  return [
    ...section("help", tr("How to use your planner", "كيفية استخدام المخطط")),
    card(
      h(tr("Getting started", "البداية")),
      p(
        tr(
          "Choose life areas in Settings, assess them, create goals, generate a plan and log your actual progress. Review regularly.",
          "اختر جوانب الحياة من الإعدادات، وقيّمها، وأنشئ أهدافاً وخطة، ثم سجّل تقدمك الفعلي وراجعه بانتظام.",
        ),
      ),
      p(
        tr(
          "Reminders work only while the planner is open. Back up before changing devices.",
          "تعمل التذكيرات أثناء فتح المخطط فقط. احتفظ بنسخة احتياطية قبل تغيير الجهاز.",
        ),
      ),
      actions(nav("backup"), nav("settings")),
    ),
  ];
}
function more() {
  const keys = [
    "vision",
    "audit",
    "wheel",
    "letter",
    "settings",
    "themes",
    "reminders",
    "backup",
    "privacy",
    "about",
    "help",
    "reviews",
    "welcome",
  ];
  return [
    ...section("more", tr("Explore your planner", "استكشف مخططك")),
    card(
      el(
        "div",
        { class: "grid menu-grid icon-menu" },
        keys.map((k) =>
          button(
            el(
              "span",
              {},
              el(
                "span",
                { class: "menu-icon", "aria-hidden": "true" },
                screens[k][2],
              ),
              el("span", {}, title(k)),
            ),
            () => go(k),
            "",
            { "data-route": k },
          ),
        ),
      ),
    ),
  ];
}
const pages = {
  planner,
  annual,
  reminders,
  welcome,
  home: todayPage,
  settings,
  themes,
  audit,
  wheel,
  builder,
  vision,
  goals,
  quarter: () => planScreen("quarter"),
  month: () => planScreen("month"),
  week: () => planScreen("week"),
  habits: () => planScreen("habits"),
  progress,
  reviews,
  letter,
  backup,
  privacy,
  about,
  more,
  help,
};
function lum(hex) {
  const a = hex
    .slice(1)
    .match(/../g)
    .map((x) => parseInt(x, 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
}
function mix(a, b, p) {
  return (
    "#" +
    a
      .slice(1)
      .match(/../g)
      .map((x, i) =>
        Math.round(
          parseInt(x, 16) * (1 - p) +
            parseInt(b.slice(1 + i * 2, 3 + i * 2), 16) * p,
        )
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
const contrast = (a, b) =>
  (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
function applyTheme() {
  const p = s.profile,
    root = document.documentElement,
    dark = p.appearance === "dark",
    palette = C.themes[p.theme],
    accent = p.customColors.accent ?? palette[1],
    base = p.customColors.background ?? palette[2],
    bg = dark ? mix("#15151d", base, 0.12) : mix("#ffffff", base, 0.32),
    surface = dark ? "#20202a" : "#ffffff";
  let ring = accent;
  for (let i = 0; i < 16 && contrast(ring, surface) < 4.5; i++)
    ring = mix(ring, dark ? "#ffffff" : "#000000", 0.15);
  root.lang = p.language;
  root.dir = C.direction(p.language);
  root.dataset.mode = p.appearance;
  root.style.setProperty("--accent", accent);
  root.style.setProperty(
    "--on-accent",
    contrast(accent, "#ffffff") >= contrast(accent, "#000000")
      ? "#ffffff"
      : "#000000",
  );
  root.style.setProperty("--bg", bg);
  root.style.setProperty("--ring", ring);
  document.querySelector("meta[name=theme-color]").content = surface;
}
let lastRenderedHash;
function tabIcon(k) {
  const paths = {
    home: "M3 11L12 3L21 11V21H15V14H9V21H3Z",
    goals:
      "M21 12A9 9 0 1 1 12 3 M17 12A5 5 0 1 1 12 7 M12 12L21 3 M16 8V4L20 1V5H23L20 8Z",
    planner:
      "M4 5H20V21H4Z M4 10H20 M8 3V7 M16 3V7 M8 14H10 M14 14H16 M8 17H10",
    progress: "M3 20H21 M5 16V12 M12 16V9 M19 16V4",
    more: "M4 6H20 M4 12H20 M4 18H20",
  };
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const path = document.createElementNS(svg.namespaceURI, "path");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  path.setAttribute("d", paths[k]);
  svg.append(path);
  return svg;
}
function render() {
  lastRenderedHash = location.hash;
  dirty = false;
  applyTheme();
  $("skip").textContent = tr("Skip to content", "انتقل إلى المحتوى");
  $("header").replaceChildren(
    el(
      "div",
      { class: "brand" },
      el("img", { src: "icons/icon-192.png", alt: "" }),
      el(
        "div",
        {},
        el("strong", {}, "سلاميات | Salamiyat"),
        el("small", {}, tr("Life Planner 2027", "مخطط الحياة ٢٠٢٧")),
      ),
    ),
    el(
      "div",
      { class: "header-tools" },
      nav("settings", "⚙", "settings-shortcut"),
      button(
        s.profile.language === "ar" ? "EN" : "عربي",
        () =>
          change((d) => {
            C.settings(d, {
              language: s.profile.language === "ar" ? "en" : "ar",
            });
            if (d.welcomeDraft) d.welcomeDraft.language = d.profile.language;
          }),
        "",
        { "aria-label": tr("Switch to Arabic", "التبديل إلى الإنجليزية") },
      ),
      button(
        s.profile.appearance === "dark" ? "☀" : "☾",
        () =>
          change((d) =>
            C.settings(d, {
              appearance: s.profile.appearance === "dark" ? "light" : "dark",
            }),
          ),
        "",
        {
          "aria-label": tr(
            "Toggle light or dark mode",
            "تبديل الوضع الفاتح والداكن",
          ),
        },
      ),
    ),
  );
  $("sidebar").setAttribute("aria-label", tr("All screens", "جميع الشاشات"));
  $("sidebar").replaceChildren(
    ...groups.map(([g, keys]) =>
      el(
        "div",
        { class: "nav-group" },
        p(tr(...g)),
        keys.map((k) => nav(k, `${screens[k][2]}  ${title(k)}`)),
      ),
    ),
  );
  $("bottom").setAttribute(
    "aria-label",
    tr("Quick navigation", "التنقل السريع"),
  );
  $("bottom").replaceChildren(
    ...["home", "goals", "planner", "progress", "more"].map((k) =>
      el(
        "button",
        {
          type: "button",
          "aria-current":
            ({
              annual: "planner",
              quarter: "planner",
              month: "planner",
              week: "planner",
              habits: "planner",
              builder: "goals",
              vision: "goals",
              reviews: "progress",
            }[route] ||
              (["home", "planner", "goals", "progress"].includes(route)
                ? route
                : "more")) === k
              ? "page"
              : null,
          "data-route": k,
          onclick: () => go(k),
        },
        tabIcon(k),
        el(
          "span",
          {},
          k === "audit"
            ? tr("Audit", "تقييم")
            : k === "goals"
              ? tr("My Goals", "أهدافي")
              : k === "habits"
                ? tr("Habits", "عادات")
                : k === "more"
                  ? tr("More", "المزيد")
                  : title(k),
        ),
      ),
    ),
  );
  const content = pages[route] ?? welcome;
  $("main").replaceChildren(
    ...(loadError
      ? [
          notice(
            tr(
              "Existing data could not be loaded. It has not been overwritten. Restore a backup or reset from Privacy.",
              "تعذرت قراءة البيانات الحالية ولم يتم استبدالها. استعد نسخة أو أعد الضبط من الخصوصية.",
            ),
            true,
          ),
        ]
      : []),
    ...content().filter(Boolean),
    p(tr("Made with love by Salamiyat ♡", "صُنع بحب في سلاميات ♡"), "signature"),
  );
  if (route === "welcome") {
    const f = $("main").querySelector("form"),
      draft = s.welcomeDraft;
    if (draft) {
      f.elements.name.value = draft.name;
      f.elements.language.value = draft.language ?? s.profile.language;
      for (const c of f.querySelectorAll("[name=areas]"))
        c.checked = draft.ids.includes(c.value);
    }
    f.oninput = () => {
      try {
        change(
          (d) =>
            (d.welcomeDraft = {
              language: f.elements.language.value,
              name: f.elements.name.value,
              ids: new FormData(f).getAll("areas"),
            }),
          null,
          false,
        );
      } catch (e) {
        error(e);
      }
    };
  }
  const steps = [
    "welcome",
    "themes",
    "settings",
    "audit",
    "wheel",
    "vision",
    "letter",
    "goals",
    "planner",
    "annual",
    "quarter",
    "month",
    "week",
    "habits",
  ];
  const pos = steps.indexOf(route);
  if (pos >= 0 && route !== "welcome") {
    const next = steps[pos + 1] || "home";
    $("main").append(
      el(
        "details",
        { class: "card" },
        el(
          "summary",
          {},
          tr("Setup steps", "خطوات الإعداد") +
            " · " +
            (pos + 1) +
            " / " +
            steps.length,
        ),
        p(
          tr(
            "Save your changes above before continuing.",
            "احفظ تعديلاتك أعلاه قبل المتابعة.",
          ),
        ),
        actions(
          nav(next, tr("Continue · ", "متابعة · ") + title(next)),
          nav("home", tr("Exit to Today", "خروج إلى اليوم")),
        ),
      ),
    );
  }
  document.title = `${title(route)} | Salamiyat – Life Planner 2027`;
}
$("skip").onclick = (e) => {
  e.preventDefault();
  $("main").focus();
};
setTimeout(checkReminders, 500);
setInterval(checkReminders, 15000);
document.addEventListener("visibilitychange", checkReminders);
function readHash() {
  const [k, q] = location.hash.slice(1).split("?"),
    v = new URLSearchParams(q).get("v");
  try {
    if (v && k === "annual" && /^\d{4}$/.test(v)) annualYear = v;
    if (v && k === "quarter" && /^\d{4}-Q[1-4]$/.test(v)) filters.quarter = v;
    if (v && k === "month" && C.date(v + "-01")) filters.month = v;
    if (v && ["week", "habits"].includes(k) && C.date(v))
      filters[k === "week" ? "week" : "day"] = v;
    if (k === "builder" && v && !s.goals.some((g) => g.id === v))
      return "goals";
    if (k === "builder") editId = s.goals.some((g) => g.id === v) ? v : null;
  } catch {
    return "planner";
  }
  return k;
}
window.addEventListener("hashchange", () => {
  const k = readHash();
  if (k === route && lastRenderedHash === location.hash) return;
  route = Object.hasOwn(screens, k) ? k : "home";
  render();
});
const requested = readHash();
route = Object.hasOwn(screens, requested)
  ? requested
  : loadError
    ? "backup"
    : s.onboarded ||
        s.profile.name ||
        s.goals.length ||
        s.audits.length ||
        s.vision
      ? "home"
      : "welcome";
render();
if ("serviceWorker" in navigator && window.isSecureContext)
  navigator.serviceWorker.register("./sw.js").catch(() => {
    /* app is still usable online */
  });
function input(name, label, opts = {}) {
  let {
    type = "text",
    value = "",
    choices,
    wide = false,
    hint,
    ...attrs
  } = opts;
  let control;
  if (choices) {
    control = el(
      "select",
      { name, ...attrs },
      choices.map(([v, l]) => el("option", { value: v }, l)),
    );
    control.value = String(value);
  } else if (type === "textarea") {
    control = el("textarea", { name, ...attrs }, String(value ?? ""));
  } else {
    control = el("input", { name, type, value: value ?? "", ...attrs });
  }
  return el(
    "label",
    { class: wide ? "wide" : "" },
    el("span", {}, label),
    control,
    hint ? p(hint, "hint") : null,
  );
}
