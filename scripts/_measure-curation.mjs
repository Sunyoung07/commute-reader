import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";

const env = Object.fromEntries(
  readFileSync("/Users/sunyoungpark/Documents/GitHub/commute-reader/.env.local", "utf8")
    .split("\n")
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const [k, ...v] = l.split("=");
      return [k.trim(), v.join("=").trim()];
    })
);

const supabase = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY
);

const { data: curations } = await supabase
  .from("curations")
  .select("id, time_box_minutes, content_count, created_at")
  .order("created_at", { ascending: false })
  .limit(1);

if (!curations?.length) {
  console.log("no curations");
  process.exit(0);
}

const c = curations[0];
console.log("=== Latest curation ===");
console.log(`id: ${c.id}`);
console.log(`time_box: ${c.time_box_minutes}분`);
console.log(`count: ${c.content_count}`);
console.log(`created: ${c.created_at}`);
console.log(`target 합산 자수 (750자/분 × ${c.time_box_minutes}분 × 95%~100%): ${Math.round(c.time_box_minutes * 750 * 0.95).toLocaleString()} ~ ${(c.time_box_minutes * 750).toLocaleString()}자`);

const { data: items } = await supabase
  .from("curation_items")
  .select("order_index, estimated_read_minutes, summary_markdown, original_chars, keep_id")
  .eq("curation_id", c.id)
  .order("order_index");

console.log("\n=== Items ===");
let totalChars = 0;
items.forEach((it) => {
  const chars = it.summary_markdown.length;
  totalChars += chars;
  console.log(`#${it.order_index} | DB ${chars.toLocaleString()}자 (estimated ${it.estimated_read_minutes}분, 실제 ${Math.round(chars / 750 * 10) / 10}분) | 원문 ${it.original_chars?.toLocaleString() ?? "?"}자`);
});
const targetTotal = c.time_box_minutes * 750;
console.log(`\n합산 ${totalChars.toLocaleString()}자 / target ${targetTotal.toLocaleString()}자 = ${Math.round(totalChars / targetTotal * 100)}%`);
console.log(`anchor 95~100% 범위 ${totalChars >= targetTotal * 0.95 && totalChars <= targetTotal ? "✅ 통과" : "❌ 미달"}`);
