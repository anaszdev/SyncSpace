function timeAgoShort(date) {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);

  const minute = 60;
  const hour = 3600;
  const day = 86400;
  const week = 604800;
  const month = 2592000;

  if (seconds < minute) return 'now';
  if (seconds < hour) return Math.floor(seconds / minute) + 'm';
  if (seconds < day) return Math.floor(seconds / hour) + 'h';
  if (seconds < week) return Math.floor(seconds / day) + 'd';
  if (seconds < month) return Math.floor(seconds / week) + 'w';
  return Math.floor(seconds / month) + 'M';
}
