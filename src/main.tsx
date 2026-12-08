import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { AtlasMap } from "./AtlasMap";
import { type Review, topics, colors, average, compare } from "./analytics";
import "./style.css";
const monthLabel = (month: string) =>
  new Date(month + "-15T12:00:00Z").toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
const signed = (value: number) => (value > 0 ? "+" : "") + value.toFixed(2);
function Explorer({ all }: { all: Review[] }) {
  const months = [...new Set(all.map((r) => r.date.slice(0, 7)))].sort();
  const [month, setMonth] = useState(months[2] ?? months[0]),
    [topic, setTopic] = useState("All"),
    [query, search] = useState(""),
    [selected, select] = useState("");
  const rows = all.filter((r) => r.date.startsWith(month)),
    prev = months[months.indexOf(month) - 1],
    before = prev ? all.filter((r) => r.date.startsWith(prev)) : [];
  const drivers = compare(rows, before),
    delta = average(rows) - average(before);
  const visible = rows
    .filter(
      (r) =>
        (topic === "All" || r.topic === topic) &&
        (r.text + " " + r.id)
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) => a.rating - b.rating || a.id.localeCompare(b.id));
  const active = visible.find((r) => r.id === selected) ?? visible[0];
  function choose(r: Review) {
    setTopic(r.topic);
    search("");
    select(r.id);
  }
  return (
    <>
      <header>
        <b>
          <i>✳</i> Signal Atlas
        </b>
        <span>Review intelligence</span>
      </header>
      <main>
        <div className="intro">
          <div>
            <label>Customer experience / Research</label>
            <h1>Review observatory</h1>
            <p>Explore the signals behind your customer ratings.</p>
          </div>
          <label>
            Analysis period
            <select
              value={month}
              onChange={(e) => {
                setMonth(e.target.value);
                select("");
                search("");
              }}
            >
              {months.map((m) => (
                <option key={m} value={m}>
                  {monthLabel(m)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="stats">
          {[
            ["Average rating", average(rows).toFixed(2), "out of 5"],
            [
              "Monthly change",
              prev ? signed(delta) : "—",
              prev ? "vs. " + monthLabel(prev) : "First period",
            ],
            ["Reviews analyzed", String(rows.length), "this period"],
          ].map(([title, value, note]) => (
            <section key={title}>
              <label>{title}</label>
              <strong>{value}</strong>
              <small>{note}</small>
            </section>
          ))}
        </div>
        <div className="panels">
          <section className="mapcard">
            <label>Semantic projection</label>
            <h2>Review atlas</h2>
            <p>Each point is a review. Nearby points have similar language.</p>
            <AtlasMap
              all={all}
              rows={rows}
              topic={topic}
              selected={active?.id ?? ""}
              pick={choose}
            />
            <div className="legend">
              {["All", ...topics].map((name) => (
                <button
                  key={name}
                  aria-pressed={topic === name}
                  onClick={() => {
                    setTopic(name);
                    select("");
                  }}
                >
                  <i style={{ background: colors[name] ?? "#fff" }} />
                  {name}
                </button>
              ))}
            </div>
          </section>
          <section className="card drivers">
            <label>Rating breakdown</label>
            <h2>What changed?</h2>
            <p>
              {prev
                ? "Contribution to the monthly change, in rating points."
                : "Select a later month to compare rating changes."}
            </p>
            {prev &&
              drivers.map((d) => (
                <button
                  key={d.topic}
                  onClick={() => {
                    setTopic(d.topic);
                    search("");
                    select("");
                  }}
                >
                  <span>
                    <b>{d.topic}</b>
                    <strong>{signed(d.change)}</strong>
                  </span>
                  <i
                    style={{
                      width:
                        Math.max(
                          1,
                          (Math.abs(d.change) /
                            Math.max(
                              0.01,
                              ...drivers.map((v) => Math.abs(v.change)),
                            )) *
                            100,
                        ) + "%",
                      background: colors[d.topic],
                    }}
                  />
                </button>
              ))}
            <small>Synthetic review dataset · Local MiniLM embeddings</small>
          </section>
        </div>
        <section className="card evidence">
          <div className="intro">
            <div>
              <label>Source evidence</label>
              <h2>Review reader</h2>
            </div>
            <input
              aria-label="Search review text or ID"
              placeholder="Search text or review ID"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </div>
          <p>
            {visible.length} matching reviews ·{" "}
            {topic === "All" ? "All topics" : topic}
          </p>
          {active ? (
            <div className="reader">
              <div className="list">
                {visible.map((r) => (
                  <button
                    key={r.id}
                    aria-pressed={active.id === r.id}
                    onClick={() => select(r.id)}
                  >
                    {r.id} · {r.topic}
                    <b>{r.rating}/5</b>
                  </button>
                ))}
              </div>
              <article>
                <label>
                  {active.date} · {active.id}
                </label>
                <strong>
                  {"★".repeat(active.rating)}
                  {"☆".repeat(5 - active.rating)}
                </strong>
                <blockquote>{active.text}</blockquote>
                <small>Assigned topic · {active.topic}</small>
              </article>
            </div>
          ) : (
            <p role="status">No reviews match these filters.</p>
          )}
        </section>
      </main>
    </>
  );
}
function App() {
  const [rows, setRows] = useState<Review[]>([]),
    [error, fail] = useState(false);
  useEffect(() => {
    fetch(
      new URLSearchParams(location.search).get("source") === "api"
        ? "./api/reviews"
        : "./atlas.json",
    )
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((data) => {
        if (!Array.isArray(data) || !data.length) throw Error();
        setRows(data);
      })
      .catch(() => fail(true));
  }, []);
  return rows.length ? (
    <Explorer all={rows} />
  ) : (
    <main role="status">
      {error
        ? "Review index unavailable. Check the data source and reload."
        : "Loading review index…"}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
