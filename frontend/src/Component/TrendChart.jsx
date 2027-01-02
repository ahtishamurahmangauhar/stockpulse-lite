import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { axisPounds, count, longMonth, pounds, shortMonth } from "../format.js";

const tick = { fill: "var(--mute)", fontSize: 13 };

function TrendTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const { revenue, orders } = payload[0].payload;
  return (
    <div className="chart-tip">
      <span>{longMonth(label)}</span>
      <strong>{pounds(revenue)}</strong>
      <span>{count(orders)} orders</span>
    </div>
  );
}

export default function TrendChart({ data, metric }) {
  return (
    <div className="trend">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--rule)" />
          <XAxis dataKey="YearMonth" tickFormatter={shortMonth} tick={tick} tickLine={false} axisLine={false}
            minTickGap={28} tickMargin={10} />
          <YAxis tickFormatter={metric === "revenue" ? axisPounds : count} tick={tick} tickLine={false}
            axisLine={false} width={62} />
          <Tooltip content={<TrendTooltip />} cursor={{ stroke: "var(--mute)", strokeDasharray: "3 4" }} />
          <Area type="monotone" dataKey={metric} stroke="var(--line)" strokeWidth={2.5} fill="var(--line-fill)"
            dot={data.length < 3} activeDot={{ r: 6, fill: "var(--marigold)", stroke: "var(--card)", strokeWidth: 3 }}
            isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
