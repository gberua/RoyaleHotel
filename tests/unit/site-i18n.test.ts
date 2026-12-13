import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import ka from "../../messages/ka.json";
import ru from "../../messages/ru.json";

type Tree = { [k: string]: string | string[] | Tree };
function flatten(t: Tree, prefix = ""): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(t)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === "string") out[key] = v;
    else if (Array.isArray(v)) v.forEach((s, i) => (out[`${key}.${i}`] = s));
    else Object.assign(out, flatten(v, key));
  }
  return out;
}
/** ICU arguments used in a message: {name} and {n, plural, …} → name / n */
const args = (s: string) => [...s.matchAll(/\{\s*([a-zA-Z_]+)\s*[,}]/g)].map((m) => m[1]).filter((a) => a !== "one" && a !== "other").sort();

describe("site translations (KA / EN / RU)", () => {
  const base = flatten(en as unknown as Tree);
  for (const [lang, tree] of [["ka", ka], ["ru", ru]] as const) {
    const msgs = flatten(tree as unknown as Tree);
    it(`${lang} has every English key and nothing extra`, () => {
      expect(Object.keys(base).filter((k) => !(k in msgs))).toEqual([]);
      expect(Object.keys(msgs).filter((k) => !(k in base))).toEqual([]);
    });
    it(`${lang} keeps the same {placeholders}`, () => {
      const wrong = Object.keys(base).filter((k) => k in msgs && JSON.stringify([...new Set(args(base[k]))]) !== JSON.stringify([...new Set(args(msgs[k]))]));
      expect(wrong).toEqual([]);
    });
  }
});
