
import React, { useState, useMemo, useEffect } from 'react';
import { Database, GenericRecord } from '../types';

interface DailyReportsViewProps {
    db: Database;
    onAdd: () => void;
    onEdit: (index: number) => void;
    onDelete: (index: number) => void;
    onRowUpdate: (index: number, updatedRow: GenericRecord) => void;
    onDirectAdd: (defaultValues: GenericRecord) => void;
}

const DailyReportsView: React.FC<DailyReportsViewProps> = ({ db, onAdd, onEdit, onDelete, onRowUpdate, onDirectAdd }) => {
    const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);

    useEffect(() => {
        if (db.daily_reports && db.daily_reports.length > 0) {
            // Default to latest date in DB if available
            const dates = db.daily_reports.map(r => r.date).sort().reverse();
            if (dates[0]) setSelectedDate(dates[0] as string);
        }
    }, []);

    const formattedDate = new Date(selectedDate).toLocaleDateString('en-GB', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    });

    // Filtering
    const dailyData = useMemo(() => {
        const records = (db.daily_reports || []).map((r, i) => ({ ...r, originalIndex: i } as GenericRecord & { originalIndex: number }))
            .filter(r => r.date === selectedDate);
        
        return {
            official: records.filter(r => r.type === 'Official'),
            private: records.filter(r => r.type === 'Private'),
            all: records
        };
    }, [db.daily_reports, selectedDate]);

    // Handle Inline Edits
    const handleInputChange = (index: number, field: string, value: string) => {
        const updatedList = [...db.daily_reports];
        const record = { ...updatedList[index], [field]: value };

        // Auto Calculation Logic
        if (field === 'meter_in' || field === 'meter_out') {
            const mIn = field === 'meter_in' ? parseFloat(value) : parseFloat(record.meter_in as string || '0');
            const mOut = field === 'meter_out' ? parseFloat(value) : parseFloat(record.meter_out as string || '0');
            const avg = parseFloat(record.average as string || '0');
            
            if (mIn > mOut) {
                const kms = mIn - mOut;
                record.kms = kms;
                if (avg > 0) {
                    record.liters = parseFloat((kms / avg).toFixed(2));
                }
            }
        }
        
        if (field === 'average' || field === 'kms') {
             const kms = parseFloat(record.kms as string || '0');
             const avg = parseFloat(record.average as string || '0');
             if (kms > 0 && avg > 0) {
                 record.liters = parseFloat((kms / avg).toFixed(2));
             }
        }

        onRowUpdate(index, record);
    };
    
    const summary = useMemo(() => {
        const coes = [
            "NCP Central Setup (Estate)", "NCP Central Setup (Fin)", "NCP Central Setup (Proc)",
            "NCP Central Setup (HR)", "NCP Central Setup (Admin)", "NCP Central Setup (Sec)",
            "NCP Central Setup (Tpt)", "NCP Central Setup (IT)", "NCP Central Setup (CAAD)",
            "DG Sectt", "CoE AITeC", "CoE NINVAST", "CoE Physics", "CoE PIAM3D"
        ];
        
        const data = coes.map(coe => {
            const relevant = dailyData.all.filter(r => r.coe === coe);
            const duties = relevant.length;
            const kms = relevant.reduce((acc, r) => acc + (Number(r.kms) || 0), 0);
            const petrol = relevant.filter(r => r.fuel_type === 'Petrol').reduce((acc, r) => acc + (Number(r.liters) || 0), 0);
            const diesel = relevant.filter(r => r.fuel_type === 'Diesel').reduce((acc, r) => acc + (Number(r.liters) || 0), 0);
            return { coe, duties, kms, petrol, diesel };
        });

        return { 
            rows: data, 
            totalDuties: data.reduce((a, b) => a + b.duties, 0),
            totalKms: data.reduce((a, b) => a + b.kms, 0),
            totalPetrol: data.reduce((a, b) => a + b.petrol, 0),
            totalDiesel: data.reduce((a, b) => a + b.diesel, 0)
        };
    }, [dailyData]);

    const renderTable = (title: string, data: any[], type: 'Official' | 'Private') => (
        <div className="mb-8">
            <div className="overflow-x-auto border border-gray-200 rounded-lg shadow-sm bg-slate-50/50">
                <table className="w-full text-xs text-center border-collapse relative">
                    <thead className="bg-white">
                        <tr className="bg-white border-b border-gray-200">
                            <th colSpan={16} className="p-3 text-left">
                                <div className="text-lg font-bold text-ncp-primary uppercase tracking-wide flex items-center">
                                    <span className="w-1 h-4 bg-blue-500 rounded mr-2"></span> {title}
                                </div>
                            </th>
                        </tr>
                        <tr className="bg-gray-100 text-slate-600 uppercase tracking-wider font-bold">
                            <th className="border border-gray-300 p-2 w-10 bg-gray-100">Sr</th>
                            <th className="border border-gray-300 p-2 min-w-[100px] bg-gray-100">Veh Reg</th>
                            <th className="border border-gray-300 p-2 min-w-[120px] bg-gray-100">Officer/Staff</th>
                            <th className="border border-gray-300 p-2 min-w-[150px] bg-gray-100">CoEs</th>
                            <th className="border border-gray-300 p-2 min-w-[150px] bg-gray-100">Destination</th>
                            <th className="border border-gray-300 p-2 min-w-[150px] bg-gray-100">Duty Detail</th>
                            <th className="border border-gray-300 p-2 min-w-[120px] bg-gray-100">Driver</th>
                            <th className="border border-gray-300 p-2 w-20 bg-gray-100">Time Out</th>
                            <th className="border border-gray-300 p-2 w-24 bg-gray-100">Meter Out</th>
                            <th className="border border-gray-300 p-2 w-20 bg-gray-100">Time IN</th>
                            <th className="border border-gray-300 p-2 w-24 bg-gray-100">Meter IN</th>
                            <th className="border border-gray-300 p-2 w-16 bg-gray-100">KMs</th>
                            <th className="border border-gray-300 p-2 w-16 bg-gray-100">Ave</th>
                            <th className="border border-gray-300 p-2 w-16 bg-gray-100">Ltrs</th>
                            <th className="border border-gray-300 p-2 min-w-[100px] bg-gray-100">Remarks</th>
                            <th className="border border-gray-300 p-2 bg-gray-100 w-10 action-col">Act</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white">
                        {data.length === 0 ? (
                            <tr><td colSpan={16} className="p-6 text-slate-400 italic">No records found.</td></tr>
                        ) : (
                            data.map((r, i) => (
                                <tr key={i} className="hover:bg-yellow-50 transition-colors">
                                    <td className="border border-gray-300 p-2 bg-slate-50/30 text-slate-500 font-bold">{i + 1}</td>
                                    <td className="border border-gray-300 p-0">
                                        <input className="w-full p-2 bg-transparent focus:bg-white outline-none font-bold text-slate-700" value={r.vehicle_reg} onChange={(e) => handleInputChange(r.originalIndex, 'vehicle_reg', e.target.value)} />
                                    </td>
                                    <td className="border border-gray-300 p-0">
                                        <input className="w-full p-2 bg-transparent focus:bg-white outline-none" value={r.officer} onChange={(e) => handleInputChange(r.originalIndex, 'officer', e.target.value)} />
                                    </td>
                                    <td className="border border-gray-300 p-0">
                                        <input className="w-full p-2 bg-transparent focus:bg-white outline-none" value={r.coe} onChange={(e) => handleInputChange(r.originalIndex, 'coe', e.target.value)} />
                                    </td>
                                    <td className="border border-gray-300 p-0 h-10 relative-cell">
                                        <textarea className="w-full p-2 bg-transparent focus:bg-white outline-none" value={r.destination} onChange={(e) => handleInputChange(r.originalIndex, 'destination', e.target.value)} />
                                    </td>
                                    <td className="border border-gray-300 p-0 h-10 relative-cell">
                                        <textarea className="w-full p-2 bg-transparent focus:bg-white outline-none" value={r.duty_detail} onChange={(e) => handleInputChange(r.originalIndex, 'duty_detail', e.target.value)} />
                                    </td>
                                    <td className="border border-gray-300 p-0">
                                        <input className="w-full p-2 bg-transparent focus:bg-white outline-none" value={r.driver} onChange={(e) => handleInputChange(r.originalIndex, 'driver', e.target.value)} />
                                    </td>
                                    <td className="border border-gray-300 p-0">
                                        <input type="time" className="w-full p-2 bg-transparent focus:bg-white outline-none text-center text-slate-500" value={r.time_out} onChange={(e) => handleInputChange(r.originalIndex, 'time_out', e.target.value)} />
                                    </td>
                                    <td className="border border-gray-300 p-0">
                                        <input type="number" className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={r.meter_out} onChange={(e) => handleInputChange(r.originalIndex, 'meter_out', e.target.value)} />
                                    </td>
                                    <td className="border border-gray-300 p-0">
                                        <input type="time" className="w-full p-2 bg-transparent focus:bg-white outline-none text-center text-slate-500" value={r.time_in} onChange={(e) => handleInputChange(r.originalIndex, 'time_in', e.target.value)} />
                                    </td>
                                    <td className="border border-gray-300 p-0">
                                        <input type="number" className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={r.meter_in} onChange={(e) => handleInputChange(r.originalIndex, 'meter_in', e.target.value)} />
                                    </td>
                                    <td className="border border-gray-300 p-0">
                                        <div className="p-2 font-bold text-blue-600">{r.kms}</div>
                                    </td>
                                    <td className="border border-gray-300 p-0">
                                        <input type="number" className="w-full p-2 bg-transparent focus:bg-white outline-none text-center text-slate-400" value={r.average} onChange={(e) => handleInputChange(r.originalIndex, 'average', e.target.value)} />
                                    </td>
                                    <td className="border border-gray-300 p-0">
                                        <div className="p-2 font-bold text-amber-600">{r.liters}</div>
                                    </td>
                                    <td className="border border-gray-300 p-0 relative-cell">
                                        <textarea className="w-full p-2 bg-transparent focus:bg-white outline-none text-slate-400 italic" value={r.remarks} onChange={(e) => handleInputChange(r.originalIndex, 'remarks', e.target.value)} />
                                    </td>
                                    <td className="border border-gray-300 p-0 bg-white text-center action-col">
                                        <button className="text-red-500 hover:text-red-700 p-2" onClick={() => onDelete(r.originalIndex)}><i className="fas fa-trash"></i></button>
                                    </td>
                                </tr>
                            ))
                        )}
                        <tr className="bg-gray-50/50 hover:bg-blue-50 transition cursor-pointer group no-print">
                            <td colSpan={16} className="p-0 text-center border-t border-dashed border-gray-300">
                                <button 
                                    className="w-full py-2 text-blue-600 font-bold hover:text-blue-800 focus:outline-none flex items-center justify-center gap-2"
                                    onClick={() => onDirectAdd({ type: type, date: selectedDate })}
                                >
                                    <i className="fas fa-plus-circle"></i> Add {type} Record
                                </button>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    );

    return (
        <div id="view-daily-reports" className="content-section">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 min-h-screen">
                <div className="flex flex-wrap justify-between items-center mb-8 no-print bg-slate-50 p-4 rounded-lg border border-gray-200">
                    <div className="flex items-center gap-4">
                        <label className="font-bold text-slate-600 text-sm uppercase tracking-wide">Date:</label>
                        <input 
                            type="date" 
                            className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400 bg-white shadow-sm text-sm"
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                        />
                    </div>
                    <button className="bg-ncp-primary text-white py-2 px-6 rounded-lg hover:bg-ncp-dark transition shadow-lg shadow-blue-200 font-medium text-sm flex items-center" onClick={onAdd}>
                        <i className="fas fa-plus me-2"></i> Add Movement
                    </button>
                </div>

                <div className="text-center mb-8 pb-4 border-b border-gray-200">
                    <h2 className="text-2xl font-bold text-ncp-primary uppercase tracking-tight">Movement of Vehicles</h2>
                    <h3 className="text-lg text-slate-500 font-medium uppercase">{formattedDate}</h3>
                </div>

                {renderTable('Official', dailyData.official, 'Official')}
                {renderTable('Private', dailyData.private, 'Private')}

                <div className="mt-8">
                     <h4 className="text-md font-bold text-ncp-primary mb-3 uppercase tracking-wider">Summary</h4>
                     <div className="overflow-x-auto border border-gray-200 rounded-lg shadow-sm">
                        <table className="w-full text-xs text-center border-collapse">
                            <thead className="bg-slate-50 text-slate-500 uppercase font-bold shadow-sm">
                                <tr>
                                    <th className="p-3 border border-gray-300 text-left">CoE / Setup</th>
                                    <th className="p-3 border border-gray-300">Duties</th>
                                    <th className="p-3 border border-gray-300">KMs</th>
                                    <th className="p-3 border border-gray-300 bg-amber-50">Diesel</th>
                                    <th className="p-3 border border-gray-300 bg-green-50">Petrol</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-100">
                                {summary.rows.map((row, i) => (
                                    <tr key={i} className="hover:bg-slate-50">
                                        <td className="p-3 border border-gray-300 text-left font-medium text-slate-700">{row.coe}</td>
                                        <td className="p-3 border border-gray-300 text-slate-500">{row.duties > 0 ? row.duties : '-'}</td>
                                        <td className="p-3 border border-gray-300 text-slate-500">{row.kms > 0 ? row.kms : '-'}</td>
                                        <td className="p-3 border border-gray-300 text-amber-700 bg-amber-50/30">{row.diesel > 0 ? row.diesel.toFixed(2) : '-'}</td>
                                        <td className="p-3 border border-gray-300 text-green-700 bg-green-50/30">{row.petrol > 0 ? row.petrol.toFixed(2) : '-'}</td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot className="bg-slate-100 font-bold text-slate-700 shadow-inner">
                                <tr>
                                    <td className="p-3 border border-gray-300 text-left">Total</td>
                                    <td className="p-3 border border-gray-300">{summary.totalDuties}</td>
                                    <td className="p-3 border border-gray-300">{summary.totalKms}</td>
                                    <td className="p-3 border border-gray-300 text-amber-700">{summary.totalDiesel.toFixed(2)}</td>
                                    <td className="p-3 border border-gray-300 text-green-700">{summary.totalPetrol.toFixed(2)}</td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DailyReportsView;
