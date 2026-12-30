export const clockLabel = time => {
  if (!time) return 'Time unavailable';
  const [h,m] = time.split(':');
  return (Number(h) % 12 || 12) + ':' + m + (Number(h) < 12 ? ' AM' : ' PM');
};

export const dayLabel = (date, opts = { weekday:'short', day:'numeric', month:'short', year:'numeric' }) =>
  new Date(date + 'T00:00:00Z').toLocaleDateString('en-GB', { ...opts, timeZone:'UTC' });

export const clinicNow = () => new Date(Date.now() + 330 * 60000).toISOString();
export const clinicDays = date => new Date(date + 'T00:00:00Z').getUTCDay() !== 0;
export const clinicTimes = [
  '09:30','10:00','10:30','11:00','11:30','12:00','12:30',
  '15:00','15:30','16:00','16:30','17:00','17:30','18:00','18:30','19:00'
].map(time => ({value:time + ':00', label:clockLabel(time)}));
