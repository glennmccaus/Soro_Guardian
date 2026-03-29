import React, { useEffect, useRef } from "react";

const AGENT_META = {
  SORO:    { color: "#d4af37", role: "Coordinator"       },
  KODA:    { color: "#22c55e", role: "Triage Gate"       },
  POOHBAH: { color: "#a78bfa", role: "Deep Analysis"     },
  JAYDA:   { color: "#f472b6", role: "Infrastructure"    },
  NELSON:  { color: "#34d399", role: "Continuity"        },
};

const INITIAL_LINKS = [
  { source: "SORO",    target: "KODA",    intent: "Push vitals for triage"       },
  { source: "KODA",    target: "SORO",    intent: "Triage result: watch"         },
  { source: "KODA",    target: "POOHBAH", intent: "Escalate for deep analysis"   },
  { source: "POOHBAH", target: "SORO",   intent: "Baseline deviation detected"  },
  { source: "JAYDA",   target: "SORO",   intent: "System health nominal"        },
  { source: "SORO",    target: "NELSON", intent: "Sync continuity snapshot"     },
  { source: "NELSON",  target: "SORO",   intent: "Standby ready"                },
];

const THOUGHT_POOL = [
  "Assessing HR trajectory",
  "Evaluating stroke markers",
  "Medication adherence low",
  "Baseline deviation +22%",
  "SpO₂ trend declining",
  "Snapshot confirmed",
  "Triage: escalate to red",
  "Continuity mirror synced",
  "Infrastructure nominal",
  "Pattern: arrhythmia risk",
  "Risk multiplier rising",
  "Deep analysis queued",
  "Emergency predication: 8min",
  "Agent drift detected",
  "Confidence recalibrating",
];

export default function AgentBrainView({ agents }) {
  const svgRef     = useRef(null);
  const simRef     = useRef(null);
  const linksRef   = useRef([...INITIAL_LINKS]);
  const labelElRef = useRef(null);

  useEffect(() => {
    // Load D3 dynamically
    if (!document.getElementById("d3-script")) {
      const script = document.createElement("script");
      script.id  = "d3-script";
      script.src = "https://d3js.org/d3.v7.min.js";
      script.onload = () => initGraph();
      document.head.appendChild(script);
    } else if (window.d3) {
      initGraph();
    }
    return () => {
      if (simRef.current) simRef.current.stop();
    };
  }, []);

  function initGraph() {
    const d3  = window.d3;
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const W = svgRef.current.clientWidth  || 400;
    const H = svgRef.current.clientHeight || 300;

    // Defs: arrow markers per agent
    const defs = svg.append("defs");
    Object.entries(AGENT_META).forEach(([id, m]) => {
      defs.append("marker")
        .attr("id",          `arrow-${id}`)
        .attr("viewBox",     "0 -4 8 8")
        .attr("refX",        50)
        .attr("refY",        0)
        .attr("markerWidth", 6)
        .attr("markerHeight",6)
        .attr("orient",      "auto")
        .append("path")
        .attr("d",    "M0,-4L8,0L0,4")
        .attr("fill", m.color);
    });

    const nodes = Object.entries(AGENT_META).map(([id, m]) => ({
      id, ...m,
      confidence: agents?.find(a => a.name === id)?.confidence ?? 0.85,
    }));

    const links = linksRef.current.map(l => ({ ...l }));

    const simulation = d3.forceSimulation(nodes)
      .force("link",   d3.forceLink(links).id(d => d.id).distance(160))
      .force("charge", d3.forceManyBody().strength(-600))
      .force("center", d3.forceCenter(W / 2, H / 2))
      .force("collide", d3.forceCollide(55));

    simRef.current = simulation;

    // Link lines
    const linkSel = svg.append("g").selectAll("line")
      .data(links).enter().append("line")
      .attr("stroke",       d => AGENT_META[d.source.id || d.source]?.color || "#555")
      .attr("stroke-width", 1.5)
      .attr("stroke-opacity", 0.55)
      .attr("marker-end",   d => `url(#arrow-${d.source.id || d.source})`);

    // Intent labels on links
    const intentSel = svg.append("g").selectAll("text")
      .data(links).enter().append("text")
      .attr("fill",      "#4b5563")
      .attr("font-size", 9)
      .attr("text-anchor", "middle")
      .text(d => d.intent);
    labelElRef.current = intentSel;

    // Node groups
    const nodeSel = svg.append("g").selectAll("g")
      .data(nodes).enter().append("g")
      .call(d3.drag()
        .on("start", (ev, d) => { if (!ev.active) simulation.alphaTarget(0.3).restart(); d.fx = d.x; d.fy = d.y; })
        .on("drag",  (ev, d) => { d.fx = ev.x; d.fy = ev.y; })
        .on("end",   (ev, d) => { if (!ev.active) simulation.alphaTarget(0); d.fx = null; d.fy = null; })
      );

    // Glow ring (confidence)
    nodeSel.append("circle")
      .attr("r",    d => 36 + (d.confidence * 10))
      .attr("fill", "none")
      .attr("stroke", d => d.color)
      .attr("stroke-width", 1)
      .attr("stroke-opacity", 0.2);

    // Main circle
    nodeSel.append("circle")
      .attr("r",    36)
      .attr("fill", d => `${d.color}18`)
      .attr("stroke", d => d.color)
      .attr("stroke-width", 2)
      .style("filter", d => `drop-shadow(0 0 8px ${d.color}60)`);

    // Agent name
    nodeSel.append("text")
      .attr("text-anchor", "middle")
      .attr("dy", -6)
      .attr("fill", d => d.color)
      .attr("font-size", 11)
      .attr("font-weight", 800)
      .attr("font-family", "monospace")
      .attr("letter-spacing", "0.06em")
      .text(d => d.id);

    // Role
    nodeSel.append("text")
      .attr("text-anchor", "middle")
      .attr("dy", 8)
      .attr("fill", "#6b7280")
      .attr("font-size", 8)
      .text(d => d.role);

    // Confidence %
    nodeSel.append("text")
      .attr("class", "conf-label")
      .attr("text-anchor", "middle")
      .attr("dy", 20)
      .attr("fill", d => d.color)
      .attr("font-size", 9)
      .attr("font-weight", 700)
      .text(d => `${Math.round(d.confidence * 100)}%`);

    simulation.on("tick", () => {
      linkSel
        .attr("x1", d => d.source.x)
        .attr("y1", d => d.source.y)
        .attr("x2", d => d.target.x)
        .attr("y2", d => d.target.y);

      intentSel
        .attr("x", d => (d.source.x + d.target.x) / 2)
        .attr("y", d => (d.source.y + d.target.y) / 2 - 5);

      nodeSel.attr("transform", d => `translate(${d.x},${d.y})`);
    });

    // Live thought update every 3s
    const thoughtInterval = setInterval(() => {
      if (!labelElRef.current) return;
      labelElRef.current.text(() =>
        THOUGHT_POOL[Math.floor(Math.random() * THOUGHT_POOL.length)]
      );
    }, 3000);

    svgRef.current._clearThoughts = () => clearInterval(thoughtInterval);
  }

  useEffect(() => {
    return () => svgRef.current?._clearThoughts?.();
  }, []);

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div style={{ fontSize: 9, fontWeight: 700, color: "#4b5563", letterSpacing: "0.09em", marginBottom: 4, flexShrink: 0 }}>
        AGENT BRAIN VIEW — LIVE REASONING MAP
      </div>
      <svg ref={svgRef} style={{ flex: 1, width: "100%", overflow: "visible" }} />
    </div>
  );
}