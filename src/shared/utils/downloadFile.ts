// Triggers a browser download for text content (e.g. a CSV export).
export const downloadTextFile = (content: string, fileName: string, mimeType = 'text/csv;charset=utf-8'): void => {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
};
