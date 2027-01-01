// CSV export with spreadsheet formula-injection protection:
// a cell starting with = + - @ (or tab/CR) is prefixed with a quote so
// Excel/Sheets never execute merchant/customer-supplied text as a formula.
export function csvCell(v:unknown):string{
 const s=String(v??'')
 const safe=/^[=+\-@\t\r]/.test(s)?"'"+s:s
 return '"'+safe.replaceAll('"','""')+'"'
}
export function toCsv(rows:unknown[][]):string{
 return '\uFEFF'+rows.map(r=>r.map(csvCell).join(',')).join('\n')
}
