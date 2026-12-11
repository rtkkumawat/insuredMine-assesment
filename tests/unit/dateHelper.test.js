const { toDate, parseTime, getRunAt } = require('../../src/helpers/dateHelper');

describe('toDate', () => {
  it('parses MM/DD/YYYY strings', () => {
    expect(toDate('11/02/2018').toISOString()).toBe('2018-11-02T00:00:00.000Z');
  });

  it('parses two digit years', () => {
    expect(toDate('05/04/78').getUTCFullYear()).toBe(1978);
    expect(toDate('05/04/21').getUTCFullYear()).toBe(2021);
  });

  it('parses ISO strings', () => {
    expect(toDate('2020-01-15').toISOString()).toBe('2020-01-15T00:00:00.000Z');
  });

  it('converts excel serial numbers', () => {
    expect(toDate(43831).toISOString()).toBe('2020-01-01T00:00:00.000Z');
  });

  it('returns Date objects as they are', () => {
    const date = new Date('2021-06-01');
    expect(toDate(date)).toBe(date);
  });

  it('returns null for empty or invalid values', () => {
    expect(toDate('')).toBeNull();
    expect(toDate(null)).toBeNull();
    expect(toDate(undefined)).toBeNull();
    expect(toDate('not a date')).toBeNull();
  });
});

describe('parseTime', () => {
  it('parses 24 hour time', () => {
    expect(parseTime('14:30')).toEqual({ hours: 14, minutes: 30, seconds: 0 });
    expect(parseTime('09:05:20')).toEqual({ hours: 9, minutes: 5, seconds: 20 });
  });

  it('parses AM/PM time', () => {
    expect(parseTime('2:30 PM')).toEqual({ hours: 14, minutes: 30, seconds: 0 });
    expect(parseTime('12:00 am')).toEqual({ hours: 0, minutes: 0, seconds: 0 });
    expect(parseTime('12:15pm')).toEqual({ hours: 12, minutes: 15, seconds: 0 });
  });

  it('rejects invalid time', () => {
    expect(parseTime('25:00')).toBeNull();
    expect(parseTime('10:60')).toBeNull();
    expect(parseTime('13:00 PM')).toBeNull();
    expect(parseTime('abc')).toBeNull();
    expect(parseTime()).toBeNull();
  });
});

describe('getRunAt', () => {
  // Friday 11 Dec 2026, 07:00 local time
  const now = new Date(2026, 11, 11, 7, 0, 0);

  it('uses the given date and time', () => {
    const runAt = getRunAt('2026-12-25', '09:15', now);
    expect(runAt).toEqual(new Date(2026, 11, 25, 9, 15, 0));
  });

  it('accepts DD-MM-YYYY', () => {
    expect(getRunAt('25-12-2026', '21:00', now)).toEqual(new Date(2026, 11, 25, 21, 0, 0));
  });

  it('uses the next matching weekday', () => {
    expect(getRunAt('monday', '2:30 PM', now)).toEqual(new Date(2026, 11, 14, 14, 30, 0));
  });

  it('uses today when the weekday is today and time has not passed', () => {
    expect(getRunAt('Friday', '08:00', now)).toEqual(new Date(2026, 11, 11, 8, 0, 0));
  });

  it('moves to next week when the weekday is today but time has passed', () => {
    expect(getRunAt('friday', '06:00', now)).toEqual(new Date(2026, 11, 18, 6, 0, 0));
  });

  it('rejects dates in the past', () => {
    expect(() => getRunAt('2020-01-01', '10:00', now)).toThrow('future');
  });

  it('rejects dates that do not exist', () => {
    expect(() => getRunAt('2027-02-30', '10:00', now)).toThrow('Invalid date');
  });

  it('rejects an invalid day or time', () => {
    expect(() => getRunAt('someday', '10:00', now)).toThrow('Invalid day');
    expect(() => getRunAt('monday', '99:00', now)).toThrow('Invalid time');
  });
});
