
import React, { useState } from 'react';
import { Database } from '../types';

interface PolSoiEntViewProps {
    db: Database;
    onUpdate: (updatedDb: Database) => void;
}

const PolSoiEntView: React.FC<PolSoiEntViewProps> = ({ db, onUpdate }) => {
    const [selectedYear, setSelectedYear] = useState(2025);
    const [selectedVehicle, setSelectedVehicle] = useState(db.vehicles.length > 0 ? db.vehicles[0].reg_no as string : "");

    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    const getDailyEntry = (monthIndex: number, day: number) => {
        const dateStr = `${selectedYear}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        return db.pol_soi_entries.find(e => e.vehicle_reg === selectedVehicle && e.date === dateStr);
    };

    const getMonthlyRecord = (monthIndex: number) => {
        const monthYear = `${selectedYear}-${String(monthIndex + 1).padStart(2, '0')}`;
        return db.pol_soi_monthly.find(m => m.vehicle_reg === selectedVehicle && m.month_year === monthYear);
    };

    const calculateMonthSummary = (monthIndex: number) => {
        let totalPurchaseQty = 0;
        let totalPurchaseAmt = 0;

        const daysInMonth = new Date(selectedYear, monthIndex + 1, 0).getDate();
        for (let d = 1; d <= daysInMonth; d++) {
            const entry = getDailyEntry(monthIndex, d);
            if (entry) {
                totalPurchaseQty += Number(entry.qty || 0);
                totalPurchaseAmt += Number(entry.amount || 0);
            }
        }

        const monthlyRec = getMonthlyRecord(monthIndex);
        let openingBalance = 0;
        if (monthIndex === 0) {
            openingBalance = Number(monthlyRec?.opening_balance || 0);
        } else {
            const prevMonthRec = getMonthlyRecord(monthIndex - 1);
            openingBalance = Number(prevMonthRec?.fuel_in_tank || 0);
        }

        const totalFuel = openingBalance + totalPurchaseQty;
        const meterStart = Number(monthlyRec?.meter_start || 0);
        const meterEnd = Number(monthlyRec?.meter_end || 0);
        const fuelInTank = Number(monthlyRec?.fuel_in_tank || 0);
        const consumed = totalFuel - fuelInTank;
        const mileage = meterEnd - meterStart;
        const average = consumed > 0 ? (mileage / consumed) : 0;

        return { totalPurchaseQty, totalPurchaseAmt, openingBalance, totalFuel, meterStart, meterEnd, mileage, consumed, fuelInTank, average };
    };

    const handleDailyChange = (monthIndex: number, day: number, field: string, value: string) => {
        const dateStr = `${selectedYear}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        let entries = [...(db.pol_soi_entries || [])];
        const idx = entries.findIndex(e => e.vehicle_reg === selectedVehicle && e.date === dateStr);
        let entry = idx >= 0 ? { ...entries[idx] } : { vehicle_reg: selectedVehicle, date: dateStr };
        if (['odometer', 'qty', 'amount'].includes(field)) entry[field] = parseFloat(value) || 0;
        else entry[field] = value;
        if (idx >= 0) entries[idx] = entry; else entries.push(entry);
        onUpdate({ ...db, pol_soi_entries: entries });
    };

    const handleMonthlyChange = (monthIndex: number, field: string, value: string) => {
        const monthYear = `${selectedYear}-${String(monthIndex + 1).padStart(2, '0')}`;
        let records = [...(db.pol_soi_monthly || [])];
        const idx = records.findIndex(m => m.vehicle_reg === selectedVehicle && m.month_year === monthYear);
        let record = idx >= 0 ? { ...records[idx] } : { vehicle_reg: selectedVehicle, month_year: monthYear };
        record[field] = parseFloat(value) || 0;
        if (idx >= 0) records[idx] = record; else records.push(record);
        onUpdate({ ...db, pol_soi_monthly: records });
    };

    const renderMonthColumn = (monthIndex: number) => {
        const summary = calculateMonthSummary(monthIndex);
        const monthShort = months[monthIndex];
        const daysInMonth = new Date(selectedYear, monthIndex + 1, 0).getDate();

        return (
            <div key={monthIndex} className="flex-none w-[350px] border-r border-slate-200 flex flex-col h-full">
                <div className="bg-slate-100 border-b border-slate-200 font-bold text-center py-2 text-slate-700 text-sm uppercase sticky top-0 z-10">
                    {monthShort}-{selectedYear.toString().slice(-2)}
                </div>
                
                <div className="grid grid-cols-5 text-[10px] border-b border-slate-200 bg-white sticky top-9 z-10">
                    <div className="p-1 border-r border-slate-100"></div>
                    <div className="p-1 border-r border-slate-100"></div>
                    <div className="p-1 border-r border-slate-100"></div>
                    <div className="p-1 border-r border-slate-100 text-center font-bold text-amber-600 bg-amber-50/50">{summary.totalPurchaseQty.toFixed(2)}</div>
                    <div className="p-1 text-center font-bold bg-blue-50 text-blue-600">{summary.totalPurchaseAmt.toLocaleString()}</div>
                </div>

                <div className="grid grid-cols-5 text-[10px] bg-slate-50 border-b border-slate-200 font-bold text-center h-8 items-center text-slate-500 uppercase tracking-wide sticky top-[60px] z-10">
                    <div className="border-r border-slate-200">Date</div>
                    <div className="border-r border-slate-200">Odometer</div>
                    <div className="border-r border-slate-200">Voucher</div>
                    <div className="border-r border-slate-200">Qty</div>
                    <div>Amount</div>
                </div>

                <div className="bg-white overflow-y-auto flex-1">
                    {Array.from({ length: 31 }).map((_, i) => {
                        const day = i + 1;
                        if (day > daysInMonth) return <div key={i} className="h-7 border-b border-slate-100 bg-slate-50/30"></div>;

                        const entry = getDailyEntry(monthIndex, day);
                        const dateDisplay = `${String(day).padStart(2,'0')}`;

                        return (
                            <div key={i} className="grid grid-cols-5 text-[11px] h-7 border-b border-slate-100 hover:bg-blue-50/50 items-center transition-colors">
                                <div className="text-center text-slate-400 border-r border-slate-100">{dateDisplay}</div>
                                <input 
                                    className="text-center w-full h-full bg-transparent focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-100 border-r border-slate-100" 
                                    value={entry?.odometer || ''} 
                                    onChange={(e) => handleDailyChange(monthIndex, day, 'odometer', e.target.value)} 
                                />
                                <input 
                                    className="text-center w-full h-full bg-transparent focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-100 border-r border-slate-100" 
                                    value={entry?.voucher_no || ''} 
                                    onChange={(e) => handleDailyChange(monthIndex, day, 'voucher_no', e.target.value)} 
                                />
                                <input 
                                    className="text-center w-full h-full bg-transparent focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-100 border-r border-slate-100" 
                                    value={entry?.qty || ''} 
                                    onChange={(e) => handleDailyChange(monthIndex, day, 'qty', e.target.value)} 
                                />
                                <input 
                                    className="text-center w-full h-full bg-transparent focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-100" 
                                    value={entry?.amount || ''} 
                                    onChange={(e) => handleDailyChange(monthIndex, day, 'amount', e.target.value)} 
                                />
                            </div>
                        );
                    })}
                </div>
                
                {/* Monthly Summary Footer in Column */}
                <div className="bg-slate-50 border-t border-slate-200 p-2 text-xs space-y-1 shrink-0">
                    <div className="flex justify-between items-center">
                        <span className="text-slate-500">Opening Bal:</span>
                        <input className="w-16 text-right bg-white border border-slate-200 rounded px-1 h-5 text-[10px]" value={summary.openingBalance} disabled={monthIndex > 0} onChange={e => handleMonthlyChange(monthIndex, 'opening_balance', e.target.value)} />
                    </div>
                    <div className="flex justify-between font-bold">
                        <span className="text-slate-600">Total Fuel:</span>
                        <span>{summary.totalFuel.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                         <span className="text-slate-500">Meter Start:</span>
                         <input className="w-16 text-right bg-white border border-slate-200 rounded px-1 h-5 text-[10px]" value={summary.meterStart} onChange={e => handleMonthlyChange(monthIndex, 'meter_start', e.target.value)} />
                    </div>
                    <div className="flex justify-between items-center">
                         <span className="text-slate-500">Meter End:</span>
                         <input className="w-16 text-right bg-white border border-slate-200 rounded px-1 h-5 text-[10px]" value={summary.meterEnd} onChange={e => handleMonthlyChange(monthIndex, 'meter_end', e.target.value)} />
                    </div>
                    <div className="flex justify-between font-bold text-blue-600">
                        <span>Mileage:</span>
                        <span>{summary.mileage}</span>
                    </div>
                    <div className="flex justify-between text-amber-600">
                        <span>Consumed:</span>
                        <span>{summary.consumed.toFixed(2)}</span>
                    </div>
                     <div className="flex justify-between items-center">
                         <span className="text-slate-500">Fuel in Tank:</span>
                         <input className="w-16 text-right bg-white border border-slate-200 rounded px-1 h-5 text-[10px]" value={summary.fuelInTank} onChange={e => handleMonthlyChange(monthIndex, 'fuel_in_tank', e.target.value)} />
                    </div>
                    <div className="flex justify-between font-bold text-green-600 border-t border-slate-200 pt-1">
                        <span>Average:</span>
                        <span>{summary.average.toFixed(2)}</span>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div id="view-pol-soi-ent" className="content-section h-full">
            <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 flex flex-col h-[calc(100vh-100px)]">
                <div className="flex justify-between items-center mb-4 no-print shrink-0">
                    <h5 className="text-xl font-bold text-ncp-primary">POL SOI & Entitlement</h5>
                    <div className="flex gap-4">
                        <select className="border border-slate-300 rounded px-3 py-2 text-sm bg-white" value={selectedVehicle} onChange={e => setSelectedVehicle(e.target.value)}>
                            {db.vehicles.map(v => <option key={v.reg_no as string} value={v.reg_no as string}>{v.reg_no} - {v.make_type}</option>)}
                        </select>
                        <input type="number" className="border border-slate-300 rounded px-3 py-2 w-24 text-sm bg-white" value={selectedYear} onChange={e => setSelectedYear(parseInt(e.target.value))} />
                    </div>
                </div>

                <div className="flex-1 overflow-auto border border-gray-200 rounded-lg bg-slate-50/50">
                    <div className="flex h-full">
                        {months.map((_, i) => renderMonthColumn(i))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PolSoiEntView;
