import React from "react";
import type { Metadata } from "next";
import { SpanCalculatorClient } from "@/components/tools/SpanCalculatorClient";

export const metadata: Metadata = {
  title: "2021 IRC Joist Span Calculator",
  description:
    "Interactive 2021 IRC Table R502.3.1(2) floor joist span and DCR calculator for Southern Yellow Pine #2 and Douglas Fir-Larch #2.",
};

export default function SpanCalculatorPage() {
  return <SpanCalculatorClient />;
}
