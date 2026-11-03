type TextItem = { text: string; x: number; y: number };
const months = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

export function readMonthlyReportPeriod(pages: TextItem[][]) {
  const periods = new Set<string>();
  const dates: string[] = [];
  for (const items of pages) {
    for (const item of items) {
      const text = item.text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
      const month = /^(\w+)\s+(20\d{2})$/.exec(text);
      if (month && months.includes(month[1])) {
        periods.add(`${month[2]}-${String(months.indexOf(month[1]) + 1).padStart(2, '0')}`);
      }
      // Coordinates belong to the "Atualizado ate" column, not the emission header.
      const date = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
      if (date && Math.abs(item.y - 454.48) <= 12) {
        const iso = `${date[3]}-${date[2]}-${date[1]}`;
        const parsed = new Date(`${iso}T00:00:00Z`);
        if (!Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === iso) dates.push(iso);
      }
    }
  }
  if (periods.size !== 1) throw new Error('Envie um extrato de um unico mes, com o periodo identificado. Nenhuma base foi atualizada.');
  const referenceMonth = [...periods][0];
  const positionDate = dates.filter(date => date.startsWith(referenceMonth)).sort().at(-1);
  if (!positionDate) throw new Error('Nao foi possivel identificar a data Atualizado ate no mes do extrato. Nenhuma base foi atualizada.');
  return { referenceMonth, positionDate };
}
