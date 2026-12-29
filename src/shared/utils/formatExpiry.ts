/** "2027-06-30" -> "Jun 30, 2027" */
export const formatExpiry = (date: string): string =>
  new Date(`${date}T00:00:00`).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
