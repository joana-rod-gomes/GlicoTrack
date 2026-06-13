const TIME_ZONE = 'Europe/Lisbon';

const formatter = (includeTime = false) => new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  ...(includeTime ? {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23'
  } : {})
});

const partsRecord = (date: Date, includeTime = false) => Object.fromEntries(
  formatter(includeTime).formatToParts(date)
    .filter((part) => part.type !== 'literal')
    .map((part) => [part.type, part.value])
);

const lisbonDateKey = (value?: Date | string) => {
  const parts = partsRecord(value ? new Date(value) : new Date());
  return `${parts.year}-${parts.month}-${parts.day}`;
};

const parseDateKey = (dateKey: string): [number, number, number] => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) throw new Error('Data invalida.');
  return [Number(match[1]), Number(match[2]), Number(match[3])];
};

const utcFromLisbonMidnight = (dateKey: string) => {
  const [year, month, day] = parseDateKey(dateKey);
  const provisionalUtc = Date.UTC(year, month - 1, day);
  const parts = partsRecord(new Date(provisionalUtc), true);
  const representedAsUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second)
  );
  return new Date(provisionalUtc - (representedAsUtc - provisionalUtc));
};

const nextDateKey = (dateKey: string) => {
  const [year, month, day] = parseDateKey(dateKey);
  return new Date(Date.UTC(year, month - 1, day + 1)).toISOString().slice(0, 10);
};

const lisbonDayInterval = (dateKey: string) => ({
  inicio: utcFromLisbonMidnight(dateKey),
  fim: utcFromLisbonMidnight(nextDateKey(dateKey))
});

export = { lisbonDateKey, lisbonDayInterval };
