/** 7 için "7’ler", 9 için "9’lar" */
export const tableName = (table: number) => `${table}’${[6, 9, 10].includes(table) ? "lar" : "ler"}`;
