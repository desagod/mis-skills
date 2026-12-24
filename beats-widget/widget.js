// Beats de la semana: a mixer whose 7 channels are the days of the week. Each beat made moves a fader up.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const P = (light, dark) => ({ light, dark });
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o, hidden: undefined })),
    quiet: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o, hidden: undefined })),
    round: (icon, label, action, args, o) => Button({ action, args, hidden: o?.hidden }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o, hidden: undefined })),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };

const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);
const daysInMonth = (year, month) => partsOf(dayAt(year, month + 1, 0)).n;
const weekdayLabels = (locale, firstWeekday = 0, width = "narrow") => daysFrom(3 + firstWeekday, 7).map(day => sayDay(day, locale, { weekday: width }));

const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));
const firstOf = ctx => (settingsOf(ctx).weekStartsOn === "Domingo" ? 0 : 1);
const goalOf = ctx => Math.max(1, Math.round(+settingsOf(ctx).weeklyGoal || 5));
const todayOf = ctx => dayOf(ctx.now, ctx.timeZone);
const got = (ctx, d) => ctx.state.log?.[String(d)] ?? 0;
const weekDays = ctx => weekOf(todayOf(ctx), firstOf(ctx));
const total = ctx => weekDays(ctx).reduce((a, d) => a + got(ctx, d), 0);

const S = system({ ground: P("#FFC79B", "#3C1E01"), well: P("#FFB06E", "#512A01"), ink: P("#321800", "#FEEFE3"), gray: P("#321800BF", "#FEEFE3B8"), accent: P("#6B3900", "#FFB578"), muted: P("#321800B8", "#FEEFE39E") });
const { t, second, main, quiet, round, root, ink, accent } = S;
const TRACK = P("#32180026", "#FEEFE326");

// 1 day channel: a bar that grows from its dot on the floor, with the fader knob on top.
const fader = (v, scale, w, h, o = {}) => {
  const k = Math.min(1, v / scale), tw = Math.max(6, Math.round(w * 0.32)), kh = Math.max(6, Math.round(w * 0.36));
  return ZStack({ align: "bottom", width: w, height: h, opacity: o.future ? 0.45 : 1, label: o.label },
    v > 0 ? Capsule({ fill: accent, width: tw, height: Math.max(tw, k * (h - kh) + kh / 2), accentable: true }) : null,
    v > 0 ? RoundedRectangle({ radius: 3, fill: ink, width: w, height: kh, offset: { y: -k * (h - kh) } }) : Circle({ fill: o.today ? ink : TRACK, width: tw, height: tw }));
};
// The master fader: the week against the goal. A track, the level from the floor, the knob at the level.
const meter = (n, goal, w, h, label) => {
  const k = Math.min(1, n / goal), tw = Math.round(w * 0.3), kh = Math.round(w * 0.5);
  return ZStack({ align: "bottom", width: w, height: h, label },
    Capsule({ fill: TRACK, width: tw, height: h }),
    Capsule({ fill: accent, width: tw, height: Math.max(tw, k * (h - kh) + kh / 2), accentable: true }),
    RoundedRectangle({ radius: 4, fill: ink, width: w, height: kh, offset: { y: -k * (h - kh) } }));
};

