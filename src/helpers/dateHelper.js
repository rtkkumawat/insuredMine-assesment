const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

// handles Date objects, excel serial numbers, MM/DD/YYYY and ISO strings
const toDate = (value) => {
  if (value === null || value === undefined || value === '') return null;
  if (value instanceof Date) return isNaN(value) ? null : value;
  if (typeof value === 'number') return new Date(Math.round((value - 25569) * 86400 * 1000));

  const str = String(value).trim();
  const match = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (match) {
    const month = Number(match[1]);
    const day = Number(match[2]);
    let year = Number(match[3]);
    if (year < 100) year += year > 50 ? 1900 : 2000;
    return new Date(Date.UTC(year, month - 1, day));
  }

  const date = new Date(str);
  return isNaN(date) ? null : date;
};

// "14:30", "14:30:00" or "2:30 PM"
const parseTime = (time) => {
  const match = String(time || '').trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm)?$/i);
  if (!match) return null;

  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = Number(match[3] || 0);
  const period = match[4] ? match[4].toLowerCase() : null;

  if (period) {
    if (hours < 1 || hours > 12) return null;
    if (period === 'pm' && hours !== 12) hours += 12;
    if (period === 'am' && hours === 12) hours = 0;
  }
  if (hours > 23 || minutes > 59 || seconds > 59) return null;

  return { hours, minutes, seconds };
};

// day can be a date (YYYY-MM-DD / DD-MM-YYYY) or a weekday name like "monday"
const getRunAt = (day, time, now = new Date()) => {
  const t = parseTime(time);
  if (!t) throw new Error('Invalid time, use HH:mm or hh:mm AM/PM');

  const dayStr = String(day || '').trim().toLowerCase();
  const weekday = DAYS.indexOf(dayStr);

  if (weekday !== -1) {
    const runAt = new Date(now.getFullYear(), now.getMonth(), now.getDate(), t.hours, t.minutes, t.seconds);
    let diff = (weekday - now.getDay() + 7) % 7;
    if (diff === 0 && runAt <= now) diff = 7;
    runAt.setDate(runAt.getDate() + diff);
    return runAt;
  }

  let year, month, date;
  let match = dayStr.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (match) {
    [year, month, date] = [Number(match[1]), Number(match[2]), Number(match[3])];
  } else {
    match = dayStr.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
    if (!match) throw new Error('Invalid day, use YYYY-MM-DD or a weekday name');
    [date, month, year] = [Number(match[1]), Number(match[2]), Number(match[3])];
  }

  const runAt = new Date(year, month - 1, date, t.hours, t.minutes, t.seconds);
  if (runAt.getMonth() !== month - 1 || runAt.getDate() !== date) throw new Error('Invalid date');
  if (runAt <= now) throw new Error('Day and time must be in the future');
  return runAt;
};

module.exports = { toDate, parseTime, getRunAt };
