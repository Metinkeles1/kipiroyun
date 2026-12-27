"use client";

import { Choice } from "@/components/Choice";
import { tableName } from "@/lib/tableName";
import { LIMITS, LIMIT_NAMES, OPS, OP_NAMES, SIGNS, TABLES, toggleOp, usesLimit, usesTable, type Level } from "./rules";

/** Öğretmenin soru seçimi: işlemler, tablo ve sayı sınırı. Yalnızca seçilen işlemin ayarı görünür. */
export function LevelFields({ level, onChange }: { level: Level; onChange: (level: Level) => void }) {
  return (
    <>
      <div>
        <Choice
          title="Hangi işlemler? Birden çok seçebilirsiniz."
          options={OPS}
          value={level.ops}
          label={(op) => `${SIGNS[op]} ${OP_NAMES[op]}`}
          onChange={(op) => onChange({ ...level, ops: toggleOp(level.ops, op) })}
        />
        {level.ops.length < OPS.length && (
          <button type="button" className="text-link mt-1 cursor-pointer" onClick={() => onChange({ ...level, ops: OPS })}>
            Dört işlem karışık olsun
          </button>
        )}
      </div>
      {usesTable(level) && (
        <Choice
          title="Hangi çarpım tablosu?"
          options={[null, ...TABLES]}
          value={level.table}
          label={(table) => (table === null ? "Karışık" : tableName(table))}
          onChange={(table) => onChange({ ...level, table })}
        />
      )}
      {usesLimit(level) && (
        <Choice title="Toplama ve çıkarmada sayılar" options={LIMITS} value={level.limit} label={(limit) => LIMIT_NAMES[limit]} onChange={(limit) => onChange({ ...level, limit })} />
      )}
    </>
  );
}