widget = {
  layout: 2,
  settings: {
    weekStartsOn: { title: "La semana empieza", type: "list", choices: ["Lunes", "Domingo"], default: "Lunes" },
    weeklyGoal: { title: "Meta semanal", type: "number", min: 1, max: 99, step: 1, default: 5 },
  },
  initialState: { log: {} },
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    add(ctx) { const s = ctx.state, td = todayOf(ctx), k = String(td); s.log = Object.fromEntries([...Object.entries(s.log ?? {}).filter(([d]) => +d >= td - 90 && d !== k), [k, (s.log?.[k] ?? 0) + 1]]); },
    remove(ctx) { const s = ctx.state, k = String(todayOf(ctx)); if (!(s.log?.[k] > 0)) return; s.log = { ...s.log, [k]: s.log[k] - 1 }; },
  },
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, goal = goalOf(ctx), n = total(ctx), td = todayOf(ctx), days = weekDays(ctx);
    const letters = weekdayLabels(ctx.locale, firstOf(ctx)), names = weekdayLabels(ctx.locale, firstOf(ctx), "long");
    const scale = Math.max(3, ...days.map(d => got(ctx, d)));
    const verdict = n >= goal ? "Meta cumplida" : "Faltan " + count(goal - n, "beat");
    const none = got(ctx, td) === 0;
    const add = (label = "+1 beat", o = {}) => main(label, "add", {}, { height: 40, padding: 0, maxWidth: "infinity", ...o });
    const minus = round("minus", "Quitar un beat de hoy", "remove", {}, { hidden: none, color: ink, border: { color: TRACK, width: 1 }, clip: "circle" });
    const master = (w, h) => meter(n, goal, w, h, n + " de " + goal + " beats esta semana");
    const channels = (w, h, counts, spacing) => HStack({ spacing: spacing ?? 0, maxWidth: spacing == null ? "infinity" : undefined, align: "top" }, days.map((d, i) => [
      VStack({ spacing: 4 },
        fader(got(ctx, d), scale, w, h, { future: d > td, today: d === td, label: names[i] + ", " + count(got(ctx, d), "beat") }),
        (d === td ? t : second)(letters[i], 13, d === td ? "semibold" : "regular", { fixedSize: true }),
        counts ? t(d > td ? "·" : got(ctx, d), 13, "semibold", { color: d > td ? S.muted : ink, monospacedDigit: true, contentTransition: "numericText", fixedSize: true }) : null),
      spacing == null && i < 6 ? Spacer({ minLength: 0 }) : null]));
    const month = () => {
      const p = partsOf(td), len = daysInMonth(p.year, p.month), first = dayAt(p.year, p.month, 1), list = daysFrom(first, len);
      const top = Math.max(1, ...list.map(d => got(ctx, d))), sum = list.reduce((a, d) => a + got(ctx, d), 0);
      const name = formatOf(ctx.locale, { month: "long", timeZone: "UTC" }).format(new Date(td * DAY));
      const start = weekOf(first, firstOf(ctx))[0], cells = Math.ceil((first + len - start) / 7) * 7;
      return VStack({ align: "leading", spacing: 8, maxWidth: "infinity" },
        HStack({ maxWidth: "infinity" }, t(name.charAt(0).toUpperCase() + name.slice(1), 15, "semibold"), Spacer(), second(count(sum, "beat") + " este mes", 15, { contentTransition: "numericText" })),
        HStack({ width: 196 }, letters.map((l, i) => [second(l, 13, { fixedSize: true, width: 20, textAlign: "center" }), i < 6 ? Spacer({ minLength: 0 }) : null])),
        Dots({ data: daysFrom(start, cells).map(d => (d < first || d >= first + len ? null : d > td ? 0 : got(ctx, d) / top)), columns: 7, gap: 0.35, color: accent, empty: TRACK, today: td - start, width: 196, label: count(sum, "beat") + " este mes" }));
    };
    const heroBlock = VStack({ align: "leading", spacing: 2, maxWidth: "infinity", frameAlign: "leading" },
      second("Beats esta semana"), t(n + " de " + goal, 34, "bold", { contentTransition: "numericText", accentable: true }),
      t(verdict, 15, "semibold", { padding: { top: 4 } }));
    const buttons = HStack({ spacing: 8, margin: { horizontal: -4, bottom: -4 } }, add(), quiet("Quitar", "remove", {}, { icon: "minus", hidden: none, height: 40 }));

    const weekLine = n >= goal ? "Esta semana: meta cumplida" : "Esta semana: faltan " + (goal - n);
    if (f === "small") return HStack({ ...root, spacing: 8, align: "top" },
      VStack({ align: "leading", spacing: 0, ...FULL },
        HStack({ spacing: 0, height: 32, maxWidth: "infinity", margin: { top: -4 } }, second("Beats"), Spacer(), minus),
        t(n + "/" + goal, 34, "bold", { contentTransition: "numericText", accentable: true, minScale: 0.6, maxWidth: "infinity", frameAlign: "leading" }),
        Spacer({ minLength: 8 }),
        HStack({ margin: { leading: -4, bottom: -4 } }, add("1", { icon: "plus" }))),
      master(28, H - 40));
    if (f === "medium") return HStack({ ...root, spacing: 20, align: "top" },
      VStack({ align: "leading", spacing: 0, ...FULL },
        second(weekLine),
        t(n + " de " + goal + " beats", 34, "bold", { contentTransition: "numericText", accentable: true, minScale: 0.6, padding: { top: 2 } }),
        Spacer({ minLength: 8 }),
        HStack({ spacing: 8, margin: { leading: -4, bottom: -4 } }, add(), minus)),
      master(36, H - 40));
    const side = (body, w) => HStack({ spacing: 20, align: "top", height: body },
      VStack({ align: "leading", spacing: 16, ...FULL }, heroBlock, Spacer({ minLength: 0 }), channels(w, body - 85 - 16 - 38 - 20, true)),
      master(48, body));
    if (f === "extraWide") return HStack({ ...root, spacing: 32, align: "top" },
      VStack({ align: "leading", spacing: 16, ...FULL }, side(H - 40 - 56, 24), buttons),
      VStack({ ...FULL }, month()));
    const xl = f === "extraLarge";
    return VStack({ ...root, spacing: 16, align: "leading" },
      side(H - 40 - 56 - (xl ? 234 : 0), 24),
      xl ? month() : null,
      buttons);
  },
  lockScreen: {
    circular: ctx => Gauge({ value: Math.min(total(ctx), goalOf(ctx)), max: goalOf(ctx), valueLabel: String(total(ctx)), label: "Beats", style: "circularCapacity" }),
    rectangular: ctx => VStack({ align: "leading", spacing: 3, maxWidth: "infinity", frameAlign: "leading" },
      HStack({ spacing: 4 }, Icon("music-note", { font: 14, style: "fill" }), Text("Beats", { font: 15, weight: "semibold" })),
      Text(total(ctx) + " de " + goalOf(ctx) + " esta semana", { font: 15, lineLimit: 1, minScale: 0.6 }),
      Progress({ value: Math.min(total(ctx), goalOf(ctx)), total: goalOf(ctx) })),
    inline: ctx => Text(total(ctx) + " de " + goalOf(ctx) + " beats", { lineLimit: 1, minScale: 0.6 }),
  },
  control: ctx => ({ title: "Sumar beat", value: total(ctx) + " de " + goalOf(ctx), icon: "music-note", action: "add" }),
  extraWide: ctx => widget.render(ctx),
};
