import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from 'recharts';
import { format } from 'date-fns';

const MemoryChart = ({ data, height = 300, dataKey = 'heapUsed', color = '#6366f1' }) => {
    const formatData = data.map(item => ({
        ...item,
        time: item.timestamp instanceof Date ? format(item.timestamp, 'HH:mm') : item.timestamp,
        value: dataKey === 'heapUsed' ? Math.round((item[dataKey] || 0) / (1024 * 1024)) : item[dataKey] || 0
    }));

    const CustomTooltip = ({ active, payload, label }) => {
        if (active && payload && payload.length) {
            return (
                <div className="bg-slate-800 border border-slate-600 rounded-lg p-3 shadow-xl">
                    <p className="text-slate-400 text-sm">{label}</p>
                    <p className="text-white font-semibold">
                        {payload[0].value} {dataKey === 'heapUsed' ? 'MB' : 'nodes'}
                    </p>
                </div>
            );
        }
        return null;
    };

    return (
        <ResponsiveContainer width="100%" height={height}>
            <AreaChart data={formatData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                    <linearGradient id={`gradient-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={color} stopOpacity={0.3} />
                        <stop offset="95%" stopColor={color} stopOpacity={0} />
                    </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                <XAxis dataKey="time" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} width={50} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="value" stroke={color} strokeWidth={2} fill={`url(#gradient-${dataKey})`} />
            </AreaChart>
        </ResponsiveContainer>
    );
};

export default MemoryChart;
