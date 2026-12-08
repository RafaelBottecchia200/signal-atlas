export type Review = {
  id: string;
  date: string;
  rating: number;
  text: string;
  topic: string;
  x: number;
  y: number;
};
export const topics = ["Delivery", "Packaging", "Quality", "Support"];
export const colors: Record<string, string> = {
  Delivery: "#70dcd2",
  Packaging: "#f6b873",
  Quality: "#aaa1ff",
  Support: "#ef97c0",
};
export const average = (rows: Review[]) =>
  rows.length ? rows.reduce((sum, r) => sum + r.rating, 0) / rows.length : 0;
export function compare(current: Review[], previous: Review[]) {
  const baseline = average(previous);
  function share(rows: Review[], topic: string) {
    return (
      rows.reduce(
        (sum, r) => sum + (r.topic === topic ? r.rating - baseline : 0),
        0,
      ) / (rows.length || 1)
    );
  }
  return topics
    .map((topic) => ({
      topic,
      change: previous.length
        ? share(current, topic) - share(previous, topic)
        : 0,
    }))
    .sort((a, b) => a.change - b.change);
}
