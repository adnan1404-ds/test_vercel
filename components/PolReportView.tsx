
import React, { useState, useMemo } from 'react';
import { Database, GenericRecord } from '../types';
import * as XLSX from 'xlsx';

interface PolReportViewProps {
    db: Database;
    onUpdate: (updatedDb: Database) => void;
}

const PolReportView: React.FC<PolReportViewProps> = ({ db, onUpdate }) => {
    const [startYear, setStartYear] = useState(2025);
    const months = ["July", "August", "September", "October", "November", "December", "January", "February", "March", "April", "May", "June"];

    const getYearForMonth = (monthIndex: number) => {
        // First 6 months (Jul-Dec) are in startYear, next 6 (Jan-Jun) in startYear+1
        return monthIndex < 6 ? startYear : startYear + 1;
    };
    
    // Helper to extract values safely
    const val = (r: GenericRecord | undefined, key: string) => Number(r?.[key] || 0);

    // Get Data for the selected Fiscal Year
    const getDataForMonth = (month: string, mIndex: number) => {
        const year = getYearForMonth(mIndex).toString();
        // Try to find exact match
        return db.pol_report.find(r => r.month === month && r.year === year) || { month, year };
    };

    // Calculations
    const monthlyData = months.map((m, i) => {
        const r = getDataForMonth(m, i);
        const entQty = val(r, 'ent_petrol_qty');
        const entExp = val(r, 'ent_petrol_exp');
        const entPso = val(r, 'ent_petrol_pso');
        const shiftQty = val(r, 'shift_diesel_qty');
        const shiftExp = val(r, 'shift_diesel_exp');
        const shiftPso = val(r, 'shift_diesel_pso');
        const genPetrolQty = val(r, 'gen_petrol_qty');
        const genPetrolExp = val(r, 'gen_petrol_exp');
        const genPetrolPso = val(r, 'gen_petrol_pso');
        const genDieselQty = val(r, 'gen_diesel_qty');
        const genDieselExp = val(r, 'gen_diesel_exp');
        const genDieselPso = val(r, 'gen_diesel_pso');

        const totalAmt = (entExp + entPso) + (shiftExp + shiftPso) + (genPetrolExp + genPetrolPso) + (genDieselExp + genDieselPso);

        return {
            month: m,
            year: getYearForMonth(i).toString(),
            raw: r,
            entQty, entExp, entPso,
            shiftQty, shiftExp, shiftPso,
            genPetrolQty, genPetrolExp, genPetrolPso,
            genDieselQty, genDieselExp, genDieselPso,
            totalAmt
        };
    });

    const totals = useMemo(() => {
        return monthlyData.reduce((acc, curr) => ({
            qty: acc.qty + curr.entQty + curr.shiftQty + curr.genPetrolQty + curr.genDieselQty,
            exp: acc.exp + curr.entExp + curr.shiftExp + curr.genPetrolExp + curr.genDieselExp,
            pso: acc.pso + curr.entPso + curr.shiftPso + curr.genPetrolPso + curr.genDieselPso,
            totalAmt: acc.totalAmt + curr.totalAmt
        }), { qty: 0, exp: 0, pso: 0, totalAmt: 0 });
    }, [monthlyData]);

    const deductions = useMemo(() => {
        // Filter deductions roughly by date/year logic if needed, or take full DB for simplicity as requested
        // Ideally should filter by fiscal year date range
        const schoolQty = db.school_duty.reduce((sum, r) => sum + (Number(r.fuel_cons) || 0), 0);
        const schoolAmt = db.school_duty.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
        
        const pvtQty = db.private_use.reduce((sum, r) => sum + (Number(r.fuel_cons) || 0), 0);
        const pvtAmt = db.private_use.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);

        return {
            school: { qty: schoolQty, amt: schoolAmt },
            private: { qty: pvtQty, amt: pvtAmt }
        };
    }, [db.school_duty, db.private_use]);

    const netAmount = totals.totalAmt - deductions.school.amt - deductions.private.amt;

    const handleInputChange = (month: string, year: string, field: string, value: string) => {
        const newList = [...(db.pol_report || [])];
        const index = newList.findIndex(r => r.month === month && r.year === year);
        const numVal = parseFloat(value) || 0;

        if (index >= 0) {
            newList[index] = { ...newList[index], [field]: numVal };
        } else {
            // Create new record
            newList.push({ month, year, [field]: numVal });
        }
        onUpdate({ ...db, pol_report: newList });
    };

    const handleDelete = (month: string, year: string) => {
        if(window.confirm(`Clear data for ${month} ${year}?`)) {
            const newList = db.pol_report.filter(r => !(r.month === month && r.year === year));
            onUpdate({ ...db, pol_report: newList });
        }
    }

    const handleExportExcel = () => {
        const wb = XLSX.utils.book_new();
        const data: any[] = [];
        data.push(["Sr", "Month", "Nature of Vehs", "Fuel", "Cons of Fuel (Ltrs)", "Expens of Fuel (Rs)", "Total (Rs)", "PSO Charges (Rs)", "Total (Rs)", "Total Amount (Rs)"]);

        monthlyData.forEach((row, i) => {
            // Entitled
            data.push([
                i + 1, row.month, "Ent & SOI Vehs", "Petrol",
                row.entQty, row.entExp, row.entExp, row.entPso, row.entPso, (row.entExp + row.entPso)
            ]);
            // Shift
            data.push([
                "", "", "Shift Vehs", "Diesel",
                row.shiftQty, row.shiftExp, row.shiftExp, row.shiftPso, row.shiftPso, (row.shiftExp + row.shiftPso)
            ]);
            // Gen Petrol
            data.push([
                "", "", "Gen Vehs", "Petrol",
                row.genPetrolQty, row.genPetrolExp, row.genPetrolExp, row.genPetrolPso, row.genPetrolPso, (row.genPetrolExp + row.genPetrolPso)
            ]);
            // Gen Diesel
            data.push([
                "", "", "", "Diesel",
                row.genDieselQty, row.genDieselExp, row.genDieselExp, row.genDieselPso, row.genDieselPso, (row.genDieselExp + row.genDieselPso)
            ]);
        });
        
        data.push(["", "", "", "Total (Ltrs)", totals.qty, totals.exp, totals.exp, totals.pso, totals.pso, totals.totalAmt]);
        data.push(["", "", "(Less) School Duty", "", deductions.school.qty, "", "", "", "", deductions.school.amt]);
        data.push(["", "", "(Less) Private Duty", "", deductions.private.qty, "", "", "", "", deductions.private.amt]);
        data.push(["", "", "", "", "", "", "", "", "Net Expenditure", netAmount]);

        const ws = XLSX.utils.aoa_to_sheet(data);
        XLSX.utils.book_append_sheet(wb, ws, "POL_Report");
        XLSX.writeFile(wb, `POL_Report_${startYear}-${startYear+1}.xlsx`);
    };

    return (
        <div id="view-pol-report" className="content-section">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 flex flex-col">
                <div className="flex justify-between items-center mb-4 no-print shrink-0">
                    <h5 className="text-xl font-bold text-ncp-primary">POL Expenditure Report</h5>
                    <div className="flex gap-4 items-center">
                        <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-lg border border-slate-200">
                             <label className="text-sm font-bold text-slate-600">Fiscal Year:</label>
                             <select 
                                className="bg-white border border-slate-300 text-sm rounded px-2 py-1 outline-none"
                                value={startYear}
                                onChange={(e) => setStartYear(parseInt(e.target.value))}
                             >
                                 <option value={2023}>2023 - 2024</option>
                                 <option value={2024}>2024 - 2025</option>
                                 <option value={2025}>2025 - 2026</option>
                                 <option value={2026}>2026 - 2027</option>
                             </select>
                        </div>
                        <button className="bg-green-600 text-white py-2 px-4 rounded hover:bg-green-700 transition shadow-sm text-sm" onClick={handleExportExcel}>
                            <i className="fas fa-file-excel me-2"></i> Export Excel
                        </button>
                    </div>
                </div>

                <div className="overflow-x-auto border border-gray-200 rounded-lg shadow-inner bg-slate-50/30">
                    <table className="w-full text-xs text-center border-collapse border-collapse relative min-w-[1000px]">
                        <thead className="bg-white">
                            <tr className="bg-white border-b border-gray-200">
                                <th colSpan={11} className="p-4 text-center">
                                    <div className="text-xl font-bold text-ncp-primary uppercase tracking-wide">POL Expenditure Report</div>
                                    <div className="text-sm font-bold text-slate-600 mt-1">NCP Fleet (FY {startYear}-{startYear + 1})</div>
                                </th>
                            </tr>
                            <tr className="bg-gray-100 text-slate-700 font-bold uppercase tracking-wider">
                                <th className="border border-gray-300 p-2 align-middle bg-gray-100" rowSpan={2}>Sr</th>
                                <th className="border border-gray-300 p-2 align-middle bg-gray-100" rowSpan={2}>Month</th>
                                <th className="border border-gray-300 p-2 align-middle bg-gray-100" rowSpan={2}>Nature of Vehs</th>
                                <th className="border border-gray-300 p-2 align-middle bg-gray-100" rowSpan={2}>Fuel</th>
                                <th className="border border-gray-300 p-2 bg-gray-100">Cons of Fuel</th>
                                <th className="border border-gray-300 p-2 bg-gray-100">Expens of Fuel</th>
                                <th className="border border-gray-300 p-2 align-middle bg-gray-200">Total</th>
                                <th className="border border-gray-300 p-2 bg-gray-100">PSO Charges</th>
                                <th className="border border-gray-300 p-2 align-middle bg-gray-200">Total</th>
                                <th className="border border-gray-300 p-2 align-middle bg-blue-100">Total Amount</th>
                                <th className="border border-gray-300 p-2 align-middle bg-gray-100 action-col">Act</th>
                            </tr>
                            <tr className="bg-gray-100 text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                                <th className="border border-gray-300 p-1 bg-gray-100">(Ltrs/Qty)</th>
                                <th className="border border-gray-300 p-1 bg-gray-100">(Rs)</th>
                                <th className="border border-gray-300 p-1 bg-gray-200">(Rs)</th>
                                <th className="border border-gray-300 p-1 bg-gray-100">(Rs)</th>
                                <th className="border border-gray-300 p-1 bg-gray-200">(Rs)</th>
                                <th className="border border-gray-300 p-1 bg-blue-100">(Rs)</th>
                                <th className="border border-gray-300 p-1 bg-gray-100 action-col"></th>
                            </tr>
                        </thead>
                        <tbody className="bg-white">
                            {monthlyData.map((row, i) => (
                                <React.Fragment key={row.month}>
                                    {/* Entitled / Petrol */}
                                    <tr className="hover:bg-slate-50">
                                        <td className="border border-gray-300 p-1 font-bold bg-white" rowSpan={4}>{i + 1}</td>
                                        <td className="border border-gray-300 p-1 font-bold bg-white" rowSpan={4}>
                                            {row.month}<br/><span className="text-[10px] text-gray-400">{row.year}</span>
                                        </td>
                                        <td className="border border-gray-300 p-1 text-left bg-green-200 text-green-900 font-medium">Ent & SOI Vehs</td>
                                        <td className="border border-gray-300 p-1 bg-green-200 text-green-900 font-medium">Petrol</td>
                                        <td className="border border-gray-300 p-0"><input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={row.entQty || ''} onChange={(e) => handleInputChange(row.month, row.year, 'ent_petrol_qty', e.target.value)} /></td>
                                        <td className="border border-gray-300 p-0"><input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={row.entExp || ''} onChange={(e) => handleInputChange(row.month, row.year, 'ent_petrol_exp', e.target.value)} /></td>
                                        <td className="border border-gray-300 p-1 bg-gray-50 font-bold">{row.entExp > 0 ? row.entExp.toLocaleString() : '-'}</td>
                                        <td className="border border-gray-300 p-0"><input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={row.entPso || ''} onChange={(e) => handleInputChange(row.month, row.year, 'ent_petrol_pso', e.target.value)} /></td>
                                        <td className="border border-gray-300 p-1 bg-gray-50 font-bold">{row.entPso > 0 ? row.entPso.toLocaleString() : '-'}</td>
                                        <td className="border border-gray-300 p-1 font-bold bg-blue-50" rowSpan={4}>{row.totalAmt > 0 ? row.totalAmt.toLocaleString() : '-'}</td>
                                        <td className="border border-gray-300 p-0 text-center action-col" rowSpan={4}>
                                            <button className="text-gray-300 hover:text-red-500 p-2" onClick={() => handleDelete(row.month, row.year)}>
                                                <i className="fas fa-eraser"></i>
                                            </button>
                                        </td>
                                    </tr>
                                    {/* Shift / Diesel */}
                                    <tr className="hover:bg-slate-50">
                                        <td className="border border-gray-300 p-1 text-left bg-orange-200 text-orange-900 font-medium">Shift Vehs</td>
                                        <td className="border border-gray-300 p-1 bg-orange-200 text-orange-900 font-medium">Diesel</td>
                                        <td className="border border-gray-300 p-0"><input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={row.shiftQty || ''} onChange={(e) => handleInputChange(row.month, row.year, 'shift_diesel_qty', e.target.value)} /></td>
                                        <td className="border border-gray-300 p-0"><input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={row.shiftExp || ''} onChange={(e) => handleInputChange(row.month, row.year, 'shift_diesel_exp', e.target.value)} /></td>
                                        <td className="border border-gray-300 p-1 bg-gray-50 font-bold">{row.shiftExp > 0 ? row.shiftExp.toLocaleString() : '-'}</td>
                                        <td className="border border-gray-300 p-0"><input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={row.shiftPso || ''} onChange={(e) => handleInputChange(row.month, row.year, 'shift_diesel_pso', e.target.value)} /></td>
                                        <td className="border border-gray-300 p-1 bg-gray-50 font-bold">{row.shiftPso > 0 ? row.shiftPso.toLocaleString() : '-'}</td>
                                    </tr>
                                    {/* Gen / Petrol */}
                                    <tr className="hover:bg-slate-50">
                                        <td className="border border-gray-300 p-1 text-left bg-purple-200 text-purple-900 font-medium" rowSpan={2}>Gen Vehs</td>
                                        <td className="border border-gray-300 p-1 bg-green-200 text-green-900 font-medium">Petrol</td>
                                        <td className="border border-gray-300 p-0"><input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={row.genPetrolQty || ''} onChange={(e) => handleInputChange(row.month, row.year, 'gen_petrol_qty', e.target.value)} /></td>
                                        <td className="border border-gray-300 p-0"><input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={row.genPetrolExp || ''} onChange={(e) => handleInputChange(row.month, row.year, 'gen_petrol_exp', e.target.value)} /></td>
                                        <td className="border border-gray-300 p-1 bg-gray-50 font-bold">{row.genPetrolExp > 0 ? row.genPetrolExp.toLocaleString() : '-'}</td>
                                        <td className="border border-gray-300 p-0"><input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={row.genPetrolPso || ''} onChange={(e) => handleInputChange(row.month, row.year, 'gen_petrol_pso', e.target.value)} /></td>
                                        <td className="border border-gray-300 p-1 bg-gray-50 font-bold">{row.genPetrolPso > 0 ? row.genPetrolPso.toLocaleString() : '-'}</td>
                                    </tr>
                                    {/* Gen / Diesel */}
                                    <tr className="hover:bg-slate-50">
                                        <td className="border border-gray-300 p-1 bg-orange-200 text-orange-900 font-medium">Diesel</td>
                                        <td className="border border-gray-300 p-0"><input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={row.genDieselQty || ''} onChange={(e) => handleInputChange(row.month, row.year, 'gen_diesel_qty', e.target.value)} /></td>
                                        <td className="border border-gray-300 p-0"><input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={row.genDieselExp || ''} onChange={(e) => handleInputChange(row.month, row.year, 'gen_diesel_exp', e.target.value)} /></td>
                                        <td className="border border-gray-300 p-1 bg-gray-50 font-bold">{row.genDieselExp > 0 ? row.genDieselExp.toLocaleString() : '-'}</td>
                                        <td className="border border-gray-300 p-0"><input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={row.genDieselPso || ''} onChange={(e) => handleInputChange(row.month, row.year, 'gen_diesel_pso', e.target.value)} /></td>
                                        <td className="border border-gray-300 p-1 bg-gray-50 font-bold">{row.genDieselPso > 0 ? row.genDieselPso.toLocaleString() : '-'}</td>
                                    </tr>
                                </React.Fragment>
                            ))}
                        </tbody>
                        <tfoot className="bg-slate-100 font-bold border-t-2 border-slate-300 shadow-[0_-2px_10px_rgba(0,0,0,0.1)]">
                            <tr className="bg-white">
                                <td colSpan={4} className="border border-gray-300 p-2 font-bold text-right uppercase text-slate-600">Total (Ltrs)</td>
                                <td className="border border-gray-300 p-2 font-bold bg-white text-center">{totals.qty.toLocaleString()}</td>
                                <td className="border border-gray-300 p-2 font-bold bg-white text-center">{totals.exp.toLocaleString()}</td>
                                <td className="border border-gray-300 p-2 font-bold bg-white text-center">{totals.exp.toLocaleString()}</td>
                                <td className="border border-gray-300 p-2 font-bold bg-white text-center">{totals.pso.toLocaleString()}</td>
                                <td className="border border-gray-300 p-2 font-bold bg-white text-center">{totals.pso.toLocaleString()}</td>
                                <td className="border border-gray-300 p-2 font-bold bg-blue-50 text-right">{totals.totalAmt.toLocaleString()}</td>
                                <td className="border border-gray-300 p-2 bg-white action-col"></td>
                            </tr>
                            
                            {/* Deductions and Net Total Section */}
                            <tr className="bg-white">
                                <td colSpan={2} className="border border-gray-300 p-2 font-bold text-center" rowSpan={2}>(Less) School Duty</td>
                                <td className="border border-gray-300 p-2" colSpan={2}></td>
                                <td className="border border-gray-300 p-2 font-bold text-center bg-gray-50">{deductions.school.qty > 0 ? deductions.school.qty.toLocaleString() : '-'}</td>
                                <td className="border border-gray-300 p-2 bg-white" colSpan={4}></td>
                                <td className="border border-gray-300 p-2 font-bold text-right text-red-600 bg-white" rowSpan={2}>- {deductions.school.amt.toLocaleString()}</td>
                                <td className="border border-gray-300 p-2 bg-white action-col" rowSpan={2}></td>
                            </tr>
                            <tr className="bg-white">
                                <td className="border border-gray-300 p-2 text-right bg-blue-900 text-white font-bold" colSpan={2}>{deductions.school.amt.toLocaleString()}</td>
                                <td className="border border-gray-300 p-2 bg-white" colSpan={5}></td>
                            </tr>

                            <tr className="bg-white">
                                <td colSpan={2} className="border border-gray-300 p-2 font-bold text-center" rowSpan={2}>(Less) Private Duty</td>
                                <td className="border border-gray-300 p-2" colSpan={2}></td>
                                <td className="border border-gray-300 p-2 font-bold text-center bg-gray-50">{deductions.private.qty > 0 ? deductions.private.qty.toLocaleString() : '-'}</td>
                                <td className="border border-gray-300 p-2 bg-white" colSpan={4}></td>
                                <td className="border border-gray-300 p-2 font-bold text-right text-red-600 bg-white" rowSpan={2}>- {deductions.private.amt.toLocaleString()}</td>
                                <td className="border border-gray-300 p-2 bg-white action-col" rowSpan={2}></td>
                            </tr>
                            <tr className="bg-white">
                                <td className="border border-gray-300 p-2 text-right bg-blue-900 text-white font-bold" colSpan={2}>{deductions.private.amt.toLocaleString()}</td>
                                <td className="border border-gray-300 p-2 bg-white" colSpan={5}></td>
                            </tr>

                            <tr className="bg-white">
                                <td colSpan={10} className="border border-gray-300 p-3 text-center text-xl font-bold uppercase text-slate-800">Total Expenditure (Rs)</td>
                                <td className="border border-gray-300 p-3 text-right text-xl font-extrabold text-ncp-primary bg-blue-50">{netAmount.toLocaleString()}</td>
                                <td className="border border-gray-300 p-3 bg-white action-col"></td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default PolReportView;
