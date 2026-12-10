import Link from "next/link";
import { enquiryStatuses } from "../../lib/enquiry-inbox";
import type { privateDatabase } from "../../lib/supabase";

type Database = NonNullable<ReturnType<typeof privateDatabase>>;
const dayMs = 86_400_000;
const weekday = new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "UTC" });
const displayDate = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" });

export async function AdminOverview({ client }: { client: Database }) {
  const today = Math.floor(Date.now() / dayMs) * dayMs;
  const dates = Array.from({ length: 7 }, (_, index) => new Date(today - (6 - index) * dayMs));
  const [products, published, categories, statusCounts, activity, latest] = await Promise.all([
    client.from("products").select("id", { head: true, count: "exact" }),
    client.from("products").select("id", { head: true, count: "exact" }).eq("status", "published"),
    client.from("categories").select("id", { head: true, count: "exact" }),
    Promise.all(Object.entries(enquiryStatuses).map(async ([status, label]) => {
      const result = await client.from("enquiries").select("id", { head: true, count: "exact" }).eq("status", status);
      return { status, label, count: result.count };
    })),
    Promise.all(dates.map(async date => {
      const result = await client.from("enquiries").select("id", { head: true, count: "exact" })
        .gte("created_at", date.toISOString()).lt("created_at", new Date(date.getTime() + dayMs).toISOString());
      return { date, count: result.count };
    })),
    client.from("enquiries").select("id,name,created_at,status").order("created_at", { ascending: false }).order("id", { ascending: false }).limit(5),
  ]);
  const cards = [
    { label: "Catalog products", count: products.count, href: "/admin?view=products", icon: "▤", color: "violet" },
    { label: "Published products", count: published.count, href: "/explore", icon: "↗", color: "teal" },
    { label: "New enquiries", count: statusCounts.find(item => item.status === "new")?.count, href: "/admin?view=enquiries&status=new", icon: "✉", color: "amber" },
    { label: "Categories", count: categories.count, href: "/admin?view=categories", icon: "◫", color: "blue" },
  ];
  const peak = Math.max(1, ...activity.map(day => day.count ?? 0));
  const completed = activity.every(day => day.count !== null);
  const periodTotal = activity.reduce((total, day) => total + (day.count ?? 0), 0);

  return (
    <div className="admin-overview">
      <div className="admin-stats">
        {cards.map(card => <Link className="admin-stat" href={card.href} key={card.label}>
          <span className="admin-stat-icon" data-tone={card.color} aria-hidden="true">{card.icon}</span>
          <span className="admin-stat-copy"><strong>{card.count ?? "—"}</strong><span>{card.label}</span></span>
          <span className="admin-stat-arrow" aria-hidden="true">↗</span>
        </Link>)}
      </div>
      <div className="admin-overview-grid">
        <section className="admin-panel" aria-labelledby="activity-heading">
          <div className="admin-panel-title">
            <div><h2 id="activity-heading">Enquiry activity</h2><p>Last 7 days · UTC</p></div>
            {completed && <span className="admin-pill">{periodTotal} {periodTotal === 1 ? "enquiry" : "enquiries"}</span>}
          </div>
          {completed ? <ol className="admin-chart" aria-label="Enquiries per day">
            {activity.map(({ date, count }) => <li key={date.toISOString()}>
              <span className="admin-bar-area" aria-hidden="true"><span className="admin-bar" style={{ height: `max(3px, ${(count ?? 0) / peak * 80}%)` }}><span>{count}</span></span></span>
              <time dateTime={date.toISOString().slice(0, 10)} aria-label={`${displayDate.format(date)}: ${count} enquiries`}>{weekday.format(date)}</time>
            </li>)}
          </ol> : <p className="admin-empty">Enquiry activity could not be loaded.</p>}
        </section>
        <section className="admin-panel" aria-labelledby="pipeline-heading">
          <div className="admin-panel-title"><h2 id="pipeline-heading">Enquiry pipeline</h2></div>
          <ul className="admin-records">
            {statusCounts.map(({ status, label, count }) => <li key={status}>
              <Link href={`/admin?view=enquiries&status=${status}`}><span><i aria-hidden="true" data-status={status} />{label}</span><strong>{count ?? "—"}</strong></Link>
            </li>)}
          </ul>
        </section>
      </div>
      <section className="admin-panel" aria-labelledby="latest-heading">
        <div className="admin-panel-title"><h2 id="latest-heading">Recent enquiries</h2><Link className="admin-text-link" href="/admin?view=enquiries">Open inbox →</Link></div>
        {latest.error ? <p className="admin-empty">Recent enquiries could not be loaded.</p>
          : latest.data.length === 0 ? <p className="admin-empty">No enquiries yet.</p>
          : <ul className="admin-records">
              {latest.data.map(item => (
                <li key={item.id}><Link href={`/admin?view=enquiries&enquiry=${item.id}#enquiry-${item.id}`}>
                  <span>{item.name}</span>
                  <span className="admin-record-meta">
                    <time dateTime={item.created_at}>{displayDate.format(new Date(item.created_at))}</time>
                    <span className="admin-pill" data-status={item.status}>{enquiryStatuses[item.status as keyof typeof enquiryStatuses] ?? item.status}</span>
                  </span>
                </Link></li>
              ))}
            </ul>}
      </section>
    </div>
  );
}
