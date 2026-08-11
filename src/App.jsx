import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  ScanLine, Users, LayoutDashboard, ClipboardList, BarChart3, Settings,
  Search, Plus, Trash2, Download, Bell, LogOut, CreditCard, Fingerprint,
  Wifi, CheckCircle2, XCircle, Clock, AlertTriangle, Stamp, ChevronLeft,
  School, UserCircle2, X, CalendarCheck, CalendarDays, Check, ThumbsDown,
  Moon, Sun, MessageSquare, Shield, TrendingUp, TrendingDown,
} from "lucide-react";
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  PieChart, Pie, Cell, BarChart, Bar,
} from "recharts";

const GRADES = ["پایه هفتم - الف", "پایه هفتم - ب", "پایه هشتم - الف", "پایه هشتم - ب", "پایه نهم - الف"];
const METHOD_LABEL = { rfid: "کارت RFID", nfc: "کارت NFC", fingerprint: "اثر انگشت" };
const METHOD_ICON = { rfid: CreditCard, nfc: Wifi, fingerprint: Fingerprint };
const CUTOFF_LATE = "07:45";
const CUTOFF_ABSENT_CHECK = "08:15";

function pad(n) { return n.toString().padStart(2, "0"); }
function todayStr() { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function nowTimeStr() { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; }
function daysAgo(n) { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function faDate(iso) {
  try {
    return new Date(iso).toLocaleDateString("fa-IR", { month: "long", day: "numeric" });
  } catch { return iso; }
}
function randTime(baseH, baseM, spread) {
  const m = baseM + Math.floor(Math.random() * spread) - spread / 2;
  let h = baseH, mm = m;
  if (mm < 0) { mm += 60; h -= 1; }
  if (mm > 59) { mm -= 60; h += 1; }
  return `${pad(h)}:${pad(mm)}`;
}

function toJalali(gy, gm, gd) {
  const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  let gy2 = (gm > 2) ? (gy + 1) : gy;
  let days = 355666 + (365 * gy) + Math.floor((gy2 + 3) / 4) - Math.floor((gy2 + 99) / 100) + Math.floor((gy2 + 399) / 400) + gd + g_d_m[gm - 1];
  let jy = -1595 + (33 * Math.floor(days / 12053));
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) { jy += Math.floor((days - 1) / 365); days = (days - 1) % 365; }
  let jm, jd;
  if (days < 186) { jm = 1 + Math.floor(days / 31); jd = 1 + (days % 31); }
  else { jm = 7 + Math.floor((days - 186) / 30); jd = 1 + ((days - 186) % 30); }
  return { jy, jm, jd };
}
function faDateJalali(iso) {
  try {
    const d = new Date(iso);
    const j = toJalali(d.getFullYear(), d.getMonth() + 1, d.getDate());
    const months = ["", "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];
    return `${j.jd} ${months[j.jm]}`;
  } catch { return iso; }
}

const NAMES = [
  "زهرا محمدی", "فاطمه احمدی", "نگار حسینی", "ریحانه صادقی", "ملیکا رستمی",
  "ستایش موسوی", "هانیه کریمی", "سارا نوری", "یاسمن جعفری", "مهسا اکبری",
  "الناز حیدری", "ترانه صالحی",
];

function buildSeedStudents() {
  return NAMES.map((name, i) => ({
    id: `std-${1000 + i}`,
    code: `${10000 + i}`,
    name,
    grade: GRADES[i % GRADES.length],
    guardianPhone: `0912${1000000 + i * 37}`.slice(0, 11),
    cardId: `${i % 3 === 2 ? "FP" : "CARD"}-${8800 + i}`,
    method: i % 3 === 2 ? "fingerprint" : (i % 2 === 0 ? "rfid" : "nfc"),
  }));
}

function buildSeedLogs(students) {
  const logs = [];
  let id = 1;
  for (let d = 30; d >= 1; d--) {
    const date = daysAgo(d);
    const dow = new Date(date).getDay();
    if (dow === 5) continue;
    students.forEach((s) => {
      const roll = Math.random();
      if (roll < 0.06) return;
      const late = roll > 0.85;
      const checkIn = late ? randTime(8, 5, 20) : randTime(7, 35, 15);
      const checkOut = randTime(13, 30, 20);
      logs.push({ id: `log-${id++}`, studentId: s.id, date, checkIn, checkOut, method: s.method });
    });
  }
  return logs;
}

/* Dark Mode Colors */
const THEMES = {
  light: {
    ink: "#5a5a6e",
    paper: "#faf6ec",
    paper2: "#f1ead9",
    rule: "#d8cdb2",
    bg: "#f0ebe0",
  },
  dark: {
    ink: "#c8c8d4",
    paper: "#1a1d2e",
    paper2: "#222640",
    rule: "#353954",
    bg: "#12141f",
  },
};

/* ------------------------------------------------------------------ */
/* استایل مشترک                                                        */
/* ------------------------------------------------------------------ */

function GlobalStyle({ dark }) {
  const t = dark ? THEMES.dark : THEMES.light;
  return (
    <style>{`
      @import url('https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/Vazirmatn-font-face.css');
      .sa-root {
        --ink: ${t.ink};
        --paper: ${t.paper};
        --paper-2: ${t.paper2};
        --rule: ${t.rule};
        --gold: #c8912f;
        --gold-deep: #9c6d1e;
        --navy: ${dark ? "#0f1120" : "#16233b"};
        --navy-2: ${dark ? "#161a2e" : "#223252"};
        --teal: #2f6f5e;
        --red: #b8453b;
        font-family: 'Vazirmatn', Tahoma, sans-serif;
        direction: rtl;
        color: var(--ink);
        background: var(--bg, ${t.bg});
      }
      .sa-mono { font-family: 'JetBrains Mono', ui-monospace, monospace; direction: ltr; unicode-bidi: isolate; }
      .sa-ledger {
        background-image: repeating-linear-gradient(var(--paper), var(--paper) 35px, transparent 36px);
      }
      .sa-stamp {
        transform: rotate(-6deg);
        border: 3px solid currentColor;
        border-radius: 10px;
        box-shadow: 0 0 0 2px currentColor inset;
      }
      .sa-scroll::-webkit-scrollbar { width: 8px; height: 8px; }
      .sa-scroll::-webkit-scrollbar-thumb { background: var(--rule); border-radius: 8px; }
      @keyframes sa-pulse { 0% { box-shadow: 0 0 0 0 rgba(200,145,47,0.55); } 70% { box-shadow: 0 0 0 14px rgba(200,145,47,0); } 100% { box-shadow: 0 0 0 0 rgba(200,145,47,0); } }
      .sa-pulse { animation: sa-pulse 1.6s ease-out infinite; }
      .sa-focus:focus-visible { outline: 2px solid var(--gold); outline-offset: 2px; }
    `}</style>
  );
}

/* ------------------------------------------------------------------ */
/* اجزای کوچک مشترک                                                     */
/* ------------------------------------------------------------------ */

function Toast({ toast }) {
  if (!toast) return null;
  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-[var(--navy)] text-[var(--paper)] px-5 py-3 rounded-xl shadow-2xl border border-white/10 flex items-center gap-2 text-sm">
      <CheckCircle2 size={16} className="text-[var(--gold)]" />
      {toast}
    </div>
  );
}

function Badge({ tone = "neutral", children }) {
  const tones = {
    neutral: "bg-[var(--paper-2)] text-[var(--ink)]",
    good: "bg-emerald-100 text-emerald-800",
    warn: "bg-amber-100 text-amber-800",
    bad: "bg-red-100 text-red-700",
    info: "bg-blue-100 text-blue-700",
  };
  return <span className={`text-xs px-2 py-1 rounded-full font-medium ${tones[tone]}`}>{children}</span>;
}

function DarkToggle({ dark, setDark }) {
  return (
    <button
      onClick={() => setDark((v) => !v)}
      className="sa-focus flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm bg-white/10 hover:bg-white/20 transition-colors"
      title={dark ? "حالت روشن" : "حالت تاریک"}
    >
      {dark ? <Sun size={15} className="text-amber-300" /> : <Moon size={15} className="text-blue-300" />}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* صفحه ورود / انتخاب پرتال                                             */
/* ------------------------------------------------------------------ */

function GatePage({ onEnter, dark, setDark }) {
  return (
    <div className="sa-root min-h-screen w-full">
      <GlobalStyle dark={dark} />

      <header className="relative overflow-hidden bg-gradient-to-br from-[var(--navy)] via-[#1a2d4a] to-[var(--navy-2)]">
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: "repeating-linear-gradient(45deg, transparent, transparent 35px, rgba(200,145,47,0.15) 35px, rgba(200,145,47,0.15) 36px)" }} />
        <div className="absolute top-0 left-0 w-72 h-72 bg-[var(--gold)] rounded-full blur-[120px] opacity-[0.07]" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-[var(--teal)] rounded-full blur-[140px] opacity-[0.06]" />

        <div className="relative max-w-5xl mx-auto px-6 pt-12 pb-16 text-center">
          <div className="flex justify-between items-start mb-4">
            <div />
            <DarkToggle dark={dark} setDark={setDark} />
          </div>
          <div className="inline-flex items-center gap-3 bg-[var(--gold)]/10 border border-[var(--gold)]/20 rounded-full px-5 py-2 mb-6">
            <School size={20} className="text-[var(--gold)]" />
            <span className="text-[11px] tracking-[0.2em] text-[var(--gold)] font-medium">سامانهٔ هوشمند حضور و غیاب مدرسه</span>
          </div>

          <h1 className="text-4xl md:text-5xl font-black text-[var(--paper)] leading-tight mb-3">
            دبیرستان <span className="text-[var(--gold)]">شهدای مکه</span>
          </h1>
          <p className="text-[var(--paper)]/50 text-sm mb-1">مدیریت: خانم میرنورالهی</p>
          <p className="text-[var(--paper)]/50 text-base max-w-lg mx-auto leading-7">
            سامانهٔ هوشمند حضور و غیاب — ثبت لحظه‌ای ورود و خروج با کارت و اثر انگشت
          </p>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 -mt-8 relative z-10 pb-16">
        <div className="grid md:grid-cols-2 gap-6 mb-10">
          <button
            onClick={() => onEnter("parent")}
            className="sa-focus group text-right bg-[var(--paper)] sa-ledger rounded-2xl p-7 border border-[var(--rule)] shadow-2xl hover:-translate-y-1 hover:shadow-[0_0_30px_rgba(47,111,94,0.35)] transition-all duration-300"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="w-14 h-14 rounded-2xl bg-[var(--teal)]/10 flex items-center justify-center group-hover:shadow-[0_0_20px_rgba(47,111,94,0.4)] transition-all duration-300">
                <UserCircle2 size={28} className="text-[var(--teal)]" />
              </div>
              <span className="sa-stamp text-[var(--teal)] text-[10px] px-2 py-1 font-bold">ورود اولیا</span>
            </div>
            <h2 className="text-xl font-bold mb-2">پرتال والدین</h2>
            <p className="text-sm opacity-60 leading-7">مشاهدهٔ ساعت ورود و خروج فرزندتان، وضعیت امروز، سابقهٔ حضور و ارسال درخواست مرخصی.</p>
            <div className="mt-5 text-[var(--teal)] text-sm font-bold flex items-center gap-1 group-hover:gap-2 transition-all">
              ورود به پرتال <ChevronLeft size={16} />
            </div>
          </button>

          <button
            onClick={() => onEnter("admin")}
            className="sa-focus group text-right bg-[var(--paper)] sa-ledger rounded-2xl p-7 border border-[var(--rule)] shadow-2xl hover:-translate-y-1 hover:shadow-[0_0_30px_rgba(200,145,47,0.35)] transition-all duration-300"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="w-14 h-14 rounded-2xl bg-[var(--gold)]/10 flex items-center justify-center group-hover:shadow-[0_0_20px_rgba(200,145,47,0.4)] transition-all duration-300">
                <LayoutDashboard size={28} className="text-[var(--gold-deep)]" />
              </div>
              <span className="sa-stamp text-[var(--gold-deep)] text-[10px] px-2 py-1 font-bold">ورود مدیریت</span>
            </div>
            <h2 className="text-xl font-bold mb-2">پنل مدیریت مدرسه</h2>
            <p className="text-sm opacity-60 leading-7">داشبورد آماری، مدیریت دانش‌آموزان، شبیه‌ساز کارت‌خوان، گزارش تردد و بررسی مرخصی‌ها.</p>
            <div className="mt-5 text-[var(--gold-deep)] text-sm font-bold flex items-center gap-1 group-hover:gap-2 transition-all">
              ورود به پنل <ChevronLeft size={16} />
            </div>
          </button>
        </div>

        <div className="bg-[var(--paper)] rounded-2xl border border-[var(--rule)] shadow-xl overflow-hidden mb-10">
          <div className="px-6 py-4 border-b border-[var(--rule)] bg-[var(--paper-2)] flex items-center gap-2">
            <Bell size={16} className="text-[var(--gold-deep)]" />
            <p className="font-bold text-sm">اطلاعیه‌ها و هشدارهای مهم</p>
          </div>
          <div className="divide-y divide-[var(--rule)]">
            {[
              { icon: AlertTriangle, color: "text-[var(--red)]", bg: "bg-red-50", title: "ساعت ورود رسمی", text: "ورود دانش‌آموزان از ساعت ۷:۰۰ تا ۷:۴۵ مجاز است. تأخیر بعد از ساعت ۷:۴۵ ثبت می‌شود." },
              { icon: Clock, color: "text-amber-600", bg: "bg-amber-50", title: "غیبت خودکار", text: "دانش‌آموزانی که تا ساعت ۸:۱۵ ثبت ورود نداشته باشند، به‌صورت خودکار غایب ثبت می‌شوند." },
              { icon: CreditCard, color: "text-[var(--teal)]", bg: "bg-emerald-50", title: "کارت هوشمند", text: "کارت خود را همیشه همراه داشته باشید. مفقودی کارت را سریعاً به مدیریت اطلاع دهید." },
              { icon: Bell, color: "text-blue-600", bg: "bg-blue-50", title: "اطلاع‌رسانی پیامکی", text: "با فعال‌سازی گزینهٔ پیامک، والدین لحظهٔ ورود و خروج فرزند خود را دریافت می‌کنند." },
            ].map((item, i) => (
              <div key={i} className="flex items-start gap-4 px-6 py-5">
                <div className={`${item.bg} w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5`}>
                  <item.icon size={18} className={item.color} />
                </div>
                <div>
                  <p className="font-bold text-sm mb-1">{item.title}</p>
                  <p className="text-xs opacity-60 leading-6">{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-gradient-to-br from-[var(--navy)] via-[var(--navy-2)] to-[#1a2d4a] rounded-2xl p-6 border border-white/10 shadow-xl">
          <p className="font-bold text-[var(--paper)] text-sm mb-4 flex items-center gap-2">
            <School size={16} className="text-[var(--gold)]" /> دربارهٔ مدرسه
          </p>
          <div className="grid sm:grid-cols-3 gap-4 text-center">
            {[
              { value: "۴۰۰+", label: "دانش‌آموز" },
              { value: "۲۵+", label: "کلاس درس" },
              { value: "۹۸٪", label: "نرخ حضور" },
            ].map((s) => (
              <div key={s.label} className="bg-white/5 rounded-xl py-4 px-3 border border-white/10">
                <p className="sa-mono text-2xl font-black text-[var(--gold)]">{s.value}</p>
                <p className="text-xs text-[var(--paper)]/50 mt-1">{s.label}</p>
              </div>
            ))}
          </div>
          <p className="text-center text-[var(--paper)]/30 text-[11px] mt-5">دبیرستان شهدای مکه — مجهز به سامانهٔ هوشمند حضور و غیاب</p>
        </div>
      </main>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* پرتال والدین                                                        */
/* ------------------------------------------------------------------ */

function ParentPortal({ students, logs, excuses, setExcuses, announcements, onExit, dark, setDark }) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const [authed, setAuthed] = useState(false);
  const [codeInput, setCodeInput] = useState("");
  const [authError, setAuthError] = useState("");
  const [notify, setNotify] = useState(true);
  const [toast, setToast] = useState(null);
  const [excuseDate, setExcuseDate] = useState("");
  const [excuseReason, setExcuseReason] = useState("");

  const results = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.trim();
    return students.filter((s) => s.name.includes(q) || s.code.includes(q) || s.guardianPhone.includes(q)).slice(0, 6);
  }, [query, students]);

  const studentLogs = useMemo(() => {
    if (!selected) return [];
    return logs.filter((l) => l.studentId === selected.id).sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 14);
  }, [selected, logs]);

  const todayLog = studentLogs.find((l) => l.date === todayStr());

  const ownExcuses = useMemo(() => {
    if (!selected) return [];
    return excuses.filter((e) => e.studentId === selected.id).sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [selected, excuses]);

  const disciplineScore = useMemo(() => {
    if (!selected) return 0;
    let score = 0;
    const recentLogs = logs.filter((l) => l.studentId === selected.id);
    recentLogs.forEach((l) => {
      if (l.checkIn > CUTOFF_LATE) score -= 1;
    });
    const allDates = [...new Set(logs.map((l) => l.date))];
    allDates.forEach((date) => {
      const hasLog = recentLogs.find((l) => l.date === date);
      const excused = excuses.find((e) => e.studentId === selected.id && e.date === date && e.status === "approved");
      if (!hasLog && !excused) score -= 2;
    });
    return score;
  }, [selected, logs, excuses]);

  const monthDays = useMemo(() => {
    if (!selected) return [];
    const now = new Date();
    const count = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const out = [];
    for (let i = 0; i < count; i++) {
      const d = new Date(now.getFullYear(), now.getMonth(), i + 1);
      const iso = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
      const isFuture = d > now;
      const isWeekend = d.getDay() === 5;
      const log = logs.find((l) => l.studentId === selected.id && l.date === iso);
      const excused = excuses.find((e) => e.studentId === selected.id && e.date === iso && e.status === "approved");
      let status = "future";
      if (!isFuture && !isWeekend) {
        if (log) status = log.checkIn > CUTOFF_LATE ? "late" : "present";
        else if (excused) status = "excused";
        else status = "absent";
      } else if (isWeekend) status = "weekend";
      out.push({ day: d.getDate(), status });
    }
    return out;
  }, [selected, logs, excuses]);

  function submitExcuse(e) {
    e.preventDefault();
    if (!selected || !excuseDate || !excuseReason.trim()) return;
    setExcuses([...excuses, {
      id: `exc-${Date.now()}`,
      studentId: selected.id,
      date: excuseDate,
      reason: excuseReason.trim(),
      status: "pending",
      createdAt: new Date().toISOString(),
    }]);
    setExcuseDate("");
    setExcuseReason("");
    setToast("درخواست شما برای مدیریت مدرسه ارسال شد");
    setTimeout(() => setToast(null), 2200);
  }

  function toggleNotify() {
    setNotify((v) => !v);
    setToast(!notify ? "پیامک اطلاع‌رسانی برای این دانش‌آموز فعال شد" : "پیامک اطلاع‌رسانی غیرفعال شد");
    setTimeout(() => setToast(null), 2200);
  }

  return (
    <div className="sa-root min-h-screen w-full">
      <GlobalStyle dark={dark} />
      <Toast toast={toast} />
      <header className="bg-[var(--navy)] text-[var(--paper)] px-6 py-4 flex items-center justify-between border-b border-white/10">
        <div className="flex items-center gap-2">
          <UserCircle2 size={22} className="text-[var(--gold)]" />
          <span className="font-bold">پرتال والدین</span>
        </div>
        <div className="flex items-center gap-2">
          <DarkToggle dark={dark} setDark={setDark} />
          <button onClick={onExit} className="sa-focus flex items-center gap-1 text-sm opacity-70 hover:opacity-100">
            <LogOut size={16} /> خروج
          </button>
        </div>
      </header>

      <main className="p-6 max-w-3xl mx-auto">
        {announcements.length > 0 && (
          <div className="bg-blue-50 border border-blue-200 rounded-2xl p-5 mb-6">
            <div className="flex items-center gap-2 font-bold text-sm mb-3 text-blue-800">
              <MessageSquare size={16} /> اطلاعیهٔ مدیر مدرسه
            </div>
            {announcements.map((a) => (
              <div key={a.id} className="bg-white rounded-xl p-4 border border-blue-100 mb-2 last:mb-0">
                <p className="text-sm font-bold mb-1">{a.title}</p>
                <p className="text-xs opacity-70 leading-6">{a.text}</p>
                <p className="text-[10px] opacity-40 mt-2 sa-mono">{a.date}</p>
              </div>
            ))}
          </div>
        )}

        <div className="bg-[var(--paper)] rounded-2xl p-5 border border-[var(--rule)] mb-6">
          <label className="text-sm font-medium mb-2 block">جست‌وجوی فرزند شما</label>
          <div className="relative">
            <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 opacity-40" />
            <input
              value={query}
              onChange={(e) => { setQuery(e.target.value); setSelected(null); setAuthed(false); setCodeInput(""); }}
              placeholder="نام، کد دانش‌آموزی یا شمارهٔ همراه ثبت‌شده…"
              className="sa-focus w-full pr-9 pl-3 py-2.5 rounded-xl border border-[var(--rule)] bg-white text-sm"
            />
          </div>
          {results.length > 0 && !selected && (
            <div className="mt-3 divide-y divide-[var(--rule)] border border-[var(--rule)] rounded-xl overflow-hidden">
              {results.map((s) => (
                <button
                  key={s.id}
                  onClick={() => { setSelected(s); setAuthed(false); setCodeInput(""); }}
                  className="sa-focus w-full text-right px-4 py-3 hover:bg-[var(--paper-2)] flex items-center justify-between"
                >
                  <span className="font-medium">{s.name}</span>
                  <span className="sa-mono text-xs opacity-60">#{s.code} · {s.grade}</span>
                </button>
              ))}
            </div>
          )}
          {query && results.length === 0 && (
            <p className="text-sm opacity-50 mt-3">دانش‌آموزی با این مشخصات پیدا نشد.</p>
          )}
        </div>

        {selected && !authed && (
          <div className="bg-[var(--paper)] rounded-2xl p-5 border border-[var(--rule)] mb-6">
            <div className="text-center mb-4">
              <div className="w-14 h-14 rounded-full bg-[var(--paper-2)] flex items-center justify-center mx-auto mb-3">
                <UserCircle2 size={28} className="text-[var(--gold)]" />
              </div>
              <p className="font-bold text-sm">{selected.name}</p>
              <p className="text-xs opacity-50">{selected.grade}</p>
            </div>
            <form onSubmit={(e) => {
              e.preventDefault();
              if (codeInput === "1234") {
                setAuthed(true);
                setAuthError("");
              } else {
                setAuthError("رمز عبور اشتباه است");
                setTimeout(() => setAuthError(""), 2000);
              }
            }} className="space-y-3">
              <div>
                <label className="text-xs opacity-60 mb-1 block">برای مشاهدهٔ اطلاعات، رمز عبور را وارد کنید</label>
                <input
                  type="password"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="رمز عبور"
                  className="sa-focus w-full px-4 py-2.5 rounded-xl border border-[var(--rule)] text-sm sa-mono text-center"
                  required
                />
              </div>
              {authError && (
                <div className="bg-red-50 text-red-700 text-xs px-4 py-2 rounded-xl flex items-center gap-2">
                  <XCircle size={14} /> {authError}
                </div>
              )}
              <button className="sa-focus w-full bg-[var(--teal)] text-white rounded-xl py-2.5 text-sm font-bold hover:brightness-110">
                ورود
              </button>
            </form>
            <button onClick={() => { setSelected(null); setCodeInput(""); }} className="sa-focus w-full text-center text-xs opacity-50 hover:opacity-100 mt-3">
              بازگشت و انتخاب دانش‌آموز دیگر
            </button>
          </div>
        )}

        {selected && authed && (
          <>
            <div className="bg-[var(--paper)] rounded-2xl p-5 border border-[var(--rule)] mb-6">
              <div className="flex items-start justify-between flex-wrap gap-3">
                <div>
                  <h2 className="text-lg font-bold">{selected.name}</h2>
                  <p className="text-sm opacity-60">{selected.grade} · کد دانش‌آموزی <span className="sa-mono">{selected.code}</span></p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={disciplineScore >= 0 ? "good" : disciplineScore >= -5 ? "warn" : "bad"}>
                    <Shield size={12} className="inline -mt-0.5" /> نمرهٔ انضباط: {disciplineScore}
                  </Badge>
                  {!todayLog && <Badge tone="bad"><XCircle size={12} className="inline -mt-0.5" /> امروز ثبت نشده</Badge>}
                  {todayLog && !todayLog.checkOut && <Badge tone="warn"><Clock size={12} className="inline -mt-0.5" /> در مدرسه</Badge>}
                  {todayLog && todayLog.checkOut && <Badge tone="good"><CheckCircle2 size={12} className="inline -mt-0.5" /> خارج شده</Badge>}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mt-5">
                <div className="bg-[var(--paper-2)] rounded-xl p-4 text-center">
                  <p className="text-xs opacity-60 mb-1">ساعت ورود امروز</p>
                  <p className="sa-mono text-2xl font-bold text-[var(--teal)]">{todayLog?.checkIn ?? "—"}</p>
                  {todayLog && todayLog.checkIn > CUTOFF_LATE && <Badge tone="warn">تأخیر</Badge>}
                </div>
                <div className="bg-[var(--paper-2)] rounded-xl p-4 text-center">
                  <p className="text-xs opacity-60 mb-1">ساعت خروج امروز</p>
                  <p className="sa-mono text-2xl font-bold text-[var(--gold-deep)]">{todayLog?.checkOut ?? "—"}</p>
                </div>
              </div>

              <label className="flex items-center gap-2 mt-5 text-sm cursor-pointer w-fit">
                <input type="checkbox" checked={notify} onChange={toggleNotify} className="w-4 h-4 accent-[var(--gold)]" />
                <Bell size={15} className="opacity-60" />
                دریافت پیامک هنگام ورود و خروج فرزندم
              </label>
            </div>

            <div className="bg-[var(--paper)] rounded-2xl p-5 border border-[var(--rule)] mb-6">
              <div className="flex items-center gap-2 font-bold text-sm mb-4">
                <CalendarDays size={16} /> تقویم حضور این ماه
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {["ش", "ی", "د", "س", "چ", "پ", "ج"].map((d) => (
                  <div key={d} className="text-center text-[10px] opacity-50 font-bold py-1">{d}</div>
                ))}
                {Array.from({ length: monthDays[0]?.day ? (new Date(new Date().getFullYear(), new Date().getMonth(), 1).getDay() === 6 ? 0 : (new Date(new Date().getFullYear(), new Date().getMonth(), 1).getDay() + 1) % 7) : 0 }).map((_, i) => (
                  <div key={`empty-${i}`} />
                ))}
                {monthDays.map((d, i) => {
                  const tone = {
                    present: "bg-emerald-200 text-emerald-900",
                    late: "bg-amber-200 text-amber-900",
                    excused: "bg-blue-200 text-blue-900",
                    absent: "bg-red-200 text-red-900",
                    weekend: "bg-[var(--paper-2)] text-[var(--ink)]/30",
                    future: "bg-[var(--paper-2)] text-[var(--ink)]/30",
                  }[d.status];
                  return (
                    <div key={i} className={`aspect-square rounded-lg flex items-center justify-center text-xs font-medium ${tone}`}>
                      {d.day}
                    </div>
                  );
                })}
              </div>
              <div className="flex flex-wrap gap-3 mt-4 text-xs opacity-70">
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-emerald-200 inline-block" /> حاضر</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-amber-200 inline-block" /> تأخیر</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-blue-200 inline-block" /> غیبت موجه</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-200 inline-block" /> غایب</span>
              </div>
            </div>

            <div className="bg-[var(--paper)] rounded-2xl p-5 border border-[var(--rule)] mb-6">
              <div className="flex items-center gap-2 font-bold text-sm mb-4">
                <CalendarCheck size={16} /> اعلام غیبت یا مرخصی از قبل
              </div>
              <form onSubmit={submitExcuse} className="grid sm:grid-cols-3 gap-3">
                <input type="date" value={excuseDate} onChange={(e) => setExcuseDate(e.target.value)} className="sa-focus px-3 py-2 rounded-lg border border-[var(--rule)] text-sm sa-mono" required />
                <input value={excuseReason} onChange={(e) => setExcuseReason(e.target.value)} placeholder="دلیل (مثلاً بیماری، سفر خانوادگی…)" className="sa-focus sm:col-span-2 px-3 py-2 rounded-lg border border-[var(--rule)] text-sm" required />
                <button className="sa-focus sm:col-span-3 bg-[var(--teal)] text-white rounded-lg py-2.5 text-sm font-bold hover:brightness-110">
                  ارسال درخواست به مدیریت مدرسه
                </button>
              </form>
              {ownExcuses.length > 0 && (
                <div className="mt-4 space-y-2">
                  {ownExcuses.map((ex) => (
                    <div key={ex.id} className="flex items-center justify-between text-xs bg-[var(--paper-2)] rounded-lg px-3 py-2">
                      <span>{faDateJalali(ex.date)} · {ex.reason}</span>
                      {ex.status === "pending" && <Badge tone="warn">در انتظار بررسی</Badge>}
                      {ex.status === "approved" && <Badge tone="good">تأیید شده</Badge>}
                      {ex.status === "rejected" && <Badge tone="bad">رد شده</Badge>}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-[var(--paper)] rounded-2xl border border-[var(--rule)] overflow-hidden">
              <div className="px-5 py-3 border-b border-[var(--rule)] font-bold text-sm">سابقهٔ حضور دو هفتهٔ اخیر</div>
              <div className="max-h-80 overflow-y-auto sa-scroll">
                <table className="w-full text-sm">
                  <thead className="bg-[var(--paper-2)] sticky top-0">
                    <tr className="text-right">
                      <th className="px-5 py-2 font-medium">تاریخ</th>
                      <th className="px-5 py-2 font-medium">ورود</th>
                      <th className="px-5 py-2 font-medium">خروج</th>
                      <th className="px-5 py-2 font-medium">وضعیت</th>
                    </tr>
                  </thead>
                  <tbody>
                    {studentLogs.map((l) => (
                      <tr key={l.id} className="border-t border-[var(--rule)]">
                        <td className="px-5 py-2">{faDateJalali(l.date)}</td>
                        <td className="px-5 py-2 sa-mono">{l.checkIn}</td>
                        <td className="px-5 py-2 sa-mono">{l.checkOut ?? "—"}</td>
                        <td className="px-5 py-2">
                          {l.checkIn > CUTOFF_LATE ? <Badge tone="warn">تأخیر</Badge> : <Badge tone="good">به‌موقع</Badge>}
                        </td>
                      </tr>
                    ))}
                    {studentLogs.length === 0 && (
                      <tr><td colSpan={4} className="px-5 py-6 text-center opacity-50">سابقه‌ای ثبت نشده</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* پنل مدیریت — داشبورد                                                */
/* ------------------------------------------------------------------ */

function AdminDashboard({ students, logs, excuses, onScan }) {
  const today = todayStr();
  const todayLogs = logs.filter((l) => l.date === today);
  const approvedTodayIds = new Set(
    excuses.filter((e) => e.status === "approved" && e.date === today).map((e) => e.studentId)
  );

  const present = todayLogs.length;
  const late = todayLogs.filter((l) => l.checkIn > CUTOFF_LATE).length;
  const excusedToday = students.filter((s) => !todayLogs.find((l) => l.studentId === s.id) && approvedTodayIds.has(s.id)).length;
  const absent = students.length - present - excusedToday;
  const pastCutoff = nowTimeStr() > CUTOFF_ABSENT_CHECK;

  const absentStudents = students.filter(
    (s) => !todayLogs.find((l) => l.studentId === s.id) && !approvedTodayIds.has(s.id)
  );

  /* اخطار غیبت متوالی */
  const consecutiveAbsent = useMemo(() => {
    const result = [];
    students.forEach((s) => {
      let count = 0;
      for (let d = 1; d <= 10; d++) {
        const date = daysAgo(d);
        const dow = new Date(date).getDay();
        if (dow === 5) continue;
        const hasLog = logs.find((l) => l.studentId === s.id && l.date === date);
        const excused = excuses.find((e) => e.studentId === s.id && e.date === date && e.status === "approved");
        if (!hasLog && !excused) count++;
        else break;
      }
      if (count >= 3) result.push({ ...s, days: count });
    });
    return result;
  }, [students, logs, excuses]);

  /* نمودار ماهانه */
  const monthCompareData = useMemo(() => {
    const now = new Date();
    const thisMonth = now.getMonth();
    const thisYear = now.getFullYear();
    const lastMonth = thisMonth === 0 ? 11 : thisMonth - 1;
    const lastMonthYear = thisMonth === 0 ? thisYear - 1 : thisYear;

    let thisPresent = 0, thisAbsent = 0, thisLate = 0;
    let lastPresent = 0, lastAbsent = 0, lastLate = 0;

    logs.forEach((l) => {
      const d = new Date(l.date);
      if (d.getMonth() === thisMonth && d.getFullYear() === thisYear) {
        thisPresent++;
        if (l.checkIn > CUTOFF_LATE) thisLate++;
      }
    });
    students.forEach((s) => {
      for (let d = 1; d <= 31; d++) {
        const date = new Date(thisYear, thisMonth, d);
        if (date > now) break;
        if (date.getDay() === 5) continue;
        const iso = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
        if (!logs.find((l) => l.studentId === s.id && l.date === iso)) thisAbsent++;
      }
    });

    for (let d = 1; d <= 31; d++) {
      const date = new Date(lastMonthYear, lastMonth, d);
      if (date.getMonth() !== lastMonth) break;
      if (date.getDay() === 5) continue;
      const iso = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
      const dayLogs = logs.filter((l) => l.date === iso);
      lastPresent += dayLogs.length;
      lastLate += dayLogs.filter((l) => l.checkIn > CUTOFF_LATE).length;
    }
    lastAbsent = students.length * 30 - lastPresent;

    return [
      { name: "ماه قبل", حاضر: lastPresent, غایب: Math.max(0, lastAbsent), تاخیر: lastLate },
      { name: "این ماه", حاضر: thisPresent, غایب: Math.max(0, thisAbsent), تاخیر: thisLate },
    ];
  }, [students, logs]);

  const classData = useMemo(() => {
    return GRADES.map((g) => {
      const inGrade = students.filter((s) => s.grade === g);
      const presentInGrade = inGrade.filter((s) => todayLogs.find((l) => l.studentId === s.id)).length;
      const rate = inGrade.length ? Math.round((presentInGrade / inGrade.length) * 100) : 0;
      return { grade: g.replace("پایه ", ""), درصد: rate };
    });
  }, [students, todayLogs]);

  const weekData = useMemo(() => {
    const out = [];
    for (let d = 6; d >= 0; d--) {
      const date = daysAgo(d);
      const dayLogs = logs.filter((l) => l.date === date);
      out.push({
        day: new Date(date).toLocaleDateString("fa-IR", { weekday: "short" }),
        حاضر: dayLogs.length,
        تاخیر: dayLogs.filter((l) => l.checkIn > CUTOFF_LATE).length,
      });
    }
    return out;
  }, [logs]);

  const pieData = [
    { name: "حاضر به‌موقع", value: present - late, color: "#2f6f5e" },
    { name: "تأخیر", value: late, color: "#c8912f" },
    { name: "غیبت موجه", value: excusedToday, color: "#4a6fa5" },
    { name: "غایب", value: absent, color: "#b8453b" },
  ];

  const [scanInput, setScanInput] = useState("");
  function handleScan(e) {
    e.preventDefault();
    if (!scanInput.trim()) return;
    onScan(scanInput.trim());
    setScanInput("");
  }

  return (
    <div className="space-y-6">
      {pastCutoff && absentStudents.length > 0 && (
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl px-5 py-4 flex items-start gap-3">
          <AlertTriangle size={20} className="shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-sm">هشدار غیبت خودکار — {absentStudents.length} دانش‌آموز تا ساعت {CUTOFF_ABSENT_CHECK} ثبت ورود نداشته‌اند</p>
            <p className="text-xs opacity-80 mt-1">{absentStudents.slice(0, 5).map((s) => s.name).join("، ")}{absentStudents.length > 5 ? " و دیگران" : ""}</p>
          </div>
        </div>
      )}

      {consecutiveAbsent.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl px-5 py-4 flex items-start gap-3">
          <AlertTriangle size={20} className="shrink-0 mt-0.5 text-amber-600" />
          <div>
            <p className="font-bold text-sm">هشدار غیبت متوالی — {consecutiveAbsent.length} دانش‌آموز ۳ روز یا بیشتر غایب هستند</p>
            <p className="text-xs opacity-80 mt-1">{consecutiveAbsent.map((s) => `${s.name} (${s.days} روز)`).join("، ")}</p>
          </div>
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[var(--paper)] rounded-2xl border border-[var(--rule)] p-5">
          <p className="text-xs opacity-60 mb-2">حاضرین امروز</p>
          <p className="text-3xl font-bold text-[var(--teal)]">{present}<span className="text-base opacity-40"> / {students.length}</span></p>
        </div>
        <div className="bg-[var(--paper)] rounded-2xl border border-[var(--rule)] p-5">
          <p className="text-xs opacity-60 mb-2">دارای تأخیر</p>
          <p className="text-3xl font-bold text-[var(--gold-deep)]">{late}</p>
        </div>
        <div className="bg-[var(--paper)] rounded-2xl border border-[var(--rule)] p-5">
          <p className="text-xs opacity-60 mb-2">غیبت موجه</p>
          <p className="text-3xl font-bold" style={{ color: "#4a6fa5" }}>{excusedToday}</p>
        </div>
        <div className="bg-[var(--paper)] rounded-2xl border border-[var(--rule)] p-5">
          <p className="text-xs opacity-60 mb-2">غایبین</p>
          <p className="text-3xl font-bold text-[var(--red)]">{absent}</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 bg-[var(--paper)] rounded-2xl border border-[var(--rule)] p-5">
          <p className="font-bold text-sm mb-4">روند حضور و تأخیر هفتهٔ اخیر</p>
          <div style={{ width: "100%", height: 220 }}>
            <ResponsiveContainer>
              <LineChart data={weekData}>
                <CartesianGrid stroke="var(--rule)" strokeDasharray="3 3" />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip contentStyle={{ fontFamily: "Vazirmatn", direction: "rtl", borderRadius: 10, background: "var(--paper)", border: "1px solid var(--rule)" }} />
                <Line type="monotone" dataKey="حاضر" stroke="#2f6f5e" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="تاخیر" stroke="#c8912f" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="lg:col-span-2 bg-[var(--paper)] rounded-2xl border border-[var(--rule)] p-5">
          <p className="font-bold text-sm mb-4">وضعیت امروز</p>
          <div style={{ width: "100%", height: 220 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={45} outerRadius={75} paddingAngle={3}>
                  {pieData.map((d, i) => <Cell key={i} fill={d.color} />)}
                </Pie>
                <Tooltip contentStyle={{ fontFamily: "Vazirmatn", direction: "rtl", borderRadius: 10, background: "var(--paper)", border: "1px solid var(--rule)" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-[var(--paper)] rounded-2xl border border-[var(--rule)] p-5">
        <p className="font-bold text-sm mb-4 flex items-center gap-2">
          <BarChart3 size={16} /> مقایسهٔ ماهانه — حضور، غیبت و تأخیر
        </p>
        <div style={{ width: "100%", height: 220 }}>
          <ResponsiveContainer>
            <BarChart data={monthCompareData}>
              <CartesianGrid stroke="var(--rule)" strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip contentStyle={{ fontFamily: "Vazirmatn", direction: "rtl", borderRadius: 10, background: "var(--paper)", border: "1px solid var(--rule)" }} />
              <Bar dataKey="حاضر" fill="#2f6f5e" radius={[6, 6, 0, 0]} />
              <Bar dataKey="تاخیر" fill="#c8912f" radius={[6, 6, 0, 0]} />
              <Bar dataKey="غایب" fill="#b8453b" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-[var(--paper)] rounded-2xl border border-[var(--rule)] p-5">
        <p className="font-bold text-sm mb-4">درصد حضور به تفکیک کلاس (امروز)</p>
        <div style={{ width: "100%", height: 200 }}>
          <ResponsiveContainer>
            <BarChart data={classData}>
              <CartesianGrid stroke="var(--rule)" strokeDasharray="3 3" />
              <XAxis dataKey="grade" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} domain={[0, 100]} />
              <Tooltip contentStyle={{ fontFamily: "Vazirmatn", direction: "rtl", borderRadius: 10, background: "var(--paper)", border: "1px solid var(--rule)" }} />
              <Bar dataKey="درصد" fill="#9c6d1e" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-[var(--navy-2)] rounded-2xl p-6 text-[var(--paper)]">
        <div className="flex items-center gap-2 mb-4">
          <ScanLine size={20} className="text-[var(--gold)] sa-pulse rounded-full" />
          <p className="font-bold">شبیه‌ساز دستگاه کارت‌خوان</p>
        </div>
        <p className="text-xs opacity-60 mb-4">در نسخهٔ واقعی، این ورودی از یک دستگاه کارت‌خوان یا سنسور اثر انگشت متصل به رزبری‌پای/ESP32 از طریق API دریافت می‌شود. اینجا می‌توانید کد کارت را برای آزمایش وارد کنید.</p>
        <form onSubmit={handleScan} className="flex gap-2 flex-wrap">
          <input
            value={scanInput}
            onChange={(e) => setScanInput(e.target.value)}
            placeholder="مثلاً CARD-8801 یا کد دانش‌آموزی 10003"
            className="sa-focus flex-1 min-w-[200px] px-4 py-2.5 rounded-xl bg-white/10 border border-white/20 text-sm placeholder:text-white/40 sa-mono"
          />
          <button type="submit" className="sa-focus bg-[var(--gold)] text-[var(--navy)] font-bold px-5 py-2.5 rounded-xl hover:brightness-110">
            ثبت تردد
          </button>
        </form>
        <div className="flex gap-3 mt-3 text-xs opacity-50 flex-wrap">
          {students.slice(0, 4).map((s) => (
            <button key={s.id} onClick={() => onScan(s.cardId)} className="sa-focus underline decoration-dotted hover:text-[var(--gold)]">
              تست سریع: {s.cardId}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* پنل مدیریت — دانش‌آموزان + نمرهٔ انضباطی                             */
/* ------------------------------------------------------------------ */

function AdminStudents({ students, setStudents, logs, excuses, onToast }) {
  const [query, setQuery] = useState("");
  const [form, setForm] = useState({ name: "", grade: GRADES[0], guardianPhone: "", cardId: "", method: "rfid" });

  const filtered = students.filter((s) => s.name.includes(query) || s.code.includes(query));

  function calcDiscipline(studentId) {
    let score = 0;
    const recentLogs = logs.filter((l) => l.studentId === studentId);
    recentLogs.forEach((l) => { if (l.checkIn > CUTOFF_LATE) score -= 1; });
    const allDates = [...new Set(logs.map((l) => l.date))];
    allDates.forEach((date) => {
      const hasLog = recentLogs.find((l) => l.date === date);
      const excused = excuses.find((e) => e.studentId === studentId && e.date === date && e.status === "approved");
      if (!hasLog && !excused) score -= 2;
    });
    return score;
  }

  function addStudent(e) {
    e.preventDefault();
    if (!form.name.trim() || !form.cardId.trim()) return;
    const nextCode = `${10000 + students.length}`;
    setStudents([...students, {
      id: `std-${Date.now()}`,
      code: nextCode,
      name: form.name.trim(),
      grade: form.grade,
      guardianPhone: form.guardianPhone.trim() || "—",
      cardId: form.cardId.trim(),
      method: form.method,
    }]);
    setForm({ name: "", grade: GRADES[0], guardianPhone: "", cardId: "", method: "rfid" });
    onToast("دانش‌آموز جدید ثبت شد");
  }

  function removeStudent(id) {
    setStudents(students.filter((s) => s.id !== id));
    onToast("دانش‌آموز حذف شد");
  }

  return (
    <div className="space-y-6">
      <div className="bg-[var(--paper)] rounded-2xl border border-[var(--rule)] p-5">
        <p className="font-bold text-sm mb-4 flex items-center gap-2"><Plus size={16} /> افزودن دانش‌آموز جدید</p>
        <form onSubmit={addStudent} className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="نام و نام‌خانوادگی" className="sa-focus px-3 py-2 rounded-lg border border-[var(--rule)] text-sm" />
          <select value={form.grade} onChange={(e) => setForm({ ...form, grade: e.target.value })} className="sa-focus px-3 py-2 rounded-lg border border-[var(--rule)] text-sm">
            {GRADES.map((g) => <option key={g}>{g}</option>)}
          </select>
          <input value={form.guardianPhone} onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })} placeholder="شمارهٔ همراه ولی" className="sa-focus px-3 py-2 rounded-lg border border-[var(--rule)] text-sm sa-mono" dir="ltr" />
          <input value={form.cardId} onChange={(e) => setForm({ ...form, cardId: e.target.value })} placeholder="کد کارت / شناسه" className="sa-focus px-3 py-2 rounded-lg border border-[var(--rule)] text-sm sa-mono" dir="ltr" />
          <select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })} className="sa-focus px-3 py-2 rounded-lg border border-[var(--rule)] text-sm">
            <option value="rfid">کارت RFID</option>
            <option value="nfc">کارت NFC</option>
            <option value="fingerprint">اثر انگشت</option>
          </select>
          <button className="sa-focus sm:col-span-2 lg:col-span-5 bg-[var(--navy)] text-[var(--paper)] rounded-lg py-2.5 text-sm font-bold hover:brightness-125">
            ثبت دانش‌آموز
          </button>
        </form>
      </div>

      <div className="bg-[var(--paper)] rounded-2xl border border-[var(--rule)] overflow-hidden">
        <div className="px-5 py-3 border-b border-[var(--rule)] flex items-center justify-between gap-3 flex-wrap">
          <p className="font-bold text-sm">فهرست دانش‌آموزان ({students.length})</p>
          <div className="relative">
            <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 opacity-40" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="جست‌وجو…" className="sa-focus pr-8 pl-3 py-1.5 rounded-lg border border-[var(--rule)] text-sm" />
          </div>
        </div>
        <div className="max-h-96 overflow-y-auto sa-scroll">
          <table className="w-full text-sm">
            <thead className="bg-[var(--paper-2)] sticky top-0">
              <tr className="text-right">
                <th className="px-5 py-2 font-medium">نام</th>
                <th className="px-5 py-2 font-medium">پایه</th>
                <th className="px-5 py-2 font-medium">کد</th>
                <th className="px-5 py-2 font-medium">شناسهٔ کارت</th>
                <th className="px-5 py-2 font-medium">روش</th>
                <th className="px-5 py-2 font-medium">انضباط</th>
                <th className="px-5 py-2 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => {
                const MIcon = METHOD_ICON[s.method];
                const disc = calcDiscipline(s.id);
                return (
                  <tr key={s.id} className="border-t border-[var(--rule)]">
                    <td className="px-5 py-2 font-medium">{s.name}</td>
                    <td className="px-5 py-2 opacity-70">{s.grade}</td>
                    <td className="px-5 py-2 sa-mono opacity-70">{s.code}</td>
                    <td className="px-5 py-2 sa-mono opacity-70">{s.cardId}</td>
                    <td className="px-5 py-2"><span className="inline-flex items-center gap-1 text-xs opacity-70"><MIcon size={13} />{METHOD_LABEL[s.method]}</span></td>
                    <td className="px-5 py-2">
                      <Badge tone={disc >= 0 ? "good" : disc >= -5 ? "warn" : "bad"}>
                        <Shield size={10} className="inline -mt-0.5" /> {disc}
                      </Badge>
                    </td>
                    <td className="px-5 py-2 text-left">
                      <button onClick={() => removeStudent(s.id)} className="sa-focus text-red-500 hover:text-red-700"><Trash2 size={15} /></button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* پنل مدیریت — گزارش تردد و خروجی CSV                                  */
/* ------------------------------------------------------------------ */

function AdminLogs({ students, logs }) {
  const [dateFilter, setDateFilter] = useState(todayStr());
  const dayLogs = logs.filter((l) => l.date === dateFilter).sort((a, b) => (a.checkIn > b.checkIn ? 1 : -1));
  const studentMap = Object.fromEntries(students.map((s) => [s.id, s]));

  function exportCsv() {
    const header = "نام,کد دانش‌آموزی,پایه,ورود,خروج,روش\n";
    const rows = dayLogs.map((l) => {
      const s = studentMap[l.studentId];
      if (!s) return "";
      return `${s.name},${s.code},${s.grade},${l.checkIn},${l.checkOut ?? ""},${METHOD_LABEL[l.method]}`;
    }).join("\n");
    const blob = new Blob(["\uFEFF" + header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `attendance-${dateFilter}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="bg-[var(--paper)] rounded-2xl border border-[var(--rule)] overflow-hidden">
      <div className="px-5 py-3 border-b border-[var(--rule)] flex items-center justify-between gap-3 flex-wrap">
        <p className="font-bold text-sm flex items-center gap-2"><ClipboardList size={16} /> گزارش تردد روزانه</p>
        <div className="flex items-center gap-2">
          <input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} className="sa-focus px-3 py-1.5 rounded-lg border border-[var(--rule)] text-sm sa-mono" />
          <button onClick={exportCsv} className="sa-focus flex items-center gap-1 bg-[var(--navy)] text-[var(--paper)] px-3 py-1.5 rounded-lg text-sm hover:brightness-125">
            <Download size={14} /> خروجی CSV
          </button>
        </div>
      </div>
      <div className="max-h-[420px] overflow-y-auto sa-scroll">
        <table className="w-full text-sm">
          <thead className="bg-[var(--paper-2)] sticky top-0">
            <tr className="text-right">
              <th className="px-5 py-2 font-medium">نام</th>
              <th className="px-5 py-2 font-medium">پایه</th>
              <th className="px-5 py-2 font-medium">ورود</th>
              <th className="px-5 py-2 font-medium">خروج</th>
              <th className="px-5 py-2 font-medium">روش</th>
              <th className="px-5 py-2 font-medium">وضعیت</th>
            </tr>
          </thead>
          <tbody>
            {dayLogs.map((l) => {
              const s = studentMap[l.studentId];
              if (!s) return null;
              const MIcon = METHOD_ICON[l.method];
              return (
                <tr key={l.id} className="border-t border-[var(--rule)]">
                  <td className="px-5 py-2 font-medium">{s.name}</td>
                  <td className="px-5 py-2 opacity-70">{s.grade}</td>
                  <td className="px-5 py-2 sa-mono">{l.checkIn}</td>
                  <td className="px-5 py-2 sa-mono">{l.checkOut ?? "—"}</td>
                  <td className="px-5 py-2"><span className="inline-flex items-center gap-1 text-xs opacity-70"><MIcon size={13} />{METHOD_LABEL[l.method]}</span></td>
                  <td className="px-5 py-2">{l.checkIn > CUTOFF_LATE ? <Badge tone="warn">تأخیر</Badge> : <Badge tone="good">به‌موقع</Badge>}</td>
                </tr>
              );
            })}
            {dayLogs.length === 0 && <tr><td colSpan={6} className="px-5 py-8 text-center opacity-50">تردّدی برای این تاریخ ثبت نشده</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* پنل مدیریت — درخواست‌های مرخصی                                        */
/* ------------------------------------------------------------------ */

function AdminExcuses({ students, excuses, setExcuses, onToast }) {
  const studentMap = Object.fromEntries(students.map((s) => [s.id, s]));
  const sorted = [...excuses].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

  function decide(id, status) {
    setExcuses(excuses.map((e) => (e.id === id ? { ...e, status } : e)));
    onToast(status === "approved" ? "درخواست تأیید شد" : "درخواست رد شد");
  }

  return (
    <div className="bg-[var(--paper)] rounded-2xl border border-[var(--rule)] overflow-hidden">
      <div className="px-5 py-3 border-b border-[var(--rule)] font-bold text-sm flex items-center gap-2">
        <CalendarCheck size={16} /> درخواست‌های مرخصی و غیبت از‌پیش والدین
      </div>
      <div className="max-h-[520px] overflow-y-auto sa-scroll divide-y divide-[var(--rule)]">
        {sorted.map((ex) => {
          const s = studentMap[ex.studentId];
          if (!s) return null;
          return (
            <div key={ex.id} className="px-5 py-4 flex items-start justify-between gap-4 flex-wrap">
              <div>
                <p className="font-bold text-sm">{s.name} <span className="opacity-50 font-normal">— {s.grade}</span></p>
                <p className="text-xs opacity-70 mt-1">برای تاریخ <span className="sa-mono">{faDateJalali(ex.date)}</span> · دلیل: {ex.reason}</p>
              </div>
              <div className="flex items-center gap-2">
                {ex.status === "pending" && (
                  <>
                    <button onClick={() => decide(ex.id, "approved")} className="sa-focus flex items-center gap-1 bg-emerald-600 text-white text-xs px-3 py-1.5 rounded-lg hover:brightness-110">
                      <Check size={13} /> تأیید
                    </button>
                    <button onClick={() => decide(ex.id, "rejected")} className="sa-focus flex items-center gap-1 bg-red-100 text-red-700 text-xs px-3 py-1.5 rounded-lg hover:bg-red-200">
                      <ThumbsDown size={13} /> رد
                    </button>
                  </>
                )}
                {ex.status === "approved" && <Badge tone="good">تأیید شده</Badge>}
                {ex.status === "rejected" && <Badge tone="bad">رد شده</Badge>}
              </div>
            </div>
          );
        })}
        {sorted.length === 0 && <p className="px-5 py-8 text-center text-sm opacity-50">هنوز درخواستی از والدین ثبت نشده</p>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* پنل مدیریت — اطلاعیه مدیر                                            */
/* ------------------------------------------------------------------ */

function AdminAnnouncements({ announcements, setAnnouncements, onToast }) {
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");

  function addAnnouncement(e) {
    e.preventDefault();
    if (!title.trim() || !text.trim()) return;
    setAnnouncements([...announcements, {
      id: `ann-${Date.now()}`,
      title: title.trim(),
      text: text.trim(),
      date: todayStr(),
    }]);
    setTitle("");
    setText("");
    onToast("اطلاعیه منتشر شد");
  }

  function removeAnnouncement(id) {
    setAnnouncements(announcements.filter((a) => a.id !== id));
    onToast("اطلاعیه حذف شد");
  }

  return (
    <div className="space-y-6">
      <div className="bg-[var(--paper)] rounded-2xl border border-[var(--rule)] p-5">
        <p className="font-bold text-sm mb-4 flex items-center gap-2"><MessageSquare size={16} /> انتشار اطلاعیهٔ جدید</p>
        <form onSubmit={addAnnouncement} className="space-y-3">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="عنوان اطلاعیه" className="sa-focus w-full px-3 py-2 rounded-lg border border-[var(--rule)] text-sm" />
          <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="متن اطلاعیه…" rows={3} className="sa-focus w-full px-3 py-2 rounded-lg border border-[var(--rule)] text-sm resize-none" />
          <button className="sa-focus bg-[var(--navy)] text-[var(--paper)] rounded-lg px-5 py-2.5 text-sm font-bold hover:brightness-125">
            انتشار اطلاعیه
          </button>
        </form>
      </div>

      <div className="bg-[var(--paper)] rounded-2xl border border-[var(--rule)] overflow-hidden">
        <div className="px-5 py-3 border-b border-[var(--rule)] font-bold text-sm flex items-center gap-2">
          <MessageSquare size={16} /> اطلاعیه‌های منتشرشده ({announcements.length})
        </div>
        <div className="max-h-[400px] overflow-y-auto sa-scroll divide-y divide-[var(--rule)]">
          {announcements.map((a) => (
            <div key={a.id} className="px-5 py-4 flex items-start justify-between gap-4">
              <div>
                <p className="font-bold text-sm">{a.title}</p>
                <p className="text-xs opacity-70 mt-1 leading-6">{a.text}</p>
                <p className="text-[10px] opacity-40 mt-2 sa-mono">{a.date}</p>
              </div>
              <button onClick={() => removeAnnouncement(a.id)} className="sa-focus text-red-500 hover:text-red-700 shrink-0">
                <Trash2 size={15} />
              </button>
            </div>
          ))}
          {announcements.length === 0 && <p className="px-5 py-8 text-center text-sm opacity-50">هنوز اطلاعیه‌ای منتشر نشده</p>}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* پنل مدیریت — پیشنهادها                                               */
/* ------------------------------------------------------------------ */

function AdminIdeas() {
  const ideas = [
    { icon: Bell, title: "اطلاع‌رسانی هوشمند به والدین", body: "پیامک یا نوتیفیکیشن اپ فوری هنگام ورود/خروج، و هشدار در صورت عدم ورود تا ساعت مشخص." },
    { icon: BarChart3, title: "تحلیل الگوی غیبت", body: "شناسایی خودکار دانش‌آموزانی که روند غیبت/تأخیر افزایشی دارند و گزارش هفتگی به مشاور مدرسه." },
    { icon: CreditCard, title: "کارت چندمنظوره", body: "همان کارت برای بوفه/سلف‌سرویس، امانت کتابخانه و کنترل تردد به آزمایشگاه هم استفاده شود." },
    { icon: ScanLine, title: "کنترل تردد اتوبوس مدرسه", body: "کارت‌خوان روی درب سرویس مدرسه؛ اطلاع لحظه‌ای سوار/پیاده‌شدن به والدین." },
    { icon: AlertTriangle, title: "دکمهٔ اضطراری", body: "دکمهٔ فیزیکی یا نرم‌افزاری برای هشدار سریع تخلیهٔ اضطراری با شمارش خودکار حاضرین." },
    { icon: Fingerprint, title: "ورود مهمان و بازدیدکننده", body: "ثبت موقت مراجعان غیر دانش‌آموز با کارت مهمان و محدودیت زمانی." },
    { icon: Settings, title: "همگام‌سازی با سامانهٔ سناد/شاد", body: "خروجی استاندارد برای ارسال آمار حضور به سامانه‌های وزارت آموزش و پرورش." },
    { icon: LayoutDashboard, title: "دستیار صوتی حضور غیاب", body: "اعلام صوتی نام دانش‌آموز هنگام تأخیر برای هشدار سریع مسئول نگهبانی." },
  ];
  return (
    <div className="bg-[var(--paper)] rounded-2xl border border-[var(--rule)] p-6">
      <p className="font-bold mb-1">پیشنهادهای پیشرفته برای توسعهٔ آینده</p>
      <p className="text-xs opacity-60 mb-5">این‌ها در این نسخهٔ نمایشی پیاده‌سازی نشده‌اند، ولی مسیر رشد طبیعی سامانه‌اند.</p>
      <div className="grid sm:grid-cols-2 gap-4">
        {ideas.map((it, i) => (
          <div key={i} className="flex gap-3 bg-[var(--paper-2)] rounded-xl p-4">
            <it.icon size={20} className="text-[var(--gold-deep)] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-sm mb-1">{it.title}</p>
              <p className="text-xs opacity-70 leading-6">{it.body}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* پنل مدیریت — چارچوب اصلی                                             */
/* ------------------------------------------------------------------ */

function AdminLoginPage({ onLogin, onExit, dark }) {
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    if (user === "admin" && pass === "1234") {
      onLogin();
    } else {
      setError("نام کاربری یا رمز عبور اشتباه است");
      setTimeout(() => setError(""), 2000);
    }
  }

  return (
    <div className="sa-root min-h-screen w-full">
      <GlobalStyle dark={dark} />
      <header className="bg-[var(--navy)] text-[var(--paper)] px-6 py-4 flex items-center justify-between border-b border-white/10">
        <div className="flex items-center gap-2">
          <LayoutDashboard size={22} className="text-[var(--gold)]" />
          <span className="font-bold">ورود به پنل مدیریت</span>
        </div>
        <button onClick={onExit} className="sa-focus flex items-center gap-1 text-sm opacity-70 hover:opacity-100">
          <LogOut size={16} /> خروج
        </button>
      </header>

      <div className="flex items-center justify-center p-6" style={{ minHeight: "calc(100vh - 64px)" }}>
        <div className="max-w-sm w-full">
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-2xl bg-[var(--gold)]/10 flex items-center justify-center mx-auto mb-4">
              <School size={32} className="text-[var(--gold)]" />
            </div>
            <h1 className="text-2xl font-bold text-[var(--paper)] mb-1">دبیرستان شهدای مکه</h1>
            <p className="text-sm text-[var(--paper)]/50">برای ورود، اطلاعات خود را وارد کنید</p>
          </div>

          <div className="bg-[var(--paper)] rounded-2xl border border-[var(--rule)] p-6 shadow-2xl">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-1.5 block">نام کاربری</label>
                <input
                  value={user}
                  onChange={(e) => setUser(e.target.value)}
                  placeholder="admin"
                  className="sa-focus w-full px-4 py-2.5 rounded-xl border border-[var(--rule)] text-sm"
                  required
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">رمز عبور</label>
                <input
                  type="password"
                  value={pass}
                  onChange={(e) => setPass(e.target.value)}
                  placeholder="••••"
                  className="sa-focus w-full px-4 py-2.5 rounded-xl border border-[var(--rule)] text-sm"
                  required
                />
              </div>
              {error && (
                <div className="bg-red-50 text-red-700 text-xs px-4 py-2.5 rounded-xl flex items-center gap-2">
                  <XCircle size={14} /> {error}
                </div>
              )}
              <button className="sa-focus w-full bg-[var(--navy)] text-[var(--paper)] rounded-xl py-3 text-sm font-bold hover:brightness-125 transition-all">
                ورود
              </button>
            </form>
          </div>

          <p className="text-center text-[var(--paper)]/30 text-[11px] mt-6">
            نام کاربری: <span className="sa-mono">admin</span> — رمز عبور: <span className="sa-mono">1234</span>
          </p>
        </div>
      </div>
    </div>
  );
}

function AdminPortal({ students, setStudents, logs, setLogs, excuses, setExcuses, announcements, setAnnouncements, onExit, dark, setDark }) {
  const [tab, setTab] = useState("dashboard");
  const [toast, setToast] = useState(null);
  const pendingCount = excuses.filter((e) => e.status === "pending").length;

  function fireToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  }

  function handleScan(cardOrCode) {
    const student = students.find((s) => s.cardId === cardOrCode || s.code === cardOrCode);
    if (!student) { fireToast("کارت شناسایی نشد ✗"); return; }
    const date = todayStr();
    const existing = logs.find((l) => l.studentId === student.id && l.date === date);
    if (!existing) {
      setLogs([...logs, { id: `log-${Date.now()}`, studentId: student.id, date, checkIn: nowTimeStr(), checkOut: null, method: student.method }]);
      fireToast(`ورود ${student.name} ثبت شد ✓ — پیامک برای والدین ارسال شد`);
    } else if (!existing.checkOut) {
      setLogs(logs.map((l) => (l.id === existing.id ? { ...l, checkOut: nowTimeStr() } : l)));
      fireToast(`خروج ${student.name} ثبت شد ✓ — پیامک برای والدین ارسال شد`);
    } else {
      fireToast(`${student.name} امروز قبلاً ورود و خروج ثبت کرده`);
    }
  }

  const nav = [
    { key: "dashboard", label: "داشبورد", icon: LayoutDashboard },
    { key: "students", label: "دانش‌آموزان", icon: Users },
    { key: "logs", label: "گزارش تردد", icon: ClipboardList },
    { key: "excuses", label: "مرخصی‌ها", icon: CalendarCheck, badge: pendingCount },
    { key: "announcements", label: "اطلاعیه‌ها", icon: MessageSquare },
    { key: "ideas", label: "پیشنهادها", icon: BarChart3 },
  ];

  return (
    <div className="sa-root min-h-screen w-full flex">
      <GlobalStyle dark={dark} />
      <Toast toast={toast} />
      <aside className="w-60 shrink-0 bg-[var(--navy)] text-[var(--paper)] p-4 flex flex-col gap-1">
        <div className="flex items-center justify-between px-2 py-3 mb-2">
          <div className="flex items-center gap-2">
            <School size={20} className="text-[var(--gold)]" />
            <span className="font-bold text-sm">پنل مدیریت</span>
          </div>
          <DarkToggle dark={dark} setDark={setDark} />
        </div>
        {nav.map((n) => (
          <button
            key={n.key}
            onClick={() => setTab(n.key)}
            className={`sa-focus flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm text-right transition-colors ${tab === n.key ? "bg-[var(--gold)] text-[var(--navy)] font-bold" : "hover:bg-white/10 opacity-80"}`}
          >
            <n.icon size={16} /> {n.label}
            {!!n.badge && (
              <span className={`ms-auto text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center ${tab === n.key ? "bg-[var(--navy)] text-[var(--gold)]" : "bg-[var(--red)] text-white"}`}>
                {n.badge}
              </span>
            )}
          </button>
        ))}
        <div className="flex-1" />
        <button onClick={onExit} className="sa-focus flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm opacity-90 hover:opacity-100 bg-white/10">
          <LogOut size={16} /> خروج
        </button>
      </aside>
      <main className="flex-1 p-6 bg-[var(--paper-2)] overflow-y-auto sa-scroll">
        {tab === "dashboard" && <AdminDashboard students={students} logs={logs} excuses={excuses} onScan={handleScan} />}
        {tab === "students" && <AdminStudents students={students} setStudents={setStudents} logs={logs} excuses={excuses} onToast={fireToast} />}
        {tab === "logs" && <AdminLogs students={students} logs={logs} />}
        {tab === "excuses" && <AdminExcuses students={students} excuses={excuses} setExcuses={setExcuses} onToast={fireToast} />}
        {tab === "announcements" && <AdminAnnouncements announcements={announcements} setAnnouncements={setAnnouncements} onToast={fireToast} />}
        {tab === "ideas" && <AdminIdeas />}
      </main>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* برنامهٔ اصلی                                                         */
/* ------------------------------------------------------------------ */

export default function SchoolAttendanceApp() {
  const [view, setView] = useState("gate");
  const [adminAuth, setAdminAuth] = useState(false);
  const [students, setStudents] = useState([]);
  const [logs, setLogs] = useState([]);
  const [excuses, setExcuses] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [dark, setDark] = useState(false);
  const [loading, setLoading] = useState(true);
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    try {
      const v = localStorage.getItem("sa-version");
      const s = localStorage.getItem("sa-students");
      const l = localStorage.getItem("sa-attendance-logs");
      const e = localStorage.getItem("sa-excuses");
      const a = localStorage.getItem("sa-announcements");
      const d = localStorage.getItem("sa-dark");
      if (s && l && v === "2") {
        setStudents(JSON.parse(s));
        setLogs(JSON.parse(l));
        setExcuses(e ? JSON.parse(e) : []);
        setAnnouncements(a ? JSON.parse(a) : []);
        setDark(d === "true");
      } else {
        const seedStudents = buildSeedStudents();
        const seedLogs = buildSeedLogs(seedStudents);
        setStudents(seedStudents);
        setLogs(seedLogs);
        setExcuses([]);
        setAnnouncements([]);
        localStorage.setItem("sa-version", "2");
        localStorage.setItem("sa-students", JSON.stringify(seedStudents));
        localStorage.setItem("sa-attendance-logs", JSON.stringify(seedLogs));
        localStorage.setItem("sa-excuses", JSON.stringify([]));
        localStorage.setItem("sa-announcements", JSON.stringify([]));
      }
    } catch {
      const seedStudents = buildSeedStudents();
      setStudents(seedStudents);
      setLogs(buildSeedLogs(seedStudents));
      setExcuses([]);
      setAnnouncements([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!loading) {
      try { localStorage.setItem("sa-students", JSON.stringify(students)); } catch {}
    }
  }, [students, loading]);

  useEffect(() => {
    if (!loading) {
      try { localStorage.setItem("sa-attendance-logs", JSON.stringify(logs)); } catch {}
    }
  }, [logs, loading]);

  useEffect(() => {
    if (!loading) {
      try { localStorage.setItem("sa-excuses", JSON.stringify(excuses)); } catch {}
    }
  }, [excuses, loading]);

  useEffect(() => {
    if (!loading) {
      try { localStorage.setItem("sa-announcements", JSON.stringify(announcements)); } catch {}
    }
  }, [announcements, loading]);

  useEffect(() => {
    try { localStorage.setItem("sa-dark", JSON.stringify(dark)); } catch {}
  }, [dark]);

  if (loading) {
    return (
      <div className="sa-root min-h-[400px] flex items-center justify-center">
        <GlobalStyle dark={dark} />
        <p className="text-[var(--paper)] text-sm opacity-70">در حال بارگذاری دفتر حضور و غیاب…</p>
      </div>
    );
  }

  if (view === "gate") return <GatePage onEnter={setView} dark={dark} setDark={setDark} />;
  if (view === "parent")
    return (
      <ParentPortal
        students={students}
        logs={logs}
        excuses={excuses}
        setExcuses={setExcuses}
        announcements={announcements}
        onExit={() => setView("gate")}
        dark={dark}
        setDark={setDark}
      />
    );
  if (view === "admin" && !adminAuth)
    return (
      <AdminLoginPage
        onLogin={() => setAdminAuth(true)}
        onExit={() => setView("gate")}
        dark={dark}
      />
    );
  return (
    <AdminPortal
      students={students}
      setStudents={setStudents}
      logs={logs}
      setLogs={setLogs}
      excuses={excuses}
      setExcuses={setExcuses}
      announcements={announcements}
      setAnnouncements={setAnnouncements}
      onExit={() => { setView("gate"); setAdminAuth(false); }}
      dark={dark}
      setDark={setDark}
    />
  );
}
