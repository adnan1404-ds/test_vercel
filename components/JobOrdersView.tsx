
import React, { useState } from 'react';
import { Database, GenericRecord } from '../types';

interface JobOrdersViewProps {
    db: Database;
    onAdd: () => void;
    onEdit: (index: number) => void;
    onDelete: (index: number) => void;
    onRowUpdate: (index: number, updatedRow: GenericRecord) => void;
    onDirectAdd: (defaultValues: GenericRecord) => void;
}

const JobOrdersView: React.FC<JobOrdersViewProps> = ({ db, onAdd, onEdit, onDelete, onRowUpdate, onDirectAdd }) => {
    const [filter, setFilter] = useState("");

    const data = (db.job_orders || []).map((r, i) => ({ ...r, originalIndex: i } as GenericRecord & { originalIndex: number }));
    
    const filteredData = data.filter(row => {
        return Object.values(row).some(val => 
            String(val).toLowerCase().includes(filter.toLowerCase())
        );
    });

    const handleInputChange = (index: number, field: string, value: string) => {
        const updatedRow = { ...db.job_orders[index], [field]: value };
        onRowUpdate(index, updatedRow);
    };

    return (
        <div id="view-job-orders" className="content-section">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 flex flex-col">
                <div className="flex justify-between items-center mb-6 no-print shrink-0">
                    <h5 className="text-xl font-bold text-ncp-primary">Job Orders</h5>
                    <div className="flex gap-2">
                        <div className="flex">
                            <span className="px-3 py-2 bg-white border border-r-0 border-gray-300 rounded-l text-gray-500"><i className="fas fa-search"></i></span>
                            <input 
                                type="text" 
                                className="border border-gray-300 rounded-r px-3 py-2 focus:outline-none focus:ring-1 focus:ring-ncp-primary bg-white" 
                                placeholder="Search..."
                                value={filter}
                                onChange={(e) => setFilter(e.target.value)}
                            />
                        </div>
                        <button className="bg-ncp-primary text-white py-2 px-4 rounded hover:bg-ncp-dark transition" onClick={onAdd}>
                            <i className="fas fa-plus me-2"></i> Add Job Order
                        </button>
                    </div>
                </div>

                <div className="overflow-x-auto border border-gray-200 rounded-lg shadow-inner bg-slate-50/50">
                    <table className="w-full text-sm text-left border-collapse relative">
                        <thead className="bg-white">
                            <tr className="bg-white border-b border-gray-200">
                                <th colSpan={13} className="p-4 text-center">
                                    <div className="text-xl font-bold text-ncp-primary uppercase tracking-wide">Job Order</div>
                                    <div className="text-sm font-bold text-slate-600 mt-1">Maintenance Records (FY 2025-26)</div>
                                </th>
                            </tr>
                            <tr className="bg-gray-100 text-xs uppercase font-bold text-slate-700 tracking-wider">
                                <th rowSpan={2} className="border border-gray-300 p-2 text-center bg-gray-100">JO #</th>
                                <th rowSpan={2} className="border border-gray-300 p-2 text-center bg-gray-100">Date</th>
                                <th rowSpan={2} className="border border-gray-300 p-2 text-center bg-gray-100">Day</th>
                                <th rowSpan={2} className="border border-gray-300 p-2 text-center bg-gray-100">Make & Type</th>
                                <th rowSpan={2} className="border border-gray-300 p-2 text-center bg-gray-100">Registration Number</th>
                                <th rowSpan={2} className="border border-gray-300 p-2 text-center bg-gray-100">Veh is used for</th>
                                <th rowSpan={2} className="border border-gray-300 p-2 text-center bg-gray-100">Driver name & NCP #</th>
                                <th rowSpan={2} className="border border-gray-300 p-2 text-center min-w-[200px] bg-gray-100">Fault Description</th>
                                <th rowSpan={2} className="border border-gray-300 p-2 text-center bg-gray-100">Panel Workshop</th>
                                <th rowSpan={2} className="border border-gray-300 p-2 text-center bg-gray-100">Bill Amount</th>
                                <th colSpan={2} className="border border-gray-300 p-2 text-center bg-blue-50">KMS / Mileage</th>
                                <th rowSpan={2} className="border border-gray-300 p-2 text-center action-col bg-gray-100">Actions</th>
                            </tr>
                            <tr className="bg-gray-100 text-xs uppercase font-bold text-slate-700 tracking-wider">
                                <th className="border border-gray-300 p-2 text-center bg-blue-50">Previous</th>
                                <th className="border border-gray-300 p-2 text-center bg-blue-50">Present</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white">
                             {filteredData.length === 0 ? (
                                <tr><td colSpan={13} className="p-8 text-center text-gray-500">No job orders found.</td></tr>
                            ) : (
                                filteredData.map((row, i) => (
                                    <tr key={i} className="hover:bg-yellow-50 transition-colors">
                                        <td className="border border-gray-300 p-0">
                                            <input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center font-bold text-ncp-primary" value={row.jo_number} onChange={e => handleInputChange(row.originalIndex, 'jo_number', e.target.value)} />
                                        </td>
                                        <td className="border border-gray-300 p-0">
                                            <input type="date" className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={row.date} onChange={e => handleInputChange(row.originalIndex, 'date', e.target.value)} />
                                        </td>
                                        <td className="border border-gray-300 p-0">
                                            <input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={row.day} onChange={e => handleInputChange(row.originalIndex, 'day', e.target.value)} />
                                        </td>
                                        <td className="border border-gray-300 p-0">
                                            <input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={row.make_type} onChange={e => handleInputChange(row.originalIndex, 'make_type', e.target.value)} />
                                        </td>
                                        <td className="border border-gray-300 p-0">
                                            <input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center font-bold" value={row.reg_no} onChange={e => handleInputChange(row.originalIndex, 'reg_no', e.target.value)} />
                                        </td>
                                        <td className="border border-gray-300 p-0">
                                            <input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={row.usage_type} onChange={e => handleInputChange(row.originalIndex, 'usage_type', e.target.value)} />
                                        </td>
                                        <td className="border border-gray-300 p-0">
                                            <input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={row.driver_info} onChange={e => handleInputChange(row.originalIndex, 'driver_info', e.target.value)} />
                                        </td>
                                        <td className="border border-gray-300 p-0 relative-cell">
                                            <textarea className="w-full p-2 bg-transparent focus:bg-white outline-none" value={row.fault_desc} onChange={e => handleInputChange(row.originalIndex, 'fault_desc', e.target.value)} />
                                        </td>
                                        <td className="border border-gray-300 p-0">
                                            <input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={row.workshop} onChange={e => handleInputChange(row.originalIndex, 'workshop', e.target.value)} />
                                        </td>
                                        <td className="border border-gray-300 p-0">
                                            <input className="w-full p-2 bg-transparent focus:bg-white outline-none text-right" type="number" value={row.bill_amount} onChange={e => handleInputChange(row.originalIndex, 'bill_amount', e.target.value)} />
                                        </td>
                                        <td className="border border-gray-300 p-0">
                                            <input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" type="number" value={row.kms_prev} onChange={e => handleInputChange(row.originalIndex, 'kms_prev', e.target.value)} />
                                        </td>
                                        <td className="border border-gray-300 p-0">
                                            <input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" type="number" value={row.kms_pres} onChange={e => handleInputChange(row.originalIndex, 'kms_pres', e.target.value)} />
                                        </td>
                                        <td className="border border-gray-300 p-2 text-center action-col">
                                            <button className="text-red-600" onClick={() => onDelete(row.originalIndex)}><i className="fas fa-trash"></i></button>
                                        </td>
                                    </tr>
                                ))
                            )}
                            <tr className="bg-gray-50/50 hover:bg-blue-50 transition cursor-pointer group no-print">
                                <td colSpan={13} className="p-0 text-center border-t border-dashed border-gray-300">
                                    <button 
                                        className="w-full py-2 text-blue-600 font-bold hover:text-blue-800 focus:outline-none flex items-center justify-center gap-2"
                                        onClick={() => onDirectAdd({ date: new Date().toISOString().split('T')[0] })}
                                    >
                                        <i className="fas fa-plus-circle"></i> Add Job Order
                                    </button>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default JobOrdersView;
