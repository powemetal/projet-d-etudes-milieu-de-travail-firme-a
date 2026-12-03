// Heure locale du studio (Montréal), au format de l'application : « 14h05 », « 9h30 ».
// Le serveur peut tourner en UTC (Vercel) : le fuseau est donc imposé.
const formatHeure = new Intl.DateTimeFormat("fr-CA", {
  timeZone: "America/Toronto",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
})

export function formaterHeureLocale(date: Date): string {
  const parties = formatHeure.formatToParts(date)
  const h = parties.find((p) => p.type === "hour")?.value ?? "00"
  const m = parties.find((p) => p.type === "minute")?.value ?? "00"
  return `${Number(h)}h${m}`
}
