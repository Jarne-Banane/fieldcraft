import React from "react";
import type {ProjectCardSummary} from "@/types/project";
import type {WestTexasYard} from "@/lib/platformData";
import Atlas from "../gallery/Atlas";

export function BudgetPlanner({projects,yards}:{projects:ProjectCardSummary[];yards:WestTexasYard[]}) {
  return <>
    <Atlas projects={projects} budget/>
    <section className="fc-atlas fc-extras"><h2>West Texas suppliers</h2>
      <p className="fc-note">From the supplied directory. Confirm stock, delivery and pricing directly.</p>
      {yards.map(y=><details key={y.supplier+y.cityAddress}><summary>{y.supplier}</summary>
        <p>{y.cityAddress} · {y.phone}</p><p>{y.stockFocus}</p><p>{y.deliveryPolicy}</p>
        {/^https?:\/\//i.test(y.sourceUrl)&&<a href={y.sourceUrl} rel="noreferrer" target="_blank">Supplier website ↗</a>}
      </details>)}
    </section>
  </>;
}
