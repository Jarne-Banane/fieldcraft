import fs from "fs";
import path from "path";

export default function LeaderboardPage() {
  const lb = JSON.parse(fs.readFileSync(path.join(process.cwd(), "public/leaderboard.json"), "utf8"));
  return (
    <main className="max-w-5xl mx-auto px-6 py-10 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Fieldcraft AI Design Bounty Leaderboard</h1>
        <p className="text-sm text-stone-600 mt-1">Every ranked build passes automated IRC 2021, AWC NDS 3.9, ASCE 7-22, and JSON Schema CI proofs.</p>
      </div>
      <div className="overflow-x-auto bg-white rounded-xl border border-stone-200">
        <table className="w-full text-left text-xs">
          <thead className="bg-stone-900 text-white">
            <tr><th className="p-3">Rank</th><th className="p-3">Building</th><th className="p-3">Area</th><th className="p-3">$/sq ft</th><th className="p-3">Max DCR</th><th className="p-3">Score</th></tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {lb.entries.map((r: any, i: number) => (
              <tr key={r.slug}>
                <td className="p-3 font-mono font-bold">#{i + 1}</td>
                <td className="p-3 font-semibold">{r.name}</td>
                <td className="p-3 font-mono">{r.footprint_sqft} sf</td>
                <td className="p-3 font-mono text-[#C4552D] font-bold">${r.cost_per_sqft}</td>
                <td className="p-3 font-mono">{r.max_dcr}</td>
                <td className="p-3 font-mono font-bold">{r.score_100}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
