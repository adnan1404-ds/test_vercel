
import React, { useState } from 'react';
import { GenericRecord, FieldSchema } from '../types';

interface GenericTableProps {
    data: GenericRecord[];
    fields: FieldSchema[];
    title: string;
    onAdd: () => void;
    onEdit: (index: number) => void;
    onRowUpdate?: (index: number, updatedRow: GenericRecord) => void;
    onDelete: (index: number) => void;
    onDirectAdd?: (defaultValues: GenericRecord) => void;
}

const GenericTable: React.FC<GenericTableProps> = ({ data, fields, title, onAdd, onEdit, onRowUpdate, onDelete, onDirectAdd }) => {
    const [filter, setFilter] = useState("");

    // Filter logic
    const filteredData = data.map((r, i) => ({ ...r, originalIndex: i })).filter(row => {
        return Object.values(row).some(val => 
            String(val).toLowerCase().includes(filter.toLowerCase())
        );
    });

    const handleInputChange = (originalIndex: number, field: string, value: string) => {
        if (onRowUpdate) {
            const updatedRow = { ...data[originalIndex], [field]: value };
            onRowUpdate(originalIndex, updatedRow);
        }
    };

    return (
        <div className="content-section">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
                <div className="flex justify-between items-center mb-4 shrink-0 no-print">
                    <div className="flex flex-col">
                        <h5 className="text-xl font-bold text-ncp-primary">{title}</h5>
                        <p className="text-xs text-slate-400">Manage your records. Click on any cell to edit.</p>
                    </div>
                    <div className="flex gap-3">
                        <div className="flex w-64">
                            <span className="px-3 py-2 bg-slate-50 border border-r-0 border-slate-200 rounded-l-lg text-slate-400"><i className="fas fa-search"></i></span>
                            <input 
                                type="text" 
                                className="w-full border border-slate-200 rounded-r-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-300 bg-white text-sm" 
                                placeholder="Search..."
                                value={filter}
                                onChange={(e) => setFilter(e.target.value)}
                            />
                        </div>
                        <button className="bg-ncp-primary text-white py-2 px-4 rounded-lg hover:bg-ncp-dark transition shadow-sm shadow-blue-100 text-sm font-medium whitespace-nowrap" onClick={onAdd}>
                            <i className="fas fa-plus me-2"></i> Add Record
                        </button>
                    </div>
                </div>
                
                <div className="overflow-x-auto border border-slate-200 rounded-lg shadow-inner bg-slate-50/50">
                    <table className="w-full text-left text-sm border-collapse">
                        <thead className="bg-white">
                            <tr className="bg-white border-b border-gray-200">
                                <th colSpan={fields.length + 1} className="p-4 text-center">
                                    <div className="text-xl font-bold text-ncp-primary uppercase tracking-wide">{title}</div>
                                </th>
                            </tr>
                            <tr className="bg-gray-100 text-slate-700 font-bold uppercase text-xs tracking-wider">
                                {/* Auto Serial Number Column */}
                                <th className="px-4 py-3 border border-gray-300 w-12 text-center bg-gray-100">Sr</th>
                                
                                {fields.filter(f => f.name !== 'sr').map(f => (
                                    <th key={f.name} className="px-4 py-3 border border-gray-300 whitespace-nowrap bg-gray-100">
                                        {f.label}
                                    </th>
                                ))}
                                <th className="px-4 py-3 border border-gray-300 text-center bg-gray-100 w-20 action-col">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 bg-white">
                            {filteredData.length === 0 ? (
                                <tr>
                                    <td colSpan={fields.length + 1} className="text-center py-20 border border-gray-300">
                                        <div className="inline-block p-4 rounded-full bg-slate-50 mb-3">
                                            <i className="fas fa-folder-open fa-2x text-slate-300"></i>
                                        </div>
                                        <p className="text-slate-500 font-medium">No records found</p>
                                    </td>
                                </tr>
                            ) : (
                                filteredData.map((row, idx) => (
                                    <tr key={idx} className="hover:bg-yellow-50 transition-colors group">
                                        {/* Auto Generated Serial Number */}
                                        <td className="px-2 py-1 border border-gray-300 text-center font-bold text-slate-400 select-none bg-slate-50/30">
                                            {idx + 1}
                                        </td>

                                        {fields.filter(f => f.name !== 'sr').map(f => (
                                            <td key={f.name} className="p-0 border border-gray-300 relative-cell min-w-[120px]">
                                                {f.type === 'select' ? (
                                                    <select
                                                        className="w-full p-2 bg-transparent focus:bg-white outline-none cursor-pointer"
                                                        value={row[f.name] ?? ''}
                                                        onChange={(e) => handleInputChange(row.originalIndex, f.name, e.target.value)}
                                                    >
                                                        <option value="">Select...</option>
                                                        {f.options?.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                                                    </select>
                                                ) : (
                                                    f.type === 'textarea' ? (
                                                        <textarea 
                                                            className="w-full p-2 bg-transparent focus:bg-white outline-none"
                                                            value={row[f.name] ?? ''}
                                                            onChange={(e) => handleInputChange(row.originalIndex, f.name, e.target.value)}
                                                        />
                                                    ) : (
                                                        <input
                                                            type={f.type === 'number' ? 'number' : 'text'}
                                                            className="w-full p-2 bg-transparent focus:bg-white outline-none"
                                                            value={row[f.name] ?? ''}
                                                            onChange={(e) => handleInputChange(row.originalIndex, f.name, e.target.value)}
                                                        />
                                                    )
                                                )}
                                            </td>
                                        ))}
                                        <td className="px-2 py-1 border border-gray-300 bg-white group-hover:bg-yellow-50 transition-colors text-center action-col">
                                            <button className="text-red-400 hover:text-red-600 p-2 rounded hover:bg-red-50 transition" onClick={() => onDelete(row.originalIndex)} title="Delete Record">
                                                <i className="fas fa-trash-alt"></i>
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                            {/* Add Row Button at the end */}
                            {onDirectAdd && (
                                <tr className="bg-gray-50/50 hover:bg-blue-50 transition cursor-pointer group no-print">
                                    <td colSpan={fields.length + 1} className="p-0 text-center border-t border-dashed border-gray-300">
                                        <button 
                                            className="w-full py-2 text-blue-600 font-bold hover:text-blue-800 focus:outline-none flex items-center justify-center gap-2"
                                            onClick={() => onDirectAdd && onDirectAdd({})}
                                        >
                                            <i className="fas fa-plus-circle"></i> Add New Row
                                        </button>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default GenericTable;
