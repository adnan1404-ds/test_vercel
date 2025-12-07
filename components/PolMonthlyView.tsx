
import React from 'react';
import { Database, GenericRecord } from '../types';

interface PolMonthlyViewProps {
    db: Database;
    onAdd: () => void;
    onUpdate: (updatedDb: Database) => void;
    onDirectAdd: (defaultValues: GenericRecord) => void;
}

const PolMonthlyView: React.FC<PolMonthlyViewProps> = ({ db, onAdd, onUpdate, onDirectAdd }) => {
    const months = ['jul', 'aug', 'sep', 'oct', 'nov', 'dec', 'jan', 'feb', 'mar', 'apr', 'may', 'jun'];
    const monthLabels = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
    const monthKeyMap: Record<string, string> = {
        'jul': 'July', 'aug': 'August', 'sep': 'September', 'oct': 'October', 'nov': 'November', 'dec': 'December',
        'jan': 'January', 'feb': 'February', 'mar': 'March', 'apr': 'April', 'may': 'May', 'jun': 'June'
    };

    const getRowTotal = (row: GenericRecord) => {
        return months.reduce((acc, m) => acc + (Number(row[m]) || 0), 0);
    };

    const handleCellEdit = (index: number, field: string, value: string) => {
        const newData = [...(db.pol_monthly || [])];
        newData[index] = { ...newData[index], [field]: parseFloat(value) || 0 };
        onUpdate({ ...db, pol_monthly: newData });
    };

    const handleDelete = (index: number) => {
        if(window.confirm("Are you sure?")) {
            const newData = [...db.pol_monthly];
            newData.splice(index, 1);
            onUpdate({ ...db, pol_monthly: newData });
        }
    };

    const getPsoCharges = () => {
        const charges: Record<string, number> = {};
        let total = 0;
        months.forEach(m => {
            const report = db.pol_report.find(r => r.month === monthKeyMap[m]);
            if (report) {
                const val = (Number(report.ent_petrol_pso) || 0) + 
                            (Number(report.shift_diesel_pso) || 0) + 
                            (Number(report.gen_petrol_pso) || 0) + 
                            (Number(report.gen_diesel_pso) || 0);
                charges[m] = val;
                total += val;
            } else {
                charges[m] = 0;
            }
        });
        return { monthly: charges, total };
    };
    const psoData = getPsoCharges();

    const getRecords = (category: string, fuelType?: string) => {
        return (db.pol_monthly || []).map((r, i) => ({ ...r, originalIndex: i } as GenericRecord & { originalIndex: number }))
            .filter(r => {
                const catMatch = r.category === category;
                const fuelMatch = fuelType ? r.fuel_type === fuelType : true;
                return catMatch && fuelMatch;
            });
    };

    const adminPetrol = getRecords('Admin / General', 'Petrol');
    const adminDiesel = getRecords('Admin / General', 'Diesel');
    const shiftDiesel = getRecords('Shift', 'Diesel');

    const calculateSectionTotal = (records: GenericRecord[]) => {
        const monthlyTotals: Record<string, number> = {};
        months.forEach(m => monthlyTotals[m] = 0);
        let grandTotal = 0;
        let grandLimit = 0;
        let grandBalance = 0;

        records.forEach(r => {
            months.forEach(m => monthlyTotals[m] += (Number(r[m]) || 0));
            const rowTot = getRowTotal(r);
            grandTotal += rowTot;
            const limit = Number(r.limit || 0);
            grandLimit += limit;
            grandBalance += ((limit * 12) - rowTot);
        });
        return { monthlyTotals, grandTotal, grandLimit, grandBalance };
    };

    const adminPetrolTotals = calculateSectionTotal(adminPetrol);
    const adminDieselTotals = calculateSectionTotal(adminDiesel);
    const shiftDieselTotals = calculateSectionTotal(shiftDiesel);

    const totalDiesel = adminDieselTotals.grandTotal + shiftDieselTotals.grandTotal;
    const totalPetrol = adminPetrolTotals.grandTotal;
    const grandTotalAll = totalDiesel + totalPetrol;

    const renderSection = (title: string, records: (GenericRecord & { originalIndex: number })[], totals: any, fuelLabel: string, showTotalRow = true) => (
        <>
            {title && (
                <tr className="bg-slate-50">
                    <td colSpan={19} className="border-b border-gray-300 p-3 text-left font-bold text-ncp-primary uppercase tracking-wider">{title}</td>
                </tr>
            )}
            {records.map((row, i) => {
                const total = getRowTotal(row);
                const limit = Number(row.limit || 0);
                const balance = (limit * 12) - total;
                return (
                    <tr key={i} className="hover:bg-yellow-50 transition-colors group">
                        <td className="border border-gray-300 p-2 text-center text-gray-500">{i + 1}</td>
                        <td className="border border-gray-300 p-0">
                            <input className="w-full p-2 bg-transparent focus:bg-white outline-none" value={row.type_of_veh || ''} onChange={e => handleCellEdit(row.originalIndex, 'type_of_veh', e.target.value)} />
                        </td>
                        <td className="border border-gray-300 p-0">
                             <input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center font-bold" value={row.held_vehs || row.reg_no || ''} onChange={e => handleCellEdit(row.originalIndex, 'held_vehs', e.target.value)} />
                        </td>
                        <td className={`border border-gray-300 p-2 text-xs uppercase font-bold text-center ${row.fuel_type === 'Petrol' ? 'text-green-600 bg-green-50/30' : 'text-amber-600 bg-amber-50/30'}`}>{fuelLabel}</td>
                        {months.map(m => (
                            <td key={m} className="border border-gray-300 p-0 w-12">
                                <input 
                                    type="number" 
                                    className="w-full p-2 text-center bg-transparent focus:bg-white outline-none"
                                    value={row[m] || ''}
                                    onChange={(e) => handleCellEdit(row.originalIndex, m, e.target.value)}
                                />
                            </td>
                        ))}
                        <td className="border border-gray-300 p-2 font-bold bg-slate-50 text-slate-800 text-center">{total}</td>
                        <td className="border border-gray-300 p-0 bg-slate-50">
                             <input className="w-full p-2 text-center bg-transparent focus:bg-white outline-none font-bold" value={limit} onChange={e => handleCellEdit(row.originalIndex, 'limit', e.target.value)} />
                        </td>
                        <td className={`border border-gray-300 p-2 font-bold text-center ${balance < 0 ? 'text-red-600' : 'text-green-600'}`}>{balance}</td>
                        <td className="border border-gray-300 p-0 text-center action-col">
                            <button className="text-red-400 hover:text-red-600 p-2 opacity-0 group-hover:opacity-100 transition" onClick={() => handleDelete(row.originalIndex)}><i className="fas fa-times"></i></button>
                        </td>
                    </tr>
                );
            })}
            {showTotalRow && (
                <tr className="bg-slate-100 font-bold text-slate-700 border-t border-gray-300">
                    <td colSpan={4} className="border border-gray-300 p-2 text-right uppercase text-xs tracking-wider">Total ({fuelLabel})</td>
                    {months.map(m => (
                        <td key={m} className="border border-gray-300 p-2 text-center text-xs">{totals.monthlyTotals[m] || '-'}</td>
                    ))}
                    <td className="border border-gray-300 p-2 text-center">{totals.grandTotal}</td>
                    <td className="border border-gray-300 p-2 text-center">{totals.grandLimit}</td>
                    <td className="border border-gray-300 p-2 text-center">{totals.grandBalance}</td>
                    <td className="border border-gray-300 action-col"></td>
                </tr>
            )}
        </>
    );

    return (
        <div id="view-pol-monthly" className="content-section">
             <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 flex flex-col">
                <div className="flex justify-between items-center mb-4 no-print shrink-0">
                    <h5 className="text-xl font-bold text-ncp-primary">POL Limit & Authorization</h5>
                    <button className="bg-ncp-primary text-white py-2 px-4 rounded-lg hover:bg-ncp-dark transition shadow-sm font-medium text-sm" onClick={onAdd}>
                        <i className="fas fa-plus me-2"></i> Add Vehicle
                    </button>
                </div>

                <div className="overflow-x-auto border border-gray-200 rounded-lg shadow-inner bg-slate-50/30">
                    <table className="w-full text-xs text-center border-collapse border-collapse relative min-w-[1200px]">
                        <thead className="bg-white">
                            <tr className="bg-white border-b border-gray-200">
                                <th colSpan={20} className="p-4 text-center">
                                    <div className="text-xl font-bold text-ncp-primary uppercase tracking-wide">POL Limit & Authorization</div>
                                    <div className="text-sm font-bold text-slate-600 mt-1">Admin / General & Shift Vehs (FY 2024-25)</div>
                                </th>
                            </tr>
                            <tr className="bg-gray-100 text-slate-700 font-bold uppercase tracking-wider">
                                <th className="border border-gray-300 p-3 w-12 bg-gray-100">Sr</th>
                                <th className="border border-gray-300 p-3 min-w-[120px] bg-gray-100">Type</th>
                                <th className="border border-gray-300 p-3 min-w-[100px] bg-gray-100">Registration</th>
                                <th className="border border-gray-300 p-3 bg-gray-100">Fuel</th>
                                {monthLabels.map(m => (
                                    <th key={m} className="border border-gray-300 p-3 bg-gray-100">{m}</th>
                                ))}
                                <th className="border border-gray-300 p-3 bg-gray-200">Total</th>
                                <th className="border border-gray-300 p-3 bg-gray-200">Limit</th>
                                <th className="border border-gray-300 p-3 bg-gray-200">Bal</th>
                                <th className="border border-gray-300 p-3 w-10 action-col bg-gray-100"></th>
                            </tr>
                        </thead>
                        <tbody className="bg-white">
                            {renderSection('Admin / General Vehicles', adminPetrol, adminPetrolTotals, 'Petrol', false)}
                            {renderSection('', adminDiesel, adminDieselTotals, 'Diesel', false)}

                            <tr className="bg-green-50/50 font-bold text-green-800 border-t border-gray-300">
                                <td colSpan={4} className="border border-gray-300 p-2 text-right text-xs uppercase tracking-wide">Subtotal (Petrol)</td>
                                {months.map(m => <td key={m} className="border border-gray-300 p-2">{adminPetrolTotals.monthlyTotals[m] || '-'}</td>)}
                                <td className="border border-gray-300 p-2">{adminPetrolTotals.grandTotal}</td>
                                <td className="border border-gray-300 p-2">{adminPetrolTotals.grandLimit}</td>
                                <td className="border border-gray-300 p-2">{adminPetrolTotals.grandBalance}</td>
                                <td className="border border-gray-300 action-col"></td>
                            </tr>
                            <tr className="bg-amber-50/50 font-bold text-amber-800 border-t border-gray-300">
                                <td colSpan={4} className="border border-gray-300 p-2 text-right text-xs uppercase tracking-wide">Subtotal (Diesel)</td>
                                {months.map(m => <td key={m} className="border border-gray-300 p-2">{adminDieselTotals.monthlyTotals[m] || '-'}</td>)}
                                <td className="border border-gray-300 p-2">{adminDieselTotals.grandTotal}</td>
                                <td className="border border-gray-300 p-2">{adminDieselTotals.grandLimit}</td>
                                <td className="border border-gray-300 p-2">{adminDieselTotals.grandBalance}</td>
                                <td className="border border-gray-300 action-col"></td>
                            </tr>

                            {renderSection('Shift Vehicles', shiftDiesel, shiftDieselTotals, 'Diesel', true)}

                            <tr className="bg-slate-800 text-white font-bold">
                                <td colSpan={16} className="border border-slate-600 p-3 text-right uppercase tracking-wider">Grand Total Consumption</td>
                                <td className="border border-slate-600 p-3 text-lg">{grandTotalAll}</td>
                                <td colSpan={3} className="border border-slate-600 p-3"></td>
                                <td className="border border-slate-600 action-col"></td>
                            </tr>

                            {/* PSO Charges */}
                             <tr className="bg-yellow-50 text-slate-700 font-bold border-t-2 border-slate-300">
                                <td colSpan={4} className="border border-gray-300 p-3 text-center uppercase tracking-wide">PSO Charges (Rs)</td>
                                {months.map(m => <td key={m} className="border border-gray-300 p-3 text-right">{psoData.monthly[m] ? psoData.monthly[m].toLocaleString() : '-'}</td>)}
                                <td className="border border-gray-300 p-3 text-right bg-yellow-100">{psoData.total.toLocaleString()}</td>
                                <td colSpan={3} className="border border-gray-300"></td>
                                <td className="border border-gray-300 action-col"></td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default PolMonthlyView;
