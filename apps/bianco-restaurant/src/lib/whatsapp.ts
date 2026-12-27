export const whatsappNumber = '966559949069';

type Field = [label: string, value: string | number | null | undefined];

/** A WhatsApp link whose message reads as short blocks: *Label:* value, with empty fields left out. */
export function whatsappMessage(greeting: string, blocks: (string | Field[])[], closing: string) {
  const text = [greeting, ...blocks, closing]
    .map((block) => typeof block === 'string' ? block : block.filter(([, value]) => value).map(([label, value]) => `*${label}:* ${value}`).join('\n'))
    .filter(Boolean)
    .join('\n\n');
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}`;
}

const calendar = (locale: 'en' | 'ar') => locale === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-GB';

/** "2027-01-05" as "Tuesday, 5 January 2027". */
export const formatDay = (day: string, locale: 'en' | 'ar', weekday = true) =>
  new Intl.DateTimeFormat(calendar(locale), { weekday: weekday ? 'long' : undefined, day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));

/** "20:30" as "8:30 PM". */
export const formatTime = (time: string, locale: 'en' | 'ar') =>
  new Intl.DateTimeFormat(locale === 'ar' ? 'ar-SA' : 'en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }).format(new Date(`2000-01-01T${time}:00Z`));
