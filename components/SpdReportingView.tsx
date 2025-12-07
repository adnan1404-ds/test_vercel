
import React, { useState } from 'react';
import { Database, GenericRecord } from '../types';

interface SpdReportingViewProps {
    db: Database;
    onAdd: () => void;
    onEdit: (index: number) => void;
    onDelete: (index: number) => void;
    onRowUpdate: (index: number, updatedRow: GenericRecord) => void;
    onDirectAdd: (defaultValues: GenericRecord) => void;
}

const SpdReportingView: React.FC<SpdReportingViewProps> = ({ db, onAdd, onEdit, onDelete, onRowUpdate, onDirectAdd }) => {
    const [reportingMonth, setReportingMonth] = useState(7);
    const [reportingYear, setReportingYear] = useState(2025);

    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const fullMonths = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

    let letterMonthIndex = reportingMonth + 1;
    let letterYear = reportingYear;
    if (letterMonthIndex > 11) {
        letterMonthIndex = 0;
        letterYear++;
    }

    const filteredData = (db.spd_reporting || []).map((r, i) => ({...r, originalIndex: i} as GenericRecord & { originalIndex: number }))
        .filter(r => {
            if (!r.date) return false;
            const d = new Date(r.date as string);
            return d.getMonth() === reportingMonth && d.getFullYear() === reportingYear;
        });

    const handleInputChange = (index: number, field: string, value: string) => {
        const updatedRow = { ...db.spd_reporting[index], [field]: value };
        onRowUpdate(index, updatedRow);
    };

    return (
        <div id="view-spd-reporting" className="content-section">
            <div className="bg-white rounded-xl p-8 shadow-sm border border-gray-100 flex flex-col min-h-[80vh]">
                
                <div className="flex flex-wrap justify-between items-center mb-6 no-print bg-slate-50 p-4 rounded-xl border border-slate-200 shadow-sm shrink-0">
                    <div className="flex items-center gap-4">
                        <label className="font-bold text-slate-700 text-sm uppercase tracking-wide">Reporting Month:</label>
                        <div className="flex gap-2">
                            <select 
                                value={reportingMonth} 
                                onChange={(e) => setReportingMonth(parseInt(e.target.value))}
                                className="border border-slate-300 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 text-sm"
                            >
                                {fullMonths.map((m, i) => <option key={i} value={i}>{m}</option>)}
                            </select>
                            <select 
                                value={reportingYear} 
                                onChange={(e) => setReportingYear(parseInt(e.target.value))}
                                className="border border-slate-300 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 text-sm"
                            >
                                {[2024, 2025, 2026, 2027].map(y => (
                                    <option key={y} value={y}>{y}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                    <div className="flex gap-3">
                         <button className="bg-ncp-primary text-white py-2 px-5 rounded-lg hover:bg-ncp-dark transition shadow-md shadow-blue-100 font-medium text-sm flex items-center" onClick={onAdd}>
                            <i className="fas fa-plus me-2"></i> Add Record
                        </button>
                        <button className="bg-white border border-slate-200 text-slate-600 font-bold py-2 px-5 rounded-lg hover:bg-slate-50 transition shadow-sm text-sm" onClick={() => window.print()}>
                            <i className="fas fa-print me-2 text-slate-400"></i> Print
                        </button>
                    </div>
                </div>

                <div className="overflow-x-auto border border-gray-200 rounded-lg shadow-sm bg-slate-50/50">
                    <table className="w-full text-xs text-center border-collapse relative">
                        <thead className="bg-white">
                             <tr className="bg-white border-b border-gray-200">
                                <th colSpan={10} className="p-4 text-center">
                                    <div className="text-xl font-bold text-ncp-primary uppercase tracking-wide">Repair & Maintenance of Vehicles - NCP</div>
                                    <div className="text-sm font-bold text-slate-600 mt-1">SPD Reporting ({fullMonths[reportingMonth]} {reportingYear})</div>
                                </th>
                            </tr>
                            <tr className="bg-gray-100 text-slate-700 uppercase tracking-wider font-bold">
                                <th className="border border-gray-300 p-3 w-12 text-center bg-gray-100">Ser</th>
                                <th className="border border-gray-300 p-3 w-28 text-center bg-gray-100">WO #</th>
                                <th className="border border-gray-300 p-3 text-center bg-gray-100">Make & Type</th>
                                <th className="border border-gray-300 p-3 w-32 text-center bg-gray-100">Regn Number</th>
                                <th className="border border-gray-300 p-3 w-24 text-center bg-gray-100">Usage</th>
                                <th className="border border-gray-300 p-3 text-center bg-gray-100">Driver Name & NCP #</th>
                                <th className="border border-gray-300 p-3 w-1/5 text-center bg-gray-100">Fault Description</th>
                                <th className="border border-gray-300 p-3 w-1/5 text-center bg-gray-100">Work Done</th>
                                <th className="border border-gray-300 p-3 w-28 text-center bg-gray-100">Bill Number</th>
                                <th className="border border-gray-300 p-3 w-20 action-col text-center bg-gray-100 border-none">Action</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white">
                            {filteredData.length === 0 ? (
                                <tr>
                                    <td colSpan={10} className="p-12 text-center text-slate-400 italic border border-gray-300">
                                        No records found for {fullMonths[reportingMonth]} {reportingYear}.<br/>
                                        <span className="no-print mt-2 inline-block text-sm text-blue-500 cursor-pointer hover:underline" onClick={onAdd}>Add a new record to get started.</span>
                                    </td>
                                </tr>
                            ) : (
                                filteredData.map((row, index) => (
                                    <tr key={index} className="hover:bg-yellow-50 transition-colors">
                                        <td className="border border-gray-300 p-3 text-center text-slate-500">{index + 1}</td>
                                        <td className="border border-gray-300 p-0">
                                            <input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center font-mono text-slate-600" value={row.wo_number} onChange={e => handleInputChange(row.originalIndex, 'wo_number', e.target.value)} />
                                        </td>
                                        <td className="border border-gray-300 p-0">
                                            <input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={row.make_type} onChange={e => handleInputChange(row.originalIndex, 'make_type', e.target.value)} />
                                        </td>
                                        <td className="border border-gray-300 p-0">
                                            <input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center font-bold text-slate-700" value={row.reg_no} onChange={e => handleInputChange(row.originalIndex, 'reg_no', e.target.value)} />
                                        </td>
                                        <td className="border border-gray-300 p-0">
                                            <input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={row.usage_type} onChange={e => handleInputChange(row.originalIndex, 'usage_type', e.target.value)} />
                                        </td>
                                        <td className="border border-gray-300 p-0">
                                            <input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={row.driver} onChange={e => handleInputChange(row.originalIndex, 'driver', e.target.value)} />
                                        </td>
                                        <td className="border border-gray-300 p-0 relative-cell">
                                            <textarea className="w-full p-2 bg-transparent focus:bg-white outline-none text-left" value={row.fault} onChange={e => handleInputChange(row.originalIndex, 'fault', e.target.value)} />
                                        </td>
                                        <td className="border border-gray-300 p-0 relative-cell">
                                            <textarea className="w-full p-2 bg-transparent focus:bg-white outline-none text-left" value={row.work_done} onChange={e => handleInputChange(row.originalIndex, 'work_done', e.target.value)} />
                                        </td>
                                        <td className="border border-gray-300 p-0">
                                            <input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center font-mono text-slate-600" value={row.bill_no} onChange={e => handleInputChange(row.originalIndex, 'bill_no', e.target.value)} />
                                        </td>
                                        <td className="border border-gray-300 p-3 text-center action-col">
                                             <button className="text-red-500 hover:text-red-700 p-2" onClick={() => onDelete(row.originalIndex)}><i className="fas fa-trash"></i></button>
                                        </td>
                                    </tr>
                                ))
                            )}
                            <tr className="bg-gray-50/50 hover:bg-blue-50 transition cursor-pointer group no-print">
                                <td colSpan={10} className="p-0 text-center border-t border-dashed border-gray-300">
                                    <button 
                                        className="w-full py-2 text-blue-600 font-bold hover:text-blue-800 focus:outline-none flex items-center justify-center gap-2"
                                        onClick={() => onDirectAdd({ date: `${reportingYear}-${String(reportingMonth + 1).padStart(2, '0')}-01` })}
                                    >
                                        <i className="fas fa-plus-circle"></i> Add SPD Record
                                    </button>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                
                <div className="mt-8 flex justify-between px-16 font-bold text-sm text-slate-800 max-w-5xl mx-auto w-full no-print">
                     <div className="flex flex-col items-center group cursor-pointer">
                        <div className="border-t-2 border-slate-800 pt-3 w-56 text-center uppercase tracking-wide group-hover:border-blue-600 group-hover:text-blue-600 transition-colors">Transport Supervisor</div>
                     </div>
                     <div className="flex flex-col items-center group cursor-pointer">
                        <div className="border-t-2 border-slate-800 pt-3 w-56 text-center uppercase tracking-wide group-hover:border-blue-600 group-hover:text-blue-600 transition-colors">Transport Manager</div>
                     </div>
                     <div className="flex flex-col items-center group cursor-pointer">
                        <div className="border-t-2 border-slate-800 pt-3 w-56 text-center uppercase tracking-wide group-hover:border-blue-600 group-hover:text-blue-600 transition-colors">GM (Admin)</div>
                     </div>
                </div>

            </div>
        </div>
    );
};

export default SpdReportingView;
