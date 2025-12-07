
import React from 'react';
import { Database, GenericRecord } from '../types';
import * as XLSX from 'xlsx';

interface PolRsViewProps {
    db: Database;
    onAdd: () => void;
    onUpdate: (updatedDb: Database) => void;
    onDelete: (index: number) => void;
    onDirectAdd: (defaultValues: GenericRecord) => void;
}

const PolRsView: React.FC<PolRsViewProps> = ({ db, onAdd, onUpdate, onDelete, onDirectAdd }) => {
    // Months for Calendar Year
    const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
    // Exact requested labels
    const monthLabels = ['Jan-25', 'Feb-25', 'Mar-25', 'Apr-25', 'May-25', 'Jun-25', 'Jul-25', 'Aug-25', 'Sep-25', 'Oct-25', 'Nov-25', 'Dec-25'];

    const handleInputChange = (index: number, field: string, value: string) => {
        const newData = [...db.pol_rs];
        newData[index] = { ...newData[index], [field]: parseFloat(value) || 0 };
        onUpdate({ ...db, pol_rs: newData });
    };

    // Data with totals
    const dataWithTotals = db.pol_rs.map((row, index) => {
        let rowTotal = 0;
        months.forEach(m => {
            rowTotal += Number(row[m] || 0);
        });
        return { ...row, rowTotal, originalIndex: index } as GenericRecord & { rowTotal: number; originalIndex: number };
    });

    // Calculate Column Totals
    const colTotals: Record<string, number> = {};
    months.forEach(m => colTotals[m] = 0);
    let grandTotal = 0;

    dataWithTotals.forEach(row => {
        months.forEach(m => {
            colTotals[m] += Number(row[m] || 0);
        });
        grandTotal += row.rowTotal;
    });

    const handleExportExcel = () => {
        // Prepare Data for Excel
        const exportData = dataWithTotals.map((row, i) => {
            const rowData: any = {
                "Sr No": i + 1,
                "Type of Veh": row.type_of_veh,
                "Held Vehs": row.held_vehs,
                "Vehicle Registration/Code": row.reg_no,
                "Vehicle Year": row.model,
            };
            monthLabels.forEach((label, index) => {
                const key = months[index];
                rowData[label] = row[key] || 0;
            });
            rowData["Total"] = row.rowTotal;
            return rowData;
        });

        // Add Footer (Totals)
        const totalRow: any = {
            "Sr No": "", 
            "Type of Veh": "", 
            "Held Vehs": "", 
            "Vehicle Registration/Code": "TOTAL", 
            "Vehicle Year": ""
        };
        monthLabels.forEach((label, index) => {
            const key = months[index];
            totalRow[label] = colTotals[key];
        });
        totalRow["Total"] = grandTotal;
        exportData.push(totalRow);

        // Create Sheet
        const ws = XLSX.utils.json_to_sheet(exportData);
        
        // Adjust widths
        const wscols = [
            { wch: 6 },  // Sr
            { wch: 15 }, // Type
            { wch: 25 }, // Held
            { wch: 20 }, // Reg
            { wch: 10 }, // Year
            ...monthLabels.map(() => ({ wch: 10 })), // Months
            { wch: 12 }  // Total
        ];
        ws['!cols'] = wscols;

        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "POL_Expenditure_Rs");
        XLSX.writeFile(wb, "POL_Expenditure_Rs.xlsx");
    };

    return (
        <div id="view-pol-rs" className="content-section">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 flex flex-col">
                <div className="flex justify-between items-center mb-4 no-print flex-shrink-0">
                     <h5 className="text-xl font-bold text-ncp-primary">POL Expenditure (Rs)</h5>
                     <div className="flex gap-2">
                        <button className="bg-green-600 text-white py-2 px-4 rounded hover:bg-green-700 transition" onClick={handleExportExcel}>
                            <i className="fas fa-file-excel me-2"></i> Export Excel
                        </button>
                        <button className="bg-ncp-primary text-white py-2 px-4 rounded hover:bg-ncp-dark transition" onClick={onAdd}>
                            <i className="fas fa-plus me-2"></i> Add Record
                        </button>
                     </div>
                </div>
                
                <div className="overflow-x-auto border border-gray-200 rounded-lg shadow-inner bg-slate-50/50">
                    <table className="w-full text-xs text-left border-collapse relative">
                        <thead className="bg-white">
                            <tr className="bg-white border-b border-gray-200">
                                <th colSpan={19} className="p-4 text-center">
                                    <div className="text-xl font-bold text-ncp-primary uppercase tracking-wide">POL Expenditure (Rs)</div>
                                    <div className="text-sm font-bold text-slate-600 mt-1">Month-wise Breakdown</div>
                                </th>
                            </tr>
                            <tr className="bg-gray-100 text-slate-700 uppercase font-bold tracking-wider">
                                <th className="border border-gray-300 p-2 min-w-[50px] text-center bg-gray-100">Sr No</th>
                                <th className="border border-gray-300 p-2 min-w-[150px] bg-gray-100">Type of Veh</th>
                                <th className="border border-gray-300 p-2 min-w-[200px] bg-gray-100">Held Vehs</th>
                                <th className="border border-gray-300 p-2 min-w-[120px] text-center bg-gray-100">Vehicle Registration/Code</th>
                                <th className="border border-gray-300 p-2 min-w-[80px] text-center bg-gray-100">Vehicle Year</th>
                                {monthLabels.map(m => (
                                    <th key={m} className="border border-gray-300 p-2 min-w-[80px] text-center bg-gray-100">{m}</th>
                                ))}
                                <th className="border border-gray-300 p-2 min-w-[100px] text-center bg-gray-200 border-l">Total</th>
                                <th className="border border-gray-300 p-2 min-w-[60px] text-center no-print bg-gray-100 action-col">Action</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white">
                            {dataWithTotals.length === 0 ? (
                                <tr><td colSpan={19} className="p-8 text-center text-gray-500">No records found. Click "Add Record" to start.</td></tr>
                            ) : (
                                dataWithTotals.map((row, i) => (
                                    <tr key={i} className="hover:bg-yellow-50 transition-colors">
                                        <td className="border border-gray-300 p-2 text-center text-gray-500">{i + 1}</td>
                                        <td className="border border-gray-300 p-0">
                                            <input className="w-full p-2 bg-transparent focus:bg-white outline-none" value={row.type_of_veh || ''} onChange={(e) => handleInputChange(row.originalIndex, 'type_of_veh', e.target.value)} />
                                        </td>
                                        <td className="border border-gray-300 p-0">
                                            <input className="w-full p-2 bg-transparent focus:bg-white outline-none" value={row.held_vehs || ''} onChange={(e) => handleInputChange(row.originalIndex, 'held_vehs', e.target.value)} />
                                        </td>
                                        <td className="border border-gray-300 p-0">
                                            <input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center font-bold" value={row.reg_no || ''} onChange={(e) => handleInputChange(row.originalIndex, 'reg_no', e.target.value)} />
                                        </td>
                                        <td className="border border-gray-300 p-0">
                                            <input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={row.model || ''} onChange={(e) => handleInputChange(row.originalIndex, 'model', e.target.value)} />
                                        </td>
                                        {months.map(m => (
                                            <td key={m} className="border border-gray-300 p-0">
                                                <input 
                                                    type="number"
                                                    className="w-full p-2 text-center bg-transparent focus:bg-white outline-none"
                                                    value={row[m] || ''}
                                                    onChange={(e) => handleInputChange(row.originalIndex, m, e.target.value)}
                                                />
                                            </td>
                                        ))}
                                        <td className="border border-gray-300 p-2 text-right font-bold bg-gray-50 border-l">{row.rowTotal.toLocaleString()}</td>
                                        <td className="border border-gray-300 p-0 text-center no-print bg-white action-col">
                                            <button className="text-red-500 hover:text-red-700 w-full h-full flex items-center justify-center" onClick={() => onDelete(row.originalIndex)}><i className="fas fa-trash"></i></button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                        <tfoot className="bg-slate-100 font-bold border-t-2 border-slate-300">
                            <tr>
                                <td colSpan={5} className="border border-gray-300 p-3 text-right uppercase tracking-wider text-slate-600">Total Expenditure (Rs)</td>
                                {months.map(m => (
                                    <td key={m} className="border border-gray-300 p-3 text-right">
                                        {colTotals[m] > 0 ? colTotals[m].toLocaleString() : '-'}
                                    </td>
                                ))}
                                <td className="border border-gray-300 p-3 text-right text-ncp-primary bg-slate-100 border-l">{grandTotal.toLocaleString()}</td>
                                <td className="border border-gray-300 p-3 no-print bg-white action-col"></td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default PolRsView;
